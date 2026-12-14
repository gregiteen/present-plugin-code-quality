// E6 diagnostic, not a fresh holdout. Read-only; reuse existing proof checkers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../../ssss/docs/projects/in-progress/VI_FORMAL_REASONING/fixtures');
const folder='paired-evaluation-v2/';
const pins={
 [folder+'manifest.json']:'06acae1da22a880e747a8710900ce499a4e3f8f84ec8d4fb5b9c5ee6b1da1c6b',
 [folder+'corpus.json']:'1146e3cefba079f8871a55bc9fcf3bf7bbb717f0182e43b03d5031866b1602e3',
 [folder+'results.json']:'cc99735bcf62837933a26816741df803174dbdaae37b6f0e2fc49529d069a99a',
 'resolution-replay.mjs':'3022801ca8cbd3339967545ed5b8f380efc8369a4c9ef7f337bf1df100aa7583',
 'independent-resolution-replay.py':'03265e58733f7d80af530ab382c6306a0f0490d8a293610c2451d3adc5e3f832'
};
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=f=>{const b=fs.readFileSync(path.join(root,f));assert.equal(hash(b),pins[f],f);return b;};
for(const f of Object.keys(pins))read(f);
const {replayResolution}=await import(pathToFileURL(path.join(root,'resolution-replay.mjs')).href);
const corpus=JSON.parse(read(folder+'corpus.json'));
const results=JSON.parse(read(folder+'results.json'));
assert.equal(results.manifest_sha256,pins[folder+'manifest.json']);
assert.equal(corpus.length,120);assert.equal(results.rows.length,120);
const byId=new Map(corpus.map(r=>[r.id,r]));
assert.equal(byId.size,120);assert.equal(new Set(results.rows.map(r=>r.id)).size,120);
const cases=[];
const bytes=x=>Buffer.from(JSON.stringify(x));
function add(row,subject,variant,evidence,expected){
 const expectedHash='sha256:'+row.id;
 const start=performance.now();
 const r=replayResolution(subject,evidence,expectedHash);
 const js=r.valid===true&&r.result==='verified';
 cases.push({id:row.id,variant,expected,baseline:row.label==='unsat',js,js_ms:performance.now()-start,
   replay:{subject:subject.toString('hex'),evidence:evidence.toString('hex'),expected:expectedHash}});
}
for(const row of results.rows){
 const c=byId.get(row.id);assert(c);const subject=Buffer.from(c.subject,'hex');assert.equal(hash(subject),row.id);
 if(row.label==='sat'){add(row,subject,'sat_missing',Buffer.alloc(0),false);continue;}
 assert.equal(row.label,'unsat');const a=row.methods.adaptive;
 assert.equal(a.independent,'verified');assert.match(a.evidence_sha256,/^[0-9a-f]{64}$/);
 const proof=fs.readFileSync(path.join(root,folder,'evidence',a.evidence_sha256+'.json'));
 assert.equal(hash(proof),a.evidence_sha256);assert.equal(proof.length,a.evidence_bytes);
 const cert=JSON.parse(proof);
 add(row,subject,'intact',proof,true);
 add(row,subject,'missing',Buffer.alloc(0),false);
 add(row,subject,'wrong_subject',bytes({...cert,subject_hash:'sha256:'+'0'.repeat(64)}),false);
 add(row,subject,'invalid_derivation',bytes({...cert,steps:[[-1,0,1],...cert.steps]}),false);
 add(row,subject,'unsupported_format',bytes({...cert,format:'unsupported'}),false);
}
assert.equal(cases.length,296);
const start=performance.now();
const py=spawnSync('/opt/homebrew/bin/python3',[path.join(root,'independent-resolution-replay.py')],{input:cases.map(c=>JSON.stringify(c.replay)).join('\n')+'\n',encoding:'utf8',timeout:30000,maxBuffer:1024*1024});
assert.equal(py.status,0,py.stderr||String(py.error||''));const independentMs=performance.now()-start;
const verdicts=py.stdout.trim().split('\n');assert.equal(verdicts.length,cases.length);
const groups={};const rows=cases.map((c,i)=>{
 assert(['verified','unknown'].includes(verdicts[i]));
 const independent=verdicts[i]==='verified';const accepted=c.js&&independent;
 const g=groups[c.variant]??={total:0,baseline_accept:0,verified_accept:0,disagreements:0,unexpected:0};
 g.total++;g.baseline_accept+=Number(c.baseline);g.verified_accept+=Number(accepted);g.disagreements+=Number(c.js!==independent);g.unexpected+=Number(accepted!==c.expected);
 return {id:c.id,variant:c.variant,expected:c.expected,baseline:c.baseline,js:c.js,independent,accepted,js_ms:c.js_ms,evidence_sha256:hash(Buffer.from(c.replay.evidence,'hex'))};
});
const report={protocol:'e6-reused-formal-v2-calibration-v1',source_sha256:hash(fs.readFileSync(fileURLToPath(import.meta.url))),pins,groups,total:rows.length,subjects:corpus.length,independent_ms:independentMs,node:process.version,rows};
console.log(JSON.stringify(report));
assert.equal(Object.values(groups).reduce((n,g)=>n+g.unexpected+g.disagreements,0),0);
