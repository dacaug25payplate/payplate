namespace BillingService.Models;

public class Discount
{
    public Guid Id { get; set; }
    public Guid RestaurantId { get; set; }
    public decimal MinAmount { get; set; }
    public decimal DiscountPercent { get; set; }
    public DateTimeOffset? StartDateTime { get; set; }
    public DateTimeOffset? EndDateTime { get; set; }
    public bool IsActive { get; set; } = true;
}
