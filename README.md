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

### Run the packaged app

On 64-bit Windows, run `builds/windows-x64/CadenceWrite.exe`. The executable includes
the studio, local server, and .NET runtime; Node.js and the .NET SDK are not needed to
run it. The Microsoft Edge WebView2 runtime must be installed. The app binds only to
`127.0.0.1:43179`; if that port is in use, it will report an error rather than connect
to another server. The System Overlay tab is a simulation; use the separate overlay
window for supported external applications.

The optional AI functions use the `GEMINI_API_KEY` environment variable present when
the executable starts. Instant suggestions work without it. The bundled server serves
only the app and rejects cross-origin API requests.

### Build from source

Install Node.js 20.19 or newer and the .NET 8 SDK, then run:

```powershell
npm install --legacy-peer-deps
npm run package:windows
```

This creates `builds/windows-x64/CadenceWrite.exe`. To exercise the embedded server
after building the web app, run:

```powershell
dotnet run --project windows/tests/ServerCheck.csproj
```

## Languages

The studio defaults to automatic English/German detection; the Windows overlay uses the
same setting. Choose a language manually in the studio for short, ambiguous, or mixed
text. Automatic detection is heuristic and may report **Undetermined**, in which case
only custom rules and personal word preferences are applied. Local German checks cover
a small set of common errors and style phrases, not comprehensive grammar checking.
Personal rules can be written in either language.
