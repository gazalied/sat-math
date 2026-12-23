import assert from 'node:assert/strict';
import {templates} from '../dist/extra-algebra.mjs';
const norm=s=>s.replace(/−\s*/g,'-');
const ns=s=>[...norm(s).matchAll(/-?\d+/g)].map(a=>+a[0]);
const value=s=>{let [a,b='1']=String(s).split('/');return +a/+b};
const line=s=>{let m=norm(s).trim().match(/^(-?\d+)x\s*([+-]\s*\d+)?$/);assert.ok(m,s);return [+m[1],m[2]?+m[2].replace(/\s/g,''):0]};
function expected(t,q){
 const p=q.prompt, [a,b,c,d,e,f,g,h]=ns(p);
 switch(t.id){
 case 'a1-reverse-operation':return c*d; // overwritten below; parse signed subtract term
 case 'a1-fraction-coefficient':return c*b/a;
 case 'a1-balance-both-sides':{let [l,r]=p.slice(6,-1).split(' = '),[m,k]=line(l),[n,z]=line(r);return (z-k)/(m-n)}
 case 'a1-clear-denominators':return c/(1/a+1/b);
 case 'a1-infinite-solutions-parameter':return a*b;
 case 'a1-zero-solutions-parameter':return a*b;
 case 'a1-combination-without-solving':{let [m,k]=line(p.match(/^If (.*?) =/)[1]),v=+p.match(/= (-?\d+),/)[1],[n,z]=line(p.match(/value of (.*?)\?/)[1]);return n*(v-k)/m+z}
 case 'a2-intercepts':return c/a;
 case 'a2-point-satisfies':return [q.answer,...q.wrong].find(s=>{let [x,y]=ns(s);return a*x+b*y===c});
 case 'a2-rearrange-slope':return a/-b;
 case 'a2-fit-standard-form':return (b-a*c)/d;
 case 'a2-equivalent-equations':return b*d/a;
 case 'a2-perpendicular-line':return b/a;
 case 'a2-fixed-budget-change':return a*c/b;
 case 'a3-rate-table':return (d-b)/(c-a);
 case 'a3-intercept-meaning':return 'The fixed rental charge before any hours of use.';
 case 'a3-inverse-input':return (d-b)/a-c;
 case 'a3-average-two-points':return b+(d-b)/(c-a)*(e-a);
 case 'a3-composition-slope':return a*c;
 case 'a3-shifted-intercept':{let m=p.match(/f\(x\) = (.*?) is shifted/);[a,b];const [s,i]=line(m[1]);const [x,y]=ns(p.slice(p.indexOf('is shifted')));return i-s*x-y}
 case 'a3-parallel-offset':return -ns(p.slice(p.indexOf('At x =')))[1];
 case 'a4-substitution':return a*(c-b)/(1+a)+b;
 case 'a4-elimination':return (c-f)/(b-e);
 case 'a4-no-solution-parallel':return 'No solutions';
 case 'a4-solve-number-of-items':return (d*a-b)/(d-c);
 case 'a4-infinite-parameter':return b*d/a;
 case 'a4-combination-direct':{const det=a*e-b*d,x=(c*e-b*f)/det,y=(a*f-c*d)/det;return g*x+h*y}
 case 'a4-rate-breakeven':{let v=(a-c)/(d-b);return a+b*v}
 case 'a5-strict-bound':return 'x < '+((c-b)/a);
 case 'a5-integer-threshold':return Math.ceil(b/a);
 case 'a5-range-intersection':return c-Math.ceil(b/a);
 case 'a5-halfplane-boundary':return [q.answer,...q.wrong].find(s=>{let [x,y]=ns(s);return a*x+b*y>c});
 case 'a5-compound-count':return Math.floor((d-c)/b)-Math.floor((a-c)/b);
 case 'a5-resource-constraint':return Math.floor((d-a*b)/(c-b));
 case 'a5-linear-optimization':return b*d+c*(a-d);
 }
}
let checks=0,total=0;const ids=new Set(),promptFamilies=new Set();
for(let sk=1;sk<=5;sk++){
 assert.equal(templates[sk].length,7);
 assert.deepEqual(templates[sk].map(t=>t.difficulty).sort(),[1,1,2,2,3,3,3]);
 for(const t of templates[sk]){
  assert(!ids.has(t.id));ids.add(t.id);
  const prompts=new Set();
  for(let seed=1;seed<=400;seed++){
   const rng=()=>{let s=seed;return(a,b)=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return a+Math.floor(s/4294967296*(b-a+1))}};
   const q=t.make(rng());assert.deepEqual(q,t.make(rng()));
   assert(q.prompt&&q.answer&&q.solution.length&&q.wrong.length===3);
   assert.equal(typeof q.numeric,'boolean');
   assert.equal(new Set([q.answer,...q.wrong].map(q.numeric?value:String)).size,4,t.id);
   assert(![q.prompt,q.answer,...q.solution,...q.wrong].some(s=>/undefined|NaN|Infinity/.test(s)));
   prompts.add(q.prompt);let expectedValue;
   if(t.id==='a1-reverse-operation'){let [b,d,c]=ns(q.prompt);expectedValue=d*c-b}
   else expectedValue=expected(t,q);
   assert.notEqual(expectedValue,undefined,t.id);
   if(q.numeric)assert.ok(Math.abs(value(q.answer)-expectedValue)<1e-7,JSON.stringify({t:t.id,p:q.prompt,a:q.answer,v:expectedValue}));
   else assert.equal(q.answer,expectedValue,t.id);
   checks++;total++;
  }
  assert(prompts.size>5,'Low variation: '+t.id);
  if(t.id==='a1-reverse-operation'||t.id==='a1-fraction-coefficient'){}
  promptFamilies.add(t.make((a,b)=>a).prompt.replace(/-?\d+/g,'#'));
 }
}
assert.equal(ids.size,35);
assert.equal(promptFamilies.size,35);
console.log(total+' generated algebra cases; '+checks+' prompt-derived mathematical/qualitative checks; 35 distinct prompt families; 7 new templates per skill.');
