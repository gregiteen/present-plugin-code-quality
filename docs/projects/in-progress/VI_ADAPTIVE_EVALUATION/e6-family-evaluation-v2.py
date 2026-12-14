"""Family-disjoint synthetic diagnostic; no model calls or live trust."""
import collections, hashlib, itertools, json, pathlib, random, resource, shutil, subprocess, sys, time
HERE=pathlib.Path(__file__).resolve().parent
FORMAL=HERE.parents[4]/'ssss/docs/projects/in-progress/VI_FORMAL_REASONING/fixtures'
OUT=HERE/'e6-family-evaluation-v2'
FILES=['benchmark-worker-v2.mjs','adaptive-resolution-producer.mjs','propositional-replay.mjs','resolution-replay.mjs','independent-propositional-replay.py','independent-resolution-replay.py']
METHODS=['exhaustive','resolution','adaptive']
SEED=2026121302
def enc(x):return json.dumps(x,separators=(',',':'),sort_keys=False).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def save(p,x):
    with p.open('xb') as f:f.write(enc(x)+b'\n')
def load(p):return json.loads(p.read_bytes())
def sources():return {x:sha((FORMAL/x).read_bytes()) for x in FILES}
def normal(p):return (p['variables'],tuple(sorted(tuple(sorted(c)) for c in p['clauses'])))
def prior():
    paths=[FORMAL/'paired-evaluation-v1/corpus.json',FORMAL/'paired-evaluation-v2/corpus.json',HERE/'e6-counterfactual-corpus-v1.json']
    expected=['94f91d129aee1711a1a774e59c5a595329aec0acb3e33fb7589eb830667e5efa','1146e3cefba079f8871a55bc9fcf3bf7bbb717f0182e43b03d5031866b1602e3','aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105']
    data=[]
    for p,h in zip(paths,expected):
        assert sha(p.read_bytes())==h
        o=load(p);data.extend(o['rows'] if isinstance(o,dict) else o)
    return data,expected
def pair(family):
    if family=='pigeonhole':
        # Three pigeons, two holes. Remove one mutual exclusion for the SAT member.
        n=6; c=[[2*i+1,2*i+2] for i in range(3)]
        c += [[-(2*i+h),-(2*j+h)] for h in (1,2) for i,j in itertools.combinations(range(3),2)]
        return n,c[:-1],c
    if family=='three_color':
        # K4 versus K4 missing one edge, exactly one color per vertex.
        n=12;c=[]
        for i in range(4):
            v=list(range(3*i+1,3*i+4));c.append(v);c.extend([-a,-b] for a,b in itertools.combinations(v,2))
        for i,j in itertools.combinations(range(4),2):c.extend([-(3*i+k),-(3*j+k)] for k in (1,2,3))
        return n,c[:-3],c
    if family=='xor_conflict':
        # Four 3-variable parity constraints: one redundant equation on same support
        # changes RHS and makes the conjunction inconsistent.
        n=6
        def xor(v,rhs):
            return [[-x if bit else x for x,bit in zip(v,bits)] for bits in itertools.product((0,1),repeat=3) if sum(bits)%2!=rhs]
        base=xor([1,2,3],0)+xor([3,4,5],1)+xor([1,4,6],0)
        return n,base+xor([1,2,3],0),base+xor([1,2,3],1)
    raise ValueError(family)
FAMILIES=['pigeonhole','three_color','xor_conflict']
def classify(p):
    return 'sat' if any(all(any(bool(a & (1<<(abs(l)-1)))==(l>0) for l in c) for c in p['clauses']) for a in range(1<<p['variables'])) else 'unsat'
def make():
    old,_=prior();old_ids={r['id'] for r in old};old_norm={normal(json.loads(bytes.fromhex(r['subject']))) for r in old}
    rng=random.Random(SEED);rows=[];seen=set()
    for f in FAMILIES:
        n,sat,unsat=pair(f)
        for g in range(12):
            for attempt in range(100):
                perm=list(range(1,n+1));rng.shuffle(perm);sign=[rng.choice((-1,1)) for _ in perm]
                def transform(cs):
                    cs=[[perm[abs(l)-1]*sign[abs(l)-1]*(1 if l>0 else -1) for l in c] for c in cs]
                    for c in cs:rng.shuffle(c)
                    rng.shuffle(cs);return {'schema_version':1,'variables':n,'clauses':cs}
                ps=[transform(sat),transform(unsat)]
                ids=[sha(enc(p)) for p in ps]; norms=[normal(p) for p in ps]
                if not set(ids)&old_ids and not set(norms)&(old_norm|seen):break
            else:raise ValueError('duplicate budget')
            seen.update(norms)
            for label,p,h in zip(('sat','unsat'),ps,ids):
                rows.append(dict(id=h,family=f,group=f+'-'+str(g),label=label,subject=enc(p).hex()))
    return rows
def freeze():
    assert not OUT.exists()
    rows=make();_,old_pins=prior()
    OUT.mkdir()
    save(OUT/'corpus.json',rows)
    save(OUT/'manifest.json',dict(protocol='e6-family-evaluation-v2',seed=SEED,source_sha256=sha(pathlib.Path(__file__).read_bytes()),sources=sources(),prior_corpus_sha256=old_pins,corpus_sha256=sha((OUT/'corpus.json').read_bytes()),families=FAMILIES,groups_per_family=12,methods=METHODS,limits=dict(wall_seconds=5,cpu_seconds=2,heap_mib=64,evidence_bytes=65536,provider_calls=0,usd=0),primary='verified UNSAT per family and false acceptance',secondary=['proof bytes','worker wall time','declines'],limitations=['new generator families relative to named prior generators only','12 transformed pairs per family are not independent families','no external blindness or learned method']))
    print('FROZEN',sha((OUT/'manifest.json').read_bytes()),sha((OUT/'corpus.json').read_bytes()),len(rows),flush=True)
def cpu():resource.setrlimit(resource.RLIMIT_CPU,(2,2))
def run():
    m=load(OUT/'manifest.json');rows=load(OUT/'corpus.json')
    assert m['source_sha256']==sha(pathlib.Path(__file__).read_bytes()) and m['sources']==sources()
    assert m['corpus_sha256']==sha((OUT/'corpus.json').read_bytes()) and rows==make()
    assert not (OUT/'results.json').exists()
    node=shutil.which('node');assert node
    results=[];replays={k:[] for k in METHODS}
    for i,r in enumerate(rows):
        b=bytes.fromhex(r['subject']);assert sha(b)==r['id'] and classify(json.loads(b))==r['label']
        row={**r,'methods':{}}
        for k in METHODS[i%3:]+METHODS[:i%3]:
            start=time.monotonic()
            try:
                x=subprocess.run([node,'--max-old-space-size=64',str(FORMAL/'benchmark-worker-v2.mjs'),k],input=b,capture_output=True,timeout=5,preexec_fn=cpu)
                v=json.loads(x.stdout) if x.returncode==0 and len(x.stdout)<=140000 else dict(result='unknown',valid=False,reason='worker_error',evidence=None)
            except (subprocess.TimeoutExpired,ValueError):v=dict(result='unknown',valid=False,reason='timeout_or_parse',evidence=None)
            v['wall_ms']=(time.monotonic()-start)*1000
            e=v.get('evidence');v['independent']='not_run'
            if e:
                raw=bytes.fromhex(e);assert len(raw)<=65536
                replays[k].append((v,dict(subject=r['subject'],evidence=e,expected='sha256:'+r['id'])))
            v['evidence_bytes']=len(bytes.fromhex(e)) if e else 0
            row['methods'][k]=v
        results.append(row)
    for k,records in replays.items():
        script='independent-propositional-replay.py' if k=='exhaustive' else 'independent-resolution-replay.py'
        x=subprocess.run([sys.executable,str(FORMAL/script)],input=b''.join(enc(r)+b'\n' for _,r in records),capture_output=True,timeout=60)
        assert x.returncode==0,x.stderr
        vs=x.stdout.decode().splitlines();assert len(vs)==len(records)
        for (v,_),verdict in zip(records,vs):v['independent']=verdict;assert verdict==v['result']
    summary={}
    for f in FAMILIES:
        subset=[r for r in results if r['family']==f]
        summary[f]={}
        for k in METHODS:
            def verified(r):
                v=r['methods'][k];return v['valid'] and v['result']=='verified' and v['independent']=='verified'
            summary[f][k]=dict(verified_unsat=sum(verified(r) for r in subset if r['label']=='unsat'),false_accepts=sum(verified(r) for r in subset if r['label']=='sat'),proof_bytes=sum(r['methods'][k]['evidence_bytes'] for r in subset if verified(r)),declines=sum(not verified(r) for r in subset if r['label']=='unsat'))
            assert not summary[f][k]['false_accepts']
    out=dict(manifest_sha256=sha((OUT/'manifest.json').read_bytes()),summary=summary,subjects=len(rows),candidate_replays=sum(map(len,replays.values())),rows=results)
    save(OUT/'results.json',out)
    print(json.dumps({k:v for k,v in out.items() if k!='rows'},indent=2))
    print('RESULT',sha((OUT/'results.json').read_bytes()))
if sys.argv[1:]==['freeze']:freeze()
elif sys.argv[1:]==['run']:run()
else:raise SystemExit('freeze or run required')
