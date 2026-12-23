/* Versioned v2 library. The v1 generator is deliberately immutable to keep
   every pre-v1.1 record, flag and saved question reconstructable exactly. */
import {generateQuestion as legacy,checkAnswer,validateQuestion} from './engine.mjs';
import {templates as algebra} from './extra-algebra.mjs';
import {templates as advanced} from './extra-advanced.mjs';
import {templates as psda} from './extra-psda.mjs';
import {templates as geometry} from './extra-geometry.mjs';
export {checkAnswer,validateQuestion};
const additions={...algebra,...advanced,...psda,...geometry};
const groups=Object.fromEntries(Array.from({length:19},(_,i)=>[i+1,[1,2,3].map(d=>[{id:'legacy-'+(i+1)+'-'+d,difficulty:d,legacy:true},...(additions[i+1]||[]).filter(t=>t.difficulty===d)])]));
export const templateCatalog=Object.entries(groups).flatMap(([skillId,tiers])=>tiers.flat().map(t=>({skillId:Number(skillId),difficulty:t.difficulty,templateId:t.id,legacy:!!t.legacy})));
export const totalTemplates=templateCatalog.length;
function randomFor(seed){let h=2166136261;for(const ch of String(seed)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}let a=h>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function choices(raw,rand){
 const answer=String(raw.answer),out=[answer],same=(a,b)=>checkAnswer({answer:a},b);
 const add=x=>{x=String(x).trim();if(x&&!out.some(v=>same(v,x)))out.push(x)};
 for(const x of raw.wrong||[]){if(out.length===4)break;add(x)}
 // Numeric templates may generate a coincident distractor at special values.
 // Prefer template-authored distractors; only use nearby rational equivalents
 // as last resort. Symbolic questions must supply three distinct alternatives.
 if(raw.numeric&&out.length<4){
   const a=answer.replace('−','-').split('/');const v=Number(a[0])/(a.length===2?Number(a[1]):1);
   if(Number.isFinite(v)){for(const delta of [1,-1,2,-2,3,-3]){if(out.length===4)break;add(String(Number((v+delta).toFixed(8))))}}
 }
 if(out.length!==4)throw Error('Insufficient distinct choices for '+answer);
 for(let i=out.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out;
}
export function generateV2(skillId,difficulty,seed,forcedTemplate=null){
 skillId=Number(skillId);difficulty=Number(difficulty);
 const tier=groups[skillId]?.[difficulty-1];if(!tier)throw RangeError('Invalid skill or difficulty');
 const rand=randomFor('sat-v2|'+skillId+'|'+difficulty+'|'+seed);
 const template=forcedTemplate?tier.find(t=>t.id===forcedTemplate):tier[Math.floor(rand()*tier.length)];
 // Still advance selection RNG so forced-template reconstruction equals regular generation.
 if(forcedTemplate)rand();
 if(!template)throw Error('Unknown historical template '+forcedTemplate);
 const id='sat-v2-'+skillId+'-'+difficulty+'-'+encodeURIComponent(String(seed))+'-'+template.id;
 let q;
 if(template.legacy)q={...legacy(skillId,difficulty,seed),id};
 else{
  const r=(a,b)=>a+Math.floor(rand()*(b-a+1)),raw=template.make(r);
  q={id,skillId,difficulty,seed,prompt:String(raw.prompt),answer:String(raw.answer),solution:raw.solution.map(String),choices:raw.numeric&&rand()<.43?null:choices(raw,rand)};
  if(raw.diagram)q.diagram=raw.diagram;if(raw.table)q.table=raw.table;
 }
 q.templateId=template.id;q.engineVersion=2;
 if(!validateQuestion(q))throw Error('Invalid generated template '+id);
 return q;
}
export function getQuestion(descriptor){
 const {skillId,difficulty,seed,id}=descriptor;
 if(!id||id.startsWith('sat-v1-')){
  const q=legacy(skillId,difficulty,seed);
  if(id&&id!==q.id)throw Error('Saved v1 question identity mismatch.');
  return {...q,templateId:'legacy-'+skillId+'-'+difficulty,engineVersion:1};
 }
 if(!id.startsWith('sat-v2-'))throw Error('Unsupported question version.');
 const prefix='sat-v2-'+skillId+'-'+difficulty+'-'+encodeURIComponent(String(seed))+'-';
 if(!id.startsWith(prefix))throw Error('Saved question identity mismatch.');
 const template=id.slice(prefix.length),q=generateV2(skillId,difficulty,seed,template);
 if(q.id!==id)throw Error('Saved v2 question identity mismatch.');return q;
}
export const templateFor=descriptor=>descriptor.templateId||(descriptor.id?.startsWith('sat-v2-')?descriptor.id.slice(('sat-v2-'+descriptor.skillId+'-'+descriptor.difficulty+'-'+encodeURIComponent(String(descriptor.seed))+'-').length):'legacy-'+descriptor.skillId+'-'+descriptor.difficulty);
