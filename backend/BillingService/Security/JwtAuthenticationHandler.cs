using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace BillingService.Security;

public class JwtAuthenticationHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    private const string DefaultDevSecret = "payplate-dev-jwt-secret-key-must-be-at-least-32-bytes";
    private readonly IConfiguration _configuration;

    public JwtAuthenticationHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        IConfiguration configuration) : base(options, logger, encoder)
    {
        _configuration = configuration;
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue("Authorization", out var headerValues))
            return Task.FromResult(AuthenticateResult.NoResult());

        string? header = headerValues.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(header) || !header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            return Task.FromResult(AuthenticateResult.NoResult());

        string[] parts = header["Bearer ".Length..].Trim().Split('.');
        if (parts.Length != 3)
            return Task.FromResult(AuthenticateResult.Fail("Invalid JWT format"));

        string secret = Environment.GetEnvironmentVariable("JWT_SECRET")
                        ?? _configuration["Jwt:Secret"]
                        ?? DefaultDevSecret;
        byte[] keyBytes = Encoding.UTF8.GetBytes(secret);
        if (keyBytes.Length < 32)
            return Task.FromResult(AuthenticateResult.Fail("JWT secret misconfigured"));

        try
        {
            using var headerDoc = JsonDocument.Parse(Base64UrlDecode(parts[0]));
            string? alg = headerDoc.RootElement.TryGetProperty("alg", out var algProp) ? algProp.GetString() : null;
            byte[] signingInput = Encoding.ASCII.GetBytes($"{parts[0]}.{parts[1]}");
            byte[]? expectedHash = alg switch
            {
                "HS256" => HMACSHA256.HashData(keyBytes, signingInput),
                "HS384" => HMACSHA384.HashData(keyBytes, signingInput),
                "HS512" => HMACSHA512.HashData(keyBytes, signingInput),
                _ => null
            };
            if (expectedHash is null)
                return Task.FromResult(AuthenticateResult.Fail("Unsupported JWT algorithm"));
            if (!CryptographicOperations.FixedTimeEquals(expectedHash, Base64UrlDecode(parts[2])))
                return Task.FromResult(AuthenticateResult.Fail("Invalid JWT signature"));

            using var payloadDoc = JsonDocument.Parse(Base64UrlDecode(parts[1]));
            var root = payloadDoc.RootElement;

            if (root.TryGetProperty("exp", out var expProp) && expProp.TryGetInt64(out long expSec)
                && DateTimeOffset.FromUnixTimeSeconds(expSec) <= DateTimeOffset.UtcNow)
                return Task.FromResult(AuthenticateResult.Fail("JWT expired"));

            if (!root.TryGetProperty("type", out var typeProp) || typeProp.GetString() != "AUTH")
                return Task.FromResult(AuthenticateResult.Fail("Invalid token type"));

            string? sub = root.TryGetProperty("sub", out var subProp) ? subProp.GetString() : null;
            string? role = root.TryGetProperty("role", out var roleProp) ? roleProp.GetString() : null;
            string? restaurantId = root.TryGetProperty("restaurantId", out var restProp) ? restProp.GetString() : null;
            if (string.IsNullOrWhiteSpace(sub) || string.IsNullOrWhiteSpace(role) || string.IsNullOrWhiteSpace(restaurantId))
                return Task.FromResult(AuthenticateResult.Fail("Missing required tenant claims"));

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, sub),
                new(ClaimTypes.Role, role),
                new("restaurantId", restaurantId)
            };
            if (root.TryGetProperty("tableSessionId", out var sessProp) && sessProp.GetString() is { } sid)
                claims.Add(new("tableSessionId", sid));
            if (root.TryGetProperty("tableCode", out var codeProp) && codeProp.GetString() is { } tc)
                claims.Add(new("tableCode", tc));

            var ticket = new AuthenticationTicket(new ClaimsPrincipal(new ClaimsIdentity(claims, Scheme.Name)), Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }
        catch (Exception ex)
        {
            return Task.FromResult(AuthenticateResult.Fail($"JWT validation failed: {ex.Message}"));
        }
    }

    private static byte[] Base64UrlDecode(string input)
    {
        string padded = input.Replace('-', '+').Replace('_', '/');
        int mod = padded.Length % 4;
        if (mod != 0) padded = padded.PadRight(padded.Length + (4 - mod), '=');
        return Convert.FromBase64String(padded);
    }
}
