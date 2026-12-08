using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Interop;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Core;

namespace CadenceWrite.Windows;

public partial class OverlayWindow : Window
{
    private const int MaxTextLength = 100_000;
    private readonly CoreWebView2Environment environment;
    private readonly DispatcherTimer timer = new() { Interval = TimeSpan.FromMilliseconds(700) };
    private AutomationElement? target;
    private string? snapshot;
    private string? lastStatus;
    private long revision;
    private bool enabled;
    private IntPtr targetWindow;
    private IntPtr foregroundHook;
    private IntPtr focusHook;
    private readonly WinEventDelegate foregroundChanged;

    private delegate void WinEventDelegate(IntPtr hook, uint eventType, IntPtr hwnd,
        int objectId, int childId, uint eventThread, uint eventTime);

    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]
    private static extern IntPtr SetWinEventHook(uint eventMin, uint eventMax, IntPtr module,
        WinEventDelegate callback, uint processId, uint threadId, uint flags);
    [DllImport("user32.dll")]
    private static extern bool UnhookWinEvent(IntPtr hook);
    [DllImport("user32.dll")]
    private static extern IntPtr GetAncestor(IntPtr hwnd, uint flags);

    public OverlayWindow(CoreWebView2Environment environment)
    {
        this.environment = environment;
        foregroundChanged = OnForegroundChanged;
        InitializeComponent();
        Loaded += Initialize;
        Closed += (_, _) =>
        {
            timer.Stop();
            if (foregroundHook != IntPtr.Zero) UnhookWinEvent(foregroundHook);
            if (focusHook != IntPtr.Zero) UnhookWinEvent(focusHook);
        };
        timer.Tick += (_, _) => CaptureFocusedField();
    }

    private async void Initialize(object sender, RoutedEventArgs e)
    {
        try
        {
            await Panel.EnsureCoreWebView2Async(environment);
            MainWindow.RestrictNavigation(Panel.CoreWebView2);
            Panel.CoreWebView2.WebMessageReceived += ReceiveMessage;
            Panel.Source = new Uri(MainWindow.StudioUri, "?nativeOverlay=1");
            foregroundHook = SetWinEventHook(3, 3, IntPtr.Zero, foregroundChanged, 0, 0, 0);
            focusHook = SetWinEventHook(0x8005, 0x8005, IntPtr.Zero, foregroundChanged, 0, 0, 0);
            if (foregroundHook == IntPtr.Zero || focusHook == IntPtr.Zero)
                throw new InvalidOperationException("Could not monitor window focus changes.");
            timer.Start();
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Could not start the overlay: {ex.Message}", "Cadence Write",
                MessageBoxButton.OK, MessageBoxImage.Error);
            Close();
        }
    }

    private void OnForegroundChanged(IntPtr hook, uint eventType, IntPtr hwnd,
        int objectId, int childId, uint eventThread, uint eventTime)
    {
        void CheckFocus()
        {
            var root = GetAncestor(hwnd, 2);
            var overlayWindow = new WindowInteropHelper(this).Handle;
            if (target != null && root != overlayWindow &&
                (eventType == 0x8005 || hwnd != targetWindow))
                ClearTarget("Select an editable text field in another app.");
        }
        if (Dispatcher.CheckAccess()) CheckFocus();
        else Dispatcher.BeginInvoke(CheckFocus);
    }

    private void ReceiveMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!Uri.TryCreate(e.Source, UriKind.Absolute, out var source) ||
            source.GetLeftPart(UriPartial.Authority) != MainWindow.StudioUri.GetLeftPart(UriPartial.Authority))
            return;

        try
        {
            using var message = JsonDocument.Parse(e.WebMessageAsJson);
            var root = message.RootElement;
            var type = root.GetProperty("type").GetString();
            if (type == "enable")
            {
                enabled = root.GetProperty("enabled").GetBoolean();
                ClearTarget(enabled ? "Select an editable text field in another app." : "Monitoring is off.");
                if (enabled) CaptureFocusedField();
            }
            else if (type == "apply")
            {
                Apply(root.GetProperty("revision").GetInt64(), root.GetProperty("text").GetString());
            }
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException or KeyNotFoundException or FormatException)
        {
            SendStatus("Invalid overlay request.");
        }
    }

    private void CaptureFocusedField()
    {
        if (!enabled) return;
        try
        {
            // Keep the last field while the user interacts with the overlay itself.
            var foreground = GetForegroundWindow();
            if (foreground == new WindowInteropHelper(this).Handle) return;
            if (Owner != null && foreground == new WindowInteropHelper(Owner).Handle)
            {
                ClearTarget("Select an editable text field in another app.");
                return;
            }
            var focused = AutomationElement.FocusedElement;
            if (focused == null || focused.Current.ProcessId == Environment.ProcessId ||
                focused.Current.IsPassword || !focused.Current.IsEnabled ||
                focused.Current.ControlType != ControlType.Edit ||
                !focused.TryGetCurrentPattern(ValuePattern.Pattern, out var pattern) ||
                ((ValuePattern)pattern).Current.IsReadOnly)
            {
                ClearTarget("Select a supported editable text field in another app.");
                return;
            }

            var value = ((ValuePattern)pattern).Current.Value;
            if (value.Length > MaxTextLength)
            {
                ClearTarget("This field is too large to analyze.");
                return;
            }

            if (target != null && targetWindow == foreground && target.Equals(focused) && snapshot == value) return;
            target = focused;
            targetWindow = foreground;
            snapshot = value;
            lastStatus = null;
            revision++;
            Send(new { type = "snapshot", revision, text = value });
        }
        catch (Exception ex) when (ex is ElementNotAvailableException or InvalidOperationException or COMException)
        {
            ClearTarget("The focused field is unavailable.");
        }
    }

    private void Apply(long requestedRevision, string? replacement)
    {
        if (!enabled || target == null || snapshot == null || replacement == null ||
            replacement.Length > MaxTextLength || requestedRevision != revision ||
            GetForegroundWindow() != new WindowInteropHelper(this).Handle)
        {
            ClearTarget("The field changed or is no longer active. Select it again.");
            return;
        }

        try
        {
            if (target.Current.IsPassword || !target.Current.IsEnabled ||
                !target.TryGetCurrentPattern(ValuePattern.Pattern, out var pattern))
                throw new InvalidOperationException();
            var valuePattern = (ValuePattern)pattern;
            if (valuePattern.Current.IsReadOnly || valuePattern.Current.Value != snapshot)
            {
                ClearTarget("The field changed. Select it again before applying a suggestion.");
                return;
            }
            valuePattern.SetValue(replacement);
            snapshot = replacement;
            revision++;
            Send(new { type = "snapshot", revision, text = replacement });
        }
        catch (Exception ex) when (ex is ElementNotAvailableException or InvalidOperationException or COMException)
        {
            ClearTarget("Could not update this field. Select it again or edit it manually.");
        }
    }

    private void ClearTarget(string status)
    {
        if (target == null && snapshot == null && lastStatus == status) return;
        target = null;
        targetWindow = IntPtr.Zero;
        snapshot = null;
        lastStatus = status;
        revision++;
        Send(new { type = "clear", status });
    }

    private void SendStatus(string status) => Send(new { type = "status", status });

    private void Send(object message)
    {
        if (Panel.CoreWebView2 != null)
            Panel.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(message));
    }
}
