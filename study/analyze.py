import csv,hashlib,json,math
from pathlib import Path
cases=json.loads(Path('data/cases.json').read_text());rows=[{k:int(v) for k,v in r.items()} for r in csv.DictReader(Path('results/first.csv').open())];steps=[{k:int(v) for k,v in r.items()} for r in csv.DictReader(Path('results/steps.csv').open())]
policies=['Singleton proxy','Full-utility gap','Exact deletion oracle','Bounded repair']
summary={'instances':96,'policies':[],'repair_comparisons':[],'scope':'Four authored monotone utility families; no population or scalable-algorithm claim.'}
for p,name in enumerate(policies):
 selected=rows[p::4];summary['policies'].append({'id':p,'name':name,'c_sum':sum(r['c'] for r in selected),'cases_above_oracle':sum(r['c']>rows[r['case']*4+2]['c'] for r in selected)})
for p in [0,1]:
 deltas=[rows[i*4+p]['c']-rows[i*4+3]['c'] for i in range(96)]
 summary['repair_comparisons'].append({'baseline':p,'strict_c_wins':sum(d>0 for d in deltas),'ties':sum(d==0 for d in deltas),'losses':sum(d<0 for d in deltas)})
summary['repair_accepted_moves']=sum(r['moves'] for r in rows[3::4]);summary['repair_score_lookups']=sum(r['lookups'] for r in rows[3::4])
Path('results/summary.json').write_text(json.dumps(summary,indent=2)+'\n')
website=Path('website');(website/'cases').mkdir(parents=True,exist_ok=True)
index=[]
for case in cases:
 selected=rows[case['id']*4:(case['id']+1)*4];scale=math.lcm(*(max(1,a['utility'][-1]) for a in case['agents']))
 payload={**case,'policies':selected,'steps':[r for r in steps if r['case']==case['id']],'gap_denominator':scale}
 body=(json.dumps(payload,separators=(',',':'))+'\n').encode();name=f"cases/{case['id']:02}.json";(website/name).write_bytes(body)
 index.append({k:case[k] for k in ['id','key','items','family','seed']}|{'file':name,'sha256':hashlib.sha256(body).hexdigest(),'policy_c':[r['c'] for r in selected]})
(website/'index.json').write_text(json.dumps({'cases':index,'summary':summary,'protocol_commit':'8c7bdb3','control_commit':'7d28aaf'},separators=(',',':'))+'\n')
print(json.dumps(summary,indent=2))
