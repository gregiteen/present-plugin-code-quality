#!/usr/bin/env node
// Keep the checkout's historical script path on the same reader as the CLI.
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../../../../', import.meta.url)));
await import('../../../../core/report.mjs');
