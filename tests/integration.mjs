import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {generateQuestion,checkAnswer} from '../dist/engine.mjs';
import {domains,skills} from '../dist/curriculum.mjs';import {newState,pickNext,recordAttempt,summarize,toggleFlag,validateImport} from '../dist/adaptive.mjs';
const html=fs.readFileSync('dist/index.html','utf8'),app=fs.readFileSync('dist/app.mjs','utf8'),css=fs.readFileSync('dist/style.css','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
assert.deepEqual(domains.map(d=>d.skills.length),[5,3,7,4]);assert.deepEqual(skills.map(s=>s.id),Array.from({length:19},(_,i)=>i+1));
assert.deepEqual([...html.matchAll(/data-view="([^"]+)"/g)].map(m=>m[1]),['grind','learn','review','progress']);
for(const id of ['content','flag','skip','submit','import-file','export-json','export-csv','copy-progress','settings-dialog'])assert.match(html,new RegExp('id="'+id+'"'));
assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/safe-area-inset-bottom/);assert.match(css,/slide-in-right/);
assert.match(app,/if\(!state.current\)fresh\(\)/);assert.match(app,/\$\('appbar'\).hidden=false;render\(\)/);assert.match(app,/recordAttempt\(state/);assert.match(app,/localStorage.setItem\(KEY/);assert.match(app,/mergeBackup\(incoming\)/);assert.match(app,/checkAnswer\(q,c.answer\)/);
let s=newState();const d=pickNext(s);const q=generateQuestion(d.skillId,d.difficulty,d.seed);s.current={...d,id:q.id,startedAt:1,elapsedMs:4000,answer:'',checked:false};
assert.equal(checkAnswer(q,q.answer),true);toggleFlag(s,q,10);recordAttempt(s,{id:q.id,skillId:q.skillId,difficulty:q.difficulty,seed:q.seed,correct:true,skipped:false,flagged:true,timeMs:4000,at:15,answer:q.answer});s.current.checked=true;s.current.correct=true;s.current.timeMs=4000;
s=validateImport(JSON.parse(JSON.stringify({state:s})));assert.equal(summarize(s).attempted,1);assert.equal(summarize(s).accuracy,1);assert.equal(summarize(s).mastered,0);
const next=pickNext(s);assert.notEqual(next.seed,d.seed);
const handlers={},stored=new Map(),deleted=[];let claim=false,skip=false;
const context={self:{registration:{scope:'https://example.com/sat-math/'},clients:{claim(){claim=true}},skipWaiting(){skip=true},addEventListener:(k,v)=>handlers[k]=v},
 caches:{open:async()=>({addAll:async requests=>{for(const r of requests){let asset=r.url.split('?')[0];if(asset==='./')asset='./index.html';assert.ok(fs.existsSync('dist/'+asset),asset+' absent');stored.set(r.url,'cached:'+r.url)}},match:async req=>stored.get(typeof req==='string'?req:req.url)}),keys:async()=>['sat-math-v0','music-local'],delete:async k=>deleted.push(k)},
 Request:class{constructor(url){this.url=url}},Response:{error:()=>null},fetch:async()=>{throw Error('offline')}};
vm.createContext(context);vm.runInContext(sw,context);
let promise;handlers.install({waitUntil:p=>promise=p});await promise;assert.equal(stored.size,24);assert(skip);
handlers.activate({waitUntil:p=>promise=p});await promise;assert.deepEqual(deleted,['sat-math-v0']);assert(claim);
handlers.fetch({request:{method:'GET',url:'https://example.com/sat-math/',mode:'navigate'},respondWith:p=>promise=p});assert.equal(await promise,'cached:./index.html');
assert.ok(['app','engine-v2','adaptive','curriculum','scratchpad','calculator','math-render'].every(x=>stored.has('./'+x+'.mjs?v=1.1')));
let touched=false;handlers.fetch({request:{method:'GET',url:'https://example.com/music-app/'},respondWith:()=>touched=true});assert(!touched);
console.log('19-skill taxonomy, navigation, persistence, record integration, precache completeness and simulated offline navigation passed.');
