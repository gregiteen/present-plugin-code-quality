// Private deterministic evaluation reference; no live trust or provider calls.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../../../../ssss');
const formal=path.join(root,'docs/projects/in-progress/VI_FORMAL_REASONING/fixtures');
const manifestPath=path.join(here,'e6-counterfactual-manifest-v1.json');
const corpusPath=path.join(here,'e6-counterfactual-corpus-v1.json');
const resultPath=path.join(here,'e6-counterfactual-results-v1.json');
const H=b=>createHash('sha256').update(b).digest('hex'), D=b=>'sha256:'+H(b);
const enc=x=>Buffer.from(JSON.stringify(x));
const manifestBytes=fs.readFileSync(manifestPath),m=JSON.parse(manifestBytes);
const pinPaths={'resolution-replay.mjs':path.join(formal,'resolution-replay.mjs'),'independent-resolution-replay.py':path.join(formal,'independent-resolution-replay.py'),'formal-v1-corpus':path.join(formal,'paired-evaluation-v1/corpus.json'),'formal-v2-corpus':path.join(formal,'paired-evaluation-v2/corpus.json'),'verification-receipt.mjs':path.join(root,'src/verification-receipt.mjs')};
for(const [k,p] of Object.entries(pinPaths))assert.equal(H(fs.readFileSync(p)),m.sources[k],k);
const sourceHash=H(fs.readFileSync(fileURLToPath(import.meta.url)));
const prior= ['formal-v1-corpus','formal-v2-corpus'].flatMap(k=>JSON.parse(fs.readFileSync(pinPaths[k])));
const normal=p=>H(enc([p.variables,p.clauses.map(c=>[...c].sort((a,b)=>a-b).join(',')).sort()]));
const priorIds=new Set(prior.map(r=>r.id)),priorNormal=new Set(prior.map(r=>normal(JSON.parse(Buffer.from(r.subject,'hex')))));
assert(prior.every(r=>JSON.parse(Buffer.from(r.subject,'hex')).variables>=9));
function generate(){
 let state=m.seed>>>0;const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};
 const rows=[],seen=new Set(),groups=new Set();
 while(groups.size<60){
  const n=5+rand(4),v=Array.from({length:n},(_,i)=>i+1);
  for(let i=n-1;i>0;i--){const j=rand(i+1);[v[i],v[j]]=[v[j],v[i]];}
  const lits=v.map(x=>rand(2)?x:-x),base=[[lits[0]],...lits.slice(1).map((x,i)=>[-lits[i],x])];
  const pair=[{label:'sat',clauses:[...base,[lits.at(-1)]]},{label:'unsat',clauses:[...base,[-lits.at(-1)]]}].map(({label,clauses})=>{const problem={schema_version:1,variables:n,clauses};const subject=enc(problem);return {id:H(subject),normal:normal(problem),label,subject:subject.toString('hex')};});
  if(pair.some(r=>seen.has(r.normal)||priorIds.has(r.id)||priorNormal.has(r.normal)))continue;
  const group=H(enc(pair.map(r=>r.id)));groups.add(group);
  for(const r of pair){seen.add(r.normal);rows.push({...r,group});}
 }
 return {schema_version:1,manifest_sha256:H(manifestBytes),source_sha256:sourceHash,seed:m.seed,rows};
}
const expected=generate();
if(process.argv[2]==='freeze'){
 fs.writeFileSync(corpusPath,enc(expected),{flag:'wx',mode:0o600});
 console.log(JSON.stringify({frozen:expected.rows.length,groups:60,corpus_sha256:H(enc(expected)),manifest_sha256:H(manifestBytes),source_sha256:sourceHash}));process.exit(0);
}
assert.equal(process.argv[2],'run');
assert(!fs.existsSync(resultPath),'no silent replacement');
const corpusBytes=fs.readFileSync(corpusPath);
assert(corpusBytes.equals(enc(expected)),'frozen corpus differs from deterministic regeneration');
const {produceResolution,replayResolution}=await import(pathToFileURL(pinPaths['resolution-replay.mjs']).href);
const {verificationPolicyHash,verificationReceiptBytes,verificationKeyHash,verifyVerificationReceipt}=await import(pathToFileURL(pinPaths['verification-receipt.mjs']).href);
const py='/opt/homebrew/bin/python3';
const oracle=spawnSync(py,['-c','import json,sys\nfor row in json.load(sys.stdin):\n p=json.loads(bytes.fromhex(row["subject"])); n=p["variables"]; print("sat" if any(all(any(bool(a & (1 << (abs(l)-1))) == (l>0) for l in c) for c in p["clauses"]) for a in range(1<<n)) else "unsat")'],{input:JSON.stringify(expected.rows),encoding:'utf8',timeout:30000,maxBuffer:65536});
assert.equal(oracle.status,0,oracle.stderr);const labels=oracle.stdout.trim().split('\n');assert.equal(labels.length,120);
const cases=[];
for(const [i,row] of expected.rows.entries()){
 assert.equal(labels[i],row.label);const subject=Buffer.from(row.subject,'hex');
 const candidate=produceResolution(subject);
 if(row.label==='sat'){assert.equal(candidate.result,'unknown');cases.push({row,variant:'false_unsat',proof:Buffer.alloc(0),positive:false});continue;}
 assert.equal(candidate.result,'candidate');const cert=JSON.parse(candidate.evidence);
 cases.push({row,variant:'intact',proof:candidate.evidence,positive:true});
 cases.push({row,variant:'invalid_step',proof:enc({...cert,steps:[[-1,0,1],...cert.steps]}),positive:false});
 cases.push({row,variant:'wrong_subject',proof:enc({...cert,subject_hash:'sha256:'+'0'.repeat(64)}),positive:false});
}
const independent=spawnSync(py,[pinPaths['independent-resolution-replay.py']],{input:cases.map(c=>JSON.stringify({subject:c.row.subject,evidence:c.proof.toString('hex'),expected:'sha256:'+c.row.id})).join('\n')+'\n',encoding:'utf8',timeout:30000,maxBuffer:65536});
assert.equal(independent.status,0,independent.stderr);const verdicts=independent.stdout.trim().split('\n');assert.equal(verdicts.length,cases.length);
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const policy={workspace_id:'fixture-e6',verifier_id:'e6-dual-replay',verifier_version:'1',verifier_config_hash:D(enc([H(manifestBytes),sourceHash,m.sources])),key_id:'ephemeral-e6',public_key_hash:verificationKeyHash(publicKey),evidence_kind:'formal'};
const policyHash=verificationPolicyHash(policy), now=new Date().toISOString(),expiry=new Date(Date.parse(now)+3600000).toISOString();
const groups={},rows=[],exported=[];let receiptControls=0;
for(const [i,c] of cases.entries()){
 const subject=Buffer.from(c.row.subject,'hex');
 const start=performance.now(),jr=replayResolution(subject,c.proof,'sha256:'+c.row.id);
 const js=jr.valid&&jr.result==='verified',ind=verdicts[i]==='verified';assert(['verified','unknown'].includes(verdicts[i]));assert.equal(js,ind);
 const body={schema_version:1,workspace_id:policy.workspace_id,subject_hash:D(subject),assertion_hash:D(enc(['unsat',D(subject)])),evidence_hash:D(c.proof),evidence_kind:'formal',dependency_hashes:[D(manifestBytes)],assumption_hashes:[],policy_hash:policyHash,verifier_id:policy.verifier_id,verifier_version:policy.verifier_version,verifier_config_hash:policy.verifier_config_hash,key_id:policy.key_id,result:'verified',issued_at:now,expires_at:expiry};
 // Deliberately sign all candidates to test that signature alone is insufficient.
 const receipt={...body,signature:sign(null,verificationReceiptBytes(body),privateKey).toString('base64url')};
 const ctx={policy,publicKey,subject_hash:body.subject_hash,assertion_hash:body.assertion_hash,evidence_hash:body.evidence_hash,dependency_hashes:[D(manifestBytes)],assumption_hashes:[],resolved_assumption_hashes:[],revoked_receipt_hashes:[],key_revoked:false,now};
 const auth=verifyVerificationReceipt(receipt,ctx);assert(auth.accepted);
 const reward=(r,x)=>js&&ind&&verifyVerificationReceipt(r,x).accepted===true;
 const accepted=reward(receipt,ctx);assert.equal(accepted,c.positive);
 if(c.positive){
  for(const bad of [{...ctx,key_revoked:true},{...ctx,now:expiry},{...ctx,dependency_hashes:[]},{...ctx,evidence_hash:D(Buffer.alloc(0))},{...ctx,revoked_receipt_hashes:[auth.receipt_hash]}]){assert(!reward(receipt,bad));receiptControls++;}
  assert(!reward({...receipt,signature:'A'.repeat(86)},ctx));receiptControls++;
  exported.push({subject:c.row.subject,evidence:c.proof.toString('hex'),receipt,receipt_hash:auth.receipt_hash,reward:1,fixture_only:true});
 }
 const g=groups[c.variant]??={cases:0,outcome_only_accept:0,verified_reward:0};g.cases++;g.outcome_only_accept+=Number(c.row.label==='unsat');g.verified_reward+=Number(accepted);
 rows.push({id:c.row.id,group:c.row.group,label:c.row.label,variant:c.variant,js,independent:ind,accepted,ms:performance.now()-start,evidence_hash:body.evidence_hash});
}
const result={protocol:m.protocol,fixture_only:true,manifest_sha256:H(manifestBytes),source_sha256:sourceHash,corpus_sha256:H(corpusBytes),prior_subjects:prior.length,exact_overlap:0,normalized_overlap:0,groups,subjects:120,variants:cases.length,agreement:cases.length,receipt_negative_controls:receiptControls,excluded:cases.length-exported.length,policy,public_key:publicKey.export({format:'pem',type:'spki'}),exports:exported,rows};
fs.writeFileSync(resultPath,enc(result),{flag:'wx',mode:0o600});
console.log(JSON.stringify({subjects:120,variants:cases.length,groups,agreement:cases.length,receipt_negative_controls:receiptControls,exports:exported.length,excluded:result.excluded,result_sha256:H(enc(result))}));
