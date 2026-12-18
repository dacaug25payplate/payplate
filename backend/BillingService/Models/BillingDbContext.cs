using Microsoft.EntityFrameworkCore;

namespace BillingService.Models;

public class BillingDbContext : DbContext
{
    public BillingDbContext(DbContextOptions<BillingDbContext> options) : base(options) { }

    public virtual DbSet<Bill> Bills => Set<Bill>();
    public virtual DbSet<Discount> Discounts => Set<Discount>();
    public virtual DbSet<Feedback> Feedbacks => Set<Feedback>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Bill>(e =>
        {
            e.ToTable("bills");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnType("char(36)");
            e.Property(x => x.RestaurantId).HasColumnType("char(36)");
            e.Property(x => x.TableSessionId).HasColumnType("char(36)");
            e.Property(x => x.DiscountId).HasColumnType("char(36)");
            e.Property(x => x.TableCode).HasMaxLength(24);
            e.Property(x => x.BillNumber).HasMaxLength(32);
            e.Property(x => x.PaymentMode).HasMaxLength(24);
            e.Property(x => x.PaymentStatus).HasMaxLength(24);
            e.Property(x => x.PaymentMethod).HasMaxLength(24);
            e.Property(x => x.SubtotalAmount).HasPrecision(12, 2);
            e.Property(x => x.TaxRate).HasPrecision(5, 2);
            e.Property(x => x.TaxAmount).HasPrecision(12, 2);
            e.Property(x => x.DiscountAmount).HasPrecision(12, 2);
            e.Property(x => x.NetAmount).HasPrecision(12, 2);
            e.HasIndex(x => new { x.RestaurantId, x.TableSessionId }).IsUnique();
            e.HasOne(x => x.Discount).WithMany().HasForeignKey(x => x.DiscountId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Discount>(e =>
        {
            e.ToTable("discounts");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnType("char(36)");
            e.Property(x => x.RestaurantId).HasColumnType("char(36)");
            e.Property(x => x.MinAmount).HasPrecision(12, 2);
            e.Property(x => x.DiscountPercent).HasPrecision(5, 2);
            e.HasIndex(x => x.RestaurantId);
        });

        modelBuilder.Entity<Feedback>(e =>
        {
            e.ToTable("feedbacks");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnType("char(36)");
            e.Property(x => x.RestaurantId).HasColumnType("char(36)");
            e.Property(x => x.TableSessionId).HasColumnType("char(36)");
            e.Property(x => x.TableCode).HasMaxLength(24);
            e.Property(x => x.Comments).HasMaxLength(1000);
            e.HasIndex(x => new { x.RestaurantId, x.TableSessionId }).IsUnique();
        });
    }
}
