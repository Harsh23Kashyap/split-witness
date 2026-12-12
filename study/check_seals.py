from pathlib import Path
import hashlib,json
for name,digest in json.loads(Path('EVIDENCE_SEAL.json').read_text()).items():assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,name
assert Path('results/first.csv').read_bytes()==Path('results/fresh.csv').read_bytes()
assert Path('results/steps.csv').read_bytes()==Path('results/fresh-steps.csv').read_bytes()
print('PASS original evidence seal and both native fresh result/path byte comparisons')
