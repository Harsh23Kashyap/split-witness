import hashlib,json
from pathlib import Path

def number(key,limit):return int.from_bytes(hashlib.sha256(key.encode()).digest()[:8],'big')%limit
cases=[]
for m in [8,10,12]:
 for family in ['coverage','capped','complements','mixed']:
  for seed in range(8):
   ident=f'{family}-{m}-{seed}';agents=[]
   for a in range(4):
    key=f'{ident}|agent{a}'
    coverage=[sum(1<<j for j in range(8) if number(f'{key}|item{i}|cap{j}',4)==0) for i in range(m)]
    weights=[1+number(f'{key}|item{i}|weight',3) for i in range(m)]
    pairs=[]
    for j in range(4):
     x=number(f'{key}|pair{j}|x',m);y=(x+1+number(f'{key}|pair{j}|y',m-1))%m
     pairs.append({'mask':(1<<x)|(1<<y),'weight':1+number(f'{key}|pair{j}|weight',3)})
    values=[]
    for mask in range(1<<m):
     cap=0;total=0
     for i in range(m):
      if mask&(1<<i):cap|=coverage[i];total+=weights[i]
     complement=sum(p['weight'] for p in pairs if mask&p['mask']==p['mask'])
     value={'coverage':cap.bit_count(),'capped':min(9+a,total),'complements':complement,'mixed':cap.bit_count()+2*complement}[family]
     values.append(value)
    assert values[0]==0
    assert all(values[mask]<=values[mask|(1<<i)] for mask in range(1<<m) for i in range(m))
    agents.append({'coverage':coverage,'weights':weights,'cap':9+a,'pairs':pairs,'utility':values})
   cases.append({'id':len(cases),'key':ident,'items':m,'family':family,'seed':seed,'agents':agents})
Path('data/cases.json').write_text(json.dumps(cases,separators=(',',':'))+'\n')
with Path('data/native-input.txt').open('w') as f:
 f.write(str(len(cases))+'\n')
 for case in cases:
  f.write(f"{case['id']} {case['items']}\n")
  for agent in case['agents']:f.write(' '.join(map(str,agent['utility']))+'\n')
print('Prepared96monotone authored preference instances')
