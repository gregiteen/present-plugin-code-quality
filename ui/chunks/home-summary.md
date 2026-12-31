---
type: ui-chunk:chunk
plugin: code-quality
id: home-summary
title: Quality summary
description: Read selected repository cached gate and finding counts without diagnostics or execution.
timestamp: '2026-12-31T15:53:00Z'
intents: [read scoped quality summary, check cached quality, check gate counts]
surfaces: [page]
operations: [home-summary]
panel: code-quality-home
---
<section data-design-component="report">
  <h2>Quality summary</h2>
  <p>Refresh the selected repository's minimized evidence. Detailed diagnostics and execution remain in the owning CLI.</p>
</section>
