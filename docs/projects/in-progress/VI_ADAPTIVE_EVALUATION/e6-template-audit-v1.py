"""Read-only frozen corpus audit. Chain-template similarity is not general semantic equivalence."""
import collections, hashlib, json, pathlib, sys
HERE=pathlib.Path(__file__).resolve().parent
FORMAL=HERE.parents[4]/'ssss/docs/projects/in-progress/VI_FORMAL_REASONING/fixtures'
FILES={
 'development_v1':(FORMAL/'paired-evaluation-v1/corpus.json','94f91d129aee1711a1a774e59c5a595329aec0acb3e33fb7589eb830667e5efa'),
 'development_v2':(FORMAL/'paired-evaluation-v2/corpus.json','1146e3cefba079f8871a55bc9fcf3bf7bbb717f0182e43b03d5031866b1602e3'),
 'evaluation':(HERE/'e6-counterfactual-corpus-v1.json','aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105')}
def sha(b):return hashlib.sha256(b).hexdigest()
def chain(p):
    """Recognize a spanning simple implication-chain core with two unit endpoints.
    Extra clauses of size >=3 are deliberately ignored for family comparison."""
    n=p['variables']; units=[c[0] for c in p['clauses'] if len(c)==1]
    binary=[tuple(c) for c in p['clauses'] if len(c)==2]
    if len(units)!=2 or len(binary)!=n-1:return None
    edges=collections.defaultdict(list)
    for a,b in binary:
        edges[-a].append(b);edges[-b].append(a)
    candidates=set()
    for start,end in (units,units[::-1]):
        path=[start]
        while len(path)<n:
            nxt=[v for v in edges[path[-1]] if abs(v) not in {abs(x) for x in path}]
            if len(nxt)!=1:break
            path.append(nxt[0])
        if len(path)==n and abs(path[-1])==abs(end):
            candidates.add('sat-endpoint' if path[-1]==end else 'contradictory-endpoint')
    if len(candidates)!=1:return None
    return (n,candidates.pop())
def problem(clauses,n=3):return {'variables':n,'clauses':clauses}
base=problem([[1],[-1,2],[-2,3],[-3]])
assert chain(base)==(3,'contradictory-endpoint')
assert chain(problem([[2],[-2,-3],[3,1],[-1]]))==chain(base)
assert chain(problem([[1],[-1,2],[2,3],[-3]]))==None  # wrong orientation at forced endpoints
assert chain(problem([[1],[-1,2],[-2,3],[3]]))==(3,'sat-endpoint')
assert chain(problem([[1],[-1,2],[-1,3],[-3]])) is None
assert chain(problem([[1],[-1,2],[-2]] ,2))==(2,'contradictory-endpoint')
assert chain(problem(list(reversed([list(reversed(c)) for c in base['clauses']]))))==chain(base)
assert chain(problem(base['clauses']+[[1,2,3]]))==chain(base)
def run():
    sets={}; pins={}
    for name,(f,expected) in FILES.items():
        raw=f.read_bytes();assert sha(raw)==expected,(name,'pin mismatch')
        pins[name]=expected
        obj=json.loads(raw);rows=obj['rows'] if isinstance(obj,dict) else obj
        assert len(rows)==120
        counts=collections.Counter()
        subjects=[]
        for r in rows:
            b=bytes.fromhex(r['subject']);assert sha(b)==r['id']
            p=json.loads(b);key=chain(p)
            counts[str(key)]+=1
            subjects.append({'id':r['id'],'stratum':r.get('stratum'),'group':r.get('group'),'chain':key})
        sets[name]={'subjects':subjects,'counts':dict(counts)}
    dev=sets['development_v1']['subjects']+sets['development_v2']['subjects']
    ev=sets['evaluation']['subjects']
    dev_exact={tuple(r['chain']) for r in dev if r['chain']}
    dev_family={r['chain'][1] for r in dev if r['chain']}
    ev_exact={tuple(r['chain']) for r in ev if r['chain']}
    return {'protocol':'e6-template-audit-v1','input_sha256':pins,'source_sha256':sha(pathlib.Path(__file__).read_bytes()),
        'controls_passed':8,'counts':{k:v['counts'] for k,v in sets.items()},
        'evaluation_subjects':len(ev),'evaluation_chain_subjects':sum(r['chain'] is not None for r in ev),
        'evaluation_distinct_chain_signatures':len(ev_exact),
        'development_chain_subjects':sum(r['chain'] is not None for r in dev),
        'exact_chain_signature_overlap':len(ev_exact&dev_exact),
        'evaluation_subjects_with_broad_chain_family_overlap':sum(r['chain'] is not None and bool(dev_family) for r in ev),
        'evaluation_subjects_with_development_family_overlap':sum(r['chain'] is not None and r['chain'][1] in dev_family for r in ev),
        'disposition':'diagnostic only; do not claim structurally independent holdout',
        'limitations':['recognizes only spanning simple chain cores','length-insensitive family match is not logical equivalence','no external blinding or general semantic contamination guarantee'],
        'subjects':{k:v['subjects'] for k,v in sets.items()}}
if __name__=='__main__':
    result=run()
    raw=(json.dumps(result,sort_keys=True,separators=(',',':'))+'\n').encode()
    if sys.argv[1:]==['save']:
        with (HERE/'e6-template-audit-results-v1.json').open('xb') as f:f.write(raw)
    print(json.dumps({k:v for k,v in result.items() if k!='subjects'},indent=2))
    print('result_sha256',sha(raw))
