import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReportView } from '../core/report-data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const CHUNK_DIR = path.join(ROOT, 'ui', 'chunks');
const SUBCOMMANDS = manifest.cli.subcommands.map((s) => s.name);
const ELEMENT_IDS = manifest.ui.elements.map((e) => e.id);
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

// Check this owner's flat frontmatter. The installed plugin skill runs full SSSS validation.
function readChunk(file) {
  const text = fs.readFileSync(file, 'utf8');
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  assert.ok(match, `${file}: frontmatter fenced by ---`);
  const meta = {};
  const rawLines = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const at = line.indexOf(':');
    assert.ok(at > 0, `${file}: frontmatter line "${line}"`);
    const key = line.slice(0, at).trim();
    const raw = line.slice(at + 1).trim();
    rawLines[key] = raw;
    const unquote = (value) => value.trim().replace(/^['"]|['"]$/g, '');
    meta[key] = raw.startsWith('[') ? raw.slice(1, -1).split(',').map(unquote) : unquote(raw);
  }
  return { meta, rawLines, body: match[2] };
}

// Every top-level field buildReportView emits for a real, complete report.
function verifiedStatusFields() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-chunks-'));
  try {
    const file = path.join(dir, 'latest.json');
    fs.writeFileSync(file, JSON.stringify({
      repoRoot: dir, tier: 'fast', gitHead: 'a'.repeat(40), toolchain: { node: process.version },
      startedAt: '2026-11-08T00:00:00.000Z', finishedAt: '2026-11-08T00:00:05.000Z', durationMs: 5000,
      sourceFileCount: 3, ranChecks: ['syntax'], skippedChecks: [{ id: 'test', tier: 'full' }],
      checks: [{ id: 'syntax', ok: false, exitCode: 1, durationMs: 10, scanned: 3 }],
      findings: [{ check: 'syntax', file: 'a.mjs', line: 1, code: 'E1', message: 'bad' }], totalFindings: 1,
    }));
    // The view refuses a report from another repository; the fixture directory is this report's own.
    return Object.keys(buildReportView(file, { inspectGit: false, cwd: dir }));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('ui.home names a declared panel whose module exists', () => {
  assert.equal(typeof manifest.ui.home, 'string');
  const home = manifest.ui.elements.find((e) => e.id === manifest.ui.home);
  assert.ok(home, `ui.home "${manifest.ui.home}" is a declared element`);
  assert.equal(home.kind, 'panel');
  const source = fs.readFileSync(path.join(ROOT, home.module), 'utf8');
  assert.ok(source.includes(`customElements.define('${home.tag}'`), 'home module defines its tag');
  assert.ok(source.includes("this.host.run('report'"), 'legacy dashboard reads the genuine cached gate report');
  assert.ok(source.includes("this.host.run('home-summary'"), 'scoped Home reads only the minimized summary');
  assert.deepEqual(manifest.native_home_reads,['home-summary']);
  assert.equal(home.props.host.required,true);
  assert.ok(!/host\.run\(\s*'check'/.test(source), 'home never routes to config check');
});

test('the report panel and Auth session declaration accompany the Home', () => {
  assert.ok(ELEMENT_IDS.includes('code-quality-report'));
  assert.equal(manifest.auth.plugin, 'auth');
  assert.equal(manifest.auth.session_verification, true);
  assert.equal(manifest.card_face, undefined);
  assert.ok(manifest.ui.elements.every(element => element.kind !== 'card'));
});

test('one chunk per declared subcommand, each matching the chunk contract', () => {
  const files = fs.readdirSync(CHUNK_DIR).filter((f) => f.endsWith('.md')).sort();
  assert.deepEqual(files, SUBCOMMANDS.map((s) => `${s}.md`).sort());
  const fields = new Set(verifiedStatusFields());
  const bound = new Set();
  for (const file of files) {
    const full = path.join(CHUNK_DIR, file);
    const { meta, rawLines, body } = readChunk(full);
    assert.equal(meta.type, 'ui-chunk:chunk', file);
    assert.equal(meta.plugin, 'code-quality', file);
    assert.equal(meta.id, file.replace(/\.md$/, ''), file);
    for (const key of ['title', 'description']) assert.ok(typeof meta[key] === 'string' && meta[key].length > 0, `${file} ${key}`);
    assert.ok(Array.isArray(meta.intents) && meta.intents.length > 0 && meta.intents.every((i) => typeof i === 'string' && i), `${file} intents`);
    assert.deepEqual(meta.surfaces, ['page'], file);
    assert.match(rawLines.timestamp, /^['"]/, `${file} timestamp is quoted`);
    assert.match(meta.timestamp, ISO, `${file} timestamp`);
    assert.ok(Array.isArray(meta.operations) && meta.operations.length > 0, `${file} operations`);
    for (const op of meta.operations) assert.ok(SUBCOMMANDS.includes(op), `${file} operation ${op} is declared`);
    assert.ok(meta.operations.includes(meta.id), `${file} covers its own operation`);
    if (meta.panel) assert.ok(ELEMENT_IDS.includes(meta.panel), `${file} panel ${meta.panel} is declared`);
    if (meta.data !== undefined) {
      assert.ok(Array.isArray(meta.data) && meta.data.length > 0, `${file} data`);
      for (const ref of meta.data) {
        const m = /^report:\/([A-Za-z]+)$/.exec(ref);
        assert.ok(m, `${file} data ${ref} is report:/<field>`);
        assert.ok(fields.has(m[1]), `${file} data ${ref} is a verified field`);
        bound.add(m[1]);
      }
    }
    assert.match(body.trim(), /^<section[\s>]/, `${file} contains raw HTML`);
    const cssBody = body.replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, '');
    for (const prop of cssBody.match(/--[a-z][a-z0-9-]*/g) || []) {
      if (prop === '--dry-run' || prop === '--apply') continue;
      assert.ok(prop.startsWith('--color-'), `${file} CSS binds only --color-* (${prop})`);
    }
    assert.ok(body.includes('data-design-component='), `${file} tags its design component`);
  }
  for (const field of ['status', 'gitHead', 'currentHead', 'gates', 'blockingFindings', 'findings']) {
    assert.ok(bound.has(field), `Home advertises ${field}`);
  }
});

test('root DESIGN.md declares the tokens the chunks and Home use, and ships', () => {
  const design = fs.readFileSync(path.join(ROOT, 'DESIGN.md'), 'utf8');
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(design);
  assert.ok(fm, 'DESIGN.md has YAML frontmatter');
  assert.match(fm[1], /^tokens:$/m);
  const tokens = new Set([...fm[1].matchAll(/^ {2}([a-z][a-z0-9-]*):\s*"[^"]+"$/gm)].map((m) => m[1]));
  const used = new Set();
  for (const file of fs.readdirSync(CHUNK_DIR)) {
    for (const m of fs.readFileSync(path.join(CHUNK_DIR, file), 'utf8').matchAll(/--(color-[a-z0-9-]+)/g)) used.add(m[1]);
  }
  for (const m of fs.readFileSync(path.join(ROOT, 'ui', 'home.mjs'), 'utf8').matchAll(/--(color-[a-z0-9-]+)/g)) used.add(m[1]);
  for (const token of used) assert.ok(tokens.has(token), `DESIGN.md defines ${token}`);
  assert.ok(pkg.files.includes('DESIGN.md'), 'package ships DESIGN.md');
  assert.ok(pkg.files.includes('ui/'), 'package ships ui/ (chunks and Home)');
  assert.equal(manifest.ui.design_tokens, 'DESIGN.md');
});
