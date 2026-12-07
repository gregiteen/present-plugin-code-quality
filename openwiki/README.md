---
title: About the Code Quality OpenWiki
description: This wiki documents the shared gate runner, repository configuration, and fleet operations.
type: overview
tags: [code-quality, openwiki]
---

# About the Code Quality OpenWiki

Code Quality is a Total Recall plugin. The plugin ships the runner, report reader, detector, and configuration schema. Each target repository keeps its own gates and local run state. Start with the [quickstart](quickstart.md) or browse the [index](index.md). [Package metadata](../package.json) · [Repository README](../README.md) · [Plugin manifest](../plugin.json)

## Revision and refresh inputs

This wiki describes commit `03d5bf583d243460a018541bdd34eaffcb663926`. At that revision the plugin version is `0.4.4`. The package pins `@gregiteen/ssss-cli` to `0.14.8` and declares `total-recall-brain` `3.52.20` as a development dependency. [Package metadata](../package.json) · [Plugin manifest](../plugin.json)

The repository's `.openwikiignore` excludes dependency lockfiles and generated instruction and skill copies from the wiki's source set. The repository ignore file also lists three local OpenWiki refresh files under `openwiki/`. [OpenWiki ignore rules](../.openwikiignore) · [Git ignore rules](../.gitignore)
