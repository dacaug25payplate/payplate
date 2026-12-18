using System.Security.Claims;
using BillingService.Models;
using BillingService.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BillingService.Controllers;

public record CreateDiscountRequest(
    decimal MinAmount,
    decimal DiscountPercent,
    DateTimeOffset? StartDateTime,
    DateTimeOffset? EndDateTime);

[ApiController]
[Route("api/v1/discounts")]
[Authorize]
public class DiscountController : ControllerBase
{
    private readonly DiscountService _discounts;

    public DiscountController(DiscountService discounts) => _discounts = discounts;

    [HttpGet]
    [Authorize(Roles = "COUNTER_MANAGER,WAITER")]
    public async Task<IActionResult> GetAll()
    {
        var restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        return Ok(await _discounts.GetAllAsync(restaurantId));
    }

    [HttpPost]
    [Authorize(Roles = "COUNTER_MANAGER")]
    public async Task<IActionResult> Create([FromBody] CreateDiscountRequest req)
    {
        if (req.MinAmount <= 0 || req.DiscountPercent is <= 0 or > 99)
            return BadRequest(new { detail = "Invalid discount rule values" });
        if (req.StartDateTime.HasValue && req.EndDateTime.HasValue && req.EndDateTime < req.StartDateTime)
            return BadRequest(new { detail = "End date must be after start date" });

        var restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        var saved = await _discounts.AddAsync(restaurantId, new Discount
        {
            MinAmount = req.MinAmount,
            DiscountPercent = req.DiscountPercent,
            StartDateTime = req.StartDateTime,
            EndDateTime = req.EndDateTime
        });
        return Ok(saved);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "COUNTER_MANAGER")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        return await _discounts.DeleteAsync(restaurantId, id) ? NoContent() : NotFound();
    }
}
