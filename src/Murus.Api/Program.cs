using System.Threading.RateLimiting;
using Azure.Data.Tables;
using Azure.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Murus.Core;
using Murus.Infrastructure;
using Murus.Api;

// Explicit operator-only mode; no listener or public lead intake is started.
if (args is ["--verify-lead-storage"])
{
    await LeadStorageProbe.RunAsync(Environment.GetEnvironmentVariable("Leads__Storage__TableEndpoint"));
    return;
}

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
var requested = builder.Configuration.GetValue<bool>("Leads:Enabled");
var noticePath = Path.Combine(builder.Environment.ContentRootPath, "privacy-notice.json");
var approved = File.Exists(noticePath) && PrivacyApproval.Matches(File.ReadAllText(noticePath), noticeVersion);
var responsibleName = builder.Configuration["Leads:ResponsibleName"]?.Trim() ?? "";
// Packaged template must match AND the operator must confirm the legal identity and approve the actual notice.
var noticeApproved = builder.Configuration.GetValue<bool>("Leads:NoticeApproved") &&
    PrivacyApproval.HasResponsible(responsibleName) && approved;
var enabled = requested && noticeApproved &&
    Uri.TryCreate(tableEndpoint, UriKind.Absolute, out var uri) && uri.Scheme == "https" &&
    uri.Host.Equals("lcemuruscommonst.table.core.windows.net", StringComparison.OrdinalIgnoreCase) &&
    uri.AbsolutePath == "/" && string.IsNullOrEmpty(uri.Query) && string.IsNullOrEmpty(uri.UserInfo);
if (enabled)
{
    builder.Services.AddSingleton<ILeadStore>(_ => new AzureTableLeadStore(
        new TableClient(new Uri(tableEndpoint!), "MurusLeadSubmissions", new ManagedIdentityCredential())));
}
MediaEndpoints.Register(builder);
var app = builder.Build();
if (requested && !enabled) app.Logger.LogWarning("Lead capture remains disabled: approval or storage configuration is invalid.");
app.UseExceptionHandler();
app.UseStatusCodePages();
app.Use(async (context, next) =>
{
    // No external scripts, fonts or images. YouTube is permitted only in its privacy-enhanced iframe.
    context.Response.Headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
    if (context.Request.IsHttps || context.Request.Headers.ContainsKey("X-ARR-SSL"))
        context.Response.Headers["Strict-Transport-Security"] = "max-age=31536000";
    context.Response.Headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    var host = context.Request.Host.Host;
    var officialHost = new[] { "murus-studio.com", "www.murus-studio.com" }.Contains(host, StringComparer.OrdinalIgnoreCase);
    var azureHost = host.Equals("murus-studio.azurewebsites.net", StringComparison.OrdinalIgnoreCase);
    var indexableHost = app.Configuration.GetValue<bool>("Site:AllowIndexing") &&
        (officialHost || (azureHost && app.Configuration.GetValue<bool>("Site:AllowAzureHostIndexing")));
    if (!indexableHost || context.Request.Path.StartsWithSegments("/privacidad") ||
        context.Request.Path.StartsWithSegments("/404.html") || context.Request.Path.StartsWithSegments("/api"))
        context.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
    if (context.Request.Path.StartsWithSegments("/api")) context.Response.Headers.CacheControl = "no-store";
    await next();
});
// Serve static files before route selection; clean HTML paths are explicit below.

// Compress text responses over HTTPS; image/video responses are already compressed.
app.UseResponseCompression();
app.Use(async (context, next) =>
{
    // Canonicalize only known HTML aliases; keep query strings and avoid arbitrary redirects.
    var path = context.Request.Path.Value ?? "";
    if ((HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method)) &&
        new[] { "/index.html", "/servicios/index.html", "/blog/index.html", "/galeria/index.html", "/contacto/index.html", "/privacidad/index.html" }.Contains(path, StringComparer.OrdinalIgnoreCase))
    {
        context.Response.Redirect(path[..^10] + context.Request.QueryString.Value, permanent: true);
        return;
    }
    if ((HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method)) &&
        new[] { "/servicios", "/blog", "/galeria", "/contacto", "/privacidad" }.Contains(path, StringComparer.Ordinal))
    {
        context.Response.Redirect(path + "/" + context.Request.QueryString.Value, permanent: true);
        return;
    }
    await next();
});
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
app.MapPost("/api/leads", (LeadRequest request, HttpContext context, ILogger<Program> logger, CancellationToken ct) =>
    LeadSubmissionEndpoint.SubmitAsync(request, enabled, noticeVersion,
        () => context.RequestServices.GetRequiredService<ILeadStore>(), logger, ct))
    .RequireRateLimiting("leads");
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
        if (route == "/privacidad/")
        {
            var content = File.ReadAllText(html);
            if (PrivacyApproval.HasResponsible(responsibleName))
                content = content.Replace("<span id=\"privacy-responsible\">Identidad jurídica por confirmar</span>",
                    "<span id=\"privacy-responsible\">" + System.Text.Encodings.Web.HtmlEncoder.Default.Encode(responsibleName) + "</span>",
                    StringComparison.Ordinal);
            if (noticeApproved)
                content = content.Replace("Versión para revisión. La captura de datos reales sólo se habilita tras confirmar el responsable y aprobar el aviso.",
                    "Aviso de privacidad integral vigente.", StringComparison.Ordinal);
            return Results.Content(content, "text/html; charset=utf-8");
        }
        return Results.File(html, "text/html; charset=utf-8");
    });
}
MediaEndpoints.Map(app);
app.MapFallback(async context =>
{
    context.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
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
