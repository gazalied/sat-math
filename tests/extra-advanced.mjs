import assert from 'node:assert/strict';
import {templates} from '../dist/extra-advanced.mjs';
assert.deepEqual(Object.keys(templates),['6','7','8']);
let count=0; const ids=new Set();
for (const [skill,items] of Object.entries(templates)) {
 assert.equal(items.length,7);
 assert.deepEqual(items.map(t=>t.difficulty),[1,1,2,2,3,3,3]);
 for (const t of items) {
  assert.ok(!ids.has(t.id));ids.add(t.id); const prompts=new Set();
  for(let i=0;i<1024;i++){
   let state=Math.imul(i+1,2654435761)>>>0; const p=[]; const r=(min,max)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;const v=min+Math.floor(state/4294967296*(max-min+1));p.push(v);return v;};
   const q=t.make(r); count++;prompts.add(q.prompt+JSON.stringify(q.table??{}));
   assert.equal(q.wrong.length,3,t.id);assert.equal(new Set([q.answer,...q.wrong]).size,4,t.id);
   assert.ok(q.prompt&&q.solution.length>=2&&!JSON.stringify(q).includes('undefined'),t.id);
   const [a,b,c,d,e]=p;
   let expected;
   switch(t.id){
    case 'adv6-power-quotient': expected='x^'+(a*b-c);break;
    case 'adv6-perfect-square': expected=`(x − ${a})²`; break;
    case 'adv6-radical-structure': expected=a;break;
    case 'adv6-denominator-add':expected=`(${a+b}x + ${c})/x²`;break;
    case 'adv6-coefficient-identity': expected=a+b+c;break;
    case 'adv6-hidden-factor': expected=b;break;
    case 'adv6-square-shift-identity':expected=b+c;break;
    case 'adv7-absolute-distance':expected=(a+b)+(a-b);break;
    case 'adv7-square-root':expected=a*a-b;break;
    case 'adv7-extraneous-radical':expected=[-a,b].filter(x=>Math.sqrt((b-a)*x+a*b)===x).length;break;
    case 'adv7-rational-exclusion':expected=a+b;break;
    case 'adv7-tangent-discriminant':expected=b+a*a;break;
    case 'adv7-root-sum-product':expected=a*a+b*b;break;
    case 'adv7-line-parabola-intersections':expected=(b-a*a)+(a*a+b);break;
    case 'adv8-decay-interpret':expected=b*10;break;
    case 'adv8-vertex-shift':expected=`g(x) = ${a}(x − ${b})² − ${c}`;break;
    case 'adv8-table-quadratic':{const ys=q.table.rows.map(row=>Number(row[1]));expected=(ys[2]-2*ys[1]+ys[0])/2;break;}
    case 'adv8-exponential-from-table':{const ys=q.table.rows.map(row=>Number(row[1]));expected=ys[0]*ys[0]/ys[1];break;}
    case 'adv8-quadratic-vertex-recover':expected=a*b*b+c;break;
    case 'adv8-difference-quotient':{const g=x=>a*x*x+b*x+c;expected=(g(d+e)-g(d))/e;break;}
    case 'adv8-exponential-reframe':expected=b;break;
   }
   assert.equal(q.answer,String(expected),t.id+' '+JSON.stringify(q));
  }
  assert.ok(prompts.size>=5,t.id+' prompt diversity '+prompts.size);
 }
}
console.log(count+' generated cases; 21 distinct templates, exact difficulty counts, answer checks and distinct distractors passed.');
