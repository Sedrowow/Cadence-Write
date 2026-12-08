using System.Windows;
using Microsoft.Web.WebView2.Core;

namespace CadenceWrite.Windows;

public partial class MainWindow : Window
{
    private OverlayWindow? overlay;
    private LocalServer? server;
    internal static readonly Uri StudioUri = LocalServer.Address;

    public MainWindow()
    {
        InitializeComponent();
        Loaded += Initialize;
        Closed += async (_, _) =>
        {
            overlay?.Close();
            if (server != null) await server.DisposeAsync();
        };
    }

    private async void Initialize(object sender, RoutedEventArgs e)
    {
        try
        {
            server = await LocalServer.StartAsync();
            var userData = System.IO.Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "CadenceWrite", "WebView2");
            var environment = await CoreWebView2Environment.CreateAsync(userDataFolder: userData);
            await Studio.EnsureCoreWebView2Async(environment);
            RestrictNavigation(Studio.CoreWebView2);
            Studio.Source = StudioUri;
            overlay = new OverlayWindow(environment) { Owner = this };
            overlay.Show();
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Could not start the Windows companion: {ex.Message}", "Cadence Write",
                MessageBoxButton.OK, MessageBoxImage.Error);
            Close();
        }
    }

    internal static void RestrictNavigation(CoreWebView2 webView)
    {
        webView.NavigationStarting += (_, e) =>
        {
            if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out var uri) ||
                uri.Scheme != StudioUri.Scheme || uri.Host != StudioUri.Host || uri.Port != StudioUri.Port)
                e.Cancel = true;
        };
        webView.NewWindowRequested += (_, e) => e.Handled = true;
    }
}
