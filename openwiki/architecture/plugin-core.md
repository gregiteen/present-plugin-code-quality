---
type: plugin architecture
title: Plugin Core Architecture  
description: Core components and mechanisms of the code quality plugin
tags: [plugin, architecture, code quality]
sources:
  - id: openwiki-source-1d1d8c47c1b202de9562f6cc
    resource: repo://core/check.mjs
  - id: openwiki-source-4639a01ffe2751b4aef4b2d3
    resource: repo://core/config.schema.json
  - id: openwiki-source-012ab244335a711a53107739
    resource: repo://core/report.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-07T21:30:52.563Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-12T21:00:59.371Z
---

## Overview

The code quality plugin provides automated code quality checks and reporting. Its core components are:

- **Check Runner (`check.mjs`)**: Executes code quality checks in a one-shot manner, designed to run as a background job
- **Report Generator (`report.mjs`)**: Reads and analyzes check results to identify issues and guide remediation  
- **Configuration (`config.schema.json`)**: Defines the plugin's configuration schema and supported checks

Key architectural aspects:

### One-Shot Execution
`check.mjs` runs checks exactly once then exits, unlike continuous analysis tools. This ensures reports reflect the current state after changes rather than periodic snapshots.

### Check Configuration  
The plugin supports multiple check types (`command`, `grep-forbid`) with configurable properties:
- Execution details (command, cwd, env)
- Reporting parsers (tsc, eslint, flake8 etc.)
- Resource constraints (timeout, memory)  
- Coverage scope (all files, changed files only)

### Report Analysis
`report.mjs` provides several views of check results:
- Files sorted by issue severity
- Issues grouped by type  
- Check-specific raw output
- Machine-readable JSON format

References:
- Implementation: [repo://core/check.mjs]
- Configuration: [repo://core/config.schema.json] 
- Reporting: [repo://core/report.mjs]
