using System.Security.Claims;
using BillingService.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BillingService.Controllers;

public record PaymentRequest(string? Method);

[ApiController]
[Route("api/v1/billing")]
[Authorize]
public class BillingController : ControllerBase
{
    private readonly BillingServiceLogic _billing;

    public BillingController(BillingServiceLogic billing) => _billing = billing;

    [HttpPost("sessions/{tableSessionId:guid}/finish")]
    [Authorize(Roles = "GUEST_TABLE,WAITER,COUNTER_MANAGER")]
    public async Task<IActionResult> FinishMeal(Guid tableSessionId)
    {
        if (!TryValidateSessionAccess(tableSessionId, out var restaurantId)) return Forbid();
        try
        {
            return Ok(await _billing.FinishMealAndGenerateBillAsync(restaurantId, tableSessionId));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { detail = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { detail = ex.Message }); }
        catch (UnauthorizedAccessException ex) { return StatusCode(403, new { detail = ex.Message }); }
    }

    [HttpGet("sessions/{tableSessionId:guid}")]
    [Authorize(Roles = "GUEST_TABLE,WAITER,COUNTER_MANAGER")]
    public async Task<IActionResult> GetBill(Guid tableSessionId)
    {
        if (!TryValidateSessionAccess(tableSessionId, out var restaurantId)) return Forbid();
        try
        {
            return Ok(await _billing.GetBillBySessionAsync(restaurantId, tableSessionId));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { detail = ex.Message }); }
    }

    [HttpPost("sessions/{tableSessionId:guid}/pay-online")]
    [Authorize(Roles = "GUEST_TABLE,COUNTER_MANAGER")]
    public async Task<IActionResult> PayOnline(Guid tableSessionId, [FromBody] PaymentRequest? req)
    {
        if (!TryValidateSessionAccess(tableSessionId, out var restaurantId)) return Forbid();
        try
        {
            return Ok(await _billing.PayOnlineAsync(restaurantId, tableSessionId, req?.Method ?? "UPI"));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { detail = ex.Message }); }
    }

    [HttpPost("sessions/{tableSessionId:guid}/pay-at-counter")]
    [Authorize(Roles = "GUEST_TABLE,WAITER")]
    public async Task<IActionResult> PayAtCounter(Guid tableSessionId)
    {
        if (!TryValidateSessionAccess(tableSessionId, out var restaurantId)) return Forbid();
        try
        {
            return Ok(await _billing.SelectPayAtCounterAsync(restaurantId, tableSessionId));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { detail = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { detail = ex.Message }); }
    }

    [HttpPost("sessions/{tableSessionId:guid}/settle-counter")]
    [Authorize(Roles = "COUNTER_MANAGER")]
    public async Task<IActionResult> SettleCounter(Guid tableSessionId, [FromBody] PaymentRequest? req)
    {
        var restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        try
        {
            return Ok(await _billing.SettleAtCounterAsync(restaurantId, tableSessionId, req?.Method ?? "CASH"));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { detail = ex.Message }); }
    }

    [HttpGet("counter/overview")]
    [Authorize(Roles = "COUNTER_MANAGER")]
    public async Task<IActionResult> CounterOverview()
    {
        var restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        return Ok(await _billing.GetCounterOverviewAsync(restaurantId));
    }

    private bool TryValidateSessionAccess(Guid requestedSessionId, out Guid restaurantId)
    {
        restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        if (User.IsInRole("GUEST_TABLE"))
        {
            string? tokenSession = User.FindFirstValue("tableSessionId");
            return Guid.TryParse(tokenSession, out var parsed) && parsed == requestedSessionId;
        }
        return true;
    }
}
