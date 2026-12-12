"""Independent direct residual-subset oracle, not the native envelope recurrence."""
import csv,json,math
from pathlib import Path
cases=json.loads(Path('data/cases.json').read_text());rows=list(csv.DictReader(Path('results/first.csv').open()));steps=list(csv.DictReader(Path('results/steps.csv').open()))
assert len(cases)==96 and len(rows)==384
for case in cases:
 m=case['items'];N=1<<m;full=N-1;u=[a['utility'] for a in case['agents']]
 assert all(len(v)==N and v[0]==0 and all(v[s]<=v[s|(1<<i)] for s in range(N) for i in range(m)) for v in u)
 minimum=[[0]*N for _ in range(4)]
 for a in range(4):
  for bundle in range(N):
   threshold=u[a][full^bundle];residual=bundle;best=m
   while True:
    if u[a][residual]<=threshold:best=min(best,(bundle^residual).bit_count())
    if not residual:break
    residual=(residual-1)&bundle
   minimum[a][bundle]=best
 cost=[max(minimum[a][s],minimum[a][full^s]) for s in range(N) for a in []] # no shared recurrence
 cost=[max(max(minimum[a][s],minimum[a][full^s]) for a in range(4)) for s in range(N)]
 proxy=[[sum(v[1<<i] for i in range(m) if s&(1<<i)) for s in range(N)] for v in u]
 scale=math.lcm(*(max(1,v[full]) for v in u));pscale=math.lcm(*(max(1,v[full]) for v in proxy))
 gap=[max(abs(v[s]-v[full^s])*scale//max(1,v[full]) for v in u) for s in range(N)]
 pgap=[max(abs(v[s]-v[full^s])*pscale//max(1,v[full]) for v in proxy) for s in range(N)]
 imbalance=lambda s:abs(m-2*s.bit_count())
 objective=lambda s:(cost[s],gap[s],imbalance(s),s)
 canonical=lambda s:full^s if s&1 else s
 masks=list(range(0,N,2));chosen=[min(masks,key=lambda s:(pgap[s],imbalance(s),s)),min(masks,key=lambda s:(gap[s],imbalance(s),s)),min(masks,key=objective)]
 current=chosen[0];path=[current];lookups=0
 for _ in range(2*m):
  candidates={canonical(current^(1<<i)) for i in range(m)}
  candidates.update(canonical(current^(1<<i)^(1<<j)) for i in range(m) for j in range(i+1,m) if bool(current&(1<<i))!=bool(current&(1<<j)))
  lookups+=len(candidates);next_mask=min(candidates|{current},key=objective)
  if next_mask==current:break
  path.append(next_mask);current=next_mask
 chosen.append(current)
 saved=[{k:int(v) for k,v in r.items()} for r in rows if int(r['case'])==case['id']]
 for p,r in enumerate(saved):
  s=chosen[p];assert r['policy']==p and r['mask']==s and r['c']==cost[s] and r['gap_scaled']==gap[s] and r['proxy_gap_scaled']==pgap[s] and r['imbalance']==imbalance(s)
  if p==3:assert r['moves']==len(path)-1 and r['lookups']==lookups
  for a in range(4):
   for side,bundle in enumerate([s,full^s]):
    removed=r[f'remove{a}{side}'];assert removed&bundle==removed and removed.bit_count()==minimum[a][bundle] and u[a][bundle^removed]<=u[a][full^bundle]
 entries=[{k:int(v) for k,v in r.items()} for r in steps if int(r['case'])==case['id']]
 assert [r['mask'] for r in entries]==path
 print('checked',case['id'],case['key'],flush=True)
print('PASS96instances,384exactpolicychoices,3072minimalremovalcertificates and everyrepairpath')
