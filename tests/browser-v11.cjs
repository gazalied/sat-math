/* Optional end-to-end QA, requiring Playwright and a compatible local Chromium.
   CHROMIUM_PATH=/path/to/chromium node tests/browser-v11.cjs */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.ttf':'font/ttf'};
const server=createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;let f=path.resolve(root,'.'+pathname);if(pathname==='/')f=path.join(root,'index.html');if(!f.startsWith(root+path.sep)){res.writeHead(404).end();return;}fs.readFile(f,(err,data)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)})});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r)); const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
 const old=await import('../dist/engine.mjs'),v2=await import('../dist/engine-v2.mjs');
 const historical=old.generateQuestion(1,1,1);
 // No real user data touched: ephemeral browser contexts with a historical fixture.
 const fixture={version:1,records:[],flags:[],mode:'mixed',target:null,counter:1,current:{id:historical.id,skillId:1,difficulty:1,seed:1,reason:'historic fixture',startedAt:Date.now(),elapsedMs:1000,answer:'',checked:false}};
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,acceptDownloads:true});
 await ctx.addInitScript(f=>{if(!localStorage.getItem('sat-math-learning-v1'))localStorage.setItem('sat-math-learning-v1',JSON.stringify(f))},fixture);
 const page=await ctx.newPage(),errors=[];page.setDefaultTimeout(8000); page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.waitForSelector('#question-prompt');await page.locator('#submit').waitFor({state:'visible'});
 assert.match(await page.locator('#question-prompt').innerText(),/4x.*15.*5/);
 assert.equal(await page.locator('#answer-entry').count(),1);
 const bounded=()=>page.evaluate(()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,bar:document.querySelector('#appbar').getBoundingClientRect().width}));
 let b=await bounded();assert.ok(b.doc<=b.viewport+1,JSON.stringify(b));
 await page.screenshot({path:'/tmp/sat-v11-mobile.png'});console.log('initial mobile passed');
 await page.locator('#scratchpad-toggle').tap();await page.locator('.scratchpad-canvas').waitFor({state:'visible'});
 const canvas=page.locator('.scratchpad-canvas');await canvas.scrollIntoViewIfNeeded();let box=await canvas.boundingBox();assert.ok(box.width>200&&box.height>100);
 const cdp=await ctx.newCDPSession(page),point=(x,y)=>({x,y,id:1});
 const x=box.x+box.width*.25,y=box.y+box.height*.3;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(x,y)]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(x+70,y+40)]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 await page.locator('.scratchpad-button[aria-label^="Undo"]').waitFor();
 await page.waitForTimeout(250);await page.locator('.scratchpad-close').click();await canvas.waitFor({state:'hidden'});await page.waitForTimeout(300);
 let scratch=await page.evaluate(()=>Object.entries(localStorage).find(([k])=>k.startsWith('sat-math-scratch-v1:'))?.[1]);assert.ok(scratch,'Touch stroke persisted');console.log('touch stroke persisted');
 await page.locator('#scratchpad-toggle').click();await canvas.waitFor({state:'visible',timeout:5000});await page.waitForTimeout(200);await page.screenshot({path:'/tmp/sat-v11-scratchpad.png'});
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(120);await page.setViewportSize({width:390,height:844});await page.locator('#scratchpad-toggle').click();await canvas.waitFor({state:'hidden'});await page.waitForTimeout(200);
 assert.equal(await page.evaluate(()=>Object.entries(localStorage).find(([k])=>k.startsWith('sat-math-scratch-v1:'))?.[1]),scratch,'Rotation must preserve saved strokes');console.log('rotation persisted');
 await page.locator('#calculator-toggle').click();await page.locator('.sat-calc').waitFor({state:'visible'});
 await page.getByLabel('Calculator expression').fill('2+3');await page.getByLabel('Calculate',{exact:true}).click();assert.equal(await page.locator('.sat-calc-output strong').innerText(),'5');
 await page.screenshot({path:'/tmp/sat-v11-calc.png'});
 await page.getByRole('button',{name:'use answer'}).click();assert.equal(await page.locator('#answer-entry').inputValue(),'5');
 await page.locator('#submit').click();assert.match(await page.locator('#feedback').innerText(),/correct\./);
 await page.locator('#pivots button[data-view=progress]').click();assert.match(await page.locator('.metrics').innerText(),/1\s+independent answers/);
 await page.locator('#pivots button[data-view=grind]').click();await page.locator('#submit').click();
 await page.locator('#more').click();await page.locator('#hint').click();assert.match(await page.locator('#hint-panel').innerText(),/assisted/);
 const current=await page.evaluate(()=>JSON.parse(localStorage.getItem('sat-math-learning-v1')).current),generated=v2.getQuestion(current);
 if(generated.choices){await page.locator('.choice').filter({hasText:generated.answer}).first().click();}
 else await page.locator('#answer-entry').fill(generated.answer);
 await page.locator('#submit').click();assert.match(await page.locator('#feedback').innerText(),/assisted/);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('sat-math-learning-v1')));assert.equal(saved.records.length,2);assert.equal(saved.records[0].id,historical.id);assert.equal(saved.records[1].assisted,true);
 // Install service worker and exercise airplane mode without the server fetch.
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;await new Promise(resolve=>{if(navigator.serviceWorker.controller)resolve();else navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true})})});
 await ctx.setOffline(true);await page.reload();await page.waitForSelector('#question-prompt');await page.locator('#pivots button[data-view=learn]').click();assert.equal(await page.locator('.skill-row').count(),19);
 await page.locator('#pivots button[data-view=progress]').click();assert.match(await page.locator('.metrics').innerText(),/1\s+assisted answers/);await page.locator('#pivots button[data-view=grind]').click();await page.locator('#calculator-toggle').click();await page.locator('.sat-calc').waitFor({state:'visible'});
 assert.equal(await page.getByLabel('Calculator expression').inputValue(),'2+3');
 await page.locator('#calculator-toggle').click();await page.locator('#submit').click();await page.waitForSelector('#question-prompt');await page.locator('#scratchpad-toggle').click();assert.ok(await canvas.isVisible());assert.deepEqual(errors,[]);
 await ctx.close();
 for(const [width,height] of [[320,740],[1440,900]]){
  const c=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500});const p=await c.newPage();let err=[];p.on('pageerror',e=>err.push(e.message));await p.goto(base);await p.waitForSelector('#question-prompt');assert.ok(await p.locator('#submit').isVisible());const result=await p.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,bar:document.querySelector('#appbar').getBoundingClientRect().right}));assert.ok(result.doc<=result.w+1&&result.bar<=result.w+1,JSON.stringify(result));await p.screenshot({path:'/tmp/sat-v11-'+width+'.png'});assert.deepEqual(err,[]);await c.close()
 }
 const types=(await import('../dist/engine-v2.mjs')).templateCatalog;
 const tableQ=types.map(t=>v2.generateV2(t.skillId,t.difficulty,7,t.templateId)).find(q=>q.table);
 const fractionQ=types.map(t=>v2.generateV2(t.skillId,t.difficulty,7,t.templateId)).find(q=>q.prompt.includes('/')&&/\d+\s*\/\s*\d+/.test(q.prompt));
 for(const [kind,q] of [['table',tableQ],['fraction',fractionQ]]){
  assert.ok(q);let c=await browser.newContext({viewport:{width:320,height:740},isMobile:true,hasTouch:true});await c.addInitScript(d=>{localStorage.setItem('sat-math-learning-v1',JSON.stringify({version:1,records:[],flags:[],mode:'mixed',target:null,counter:7,current:{id:d.id,skillId:d.skillId,difficulty:d.difficulty,seed:d.seed,answer:'',checked:false}}))},q);
  const p=await c.newPage();await p.goto(base);await p.waitForSelector('#question-prompt');
  assert.ok(await p.locator(kind==='table'?'.math-table':'math mfrac').count()>0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.screenshot({path:'/tmp/sat-v11-'+kind+'.png'});await c.close();
 }
 console.log('PASS browser: 320/390/1440 CSS px, actual headless touch strokes, rotation, calculator insertion, assisted stats, legacy question reload, offline navigation/tools.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1})
