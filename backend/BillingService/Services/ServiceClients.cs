using System.Net;
using System.Net.Http.Json;

namespace BillingService.Services;

public record SessionBillingSummaryDto(
    Guid TableSessionId,
    Guid RestaurantId,
    Guid TableId,
    string TableCode,
    decimal SubtotalAmount,
    int ActiveKotCount,
    bool HasCookingKots);

public record RestaurantSessionDto(
    Guid Id,
    Guid RestaurantId,
    Guid TableId,
    string TableCode,
    string SessionCode,
    string Status,
    decimal TaxRate,
    string CurrencyCode);

public interface IBillingUpstreamClient
{
    Task<SessionBillingSummaryDto> GetSessionSummaryAsync(Guid restaurantId, Guid tableSessionId);
    Task<RestaurantSessionDto> GetSessionInfoAsync(Guid tableSessionId);
    Task MarkBillRequestedAsync(Guid tableSessionId);
    Task MarkSessionPaidAsync(Guid tableSessionId);
}

public class HttpBillingUpstreamClient : IBillingUpstreamClient
{
    private readonly IHttpClientFactory _httpFactory;
    private readonly string _internalSecret;

    public HttpBillingUpstreamClient(IHttpClientFactory httpFactory, IConfiguration config)
    {
        _httpFactory = httpFactory;
        _internalSecret = Environment.GetEnvironmentVariable("INTERNAL_SERVICE_SECRET")
                          ?? config["InternalSecret"]
                          ?? "payplate-internal-service-secret-32b";
    }

    public async Task<SessionBillingSummaryDto> GetSessionSummaryAsync(Guid restaurantId, Guid tableSessionId)
    {
        var client = _httpFactory.CreateClient("OrderService");
        using var req = new HttpRequestMessage(
            HttpMethod.Get, $"/internal/v1/kots/restaurants/{restaurantId}/sessions/{tableSessionId}/summary");
        req.Headers.Add("X-Internal-Secret", _internalSecret);
        using var res = await client.SendAsync(req);
        if (res.StatusCode == HttpStatusCode.Conflict || res.StatusCode == HttpStatusCode.BadRequest)
            throw new InvalidOperationException(await ReadDetailAsync(res, "No orders placed in this dining session"));
        res.EnsureSuccessStatusCode();
        return await res.Content.ReadFromJsonAsync<SessionBillingSummaryDto>()
               ?? throw new InvalidOperationException("Empty order summary response");
    }

    public async Task<RestaurantSessionDto> GetSessionInfoAsync(Guid tableSessionId)
    {
        var client = _httpFactory.CreateClient("RestaurantService");
        using var req = new HttpRequestMessage(HttpMethod.Get, $"/internal/v1/sessions/{tableSessionId}");
        req.Headers.Add("X-Internal-Secret", _internalSecret);
        using var res = await client.SendAsync(req);
        if (!res.IsSuccessStatusCode)
            throw new KeyNotFoundException("Dining session not found");
        return await res.Content.ReadFromJsonAsync<RestaurantSessionDto>()
               ?? throw new KeyNotFoundException("Dining session not found");
    }

    public async Task MarkBillRequestedAsync(Guid tableSessionId)
    {
        var client = _httpFactory.CreateClient("RestaurantService");
        using var req = new HttpRequestMessage(HttpMethod.Post, $"/internal/v1/sessions/{tableSessionId}/bill-requested");
        req.Headers.Add("X-Internal-Secret", _internalSecret);
        using var res = await client.SendAsync(req);
        res.EnsureSuccessStatusCode();
    }

    public async Task MarkSessionPaidAsync(Guid tableSessionId)
    {
        var client = _httpFactory.CreateClient("RestaurantService");
        using var req = new HttpRequestMessage(HttpMethod.Post, $"/internal/v1/sessions/{tableSessionId}/paid");
        req.Headers.Add("X-Internal-Secret", _internalSecret);
        using var res = await client.SendAsync(req);
        res.EnsureSuccessStatusCode();
    }

    private static async Task<string> ReadDetailAsync(HttpResponseMessage res, string fallback)
    {
        try
        {
            var body = await res.Content.ReadFromJsonAsync<Dictionary<string, object>>();
            if (body != null && body.TryGetValue("detail", out var d)) return d?.ToString() ?? fallback;
        }
        catch { }
        return fallback;
    }
}
