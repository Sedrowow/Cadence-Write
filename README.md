# Cadence Write

Cadence Write checks text locally as you type in the studio. Select a writing style and
optionally configure personal word preferences in Style Profiles. The optional Analyze
Style button sends the studio text to Gemini; set `GEMINI_API_KEY` to enable it.

## Windows companion

The Windows companion opens the studio and a separate, always-on-top overlay. It is
disabled by default. When you enable monitoring, it reads the currently focused
supported editable field using Windows UI Automation and offers the same local rules,
language setting, personal style and custom rules as the studio. External text is not
sent to Gemini or saved by the overlay. Stop monitoring or close the overlay to stop
reading fields.

The companion supports editable controls exposing a writable UI Automation Value
pattern, not every application or rich-text editor. Password fields reported by the
application are excluded, but applications may incorrectly identify sensitive fields:
stop monitoring before entering private information. Applying a suggestion replaces
the whole field value, which can remove formatting or undo history. It checks that the
field has not changed first; review changes before continuing.

To run from source on Windows, install Node.js 20.19 or newer, the .NET 8 SDK, and the
Microsoft Edge WebView2 runtime. From the repository directory, run:

```powershell
npm install --legacy-peer-deps
$env:HOST = "127.0.0.1"
npm run dev
```

In another PowerShell window:

```powershell
dotnet run --project windows/CadenceWrite.Windows.csproj
```

Keep the local server running and enable monitoring in the overlay. Only run the
companion against a trusted local server at `http://127.0.0.1:3000`. The System Overlay
tab in the browser is a simulation, not the Windows integration.

## Languages

The studio defaults to automatic English/German detection; the Windows overlay uses the
same setting. Choose a language manually in the studio for short, ambiguous, or mixed
text. Automatic detection is heuristic and may report **Undetermined**, in which case
only custom rules and personal word preferences are applied. Local German checks cover
a small set of common errors and style phrases, not comprehensive grammar checking.
Personal rules can be written in either language.
