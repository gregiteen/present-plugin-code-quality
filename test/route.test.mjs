import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  parseRouteArgs, readRoutePolicy, openPeers, selectRouteTargets, resolveAccesses, probePeers, routeRun, patternFiles, sourceRoots,
} from '../commands/route.mjs';

const digest = 'a'.repeat(64);
const image = 'sha256:' + digest;

const nodes = { nodes: [
  { id: '1', os_hostname: 'cloud', ip: 'example-a.invalid', online: true, self: false, os: 'linux', labels: [] },
  { id: '2', os_hostname: 'selfbox', ip: 'example-self.invalid', online: true, self: true, os: 'macOS', labels: [] },
  { id: '6', os_hostname: 'laptop', ip: 'example-b.invalid', online: true, self: false, os: 'macOS', labels: [] },
  { id: '8', os_hostname: 'penguin', ip: 'example-off.invalid', online: false, self: false, os: 'linux', labels: [] },
  { id: null, os_hostname: null, ip: null, online: false, self: false, vault_only: true, labels: [] },
] };

test('route flags validate and reject unknown or duplicate options', () => {
  const parsed = parseRouteArgs(['--route', 'auto', '--tier', 'full', '--wait', '900', '--json']);
  assert.equal(parsed.route, 'auto');
  assert.equal(parsed.tier, 'full');
  assert.equal(parsed.wait, 900);
  assert.equal(parsed.json, true);
  assert.throws(() => parseRouteArgs(['--route', 'nope']), /Invalid --route/);
  assert.throws(() => parseRouteArgs(['--route']), /requires a value/);
  assert.throws(() => parseRouteArgs(['--route', 'mesh', '--route', 'mesh']), /Duplicate/);
  assert.throws(() => parseRouteArgs(['--image', 'latest']), /sha256/);
  assert.throws(() => parseRouteArgs(['--node', '../bad']), /Invalid --node/);
  assert.throws(() => parseRouteArgs(['--wait', '0']), /--wait/);
  assert.throws(() => parseRouteArgs(['--bogus', 'x']), /Invalid routed run option/);
});

test('open peers are online, non-self and exclude offline or vault-only nodes', () => {
  assert.deepEqual(openPeers(nodes.nodes).map(peer => peer.name), ['cloud', 'laptop']);
  assert.deepEqual(openPeers(null), []);
});

test('auto route prefers Cloudroom-ready nodes, then open mesh machines', () => {
  const peers = openPeers(nodes.nodes);
  const accesses = { cloud: { user: 'root', host: 'example-a.invalid' }, laptop: { user: 'builder', host: 'example-b.invalid' } };
  const targets = selectRouteTargets({ route: 'auto', peers, accesses,
    cloudroom: { image }, cloudroomReady: { cloud: true } });
  assert.deepEqual(targets.map(t => `${t.kind}:${t.node}`), ['cloudroom:cloud', 'mesh:cloud', 'mesh:laptop']);
});

test('mesh route targets every open machine with recorded access, and needs an image only for cloudroom', () => {
  const peers = openPeers(nodes.nodes);
  const accesses = { laptop: { user: 'builder', host: 'example-b.invalid' } };
  assert.deepEqual(selectRouteTargets({ route: 'mesh', peers, accesses }).map(t => t.node), ['laptop']);
  assert.throws(() => selectRouteTargets({ route: 'cloudroom', peers, accesses }), /prepared image/);
  assert.deepEqual(selectRouteTargets({ route: 'cloudroom', peers,
    accesses: { cloud: { user: 'root', host: 'example-a.invalid' } }, cloudroom: { image }, cloudroomReady: { cloud: true } })
    .map(t => `${t.kind}:${t.node}`), ['cloudroom:cloud']);
});

test('a node filter selects only that node and unmatched nodes yield no target', () => {
  const peers = openPeers(nodes.nodes);
  const accesses = { cloud: { user: 'root', host: 'example-a.invalid' }, laptop: { user: 'builder', host: 'example-b.invalid' } };
  assert.deepEqual(selectRouteTargets({ route: 'mesh', peers, accesses, node: 'laptop' }).map(t => t.node), ['laptop']);
  assert.deepEqual(selectRouteTargets({ route: 'mesh', peers, accesses, node: 'example-a.invalid' }).map(t => t.node), ['cloud']);
  assert.deepEqual(selectRouteTargets({ route: 'mesh', peers, accesses, node: 'missing' }), []);
});

test('access resolution keeps only recorded logins', async () => {
  const tr = async args => args[1] === 'access'
    ? (args[2] === 'cloud'
      ? { exitCode: 0, data: { user: 'root', host: 'example-a.invalid', port: 22 } }
      : { exitCode: 1, data: null })
    : { exitCode: 0, data: null };
  const result = await resolveAccesses([{ name: 'cloud' }, { name: 'laptop' }], { tr });
  assert.deepEqual(result, { cloud: { user: 'root', host: 'example-a.invalid', port: 22 } });
});

test('probe records CLI and Cloudroom readiness per peer from one exec', async () => {
  const tr = async () => ({ exitCode: 0, data: { stdout: 'total-recall v3.52.29\n---\nCloudroom Core reachable at http://example-a.invalid:9840 (ready: true). room-cli responded.' } });
  const probes = await probePeers([{ name: 'cloud' }], { tr });
  assert.deepEqual(probes.cloud, { cli: true, cloudroom: true });
});

test('route policy rejects malformed saved values', () => {
  const read = config => readRoutePolicy('/repo', { readConfig: () => config });
  assert.deepEqual(read({ route: { mode: 'auto' } }).route, { mode: 'auto' });
  assert.deepEqual(read({}).route, null);
  assert.throws(() => read({ route: 'auto' }), /Invalid route policy/);
  assert.throws(() => read({ route: { mode: 'nope' } }), /Invalid route mode/);
  assert.throws(() => read({ route: { localFallback: 'yes' } }), /localFallback/);
  assert.throws(() => read({ route: { bogus: 1 } }), /Invalid route policy/);
});

test('routeRun fails closed when no remote target is available', async () => {
  const tr = async args => {
    if (args.includes('nodes')) return { exitCode: 0, data: { nodes: [{ os_hostname: 'cloud', online: false, self: false }] } };
    return { exitCode: 0, data: null };
  };
  const root = fs_mkRepo();
  await assert.rejects(() => routeRun(['--route', 'mesh', '--tier', 'fast', '--json'],
    { tr, cwd: root, access: async () => ({}), probe: async () => ({}) }),
  /refusing local fallback/);
});

test('routeRun uses explicit localFallback only when configured', async () => {
  const tr = async () => ({ exitCode: 0, data: { nodes: [] } });
  const root = fs_mkRepo({ route: { mode: 'mesh', localFallback: true } });
  const evidence = await routeRun(['--tier', 'fast', '--json'],
    { tr, cwd: root, access: async () => ({}), probe: async () => ({}) });
  assert.equal(evidence.ok, true);
  assert.equal(evidence.fallback, true);
  assert.equal(evidence.backend, 'local');
});

test('routeRun dispatches a mesh target as a detached job and reports the receipt', async () => {
  const root = fs_mkRepo({ route: { mode: 'mesh' } });
  const calls = [];
  const tr = async args => {
    calls.push(args);
    if (args.includes('nodes')) return { exitCode: 0, data: { nodes: [
      { os_hostname: 'cloud', ip: 'example-a.invalid', online: true, self: false },
    ] } };
    if (args.includes('exec')) return { exitCode: 0, stdout: '20261218045354-4453ba8d\nStarted on cloud' };
    if (args.includes('job')) return { exitCode: 0, data: { state: 'done', exit_code: 0, log_tail: 'ok' } };
    return { exitCode: 0, data: null };
  };
  const snapshotFn = args => ({ verified: true, name: args[args.indexOf('--name') + 1], manifestSha256: digest });
  const evidence = await routeRun(['--tier', 'fast', '--wait', '5', '--json'], {
    tr, trRaw: tr, cwd: root,
    access: async () => ({ cloud: { user: 'root', host: 'example-a.invalid' } }),
    probe: async () => ({ cloud: { cli: true, cloudroom: false } }),
    snapshotFn, sourceRootsFn: () => ['src', 'package.json'],
  });
  assert.equal(evidence.ok, true);
  assert.equal(evidence.backend, 'mesh');
  assert.equal(evidence.node, 'cloud');
  assert.equal(evidence.result.jobId, '20261218045354-4453ba8d');
  assert.ok(calls.some(args => args.includes('--detach')));
  assert.ok(calls.some(args => args.some(a => typeof a === 'string' && a.startsWith('rm -rf "$HOME/tr-checks/cq-job-'))));
});

test('selectRouteTargets refuses routing mesh gate jobs to the production droplet', () => {
  const targets = selectRouteTargets({
    route: 'mesh',
    peers: [
      { name: 'cloud.mesh.example', ip: '198.51.100.1', online: true },
      { name: 'prod-box', ip: '198.51.100.5', labels: ['production'], online: true },
      { name: 'builder', ip: '198.51.100.2', online: true },
    ],
    accesses: {
      'cloud.mesh.example': { user: 'root', host: '198.51.100.1' },
      'prod-box': { user: 'root', host: '198.51.100.5' },
      builder: { user: 'builder', host: '198.51.100.2' },
    },
  });
  assert.deepEqual(targets.map(t => t.node), ['builder']);
});

test('selectRouteTargets refuses automatic mesh routing to laptop and workstation peers', () => {
  const targets = selectRouteTargets({
    route: 'auto',
    peers: [
      { name: 'Dev MacBook Pro', hostname: 'dev-macbook-pro.example.invalid', ip: '198.51.100.6', online: true },
      { name: 'portable', ip: '198.51.100.7', role: 'laptop', online: true },
      { name: 'desk-box', ip: '198.51.100.8', labels: ['no-heavy-compute'], online: true },
      { name: 'build-host', ip: '198.51.100.2', online: true },
    ],
    accesses: {
      'Dev MacBook Pro': { user: 'dev', host: '198.51.100.6' },
      portable: { user: 'dev', host: '198.51.100.7' },
      'desk-box': { user: 'dev', host: '198.51.100.8' },
      'build-host': { user: 'builder', host: '198.51.100.2' },
    },
  });
  assert.deepEqual(targets.map(t => t.node), ['build-host']);
});

test('routeRun falls back to local when only production and laptop peers are online and localFallback is true', async () => {
  const root = fs_mkRepo({ route: { mode: 'auto', localFallback: true } });
  const tr = async args => {
    if (args.includes('nodes')) return { exitCode: 0, data: { nodes: [
      { os_hostname: 'cloud.mesh.example', ip: '198.51.100.1', online: true, self: false },
      { os_hostname: 'Dev MacBook Pro', hostname: 'dev-macbook-pro.example.invalid', ip: '198.51.100.6', online: true, self: false },
    ] } };
    return { exitCode: 0, data: null };
  };
  const evidence = await routeRun(['--tier', 'full', '--json'], {
    tr, cwd: root,
    access: async () => ({
      'cloud.mesh.example': { user: 'root', host: '198.51.100.1' },
      'Dev MacBook Pro': { user: 'dev', host: '198.51.100.6' },
    }),
    probe: async () => ({
      'cloud.mesh.example': { cli: true, cloudroom: false },
      'Dev MacBook Pro': { cli: true, cloudroom: false },
    }),
  });
  assert.equal(evidence.ok, true);
  assert.equal(evidence.backend, 'local');
  assert.equal(evidence.fallback, true);
});

test('routeRun cloudroom success imports the worker report and writes a route receipt', async () => {
  const root = fs_mkRepo({ route: { mode: 'cloudroom', includePaths: ['package.json'] }, cloudroom: { image } });
  const tr = async args => {
    if (args.includes('nodes')) return { exitCode: 0, data: { nodes: [
      { os_hostname: 'cloud', ip: 'example-a.invalid', online: true, self: false },
    ] } };
    return { exitCode: 0, data: null };
  };
  const startedAt = new Date().toISOString();
  const runCloudroomFn = async () => ({
    ok: true, runId: 'cq-test-run', diagnostics: 'ok',
    worker: { report: { schema: 3, repoRoot: '/work/source', runId: 'worker-run', tier: 'full', startedAt,
      gitHead: '0'.repeat(40), checks: [{ id: 'test', ok: true }], ranChecks: ['test'], findings: [],
      skippedChecks: [], totalFindings: 0, cleanSource: false, configDigest: digest } },
  });
  const evidence = await routeRun(['--tier', 'full', '--json'], {
    tr, trRaw: tr, cwd: root, runCloudroomFn,
    access: async () => ({ cloud: { user: 'root', host: 'example-a.invalid' } }),
    probe: async () => ({ cloud: { cli: true, cloudroom: true } }),
  });
  assert.equal(evidence.ok, true);
  assert.equal(evidence.backend, 'cloudroom');
  assert.equal(evidence.node, 'cloud');
  const written = JSON.parse(fs.readFileSync(path.join(root, '.agent', 'skills', 'code-quality', 'reports', 'latest.json'), 'utf8'));
  assert.equal(written.repoRoot, fs.realpathSync(root));
  assert.equal(written.runId, 'worker-run');
  assert.ok(fs.existsSync(path.join(root, '.agent', 'skills', 'code-quality', 'reports', 'route-cq-test-run.json')));
});

test('imported routed report points repoRoot at the local checkout so report can read it', async () => {
  const { importRemoteReport } = await import('../commands/route.mjs');
  const root = fs_mkRepo({ route: { mode: 'mesh' } });
  const remoteReport = { report: { schema: 3, repoRoot: '/root/tr-checks/cq-job-x', runId: 'r1', tier: 'full',
    startedAt: new Date().toISOString(), gitHead: '0'.repeat(40), checks: [{ id: 'test', ok: true }], ranChecks: ['test'],
    findings: [], skippedChecks: [], totalFindings: 0, cleanSource: false, configDigest: digest }, text: 'ok' };
  const receipt = await importRemoteReport(root, remoteReport, { node: 'cloud', jobId: 'job1' });
  assert.equal(receipt.runId, 'r1');
  const written = JSON.parse(fs.readFileSync(path.join(root, '.agent', 'skills', 'code-quality', 'reports', 'latest.json'), 'utf8'));
  assert.equal(written.repoRoot, root);
  assert.deepEqual(written.routed, { node: 'cloud', jobId: 'job1' });
});

test('patternFiles reads private pattern paths from the gate config and ignores unsafe ones', () => {
  const root = fs_mkRepo({ checks: [
    { id: 'a', kind: 'grep-forbid', patterns: [{ patternFile: 'docs/projects/names.txt' }, { pattern: 'x' }] },
    { id: 'b', kind: 'grep-forbid', patterns: [{ patternFile: '../escape.txt' }, { patternFile: '/absolute' }] },
  ] });
  assert.deepEqual(patternFiles(root), ['docs/projects/names.txt']);
  assert.deepEqual(patternFiles('/nonexistent'), []);
});

test('sourceRoots reduces the git inventory to safe top-level roots', () => {
  const run = () => ({ status: 0, stdout: 'src/a.mjs\0package.json\0AGENTS.md\0.env\0.env.example\0secrets.enc\0node_modules/x/y.js\0docs/projects/x.md\0tr.env\0' });
  const lstatSync = target => ({ isSymbolicLink: () => target.endsWith('AGENTS.md') });
  assert.deepEqual(sourceRoots('/repo', { run, lstatSync }), ['docs', 'package.json', 'src']);
  const failing = () => ({ status: 128, stderr: 'not a git repository' });
  assert.throws(() => sourceRoots('/repo', { run: failing }), /readable git repository/);
});

test('Mesh display names with spaces and apostrophes validate, skip laptop Cloudroom peers on auto, and honor auto localFallback on remote failure', async () => {
  assert.equal(parseRouteArgs(['--node', "Primary's Cloud Server"]).node, "Primary's Cloud Server");
  assert.equal(parseRouteArgs(['--node', "Builder\u2019s Node"]).node, "Builder\u2019s Node");
  assert.throws(() => parseRouteArgs(['--node', 'foo..bar']), /Invalid --node/);
  const peers = [
    { name: "Builder\u2019s MacBook Pro", hostname: 'builder-mbp.example.invalid', ip: '198.51.100.6', online: true },
    { name: "Primary's Cloud Server", hostname: 'cloud.example.invalid', ip: '198.51.100.1', role: 'production', online: true },
  ];
  const accesses = {
    "Builder\u2019s MacBook Pro": { user: 'dev', host: '198.51.100.6' },
    "Primary's Cloud Server": { user: 'root', host: '198.51.100.1' },
  };
  const targets = selectRouteTargets({
    route: 'auto',
    peers,
    accesses,
    cloudroom: { image },
    cloudroomReady: { "Builder\u2019s MacBook Pro": true, "Primary's Cloud Server": true },
  });
  assert.deepEqual(targets.map(t => `${t.kind}:${t.node}`), ["cloudroom:Primary's Cloud Server"]);

  const root = fs_mkRepo({ route: { mode: 'auto', localFallback: true, includePaths: ['package.json'] }, cloudroom: { image } });
  const tr = async args => args.includes('nodes')
    ? { exitCode: 0, data: { nodes: [{ os_hostname: "Primary's Cloud Server", hostname: 'cloud.example.invalid', ip: '198.51.100.1', role: 'production', online: true, self: false }] } }
    : { exitCode: 0, data: null };
  const failingCloudroom = async () => ({ ok: false, exitCode: 2, runId: 'cq-fail' });
  const evidence = await routeRun(['--tier', 'fast', '--json'], {
    tr, cwd: root, runCloudroomFn: failingCloudroom,
    access: async () => ({ "Primary's Cloud Server": { user: 'root', host: '198.51.100.1' } }),
    probe: async () => ({ "Primary's Cloud Server": { cli: true, cloudroom: true } }),
  });
  assert.equal(evidence.ok, true);
  assert.equal(evidence.local, true);
  assert.equal(evidence.fallback, true);
  assert.equal(evidence.backend, 'local');
  assert.equal(evidence.attempts[0].kind, 'cloudroom');
  assert.equal(evidence.attempts[0].ok, false);
});

function fs_mkRepo(config = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-route-'));
  const state = path.join(root, '.agent', 'skills', 'code-quality');
  fs.mkdirSync(state, { recursive: true });
  fs.writeFileSync(path.join(state, 'config.json'), JSON.stringify({ version: 3, toolchain: 'javascript', checks: [{ id: 'test' }], ...config }));
  return root;
}
