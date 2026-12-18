using BillingService.Models;
using Microsoft.EntityFrameworkCore;

namespace BillingService.Services;

public class DiscountService
{
    private readonly BillingDbContext _context;

    public DiscountService(BillingDbContext context) => _context = context;

    public Task<List<Discount>> GetAllAsync(Guid restaurantId) =>
        _context.Discounts
            .Where(d => d.RestaurantId == restaurantId)
            .OrderByDescending(d => d.MinAmount)
            .ToListAsync();

    public async Task<Discount> AddAsync(Guid restaurantId, Discount discount)
    {
        discount.Id = Guid.NewGuid();
        discount.RestaurantId = restaurantId;
        discount.IsActive = true;
        _context.Discounts.Add(discount);
        await _context.SaveChangesAsync();
        return discount;
    }

    public async Task<bool> DeleteAsync(Guid restaurantId, Guid id)
    {
        var discount = await _context.Discounts
            .FirstOrDefaultAsync(d => d.Id == id && d.RestaurantId == restaurantId);
        if (discount == null) return false;
        _context.Discounts.Remove(discount);
        await _context.SaveChangesAsync();
        return true;
    }
}
