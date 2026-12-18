namespace BillingService.Models;

public class Bill
{
    public Guid Id { get; set; }
    public Guid RestaurantId { get; set; }
    public Guid TableSessionId { get; set; }
    public string TableCode { get; set; } = string.Empty;
    public string BillNumber { get; set; } = string.Empty;
    public decimal SubtotalAmount { get; set; }
    public decimal TaxRate { get; set; }
    public decimal TaxAmount { get; set; }
    public Guid? DiscountId { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal NetAmount { get; set; }
    public string PaymentMode { get; set; } = "UNDECIDED";
    public string PaymentStatus { get; set; } = "UNPAID";
    public string? PaymentMethod { get; set; }
    public DateTimeOffset GeneratedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? PaidAt { get; set; }
    public Discount? Discount { get; set; }
}
