using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Reflection;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CadenceWrite.Windows;

internal sealed class LocalServer : IAsyncDisposable
{
    internal static readonly Uri Address = new("http://127.0.0.1:43179/");
    private const long MaxBodyBytes = 1_048_576;
    private static readonly HttpClient Http = new();
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly WebApplication app;

    private LocalServer(WebApplication app) => this.app = app;

    internal static async Task<LocalServer> StartAsync()
    {
        var resources = Assembly.GetExecutingAssembly().GetManifestResourceNames()
            .Where(name => name.StartsWith("Web/", StringComparison.Ordinal))
            .ToDictionary(name => name[4..].Replace('\\', '/'), name => name, StringComparer.Ordinal);
        if (!resources.ContainsKey("index.html"))
            throw new InvalidOperationException("The bundled studio is missing. Build the web app before publishing.");

        var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions
        {
            ApplicationName = typeof(LocalServer).Assembly.FullName,
            Args = [],
        });
        builder.Logging.ClearProviders();
        builder.WebHost.ConfigureKestrel(options =>
        {
            options.Listen(IPAddress.Loopback, Address.Port);
            options.Limits.MaxRequestBodySize = MaxBodyBytes;
        });
        var app = builder.Build();
        app.Use(async (context, next) =>
        {
            if (!string.Equals(context.Request.Host.Value, Address.Authority, StringComparison.OrdinalIgnoreCase))
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return;
            }
            if (context.Request.Method == "POST" && context.Request.Path.StartsWithSegments("/api") &&
                (!string.Equals(context.Request.Headers.Origin.ToString(), Address.GetLeftPart(UriPartial.Authority), StringComparison.Ordinal) ||
                 !context.Request.HasJsonContentType()))
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return;
            }
            context.Response.Headers.XContentTypeOptions = "nosniff";
            await next();
        });
        app.MapGet("/api/health", () => Results.Json(new { ok = true }));
        app.MapPost("/api/analyze", (Delegate)Analyze);
        app.MapPost("/api/calibrate-style", (Delegate)Calibrate);
        var contentTypes = new FileExtensionContentTypeProvider();
        app.MapGet("/{**path}", (string? path) =>
        {
            var file = string.IsNullOrEmpty(path) ? "index.html" : path;
            if (!resources.TryGetValue(file, out var resource))
                return Results.NotFound();
            var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(resource);
            if (stream == null) return Results.Problem("The bundled file is unavailable.");
            var contentType = contentTypes.TryGetContentType(file, out var type) ? type : "application/octet-stream";
            return Results.Stream(stream, contentType);
        });
        await app.StartAsync();
        return new LocalServer(app);
    }

    public async ValueTask DisposeAsync()
    {
        await app.StopAsync();
        await app.DisposeAsync();
    }

    private sealed record WordPair(string? Avoid, string? Prefer, string? Reason);
    private sealed record AnalysisRequest(
        string? Text, string? StyleName, string? StyleDescription,
        string? PersonalSummary, List<WordPair>? PreferredPairs, string? Language);
    private sealed record CalibrationRequest(string? Samples);

    private static async Task<IResult> Analyze(HttpContext context)
    {
        AnalysisRequest? input;
        try { input = await context.Request.ReadFromJsonAsync<AnalysisRequest>(); }
        catch (JsonException) { return Results.BadRequest(new { error = "Invalid analysis request." }); }
        if (string.IsNullOrWhiteSpace(input?.Text))
            return Results.BadRequest(new { error = "Please enter text to analyze." });

        var pairs = input.PreferredPairs?.Take(10)
            .Select(pair => $"\"{pair.Avoid}\" -> \"{pair.Prefer}\"") ?? [];
        var language = input.Language == "de" ? "The text is German. Suggest replacements in German."
            : input.Language == "en" ? "The text is English. Suggest replacements in English."
            : "Detect the language of the text and suggest replacements in that same language.";
        var prompt = $"""
            Target Writing Style: {input.StyleName ?? "Executive Concise"}
            {language}
            Style Guidelines: {input.StyleDescription}
            User's Personal Voice Notes: {input.PersonalSummary}
            Preferred word swaps: {string.Join(", ", pairs)}

            Identify grammar, clarity, and style improvements. Every original must be an exact,
            case-sensitive substring of the input. Keep replacements natural, concise, and faithful
            to the meaning. Return at most 10 non-overlapping suggestions.

            Text to analyze:
            {input.Text}
            """;
        var schema = new
        {
            type = "OBJECT",
            properties = new
            {
                summary = new { type = "STRING" },
                styleMatchPercent = new { type = "INTEGER" },
                suggestions = new
                {
                    type = "ARRAY",
                    items = new
                    {
                        type = "OBJECT",
                        properties = new
                        {
                            original = new { type = "STRING" },
                            replacements = new { type = "ARRAY", items = new { type = "STRING" } },
                            category = new { type = "STRING", description = "grammar, clarity, or style" },
                            reason = new { type = "STRING" },
                        },
                        required = new[] { "original", "replacements", "category", "reason" },
                    },
                },
            },
            required = new[] { "summary", "styleMatchPercent", "suggestions" },
        };
        return await Generate(prompt, "You are a precision copyeditor and stylistics engine.", schema, context.RequestAborted);
    }

    private static async Task<IResult> Calibrate(HttpContext context)
    {
        CalibrationRequest? input;
        try { input = await context.Request.ReadFromJsonAsync<CalibrationRequest>(); }
        catch (JsonException) { return Results.BadRequest(new { error = "Invalid calibration request." }); }
        if (string.IsNullOrWhiteSpace(input?.Samples) || input.Samples.Trim().Length < 40)
            return Results.BadRequest(new { error = "Provide at least 40 characters of sample writing to calibrate your style." });
        var schema = new
        {
            type = "OBJECT",
            properties = new
            {
                voiceTitle = new { type = "STRING" },
                summary = new { type = "STRING" },
                formality = new { type = "STRING", description = "Casual, Balanced, or Formal" },
                preferredPairs = new
                {
                    type = "ARRAY",
                    items = new
                    {
                        type = "OBJECT",
                        properties = new
                        {
                            avoid = new { type = "STRING" },
                            prefer = new { type = "STRING" },
                            reason = new { type = "STRING" },
                        },
                        required = new[] { "avoid", "prefer", "reason" },
                    },
                },
            },
            required = new[] { "voiceTitle", "summary", "formality", "preferredPairs" },
        };
        return await Generate(
            $"Analyze this author's writing sample and extract their distinctive style traits and word preferences:\n\n{input.Samples}",
            "You are a computational stylistics analyst. Extract concrete vocabulary and cadence patterns.",
            schema, context.RequestAborted);
    }

    private static async Task<IResult> Generate(string prompt, string instruction, object schema, CancellationToken cancellation)
    {
        var key = Environment.GetEnvironmentVariable("GEMINI_API_KEY");
        if (string.IsNullOrWhiteSpace(key) || key == "MY_GEMINI_API_KEY")
            return Results.Json(new { error = "AI analysis requires GEMINI_API_KEY. Local suggestions remain active.", code = "MISSING_API_KEY" }, statusCode: 503);
        var body = new
        {
            systemInstruction = new { parts = new[] { new { text = instruction } } },
            contents = new[] { new { parts = new[] { new { text = prompt } } } },
            generationConfig = new
            {
                responseMimeType = "application/json",
                responseSchema = schema,
                thinkingConfig = new { thinkingLevel = "LOW" },
            },
        };
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Post,
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent");
            request.Headers.Add("x-goog-api-key", key);
            request.Content = JsonContent.Create(body, options: JsonOptions);
            using var response = await Http.SendAsync(request, cancellation);
            if (!response.IsSuccessStatusCode)
                return Results.Json(new { error = $"Gemini request failed (HTTP {(int)response.StatusCode})." }, statusCode: 502);
            using var result = JsonDocument.Parse(await response.Content.ReadAsStreamAsync(cancellation));
            var output = result.RootElement.GetProperty("candidates")[0]
                .GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
            if (string.IsNullOrWhiteSpace(output))
                return Results.Json(new { error = "Gemini returned an empty response." }, statusCode: 502);
            using var json = JsonDocument.Parse(output);
            return Results.Json(json.RootElement.Clone());
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or KeyNotFoundException or InvalidOperationException)
        {
            return Results.Json(new { error = "Could not retrieve a valid response from Gemini." }, statusCode: 502);
        }
    }
}
