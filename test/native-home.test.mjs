import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {projectHomeSummary,readNativeHomeSummary} from '../core/report-data.mjs';

test('native Home summary projects only bounded owner status and aggregate evidence',()=>{
  const view={status:'failed',clean:false,tier:'full',ageMs:1000,durationMs:2500,
    repoRoot:'/private/source',reportFile:'/private/latest',gitHead:'private',host:'private',
    reasons:['SECRET'],findings:[{file:'private',message:'SECRET'}],
    gates:[{id:'private gate',ok:true},{id:'private timed-out gate',ok:false,timedOut:true},{id:'private skipped gate',skipped:true}],
    totalFindings:2,blockingFindings:1};
  assert.deepEqual(projectHomeSummary(view),{ok:true,status:'failed',clean:false,tier:'full',ageMs:1000,durationMs:2500,passed:1,skipped:1,failed:1,totalFindings:2,blockingFindings:1});
  assert.ok(!JSON.stringify(projectHomeSummary(view)).includes('private'));
  assert.ok(!JSON.stringify(projectHomeSummary(view)).includes('SECRET'));
  assert.equal(projectHomeSummary({...view,status:'clean'}).status,'unreadable');
  for(const status of ['missing','foreign','unreadable','not-approved']){
    const projected=projectHomeSummary({...view,status});assert.equal(projected.clean,false);assert.equal(projected.passed,null);assert.equal(projected.totalFindings,null);
  }
});

test('native arguments reject arbitrary paths, duplicate flags, raw views and execution',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'cq-native-'));
  const previous=process.env.TR_CODE_QUALITY_STATE;
  try{
    // A caller's general CLI override cannot select an unrelated report.
    process.env.TR_CODE_QUALITY_STATE=path.join(root,'different');
    fs.mkdirSync(path.join(root,'.git'));
    assert.equal(readNativeHomeSummary(['--json'],{cwd:root}).status,'missing');
    for(const args of [['--raw'],['--repo','/tmp/file'],['--release-receipt','x'],['--runs'],['--json','--json'],['run'],['--review-diagnostics'],['/tmp/file']]){
      assert.throws(()=>readNativeHomeSummary(args,{cwd:root}),/Invalid native summary arguments/);
    }
    assert.deepEqual(fs.readdirSync(root),['.git']);
  }finally{if(previous===undefined)delete process.env.TR_CODE_QUALITY_STATE;else process.env.TR_CODE_QUALITY_STATE=previous;fs.rmSync(root,{recursive:true,force:true});}
});
