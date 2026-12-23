import assert from 'node:assert/strict';
import {generateQuestion as legacy} from '../dist/engine.mjs';
import {generateV2,getQuestion,templateCatalog,totalTemplates,checkAnswer} from '../dist/engine-v2.mjs';
import {mathTokens} from '../dist/math-render.mjs';
import {newState,pickNext,recordAttempt,validateImport,summarize} from '../dist/adaptive.mjs';
assert.equal(totalTemplates,190);assert.equal(new Set(templateCatalog.map(x=>x.templateId)).size,190);
for(let s=1;s<=19;s++){const catalog=templateCatalog.filter(x=>x.skillId===s);assert.equal(catalog.length,10);assert.equal(catalog.filter(x=>!x.legacy).length,7);}
let generated=0,numeric=0,mc=0,diagrams=0,tables=0;
for(const t of templateCatalog)for(let seed=1;seed<=1000;seed++){
 const q=generateV2(t.skillId,t.difficulty,seed,t.templateId);assert.equal(q.templateId,t.templateId);assert.equal(checkAnswer(q,q.answer),true);assert.ok(q.choices===null||q.choices.filter(c=>checkAnswer(q,c)).length===1);if(seed%50===0)assert.deepEqual(q,getQuestion(q));generated++;q.choices?mc++:numeric++;if(q.diagram)diagrams++;if(q.table){assert.ok(q.table.headers.length);assert.ok(q.table.rows.every(r=>r.length===q.table.headers.length));tables++;}
}
const old=legacy(1,1,1),restored=getQuestion({id:old.id,skillId:old.skillId,difficulty:old.difficulty,seed:old.seed});assert.equal(restored.id,old.id);assert.equal(restored.prompt,old.prompt);assert.deepEqual(restored.choices,old.choices);assert.deepEqual(restored.solution,old.solution);
for(let i=1;i<=19;i++)for(let d=1;d<=3;d++){const v1=legacy(i,d,234);const v2=generateV2(i,d,234);assert.equal(getQuestion(v1).prompt,v1.prompt);assert.deepEqual(getQuestion(v2),v2);}
let state=newState();const v1record={id:old.id,skillId:1,difficulty:1,seed:1,correct:true,skipped:false,flagged:true,timeMs:3000,at:100,answer:old.answer};recordAttempt(state,v1record);state.current={id:old.id,skillId:1,difficulty:1,seed:1,answer:old.answer,checked:false,elapsedMs:1000};const oldState=JSON.parse(JSON.stringify(state));state=validateImport(oldState);assert.equal(state.records.length,1);assert.equal(state.flags.length,1);assert.equal(state.current.id,old.id);assert.equal(getQuestion(state.current).prompt,old.prompt);
const v2=generateV2(1,1,1);assert.ok(recordAttempt(state,{...v1record,id:v2.id,templateId:v2.templateId,assisted:true,at:200,flagged:false}));assert.equal(summarize(state).attempted,1);assert.equal(summarize(state).assisted,1);assert.equal(summarize(state).mastered,0);assert.equal(validateImport(state).records.length,2);
const weighted=newState(),counts=[0,0,0,0];for(let i=0;i<20;i++){let q=pickNext(weighted,{mode:'sat'});counts[q.skillId<=5?0:q.skillId<=8?1:q.skillId<=15?2:3]++}assert.deepEqual(counts,[7,7,3,3]);
const tokens=mathTokens('3/4, x², y^3, √(x + 2), (x+1)/(x−1)');assert.deepEqual(tokens.map(t=>t.value),['3/4','x²','y^3','√(x + 2)','(x+1)/(x−1)']);
console.log(generated+' v2 generated cases, '+mc+' MCQ, '+numeric+' SPR, '+diagrams+' diagrams, '+tables+' tables. 190 named templates; versioned reconstruction, migration, assisted exclusion and SAT domain rotation passed.');
