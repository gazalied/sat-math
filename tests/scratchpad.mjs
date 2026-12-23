// Pure vector/history and mocked browser-pointer contract tests.
// The mocked UI exercises drawing input, persistence/resize and per-question
// isolation without a device or browser. Actual physical touch QA is separate.
import assert from 'node:assert/strict';
import {BOARD_WIDTH,BOARD_HEIGHT,newScratchState,parseScratchState,readScratch,writeScratch,exportScratchpads,importScratchpads,scratchStorageKey,visibleStrokes,addStroke,eraseStrokes,clearScratch,undoScratch,redoScratch,logicalPoint,segmentDistanceSq,strokeHit,createScratchpad} from '../dist/scratchpad.mjs';

let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name)}
const makeStorage=()=>{const data=new Map;return {data,get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)}};
const points=[[0,0],[100,120],[200,150]];
test('size and orientation mapping invariant',()=>{
 for(const size of [[300,225],[800,600],[1000,750],[360,270],[480,360]]){
  const rect={left:17,top:91,width:size[0],height:size[1]};
  assert.deepEqual(logicalPoint(17+size[0]/2,91+size[1]/2,rect),[BOARD_WIDTH/2,BOARD_HEIGHT/2]);
  assert.deepEqual(logicalPoint(-10,20000,rect),[0,BOARD_HEIGHT]);
 }
 assert.equal(logicalPoint(1,2,{left:0,top:0,width:0,height:2}),null);
});
test('whole-stroke eraser geometry: crossing, dot, near path and misses',()=>{
 assert.equal(segmentDistanceSq([0,0],[100,100],[0,100],[100,0]),0);
 assert.equal(segmentDistanceSq([0,0],[100,0],[20,40],[80,40]),1600);
 assert(strokeHit({points:[[0,0],[1000,750]]},[500,0],[500,750],1));
 assert(strokeHit({points:[[100,100]]},[50,100],[150,100],1));
 assert(!strokeHit({points:[[0,0],[10,10]]},[100,100],[200,200],5));
 assert(strokeHit({points:[[0,0],[100,0]]},[0,12],[100,12],10));
});
test('undo redo including clear and erasure, branch truncation and monotonic IDs',()=>{
 const s=newScratchState();assert(!undoScratch(s));assert(!redoScratch(s));assert(!clearScratch(s));
 assert(addStroke(s,points));assert(addStroke(s,[[150,100]]));assert.deepEqual(visibleStrokes(s).map(x=>x.id),[1,2]);
 eraseStrokes(s,[1,900,1]);assert.deepEqual(visibleStrokes(s).map(x=>x.id),[2]);assert(undoScratch(s));assert.equal(visibleStrokes(s).length,2);
 redoScratch(s);assert.equal(visibleStrokes(s).length,1);clearScratch(s);assert.equal(visibleStrokes(s).length,0);undoScratch(s);assert.equal(visibleStrokes(s).length,1);
 addStroke(s,[[22,11]]);assert.deepEqual(visibleStrokes(s).map(x=>x.id),[2,3]);assert(!redoScratch(s));assert.equal(s.nextId,4);
});
test('persistence roundtrip and unrelated question/data keys retained',()=>{
 const st=makeStorage(),a=newScratchState(),b=newScratchState();st.setItem('sat-math-v1','old answers');
 addStroke(a,points);addStroke(a,[[9,9]]);undoScratch(a);writeScratch(st,'question/a%',a);
 addStroke(b,[[500,500]]);writeScratch(st,'question b?',b);
 const r=readScratch(st,'question/a%');assert.deepEqual(r,a);assert(redoScratch(r));assert.equal(visibleStrokes(r).length,2);
 assert.deepEqual(visibleStrokes(readScratch(st,'question b?'))[0].points,[[500,500]]);
 assert.deepEqual(readScratch(st,'not found'),newScratchState());assert.equal(st.getItem('sat-math-v1'),'old answers');
 assert.notEqual(scratchStorageKey('question/a%'),scratchStorageKey('question a%'));
});
test('optional scratch backup export/import merges missing work, preserving duplicates',()=>{
 const a=makeStorage(),b=makeStorage(),work=newScratchState(),local=newScratchState();
 addStroke(work,points);addStroke(local,[[50,50]]);
 writeScratch(a,'match',work);writeScratch(a,'new',work);
 a.setItem('sat-math-v1','unrelated');writeScratch(b,'match',local);
 const backup=exportScratchpads(a);assert.equal(backup.documents.length,2);
 const report=importScratchpads(b,backup);
 assert.deepEqual(report,{added:1,skipped:1,failed:0});
 assert.deepEqual(readScratch(b,'match'),local);assert.deepEqual(readScratch(b,'new'),work);
 assert.throws(()=>importScratchpads(b,{version:1,documents:[{id:'bad',state:{version:99}}]}));
});
test('invalid storage and invalid drawing coordinates rejected',()=>{
 assert.throws(()=>parseScratchState('{'));
 assert.throws(()=>parseScratchState({version:1,actions:[{kind:'add',stroke:{id:1,points:[[NaN,0]]}}],cursor:1,nextId:2}));
 assert.throws(()=>parseScratchState({version:1,actions:[],cursor:1,nextId:1}));
 assert(!addStroke(newScratchState(),[[-10,0]]));
});

// Small browser contract mock: native events remain DOM responsibility, but
// this checks handlers' data paths with touch, pen and mouse pointer types.
class Target{
 constructor(tag){this.tag=tag;this.handlers=new Map;this.children=[];this.attributes={};this.className='';this.classList={add:(v)=>this.className+=' '+v,toggle:()=>{}};this.clientWidth=400;this.clientHeight=300;this.rect={left:10,top:20,width:400,height:300};this.captured=null;this.hidden=false;this.disabled=false;}
 addEventListener(name,fn){if(!this.handlers.has(name))this.handlers.set(name,new Set);this.handlers.get(name).add(fn)}
 removeEventListener(name,fn){this.handlers.get(name)?.delete(fn)}
 dispatch(name,props={}){let stopped=false,prevented=false;const ev={type:name,stopPropagation(){stopped=true},preventDefault(){prevented=true},...props};for(const f of this.handlers.get(name)||[])f(ev);return {stopped,prevented}}
 setAttribute(k,v){this.attributes[k]=v}
 append(...n){this.children.push(...n)}
 remove(){this.removed=true}
 getContext(){return {setTransform(){},clearRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},quadraticCurveTo(){},stroke(){}}}
 getBoundingClientRect(){return this.rect}
 setPointerCapture(id){this.captured=id}
 hasPointerCapture(id){return this.captured===id}
 releasePointerCapture(id){this.captured=null}
}
const storage=makeStorage(),windowMock=new Target('window'),docMock=new Target('document');docMock.documentElement=new Target('html');docMock.createElement=tag=>new Target(tag);
windowMock.localStorage=storage;windowMock.devicePixelRatio=2;
globalThis.window=windowMock;globalThis.document=docMock;globalThis.getComputedStyle=()=>({getPropertyValue:()=> '#aaa'});
let nextFrame=0;const raf=new Map;globalThis.requestAnimationFrame=fn=>{raf.set(++nextFrame,fn);return nextFrame};globalThis.cancelAnimationFrame=id=>raf.delete(id);
const pump=()=>{const current=[...raf];raf.clear();for(const [,f]of current)f()};
const point=(x,y,pointerType='touch',pointerId=1)=>({clientX:x,clientY:y,pointerType,pointerId,button:0});
test('pointer capture, stopped touch propagation, resize and switch question',()=>{
 let question='q-1';const host=new Target('host'),pad=createScratchpad({container:host,getQuestionId:()=>question});
 const section=host.children[0],canvas=section.children[2],tools=section.children[1].children;
 assert(section.hidden);pad.open();pump();assert(!section.hidden);assert.equal(canvas.width,800);assert.equal(canvas.height,600);
 assert(canvas.dispatch('touchstart').stopped);
 let start=canvas.dispatch('pointerdown',point(10,20));assert(start.stopped&&start.prevented);assert.equal(canvas.captured,1);
 canvas.dispatch('pointermove',point(210,170));
 canvas.dispatch('pointerup',point(410,320));pump();
 assert.equal(canvas.captured,null);assert.deepEqual(visibleStrokes(pad.getState())[0].points,[[0,0],[500,375],[1000,750]]);
 assert.deepEqual(visibleStrokes(readScratch(storage,'q-1'))[0].points,[[0,0],[500,375],[1000,750]]);
 windowMock.devicePixelRatio=3;canvas.rect={left:10,top:20,width:250,height:187.5};canvas.clientWidth=250;canvas.clientHeight=187.5;windowMock.dispatch('resize');pump();assert.equal(canvas.width,750);assert.equal(canvas.height,563);
 assert.equal(visibleStrokes(pad.getState()).length,1);
 question='q-2';pad.setQuestion(question);pump();assert.equal(visibleStrokes(pad.getState()).length,0);
 canvas.dispatch('pointerdown',point(135,113.75,'pen',8));canvas.dispatch('pointerup',point(135,113.75,'pen',8));pump();
 assert.equal(visibleStrokes(pad.getState())[0].points.length,1);
 pad.setQuestion('q-1');pump();assert.deepEqual(visibleStrokes(pad.getState())[0].points,[[0,0],[500,375],[1000,750]]);
 tools[1].dispatch('click'); // whole stroke eraser
 canvas.dispatch('pointerdown',point(135,113.75,'mouse',2));
 canvas.dispatch('pointerup',point(135,113.75,'mouse',2));pump();assert.equal(visibleStrokes(pad.getState()).length,0);
 tools[2].dispatch('click');pump();assert.equal(visibleStrokes(pad.getState()).length,1);
 tools[3].dispatch('click');pump();assert.equal(visibleStrokes(pad.getState()).length,0);
 tools[2].dispatch('click');tools[4].dispatch('click');pump();assert.equal(visibleStrokes(pad.getState()).length,0);
 tools[2].dispatch('click');pad.close();assert(section.hidden);assert.equal(visibleStrokes(readScratch(storage,'q-1')).length,1);
 pad.destroy();assert(section.removed);
});
test('unfinished pointer path flushed by pagehide, reload keeps history',()=>{
 const host=new Target('host'),pad=createScratchpad({container:host,getQuestionId:()=> 'interrupted'});
 pad.open();const canvas=host.children[0].children[2];
 canvas.dispatch('pointerdown',point(10,20));canvas.dispatch('pointermove',point(50,100));windowMock.dispatch('pagehide');
 assert.equal(visibleStrokes(readScratch(storage,'interrupted')).length,1);pad.destroy();
 const recreated=createScratchpad({container:new Target('host'),getQuestionId:()=> 'interrupted'});recreated.open();assert.equal(visibleStrokes(recreated.getState()).length,1);recreated.destroy();
});
test('storage quota warning keeps unsaved question in session memory',()=>{
 const host=new Target('host'),notices=[];let question='quota';windowMock.localStorage={...storage,setItem(){throw Error('quota')}};
 const pad=createScratchpad({container:host,getQuestionId:()=>question,notify:msg=>notices.push(msg)});pad.open();
 const canvas=host.children[0].children[2];canvas.dispatch('pointerdown',point(10,20));canvas.dispatch('pointerup',point(30,40));assert(notices.length>=1);
 pad.setQuestion('other');pad.setQuestion('quota');assert.equal(visibleStrokes(pad.getState()).length,1);
 windowMock.localStorage=storage;assert(pad.flush());assert.equal(visibleStrokes(readScratch(storage,'quota')).length,1);pad.destroy();
});
console.log(count+' scratchpad test groups passed.');
