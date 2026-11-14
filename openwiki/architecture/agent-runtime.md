---
type: runtime
title: Agent Runtime Architecture
description: Implements and manages agent lifecycle, execution, and integration with the platform and skills ecosystem.
tags: [runtime, agent]
verified:
  - by: openwiki/0.7.3
    at: 2026-11-12T22:32:11.884Z
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
  - id: openwiki-source-e79fc5138539ff27b6baa546
    resource: repo://commands/run-core.mjs
  - id: openwiki-source-4639a01ffe2751b4aef4b2d3
    resource: repo://core/config.schema.json
  - id: openwiki-source-1652c3049ac5c13c5ec98598
    resource: repo://core/state.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-10T19:01:06.120Z" }
---

## Overview

The Agent Runtime manages the lifecycle and execution context for agents in the Total Recall platform. It provides an execution environment, integrates with skills and UI components, and handles configuration and state management.

## Core Components

### Execution Environment

The runtime provides:

- Skill execution context
- Configuration management via core/config.schema.json
- Command routing and execution
- Background task orchestration 

Key entrypoints:
- CLI interface (`cli.mjs`)
- UI integration points (`plugin.json` UI elements)

### Configuration Subsystem

Defined in `core/config.schema.json`, the configuration subsystem:

- Provides strongly-typed repo-layer configuration
- Validates configuration against schema
- Handles config persistence and versioning
- Enables config inspection and modification through CLI commands

### Command Processing

The runtime provides a command interface (`cli.mjs`) with verbs:

- `report`: Fetch and display gate reports
- `snapshot`: Manage source snapshots
- `gate`: Manage quality gates
- `config`: Manage runtime configuration 

Commands integrate with skill-specific handlers while maintaining runtime consistency.

### UI Integration  

Defined in `plugin.json`, the runtime integrates with platform UI through:

- Report panels
- Interactive cards
- Status indicators
- Action controls

## Lifecycle

The runtime manages agent lifecycle phases:

1. Initialization:
   - Load configuration
   - Register skill handlers
   - Establish UI bindings

2. Execution:
   - Route commands to handlers
   - Manage background tasks
   - Maintain state consistency

3. Termination:
   - Clean up resources
   - Persist state
   - Dispatch termination events

The runtime persists state across invocations through the project vault and configuration files.

## Integration Points

Key integration interfaces:

- Configuration schema (`core/config.schema.json`)
- CLI command interface (`cli.mjs`)  
- UI elements (`plugin.json`)
- Event hooks
- Data persistence

These interfaces allow skills to extend runtime functionality while maintaining platform consistency.
