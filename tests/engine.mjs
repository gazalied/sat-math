import assert from 'node:assert/strict';
import {generateQuestion,checkAnswer,validateQuestion} from '../dist/engine.mjs';
const normalized=s=>s.replace(/−\s*/g,'-');
const ns=s=>[...normalized(s).matchAll(/-?\d+/g)].map(a=>Number(a[0]));
function line(s){const a=normalized(s).trim().match(/^(-?\d*)x\s*([+-]\s*\d+)?$/);assert.ok(a,s);return [a[1]===''?1:a[1]==='-'?-1:+a[1],a[2]?Number(a[2].replace(/\s/g,'')):0]}
function poly(s){const a=normalized(s).trim().match(/^x²\s*([+-]\s*\d*x)?\s*([+-]\s*\d+)?$/);assert.ok(a,s);let b=a[1]?.replace(/[x\s]/g,'')||'0';return [b==='+'?1:b==='-'?-1:+b,a[2]?Number(a[2].replace(/\s/g,'')):0]}
const close=(q,v)=>assert.ok(checkAnswer(q,v),q.id+' '+q.prompt+' expected '+v+', got '+q.answer);
function verify(q){
 const p=normalized(q.prompt),a=ns(p),[x,y,z,w,u,v]=a;
 let f,b,c,d;
 switch(q.skillId*10+q.difficulty){
 case 11: [f,b]=line(p.match(/^If (.*?) =/)[1]);close(q,(a.at(-1)-b)/f);break;
 case 12: close(q,(w-z)/x-y);break;
 case 13: close(q,(x-z)/y);break;
 case 21: close(q,(w-y*x)/z);break;
 case 22: [f,b]=line(p.match(/equation y = (.*?)\./)[1]);close(q,(a.at(-1)-b)/f);break;
 case 23: close(q,`${x} + ${y}d = ${z}`);break;
 case 31: [f,b]=line(p.match(/f\(x\) = (.*?),/)[1]);close(q,f*a.at(-1)+b);break;
 case 32: close(q,y-(w-y)/(z-x)*x);break;
 case 33: close(q,x-y*z);break;
 case 41: close(q,(x+y)/2);break;
 case 42: [f,b]=line(p.match(/of y = (.*?) and/)[1]);[c,d]=line(p.match(/ and y = (.*?)\./)[1]);close(q,f*(d-b)/(f-c)+b);break;
 case 43: close(q,(y-z*x)/(w-z));break;
 case 51: close(q,'x < '+((z-y)/x));break;
 case 52: close(q,Math.floor((x-y)/z));break;
 case 53: {
   const choices=q.choices.map(c=>({c,xy:ns(c)}));const correct=choices.filter(({xy:[a,b]})=>x*a+y*b<=z&&b>=w);
   assert.equal(correct.length,1);close(q,correct[0].c);break;
 }
 case 61: [f,b]=line(q.answer);assert.equal(f,x+z);assert.equal(b,x*y+w);break;
 case 62: [f,b]=poly(q.answer);assert.equal(f,x+y);assert.equal(b,x*y);break;
 case 63: {
   const divisor=x,[b,c]=poly(p.match(/equivalent to \((.*?)\) \/ /)[1]);[f,d]=line(q.answer.replace('x +','1x +'));assert.equal(f,1);assert.equal(b,d-divisor);assert.equal(c,-divisor*d);break;
 }
 case 71: close(q,Math.sqrt(x));break;
 case 72: [b,c]=poly(p.match(/of (.*?) = 0/)[1]);close(q,(-b+Math.sqrt(b*b-4*c))/2);break;
 case 73: [b,c]=line(p.match(/and y = (.*?) define/)[1]);close(q,(b+Math.sqrt(b*b+4*c))/2);break;
 case 81: close(q,z);break;
 case 82: close(q,x*y**z);break;
 case 83: close(q,2*Math.sqrt((w-z)/x));break;
 case 91: close(q,x/y*z);break;
 case 92: close(q,z*y/(x+y));break;
 case 93: close(q,`${x*(y*60+z)}/60`);break;
 case 101: close(q,x*y/100);break;
 case 102: close(q,y*100/(100-x));break;
 case 103: close(q,(100+x)*(100-y)/100-100);break;
 case 111: close(q,a.reduce((a,b)=>a+b,0)/a.length);break;
 case 112: close(q,(z+w)/2);break;
 case 113: assert.equal((x+y+z+w)/4,(u+v+a[6]+a[7])/4);assert.ok(a[7]-u>w-x);close(q,'Same mean; B has larger standard deviation.');break;
 case 121: [b,c]=line(p.match(/y = (.*?)\./)[1]);close(q,b*a.at(-1)+c);break;
 case 122: [b,c]=line(p.match(/y = (.*?) predicts/)[1]);close(q,a.at(-1)-(b*a.at(-2)+c));break;
 case 123: {const seq=a.slice(4,8);const base=seq[1]/seq[0];assert.ok(seq.every((n,i)=>n===seq[0]*base**i));close(q,`y = ${seq[0]} · ${base}ˣ`);break}
 case 131: close(q,`${x}/${x+y}`);break;
 case 132: close(q,`${x}/${x+y}`);break;
 case 133: close(q,`${x*(x-1)}/${(x+y)*(x+y-1)}`);break;
 case 141: close(q,x-y);break;
 case 142: close(q,`A plausible population percentage is between ${y-z}% and ${y+z}%.`);break;
 case 143: close(q,'The margin of error would decrease.');break;
 case 151: close(q,'The groups can be compared for an association, but causation is not established.');break;
 case 152: close(q,`Randomly select ${x/100} households from a complete citywide address list.`);break;
 case 153: close(q,'A causal comparison is possible for the study participants, but broad generalization requires a representative sample.');break;
 case 161: close(q,x*y);break;
 case 162: close(q,x*y*z*w**3);break;
 case 163: close(q,`${2*x*x*y}/3`);break;
 case 171: close(q,180-x-y);break;
 case 172: close(q,y/x*z);break;
 case 173: assert.ok(x<180&&x>0);close(q,(x-w)/(y+z));break;
 case 181: close(q,Math.hypot(x,y));break;
 case 182: close(q,`${x}/${Math.hypot(x,y)}`);break;
 case 183: close(q,Math.hypot(x,y)*z/x);break;
 case 191: close(q,x);break;
 case 192: close(q,Math.sqrt(a.at(-1)));break;
 case 193: close(q,`${y*x*x}/360`);break;
 default:throw Error('Missing verification for '+q.id);
 }
}
let total=0,checks=0,diagramCount=0,mc=0,entered=0;
for(let skill=1;skill<=19;skill++)for(let difficulty=1;difficulty<=3;difficulty++){
 const ids=new Set(),prompts=new Set();
 for(let seed=0;seed<1000;seed++){
  const q=generateQuestion(skill,difficulty,seed);
  assert.ok(validateQuestion(q));assert.deepEqual(generateQuestion(skill,difficulty,seed),q);
  assert.equal(q.skillId,skill);assert.equal(q.difficulty,difficulty);assert.equal(q.seed,seed);
  assert.ok(!ids.has(q.id));ids.add(q.id);prompts.add(q.prompt);
  assert.ok(checkAnswer(q,q.answer));
  if(q.choices){mc++;assert.equal(q.choices.filter(a=>checkAnswer(q,a)).length,1)}
  else entered++;
  if(q.diagram){diagramCount++;assert.match(q.diagram.svg,/^<svg viewBox=/);assert.doesNotMatch(q.diagram.svg,/<script|onload|https?:\/\/(?!www\.w3\.org)/)}
  if(seed<250){verify(q);checks++}
  total++;
 }
 assert.ok(prompts.size>5,`Too little variation in skill ${skill} difficulty ${difficulty}`);
}
assert.ok(mc>1000&&entered>1000&&diagramCount>100);
for(const [a,b,expected] of [['1/2','.5',true],['-2/3','−4/6',true],['0','-0.0',true],['1/3','0.3333',false],['1/2','1/0',false],['2','2e0',false],['x + 2','x + 2',true],['0.5','2/4',true],['3','',false]])assert.equal(checkAnswer({answer:a},b),expected);
assert.throws(()=>generateQuestion(20,1,1),RangeError);assert.throws(()=>generateQuestion(1,0,1),RangeError);
console.log(`${total.toLocaleString()} generated cases; ${checks.toLocaleString()} independent math checks across 19 × 3 tiers; ${mc} MCQ, ${entered} student-produced, ${diagramCount} diagrams. Exact rational, deterministic output, uniqueness and invalid-input guards passed.`);
