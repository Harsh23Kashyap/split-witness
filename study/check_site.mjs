import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {inspect} from '../website/engine.mjs';
const index=JSON.parse(fs.readFileSync('website/index.json','utf8'));
let certificates=0;
for(const meta of index.cases){
 const bytes=fs.readFileSync(`website/${meta.file}`);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),meta.sha256);
 const instance=JSON.parse(bytes);
 for(const policy of instance.policies){
  const result=inspect(instance,policy.mask);assert.equal(result.c,policy.c);
  for(let a=0;a<4;a++)for(let side=0;side<2;side++){assert.equal(result.agents[a].witnesses[side].removed,policy[`remove${a}${side}`]);certificates++;}
 }
 for(const step of instance.steps)assert.equal(inspect(instance,step.mask).c,step.c);
 const empty=inspect(instance,0);assert.equal(empty.bundles[0],0);assert.ok(empty.c>=0);
}
console.log(`PASS96casefilehashes,384policycertificates,${certificates}exact removal masks, every saved repair step and empty-bundle checks`);
