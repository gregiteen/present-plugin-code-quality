---
name: "Code Quality Gates"
plugin: code-quality
colors:
  primary: "#eab308"
  primary-strong: "#facc15"
  background: "#0f172a"
  surface: "#1e293b"
  border: "#334155"
  text: "#f8fafc"
  muted: "#94a3b8"
  accent: "#38bdf8"
  success: "#10b981"
  warning: "#f59e0b"
  danger: "#ef4444"
  on-primary: "#0f172a"
tokens:
  color-primary: "#eab308"
  color-primary-strong: "#facc15"
  color-background: "#0f172a"
  color-surface: "#1e293b"
  color-border: "#334155"
  color-text: "#f8fafc"
  color-muted: "#94a3b8"
  color-accent: "#38bdf8"
  color-success: "#10b981"
  color-warning: "#f59e0b"
  color-danger: "#ef4444"
  color-on-primary: "#0f172a"
  font-body: "\x27Space Grotesk\x27, system-ui, sans-serif"
  font-mono: "\x27JetBrains Mono\x27, \x27Fira Code\x27, monospace"
  radius-md: "8px"
  space-4: "16px"
components:
  report:
    backgroundColor: "{tokens.color-surface}"
    textColor: "{tokens.color-text}"
    rounded: "{tokens.radius-md}"
    padding: "{tokens.space-4}"
  workflow:
    backgroundColor: "{tokens.color-background}"
    textColor: "{tokens.color-text}"
    rounded: "{tokens.radius-md}"
    padding: "{tokens.space-4}"
---

# Code Quality Gates — design

The plugin\x27s own visual language, for the Home panel, the SSSS UI chunks and any
host that themes them. Values follow `branding.color` in `plugin.json` and the
card palette in `ui/DESIGN.md`.

## Scoped native Home

The scoped panel keeps the Code Quality gold accent and Space Grotesk identity,
with softened shared `--ph-obj-*` material tokens and glass rounded rectangles.
The 44px refresh control rereads the selected repository’s cached, minimized
summary; concise gate and finding counts are not substitutes for detailed CLI
diagnostics. Unavailable selections discard the previous result and never
display a passing verdict. No arbitrary commands, paths or report details are
exposed under the native scoped bridge.

## Meaning of colour

- `color-success`: a report with status `clean` and nothing else.
- `color-warning`: `partial`, `stale`, `unknown-freshness`, `zero-scope`, and skipped gates.
- `color-danger`: `failed`, `unparsed-failure`, `infrastructure`, `unreadable`, `missing`, and failing gates.
- `color-primary`: the one action that runs gates.

No colour ever signals "passing" without a `clean` report view. Absent data is
shown as absent, in `color-muted`.

## Type

`font-mono` for gate ids, file paths, revisions and commands; `font-body` for
everything else.
