using System.Threading.RateLimiting;
using Azure;
using Azure.Data.Tables;
using Azure.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Murus.Core;
using Murus.Infrastructure;
using Murus.Api;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 64 * 1024);
builder.Services.AddProblemDetails();
builder.Services.AddResponseCompression(options => options.EnableForHttps = true);
builder.Services.AddHealthChecks();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("leads", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
var tableEndpoint = builder.Configuration["Leads:Storage:TableEndpoint"];
var noticeVersion = builder.Configuration["Leads:PrivacyNoticeVersion"] ?? "";
var enabled = builder.Configuration.GetValue<bool>("Leads:Enabled");
if (enabled && (string.IsNullOrWhiteSpace(noticeVersion) ||
    !Uri.TryCreate(tableEndpoint, UriKind.Absolute, out var uri) || uri.Scheme != "https" ||
    !uri.Host.EndsWith(".table.core.windows.net", StringComparison.OrdinalIgnoreCase)))
    throw new InvalidOperationException("Lead capture requires an approved privacy notice version and an Azure Table HTTPS endpoint.");
if (enabled)
{
    builder.Services.AddSingleton<ILeadStore>(_ => new AzureTableLeadStore(
        new TableClient(new Uri(tableEndpoint!), "MurusLeadSubmissions", new DefaultAzureCredential())));
}
MediaEndpoints.Register(builder);
var app = builder.Build();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.Use(async (context, next) =>
{
    context.Response.Headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    if (!app.Configuration.GetValue<bool>("Site:AllowIndexing"))
        context.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
    if (context.Request.Path.StartsWithSegments("/api")) context.Response.Headers.CacheControl = "no-store";
    await next();
});
// Serve static files before route selection; clean HTML paths are explicit below.

// Compress text responses over HTTPS; image/video responses are already compressed.
app.UseResponseCompression();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        if (context.Context.Request.Path.StartsWithSegments("/media") || context.Context.Request.Path.StartsWithSegments("/assets"))
            context.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
    }
});
app.UseRouting();
app.UseRateLimiter();
var release = "unknown";
var receipt = Path.Combine(app.Environment.ContentRootPath, "build-verification.json");
if (File.Exists(receipt))
{
    using var metadata = System.Text.Json.JsonDocument.Parse(File.ReadAllText(receipt));
    if (metadata.RootElement.TryGetProperty("commit", out var commit) && commit.ValueKind == System.Text.Json.JsonValueKind.String)
        release = commit.GetString() ?? "unknown";
}
app.MapGet("/health", (HttpContext context) =>
{
    context.Response.Headers.CacheControl = "no-store";
    return Results.Ok(new { status = "ok", release });
});
app.MapGet("/api/config", () => Results.Ok(new { leadCaptureEnabled = enabled, privacyNoticeVersion = enabled ? noticeVersion : "" }));
app.MapGet("/api/public-capabilities", () => Results.Ok(new { leadCaptureEnabled = enabled, privacyNoticeVersion = enabled ? noticeVersion : "", attachmentsEnabled = false }));
app.MapPost("/api/leads", async (LeadRequest request, HttpContext context, ILogger<Program> logger, CancellationToken ct) =>
{
    if (!enabled) return Results.Problem(statusCode: 503, title: "La captura de contactos aún no está habilitada.");
    // JSON-only endpoint with no cross-origin CORS grants.
    var errors = LeadValidator.Validate(request, noticeVersion);
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    var store = context.RequestServices.GetRequiredService<ILeadStore>();
    try
    {
        var result = await store.SaveAsync(LeadValidator.Normalize(request, DateTimeOffset.UtcNow), ct);
        return result switch
        {
            LeadWriteResult.Created => Results.Json(new { id = request.RequestId }, statusCode: 201),
            LeadWriteResult.Duplicate => Results.Ok(new { id = request.RequestId }),
            _ => Results.Problem(statusCode: 409, title: "Identificador ya utilizado para otra solicitud.")
        };
    }
    catch (RequestFailedException ex)
    {
        // Do not log storage exception details, entity values, headers or request bodies.
        logger.LogWarning("Murus lead persistence failed with storage status {Status}", ex.Status);
        return Results.Problem(statusCode: 503, title: "No se pudo guardar el contacto. Intenta de nuevo.");
    }
}).RequireRateLimiting("leads");
// Explicit routes avoid the fallback endpoint preempting DefaultFilesMiddleware.
foreach (var route in new[] { "/", "/servicios/", "/blog/", "/galeria/", "/contacto/", "/privacidad/" })
{
    var relative = route.Trim('/').Replace('/', Path.DirectorySeparatorChar);
    var html = Path.Combine(app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot"), relative, "index.html");
    app.MapMethods(route, ["GET", "HEAD"], (HttpContext context) =>
    {
        if (!File.Exists(html)) return Results.NotFound();
        context.Response.Headers.CacheControl = "no-cache";
        context.Response.Headers["X-Murus-Release"] = release;
        return Results.File(html, "text/html; charset=utf-8");
    });
}
MediaEndpoints.Map(app);
app.MapMethods("/index.html", ["GET", "HEAD"], () => Results.Redirect("/", permanent: true));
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
