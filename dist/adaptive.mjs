// Local, first-attempt-only adaptive practice. No claimed SAT score inference.
const VERSION=1, IDS=Array.from({length:19},(_,i)=>i+1);
const DAY=86400000, HOUR=3600000, MIN=60000;
const DOMAIN_SKILLS={algebra:[1,2,3,4,5],advanced:[6,7,8],psda:[9,10,11,12,13,14,15],geometry:[16,17,18,19]};
const COVERAGE_ORDER=[1,6,9,16,2,7,10,17,3,8,11,18,4,12,19,5,13,14,15];
const MODES=new Set(['mixed','sat','targeted','foundation','foundational','review']);
// One 20-question rotation: 7 Algebra, 7 Advanced, 3 PSDA, 3 Geometry.
const SAT_ROTATION=['algebra','advanced','psda','algebra','advanced','geometry','algebra','advanced','psda','algebra','advanced','geometry','algebra','advanced','psda','algebra','advanced','geometry','algebra','advanced'];
const variantKey=r=>r.id.startsWith('sat-v2-')?r.id:'v1:'+r.skillId+':'+r.difficulty+':'+r.seed;
const templateKey=r=>r.templateId||('legacy-'+r.skillId+'-'+r.difficulty);
const goodSkill=n=>Number.isInteger(n)&&n>=1&&n<=19;
const goodDifficulty=n=>Number.isInteger(n)&&n>=1&&n<=3;
const goodSeed=n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647;
const ts=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=8640000000000000;
const goodId=s=>typeof s==='string'&&s.length>0&&s.length<=256;
const med=values=>{if(!values.length)return null;const a=[...values].sort((a,b)=>a-b),m=Math.floor(a.length/2);return Math.round(a.length%2?a[m]:(a[m-1]+a[m])/2);};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ordered=records=>records.map((r,i)=>({r,i})).sort((a,b)=>a.r.at-b.r.at||a.i-b.i).map(v=>v.r);

export function newState(){
  return {version:VERSION,records:[],flags:[],mode:'mixed',target:null,current:null,counter:0,satCounter:0};
}

function recordShape(r){
  if(!r||typeof r!=='object'||!goodId(r.id)||!goodSkill(r.skillId)||!goodDifficulty(r.difficulty)||!goodSeed(r.seed)||
     typeof r.correct!=='boolean'||typeof r.skipped!=='boolean'||typeof r.flagged!=='boolean'||
     !ts(r.at)||!ts(r.timeMs)||typeof r.answer!=='string'||r.answer.length>2000||
     r.skipped&&r.correct||r.assisted!==undefined&&typeof r.assisted!=='boolean'||r.templateId!==undefined&&!goodId(r.templateId))throw Error('Invalid practice record.');
  return {id:r.id,skillId:r.skillId,difficulty:r.difficulty,seed:r.seed,correct:r.correct,skipped:r.skipped,
    flagged:r.flagged,timeMs:r.timeMs,at:r.at,answer:r.answer,assisted:!!r.assisted,...(r.templateId?{templateId:r.templateId}:{})};
}
function flagShape(f){
  if(!f||typeof f!=='object'||!goodId(f.id)||!goodSkill(f.skillId)||!goodDifficulty(f.difficulty)||!goodSeed(f.seed)||!ts(f.at))
    throw Error('Invalid flagged question.');
  return {id:f.id,skillId:f.skillId,difficulty:f.difficulty,seed:f.seed,at:f.at};
}
// Marked flags are live; the answer and its correctness never change.
export function recordAttempt(state,record){
  const r=recordShape(record);
  if(state.records.some(old=>old.id===r.id||variantKey(old)===variantKey(r)))return false;
  r.flagged=r.flagged||state.flags.some(f=>f.id===r.id);
  state.records.push(r);
  if(r.flagged&&!state.flags.some(f=>f.id===r.id))
    state.flags.push(flagShape(r));
  return true;
}
export function toggleFlag(state,question,now=Date.now()){
  const i=state.flags.findIndex(f=>f.id===question.id);
  if(i>=0){
    state.flags.splice(i,1);
    const r=state.records.find(r=>r.id===question.id);if(r)r.flagged=false;
    return false;
  }
  state.flags.push(flagShape({...question,at:now}));
  const r=state.records.find(r=>r.id===question.id);if(r)r.flagged=true;
  return true;
}

function evaluateSkill(skillId,rows,flags,now){
  const history=ordered(rows),answered=history.filter(r=>!r.skipped&&!r.assisted),last=history.at(-1),lastAnswer=answered.at(-1);
  const recent=answered.slice(-6),correct=answered.filter(r=>r.correct).length;
  const recentWins=recent.filter(r=>r.correct);
  const lastRecentWin=recentWins.at(-1);
  const delayedWin=lastRecentWin&&answered.some(r=>r.correct&&r.at<=lastRecentWin.at-DAY);
  // Must have repeated independent correct work, including a later (>=24h)
  // medium/hard answer. Seeing an explanation or skipping never earns mastery.
  const mastered=recent.length>=5&&recentWins.length>=5&&last?.correct&&!last.assisted&&last.difficulty>=2&&
    recentWins.filter(r=>r.difficulty>=2).length>=2&&!!delayedWin;
  const level=mastered?'mastered':correct>=2?'developing':history.length?'exposed':'unseen';
  let streak=0;
  for(let i=history.length-1;i>=0&&history[i].correct&&!history[i].skipped&&!history[i].assisted;i--)streak++;
  let difficulty=lastAnswer?.difficulty??1;
  if(last?.skipped||last?.assisted||lastAnswer&&!lastAnswer.correct)difficulty=Math.max(1,difficulty-1);
  else if(last?.correct&&streak>=2&&history.at(-2)?.difficulty>=difficulty)difficulty=Math.min(3,difficulty+1);
  let nextDue=null;
  if(last){
    const interval=!last.correct||last.skipped||last.assisted?0:mastered?3*DAY:streak>=3?DAY:streak===2?HOUR:15*MIN;
    nextDue=last.at+interval;
  }else if(flags.length)nextDue=flags[0].at;
  return {skillId,attempted:answered.length,correct,skipped:history.filter(r=>r.skipped).length,assisted:history.filter(r=>r.assisted&&!r.skipped).length,templates:new Set(answered.map(templateKey)).size,
    accuracy:answered.length?correct/answered.length:null,medianMs:med(answered.map(r=>r.timeMs)),
    level,due:nextDue!==null&&nextDue<=now,nextDue,difficulty,
    exposed:history.length>0,flagCount:flags.length,lastAt:last?.at??null,
    lastCorrect:last?last.correct&&!last.skipped&&!last.assisted:null,lastAssisted:!!last?.assisted,streak,recentAccuracy:recent.length?recentWins.length/recent.length:null};
}
export function skillStats(state,now=Date.now()){
  const grouped=IDS.map(()=>[]),flags=IDS.map(()=>[]);
  for(const r of state.records??[])if(goodSkill(r.skillId))grouped[r.skillId-1].push(r);
  for(const f of state.flags??[])if(goodSkill(f.skillId))flags[f.skillId-1].push(f);
  return IDS.map(id=>evaluateSkill(id,grouped[id-1],flags[id-1],now));
}
function reasonFor(s){
  if(s.flagCount)return 'flagged questions';
  if(s.lastAssisted)return 'independent retry after a hint';
  if(s.lastCorrect===false)return 'recent error or skip';
  if(s.due)return 'spaced retrieval due';
  if(s.level==='unseen')return 'new skill';
  if(s.level==='mastered')return 'maintenance practice';
  return 'more independent practice';
}
function reviewPriority(s,now){
  const dueTime=s.nextDue==null?0:clamp((now-s.nextDue)/DAY,0,30);
  return (s.flagCount?50+Math.min(s.flagCount,5):0)+(s.lastCorrect===false?30:0)+(s.due?20+dueTime:0)+
    (s.level==='exposed'?8:s.level==='developing'?5:0)+((1-(s.recentAccuracy??0.5))*8);
}
function rankReview(stats,now){
  return stats.filter(s=>s.flagCount||s.exposed&&(s.level!=='mastered'||s.due))
    .sort((a,b)=>reviewPriority(b,now)-reviewPriority(a,now)||(a.lastAt??0)-(b.lastAt??0)||a.skillId-b.skillId);
}
export function reviewQueue(state,now=Date.now()){
  return rankReview(skillStats(state,now),now).map(s=>({...s,reason:reasonFor(s)}));
}
function seedFor(state){
  const used=new Set([...(state.records??[]),...(state.flags??[]),...(state.current?[state.current]:[])].map(r=>r.seed));
  let n=goodSeed(state.counter)?state.counter:0;
  for(let tries=0;tries<=used.size;tries++){
    n=n>=2147483647?1:n+1;
    if(!used.has(n)){state.counter=n;return n;}
  }
  throw Error('Unable to allocate an unused seed.');
}
export function pickNext(state,{mode=state.mode??'mixed',target=state.target??null,now=Date.now()}={}){
  if(!MODES.has(mode))throw Error('Unknown practice mode.');
  if(mode==='targeted'&&!goodSkill(target))throw Error('Select a valid target skill.');
  const stats=skillStats(state,now),ranked=rankReview(stats,now);
  const history=ordered(state.records??[]),last=history.at(-1),before=history.at(-2);
  const recentPair=last&&before&&last.skillId===before.skillId?last.skillId:null;
  const unseen=COVERAGE_ORDER.map(id=>stats[id-1]).filter(s=>s.level==='unseen'&&!s.flagCount);
  const avoid=s=>s.skillId!==recentPair;
  let chosen,reason;
  const firstUnseen=unseen.find(avoid)||unseen[0];
  if(mode==='targeted'||((mode==='foundation'||mode==='foundational')&&goodSkill(target))){
    chosen=stats[target-1];reason=mode==='targeted'?'targeted practice':'foundational drill';
  }else if(mode==='sat'){
    const domain=SAT_ROTATION[(state.satCounter||0)%SAT_ROTATION.length];state.satCounter=((state.satCounter||0)+1)%2147483647;
    const ids=DOMAIN_SKILLS[domain],inDomain=s=>ids.includes(s.skillId);
    chosen=unseen.find(inDomain)||ranked.find(s=>inDomain(s)&&avoid(s))||ranked.find(inDomain)||[...stats].filter(inDomain).sort((a,b)=>(a.lastAt??0)-(b.lastAt??0))[0];
    reason='SAT-weighted · '+domain;
  }else if(mode==='review'){
    chosen=ranked.find(avoid)||ranked[0]||firstUnseen;
    reason=chosen?reasonFor(chosen):'maintenance practice';
  }else{
    // A mistake gets one immediate fresh variant, then interleave. Every third
    // choice reserves room for an uncovered skill when there are any left.
    if(last&&(!last.correct||last.assisted)&&!last.skipped&&recentPair!==last.skillId&&mode==='mixed'&&
      (!(state.counter%3===2)||!firstUnseen)){
      chosen=stats[last.skillId-1];reason='fresh variant after error';
    }else if(firstUnseen&&(!ranked.length||state.counter%3===2||!last)){
      chosen=firstUnseen;reason='new skill coverage';
    }else{
      chosen=ranked.find(avoid)||firstUnseen||ranked[0];
      if(chosen)reason=reasonFor(chosen);
    }
  }
  if(!chosen){
    // Completed review queues don't strand the learner: periodically revisit
    // least recently practiced mastered skills.
    chosen=[...stats].sort((a,b)=>(a.due?0:1)-(b.due?0:1)||(a.lastAt??0)-(b.lastAt??0)||a.skillId-b.skillId)
      .find(avoid)||stats[0];
    reason=reason||'maintenance practice';
  }
  const foundational=mode==='foundation'||mode==='foundational';
  return {skillId:chosen.skillId,difficulty:foundational?1:chosen.difficulty,seed:seedFor(state),
    reason:foundational?'foundational drill':reason||reasonFor(chosen)};
}

function rollup(records){
  const attempted=records.filter(r=>!r.skipped&&!r.assisted),correct=attempted.filter(r=>r.correct).length;
  const assisted=records.filter(r=>r.assisted&&!r.skipped);
  return {attempted:attempted.length,correct,skipped:records.filter(r=>r.skipped).length,assisted:assisted.length,assistedCorrect:assisted.filter(r=>r.correct).length,uniqueTemplates:new Set(attempted.map(templateKey)).size,
    accuracy:attempted.length?correct/attempted.length:null,medianMs:med(attempted.map(r=>r.timeMs))};
}
export function summarize(state,now=Date.now()){
  const skills=skillStats(state,now),records=ordered(state.records??[]);
  const domains=Object.entries(DOMAIN_SKILLS).map(([id,ids])=>({id,...rollup(records.filter(r=>ids.includes(r.skillId))),
    coverage:skills.filter(s=>ids.includes(s.skillId)&&s.attempted>0).length,total:ids.length,
    mastered:skills.filter(s=>ids.includes(s.skillId)&&s.level==='mastered').length}));
  const recent=records.slice(-20).reverse();
  return {...rollup(records),coverage:skills.filter(s=>s.attempted>0).length,mastered:skills.filter(s=>s.level==='mastered').length,
    recent,skills,domains,flagCount:state.flags?.length??0,reviewCount:rankReview(skills,now).length,
    recentAccuracy:rollup(recent).accuracy};
}

function currentShape(q){
  if(q==null)return null;
  if(typeof q!=='object'||!goodSkill(q.skillId)||!goodDifficulty(q.difficulty)||!goodSeed(q.seed))
    throw Error('Invalid saved question.');
  const out={skillId:q.skillId,difficulty:q.difficulty,seed:q.seed};
  if(q.id!==undefined){if(!goodId(q.id))throw Error('Invalid saved question ID.');out.id=q.id;}
  const text=['reason','answer','response','input','status','selected','templateId'];
  const bool=['checked','flagged','skipped','correct','submitted','revealed','assisted'];
  const number=['startedAt','shownAt','timeMs','elapsedMs','answeredAt','at','hintCount','engineVersion'];
  for(const k of text)if(q[k]!==undefined){if(typeof q[k]!=='string'||q[k].length>2000)throw Error('Invalid saved question field.');out[k]=q[k];}
  for(const k of bool)if(q[k]!==undefined){if(typeof q[k]!=='boolean')throw Error('Invalid saved question field.');out[k]=q[k];}
  for(const k of number)if(q[k]!==undefined){if(!ts(q[k]))throw Error('Invalid saved question timing.');out[k]=q[k];}
  return out;
}
export function validateImport(data){
  // A raw state or a versioned export envelope is supported, no executable data.
  const d=data?.state??data;
  if(!d||typeof d!=='object'||d.version!==VERSION||!Array.isArray(d.records)||!Array.isArray(d.flags))
    throw Error('This is not a compatible SAT Math progress backup.');
  if(d.records.length>100000||d.flags.length>100000)throw Error('Progress backup is too large.');
  const result=newState(),seen=new Set(),variants=new Set();
  for(const raw of d.records){
    const r=recordShape(raw),v=variantKey(r);
    if(seen.has(r.id)||variants.has(v))throw Error('Duplicate first-attempt record.');
    seen.add(r.id);variants.add(v);result.records.push(r);
  }
  const flaggedSeen=new Set();
  for(const raw of d.flags){
    const f=flagShape(raw);
    if(flaggedSeen.has(f.id))throw Error('Duplicate flagged question.');
    flaggedSeen.add(f.id);result.flags.push(f);
  }
  // Reconcile flags; the live flags table is authoritative.
  const flagMap=new Map(result.flags.map(f=>[f.id,f]));
  for(const r of result.records){
    const f=flagMap.get(r.id);
    if(f&&(r.skillId!==f.skillId||r.difficulty!==f.difficulty||r.seed!==f.seed))throw Error('Flag and record disagree.');
    r.flagged=!!f;
  }
  if(d.mode!==undefined&&!MODES.has(d.mode))throw Error('Invalid practice mode.');
  result.mode=d.mode??'mixed';
  if(d.target!=null&&!goodSkill(d.target))throw Error('Invalid target skill.');
  result.target=d.target??null;
  if(result.mode==='targeted'&&result.target===null)throw Error('Missing target skill.');
  if(d.counter!==undefined&&!goodSeed(d.counter))throw Error('Invalid practice counter.');
  result.current=currentShape(d.current);
  result.counter=Math.max(d.counter??0,result.current?.seed??0);
  result.satCounter=goodSeed(d.satCounter)?d.satCounter:0;
  for(const r of result.records)result.counter=Math.max(result.counter,r.seed);
  for(const f of result.flags)result.counter=Math.max(result.counter,f.seed);
  return result;
}
