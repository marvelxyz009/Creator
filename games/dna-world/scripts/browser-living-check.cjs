// Living Combat Studio: actual engine replay, counterplay controls and WebGL snapshots.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-living');fs.mkdirSync(out,{recursive:true});
(async()=>{let browser,report={backend:'Chromium WebGL2',trials:[],errors:[]};try{
 const args=['--enable-unsafe-swiftshader'];if(process.env.DNA_SOFTWARE_GPU==='1')args.push('--use-gl=angle','--use-angle=swiftshader');
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const page=await browser.newPage({viewport:{width:1160,height:880},deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.goto(pathToFileURL(path.join(root,'prototypes/living-lab-v031.html')).href);
 await page.waitForFunction(()=>window.dnaLivingDiagnostics?.renderer?.stats().models>0);await page.selectOption('#quality','0');
 const cases=await page.evaluate(()=>dnaLivingDiagnostics.cases);
 const ready=async(id,t)=>page.waitForFunction(({id,t})=>{let d=window.dnaLivingDiagnostics,s=d?.rendered(),g=d?.renderer?.stats();return s?.trial===id&&Math.abs(s.time-t)<.018&&g?.models>0&&g.pending===0&&g.draws>0;},{id,t});
 for(let q of cases){
  const d=await page.evaluate(q=>dnaLivingDiagnostics.seek(q.id,q.duration),q);const control=['shield','expired','wrong-part'].includes(q.id),last=d.journal.at(-1),t=control&&last?Math.min(q.duration,last.time+1/60):d.exploitFrame??d.disruptFrame??d.contactFrame??q.duration;
  await page.evaluate(({id,t})=>dnaLivingDiagnostics.seek(id,t),{id:q.id,t});await ready(q.id,t);
  const metrics=await page.evaluate(()=>{let G=dnaLivingDiagnostics.renderer,s=G.stats();return {gl:G.checkGL(),draws:s.draws,triangles:s.triangles,fxDrops:s.fxDropped,poseMs:s.poseMs,anchors:G.emitterDiagnostics().every(a=>a.head.every(Number.isFinite)&&a.core.every(Number.isFinite))};});
  if(metrics.gl!==0||!metrics.anchors||!metrics.draws||!metrics.triangles||metrics.fxDrops!==0)throw Error(q.id+' render '+JSON.stringify(metrics));
  await page.screenshot({path:path.join(out,q.id+'.png')});
  report.trials.push({id:q.id,damage:d.damage,received:d.received,bonus:d.bonus,hits:d.hits,blocked:d.blocked,head:d.head,openingFrame:d.openingFrame,exploitFrame:d.exploitFrame,disruptFrame:d.disruptFrame,metrics});
 }
 const r=Object.fromEntries(report.trials.map(x=>[x.id,x]));for(let id of ['blade','pike','bow','focus'])if(r[id].hits!==3)throw Error(id+' stages');
 if(!(r.opening.bonus>0&&r.shield.blocked===1&&r.shield.bonus===0&&r.expired.bonus===0&&r['wrong-part'].bonus===0&&r.critical.disruptFrame!==null&&r.warden.bonus>0&&r.air.damage>0&&r.water.damage>0))throw Error('counterplay controls');
 await page.selectOption('#trial','opening');await page.click('#step');let step=await page.evaluate(()=>dnaLivingDiagnostics.state().time);if(Math.abs(step-1/60)>.002)throw Error('frame step');
 await page.click('#contact');let first=await page.evaluate(()=>dnaLivingDiagnostics.state());if(!first.contactFrame||first.hits!==1)throw Error('contact seek');
 await page.click('#exploit');let exploit=await page.evaluate(()=>dnaLivingDiagnostics.state());if(!(exploit.bonus>0))throw Error('exploit seek');
 await page.click('#budget');if(await page.evaluate(()=>dnaLivingDiagnostics.renderer.stats().poseBudget))throw Error('pose budget toggle');await page.click('#budget');
 await page.click('#restart');await page.waitForFunction(()=>dnaLivingDiagnostics.state().hits>=1);await page.click('#play');report.controls={step,contact:first.contactFrame,exploit:exploit.exploitFrame};
 if(report.errors.length)throw Error(JSON.stringify(report.errors));report.passed=true;console.log(JSON.stringify(report));
 }catch(e){report.passed=false;report.failure=String(e);process.exitCode=1;console.error(e);}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();}})();
