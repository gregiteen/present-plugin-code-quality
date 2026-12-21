import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewNpmLock,prepCommand} from '../commands/cloudroom-prepare.mjs';
import {remoteCommand,dependencyInputsFor} from '../commands/cloudroom-run.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const pkg=JSON.stringify({name:'fixture',version:'1.0.0'});
const lock=entry=>JSON.stringify({lockfileVersion:3,packages:{'':{name:'fixture'},'node_modules/dep':entry}});
const entry={version:'1.0.0',resolved:'https://registry.npmjs.org/dep/-/dep-1.0.0.tgz',integrity:'sha512-AAAA='};
const h='a'.repeat(64);
test('preparation reviews exact public npm inputs and rejects nonpublic, linked and unverified dependencies',()=>{
  const reviewed=reviewNpmLock(pkg,lock(entry));
  assert.equal(reviewed.count,1);
  assert.match(reviewed.lockDigest,/^[a-f0-9]{64}$/);
  for(const bad of [{...entry,link:true},{...entry,resolved:'https://private.invalid/dep.tgz'},{...entry,integrity:undefined},{...entry,resolved:'file:../dep'}])
    assert.throws(()=>reviewNpmLock(pkg,lock(bad)),/dependency/);
  assert.throws(()=>reviewNpmLock(JSON.stringify({workspaces:['packages/*']}),lock(entry)),/standalone/);
});
test('preparation allows registry download only for the pinned lock, disables scripts, and has bounded owned cleanup',()=>{
  const args={name:'cq-prep-00000000-0000-4000-8000-000000000001',baseImage:'sha256:'+h,snapshotDigest:h,packageDigest:h,lockDigest:h,count:1};
  const cmd=prepCommand(args);
  for(const flag of ['--ignore-scripts','--registry=https://registry.npmjs.org/','--pull never','--cap-drop ALL','--user 1000:1000','flock -n 8','flock -n 9','docker commit','trap cleanup EXIT'])assert.ok(cmd.includes(flag),flag);
  assert.ok(!cmd.includes('docker.sock'));
  assert.throws(()=>prepCommand({...args,name:'../bad'}),/Invalid/);
});
test('zero-entry lock permits an empty node_modules only after verified npm ci',()=>{
  const reviewed=reviewNpmLock(pkg,JSON.stringify({lockfileVersion:3,packages:{'':{name:'fixture'}}}));
  assert.equal(reviewed.count,0);
  const args={name:'cq-prep-00000000-0000-4000-8000-000000000001',baseImage:'sha256:'+h,snapshotDigest:h,...reviewed};
  const empty=prepCommand(args),nonempty=prepCommand({...args,count:1});
  assert.ok(empty.includes('mkdir -p node_modules'));
  assert.ok(empty.indexOf('npm ci')<empty.indexOf('mkdir -p node_modules'));
  assert.ok(!nonempty.includes('mkdir -p node_modules'));
  assert.ok(nonempty.includes('test -d node_modules'));
  assert.throws(()=>prepCommand({...args,count:-1}),/Invalid/);
});
test('locked input cannot be silently omitted from source scope; exact digest binds worker to prepared image',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'cq-lock-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  fs.writeFileSync(path.join(root,'package.json'),pkg);
  fs.writeFileSync(path.join(root,'package-lock.json'),lock(entry));
  assert.throws(()=>dependencyInputsFor(root,['package.json'],[]),/explicitly included/);
  assert.throws(()=>dependencyInputsFor(root,['package.json','package-lock.json'],['package-lock.json']),/explicitly included/);
  const inputs=dependencyInputsFor(root,['package.json','package-lock.json'],[]);
  assert.equal(inputs.lockDigest,reviewNpmLock(pkg,lock(entry)).lockDigest);
  const cmd=remoteCommand({name:'cq-00000000-0000-4000-8000-000000000001',digest:h,image:'sha256:'+h,tier:'full',node:'test-cloud',configDigest:h,dependencyInputs:inputs});
  for(const flag of ['--network none','--memory 1536m','flock -n 8','flock -n 9','io.total-recall.cq.lock','cp -a /home/node/cq-deps/node_modules','npm_config_offline=true'])assert.ok(cmd.includes(flag),flag);
  fs.writeFileSync(path.join(root,'pnpm-lock.yaml'),'');
  assert.throws(()=>dependencyInputsFor(root,['package.json','package-lock.json'],[]),/qualified toolchain/);
});

test('retains prepared images with a deterministic owner tag, and enables executable scratch for CLI fixtures',()=>{
  const args={name:'cq-prep-00000000-0000-4000-8000-000000000001',baseImage:'sha256:'+h,snapshotDigest:h,packageDigest:h,lockDigest:h,count:1};
  assert.ok(prepCommand(args).includes('tr-code-quality/prepared:'+h.slice(0,16)+'-'+h.slice(0,16)+'-'+h.slice(0,16)));
  const worker=remoteCommand({name:'cq-00000000-0000-4000-8000-000000000001',digest:h,image:'sha256:'+h,tier:'full',node:'test-cloud',configDigest:h});
  assert.ok(worker.includes('--tmpfs /tmp:rw,exec,nosuid,nodev'));
  assert.ok(worker.includes('--network none'));
});
