using System.Net;
using System.Net.Http.Json;
using CadenceWrite.Windows;

Environment.SetEnvironmentVariable("GEMINI_API_KEY", null);
await using var server = await LocalServer.StartAsync();
using var client = new HttpClient { BaseAddress = LocalServer.Address };
var html = await client.GetStringAsync("/");
if (!html.Contains("<div id=\"root\"></div>")) throw new Exception("Missing embedded studio");
var asset = System.Text.RegularExpressions.Regex.Match(html, "/assets/[^\" ]+\\.js").Value;
if (asset.Length == 0 || (await client.GetStringAsync(asset)).Length < 1000)
    throw new Exception("Missing embedded JS");
if (!(await client.GetStringAsync("/api/health")).Contains("true")) throw new Exception("Health failed");

var crossSite = new HttpRequestMessage(HttpMethod.Post, "/api/analyze")
{
    Content = JsonContent.Create(new { text = "hello" }),
};
crossSite.Headers.Add("Origin", "https://example.com");
if ((await client.SendAsync(crossSite)).StatusCode != HttpStatusCode.Forbidden)
    throw new Exception("Cross-origin request was not blocked");
var wrongHost = new HttpRequestMessage(HttpMethod.Get, "/");
wrongHost.Headers.Host = "example.com";
if ((await client.SendAsync(wrongHost)).StatusCode != HttpStatusCode.Forbidden)
    throw new Exception("Unexpected host was not blocked");
client.DefaultRequestHeaders.Add("Origin", LocalServer.Address.GetLeftPart(UriPartial.Authority));
var invalid = await client.PostAsJsonAsync("/api/analyze", new { text = "" });
if (invalid.StatusCode != HttpStatusCode.BadRequest) throw new Exception("Invalid text was accepted");
var noKey = await client.PostAsJsonAsync("/api/analyze", new { text = "hello" });
if (noKey.StatusCode != HttpStatusCode.ServiceUnavailable ||
    !(await noKey.Content.ReadAsStringAsync()).Contains("MISSING_API_KEY"))
    throw new Exception("Missing key was not reported");
var calibration = await client.PostAsJsonAsync("/api/calibrate-style", new { samples = new string('a', 50) });
if (calibration.StatusCode != HttpStatusCode.ServiceUnavailable)
    throw new Exception("Calibration missing-key response failed");
Console.WriteLine("Embedded server checks passed.");
