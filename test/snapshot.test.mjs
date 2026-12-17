import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import snapshot, { buildSnapshot, isDenied, listPackageFiles, manifestOf, resolveTarget, snapshotInstallCommand, PLUGINS_REL } from '../commands/snapshot.mjs';

function repo(t, files, ignore = '') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-snap-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...a) => execFileSync('git', ['-C', dir, ...a], { stdio: 'pipe' });
  git('init', '-q');
  git('config', 'user.email', 't@t'); git('config', 'user.name', 't');
  if (ignore) fs.writeFileSync(path.join(dir, '.gitignore'), ignore);
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
  return { dir, git };
}

test('ships tracked and untracked source, never ignored private files, and skips deleted files', (t) => {
  const r = repo(t, { 'src/a.mjs': 'a', '.env': 'SECRET=1', '.env.example': 'SECRET=', 'gone.txt': 'x', '.agent/skills/total-recall/config/secrets.enc': 'x' }, '.env\n.agent/\n');
  r.git('add', 'src/a.mjs', '.env.example', 'gone.txt', '.gitignore'); r.git('commit', '-qm', 'init');
  fs.rmSync(path.join(r.dir, 'gone.txt'));
  fs.writeFileSync(path.join(r.dir, 'src', 'new.mjs'), 'n');
  const { entries, denied } = buildSnapshot(r.dir);
  const rels = entries.map((e) => e.rel).sort();
  assert.deepEqual(rels, ['.env.example', '.gitignore', 'src/a.mjs', 'src/new.mjs']);
  assert.deepEqual(denied, []);
});

test('adds git-ignored files the npm package ships, still deny-checked', (t) => {
  const r = repo(t, { 'package.json': JSON.stringify({ name: 'p', version: '1.0.0', files: ['bin', 'scaffold'] }), 'bin/x.mjs': 'x', 'scaffold/.agent/skills/total-recall/plugins/auth/plugin.json': '{}', '.env': 'K=1' }, '.agent/\n.env\n');
  r.git('add', 'package.json', 'bin', '.gitignore'); r.git('commit', '-qm', 'init');
  const rels = buildSnapshot(r.dir).entries.map((e) => e.rel.split(path.sep).join('/'));
  assert.ok(rels.includes('scaffold/.agent/skills/total-recall/plugins/auth/plugin.json'));
  assert.ok(!rels.includes('.env'));
  fs.mkdirSync(path.join(r.dir, 'scaffold', 'k'), { recursive: true });
  fs.writeFileSync(path.join(r.dir, 'scaffold', 'k', 'server.pem'), 'x');
  assert.ok(buildSnapshot(r.dir).denied.includes(path.join('scaffold', 'k', 'server.pem')));
});

test('follows linked plugin repositories through their own git file lists', (t) => {
  const plugin = repo(t, { 'plugin.json': '{}', 'src/p.mjs': 'p', '.env': 'K=1' }, '.env\nnode_modules/\n');
  plugin.git('add', '.'); plugin.git('commit', '-qm', 'p');
  fs.mkdirSync(path.join(plugin.dir, 'node_modules', 'x'), { recursive: true });
  fs.writeFileSync(path.join(plugin.dir, 'node_modules', 'x', 'i.js'), 'x');
  const core = repo(t, { 'bin/x.mjs': 'x' }, '.agent/\n');
  core.git('add', '.'); core.git('commit', '-qm', 'c');
  fs.mkdirSync(path.join(core.dir, PLUGINS_REL), { recursive: true });
  fs.symlinkSync(plugin.dir, path.join(core.dir, PLUGINS_REL, 'demo'));
  fs.symlinkSync(path.join(core.dir, 'missing'), path.join(core.dir, PLUGINS_REL, 'broken'));
  const { entries, warnings } = buildSnapshot(core.dir);
  const rels = entries.map((e) => e.rel.split(path.sep).join('/')).sort();
  assert.ok(rels.includes('.agent/skills/total-recall/plugins/demo/src/p.mjs'));
  assert.ok(!rels.some((r) => r.includes('node_modules') || r.endsWith('/.env')));
  assert.match(warnings.join('\n'), /broken: link target is missing/);
});

test('accepts both npm inventory formats and rejects incomplete inventories', (t) => {
  const { dir } = repo(t, { 'package.json': '{"name":"p","version":"1.0.0"}', 'bin/entry.mjs': 'x' });
  const inventory = { name: 'p', files: [{ path: 'bin/entry.mjs' }] };
  const read = (response) => listPackageFiles(dir, () => ({ status: 0, stdout: `npm notice fixture\n${JSON.stringify(response)}` }));
  for (const response of [[inventory], { p: inventory }]) {
    assert.deepEqual(read(response), [path.join('bin', 'entry.mjs')]);
  }
  assert.throws(() => read({ p: { name: 'p' } }), /one valid package inventory/);
  assert.throws(() => read([inventory, inventory]), /one valid package inventory/);
});

test('refuses the whole snapshot when a secret-looking file is tracked anyway', (t) => {
  const r = repo(t, { 'src/a.mjs': 'a', '.env': 'SECRET=1' });
  r.git('add', '-f', '.'); r.git('commit', '-qm', 'oops');
  assert.throws(() => snapshot(['--dry-run'], { root: r.dir }), /Refusing to snapshot[\s\S]*\.env/);
});

test('deny list catches the private patterns and allows examples', () => {
  for (const p of ['.env', 'a/.env.local', 'tr.env', 'x/secrets.enc', 'k.pem', 'id_ed25519', '.agent/skills/total-recall/browser-profile/Default/Cookies', '.agent/skills/total-recall/logs/a.jsonl']) assert.equal(isDenied(p), true, p);
  for (const p of ['.env.example', 'src/env.mjs', 'docs/keys.md', 'scaffold/.agent/skills/total-recall/memory-vault/invariants/x.md']) assert.equal(isDenied(p), false, p);
});

test('manifest lists a sha256 per file in path order', (t) => {
  const r = repo(t, { 'b.txt': 'b', 'a.txt': 'a' });
  const m = manifestOf([{ src: path.join(r.dir, 'b.txt'), rel: 'b.txt' }, { src: path.join(r.dir, 'a.txt'), rel: 'a.txt' }]);
  assert.match(m, /^[0-9a-f]{64} {2}a\.txt\n[0-9a-f]{64} {2}b\.txt\n$/);
});

test('preserves source timestamps so snapshot order cannot invalidate a current bundle', (t) => {
  const r = repo(t, { 'frontend/src/a.js': 'source', 'frontend/dist/a.js': 'bundle' });
  const source = path.join(r.dir, 'frontend/src/a.js');
  const bundle = path.join(r.dir, 'frontend/dist/a.js');
  fs.utimesSync(source, new Date('2024-01-01'), new Date('2024-01-01'));
  fs.utimesSync(bundle, new Date('2024-01-02'), new Date('2024-01-02'));
  let checked = false;
  const run = (cmd, args, options) => {
    if (cmd === 'ssh') return { status: 0 };
    if (cmd === 'rsync') {
      const stage = args.at(-2);
      assert.equal(fs.statSync(path.join(stage, 'frontend/src/a.js')).mtimeMs, fs.statSync(source).mtimeMs);
      assert.equal(fs.statSync(path.join(stage, 'frontend/dist/a.js')).mtimeMs, fs.statSync(bundle).mtimeMs);
      checked = true;
      return { status: 0 };
    }
    return spawnSync(cmd, args, options);
  };
  snapshot(['--host', 'test@build.example', '--name', 'timestamp-regression'], { root: r.dir, run });
  assert.equal(checked, true);
});

test('target comes from recorded mesh access or an explicit user@host, never a guess', () => {
  const access = () => ({ status: 0, stdout: 'noise\n{\n  "user": "u",\n  "host": "192.0.2.9",\n  "port": 22,\n  "identity_file": "/k"\n}\n' });
  assert.deepEqual(resolveTarget(['--node', 'mini'], access), { user: 'u', host: '192.0.2.9', port: 22, identity: '/k' });
  assert.throws(() => resolveTarget(['--node', 'x'], () => ({ status: 1, stdout: 'No mesh node' })), /No recorded mesh access/);
  assert.throws(() => resolveTarget([]), /--node/);
  assert.throws(() => resolveTarget(['--host', 'bad host']), /user@host/);
  assert.deepEqual(resolveTarget(['--host', 'me@h.example.com', '--port', '2200']), { user: 'me', host: 'h.example.com', port: 2200, identity: null });
});

test('private versionless pnpm workspace snapshots exact source without npm packing', (t) => {
  const manifest=JSON.stringify({name:'private-workspace',private:true,packageManager:'pnpm@12.29.0'});
  const r=repo(t,{'package.json':manifest,'pnpm-workspace.yaml':'packages: [apps/*]\n','pnpm-lock.yaml':'lockfileVersion: "9.0"\n','apps/web/package.json':'{"name":"web"}','apps/web/src.js':'source','.env':'private'},'.env\n');
  const run=(cmd,args,opts)=>{
    assert.notEqual(cmd,'npm');
    return spawnSync(cmd,args,opts);
  };
  const result=snapshot(['--dry-run','--install'],{root:r.dir,run});
  assert.equal(result.installCommand,'pnpm install --frozen-lockfile');
  assert.ok(result.files>=5);
  assert.equal(fs.readFileSync(path.join(r.dir,'package.json'),'utf8'),manifest);
  assert.ok(!buildSnapshot(r.dir,{run}).entries.some(e=>e.rel==='.env'));
});

test('package errors still fail closed outside the private workspace exception',(t)=>{
  const r=repo(t,{'package.json':'{"name":"public-project"}','pnpm-workspace.yaml':'packages: [apps/*]'});
  assert.throws(()=>listPackageFiles(r.dir,()=>({status:1,stderr:'Invalid package'})),/npm pack --dry-run failed/);
});

test('frozen remote install requires supported matching lock and explicit pnpm pin',(t)=>{
  const r=repo(t,{'package.json':'{"private":true,"packageManager":"pnpm@12.29.0"}','pnpm-lock.yaml':'lock'});
  assert.equal(snapshotInstallCommand(r.dir),'pnpm install --frozen-lockfile');
  fs.writeFileSync(path.join(r.dir,'package-lock.json'),'{}');
  assert.equal(snapshotInstallCommand(r.dir),'pnpm install --frozen-lockfile');
  fs.writeFileSync(path.join(r.dir,'package.json'),'{}');
  assert.throws(()=>snapshotInstallCommand(r.dir),/one matching/);
  fs.writeFileSync(path.join(r.dir,'package.json'),'{"private":true,"packageManager":"pnpm@12.29.0"}');
  fs.rmSync(path.join(r.dir,'pnpm-lock.yaml'));
  assert.throws(()=>snapshotInstallCommand(r.dir),/one matching/);
  fs.writeFileSync(path.join(r.dir,'package.json'),'{"name":"npm-fixture"}');
  assert.equal(snapshotInstallCommand(r.dir),'npm ci --include=dev --no-audit --no-fund');
});

test('rejects linked repository live-brain state using its source-relative path',(t)=>{
  const plugin=repo(t,{'.agent/skills/total-recall/memory-project/private.md':'fixture','src.js':'source'});
  const core=repo(t,{'src.js':'root'},'.agent/\n');
  fs.mkdirSync(path.join(core.dir,PLUGINS_REL),{recursive:true});
  fs.symlinkSync(plugin.dir,path.join(core.dir,PLUGINS_REL,'demo'));
  assert.throws(()=>snapshot(['--dry-run'],{root:core.dir}),/Refusing to snapshot/);
});

test('rejects parent directory names before any transport',(t)=>{
  const r=repo(t,{'src.js':'source'});
  for(const name of ['.','..','-bad'])assert.throws(()=>snapshot(['--dry-run','--name',name],{root:r.dir}),/--name/);
});

test('remote command uses frozen pnpm and manifest describes staged files',(t)=>{
  const r=repo(t,{'package.json':'{"name":"private","private":true,"packageManager":"pnpm@12.29.0"}','pnpm-workspace.yaml':'packages: [apps/*]','pnpm-lock.yaml':'lock'});
  let installed=false;
  const run=(cmd,args,opts)=>{
    if(cmd==='ssh'){if(args.at(-1).includes('pnpm install --frozen-lockfile'))installed=true;return {status:0};}
    if(cmd==='rsync'){
      const stage=args.at(-2);
      const manifest=fs.readFileSync(path.join(stage,'source.sha256'),'utf8');
      assert.match(manifest,/  pnpm-lock.yaml\n/);
      return {status:0};
    }
    return spawnSync(cmd,args,opts);
  };
  const result=snapshot(['--host','test@build.example','--install','--name','private-fixture'],{root:r.dir,run});
  assert.equal(installed,true);
  assert.equal(result.installed,true);
});

test('explicit source-only omits live brain state but does not relax secret refusal',(t)=>{
  const r=repo(t,{'src.js':'source','.agent/skills/total-recall/config/local.json':'private fixture','.agent/skills/total-recall/memory-inbox/pending/a.md':'private fixture','.agent/skills/code-quality/config.json':'{}','scaffold/.agent/skills/total-recall/memory-vault/seed.md':'curated'});
  assert.throws(()=>snapshot(['--dry-run'],{root:r.dir}),/Refusing to snapshot/);
  const source=buildSnapshot(r.dir,{sourceOnly:true});
  assert.equal(source.excludedLiveState,2);
  assert.equal(source.denied.length,0);
  assert.ok(source.entries.some(e=>e.rel==='scaffold/.agent/skills/total-recall/memory-vault/seed.md'));
  assert.ok(source.entries.some(e=>e.rel==='.agent/skills/code-quality/config.json'));
  assert.equal(source.entries.filter(e=>e.rel==='.agent/skills/code-quality/config.json').length,1);
  fs.writeFileSync(path.join(r.dir,'.env'),'secret fixture');
  assert.throws(()=>snapshot(['--dry-run','--source-only'],{root:r.dir}),/Refusing to snapshot/);
});

test('explicit environment omission never transfers environment files or relaxes other denies',(t)=>{
  const r=repo(t,{'src.js':'source','.env.test':'fixture','apps/web/.env.local.example':'fixture','tr.env':'fixture'});
  assert.throws(()=>snapshot(['--dry-run','--omit-env'],{root:r.dir}),/requires --source-only/);
  const result=snapshot(['--dry-run','--source-only','--omit-env'],{root:r.dir});
  assert.deepEqual(result.excludedEnv,['.env.test','apps/web/.env.local.example','tr.env']);
  assert.equal(result.files,1);
  fs.writeFileSync(path.join(r.dir,'private.pem'),'fixture');
  assert.throws(()=>snapshot(['--dry-run','--source-only','--omit-env'],{root:r.dir}),/Refusing to snapshot/);
});

test('source-only transfer requires explicit reviewed path scope; exclusions match exact paths',(t)=>{
  const r=repo(t,{'package.json':'{"name":"workspace","private":true,"workspaces":["apps/*"]}','apps/web/server/tickets.ts':'source','apps/web/db-data-e2e/data':'private fixture','apps/web/server-extra/file':'not selected','vault/customer.md':'private fixture','docs/private.md':'private fixture'});
  assert.throws(()=>snapshot(['--source-only','--host','test@build.example'],{root:r.dir}),/explicit --include-path/);
  const result=snapshot(['--source-only','--dry-run','--include-path','apps/web','--exclude-path','apps/web/db-data-e2e','--exclude-path','apps/web/server-extra','--include-path','package.json'],{root:r.dir});
  assert.equal(result.files,2);
  assert.equal(result.excludedScope,4);
  assert.deepEqual(result.includePaths,['apps/web','package.json']);
  assert.equal(buildSnapshot(r.dir,{sourceOnly:true,includePaths:['apps/web/server']}).entries.length,1);
  for(const bad of ['../vault','/vault','apps/../vault','apps//web','apps/','-bad'])assert.throws(()=>buildSnapshot(r.dir,{sourceOnly:true,includePaths:[bad]}),/Invalid snapshot scope/);
  assert.throws(()=>buildSnapshot(r.dir,{sourceOnly:true,includePaths:['missing']}),/no eligible files/);
  assert.throws(()=>snapshot(['--dry-run','--source-only','--include-path'],{root:r.dir}),/requires a relative path/);
  assert.throws(()=>buildSnapshot(r.dir,{includePaths:['apps/web']}),/require --source-only/);
});

test('scoped install refuses absent selected manifest or workspace lock',(t)=>{
  const r=repo(t,{'package.json':'{"name":"workspace","private":true,"packageManager":"pnpm@12.29.0"}','pnpm-workspace.yaml':'packages: [apps/*]','pnpm-lock.yaml':'lock','apps/web/package.json':'{"name":"web"}'});
  assert.throws(()=>snapshot(['--dry-run','--source-only','--include-path','apps','--install'],{root:r.dir}),/include manifest and selected lockfile/);
  assert.throws(()=>snapshot(['--dry-run','--source-only','--include-path','package.json','--include-path','pnpm-lock.yaml','--install'],{root:r.dir}),/include pnpm-workspace/);
});
test('receiving checksum failure prevents installation',(t)=>{
  const r=repo(t,{'package.json':'{"name":"p","version":"1.0.0"}','package-lock.json':'{}'});
  const commands=[];
  const run=(cmd,args,opts)=>{
    if(cmd==='ssh'){
      commands.push(args.at(-1));
      return {status:args.at(-1).includes('sha256sum -c')?1:0};
    }
    if(cmd==='rsync')return {status:0};
    return spawnSync(cmd,args,opts);
  };
  assert.throws(()=>snapshot(['--host','test@build.example','--name','checksum-failure','--install'],{root:r.dir,run}),/Remote source manifest verification failed/);
  assert.equal(commands.some(c=>c.includes('npm ci')),false);
});
