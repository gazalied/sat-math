import {templates} from '../dist/extra-psda.mjs';
import assert from 'node:assert/strict';
const num=s=>{const p=String(s).split('/');return Number(p[0])/(p.length===2?Number(p[1]):1);};
function rng(seed){let s=seed>>>0;return (a,b)=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return a+s%(b-a+1)}}
let total=0, trials=0, numeric=0, table=0;const ids=new Set(),familyPrompts=new Set();
for(let skill=9;skill<=15;skill++){
 const families=templates[skill];assert.equal(families.length,7);
 assert.deepEqual(families.map(x=>x.difficulty),[1,1,2,2,3,3,3]);
 for(const entry of families){
  assert.ok(!ids.has(entry.id));ids.add(entry.id);total++;
  let sample=entry.make(rng(123));
  assert.ok(!familyPrompts.has(sample.prompt));familyPrompts.add(sample.prompt);
  for(let seed=1;seed<=1000;seed++){
   const a=entry.make(rng(seed)),b=entry.make(rng(seed));assert.deepEqual(a,b);
   assert.ok(a.prompt.length>10&&typeof a.answer==='string'&&a.answer.length>0&&a.solution.length>0);
   assert.ok(a.wrong.length>=3);
   if(a.numeric){numeric++;assert.ok(Number.isFinite(num(a.answer)));const v=[a.answer,...a.wrong].map(num);for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)assert.ok(Math.abs(v[i]-v[j])>1e-9,entry.id);
   }else assert.equal(new Set([a.answer,...a.wrong]).size,1+a.wrong.length,entry.id);
   if(a.table){table++;assert.ok(a.table.rows.length>1);assert.ok(a.table.rows.every(row=>row.length===a.table.headers.length&&row.every(v=>typeof v==='string')));}
   trials++;
  }
 }
}
// Independent arithmetic/semantic assertions using a deterministic min, max,
// and varied selector; reconstruct data table statistics and sample formulas.
const lookup=id=>Object.values(templates).flat().find(v=>v.id==='psda-'+id);
for(let seed=1;seed<=1000;seed++){
 let q=lookup('data-weighted-mean').make(rng(seed));let rows=q.table.rows.map(x=>x.map(Number));
 assert.equal(num(q.answer),rows.reduce((s,[v,c])=>s+v*c,0)/rows.reduce((s,[,c])=>s+c,0));
 q=lookup('prob-reverse-conditional').make(rng(seed));rows=q.table.rows;assert.equal(num(q.answer),Number(rows[1][1])/(Number(rows[0][1])+Number(rows[1][1])));
 q=lookup('model-squared-errors').make(rng(seed));rows=q.table.rows.map(x=>x.map(Number));
 assert.ok(rows.reduce((s,[o,a])=>s+(o-a)**2,0)<rows.reduce((s,[o,,b])=>s+(o-b)**2,0));
 q=lookup('data-frequency-mode').make(rng(seed));assert.equal(num(q.answer),Number(q.table.rows.slice().sort((a,b)=>b[1]-a[1])[0][0]));
 q=lookup('percent-weighted').make(rng(seed));const [a,b,p,c]=q.prompt.match(/\d+/g).map(Number);assert.equal(num(q.answer),(a*p+b*c)/(a+b));
 q=lookup('rate-average').make(rng(seed));const [d,v1,v2]=q.prompt.match(/\d+/g).map(Number);assert.ok(Math.abs(num(q.answer)-(2*d)/(d/v1+d/v2))<1e-9);
 q=lookup('prob-exactlyone').make(rng(seed));const [red,blue]=q.prompt.match(/\d+/g).map(Number);let wins=0,all=0;for(let i=0;i<red+blue;i++)for(let j=0;j<red+blue;j++)if(i!==j){all++;wins+=Number((i<red)!=(j<red));}assert.equal(num(q.answer),wins/all);
}
console.log('PASS PSDA',total,'distinct families,',trials,'seeded structural/determinism trials,',numeric,'numeric,',table,'table; independent checks on seven families × 1000 seeds.');
