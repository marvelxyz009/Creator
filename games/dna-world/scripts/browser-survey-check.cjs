// Field survey QA: real offline game, saved fixture, actual controls, persistent ecological choices.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-survey');fs.mkdirSync(out,{recursive:true});const html=fs.readFileSync(path.join(root,'play.html'));let server,url;
(async()=>{let browser,report={backend:'Chromium WebGL2',trials:[],errors:[]};try{
 // Serve the exact offline bundle on a stable origin; file: storage is not specified across reloads.
 server=http.createServer((req,res)=>{if(req.url==='/play.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);}else if(req.url==='/favicon.ico'){res.writeHead(204);res.end();}else{res.writeHead(404);res.end();}});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});url='http://127.0.0.1:'+server.address().port+'/play.html';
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
  await page.screenshot({path:path.join(out,trial.id+'.png')});let stored=await page.evaluate(id=>{let raw=localStorage.getItem('dna-world-journal-v04'),saved=raw?JSON.parse(raw):null;return {choice:saved?.survey?.records?.[id]?.choice,restorable:!!dnaWorldDiagnostics.engine.restore(raw)};},fixture.id);if(stored.choice!==trial.choice||!stored.restorable)throw Error('survey storage invalid '+trial.id+' '+JSON.stringify(stored));await page.reload();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==='playing');
  let persisted=await page.evaluate(id=>dnaWorldDiagnostics.state().survey.records[id],fixture.id);if(persisted?.choice!==trial.choice)throw Error('choice not persistent '+trial.id);
  report.trials.push({id:trial.id,...result,persisted:true});await ctx.close();
 }

 // Real browser buttons; stage travel positions are fixtures, not a continuous traversal test.
 const cx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1});let cp;function watch(page){page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});}
 let startSave=await init.evaluate(()=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,0,'adaptive','lumen'),q=E.expeditionPoints(w).find(q=>q.kind==='shelter');w.enemies.forEach((a,i)=>{a.x=1350;a.y=70+i*35;a.cd=a.skillCD=a.organCD=a.masteryCD=99;});w.p.x=q.x;w.p.y=q.y;w.p.energy=100;return E.serialize(w);});
 async function openCircuitFixture(raw){if(cp)await cp.close();cp=await cx.newPage();watch(cp);await cp.addInitScript(save=>{try{if(!sessionStorage.getItem('dna-qa-fixture-applied')){localStorage.setItem('dna-world-journal-v04',save);sessionStorage.setItem('dna-qa-fixture-applied','1');}}catch(e){console.error('fixture storage: '+e.message);}},raw);await cp.goto(url);await readyCircuit();}
 async function readyCircuit(){await cp.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.renderer()==='webgl2'&&dnaWorldDiagnostics.renderStats()?.models>0,{}, {timeout:45000});}
 async function goStage(stage){let fixture=await cp.evaluate(stage=>{let D=dnaWorldDiagnostics,E=D.engine,w=E.restore(JSON.stringify(D.state())),q=stage==='land'?E.surveyPoints(w).find(q=>q.medium==='land'):stage==='vista'?E.expeditionPoints(w).find(q=>q.kind==='vista'):w.memory.npcs.find(n=>n.faction==='archive');w.p.x=q.x;w.p.y=q.y;w.p.altitude=0;w.p.energy=100;let raw=E.serialize(w);if(!E.restore(raw))throw Error('invalid staged save '+stage);return {raw,x:q.x,y:q.y};},stage);await openCircuitFixture(fixture.raw);let position=await cp.evaluate(()=>dnaWorldDiagnostics.state().p);if(Math.hypot(position.x-fixture.x,position.y-fixture.y)>20)throw Error('wrong fixture position '+stage+' '+JSON.stringify({expected:[fixture.x,fixture.y],actual:[position.x,position.y]}));}
 async function clickReady(id){try{await cp.waitForFunction(id=>{let el=document.getElementById(id);return !!el&&!el.disabled;},id,{timeout:35000});}catch(err){let diagnostic=await cp.evaluate(id=>{let D=dnaWorldDiagnostics,w=D.state(),p=w.p;return {button:id,mode:D.mode(),position:[p.x,p.y,p.altitude],energy:p.energy,clock:w.clock,survey:D.survey(),route:D.worldRoute(),study:D.evolutionStudy?.(),errors:document.getElementById('worldRouteStatus')?.textContent};},id);await cp.screenshot({path:path.join(out,'failure-'+id+'.png')});throw Error('control not ready '+JSON.stringify(diagnostic));}await cp.evaluate(id=>document.getElementById(id).click(),id);}
 await openCircuitFixture(startSave);await clickReady('worldRouteAction');await goStage('land');await clickReady('surveyObserve');await clickReady('worldRouteAction');await goStage('vista');await clickReady('worldSpec-naturalist');let c=await cp.evaluate(()=>dnaWorldDiagnostics.worldRoute());if(c.stage!=='complete'||c.record.finish.specialty!=='naturalist')throw Error('circuit specialty not committed');
 await goStage('envoy');await clickReady('worldRouteReport');await cp.screenshot({path:path.join(out,'world-circuit-verified.png')});await cp.reload();await readyCircuit();let cr=await cp.evaluate(()=>({route:dnaWorldDiagnostics.worldRoute(),chronicle:dnaWorldDiagnostics.chronicle(),gl:dnaWorldDiagnostics.glError()}));
 if(!cr.route.record.report||cr.route.canReport||cr.chronicle.specialties.find(s=>s.id==='naturalist').rank!==1||cr.gl!==0)throw Error('circuit persistence failure '+JSON.stringify(cr));report.circuit={stage:cr.route.stage,specialty:'naturalist',verified:true,chronicle:true,gl:cr.gl,travel:'seeded stage positions'};

 // v0.33C: engine creates a real crisis, actual browser begins the study, fixture advances ecology for 31 simulated seconds.
 let studySave=await init.evaluate(()=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,0,'adaptive','stilldunes'),q=E.surveyPoints(w).find(q=>q.medium==='land');w.enemies.forEach((a,i)=>{a.x=1350;a.y=70+(i%14)*35;a.cd=a.skillCD=a.organCD=a.masteryCD=99;if(a.eco)a.eco.reserve=95;});w.p.x=q.x;w.p.y=q.y;w.p.energy=100;E.step(w,{},1/60);if(!E.observeSurvey(w,q.id))throw Error('study survey fixture');for(let i=0;i<610;i++){w.ecology.disturbance=65;E.step(w,{},1/60);}w.p.energy=100;if(!E.studyStatus(w).canRecovery)throw Error('study begin fixture '+JSON.stringify(E.studyStatus(w)));return E.serialize(w);});
 await openCircuitFixture(studySave);await clickReady('evoRecovery');let followup=await cp.evaluate(()=>{let D=dnaWorldDiagnostics,E=D.engine,w=E.restore(JSON.stringify(D.state()));if(w.evolutionStudies.regions.stilldunes.kind!=='recovery')throw Error('study did not start');let q=E.surveyPoints(w).find(q=>q.medium==='land');for(let i=0;i<1900;i++){w.ecology.disturbance=10;E.step(w,{},1/60);}w.p.x=q.x;w.p.y=q.y;w.p.altitude=0;w.p.energy=100;if(!E.studyStatus(w).canFinish)throw Error('study followup fixture '+JSON.stringify(E.studyStatus(w)));return E.serialize(w);});
 await openCircuitFixture(followup);await clickReady('evoFinish');let reportSave=await cp.evaluate(()=>{let D=dnaWorldDiagnostics,E=D.engine,w=E.restore(JSON.stringify(D.state())),q=w.memory.npcs.find(n=>n.faction==='archive');if(!w.evolutionStudies.regions.stilldunes.finish?.episode)throw Error('missing actual study episode');w.p.x=q.x;w.p.y=q.y;w.p.altitude=0;w.p.energy=100;return E.serialize(w);});
 await openCircuitFixture(reportSave);await clickReady('evoReport');await cp.screenshot({path:path.join(out,'evolution-study-verified.png')});await cp.reload();await readyCircuit();let studyResult=await cp.evaluate(()=>({study:dnaWorldDiagnostics.evolutionStudy(),gl:dnaWorldDiagnostics.glError()}));if(!studyResult.study.record.report||studyResult.study.canReport||studyResult.gl!==0)throw Error('study report persistence '+JSON.stringify(studyResult));report.study={kind:'recovery',verified:true,gl:studyResult.gl};


 // Native pedigree UI: an actual child of two living parents and actual damage-driven memory.
 let speciesFixture=await init.evaluate(()=>{let E=dnaWorldDiagnostics.engine,V=dnaWorldDiagnostics.visual,C=globalThis.DNAEcology,w=E.create(73201,0,'adaptive','stilldunes');w.p.x=w.p.y=55;w.enemies.forEach((a,i)=>{a.x=1350;a.y=70+(i%14)*35;a.cd=a.skillCD=a.organCD=a.masteryCD=99;if(a.eco){a.eco.reserve=95;a.eco.birthCD=1000;}});let parents=C.living(w).filter(a=>a.eco.role==='grazer').slice(0,2);for(let [i,a] of parents.entries()){a.x=300+i*65;a.y=750;a.eco.age=30;a.eco.reserve=90;a.eco.birthCD=0;}let child=C.birth(w,...parents,V);if(!child)throw Error('pedigree birth fixture');C.onHit(w,child,40,'energy');C.onHit(w,child,40,'impact');let key=C.individualKey(w,child);return {raw:E.serialize(w),key,name:C.speciesDetail(w,key).name,parents:parents.map(p=>C.speciesDetail(w,C.individualKey(w,p)).name)};});
 await openCircuitFixture(speciesFixture.raw);await cp.selectOption('#speciesChoice',speciesFixture.key);await cp.waitForFunction(t=>{let el=document.getElementById('speciesDetail');return el?.textContent.includes(t.name)&&t.parents.every(p=>el.textContent.includes(p))&&el.textContent.includes('2 attacks');},speciesFixture,{timeout:25000});
 await cp.screenshot({path:path.join(out,'living-species-pedigree.png')});await cp.evaluate(()=>document.getElementById('save').click());await cp.reload();await readyCircuit();let speciesResult=await cp.evaluate(key=>({detail:dnaWorldDiagnostics.species(key),gl:dnaWorldDiagnostics.glError()}),speciesFixture.key);if(speciesResult.detail.parents.length!==2||speciesResult.detail.current?.learning.hits!==2||speciesResult.gl!==0)throw Error('species persistence '+JSON.stringify(speciesResult));report.species={key:speciesFixture.key,parents:2,learnedHits:2,persisted:true,gl:speciesResult.gl};


 // Documented morph lineage: actual two births, renderer-ready saved genomes and native UI.
 let lineageFixture=await init.evaluate(()=>{let D=dnaWorldDiagnostics,E=D.engine,V=D.visual,C=globalThis.DNAEcology,w=E.create(73201,0,'adaptive','stilldunes');w.p.x=w.p.y=55;w.enemies.forEach((a,i)=>{a.x=1350;a.y=70+(i%14)*35;a.cd=a.skillCD=a.organCD=a.masteryCD=99;if(a.eco){a.eco.reserve=95;a.eco.birthCD=1000;}});let ps=C.living(w).filter(e=>e.eco.role==='grazer').slice(0,3);for(let e of ps){e.genome=V.compact(V.pure(1123,2,0));e.eco.role='grazer';}function prep(a,b){for(let [i,e] of [a,b].entries()){e.x=300+i*65;e.y=750;e.eco.age=30;e.eco.reserve=90;e.eco.birthCD=0;}}prep(ps[0],ps[1]);let child=C.birth(w,ps[0],ps[1],V);if(!child)throw Error('lineage F1 fixture');child.eco.role='grazer';prep(child,ps[2]);let grand=C.birth(w,child,ps[2],V);if(!grand||C.lineageCatalog(w).confirmed!==1)throw Error('lineage F2 fixture');return {raw:E.serialize(w),key:C.individualKey(w,grand)};});
 await openCircuitFixture(lineageFixture.raw);await cp.selectOption('#speciesChoice',lineageFixture.key);await cp.waitForFunction(()=>document.getElementById('lineageSummary')?.textContent.includes('1 documented')&&document.getElementById('speciesDetail')?.textContent.includes('Current morphology')&&document.getElementById('speciesDetail')?.textContent.includes('documented line'),{},{timeout:25000});
 await cp.screenshot({path:path.join(out,'living-species-morph-line.png')});await cp.evaluate(()=>document.getElementById('save').click());await cp.reload();await readyCircuit();let lineResult=await cp.evaluate(key=>({catalog:dnaWorldDiagnostics.lineages(),detail:dnaWorldDiagnostics.species(key),gl:dnaWorldDiagnostics.glError()}),lineageFixture.key);if(lineResult.catalog.confirmed!==1||lineResult.detail.morphLine.depth!==2||lineResult.gl!==0)throw Error('morph lineage persistence');report.morphLine={confirmed:1,depth:2,gl:lineResult.gl,persisted:true};

 await cx.close();


 // Populate the fixture through actual simulation, then check native DOM and persisted evolution history.
 let ecoSave=await init.evaluate(()=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,0,'adaptive','stilldunes');w.p.x=w.p.y=55;for(let e of w.enemies){e.x=1350;e.y=70+(e.id%14)*35;e.cd=e.skillCD=e.organCD=e.masteryCD=99;if(e.eco)e.eco.reserve=95;}for(let i=0;i<610;i++){w.ecology.disturbance=65;E.step(w,{},1/60);}if(w.ecology.dynamics.active?.kind!=='disturbance')throw Error('fixture has no real crisis');return E.serialize(w);});
 let ecoCtx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),ep=await ecoCtx.newPage();ep.on('pageerror',e=>report.errors.push(e.message));ep.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await ep.addInitScript(save=>{try{if(!localStorage.getItem('dna-world-journal-v04'))localStorage.setItem('dna-world-journal-v04',save);}catch{}},ecoSave);
 await ep.goto(url);await ep.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.renderer()==='webgl2'&&document.getElementById('evolutionState')?.textContent.includes('Habitat disturbance'),{},{timeout:45000});
 let evo=await ep.evaluate(()=>({active:dnaWorldDiagnostics.evolution()?.active?.kind,history:dnaWorldDiagnostics.evolution()?.history.length,groups:document.getElementById('evolutionGuilds').textContent,gl:dnaWorldDiagnostics.glError()}));
 if(evo.active!=='disturbance'||evo.history<3||!['Grazer','Hunter','Symbiont'].every(s=>evo.groups.includes(s))||evo.gl!==0)throw Error('evolution HUD '+JSON.stringify(evo));
 await ep.screenshot({path:path.join(out,'evolution-disturbance.png')});await ep.evaluate(()=>document.getElementById('save').click());await ep.reload();await ep.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.evolution()?.active?.kind==='disturbance',{},{timeout:45000});report.evolution={...evo,persisted:true};await ecoCtx.close();


 // DW-15: actual final sanctuary input, reflection choice controls, save/reload.
 report.legacy=[];
 for(const trial of [{id:'restoration',kind:'mixed'},{id:'transformation',kind:'mixed'},{id:null,kind:'partial'}]){
  // Pass the fixture function as source-independent browser evaluation via an explicit local callback.
  let raw=await init.evaluate(({kind})=>{
   function legacyFixture(E,kind){
 function prepare(w){for(let r of w.relays)r.active=false;for(let k of w.region.required)w.matter.evidence[k]={confirmed:true,count:2,observed:true};w.p.x=w.region.sanctuary.x;w.p.y=w.region.sanctuary.y;w.p.altitude=0;w.p.energy=100;for(let [i,a] of w.enemies.entries()){a.x=55;a.y=60+(i%14)*45;a.altitude=0;a.cd=a.skillCD=a.organCD=a.masteryCD=99;}return w;}
 let w=E.create(73201,0,'adaptive',kind==='partial'?'stilldunes':'lumen');
 if(kind!=='partial'){prepare(w);if(!E.interact(w))throw Error('first victory fixture');w=E.advance(w);prepare(w);let boss=w.enemies.find(a=>a.boss);boss.defense=null;boss.braceFactor=1;boss.shield=0;E.hit(w,boss,1000000,false,'impact');if(w.status!=='victory'||w.outcome!=='conquered')throw Error('second victory fixture');w=E.advance(w);}
 prepare(w);let raw=E.serialize(w);if(!E.restore(raw))throw Error('invalid final sanctuary fixture');return raw;
}
   return legacyFixture(dnaWorldDiagnostics.engine,kind);
  },trial);
  let lc=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),lp=await lc.newPage();watch(lp);
  await lp.addInitScript(save=>{if(!localStorage.getItem('dna-world-journal-v04'))localStorage.setItem('dna-world-journal-v04',save);},raw);
  await lp.goto(url);await lp.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.renderer()==='webgl2'&&dnaWorldDiagnostics.renderStats()?.models>0,{},{timeout:45000});
  await lp.bringToFront();await lp.locator('#world').focus();await lp.waitForFunction(()=>document.activeElement?.id==='world'&&document.hasFocus());
  await lp.keyboard.down('e');try{await lp.waitForFunction(()=>dnaWorldDiagnostics.mode()==='victory'&&document.getElementById('dialog')?.textContent.includes('Journey / final legacy'),null,{timeout:45000});}catch(err){let info=await lp.evaluate(()=>{let D=dnaWorldDiagnostics,w=D.state();return {mode:D.mode(),status:w.status,clock:w.clock,position:[w.p.x,w.p.y,w.p.altitude],sanctuary:w.region.sanctuary,active:document.activeElement?.id,focus:document.hasFocus(),interaction:document.getElementById('interaction')?.textContent,action:D.actionState(),legacy:D.legacy()};});await lp.screenshot({path:path.join(out,'failure-legacy-'+trial.kind+'.png')});throw Error('legacy interaction '+JSON.stringify(info));}finally{await lp.keyboard.up('e');}
  let pre=await lp.evaluate(()=>{let D=dnaWorldDiagnostics;return {legacy:D.legacy(),history:D.state().history,gl:D.glError(),buttons:[...document.querySelectorAll('[id^="legacy-"]')].map(b=>({id:b.id,disabled:b.disabled}))};});
  if(pre.gl!==0||pre.legacy.selected!==null||pre.legacy.closed!==!!trial.id)throw Error('legacy initial '+JSON.stringify(pre));
  if(trial.id){
   if(pre.buttons.filter(b=>!b.disabled).map(b=>b.id).join(',')!=='legacy-restoration,legacy-transformation'||!pre.buttons.find(b=>b.id==='legacy-symbiosis')?.disabled)throw Error('wrong legacy eligibility');
   await lp.screenshot({path:path.join(out,'legacy-'+trial.id+'-choices.png')});
   await lp.locator('#legacy-'+trial.id).click();
   await lp.waitForFunction(id=>dnaWorldDiagnostics.legacy().selected===id&&!document.getElementById('legacy-'+id),trial.id);
   let selected=await lp.evaluate(()=>{let D=dnaWorldDiagnostics,raw=localStorage.getItem('dna-world-journal-v04');return {choice:D.legacy().selected,stored:JSON.parse(raw).legacyChoice,valid:!!D.engine.restore(raw),history:D.state().history};});
   if(selected.choice!==trial.id||selected.stored!==trial.id||!selected.valid||JSON.stringify(selected.history)!==JSON.stringify(pre.history))throw Error('legacy save/outcome changed '+JSON.stringify(selected));
   await lp.screenshot({path:path.join(out,'legacy-'+trial.id+'-selected.png')});
   await lp.reload();await lp.waitForFunction(id=>dnaWorldDiagnostics.mode()==='victory'&&dnaWorldDiagnostics.legacy().selected===id,trial.id);
   if(await lp.locator('[id^="legacy-"]').count())throw Error('ending can be rewritten after reload');
  }else if(pre.buttons.length)throw Error('partial run exposed final selection');
  report.legacy.push({kind:trial.kind,choice:trial.id,closed:pre.legacy.closed,regionalRoutes:pre.history.map(r=>r.route),persisted:!!trial.id});await lc.close();
 }


 // DW-15 B/C1: actual seven-core evidence, journal, native final input, source failure/retry and deterministic persistence.
 let sourceSave=await init.evaluate(()=>{function sourceFixture(E,M,W){
 let w=E.create(42,0);
 function quiet(state){state.enemies.forEach((e,i)=>{e.x=55;e.y=60+(i%14)*45;e.altitude=0;e.cd=e.skillCD=e.organCD=e.masteryCD=99;});}
 function verify(state,id){let p=state.p,node=state.matter.nodes.find(n=>n.material.family===W.familyForRule[id]);if(!node)throw Error('missing '+id);let q=[{x:node.x-40,y:node.y},{x:node.x+40,y:node.y},{x:node.x,y:node.y-40},{x:node.x,y:node.y+40}].find(a=>E.clearShot(state,a,node));if(!q)throw Error('blocked '+id);p.x=q.x;p.y=q.y;p.energy=100;E.switchWeapon(state,W.ruleAction[id]);for(let i=0;i<8&&!state.matter.evidence[id]?.confirmed;i++){p.attack=0;E.strike(state,node.x,node.y);M.tick(state.matter,Math.max(.5,node.cooldown+.1));}if(!state.discoveries.includes(id))throw Error('unverified '+id);}
 function prepare(state){for(let r of state.relays)if(r.active){state.p.x=r.x;state.p.y=r.y;state.p.energy=100;if(!E.interact(state))throw Error('relay');}state.p.x=state.region.sanctuary.x;state.p.y=state.region.sanctuary.y;state.p.energy=100;quiet(state);}
 let target=w.enemies[0];E.hit(w,target,10);w.p.x=w.relays[0].x;w.p.y=w.relays[0].y;w.p.energy=100;E.interact(w);E.hit(w,target,3);if(!E.coreStudy(w).cores.find(q=>q.name==='Relation').known)throw Error('missing relation');
 quiet(w);for(let id of ['conductance','growth','catalysis'])verify(w,id);prepare(w);if(!E.interact(w))throw Error('first victory');
 w=E.advance(w);quiet(w);for(let id of ['imprint','capacitor','stasis'])verify(w,id);prepare(w);if(!E.interact(w))throw Error('second victory');
 w=E.advance(w);quiet(w);for(let id of ['fracture','inertia'])verify(w,id);prepare(w);if(!E.coreStudy(w).complete||!E.restore(E.serialize(w)))throw Error('invalid source fixture');return E.serialize(w);
}
 return sourceFixture(dnaWorldDiagnostics.engine,globalThis.DNAMatter,globalThis.DNAWorld);
 });
 report.source=[];
 for(let renderer of ['webgl2','2d']){
  let sx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),sp=await sx.newPage();watch(sp);
  await sp.addInitScript(raw=>{if(!localStorage.getItem('dna-world-journal-v04'))localStorage.setItem('dna-world-journal-v04',raw);},sourceSave);
  await sp.goto(url);await sp.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing'&&dnaWorldDiagnostics.renderer()==='webgl2'&&dnaWorldDiagnostics.renderStats()?.models>0,{},{timeout:45000});
  if(renderer==='2d'){await sp.evaluate(()=>document.getElementById('viewBtn').click());await sp.waitForFunction(()=>dnaWorldDiagnostics.renderer()==='2d');}
  await sp.evaluate(()=>document.getElementById('memoryBtn').click());await sp.waitForFunction(()=>dnaWorldDiagnostics.mode()==='memory'&&document.getElementById('dialog').textContent.includes('7/7 understood'));
  let journal=await sp.evaluate(()=>dnaWorldDiagnostics.coreStudy());if(!journal.complete||journal.cores.some(q=>!q.proof.length))throw Error('seven-core journal missing evidence');
  await sp.locator('#dialog').getByText('Journey / seven core principles',{exact:true}).scrollIntoViewIfNeeded();await sp.screenshot({path:path.join(out,'seven-cores-'+renderer+'.png')});
  await sp.evaluate(()=>document.getElementById('memoryClose').click());await sp.keyboard.press('e');await sp.waitForFunction(()=>dnaWorldDiagnostics.mode()==='victory'&&dnaWorldDiagnostics.source().status==='ready',{},{timeout:15000});
  let before=await sp.evaluate(()=>{let w=dnaWorldDiagnostics.state();return {history:w.history,energy:w.p.energy,inventory:w.matter.inventory,genome:w.p.genome};});
  async function sourceClick(id){await sp.locator('#'+id).click();}
  await sourceClick('source-field');
  await sp.waitForFunction(()=>dnaWorldDiagnostics.mode()==='source-field'&&!!dnaWorldDiagnostics.sourceField()?.target);
  // Verify the desktop fold at desktop size before switching to portrait touch.
  const sourceTurnBeforeFold=await sp.evaluate(()=>dnaWorldDiagnostics.sourceField().turns);
  await sourceClick('field-fold');
  await sp.waitForFunction(()=>document.getElementById('field-details').hidden&&document.getElementById('field-fold').getAttribute('aria-expanded')==='false');
  if(await sp.evaluate(()=>dnaWorldDiagnostics.sourceField().turns)!==sourceTurnBeforeFold)throw Error('Source fold consumes material turn');
  if(!await sp.locator('#field-feedback').isVisible())throw Error('Source folded feedback not visible');
  await sp.locator('#stage').screenshot({path:path.join(out,'source-folded-'+renderer+'.png')});
  await sourceClick('field-fold');
  await sp.waitForFunction(()=>!document.getElementById('field-details').hidden&&document.getElementById('field-fold').getAttribute('aria-expanded')==='true');
  await sp.setViewportSize({width:390,height:844});
  await sourceClick('field-touch');
  await sp.waitForFunction(()=>dnaWorldDiagnostics.touchInput().enabled&&document.getElementById('field-wait').hidden&&document.getElementById('field-weapon-0').hidden&&!document.getElementById('touchControls').hidden);
  let compact=await sp.evaluate(()=>{let rect=id=>document.getElementById(id).getBoundingClientRect(),hud=rect('source-field-hud'),stage=rect('stage'),touch=rect('touchControls');return {inside:hud.left>=stage.left&&hud.right<=stage.right+1&&hud.bottom<=stage.bottom,clear:hud.bottom<=touch.top+1,buttonHeight:rect('field-touch').height,duplicate:!document.getElementById('field-wait').hidden,enabled:dnaWorldDiagnostics.touchInput().enabled};});
  if(!compact.inside||!compact.clear||compact.buttonHeight<44||compact.duplicate||!compact.enabled)throw Error('physical Source touch layout '+JSON.stringify(compact));
  await sp.locator('#stage').screenshot({path:path.join(out,'source-touch-'+renderer+'.png')});
  await sourceClick('field-touch');
  await sp.waitForFunction(()=>!dnaWorldDiagnostics.touchInput().enabled&&!document.getElementById('field-wait').hidden&&!document.getElementById('field-weapon-0').hidden);
  await sp.setViewportSize({width:1440,height:920});
  // Software GPU can spend >105 ms on one frame. Drive by observed simulation progress, never wall-clock key pulses.
  await sp.bringToFront();await sp.locator('#world').focus();
  await sp.waitForFunction(()=>document.activeElement?.id==='world'&&document.hasFocus());
  const directionKeys=[['d',1,0],['a',-1,0],['s',0,1],['w',0,-1]];
  let start=await sp.evaluate(()=>dnaWorldDiagnostics.sourceField());
  try{
   for(let n=0;n<48;n++){
    let s=await sp.evaluate(()=>dnaWorldDiagnostics.sourceField());if(s.target.distance<48)break;
    let dirs=await sp.evaluate(list=>list.map(([key,x,y])=>({key,...dnaWorldDiagnostics.sourceFieldVector(x,y)})),directionKeys);
    let dx=s.target.x-s.position.x,dy=s.target.y-s.position.y;
    let best=dirs.sort((a,b)=>(b.x*dx+b.y*dy)-(a.x*dx+a.y*dy))[0];
    await sp.keyboard.down(best.key);
    try{await sp.waitForFunction(distance=>{let f=dnaWorldDiagnostics.sourceField();return f?.target&&(f.target.distance<48||f.target.distance<=distance-10);},s.target.distance,{timeout:15000});}
    finally{await sp.keyboard.up(best.key);}
   }
   await sp.waitForFunction(()=>dnaWorldDiagnostics.sourceField().target.distance<60,null,{timeout:5000});
  }catch(err){
   let info=await sp.evaluate(()=>({mode:dnaWorldDiagnostics.mode(),renderer:dnaWorldDiagnostics.renderer(),field:dnaWorldDiagnostics.sourceField(),focus:document.hasFocus(),active:document.activeElement?.id}));
   await sp.screenshot({path:path.join(out,'failure-source-movement-'+renderer+'.png')});
   throw Error('source field movement '+JSON.stringify(info)+' '+err.message);
  }
  await sp.keyboard.press('j');await sp.waitForFunction(()=>dnaWorldDiagnostics.sourceField().turns===1,{},{timeout:10000});
  let physical=await sp.evaluate(()=>({field:dnaWorldDiagnostics.sourceField(),renderer:dnaWorldDiagnostics.renderer(),gl:dnaWorldDiagnostics.glError(),persisted:JSON.parse(localStorage.getItem('dna-world-journal-v04')).sourceTrace.length===1}));
  if(physical.renderer!==renderer||!physical.persisted||physical.field.reserve!==39||Math.hypot(physical.field.position.x-start.position.x,physical.field.position.y-start.position.y)<30||(renderer==='webgl2'&&physical.gl!==0))throw Error('physical source contact '+JSON.stringify(physical));
  await sp.locator('#stage').screenshot({path:path.join(out,'source-physical-'+renderer+'.png')});
  await sp.keyboard.press('Escape');await sp.waitForFunction(()=>dnaWorldDiagnostics.mode()==='victory'&&dnaWorldDiagnostics.source().turns===1);
  await sourceClick('source-restart');
  if(renderer==='webgl2'){
   for(let i=0;i<10;i++)await sourceClick('source-act-wait');
   if(await sp.evaluate(()=>dnaWorldDiagnostics.source().status)!=='failed')throw Error('source overload did not fail');
   await sp.locator('#source-panel').screenshot({path:path.join(out,'source-overload.png')});
   await sourceClick('source-begin');if(await sp.evaluate(()=>dnaWorldDiagnostics.source().reserve)!==42)throw Error('source retry reserve');
  }
  await sourceClick('source-act-3');
  if(await sp.evaluate(()=>dnaWorldDiagnostics.source().reserve)!==37)throw Error('wrong stimulus cost');
  await sourceClick('source-restart');
  if(await sp.evaluate(()=>{let s=dnaWorldDiagnostics.source();return s.reserve!==42||s.turns!==0;}))throw Error('active retry failed');
  await sourceClick('source-act-3');
  for(let a of ['1','1','3','3'])await sourceClick('source-act-'+a);
  let mid=await sp.evaluate(()=>dnaWorldDiagnostics.source());if(mid.phase!==2||mid.current.stored<=0)throw Error('charge storage not real '+JSON.stringify(mid));
  await sp.locator('#source-panel').screenshot({path:path.join(out,'source-charge-'+renderer+'.png')});await sp.reload();
  await sp.waitForFunction(()=>dnaWorldDiagnostics.mode()==='victory'&&dnaWorldDiagnostics.source().phase===2);
  let restored=await sp.evaluate(()=>dnaWorldDiagnostics.source());if(JSON.stringify(mid)!==JSON.stringify(restored))throw Error('source partial reload differs');
  if(renderer==='2d'&&await sp.evaluate(()=>dnaWorldDiagnostics.renderer())!=='2d')await sp.evaluate(()=>document.getElementById('viewBtn').click());
  for(let a of ['3','3','3'])await sourceClick('source-act-'+a);
  let final=await sp.evaluate(()=>{let D=dnaWorldDiagnostics,w=D.state();return {source:D.source(),history:w.history,energy:w.p.energy,inventory:w.matter.inventory,genome:w.p.genome,legacy:D.legacy(),valid:!!D.engine.restore(localStorage.getItem('dna-world-journal-v04')),gl:D.glError(),renderer:D.renderer()};});
  if(final.source.status!=='resolved'||!final.source.results.includes('conductance')||!final.valid||!final.legacy.closed||JSON.stringify({history:final.history,energy:final.energy,inventory:final.inventory,genome:final.genome})!==JSON.stringify(before)||final.renderer!==renderer||(renderer==='webgl2'&&final.gl!==0))throw Error('source result '+JSON.stringify(final));
  await sp.locator('#source-panel').screenshot({path:path.join(out,'source-resolved-'+renderer+'.png')});await sp.reload();await sp.waitForFunction(()=>dnaWorldDiagnostics.source().status==='resolved');
  if(await sp.locator('[id^="source-act-"]').count()||await sp.locator('#source-begin').count()||await sp.locator('#source-restart').count())throw Error('resolved source can be rewritten');
  report.source.push({renderer,principles:journal.count,phase:final.source.phase,results:final.source.results,reserve:final.source.reserve,overload:renderer==='webgl2',physicalContact:true,persisted:true});await sx.close();
 }


 // Infinity uses independent storage; actual controls, reload, replay and next-stage navigation.
 report.infinity=[];report.desktopLayout=[];
 for(const renderer of ["2d","webgl2"]){
  const ix=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1});
  const ip=await ix.newPage();watch(ip);
  await ip.goto(url);await ip.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
  await ip.locator("#begin").click();await ip.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing");
  if(renderer==="2d"&&await ip.evaluate(()=>dnaWorldDiagnostics.renderer())!=="2d")await ip.locator("#viewBtn").click();
  // Mid-size desktop must show the complete action rail without clipping.
  for(const width of [1120,1440]){
    await ip.setViewportSize({width,height:740});
    const rail=await ip.evaluate(()=>{
      const el=document.querySelector("header .top-actions"),r=el.getBoundingClientRect();
      return {clipped:[...el.children].filter(n=>{const b=n.getBoundingClientRect();return b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1;}).map(n=>n.id||n.textContent),horizontal:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight};
    });
    if(rail.clipped.length||rail.horizontal>1||rail.vertical>1)throw Error("desktop rail "+width+" "+JSON.stringify(rail));
    // A populated contextual hint must sit above all ability tiles, not overlap their wrapped rows.
    const hud=await ip.evaluate(()=>{
      const hint=document.getElementById("interaction"),strip=document.querySelector(".hud-bottom"),stage=document.getElementById("stage"),previous=hint.textContent;
      try{
        hint.textContent="E · Restore sanctuary | G · Share energy (12 EN)";
        const a=hint.getBoundingClientRect(),b=strip.getBoundingClientRect(),s=stage.getBoundingClientRect();
        return {gap:b.top-a.bottom,tiles:strip.children.length,inside:a.left>=s.left&&a.right<=s.right&&a.top>=s.top&&b.left>=s.left&&b.right<=s.right&&b.bottom<=s.bottom,visible:a.height>0&&b.height>0};
      }finally{hint.textContent=previous;}
    });
    if(!hud.visible||!hud.inside||hud.tiles!==12||hud.gap<4)throw Error("desktop HUD stack "+width+" "+JSON.stringify(hud));
    report.desktopLayout.push({renderer,width,height:740,rail,hud});
    await ip.screenshot({path:path.join(out,"desktop-rail-hud-"+renderer+"-"+width+".png")});
  }
  await ip.setViewportSize({width:1440,height:920});
  // Autosave runs during play; normal feedback must not move adjacent actions.
  const stableRail=await ip.evaluate(()=>{
    const save=document.getElementById("save"),target=document.getElementById("infinityMenu"),previous=save.textContent;
    try{
      const sample=text=>{save.textContent=text;const r=target.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,saveWidth:save.getBoundingClientRect().width};};
      return {normal:sample("Save"),saved:sample("Saved")};
    }finally{save.textContent=previous;}
  });
  if(JSON.stringify(stableRail.normal)!==JSON.stringify(stableRail.saved))throw Error("autosave moves action rail "+JSON.stringify(stableRail));
  await ip.locator("#infinityMenu").click();
  await ip.locator("#infinitySeed").fill("4294967295");await ip.locator("#infinityBegin").click();
  await ip.waitForFunction(()=>dnaWorldDiagnostics.state()?.infinity?.stage===1&&dnaWorldDiagnostics.mode()==="playing");
  const original=await ip.evaluate(()=>({campaign:localStorage.getItem("dna-world-journal-v04"),stage:dnaWorldDiagnostics.state().infinity,seed:dnaWorldDiagnostics.state().seed}));
  if(!original.campaign||original.stage.baseSeed!==4294967295)throw Error("Infinity did not isolate campaign");
  await ip.reload();await ip.waitForFunction(()=>dnaWorldDiagnostics.state()?.infinity?.stage===1);
  await ip.locator("#campaignMode").click();await ip.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing"&&!dnaWorldDiagnostics.state()?.infinity);
  await ip.locator("#infinityMenu").click();await ip.locator("#infinityResume").click();await ip.waitForFunction(()=>dnaWorldDiagnostics.state()?.infinity?.stage===1);
  const won=await ip.evaluate(()=>{let D=dnaWorldDiagnostics,E=D.engine,w=E.restore(localStorage.getItem("dna-world-infinity-v01"));for(let r of w.relays){w.p.x=r.x;w.p.y=r.y;w.p.energy=100;E.interact(w);}E.hit(w,w.enemies[6],99999);if(w.status!=="victory")throw Error("Infinity terminal fixture");let raw=E.serialize(w);if(!E.restore(raw))throw Error("Infinity terminal restore");return {campaign:localStorage.getItem("dna-world-journal-v04"),raw};});
  async function terminalFixture(marker){await ip.addInitScript(({marker,raw})=>{if(!sessionStorage.getItem(marker)){localStorage.setItem("dna-world-infinity-v01",raw);sessionStorage.setItem(marker,"1");}},{marker,raw:won.raw});await ip.reload();await ip.waitForFunction(()=>dnaWorldDiagnostics.mode()==="victory"&&!!document.getElementById("infinityNext"));}
  await terminalFixture("infinity-fixture-first");
  if(await ip.locator("#nextRegion").count())throw Error("Campaign advancement in Infinity");
  await ip.locator("#infinityRetry").click();await ip.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing"&&dnaWorldDiagnostics.state().infinity.stage===1);
  if(await ip.evaluate(seed=>dnaWorldDiagnostics.state().seed!==seed,original.seed))throw Error("Infinity replay seed changed");
  await terminalFixture("infinity-fixture-second");
  await ip.locator("#infinityNext").click();await ip.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing"&&dnaWorldDiagnostics.state().infinity.stage===2);
  if(renderer==="2d"&&await ip.evaluate(()=>dnaWorldDiagnostics.renderer())!=="2d")await ip.locator("#viewBtn").click();
  let result=await ip.evaluate(campaign=>({isolated:localStorage.getItem("dna-world-journal-v04")===campaign,stage:dnaWorldDiagnostics.state().infinity.stage,valid:!!dnaWorldDiagnostics.engine.restore(localStorage.getItem("dna-world-infinity-v01")),renderer:dnaWorldDiagnostics.renderer(),gl:dnaWorldDiagnostics.glError()}),won.campaign);
  if(!result.isolated||!result.valid||result.renderer!==renderer||(renderer==="webgl2"&&result.gl!==0))throw Error("Infinity isolation "+JSON.stringify(result));
  await ip.screenshot({path:path.join(out,"infinity-"+renderer+".png")});report.infinity.push(result);await ix.close();
 }

 await init.close();if(report.errors.length)throw Error(JSON.stringify(report.errors));report.passed=true;console.log(JSON.stringify(report));
 }catch(e){report.passed=false;report.failure=String(e);process.exitCode=1;console.error(e);}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));}})();
