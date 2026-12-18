using BillingService.Models;
using BillingService.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace BillingService.Tests;

public class BillingLogicTests
{
    private sealed class FakeUpstreamClient : IBillingUpstreamClient
    {
        public Guid RestaurantId { get; init; }
        public Guid SessionId { get; init; }
        public decimal Subtotal { get; init; }
        public decimal TaxRate { get; init; } = 5.00m;
        public bool BillRequestedCalled { get; private set; }
        public bool PaidCalled { get; private set; }

        public Task<SessionBillingSummaryDto> GetSessionSummaryAsync(Guid restaurantId, Guid tableSessionId) =>
            Task.FromResult(new SessionBillingSummaryDto(tableSessionId, RestaurantId, Guid.NewGuid(), "T4", Subtotal, 2, false));

        public Task<RestaurantSessionDto> GetSessionInfoAsync(Guid tableSessionId) =>
            Task.FromResult(new RestaurantSessionDto(tableSessionId, RestaurantId, Guid.NewGuid(), "T4", "S-1001", "ACTIVE", TaxRate, "INR"));

        public Task MarkBillRequestedAsync(Guid tableSessionId)
        {
            BillRequestedCalled = true;
            return Task.CompletedTask;
        }

        public Task MarkSessionPaidAsync(Guid tableSessionId)
        {
            PaidCalled = true;
            return Task.CompletedTask;
        }
    }

    private static BillingDbContext CreateDb() =>
        new(new DbContextOptionsBuilder<BillingDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    [Fact]
    public async Task FinishMealAppliesTenantTaxAndBestDiscountIdempotently()
    {
        await using var db = CreateDb();
        var restId = Guid.NewGuid();
        var sessionId = Guid.NewGuid();

        db.Discounts.Add(new Discount
        {
            Id = Guid.NewGuid(),
            RestaurantId = restId,
            MinAmount = 500m,
            DiscountPercent = 10m,
            IsActive = true
        });
        await db.SaveChangesAsync();

        var upstream = new FakeUpstreamClient { RestaurantId = restId, SessionId = sessionId, Subtotal = 600m, TaxRate = 5m };
        var logic = new BillingServiceLogic(db, upstream);

        var bill1 = await logic.FinishMealAndGenerateBillAsync(restId, sessionId);
        var bill2 = await logic.FinishMealAndGenerateBillAsync(restId, sessionId);

        Assert.True(upstream.BillRequestedCalled);
        Assert.Equal(bill1.Id, bill2.Id);
        Assert.Equal(30.00m, bill1.TaxAmount);
        Assert.Equal(60.00m, bill1.DiscountAmount);
        Assert.Equal(570.00m, bill1.NetAmount);
        Assert.Equal("UNPAID", bill1.PaymentStatus);
    }

    [Fact]
    public async Task PayAtCounterThenSettleNotifiesRestaurantService()
    {
        await using var db = CreateDb();
        var restId = Guid.NewGuid();
        var sessionId = Guid.NewGuid();
        var upstream = new FakeUpstreamClient { RestaurantId = restId, SessionId = sessionId, Subtotal = 400m, TaxRate = 5m };
        var logic = new BillingServiceLogic(db, upstream);

        await logic.FinishMealAndGenerateBillAsync(restId, sessionId);
        var pending = await logic.SelectPayAtCounterAsync(restId, sessionId);
        Assert.Equal("COUNTER_PENDING", pending.PaymentStatus);
        Assert.False(upstream.PaidCalled);

        var paid = await logic.SettleAtCounterAsync(restId, sessionId, "CASH");
        Assert.Equal("PAID", paid.PaymentStatus);
        Assert.Equal("CASH", paid.PaymentMethod);
        Assert.True(upstream.PaidCalled);
    }

    [Fact]
    public async Task FeedbackEnforcesSingleSubmissionPerSession()
    {
        await using var db = CreateDb();
        var service = new FeedbackService(db);
        var restId = Guid.NewGuid();
        var sessionId = Guid.NewGuid();

        var saved = await service.SubmitAsync(restId, sessionId, "T2", 5, "Great food!");
        Assert.Equal(5, saved.Rating);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.SubmitAsync(restId, sessionId, "T2", 4, "Duplicate"));
    }
}
