import hashlib,json
from pathlib import Path
cases=json.loads(Path('data/cases.json').read_text())
expected={(m,f,s) for m in [8,10,12] for f in ['coverage','capped','complements','mixed'] for s in range(8)}
assert {(c['items'],c['family'],c['seed']) for c in cases}==expected
for c in cases:
 m=c['items']
 for a in c['agents']:
  for s,value in enumerate(a['utility']):
   present=[i for i in range(m) if s>>i&1];covered=set()
   for i in present:covered.update(j for j in range(8) if a['coverage'][i]>>j&1)
   pair_value=sum(p['weight'] for p in a['pairs'] if p['mask']&s==p['mask'])
   target={'coverage':len(covered),'capped':min(a['cap'],sum(a['weights'][i] for i in present)),'complements':pair_value,'mixed':len(covered)+2*pair_value}[c['family']]
   assert value==target
print('PASS96complete case grid and every utility-table value against authored family parameters')
