using BillingService.Models;
using Microsoft.EntityFrameworkCore;

namespace BillingService.Services;

public class FeedbackService
{
    private readonly BillingDbContext _context;

    public FeedbackService(BillingDbContext context) => _context = context;

    public Task<List<Feedback>> GetAllAsync(Guid restaurantId) =>
        _context.Feedbacks
            .Where(f => f.RestaurantId == restaurantId)
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync();

    public async Task<Feedback> SubmitAsync(Guid restaurantId, Guid tableSessionId, string tableCode, int rating, string? comments)
    {
        if (rating is < 1 or > 5)
            throw new ArgumentException("Rating must be between 1 and 5");

        bool duplicate = await _context.Feedbacks
            .AnyAsync(f => f.RestaurantId == restaurantId && f.TableSessionId == tableSessionId);
        if (duplicate)
            throw new InvalidOperationException("Feedback already submitted for this dining session");

        var feedback = new Feedback
        {
            Id = Guid.NewGuid(),
            RestaurantId = restaurantId,
            TableSessionId = tableSessionId,
            TableCode = tableCode,
            Rating = rating,
            Comments = comments?.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
        _context.Feedbacks.Add(feedback);
        await _context.SaveChangesAsync();
        return feedback;
    }
}
