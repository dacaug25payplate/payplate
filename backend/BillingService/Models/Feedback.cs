namespace BillingService.Models;

public class Feedback
{
    public Guid Id { get; set; }
    public Guid RestaurantId { get; set; }
    public Guid TableSessionId { get; set; }
    public string TableCode { get; set; } = string.Empty;
    public int Rating { get; set; }
    public string? Comments { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
