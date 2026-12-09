// Field survey QA: real offline game, saved fixture, actual controls, persistent ecological choices.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-survey');fs.mkdirSync(out,{recursive:true});const url=pathToFileURL(path.join(root,'play.html')).href;
(async()=>{let browser,report={backend:'Chromium WebGL2',trials:[],errors:[]};try{
 const args=['--enable-unsafe-swiftshader'];if(process.env.DNA_SOFTWARE_GPU==='1')args.push('--use-gl=angle','--use-angle=swiftshader');
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 let init=await browser.newPage();await init.goto(url);await init.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 for(const trial of [{id:'land-restore',region:'lumen',frame:0,medium:'land',choice:'restore'},{id:'land-sample',region:'lumen',frame:0,medium:'land',choice:'sample'},{id:'sky',region:'stilldunes',frame:4,medium:'air',choice:'sample',key:'b'},{id:'deep',region:'glasswater',frame:1,medium:'water',choice:'sample',key:'z'}]){
  let fixture=await init.evaluate(t=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,t.frame,'adaptive',t.region),q=E.surveyPoints(w).find(q=>q.medium===t.medium);w.enemies.forEach((a,i)=>{a.x=1350;a.y=70+i*35;a.cd=a.skillCD=a.organCD=a.masteryCD=99;});w.p.x=q.x;w.p.y=q.y;w.p.altitude=0;w.p.energy=100;if(q.patchId!==null)w.ecology.patches.find(p=>p.id===q.patchId).amount=35;return {save:E.serialize(w),id:q.id,altitude:q.altitude};},trial);
  const ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1});const page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.addInitScript(save=>{try{if(!localStorage.getItem('dna-world-journal-v04'))localStorage.setItem('dna-world-journal-v04',save);}catch{}},fixture.save);
  await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.renderer()==='webgl2'&&dnaWorldDiagnostics.renderStats()?.models>0,{},{timeout:45000});
  await page.waitForFunction(id=>dnaWorldDiagnostics.survey().points.some(q=>q.id===id&&q.discovered),fixture.id);
  if(trial.key){if(await page.evaluate(()=>dnaWorldDiagnostics.survey().canObserve))throw Error(trial.id+' accessible at wrong elevation');await page.keyboard.down(trial.key);}
  await page.waitForFunction(id=>{let s=dnaWorldDiagnostics.survey();return s.near?.id===id&&s.canObserve&&!document.getElementById('surveyObserve').disabled;},fixture.id,{timeout:25000});
  // Interact immediately on the fixed-step state. Stop elevation input after both actions.
  let result=await page.evaluate(({id,choice})=>{let D=dnaWorldDiagnostics,at=D.state().p.altitude;document.getElementById('surveyObserve').click();let observed=D.survey().near;if(observed?.id!==id||!observed.observed)throw Error('survey did not record');document.getElementById(choice==='restore'?'surveyRestore':'surveySample').click();let w=D.state(),r=w.survey.records[id];return {altitude:at,record:r,inventory:w.matter.inventory.length,gl:D.glError(),renderer:D.renderer()};},{id:fixture.id,choice:trial.choice});
  if(trial.key)await page.keyboard.up(trial.key);
  if(result.gl!==0||result.record?.choice!==trial.choice||Math.abs(result.altitude-fixture.altitude)>18.01||(trial.choice==='sample'&&(result.record.delta!==-18||result.inventory!==1))||(trial.choice==='restore'&&!(result.record.delta>0)))throw Error(trial.id+' '+JSON.stringify(result));
  await page.screenshot({path:path.join(out,trial.id+'.png')});await page.reload();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==='playing');
  let persisted=await page.evaluate(id=>dnaWorldDiagnostics.state().survey.records[id],fixture.id);if(persisted?.choice!==trial.choice)throw Error('choice not persistent '+trial.id);
  report.trials.push({id:trial.id,...result,persisted:true});await ctx.close();
 }

 // Real browser buttons; stage travel positions are fixtures, not a continuous traversal test.
 const cx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),cp=await cx.newPage();cp.on('pageerror',e=>report.errors.push(e.message));cp.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 let startSave=await init.evaluate(()=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,0,'adaptive','lumen'),q=E.expeditionPoints(w).find(q=>q.kind==='shelter');w.enemies.forEach((a,i)=>{a.x=1350;a.y=70+i*35;a.cd=a.skillCD=a.organCD=a.masteryCD=99;});w.p.x=q.x;w.p.y=q.y;w.p.energy=100;return E.serialize(w);});
 await cp.addInitScript(save=>{try{if(!localStorage.getItem('dna-world-journal-v04'))localStorage.setItem('dna-world-journal-v04',save);}catch{}},startSave);
 async function readyCircuit(){await cp.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.renderer()==='webgl2'&&dnaWorldDiagnostics.renderStats()?.models>0,{}, {timeout:45000});}
 async function goStage(stage){await cp.evaluate(stage=>{let D=dnaWorldDiagnostics,E=D.engine,w=E.restore(JSON.stringify(D.state())),q=stage==='land'?E.surveyPoints(w).find(q=>q.medium==='land'):stage==='vista'?E.expeditionPoints(w).find(q=>q.kind==='vista'):w.memory.npcs.find(n=>n.faction==='archive');w.p.x=q.x;w.p.y=q.y;w.p.altitude=0;w.p.energy=100;localStorage.setItem('dna-world-journal-v04',E.serialize(w));},stage);await cp.reload();await readyCircuit();}
 async function clickReady(id){await cp.waitForFunction(id=>{let el=document.getElementById(id);return !!el&&!el.disabled;},id,{timeout:25000});await cp.evaluate(id=>document.getElementById(id).click(),id);}
 await cp.goto(url);await readyCircuit();await clickReady('worldRouteAction');await goStage('land');await clickReady('surveyObserve');await clickReady('worldRouteAction');await goStage('vista');await clickReady('worldSpec-naturalist');let c=await cp.evaluate(()=>dnaWorldDiagnostics.worldRoute());if(c.stage!=='complete'||c.record.finish.specialty!=='naturalist')throw Error('circuit specialty not committed');
 await goStage('envoy');await clickReady('worldRouteReport');await cp.screenshot({path:path.join(out,'world-circuit-verified.png')});await cp.reload();await readyCircuit();let cr=await cp.evaluate(()=>({route:dnaWorldDiagnostics.worldRoute(),chronicle:dnaWorldDiagnostics.chronicle(),gl:dnaWorldDiagnostics.glError()}));
 if(!cr.route.record.report||cr.route.canReport||cr.chronicle.specialties.find(s=>s.id==='naturalist').rank!==1||cr.gl!==0)throw Error('circuit persistence failure '+JSON.stringify(cr));report.circuit={stage:cr.route.stage,specialty:'naturalist',verified:true,chronicle:true,gl:cr.gl,travel:'seeded stage positions'};await cx.close();

 await init.close();if(report.errors.length)throw Error(JSON.stringify(report.errors));report.passed=true;console.log(JSON.stringify(report));
 }catch(e){report.passed=false;report.failure=String(e);process.exitCode=1;console.error(e);}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();}})();
