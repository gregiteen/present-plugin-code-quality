import assert from 'node:assert/strict';
import test from 'node:test';
import { currentFailure, verifiesRepair, readReservedRepair, adoptRetainedRepair } from '../core/fleet-repair.mjs';

const revision = 'a'.repeat(40);
const fixed = 'b'.repeat(40);
const timestamp = '2026-12-02T03:00:00.000Z';
const now = Date.parse(timestamp) + 60_000;
const failed = { status: 'failed', tier: 'full', gitHead: revision, currentHead: revision, changedSinceRun: [], cleanSource: true,
  configDigest: 'c'.repeat(64),
  finishedAt: timestamp, gates: [{ id: 'npm-test', ok: false }, { id: 'platform-test', skipped: true }] };
const record = { openedAt: timestamp, gateConfiguration: failed.configDigest, failure: { revision, gates: ['npm-test'] } };

test('repair requires recent and source-bound software failures', () => {
  assert.deepEqual(currentFailure(failed, now), { revision, at: timestamp, tier: 'full', gates: ['npm-test'] });
  assert.equal(currentFailure({ ...failed, currentHead: fixed }, now), null);
  assert.equal(currentFailure({ ...failed, changedSinceRun: ['app.mjs'] }, now), null);
  assert.equal(currentFailure({ ...failed, cleanSource: false }, now), null);
  assert.equal(currentFailure({ ...failed, status: 'infrastructure' }, now), null);
  assert.equal(currentFailure(failed, now + 31 * 60_000), null);
});

test('repair closure requires a fresh report on a new revision and the original passed gate', () => {
  const passed = { ...failed, gitHead: fixed, currentHead: fixed, status: 'partial',
    startedAt: new Date(now).toISOString(), gates: [{ id: 'npm-test', ok: true }] };
  assert.equal(verifiesRepair(record, passed), true);
  assert.equal(verifiesRepair(record, { ...passed, gitHead: revision, currentHead: revision }), false);
  assert.equal(verifiesRepair(record, { ...passed, startedAt: timestamp }), false);
  assert.equal(verifiesRepair(record, { ...passed, configDigest: 'd'.repeat(64) }), false);
  assert.equal(verifiesRepair(record, { ...passed, gates: [{ id: 'npm-test', skipped: true }] }), false);
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

test('canonical repair reservation and exact retained commit are checked in a real disposable Git repository', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'quality-owner-fixture-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const id='a'.repeat(24), repo=path.join(root,'repo'), worktrees=path.join(root,'worktrees'), repairGates=path.join(root,'gates');
  const checkout=path.join(worktrees,id), gate=path.join(repairGates,id);
  fs.mkdirSync(repo);fs.mkdirSync(worktrees);fs.mkdirSync(gate,{recursive:true});
  const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  git(repo,'init','-q','-b','main');git(repo,'config','user.name','Fixture');git(repo,'config','user.email','fixture@example.invalid');
  fs.writeFileSync(path.join(repo,'file.txt'),'original');git(repo,'add','file.txt');git(repo,'commit','-qm','initial');
  const base=git(repo,'rev-parse','HEAD');
  git(repo,'worktree','add','-b','codex/quality-'+id,checkout,base);
  const config='{}';fs.writeFileSync(path.join(gate,'config.json'),config);
  const reservation={id,state:'reserved',failure:{revision:base,gates:['test']},gateConfiguration:createHash('sha256').update(config).digest('hex')};
  const stores={worktrees,repairGates,repairStore:()=>({read:()=>reservation})};
  const command=async(args,{cwd})=>{try{return {exitCode:0,stdout:git(cwd,...args.slice(1))}}catch{return {exitCode:1,stdout:''}}};
  const contract=await readReservedRepair(id,{stores,command});
  assert.equal(contract.revision,base);
  assert.equal(contract.cwd,fs.realpathSync(checkout));
  const branch='meta-harness/dispatch-abcdef';
  git(repo,'switch','-qc',branch);fs.writeFileSync(path.join(repo,'file.txt'),'repaired');git(repo,'commit','-qam','repair');
  const commit=git(repo,'rev-parse','HEAD');git(repo,'switch','-q','main');
  const result={ok:true,baseCommit:base,branch,commit};
  await assert.rejects(adoptRetainedRepair(reservation,{...result,commit:'f'.repeat(40)},checkout,{command}),/changed/);
  assert.equal(await adoptRetainedRepair(reservation,result,checkout,{command}),commit);
  assert.equal(git(repo,'rev-parse','HEAD'),base);
  assert.equal(git(checkout,'rev-parse','HEAD'),commit);
  assert.equal(await adoptRetainedRepair(reservation,result,checkout,{command}),commit);
  await assert.rejects(readReservedRepair(id,{stores,command}),/clean reserved revision/);
});
