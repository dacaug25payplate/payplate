using BillingService.Models;
using BillingService.Security;
using BillingService.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddHealthChecks();
builder.Services.AddProblemDetails();

builder.Services
    .AddAuthentication("Bearer")
    .AddScheme<AuthenticationSchemeOptions, JwtAuthenticationHandler>("Bearer", null);
builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy => policy
        .WithOrigins("http://localhost:5173", "http://localhost")
        .AllowAnyHeader()
        .AllowAnyMethod());
});

string orderUrl = Environment.GetEnvironmentVariable("Services__OrderServiceUrl")
                  ?? builder.Configuration["Services:OrderServiceUrl"]
                  ?? "http://localhost:8083";
string restaurantUrl = Environment.GetEnvironmentVariable("Services__RestaurantServiceUrl")
                       ?? builder.Configuration["Services:RestaurantServiceUrl"]
                       ?? "http://localhost:8084";

builder.Services.AddHttpClient("OrderService", c =>
{
    c.BaseAddress = new Uri(orderUrl);
    c.Timeout = TimeSpan.FromSeconds(5);
});
builder.Services.AddHttpClient("RestaurantService", c =>
{
    c.BaseAddress = new Uri(restaurantUrl);
    c.Timeout = TimeSpan.FromSeconds(5);
});

builder.Services.AddDbContext<BillingDbContext>(options =>
    options.UseMySql(
        builder.Configuration.GetConnectionString("BillingDb"),
        new MySqlServerVersion(new Version(8, 4, 0))));

builder.Services.AddScoped<IBillingUpstreamClient, HttpBillingUpstreamClient>();
builder.Services.AddScoped<DiscountService>();
builder.Services.AddScoped<BillingServiceLogic>();
builder.Services.AddScoped<FeedbackService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<BillingDbContext>();
    if (db.Database.IsRelational())
    {
        db.Database.EnsureCreated();
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseExceptionHandler();
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapHealthChecks("/health");
app.MapControllers();

app.Run();
