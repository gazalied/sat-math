// Offline, per-question vector scratchpad. Drawing uses one fixed logical
// coordinate space so orientation, viewport and device-pixel-ratio changes
// never resample or discard handwritten work. No images or account data leave
// the device.
export const BOARD_WIDTH=1000,BOARD_HEIGHT=750,SCRATCH_PREFIX='sat-math-scratch-v1:';
export function newScratchState(){return {version:1,actions:[],cursor:0,nextId:1};}
export function scratchStorageKey(id){return SCRATCH_PREFIX+encodeURIComponent(String(id));}
function finite(v){return typeof v==='number'&&Number.isFinite(v)}
function validPoint(p){return Array.isArray(p)&&p.length===2&&finite(p[0])&&finite(p[1])&&p[0]>=0&&p[0]<=BOARD_WIDTH&&p[1]>=0&&p[1]<=BOARD_HEIGHT}
function validStroke(s){return !!s&&Number.isSafeInteger(s.id)&&s.id>0&&Array.isArray(s.points)&&s.points.length>0&&s.points.every(validPoint)}
function validAction(a){return !!a&&(a.kind==='clear'||a.kind==='add'&&validStroke(a.stroke)||a.kind==='remove'&&Array.isArray(a.ids)&&a.ids.length>0&&a.ids.every(n=>Number.isSafeInteger(n)&&n>0))}
export function parseScratchState(raw){
 if(raw==null)return newScratchState();
 const s=typeof raw==='string'?JSON.parse(raw):raw;
 if(!s||s.version!==1||!Array.isArray(s.actions)||!s.actions.every(validAction)||!Number.isSafeInteger(s.cursor)||s.cursor<0||s.cursor>s.actions.length||!Number.isSafeInteger(s.nextId)||s.nextId<1)throw Error('Invalid scratchpad data.');
 const ids=new Set();
 for(const a of s.actions)if(a.kind==='add'){if(ids.has(a.stroke.id)||a.stroke.id>=s.nextId)throw Error('Invalid stroke identifier.');ids.add(a.stroke.id)}
 return s;
}
export function readScratch(storage,id){return parseScratchState(storage.getItem(scratchStorageKey(id)))}
export function writeScratch(storage,id,state){storage.setItem(scratchStorageKey(id),JSON.stringify(state))}
// Optional JSON-backup hooks. Incoming work is only written for IDs not
// present locally: a backup cannot silently replace an existing drawing.
export function exportScratchpads(storage){
 const documents=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith(SCRATCH_PREFIX))continue;
  try{documents.push({id:decodeURIComponent(key.slice(SCRATCH_PREFIX.length)),state:parseScratchState(storage.getItem(key))})}catch{/* Keep corrupted source untouched. */}
 }
 return {version:1,documents};
}
export function importScratchpads(storage,bundle){
 if(!bundle||bundle.version!==1||!Array.isArray(bundle.documents))throw Error('Invalid scratchpad backup.');
 const seen=new Set();
 const documents=bundle.documents.map(doc=>{
  if(!doc||typeof doc.id!=='string'||!doc.id||seen.has(doc.id))throw Error('Invalid scratchpad identifier.');
  seen.add(doc.id);return {id:doc.id,state:parseScratchState(doc.state)};
 });
 const report={added:0,skipped:0,failed:0};
 for(const doc of documents){
  try{
   if(storage.getItem(scratchStorageKey(doc.id))!==null){report.skipped++;continue}
   writeScratch(storage,doc.id,doc.state);report.added++;
  }catch{report.failed++}
 }
 return report;
}

export function visibleStrokes(state){
 const out=new Map();
 for(let i=0;i<state.cursor;i++){const a=state.actions[i];
  if(a.kind==='add')out.set(a.stroke.id,a.stroke);
  else if(a.kind==='remove')for(const id of a.ids)out.delete(id);
  else if(a.kind==='clear')out.clear();
 }
 return [...out.values()]
}
function commit(state,action){
 if(!validAction(action))throw Error('Invalid drawing action.');
 state.actions.splice(state.cursor);state.actions.push(action);state.cursor++;
 return true;
}
export function addStroke(state,points){
 if(!Array.isArray(points)||!points.length)return false;
 const stroke={id:state.nextId,points:points.map(p=>[p[0],p[1]])};
 if(!validStroke(stroke))return false;
 state.nextId++;
 return commit(state,{kind:'add',stroke});
}
export function eraseStrokes(state,ids){
 const active=new Set(visibleStrokes(state).map(s=>s.id));const remove=[...new Set(ids)].filter(id=>active.has(id));
 return remove.length?commit(state,{kind:'remove',ids:remove}):false;
}
export function clearScratch(state){return visibleStrokes(state).length?commit(state,{kind:'clear'}):false}
export function undoScratch(state){if(state.cursor===0)return false;state.cursor--;return true}
export function redoScratch(state){if(state.cursor===state.actions.length)return false;state.cursor++;return true}
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export function logicalPoint(clientX,clientY,rect){
 if(!rect||rect.width<=0||rect.height<=0||!finite(clientX)||!finite(clientY))return null;
 return [clamp((clientX-rect.left)*BOARD_WIDTH/rect.width,0,BOARD_WIDTH),clamp((clientY-rect.top)*BOARD_HEIGHT/rect.height,0,BOARD_HEIGHT)]
}
export function pointSegmentDistanceSq(p,a,b){
 const vx=b[0]-a[0],vy=b[1]-a[1],len=vx*vx+vy*vy;
 if(len===0)return (p[0]-a[0])**2+(p[1]-a[1])**2;
 const t=clamp(((p[0]-a[0])*vx+(p[1]-a[1])*vy)/len,0,1);
 return (p[0]-a[0]-vx*t)**2+(p[1]-a[1]-vy*t)**2;
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function segmentDistanceSq(a,b,c,d){
 // Strict interior crossing (end points/collinear overlap handled below).
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
 return Math.min(pointSegmentDistanceSq(a,c,d),pointSegmentDistanceSq(b,c,d),pointSegmentDistanceSq(c,a,b),pointSegmentDistanceSq(d,a,b))
}
export function strokeHit(stroke,a,b,radius){
 const r2=(radius+3)**2;
 if(stroke.points.length===1)return pointSegmentDistanceSq(stroke.points[0],a,b)<=r2;
 for(let i=1;i<stroke.points.length;i++)if(segmentDistanceSq(a,b,stroke.points[i-1],stroke.points[i])<=r2)return true;
 return false;
}
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
function button(text,label,handler){const b=node('button','scratchpad-button',text);b.type='button';b.setAttribute('aria-label',label);b.title=label;b.addEventListener('click',handler);return b}
function trace(ctx,points){
 if(!points.length)return;
 const first=points[0];ctx.beginPath();
 if(points.length===1){ctx.arc(first[0],first[1],ctx.lineWidth/2,0,Math.PI*2);ctx.fill();return}
 ctx.moveTo(first[0],first[1]);
 // Midpoint interpolation follows the actual touch points, smoothing noisy
 // coalesced-event samples without changing their mathematical geometry.
 for(let i=1;i+1<points.length;i++){const p=points[i],n=points[i+1];ctx.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2)}
 const last=points.at(-1);ctx.lineTo(last[0],last[1]);ctx.stroke()
}
export function createScratchpad({container,getQuestionId=()=>null,onClose=()=>{},notify=()=>{}}={}){
 if(!container||typeof container.append!=='function')throw TypeError('Scratchpad requires a container.');
 let state=newScratchState(),key=null,tool='pen',opened=false,gesture=null,frame=0,lastSaveError=false,resizeObserver=null,themeObserver=null,destroyed=false;
 const unsavedByQuestion=new Map();
 const section=node('section','scratchpad');section.hidden=true;section.setAttribute('aria-label','Handwritten scratchpad');
 const head=node('div','scratchpad-header'),title=node('h3',null,'scratchpad');
 const closeButton=button('×','Close scratchpad',()=>close());closeButton.classList.add('scratchpad-close');head.append(title,closeButton);
 const toolbar=node('div','scratchpad-toolbar');toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Drawing tools');
 const pen=button('pen','Pen',()=>choose('pen')),eraser=button('eraser','Erase entire stroke',()=>choose('eraser'));
 const undo=button('undo','Undo (Ctrl+Z)',()=>apply(undoScratch)),redo=button('redo','Redo (Ctrl+Shift+Z or Ctrl+Y)',()=>apply(redoScratch)),clear=button('clear','Clear drawing (undoable)',()=>apply(clearScratch));
 toolbar.append(pen,eraser,undo,redo,clear);
 const canvas=node('canvas','scratchpad-canvas');canvas.setAttribute('aria-label','Handwriting surface. Draw with finger, stylus or mouse.');canvas.tabIndex=0;
 canvas.textContent='Your browser does not support canvas.';
 const note=node('p','scratchpad-note','Work is saved on this device, separately for each question.');note.setAttribute('role','status');note.setAttribute('aria-live','polite');
 section.append(head,toolbar,canvas,note);container.append(section);
 const ctx=canvas.getContext('2d',{alpha:true});
 function say(msg){try{notify(msg)}catch{}}
 function setNote(msg){if(note.textContent!==msg)note.textContent=msg}
 function load(id){
  try{const loaded=readScratch(window.localStorage,id);lastSaveError=false;setNote('Work is saved on this device, separately for each question.');return loaded}
  catch{setNote('Could not read saved work. Existing answers are unaffected.');say('Could not open saved scratchpad.');return newScratchState()}
 }
 // Persist only actual changes. History is a log of actions rather than
 // repeated bitmap or full-scene snapshots, allowing redo after reload.
 let dirty=false;
 function save(){
  if(!dirty||key===null)return true;
  try{writeScratch(window.localStorage,key,state);unsavedByQuestion.delete(key);dirty=false;lastSaveError=false;setNote('Work saved on this device.');return true}
  catch{setNote('Storage is unavailable or full. Keep this page open to retain your drawing.');if(!lastSaveError)say('Scratchpad could not be saved.');lastSaveError=true;return false}
 }
 function updateControls(){
  pen.setAttribute('aria-pressed',String(tool==='pen'));eraser.setAttribute('aria-pressed',String(tool==='eraser'));
  undo.disabled=state.cursor===0;redo.disabled=state.cursor===state.actions.length;clear.disabled=!visibleStrokes(state).length;
  canvas.classList.toggle('scratchpad-erasing',tool==='eraser')
 }
 function render(){
  frame=0;if(!ctx||!opened||destroyed)return;
  if(canvas.clientWidth===0||canvas.clientHeight===0)return;
  const rect=canvas.getBoundingClientRect(),dpr=Math.max(1,Math.min(4,window.devicePixelRatio||1));
  const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
  ctx.setTransform(w/BOARD_WIDTH,0,0,h/BOARD_HEIGHT,0,0);
  const color=getComputedStyle(section).getPropertyValue('--ink').trim()||'#eee';
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=6;
  const omit=gesture?.erased;
  for(const stroke of visibleStrokes(state)){if(!omit?.has(stroke.id))trace(ctx,stroke.points)}
  if(gesture?.kind==='pen')trace(ctx,gesture.points);
 }
 function schedule(){if(!frame&&opened&&!destroyed)frame=requestAnimationFrame(render)}
 function apply(fn){endGesture();if(fn(state)){dirty=true;save()}updateControls();schedule()}
 function choose(next){endGesture();tool=next;updateControls();schedule()}
 function appendPoint(p){
  if(!p)return;const prev=gesture.points.at(-1);
  if(!prev||Math.hypot(p[0]-prev[0],p[1]-prev[1])>.8)gesture.points.push(p);
 }
 function eraseSegment(p){
  if(!p)return;const previous=gesture.point||p;
  for(const stroke of gesture.strokes)if(!gesture.erased.has(stroke.id)&&strokeHit(stroke,previous,p,gesture.radius))gesture.erased.add(stroke.id);
  gesture.point=p;
 }
 function begin(e){
  e.stopPropagation();
  if(gesture||e.button!==0&&e.pointerType==='mouse'||!opened)return;
  const rect=canvas.getBoundingClientRect(),point=logicalPoint(e.clientX,e.clientY,rect);if(!point)return;
  e.preventDefault();
  if(tool==='pen')gesture={kind:'pen',pointer:e.pointerId,points:[point]};
  else {gesture={kind:'eraser',pointer:e.pointerId,strokes:visibleStrokes(state),erased:new Set(),point:null,radius:Math.max(12,14*BOARD_WIDTH/rect.width)};eraseSegment(point)}
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  schedule();
 }
 function move(e){
  e.stopPropagation();
  if(!gesture||gesture.pointer!==e.pointerId)return;
  e.preventDefault();const rect=canvas.getBoundingClientRect();const events=e.getCoalescedEvents?.()||[];
  for(const ev of events.length?events:[e]){
   const point=logicalPoint(ev.clientX,ev.clientY,rect);
   if(gesture.kind==='pen')appendPoint(point);else eraseSegment(point)
  }
  schedule()
 }
 function endGesture(e){
  if(e)e.stopPropagation();
  if(!gesture||e&&e.pointerId!==gesture.pointer)return;
  if(e&&e.type==='pointerup'){
   const point=logicalPoint(e.clientX,e.clientY,canvas.getBoundingClientRect());
   if(gesture.kind==='pen')appendPoint(point);else eraseSegment(point)
  }
  const advancing=gesture;gesture=null;
  const changed=advancing.kind==='pen'?addStroke(state,advancing.points):eraseStrokes(state,advancing.erased);
  try{if(canvas.hasPointerCapture(advancing.pointer))canvas.releasePointerCapture(advancing.pointer)}catch{}
  if(changed){dirty=true;save()}updateControls();schedule()
 }
 canvas.addEventListener('pointerdown',begin,{passive:false});canvas.addEventListener('pointermove',move,{passive:false});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endGesture);
 // The app's pivot swipe listens on the content ancestor. The canvas is the
 // only touch-action:none surface; native vertical scrolling remains available
 // outside of it. Stop touch events too for browsers emitting both event sets.
 for(const type of ['touchstart','touchmove','touchend','touchcancel'])canvas.addEventListener(type,e=>e.stopPropagation(),{passive:true});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 section.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();
  if(k==='z'||k==='y'){e.preventDefault();e.stopPropagation();apply(k==='y'||e.shiftKey?redoScratch:undoScratch)}
 });
 function setQuestion(id){
  const next=id==null?null:String(id);if(next===key)return;
  endGesture();
  if(!save()&&key!==null){unsavedByQuestion.set(key,state);say('Unsaved scratch work retained while this page is open. Device storage is unavailable.')}
  key=next;const retained=unsavedByQuestion.get(key);state=retained||(key===null?newScratchState():load(key));dirty=!!retained;if(retained)setNote('Unsaved work retained in this page.');tool='pen';updateControls();schedule()
 }
 function open(){
  if(destroyed)return;
  const id=getQuestionId();
  if(id!=null)setQuestion(id);else if(key===null){say('Start a question to use scratchpad.');return}
  opened=true;section.hidden=false;updateControls();schedule();
 }
 function flush(){endGesture();return save()}
 function close(){if(!opened)return;flush();opened=false;section.hidden=true;onClose()}
 function pageHide(){flush()}
 function resize(){endGesture();schedule()}
 function visibility(){if(document.visibilityState==='hidden')flush();else schedule()}
 window.addEventListener('pagehide',pageHide);window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);
 if(typeof ResizeObserver==='function'){resizeObserver=new ResizeObserver(schedule);resizeObserver.observe(canvas)}
 if(typeof MutationObserver==='function'){themeObserver=new MutationObserver(schedule);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})}
 updateControls();
 return {open,close,isOpen:()=>opened,setQuestion,flush,getState:()=>JSON.parse(JSON.stringify(state)),destroy(){
  flush();destroyed=true;if(frame)cancelAnimationFrame(frame);resizeObserver?.disconnect();themeObserver?.disconnect();
  window.removeEventListener('pagehide',pageHide);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);section.remove()
 }}
}
