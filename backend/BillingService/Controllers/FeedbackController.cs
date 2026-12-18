using System.Security.Claims;
using BillingService.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BillingService.Controllers;

public record SubmitFeedbackRequest(int Rating, string? Comments);

[ApiController]
[Authorize]
public class FeedbackController : ControllerBase
{
    private readonly FeedbackService _feedbacks;

    public FeedbackController(FeedbackService feedbacks) => _feedbacks = feedbacks;

    [HttpGet("api/v1/feedbacks/manage")]
    [Authorize(Roles = "COUNTER_MANAGER")]
    public async Task<IActionResult> GetAll()
    {
        var restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        return Ok(await _feedbacks.GetAllAsync(restaurantId));
    }

    [HttpPost("api/v1/public/feedbacks")]
    [Authorize(Roles = "GUEST_TABLE")]
    public async Task<IActionResult> Submit([FromBody] SubmitFeedbackRequest req)
    {
        var restaurantId = Guid.Parse(User.FindFirstValue("restaurantId")!);
        if (!Guid.TryParse(User.FindFirstValue("tableSessionId"), out var sessionId))
            return Forbid();
        string tableCode = User.FindFirstValue("tableCode") ?? "Table";

        try
        {
            return Ok(await _feedbacks.SubmitAsync(restaurantId, sessionId, tableCode, req.Rating, req.Comments));
        }
        catch (ArgumentException ex) { return BadRequest(new { detail = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { detail = ex.Message }); }
    }
}
