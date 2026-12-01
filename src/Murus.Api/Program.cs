using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();
var app = builder.Build();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    if (!app.Configuration.GetValue<bool>("Site:AllowIndexing"))
        context.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
    await next();
});
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapHealthChecks("/health");
app.MapGet("/api/config", () => Results.Ok(new { leadCaptureEnabled = false }));
app.MapFallback(async context =>
{
    context.Response.StatusCode = 404;
    var file = Path.Combine(app.Environment.WebRootPath ?? "", "404.html");
    if (File.Exists(file) && !context.Request.Path.StartsWithSegments("/api"))
    {
        context.Response.ContentType = "text/html; charset=utf-8";
        await context.Response.SendFileAsync(file);
    }
});
app.Run();

/// <summary>Application entry point, exposed for integration tests.</summary>
public partial class Program { }
