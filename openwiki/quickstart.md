---
type: guide
title: Quickstart Guide
description: A routing map and links to major domains in OpenWiki
tags: [getting-started]
sources:
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-cli
    resource: repo://cli.mjs
generated: { by: "openwiki/0.7.3", at: "2026-10-31T00:55:12.846Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-12T23:01:51.516Z
---

# Quickstart Guide

This wiki documents the Code Quality plugin (`tr-plugin-code-quality`): it runs a repository's configured quality gates once, writes an honest report, tracks gate coverage across registered projects, and watches quality across Mesh nodes.

## Everyday commands

- `total-recall code-quality run [--tier fast|full] [--repo <path>] [--json]` runs the gates (default `fast`; `full` runs every configured gate).
- `total-recall code-quality report [--json | --runs]` reads the last report and never starts a check.
- `total-recall code-quality ensure`, `coverage`, `status`, `plugin-check` set up and inspect gates.
- `total-recall code-quality fleet-report`, `fleet-watch`, `repair`, `repair-watch` cover the Mesh fleet.

## Architecture

- [Architecture index](architecture/index.md)
  - [Agent runtime](architecture/agent-runtime.md): CLI verbs, state resolution, host binding.
  - [Plugin core](architecture/plugin-core.md): the check runner, tiers, monitoring, report statuses.
  - [Gate coverage and setup](architecture/coverage-and-setup.md)
  - [Fleet status and repair](architecture/fleet-and-repair.md)

## Workflows

- [Workflows index](workflows/index.md)
  - [Testing workflow](workflows/testing.md)

## Other pages

- [Architecture (this brain)](architecture.md), [Memory](memory.md), [Skills](skills.md), [IDE](ide.md), [Secrets](secrets.md)
