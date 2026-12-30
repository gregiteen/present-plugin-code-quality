import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCloudroomRun, savedCloudroomArgs, remoteCommand, verifyWorker, cloudroomAdmission, containerHostname } from '../commands/cloudroom-run.mjs';
const digest='a'.repeat(64);
const base=['--backend','cloudroom','--node','test-cloud','--image','sha256:'+digest,'--include-path','src'];
test('explicit backend requires approved node, pinned image and source scope',()=>{
  assert.equal(parseCloudroomRun([...base,'--tier','full']).tier,'full');
  assert.throws(()=>parseCloudroomRun(base.slice(0,-2)),/requires/);
  assert.throws(()=>parseCloudroomRun([...base,'--node','other']),/Duplicate/);
  assert.throws(()=>parseCloudroomRun([...base,'--bad','value']),/Invalid/);
  assert.throws(()=>parseCloudroomRun(base.map(x=>x==='sha256:'+digest?'latest':x)),/requires/);
});
test('isolated command enforces limits, atomic slot claims, source hashes and cleanup',()=>{
  const args={name:'cq-00000000-0000-4000-8000-000000000001',digest,image:'sha256:'+digest,tier:'full',node:'test-cloud',configDigest:digest};
  const command=remoteCommand(args);
  for(const value of ['flock -n 9','--network none','--memory 768m','--pids-limit 128','--read-only','--cap-drop ALL','--user 1000:1000','--pull never','trap cleanup EXIT','sha256sum -c --quiet source.sha256','export TR_CODE_QUALITY_EXECUTION=cloudroom']) assert.ok(command.includes(value),value);
  assert.ok(!command.includes('/var/run/docker.sock'));
  assert.throws(()=>remoteCommand({...args,name:'../escape'}),/Invalid/);
});
const good={exitCode:0,startedMs:1,finishedMs:2,sourceUnchanged:true,runnerDigest:digest,runtimeVersion:'1.0.0',report:{schema:3,tier:'full',configDigest:digest,ranChecks:['test'],checks:[{id:'test',ok:true,exitCode:0}],infrastructureFailure:false}};
const verify=(receipt,exitCode=0)=>verifyWorker({receipt,exitCode,expectedChecks:['test'],configDigest:digest,tier:'full'});
test('requires complete exact gate evidence and fails closed',()=>{
  assert.equal(verify(good).ok,true);
  for(const r of [null,{...good,sourceUnchanged:false},{...good,runnerDigest:'invalid'},{...good,report:{...good.report,ranChecks:[]}},{...good,report:{...good.report,configDigest:'bad'}},{...good,report:{...good.report,infrastructureFailure:true}},{...good,report:{...good.report,checks:[{id:'test',ok:false,exitCode:1}]}}])assert.equal(verify(r).ok,false);
  assert.equal(verify(good,1).ok,false);
});

test('normal gate command uses saved reviewed policy, or fails closed',()=>{
  const policy={node:'test-cloud',image:'sha256:'+digest,includePaths:['src'],excludePaths:['src/private']};
  const config={cloudroom:policy};
  const resolve=(args,c=config)=>savedCloudroomArgs(args,{readConfig:()=>c});
  const parsed=parseCloudroomRun(resolve(['--tier','full','--json']));
  assert.equal(parsed.node,policy.node);
  assert.equal(parsed.tier,'full');
  assert.deepEqual(parsed.includePaths,policy.includePaths);
  assert.deepEqual(parsed.excludePaths,policy.excludePaths);
  assert.equal(resolve(['--tier','full'],{}),null);
  assert.equal(resolve(base),null);
  assert.throws(()=>resolve([],{cloudroom:null}),/refusing local fallback/);
  assert.throws(()=>resolve([],{cloudroom:{...policy,image:'latest'}}),/requires/);
  assert.throws(()=>resolve([],{cloudroom:{...policy,includePaths:[]}}),/refusing local fallback/);
});

 test('transient Cloudroom contention waits and releases partial exclusive claims',()=>{
 const shared=cloudroomAdmission(false).join('\n'),exclusive=cloudroomAdmission(true).join('\n');
 for(const script of [shared,exclusive]){
  assert.match(script,/while :; do/);
  assert.match(script,/sleep 1/);
  assert.match(script,/admission_deadline/);
  assert.match(script,/capacity unavailable after admission wait/);
 }
 assert.match(shared,/for slot in 1 2/);
 assert.match(exclusive,/flock -u 8/);
 assert.match(exclusive,/exec 8>&- 9>&-/);
 });

test('Mesh display names with spaces and apostrophes parse and map to RFC-1123 container hostnames', () => {
  const parsed = parseCloudroomRun(['--backend', 'cloudroom', '--node', "Primary's Cloud Server", '--image', 'sha256:' + digest, '--include-path', 'src']);
  assert.equal(parsed.node, "Primary's Cloud Server");
  assert.equal(containerHostname("Primary's Cloud Server"), 'primarys-cloud-server');
  const cmd = remoteCommand({ name: 'cq-00000000-0000-4000-8000-000000000001', digest, image: 'sha256:' + digest, tier: 'fast', node: "Primary's Cloud Server", configDigest: digest });
  assert.ok(cmd.includes("--hostname ") && cmd.includes("primarys-cloud-server") && !cmd.includes("Primary's Cloud Server"));
});
