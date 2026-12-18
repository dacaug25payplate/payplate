using BillingService.Models;
using Microsoft.EntityFrameworkCore;

namespace BillingService.Services;

public record CounterOverviewDto(
    decimal TodayPaidRevenue,
    int CounterPendingCount,
    int UnpaidCount,
    List<Bill> Bills);

public class BillingServiceLogic
{
    private readonly BillingDbContext _context;
    private readonly IBillingUpstreamClient _upstream;

    public BillingServiceLogic(BillingDbContext context, IBillingUpstreamClient upstream)
    {
        _context = context;
        _upstream = upstream;
    }

    public async Task<Bill> FinishMealAndGenerateBillAsync(Guid restaurantId, Guid tableSessionId)
    {
        var existing = await _context.Bills
            .FirstOrDefaultAsync(b => b.RestaurantId == restaurantId && b.TableSessionId == tableSessionId);
        if (existing != null) return existing;

        var sessionTask = _upstream.GetSessionInfoAsync(tableSessionId);
        var summaryTask = _upstream.GetSessionSummaryAsync(restaurantId, tableSessionId);
        await Task.WhenAll(sessionTask, summaryTask);

        var session = sessionTask.Result;
        var summary = summaryTask.Result;

        if (session.RestaurantId != restaurantId)
            throw new UnauthorizedAccessException("Session belongs to another restaurant");
        if (summary.SubtotalAmount <= 0m)
            throw new InvalidOperationException("No items ordered in this session");

        await _upstream.MarkBillRequestedAsync(tableSessionId);

        DateTimeOffset now = DateTimeOffset.UtcNow;
        decimal subtotal = Math.Round(summary.SubtotalAmount, 2, MidpointRounding.AwayFromZero);
        decimal taxRate = session.TaxRate;
        decimal taxAmount = Math.Round(subtotal * taxRate / 100m, 2, MidpointRounding.AwayFromZero);

        var discount = await _context.Discounts
            .Where(d => d.RestaurantId == restaurantId
                        && d.IsActive
                        && d.MinAmount <= subtotal
                        && (d.StartDateTime == null || d.StartDateTime <= now)
                        && (d.EndDateTime == null || d.EndDateTime >= now))
            .OrderByDescending(d => d.MinAmount)
            .FirstOrDefaultAsync();

        decimal discountAmount = discount != null
            ? Math.Round(subtotal * discount.DiscountPercent / 100m, 2, MidpointRounding.AwayFromZero)
            : 0m;

        decimal netAmount = Math.Max(0m, Math.Round(subtotal + taxAmount - discountAmount, 2, MidpointRounding.AwayFromZero));

        var bill = new Bill
        {
            Id = Guid.NewGuid(),
            RestaurantId = restaurantId,
            TableSessionId = tableSessionId,
            TableCode = session.TableCode,
            BillNumber = $"INV-{now:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}",
            SubtotalAmount = subtotal,
            TaxRate = taxRate,
            TaxAmount = taxAmount,
            DiscountId = discount?.Id,
            DiscountAmount = discountAmount,
            NetAmount = netAmount,
            PaymentMode = "UNDECIDED",
            PaymentStatus = "UNPAID",
            GeneratedAt = now
        };

        _context.Bills.Add(bill);
        await _context.SaveChangesAsync();
        return bill;
    }

    public async Task<Bill> GetBillBySessionAsync(Guid restaurantId, Guid tableSessionId)
    {
        return await _context.Bills
            .FirstOrDefaultAsync(b => b.RestaurantId == restaurantId && b.TableSessionId == tableSessionId)
            ?? throw new KeyNotFoundException("Bill has not been generated yet");
    }

    public async Task<Bill> PayOnlineAsync(Guid restaurantId, Guid tableSessionId, string method)
    {
        var bill = await GetBillBySessionAsync(restaurantId, tableSessionId);
        if (bill.PaymentStatus == "PAID") return bill;

        bill.PaymentMode = "ONLINE";
        bill.PaymentMethod = string.IsNullOrWhiteSpace(method) ? "UPI" : method.Trim().ToUpperInvariant();
        bill.PaymentStatus = "PAID";
        bill.PaidAt = DateTimeOffset.UtcNow;

        await _context.SaveChangesAsync();
        await _upstream.MarkSessionPaidAsync(tableSessionId);
        return bill;
    }

    public async Task<Bill> SelectPayAtCounterAsync(Guid restaurantId, Guid tableSessionId)
    {
        var bill = await GetBillBySessionAsync(restaurantId, tableSessionId);
        if (bill.PaymentStatus == "PAID")
            throw new InvalidOperationException("Bill is already paid");

        bill.PaymentMode = "PAY_AT_COUNTER";
        bill.PaymentStatus = "COUNTER_PENDING";
        await _context.SaveChangesAsync();
        return bill;
    }

    public async Task<Bill> SettleAtCounterAsync(Guid restaurantId, Guid tableSessionId, string method)
    {
        var bill = await GetBillBySessionAsync(restaurantId, tableSessionId);
        if (bill.PaymentStatus == "PAID") return bill;

        bill.PaymentMode = "PAY_AT_COUNTER";
        bill.PaymentMethod = string.IsNullOrWhiteSpace(method) ? "CASH" : method.Trim().ToUpperInvariant();
        bill.PaymentStatus = "PAID";
        bill.PaidAt = DateTimeOffset.UtcNow;

        await _context.SaveChangesAsync();
        await _upstream.MarkSessionPaidAsync(tableSessionId);
        return bill;
    }

    public async Task<CounterOverviewDto> GetCounterOverviewAsync(Guid restaurantId)
    {
        var bills = await _context.Bills
            .Where(b => b.RestaurantId == restaurantId)
            .OrderByDescending(b => b.GeneratedAt)
            .Take(100)
            .ToListAsync();

        var todayStart = DateTimeOffset.UtcNow.Date;
        decimal todayPaid = bills
            .Where(b => b.PaymentStatus == "PAID" && b.PaidAt >= todayStart)
            .Sum(b => b.NetAmount);

        return new CounterOverviewDto(
            todayPaid,
            bills.Count(b => b.PaymentStatus == "COUNTER_PENDING"),
            bills.Count(b => b.PaymentStatus == "UNPAID"),
            bills);
    }
}
