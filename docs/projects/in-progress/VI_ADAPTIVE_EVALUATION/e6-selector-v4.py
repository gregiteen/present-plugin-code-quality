"""Offline fixed-versus-fitted selector, frozen synthetic paired test."""
import collections,hashlib,itertools,json,math,pathlib,random,resource,shutil,statistics,subprocess,sys,time
H=pathlib.Path(__file__).resolve().parent
F=H.parents[4]/'ssss/docs/projects/in-progress/VI_FORMAL_REASONING/fixtures'
O=H/'e6-selector-v4'
SEED=2026121304
METHODS=('resolution','adaptive')
TRAIN=H/'e6-family-evaluation-v2/results.json'
TRAIN_HASH='aab10cfa3b6079ad6fb4d3657bdbbc791c660bfc9c3170c03a7bae38071557b9'
TRAIN2=H/'e6-selector-v3/results.json'
TRAIN2_HASH='f0ba9b2220127a1894f3a6d2376a23f3e69f19aa20497899d0c5f43044754828'
PINS={'formal1':(F/'paired-evaluation-v1/corpus.json','94f91d129aee1711a1a774e59c5a595329aec0acb3e33fb7589eb830667e5efa'),'formal2':(F/'paired-evaluation-v2/corpus.json','1146e3cefba079f8871a55bc9fcf3bf7bbb717f0182e43b03d5031866b1602e3'),'e6v1':(H/'e6-counterfactual-corpus-v1.json','aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105'),'e6v2':(H/'e6-family-evaluation-v2/corpus.json','5cf20e23dad08b16c7ffa58a27af5aa0ac26c0dd973f86a29c71cb1f3d78e7e1')}
PINS['e6v3']=(H/'e6-selector-v3/corpus.json','e644d71211839b867634690c991319d5b6851a9fab7cf5843148d71292872194')
SOURCES=['benchmark-worker-v2.mjs','resolution-replay.mjs','adaptive-resolution-producer.mjs','propositional-replay.mjs','independent-resolution-replay.py']
def enc(x):return json.dumps(x,separators=(',',':')).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def save(p,x):
    with p.open('xb') as f:f.write(enc(x)+b'\n')
def pins():return {k:sha((F/k).read_bytes()) for k in SOURCES}
def norm(p):return (p['variables'],tuple(sorted(tuple(sorted(c)) for c in p['clauses'])))
def problem(n,c):return dict(schema_version=1,variables=n,clauses=c)
def at_least(n,k):return [list(c) for c in itertools.combinations(range(1,n+1),n-k+1)]
def at_most(n,k):return [[-x for x in c] for c in itertools.combinations(range(1,n+1),k+1)]
def xor(v,rhs):return [[-x if b else x for x,b in zip(v,bits)] for bits in itertools.product((0,1),repeat=len(v)) if sum(bits)%2!=rhs]
def templates():
    for n in (3,5,7,9):
        c=[]
        for i in range(n):
            a,b=i+1,(i+1)%n+1
            c.extend([[a,b],[-a,-b]])
        yield 'cycle_exact_cover',f'cycle-cover-{n}',n,c[:-2],c
    def gate(out,ins,fn):
        return [[-x if b else x for x,b in zip(ins,bits)]+[out if fn(*bits) else -out] for bits in itertools.product((0,1),repeat=len(ins))]
    AND=lambda a,b:a and b
    OR=lambda a,b:a or b
    NOT=lambda a:not a
    specs=[
      ('distributive',8,[(4,[2,3],OR),(5,[1,4],AND),(6,[1,2],AND),(7,[1,3],AND),(8,[6,7],OR)],5,8),
      ('associative',7,[(4,[1,2],AND),(5,[4,3],AND),(6,[2,3],AND),(7,[1,6],AND)],5,7),
      ('absorption',4,[(3,[1,2],AND),(4,[1,3],OR)],1,4),
      ('demorgan',7,[(3,[1,2],AND),(4,[3],NOT),(5,[1],NOT),(6,[2],NOT),(7,[5,6],OR)],4,7)]
    for name,n,gates,a,b in specs:
        c=[cl for out,ins,fn in gates for cl in gate(out,ins,fn)]
        yield 'circuit_miter',name,n,c+[[-a,b],[a,-b]],c+[[a,b],[-a,-b]]
    for n,k in ((3,3),(4,3),(5,3),(5,4)):
        pairs={ab:i+1 for i,ab in enumerate(itertools.combinations(range(n),2))}
        def lt(a,b):return pairs[a,b] if a<b else -pairs[b,a]
        c=[]
        for a,b,d in itertools.combinations(range(n),3):
            x,y,z=lt(a,b),lt(b,d),lt(a,d)
            c.extend([[-x,-y,z],[x,y,-z]])
        base=c+[[lt(i,i+1)] for i in range(k-1)]
        yield 'strict_order',f'order-{n}-{k}',len(pairs),base+[[lt(0,k-1)]],base+[[lt(k-1,0)]]
def feats(p):
    n=p['variables'];cs=p['clauses'];m=len(cs);lengths=collections.Counter(map(len,cs));counts=collections.Counter(abs(l) for c in cs for l in c)
    return [n/12,m/128,lengths[1]/m,lengths[2]/m,lengths[3]/m,sum(len(c) for c in cs)/(m*12),max(counts.values())/(m or 1)]
def verified(v):return v['valid'] and v['result']=='verified' and v['independent']=='verified'
def train():
    assert sha(TRAIN.read_bytes())==TRAIN_HASH and sha(TRAIN2.read_bytes())==TRAIN2_HASH
    rows=[]
    for r in load(TRAIN)['rows']+load(TRAIN2)['rows']:
        if r['label']!='unsat':continue
        assert all(verified(r['methods'][k]) for k in METHODS)
        best=min(METHODS,key=lambda k:r['methods'][k]['evidence_bytes'])
        rows.append(dict(id=r['id'],features=feats(json.loads(bytes.fromhex(r['subject']))),choice=best))
    assert len(rows)==72 and {r['choice'] for r in rows}==set(METHODS)
    return rows
def choose(p,model):
    f=feats(p)
    # Prespecified nearest-neighbor rule, no family identifier, labels or test outcomes.
    near=min(model,key=lambda r:(sum((a-b)**2 for a,b in zip(f,r['features'])),r['id']))
    return near['choice']
def make():
    prior=[]
    for _,(p,h) in PINS.items():
        assert sha(p.read_bytes())==h
        obj=load(p);prior.extend(obj['rows'] if isinstance(obj,dict) else obj)
    assert len(prior)==504
    old={norm(json.loads(bytes.fromhex(r['subject']))) for r in prior};seen=set();rows=[]
    rng=random.Random(SEED)
    for family,template,n,sat,unsat in templates():
        assert max(len(sat),len(unsat))<=128
        for g in range(2):
            for _ in range(100):
                perm=list(range(1,n+1));rng.shuffle(perm);signs=[rng.choice((-1,1)) for _ in perm]
                def transform(cs):
                    cs=[[perm[abs(l)-1]*signs[abs(l)-1]*(1 if l>0 else -1) for l in c] for c in cs]
                    for c in cs:rng.shuffle(c)
                    rng.shuffle(cs);return problem(n,cs)
                ps=[transform(sat),transform(unsat)];ns=[norm(p) for p in ps]
                if len(set(ns))==2 and not set(ns)&(old|seen):break
            else:raise ValueError('duplicate budget')
            seen.update(ns)
            for label,p in zip(('sat','unsat'),ps):
                b=enc(p);rows.append(dict(id=sha(b),family=family,template=template,group=f'{template}-{g}',label=label,subject=b.hex()))
    return rows
def classify(p):
    return 'sat' if any(all(any(bool(a & (1<<(abs(l)-1)))==(l>0) for l in c) for c in p['clauses']) for a in range(1<<p['variables'])) else 'unsat'
def freeze():
    rows=make();model=train()
    assert len(rows)==48 and len({r['template'] for r in rows})==12
    assert all(classify(json.loads(bytes.fromhex(r['subject'])))==r['label'] for r in rows)
    O.mkdir()
    save(O/'corpus.json',rows);save(O/'model.json',model)
    save(O/'manifest.json',dict(protocol='e6-selector-v4',seed=SEED,source=sha(pathlib.Path(__file__).read_bytes()),sources=pins(),training_result=[TRAIN_HASH,TRAIN2_HASH],prior={k:h for k,(_,h) in PINS.items()},corpus=sha((O/'corpus.json').read_bytes()),model=sha((O/'model.json').read_bytes()),train='72 verified UNSAT from frozen v2 and v3; no validation tuning',test='48 new cases, 12 templates in 3 generator families; prior graph and SAT concepts related',rule='1-nearest neighbor, fixed normalized syntax features, choose smaller verified proof bytes, ties fixed',primary='verified UNSAT, false acceptance; compare selected proof bytes against static methods',budget=dict(cpu_seconds=2,wall_seconds=5,heap_mib=64,evidence_bytes=65536,provider_calls=0),limits=['one independent worker invocation per policy per case, selector overhead measured; external replay separate','transforms correlated; no semantic independence or external blinding','not an LLM']))
    print('FROZEN',sha((O/'manifest.json').read_bytes()),flush=True)
def cpu():resource.setrlimit(resource.RLIMIT_CPU,(2,2))
def run():
    m=load(O/'manifest.json');rows=load(O/'corpus.json');model=load(O/'model.json')
    assert m['source']==sha(pathlib.Path(__file__).read_bytes()) and m['sources']==pins()
    assert m['corpus']==sha((O/'corpus.json').read_bytes()) and rows==make()
    assert m['model']==sha((O/'model.json').read_bytes()) and model==train()
    assert not (O/'results.json').exists()
    node=shutil.which('node');assert node
    result=[];replays=[]
    for i,r in enumerate(rows):
        b=bytes.fromhex(r['subject']);p=json.loads(b);assert sha(b)==r['id'] and classify(p)==r['label']
        row={**r,'methods':{}}
        policies=[*METHODS,'selector']
        for k in policies[i%3:]+policies[:i%3]:
            start=time.monotonic()
            chosen=choose(p,model) if k=='selector' else k
            if k=='selector':row['choice']=chosen
            selection_ms=(time.monotonic()-start)*1000
            try:
                x=subprocess.run([node,'--max-old-space-size=64',str(F/'benchmark-worker-v2.mjs'),chosen],input=b,capture_output=True,timeout=5,preexec_fn=cpu)
                v=json.loads(x.stdout) if x.returncode==0 and len(x.stdout)<=140000 else dict(result='unknown',valid=False,reason='worker_error',evidence=None)
            except (subprocess.TimeoutExpired,ValueError):v=dict(result='unknown',valid=False,reason='timeout_or_parse',evidence=None)
            v['wall_ms']=(time.monotonic()-start)*1000;v['selection_ms']=selection_ms;v['attempts']=1;v['independent']='not_run'
            e=v.get('evidence');v['evidence_bytes']=len(bytes.fromhex(e)) if e else 0
            if e:
                assert v['evidence_bytes']<=65536
                replays.append((v,dict(subject=r['subject'],evidence=e,expected='sha256:'+r['id'])))
            row['methods'][k]=v
        result.append(row)
    x=subprocess.run([sys.executable,str(F/'independent-resolution-replay.py')],input=b''.join(enc(r)+b'\n' for _,r in replays),capture_output=True,timeout=60)
    assert x.returncode==0,x.stderr
    vs=x.stdout.decode().splitlines();assert len(vs)==len(replays)
    for (v,_),verdict in zip(replays,vs):v['independent']=verdict;assert verdict==v['result']
    def stats(rs,k):
        pos=[r for r in rs if r['label']=='unsat'];neg=[r for r in rs if r['label']=='sat']
        return dict(verified=sum(verified(r['methods'][k]) for r in pos),false_accept=sum(verified(r['methods'][k]) for r in neg),bytes=sum(r['methods'][k]['evidence_bytes'] for r in pos if verified(r['methods'][k])))
    summary={f:{k:stats([r for r in result if r['family']==f],k) for k in (*METHODS,'selector')} for f in sorted({r['family'] for r in result})}
    totals={k:stats(result,k) for k in (*METHODS,'selector')}
    assert all(v['false_accept']==0 for v in totals.values())
    common=[r for r in result if r['label']=='unsat' and all(verified(r['methods'][k]) for k in METHODS)]
    out=dict(manifest=sha((O/'manifest.json').read_bytes()),summary=summary,totals=totals,median_wall_ms={k:statistics.median(r['methods'][k]['wall_ms'] for r in result) for k in (*METHODS,'selector')},median_selection_ms=statistics.median(r['methods']['selector']['selection_ms'] for r in result),common=len(common),common_bytes={k:sum(r['methods'][k]['evidence_bytes'] for r in common) for k in (*METHODS,'selector')},choices=dict(collections.Counter(r['choice'] for r in result)),training_choices=dict(collections.Counter(r['choice'] for r in model)),replays=len(replays),rows=result)
    save(O/'results.json',out)
    print(json.dumps({k:v for k,v in out.items() if k!='rows'},indent=2));print('RESULT',sha((O/'results.json').read_bytes()))
if sys.argv[1:]==['freeze']:freeze()
elif sys.argv[1:]==['run']:run()
else:raise SystemExit('freeze or run required')
