import assert from 'node:assert/strict';
import {templates} from '../dist/extra-geometry.mjs';
function rand(seed){let s=seed|0;return(a,b)=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return a+Math.floor(s/4294967296*(b-a+1));}}
const rational=x=>{const [p,q=1]=String(x).split('/').map(Number);return p/q;};
const numbers=s=>[...s.replace(/−\s*/g,'-').matchAll(/-?\d+/g)].map(x=>+x[0]);
const anywhere=s=>[...s.replace(/−\s*/g,'-').matchAll(/-?\d+(?:\/\d+)?/g)].map(x=>rational(x[0]));
const close=(q,expected)=>{if(q.numeric)assert.ok(Math.abs(rational(q.answer)-expected)<1e-9,`${q.prompt} expected ${expected}, got ${q.answer}`);else assert.equal(q.answer,expected);};
function verify(id,q){
 const [a,b,c,d,e]=numbers(q.prompt),p=q.prompt;let m,x,y,z;
 switch(id){
 case 'g16-triangle-height':return close(q,2*b/a);
 case 'g16-prism-length':return close(q,c/(a*b));
 case 'g16-corner-notch':return close(q,a*b-c*d);
 case 'g16-trapezoid-base':return close(q,2*b/a-c);
 case 'g16-area-perimeter-scale':return close(q,b*Math.sqrt(c/a));
 case 'g16-liquid-transfer':return close(q,a*a*b/(c*c));
 case 'g16-open-box':return close(q,a*b+2*(a+b)*c/(a*b));
 case 'g17-vertical-angle':return close(q,(a-c)/b);
 case 'g17-straight-angle':return close(q,180-a);
 case 'g17-corresponding':return close(q,(b-d)/(c-a));
 case 'g17-isosceles-ratio':return close(q,180/(a+2));
 case 'g17-nested-triangles':return close(q,(a+b)/a*c);
 case 'g17-isosceles-exterior-base':return close(q,180-2*(180-a));
 case 'g17-parallelogram-angle':return close(q,a-b);
 case 'g18-missing-leg':return close(q,Math.sqrt(a*a-b*b));
 case 'g18-complementary-ratios':return close(q,anywhere(p)[0]);
 case 'g18-special-triangle':return close(q,(d/2)+'√3');
 case 'g18-tangent-height':{const [run,tangent]=anywhere(p);return close(q,run*tangent);}
 case 'g18-altitude-area':return close(q,a*b/Math.hypot(a,b));
 case 'g18-level-ground-two-points':return close(q,a*c/(a+b));
 case 'g18-spatial-angle':return close(q,Math.hypot(a,b)/Math.hypot(a,b,c));
 case 'g19-area-diameter':return close(q,2*Math.sqrt(a));
 case 'g19-fraction-central-angle':return close(q,360*anywhere(p)[0]);
 case 'g19-inscribed-major':return close(q,(360-a)/2);
 case 'g19-radian-coefficient':{const [r,s]=anywhere(p);return close(q,s/r);}
 case 'g19-complete-squares':return close(q,Math.sqrt(a*a/4+b*b/4-c));
 case 'g19-tangent-slope':return close(q,-(c-a)/(d-b));
 case 'g19-chord-length':return close(q,2*Math.sqrt(a*a-b*b));
 default:throw new Error('Missing independent check: '+id);
 }
}
const ids=new Set(),norm=s=>s.replace(/[−-]?\d+(?:\/\d+)?/g,'#');
let count=0,diagrams=0;
for(const skill of [16,17,18,19]){
 const list=templates[skill],counts=[0,0,0,0];assert.equal(list.length,7);
 const shapes=new Set();
 for(const item of list){
  assert.ok(!ids.has(item.id));ids.add(item.id);
  counts[item.difficulty]++;
  const prompts=new Set();
  for(let i=0;i<200;i++){
   // Scatter seeds across the entire LCG range, not adjacent near-identical first draws.
   const seed=Math.imul(i+1,0x9e3779b1);
   const q=item.make(rand(seed));assert.deepEqual(item.make(rand(seed)),q);
   assert.equal(typeof q.answer,'string');assert.equal(typeof q.numeric,'boolean');assert.ok(q.prompt&&q.solution.length);
   const cv=q.numeric?rational:String;
   const choices=[q.answer,...q.wrong.slice(0,3)].map(cv);
   assert.equal(choices.length,4);assert.equal(new Set(choices).size,4,q.prompt);assert.ok(!q.numeric||choices.every(Number.isFinite));
   verify(item.id,q);
   if(q.diagram){diagrams++;assert.match(q.diagram.svg,/^<svg viewBox=/);assert.doesNotMatch(q.diagram.svg,/<script|onload|https?:\/\/(?!www\.w3\.org)/);}
   prompts.add(q.prompt);count++;
  }
  assert.ok(prompts.size>=6,`${item.id}: only ${prompts.size} prompts`);
  const sample=item.make(rand(11));const shape=norm(sample.prompt);
  assert.ok(!shapes.has(shape),item.id);shapes.add(shape);
 }
 assert.deepEqual(counts,[0,2,2,3]);
}
assert.equal(ids.size,28);assert.ok(diagrams>100);
console.log(`Geometry: ${ids.size} new archetypes; ${count} independently solved generated cases; ${diagrams} diagrams. Tier counts, deterministic output, distinct choices and diversity passed.`);
