import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { verifyReleaseReceipt, recordReleaseReceipt, verifyRecordedReleaseReceipt } from '../core/release-evidence.mjs';

const id='cq-11111111-2222-3333-4444-555555555555';
const hash = x => createHash('sha256').update(x).digest('hex');
const configRel = '.agent/skills/code-quality/config.json';
function fixture(t) {
  const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cq-release-')));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',env:{...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'}}).trim();
  const config=JSON.stringify({checks:[{id:'one'},{id:'two'}],remoteNode:'cloud'});
  const dir=path.join(root,path.dirname(configRel),'reports');
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(root,'.gitignore'),'reports/\n');
  fs.writeFileSync(path.join(root,configRel),config);
  fs.writeFileSync(path.join(root,'app.mjs'),'export const a=1;\n');
  git('init','-q');git('add','.');git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','fixture');
  const revision=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}'),configDigest=hash(config);
  const receipt={schema:1,runId:id,backend:'cloudroom-self-hosted-container',repoRoot:root,tier:'full',
    node:'cloud',image:'sha256:'+'a'.repeat(64),scope:['.agent','.gitignore','app.mjs'],excludedScope:0,
    snapshotSha256:'b'.repeat(64),configDigest,dependencyInputs:null,commit:{revision,tree},sourceSnapshotOnly:false,
    releaseQualified:true,expectedChecks:['one','two'],ok:true,valid:true,exitCode:0,fullCoverage:true,transportExit:0,
    worker:{exitCode:0,startedMs:1,finishedMs:2,sourceUnchanged:true,runnerDigest:'c'.repeat(64),runtimeVersion:'3.52.28',
      report:{schema:3,configDigest,tier:'full',gitHead:revision,cleanSource:true,host:'cloud',infrastructureFailure:false,
        skippedChecks:[],ranChecks:['one','two'],checks:[{id:'one',ok:true,exitCode:0},{id:'two',ok:true,exitCode:0}],findings:[]}},
    diagnostics:'PRIVATE-RAW-DIAGNOSTICS'};
  const file=path.join(dir,id+'.json');
  const write = change => { const r=structuredClone(receipt);change?.(r);fs.writeFileSync(file,JSON.stringify(r)); };
  const verify=()=>verifyReleaseReceipt(id,{cwd:root,env:{}});
  write();
  return {root,git,revision,tree,dir,file,write,verify};
}
test('exact named local evidence is bound, redacted and never creates a local report',t=>{
  const f=fixture(t), bytes=fs.readFileSync(f.file);
  const out=f.verify();
  assert.equal(out.releaseQualified,true);assert.equal(out.revision,f.revision);assert.equal(out.tree,f.tree);
  assert.equal(out.receiptSha256,hash(bytes));assert.doesNotMatch(JSON.stringify(out),/PRIVATE-/);
  assert.equal(fs.existsSync(path.join(f.dir,'latest.json')),false);assert.deepEqual(fs.readFileSync(f.file),bytes);
});
test('rejects failed, incomplete, foreign, wrong node, dependency, tree, config and coverage evidence',t=>{
  const f=fixture(t);
  for(const change of [
    r=>r.sourceSnapshotOnly=true,r=>r.releaseQualified=false,r=>r.excludedScope=1,r=>r.transportExit=1,
    r=>r.repoRoot='/foreign',r=>r.node='other',r=>r.commit.tree='a'.repeat(40),r=>r.configDigest='0'.repeat(64),
    r=>r.scope=['.agent','.gitignore'],r=>r.expectedChecks=['one'],r=>r.worker.report.skippedChecks=[{id:'two'}],
    r=>r.worker.report.checks[0].exitCode=1,r=>r.worker.report.checks[0].timedOut=true,
    r=>r.worker.sourceUnchanged=false,r=>r.worker.report.gitHead='0'.repeat(40),
    r=>r.dependencyInputs={packageDigest:'a'.repeat(64),lockDigest:'b'.repeat(64)},
    r=>r.worker.report.findings=[{severity:'error'}]
  ]) {f.write(change);assert.throws(f.verify);}
});
test('rejects dirty and moved checkout, invalid ID, symlink and missing receipt',t=>{
  const f=fixture(t);
  fs.writeFileSync(path.join(f.root,'app.mjs'),'dirty');assert.throws(f.verify,/clean/);
  f.git('checkout','--','app.mjs');f.git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','--allow-empty','-qm','next');
  assert.throws(f.verify,/revision/);
  assert.throws(()=>verifyReleaseReceipt('../bad',{cwd:f.root}),/Invalid/);
  const other=path.join(f.dir,'other.json');fs.renameSync(f.file,other);fs.symlinkSync(other,f.file);assert.throws(f.verify);
  fs.unlinkSync(f.file);assert.throws(f.verify);
});

test('only the successful run path records a binding; consumer refuses missing or changed ledger evidence',async t=>{
  const f=fixture(t), rows=[];
  const options={cwd:f.root,env:{},openStore:async()=>({read:()=>structuredClone(rows),append:(row,{idempotencyKey})=>{
    assert.equal(idempotencyKey,id);rows.push(structuredClone(row));
  }})};
  await assert.rejects(verifyRecordedReleaseReceipt(id,options),/not recorded/);
  const out=await recordReleaseReceipt(id,options);
  assert.equal(out.recorded,true);
  assert.deepEqual(await verifyRecordedReleaseReceipt(id,options),out);
  assert.equal(rows.length,1);
  f.write(r=>r.diagnostics='modified after recording');
  await assert.rejects(verifyRecordedReleaseReceipt(id,options),/not recorded/);
  f.write();
  rows.push(structuredClone(rows[0]));
  await assert.rejects(verifyRecordedReleaseReceipt(id,options),/not recorded/);
});

test('native SSSS owner ledger persists and independently reads the exact binding',async t=>{
  const f=fixture(t);
  const options={cwd:f.root,env:{}};
  await assert.rejects(verifyRecordedReleaseReceipt(id,options),/not recorded/);
  const first=await recordReleaseReceipt(id,options);
  assert.deepEqual(await verifyRecordedReleaseReceipt(id,options),first);
  assert.deepEqual(await recordReleaseReceipt(id,options),first,'retry is idempotent');
  assert.equal(fs.existsSync(path.join(f.dir,'latest.json')),false);
});
