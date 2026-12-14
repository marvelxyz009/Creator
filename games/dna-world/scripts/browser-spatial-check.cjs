// Focused real Chromium / SwiftShader verification for spatial combat. Run from game root.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-spatial');fs.mkdirSync(out,{recursive:true});
const trials=[['arrow-up',2.2,true,.42],['wrong-height',2.2,false,.42],['air-strike',2.2,true,.15],['wing-plunge',2.1,true,.53],['underwater-arrow',2.6,true,.40],['tidal-breach',2.3,true,.45],['aerial-pursuit',4.5,null,2.5]];
(async()=>{let browser,report={backend:'Chromium WebGL2 (software GPU when DNA_SOFTWARE_GPU=1)',trials:[],errors:[]};try{
 let args=['--enable-unsafe-swiftshader'];if(process.env.DNA_SOFTWARE_GPU==='1')args.push('--use-gl=angle','--use-angle=swiftshader');
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const context=await browser.newContext({viewport:{width:1120,height:740},deviceScaleFactor:1});const page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 const waitReady=(expected=null)=>page.waitForFunction(expected=>{const d=window.dnaSpatialDiagnostics,g=d?.renderer,r=d?.rendered?.();return g?.available()&&g.stats().models>0&&g.stats().pending===0&&g.stats().draws>0&&(!expected||r?.trial===expected[0]&&Math.abs(r.time-expected[1])<.025);},expected,{timeout:30000});
 await page.goto(pathToFileURL(path.join(root,'prototypes/spatial-lab-v029.html')).href);
 await waitReady();await page.selectOption('#quality','0');
 for(let [id,end,hit,contact] of trials){
  await page.evaluate(([id,t])=>dnaSpatialDiagnostics.seek(id,t),[id,contact]);await waitReady([id,contact]);
  await page.screenshot({path:path.join(out,id+'-contact.png')});
  let metrics=await page.evaluate(()=>new Promise(resolve=>{let times=[],prev=0;function frame(t){if(prev)times.push(t-prev);prev=t;if(times.length===8){const g=dnaSpatialDiagnostics.renderer,s=g.stats();times.sort((a,b)=>a-b);resolve({p50Ms:times[3],p95Ms:times[7],draws:s.draws,triangles:s.triangles,gl:g.checkGL(),models:s.models,fxVerts:s.vfxVerts,anchors:g.emitterDiagnostics().every(a=>a.core.every(Number.isFinite)&&a.head.every(Number.isFinite))});}else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
  const result=await page.evaluate(([id,t])=>dnaSpatialDiagnostics.seek(id,t),[id,end]);
  if(metrics.gl!==0||!metrics.anchors||!metrics.draws||!metrics.triangles||hit===true&&!(result.damage>0)||hit===false&&result.damage!==0||hit===null&&!(result.received>0))throw Error(id+' '+JSON.stringify({result,metrics}));
  report.trials.push({id,result,metrics});console.log(id,JSON.stringify({result,metrics}));
 }
 await page.evaluate(()=>dnaSpatialDiagnostics.seek('wing-plunge',0));await page.click('#play');await page.waitForFunction(()=>dnaSpatialDiagnostics.state().damage>0,{},{timeout:30000});report.livePlayback=true;
 await page.goto(pathToFileURL(path.join(root,'play.html')).href);await page.click('#begin');
 await page.waitForFunction(()=>dnaWorldDiagnostics.renderer()==='webgl2'&&dnaWorldDiagnostics.renderStats().models>0,{},{timeout:30000});
 // Exercise actual CSS layout and HUD on the same production game page.
 const focusSnapshot=()=>page.evaluate(()=>{const $=id=>document.getElementById(id);return {width:$('stage').getBoundingClientRect().width,left:getComputedStyle($('genomePanel')).display,right:getComputedStyle($('ecosystemPanel')).display,button:getComputedStyle($('focusViewBtn')).display,pressed:$('focusViewBtn').getAttribute('aria-pressed'),hp:$('focusHp').textContent==='HP '+$('hpText').textContent,energy:$('focusEnergy').textContent==='EN '+$('energyText').textContent,weapon:$('focusWeapon').textContent===$('weaponName').textContent};});
 const focusBefore=await focusSnapshot();
 await page.click('#focusViewBtn');await page.waitForFunction(()=>getComputedStyle(document.getElementById('genomePanel')).display==='none');
 const focused=await focusSnapshot();
 if(focused.width<focusBefore.width+150||focused.left!=='none'||focused.right!=='none'||focused.pressed!=='true'||!focused.hp||!focused.energy||!focused.weapon)throw Error('Focus layout/vitals '+JSON.stringify({focusBefore,focused}));
 await page.screenshot({path:path.join(out,'game-focus-view.png')});
 await page.click('#focusViewBtn');await page.waitForFunction(()=>getComputedStyle(document.getElementById('genomePanel')).display!=='none');
 const restored=await focusSnapshot();
 if(Math.abs(restored.width-focusBefore.width)>1||restored.right==='none'||restored.pressed!=='false')throw Error('Focus restore '+JSON.stringify(restored));
 report.focus={before:focusBefore,focused,restored};
 const saves=await page.evaluate(()=>Object.fromEntries(['flight','swim'].map(kind=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,kind==='flight'?4:1,'adaptive',kind==='flight'?'stilldunes':'glasswater');w.p.x=kind==='flight'?65:w.region.water.x;w.p.y=kind==='flight'?65:w.region.water.y;w.p.altitude=kind==='flight'?120:-100;return [kind,E.serialize(w)];})));
 // Close the original live WebGL context before starting the foreground fixture.
 // CI 48671360124 observed an unchanged simulation clock (0) for 20 seconds.
 await context.close();
 const fixture=async(kind)=>{const saved=saves[kind];
  const c=await browser.newContext({viewport:{width:1120,height:740},deviceScaleFactor:1}),p=await c.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});await p.addInitScript(save=>{try{localStorage.setItem('dna-world-journal-v04',save);}catch{}},saved);await p.goto(pathToFileURL(path.join(root,'play.html')).href);// Use the foreground page and maintain the required habitat until actual keyboard input is consumed.
  await p.bringToFront();
  await p.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.renderer()==='webgl2',{},{timeout:30000});
  await p.locator('#world').focus();
  const sustain=kind==='flight'?'KeyB':'KeyZ';
  const snapshot=()=>p.evaluate(()=>{const d=dnaWorldDiagnostics,s=d.state(),a=d.actionState();return {mode:d.mode(),focused:document.hasFocus(),active:document.activeElement?.id,visibility:document.visibilityState,altitude:s?.p?.altitude,energy:a?.energy,clock:a?.clock,maneuver:a?.maneuver};});
  try{
    await p.keyboard.down(sustain);
    await p.waitForFunction(()=>{const d=dnaWorldDiagnostics,a=d.actionState();return a?.clock>0&&a.maneuver.ready&&d.renderStats()?.models>0;},{},{timeout:30000});
    report.fixtureBefore??={};report.fixtureBefore[kind]=await snapshot();
    await p.keyboard.press('KeyH');
    await p.waitForFunction(before=>{const a=dnaWorldDiagnostics.actionState();return a?.clock>before&&a.maneuver.remaining>0;},report.fixtureBefore[kind].clock,{timeout:20000});
  }catch(error){report.fixtureFailure={kind,state:await snapshot(),error:String(error)};throw error;}
  finally{await p.keyboard.up(sustain);}await p.screenshot({path:path.join(out,'game-'+kind+'.png')});let result=await p.evaluate(()=>({renderer:dnaWorldDiagnostics.renderer(),gl:dnaWorldDiagnostics.glError(),maneuver:dnaWorldDiagnostics.actionState().maneuver.remaining}));await c.close();return result;};
 report.game={flight:await fixture('flight'),swim:await fixture('swim')};
 if(report.game.flight.gl!==0||report.game.swim.gl!==0||report.errors.length)throw Error(JSON.stringify(report.errors));report.passed=true;

 }catch(e){report.passed=false;report.failure=String(e);process.exitCode=1;console.error(e);}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();}})();
