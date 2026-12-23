import {generateQuestion,checkAnswer} from './engine.mjs?v=1-r2';
import {domains,skills} from './curriculum.mjs?v=1-r2';
import {newState,skillStats,pickNext,recordAttempt,toggleFlag,reviewQueue,summarize,validateImport} from './adaptive.mjs?v=1-r2';
const $=id=>document.getElementById(id), KEY='sat-math-learning-v1', views=['grind','learn','review','progress'];
const bySkill=new Map(skills.map(s=>[s.id,s])), byDomain=new Map(domains.map(d=>[d.id,d]));
let state,storageError=false,view='grind',lesson=null,historyDetail=null,clockStart=null,toastTimer,installEvent=null;
try{const saved=localStorage.getItem(KEY);state=saved?validateImport(JSON.parse(saved)):newState();}catch{state=newState();storageError=true;}
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==null&&txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(text,fn,cls='flat-button'){const n=el('button',text,cls);n.type='button';n.onclick=fn;return n}
function row(...nodes){const p=el('div',null,'action-row');p.append(...nodes);return p}
function toast(message){const n=$('toast');clearTimeout(toastTimer);n.textContent=message;n.hidden=false;toastTimer=setTimeout(()=>n.hidden=true,3500)}
function persist(){if(storageError)return;try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageError=true;toast('Local storage is full or unavailable. Export a backup in Settings.');}}
function percent(v){return v==null?'—':Math.round(v*100)+'%'}
function duration(ms){if(ms==null)return '—';let s=Math.max(0,Math.round(ms/1000));return s<60?s+'s':Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s'}
function clockText(ms){let s=Math.floor(Math.max(0,ms)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const diff=['','foundation','medium','hard'];
const statusName={unseen:'unseen',exposed:'exposed',developing:'developing',mastered:'mastered'};
function skillName(id){return bySkill.get(id)?.title||('Skill '+id)}
function question(){const q=state.current;return q?generateQuestion(q.skillId,q.difficulty,q.seed):null}
function pauseClock(){if(clockStart!==null&&state.current&&!state.current.checked){state.current.elapsedMs=(state.current.elapsedMs||0)+Math.max(0,performance.now()-clockStart);}clockStart=null}
function elapsed(){return (state.current?.elapsedMs||0)+(clockStart===null?0:Math.max(0,performance.now()-clockStart))}
function resumeClock(){if(clockStart===null&&view==='grind'&&!document.hidden&&!$('settings-dialog').open&&state.current&&!state.current.checked)clockStart=performance.now()}
function setClock(){const n=$('question-time');if(n)n.textContent=clockText(state.current?.checked?state.current.timeMs||0:elapsed());}
setInterval(setClock,500);
document.addEventListener('visibilitychange',()=>{document.hidden?(pauseClock(),persist()):resumeClock()});
window.addEventListener('pagehide',()=>{pauseClock();persist()});window.addEventListener('pageshow',resumeClock);
function fresh(){pauseClock();const d=pickNext(state,{mode:state.mode,target:state.target});const q=generateQuestion(d.skillId,d.difficulty,d.seed);state.current={...d,id:q.id,startedAt:Date.now(),elapsedMs:0,answer:'',checked:false};persist();}
if(!state.current)fresh();else {try{state.current.id=question().id}catch{state.current=null;fresh()}}
function screen(animation){return el('div',null,'screen '+(animation||''))}
function go(next,{animation,keepDetail=false}={}){
 if(!views.includes(next))return;
 pauseClock();const previous=view;view=next;if(!keepDetail){lesson=null;historyDetail=null;}persist();
 for(const b of $('pivots').querySelectorAll('button')){if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 document.title='SAT Math · '+view;
 $('appbar').hidden=view!=='grind';document.body.classList.toggle('grinding',view==='grind');
 render(animation||((views.indexOf(next)<views.indexOf(previous))?'slide-back':'slide-forward'));
 window.scrollTo(0,0);resumeClock();
 const active=$('pivots').querySelector('[aria-current]');
 if(active&&active.offsetLeft+active.offsetWidth>$('pivots').scrollLeft+$('pivots').clientWidth)active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
}
$('pivots').addEventListener('click',e=>{if(e.target.closest('[data-view]'))go(e.target.closest('[data-view]').dataset.view)});
function setMode(mode,target=null){pauseClock();state.mode=mode;state.target=target;if(mode==='targeted'&&!target)state.target=1;fresh();go('grind',{animation:'drill-in'})}
function showLesson(id){lesson=id;historyDetail=null;view='learn';render('drill-in');window.scrollTo(0,0)}
function showHistory(record,from='progress'){historyDetail={record,from};view=from;render('drill-in');window.scrollTo(0,0)}
function render(animation=''){
 const box=$('content');box.replaceChildren();
 if(view==='grind')box.append(renderGrind(animation));
 else if(historyDetail)box.append(renderRecord(historyDetail.record,animation));
 else if(view==='learn')box.append(lesson?renderLesson(lesson,animation):renderLearn(animation));
 else if(view==='review')box.append(renderReview(animation));
 else box.append(renderProgress(animation));
}
function practiceSelect(){
 const controls=el('div',null,'practice-header'),mode=el('select');mode.id='practice-mode';mode.setAttribute('aria-label','Practice mode');
 for(const [value,label] of [['mixed','mixed practice'],['targeted','targeted practice'],['foundation','foundation drills'],['review','review practice']]){const o=el('option',label);o.value=value;mode.append(o)}
 mode.value=state.mode==='foundational'?'foundation':state.mode;
 mode.onchange=()=>setMode(mode.value,mode.value==='targeted'?state.target||1:null);
 controls.append(mode);
 if(state.mode==='targeted'||state.mode==='foundation'||state.mode==='foundational'){
   const target=el('select');target.id='target';target.setAttribute('aria-label','Practice skill');
   if(state.mode!=='targeted'){const o=el('option','all skills');o.value='';target.append(o)}
   for(const d of domains){const group=el('optgroup');group.label=d.title;for(const s of d.skills){let o=el('option',s.title);o.value=s.id;group.append(o)}target.append(group)}
   target.value=state.target||'';target.onchange=()=>setMode(state.mode,target.value?Number(target.value):null);controls.append(target);
 }
 return controls
}
function graph(q){if(q.diagram?.type!=='svg'||typeof q.diagram.svg!=='string')return null;const n=el('figure',null,'diagram');n.setAttribute('role','img');n.setAttribute('aria-label',q.diagram.alt||'Question diagram');n.innerHTML=q.diagram.svg;return n}
function renderGrind(animation){
 const root=screen(animation),q=question(),cur=state.current,s=bySkill.get(q.skillId),d=byDomain.get(s.domainId),done=!!cur.checked;
 root.append(practiceSelect());const layout=el('div',null,'question-layout'),area=el('article',null,'question'),meta=el('div',null,'skill-line');
 meta.append(el('span',d.title,'eyebrow'),el('span','·'),el('span',diff[q.difficulty],'difficulty'));const t=el('span','0:00');t.id='question-time';meta.append(t);
 area.append(meta,el('p',s.title,'muted'));
 const title=el('h2',q.prompt,'question-title');title.id='question-prompt';area.append(title);const diagram=graph(q);if(diagram)area.append(diagram);
 if(q.choices){
   const choices=el('div',null,'choice-list');choices.setAttribute('role','group');choices.setAttribute('aria-label','Answer choices');
   q.choices.forEach((choice,i)=>{
     const b=btn('',()=>selectChoice(choice),'choice');b.dataset.choice=choice;b.setAttribute('aria-pressed',String(cur.answer===choice));b.append(el('span','ABCD'[i],'letter'),el('span',choice));
     if(cur.answer===choice)b.classList.add('selected');
     if(done){b.disabled=true;if(checkAnswer(q,choice))b.classList.add('correct');else if(cur.answer===choice)b.classList.add('wrong')}
     choices.append(b);
   });area.append(choices);
 }else{
   const label=el('label','Your answer','entry-label');label.htmlFor='answer-entry';const input=el('input');input.id='answer-entry';input.type='text';input.inputMode='decimal';input.autocomplete='off';input.spellcheck=false;input.placeholder='e.g. 3/4';input.value=cur.answer||'';input.disabled=done;input.setAttribute('aria-describedby','answer-hint');
   input.oninput=()=>{cur.answer=input.value.slice(0,2000);updateSubmit();persist()};input.onkeydown=e=>{if(e.key==='Enter'&&!done){e.preventDefault();check()}};const hint=el('p','Enter an integer, decimal, or fraction.','answer-hint');hint.id='answer-hint';area.append(label,input,hint);
   if(!done){const keys=row(...['−','/', '.'].map(v=>btn(v,()=>{const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;const val=v==='−'?'-':v;input.value=input.value.slice(0,start)+val+input.value.slice(end);input.focus();input.setSelectionRange(start+1,start+1);input.dispatchEvent(new Event('input',{bubbles:true}))},'flat-button')));keys.classList.add('math-keys');area.append(keys)}
 }
 if(done)area.append(feedback(q,cur));else area.append(el('p','why this question: '+cur.reason,'answer-hint'));
 layout.append(area);
 const side=el('aside',null,'session-side'),stats=summarize(state),skill=stats.skills[q.skillId-1];side.append(el('h3','practice'));
 for(const [v,l] of [[stats.attempted,'answered'],[percent(stats.accuracy),'first-attempt accuracy'],[stats.coverage+'/19','skills covered'],[percent(skill.accuracy),'this skill']]){
   const m=el('div',null,'mini-stat');m.append(el('strong',v),el('span',l));side.append(m);
 }
 layout.append(side);root.append(layout);
 updateBar();queueMicrotask(setClock);return root;
}
function feedback(q,record){const box=el('section',null,'feedback reveal '+(record.skipped?'':record.correct?'correct':'wrong'));box.id='feedback';box.setAttribute('aria-live','polite');box.append(el('h3',record.skipped?'skipped':record.correct?'correct.':'not quite.'),el('p','Answer: '+q.answer,'answer'));const ol=el('ol',null,'solution-list');for(const step of q.solution)ol.append(el('li',step));box.append(ol,btn('learn this skill',()=>{go('learn');showLesson(q.skillId)},'text-action'));return box}
function selectChoice(choice){if(state.current.checked)return;state.current.answer=choice;for(const b of document.querySelectorAll('.choice')){const selected=b.dataset.choice===choice;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))}updateSubmit();persist()}
function updateSubmit(){const c=state.current;$('submit').textContent=c?.checked?'next question':'check answer';$('submit').disabled=!c||(!c.checked&&!String(c.answer||'').trim())}
function updateBar(){const c=state.current;const flagged=state.flags.some(f=>f.id===c?.id);$('flag').setAttribute('aria-pressed',String(flagged));$('flag').setAttribute('aria-label',flagged?'Unflag question':'Flag question');$('skip').disabled=!!c?.checked;updateSubmit()}
function finish(skipped=false){if(!state.current||state.current.checked)return;const c=state.current,q=question();if(!skipped&&!String(c.answer).trim())return;pauseClock();c.timeMs=Math.round(c.elapsedMs||0);c.checked=true;c.skipped=skipped;c.correct=!skipped&&checkAnswer(q,c.answer);recordAttempt(state,{id:q.id,skillId:q.skillId,difficulty:q.difficulty,seed:q.seed,correct:c.correct,skipped,flagged:state.flags.some(f=>f.id===q.id),timeMs:c.timeMs,at:Date.now(),answer:c.answer||''});persist();render();requestAnimationFrame(()=>{$('feedback')?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})})}
function check(){if(state.current.checked){fresh();render('question-in');window.scrollTo(0,0);resumeClock()}else finish(false)}
$('submit').onclick=check;$('skip').onclick=()=>finish(true);$('flag').onclick=()=>{const is=toggleFlag(state,question());persist();updateBar();toast(is?'Added to review.':'Flag removed.')};
$('copy-question').onclick=()=>{const q=question();void copyText([skillName(q.skillId),q.prompt,...(q.choices||[]).map((v,i)=>'ABCD'[i]+'. '+v),...(state.current.checked?['','Answer: '+q.answer,...q.solution]:[])].join('\n'),'Question copied')};
function markBar(stat){const bar=el('span',null,'status-mark'),fill=el('span');fill.style.width=(stat.accuracy==null?0:stat.accuracy*100)+'%';bar.append(fill);return bar}
function skillRow(s,stat,fn){const b=btn('',fn,'skill-row'),copy=el('span',null,'skill-label');copy.append(el('b',s.title),el('small',stat.attempted?stat.attempted+' answered · '+percent(stat.accuracy):stat.exposed?'exposed · not answered':'not practiced'));b.append(el('span',String(s.id).padStart(2,'0'),'skill-number'),copy,markBar(stat),el('span',statusName[stat.level],'state-text'));return b}
function renderLearn(animation){const root=screen(animation),stats=skillStats(state),grid=el('div',null,'learn-grid');root.append(el('h2','the curriculum','section-title'),el('p','Four domains · 19 official skill categories. Choose a skill, understand it, then practice.','section-sub'));for(const d of domains){const group=el('section',null,'domain'),head=el('h3',d.title);head.append(el('span',d.skills.filter(s=>stats[s.id-1].attempted>0).length+'/'+d.skills.length,'domain-count'));group.append(head);for(const s of d.skills)group.append(skillRow(s,stats[s.id-1],()=>showLesson(s.id)));grid.append(group)}root.append(grid);return root}
function renderLesson(id,animation){const root=screen(animation),s=bySkill.get(id),wrap=el('article',null,'lesson'),d=byDomain.get(s.domainId);wrap.append(btn('‹ '+d.title,()=>{lesson=null;render('slide-back');window.scrollTo(0,0)},'text-action'),el('h2',s.title),el('p',s.concept));wrap.append(el('h3','key ideas'));for(const formula of s.formulas)wrap.append(el('div',formula,'formula'));wrap.append(el('h3','worked example'),el('p',s.example.prompt));let ol=el('ol',null,'solution-list');for(const step of s.example.steps)ol.append(el('li',step));wrap.append(ol,el('h3','watch for'));ol=el('ul',null,'solution-list');for(const tip of s.tips)ol.append(el('li',tip));wrap.append(ol,btn('practice this skill',()=>setMode('targeted',id),'primary'));root.append(wrap);return root}
function renderReview(animation){const root=screen(animation),queue=reviewQueue(state);root.append(el('h2','review queue','section-title'),el('p','New variants of flagged or weak skills, with spaced independent retesting.','section-sub'),row(btn('start review',()=>setMode('review'),'flat-button accent'),btn('copy summary',()=>void copyText(progressText(),'Progress copied'))));
 if(!queue.length)root.append(el('p','Nothing to review yet. Solve a few questions in grind.','empty'));
 for(const stat of queue){const r=el('div',null,'review-row'),primary=btn('',()=>setMode('targeted',stat.skillId),'');primary.append(el('span',skillName(stat.skillId)),el('small',stat.reason+' · '+percent(stat.accuracy)+' first-attempt accuracy'));r.append(primary,btn('practice',()=>setMode('targeted',stat.skillId),'flat-button'));root.append(r)}
 if(state.flags.length){root.append(el('h3','flagged questions','section-title'));for(const f of [...state.flags].reverse()){const q=generateQuestion(f.skillId,f.difficulty,f.seed),r=el('div',null,'review-row'),b=btn('',()=>showHistory(state.records.find(x=>x.id===f.id)||f,'review'),'');b.append(el('span',skillName(f.skillId)),el('small',q.prompt));r.append(b,btn('unflag',()=>{toggleFlag(state,q);persist();render()},'flat-button'));root.append(r)}}
 return root}
function metric(value,label){const n=el('div',null,'metric');n.append(el('strong',value),el('span',label));return n}
function renderProgress(animation){const root=screen(animation),s=summarize(state);root.append(el('h2','your progress','section-title'));const metrics=el('div',null,'metrics');metrics.append(metric(s.attempted,'questions answered'),metric(percent(s.accuracy),'first-attempt accuracy'),metric(duration(s.medianMs),'median response time'),metric(s.coverage+'/19','skills answered'),metric(s.mastered+'/19','demonstrated mastery'),metric(s.skipped,'questions skipped'),metric(percent(s.recentAccuracy),'recent accuracy'),metric(s.flagCount,'flagged questions'));root.append(metrics,el('p','Mastery requires independent correct responses (at least 5 of the recent 6), medium/hard evidence, and a retest separated by at least 24 hours. Reading solutions alone does not count. No SAT score is estimated.','progress-sub'),row(btn('copy progress',()=>void copyText(progressText(),'Progress copied'),'flat-button accent'),btn('export JSON',exportJSON),btn('export CSV',exportCSV),btn('import backup',()=>$('import-file').click())));
 const grid=el('div',null,'progress-grid'),coverage=el('section',null,'progress-section'),weak=el('section',null,'progress-section');coverage.append(el('h3','domain coverage'));
 for(const d of s.domains){const r=el('div',null,'coverage-line'),bar=el('div',null,'bar'),fill=el('span');fill.style.width=d.coverage/d.total*100+'%';bar.append(fill);r.append(el('b',byDomain.get(d.id).title),el('small',d.coverage+'/'+d.total+' · '+percent(d.accuracy)),bar);coverage.append(r)}
 weak.append(el('h3','weak spots'));const weaknesses=[...s.skills].filter(x=>x.attempted&&x.correct<x.attempted&&x.level!=='mastered').sort((a,b)=>a.accuracy-b.accuracy||b.attempted-a.attempted).slice(0,5);if(!weaknesses.length)weak.append(el('p','No errors identified yet. Keep practicing to build evidence.','empty'));for(const stat of weaknesses)weak.append(skillRow(bySkill.get(stat.skillId),stat,()=>setMode('targeted',stat.skillId)));grid.append(coverage,weak);root.append(grid);
 const all=el('section',null,'progress-section');all.append(el('h3','all 19 skills'));for(const d of domains){const group=el('section',null,'domain');group.append(el('h3',d.title));for(const a of d.skills)group.append(skillRow(a,s.skills[a.id-1],()=>{go('learn');showLesson(a.id)}));all.append(group)}root.append(all);
 const recent=el('section',null,'progress-section');recent.append(el('h3','recent attempts'));if(!s.recent.length)recent.append(el('p','Your first answers will appear here.','empty'));for(const rec of s.recent){const b=btn('',()=>showHistory(rec),'history-row'),copy=el('span',null,'copy');copy.append(el('span',skillName(rec.skillId)),el('small',(rec.skipped?'skipped':rec.correct?'correct':'incorrect')+' · '+diff[rec.difficulty]+' · '+duration(rec.timeMs)+' · '+new Date(rec.at).toLocaleDateString()));b.append(el('span',null,'result-dot '+(rec.skipped?'':rec.correct?'ok':'no')),copy);recent.append(b)}root.append(recent);return root}
function renderRecord(rec,animation){const root=screen(animation),q=generateQuestion(rec.skillId,rec.difficulty,rec.seed);root.append(btn('‹ back',()=>{historyDetail=null;render('slide-back');window.scrollTo(0,0)},'text-action'),el('h2',skillName(rec.skillId),'section-title'),el('p',q.prompt,'question-title'));const diagram=graph(q);if(diagram)root.append(diagram);if('correct'in rec){root.append(el('p','Your answer: '+(rec.answer||'—'),'muted'),feedback(q,rec));}root.append(row(btn('practice a new variant',()=>setMode('targeted',rec.skillId),'flat-button accent'),btn('copy question',()=>void copyText([q.prompt,...(q.choices||[])].join('\n'),'Question copied'))));return root}
function progressText(){const s=summarize(state);return ['SAT Math · progress',new Date().toLocaleString(),'Questions answered: '+s.attempted,'First-attempt accuracy: '+percent(s.accuracy),'Median response: '+duration(s.medianMs),'Coverage: '+s.coverage+'/19 · mastery: '+s.mastered+'/19','Skipped: '+s.skipped+' · flagged: '+s.flagCount,'','SKILLS',...s.skills.map(x=>skillName(x.skillId)+': '+x.attempted+' answered, '+percent(x.accuracy)+', '+x.level),'','RECENT ATTEMPTS',...s.recent.map(r=>new Date(r.at).toLocaleDateString()+' | '+skillName(r.skillId)+' | '+(r.skipped?'skipped':r.correct?'correct':'incorrect')+' | '+duration(r.timeMs)),'','Recent mistakes (original questions):',...s.recent.filter(r=>!r.correct&&!r.skipped).slice(0,8).flatMap(r=>{const q=generateQuestion(r.skillId,r.difficulty,r.seed);return [q.prompt,'My answer: '+r.answer+' | Correct: '+q.answer,'']})].join('\n')}
async function copyText(text,msg){try{await navigator.clipboard.writeText(text);toast(msg)}catch{const input=el('textarea');input.value=text;input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();let ok=false;try{ok=document.execCommand('copy')}catch{}input.remove();if(ok)toast(msg);else window.prompt('Copy this text:',text)}}
function download(text,name,type){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),link=el('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);toast('Export prepared.')}
function exportJSON(){pauseClock();persist();download(JSON.stringify({app:'sat-math',exportedAt:new Date().toISOString(),state},null,2),'sat-math-backup-'+new Date().toISOString().slice(0,10)+'.json','application/json');resumeClock()}
function exportCSV(){const fields=['at','skillId','skill','difficulty','id','seed','correct','skipped','flagged','timeMs','answer'];const csv=v=>{let t=String(v??'');if(/^[=+@\t\r]/.test(t)||(/^-/.test(t)&&!/^-[0-9./]+$/.test(t)))t="'"+t;return '"'+t.replaceAll('"','""')+'"';};download([fields.join(','),...state.records.map(r=>fields.map(k=>csv(k==='skill'?skillName(r.skillId):k==='at'?new Date(r.at).toISOString():r[k])).join(','))].join('\r\n'),'sat-math-attempts.csv','text/csv;charset=utf-8')}
function mergeBackup(incoming){const old=state,all=[...old.records,...incoming.records].sort((a,b)=>a.at-b.at),seen=new Set(),records=[];for(const r of all){let k=r.skillId+':'+r.difficulty+':'+r.seed;if(seen.has(k))continue;seen.add(k);records.push(r)}const flags=[...new Map([...incoming.flags,...old.flags].map(f=>[f.id,f])).values()];const current=old.current||incoming.current,matched=current&&records.find(r=>r.id===current.id);if(matched&&!current.checked)Object.assign(current,{answer:matched.answer,checked:true,correct:matched.correct,skipped:matched.skipped,timeMs:matched.timeMs});return validateImport({...old,records,flags,counter:Math.max(old.counter,incoming.counter),current})}
$('import-file').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>32*1024*1024)throw Error('Backup too large.');const incoming=validateImport(JSON.parse(await file.text()));pauseClock();const before=state.records.length;state=mergeBackup(incoming);storageError=false;persist();if(!state.current)fresh();render();resumeClock();toast((state.records.length-before)+' new records merged. Existing progress preserved.')}catch(err){resumeClock();toast('Import failed: '+err.message)}};
function theme(){const next=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=next;try{localStorage.setItem('sat-math-theme',next)}catch{}document.querySelector('meta[name="theme-color"]').content=next==='light'?'#ffffff':'#090909'}
$('theme').onclick=theme;$('theme-setting').onclick=theme;$('settings').onclick=()=>{pauseClock();persist();$('settings-dialog').showModal()};$('close-settings').onclick=()=>$('settings-dialog').close();$('settings-dialog').addEventListener('close',resumeClock);
$('copy-progress').onclick=()=>void copyText(progressText(),'Progress copied');$('export-json').onclick=exportJSON;$('export-csv').onclick=exportCSV;$('import-json').onclick=()=>$('import-file').click();
let swipe=null;$('content').addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('button,input,select,a,textarea,dialog')){swipe=null;return}swipe={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});$('content').addEventListener('touchend',e=>{if(!swipe)return;const {x,y}=swipe;swipe=null;const p=e.changedTouches[0],dx=p.clientX-x,dy=p.clientY-y;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5){const i=views.indexOf(view)+(dx<0?1:-1);if(views[i])go(views[i])}},{passive:true});$('content').addEventListener('touchcancel',()=>swipe=null,{passive:true});
document.addEventListener('keydown',e=>{if(view!=='grind'||$('settings-dialog').open||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,textarea'))return;const q=question();if(!state.current.checked&&q.choices&&/^[1-4]$/.test(e.key)){e.preventDefault();selectChoice(q.choices[Number(e.key)-1])}else if(e.key==='Enter'&&!e.target.closest('button')){e.preventDefault();if(!$('submit').disabled)check()}else if(e.key.toLowerCase()==='f'){e.preventDefault();$('flag').click()}else if(e.key.toLowerCase()==='s'&&!state.current.checked){e.preventDefault();finish(true)}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false});$('install').onclick=async()=>{if(!installEvent)return;await installEvent.prompt();installEvent=null;$('install').hidden=true};
if('serviceWorker'in navigator){const had=navigator.serviceWorker.controller;navigator.serviceWorker.register('./sw.js?v=1-r2',{updateViaCache:'none'}).then(async()=>{await navigator.serviceWorker.ready;$('offline-state').textContent='Offline ready after first successful installation.'}).catch(()=>{$('offline-state').textContent='Offline caching unavailable in this browser.'});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)toast('Update ready. Reload when convenient.');},{once:true})}else $('offline-state').textContent='Offline caching requires a supported browser on HTTPS.';
document.body.classList.add('grinding');$('appbar').hidden=false;render();resumeClock();if(storageError)toast('Saved data could not be loaded. Export or import a backup in Settings.');
