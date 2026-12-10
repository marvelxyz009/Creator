// Dedicated routine QA: actual feeding reports in the bundled engine and HUD in both renderers.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-routines');fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(root,'play.html'));let server,browser;
(async()=>{let report={errors:[],trials:[]};try{
 server=http.createServer((req,res)=>{if(req.url==='/play.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);}else{res.writeHead(204);res.end();}});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});let url='http://127.0.0.1:'+server.address().port+'/play.html';
 const args=['--enable-unsafe-swiftshader'];if(process.env.DNA_SOFTWARE_GPU==='1')args.push('--use-gl=angle','--use-angle=swiftshader');
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 let init=await browser.newPage();await init.goto(url);await init.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let fixture=await init.evaluate(()=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b]=fa.filter(e=>e.eco.role==='grazer'),patch=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===patch.id);
 for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
 for(let p of w.ecology.patches){p.amount=0;p.regen=0;}patch.amount=patch.capacity;
 w.p.x=w.p.y=55;
 for(let i=1;i<=17;i++){a.x=node.x;a.y=node.y;a.eco.homePatch=patch.id;a.eco.reserve=[1,9,17].includes(i)?30:95;b.x=node.x+70;b.y=node.y;b.eco.reserve=95;w.ecology.accumulator=.49;E.step(w,{},1/60);}
 if(b.eco.routine?.count!==3||b.eco.routine.patch!==patch.id||b.eco.learning?.food)throw Error('actual reports did not establish a social routine '+JSON.stringify(b.eco.routine));
 for(let e of fa){e.x=1350;e.y=800;e.eco.reserve=95;}b.x=600;b.y=450;w.p.x=620;w.p.y=450;w.p.altitude=0;
 let raw=E.serialize(w);if(!E.restore(raw))throw Error('routine fixture cannot restore');return {raw,key:w.region.id+':'+b.id,patch:patch.id};});
 await init.close();report.fixture={key:fixture.key,patch:fixture.patch};
 for(let renderer of ['2d','webgl2']){let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.addInitScript(save=>localStorage.setItem('dna-world-journal-v04',save),fixture.raw);
 await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
 if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
 await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
 await page.waitForFunction(()=>document.getElementById('ecoNearby').textContent.includes('learned feeding routine')&&document.getElementById('ecoCounts').textContent.includes('Learned routines'),{}, {timeout:20000});
 let result=await page.evaluate(key=>{let D=dnaWorldDiagnostics,choice=document.getElementById('speciesChoice');choice.value=key;choice.dispatchEvent(new Event('change'));return {renderer:D.renderer(),learners:D.society().routineLearners,detail:document.getElementById('speciesDetail').textContent,gl:D.glError()};},fixture.key);
 if(result.learners<1||!result.detail.includes('Learned feeding routine')||!result.detail.includes('3 reports')||renderer==='webgl2'&&result.gl!==0)throw Error('routine HUD '+JSON.stringify(result));
 await page.screenshot({path:path.join(out,renderer+'.png')});report.trials.push(result);await ctx.close();}

 let restInit=await browser.newPage();await restInit.goto(url);await restInit.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let restFixture=await restInit.evaluate(()=>{let E=dnaWorldDiagnostics.engine,w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),a=[1000,1001,1004,1007].map(id=>fa.find(e=>e.id===id)),p=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===p.id);
for(let e of fa){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.altitude=0;delete e.eco.waterHome;}
p.amount=p.capacity;w.p.x=w.p.y=55;w.clock=72;
for(let [i,e] of a.entries()){e.x=node.x+[-25,25,-23,23][i];e.y=node.y+[-40,-40,-38,-38][i];e.eco.homePatch=101;e.eco.routine={version:1,patch:p.id,source:w.region.id+':'+a[(i+1)%4].id,count:3,tick:0};}
w.ecology.accumulator=.49;E.step(w,{},1/60);let intents=a.map(e=>({...e.eco.intent}));if(!intents.every(i=>i.socialRest))throw Error('night rest not planned '+JSON.stringify(intents));
let min=Infinity;for(let i=0;i<intents.length;i++)for(let j=i+1;j<intents.length;j++)min=Math.min(min,Math.hypot(intents[i].x-intents[j].x,intents[i].y-intents[j].y));if(min<48-1e-6)throw Error('overlapping rest slots '+min);
let before=a.map(e=>Math.hypot(e.x-e.eco.intent.x,e.y-e.eco.intent.y));for(let k=0;k<12;k++)E.step(w,{},1/60);let after=a.map(e=>Math.hypot(e.x-e.eco.intent.x,e.y-e.eco.intent.y));
if(!after.some((d,i)=>d<before[i]-.1)||!after.every((d,i)=>d<=before[i]+.1))throw Error('rest movement '+JSON.stringify({before,after}));
w.p.x=a[0].x+20;w.p.y=a[0].y;w.p.altitude=0;let raw=E.serialize(w);if(!E.restore(raw))throw Error('night rest fixture cannot restore');return {raw,min,before,after};});
 await restInit.close();report.rest={min:restFixture.min,before:restFixture.before,after:restFixture.after,trials:[]};
 for(let renderer of ['2d','webgl2']){let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.addInitScript(save=>localStorage.setItem('dna-world-journal-v04',save),restFixture.raw);await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
 if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
 await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
 await page.waitForFunction(()=>dnaWorldDiagnostics.society().routineResters>=2&&document.getElementById('ecoCounts').textContent.includes('Resting together')&&document.getElementById('ecoNearby').textContent.includes('shared night rest'),{}, {timeout:20000});
 let result=await page.evaluate(()=>({renderer:dnaWorldDiagnostics.renderer(),resters:dnaWorldDiagnostics.society().routineResters,nearby:document.getElementById('ecoNearby').textContent,gl:dnaWorldDiagnostics.glError()}));if(renderer==='webgl2'&&result.gl!==0)throw Error('night rest GL error');await page.screenshot({path:path.join(out,'rest-'+renderer+'.png')});report.rest.trials.push(result);await ctx.close();}

 // C1/C2 QA: exercise actual bundled engine with controlled geometry, then load saves into both renderers.
 let communityInit=await browser.newPage();await communityInit.goto(url);await communityInit.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let community=await communityInit.evaluate(()=>{
 let E=dnaWorldDiagnostics.engine;
 
 function actualCommunityAid(control=false,mode='normal'){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b]=[1000,1001].map(id=>fa.find(e=>e.id===id)),p=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===p.id);
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.eco.homePatch=102;delete e.eco.waterHome;}
  for(let q of w.ecology.patches){q.amount=0;q.regen=0;}
  for(let [i,e] of [a,b].entries()){e.x=node.x+10+i*12;e.y=node.y-20;e.eco.homePatch=p.id;e.eco.reserve=e===b?25:85;e.eco.routine={version:1,patch:p.id,source:w.region.id+':'+(e===a?b:a).id,count:3,tick:0};}
  if(control)delete a.eco.routine;
  if(mode==='fed'){p.amount=p.capacity;b.eco.reserve=41;}
  if(mode==='escape'){let h=fa.find(e=>e.eco.role==='hunter');h.x=b.x+120;h.y=b.y;h.eco.reserve=40;}
  w.p.x=w.p.y=55;w.ecology.accumulator=.49;E.step(w,{},1/60);
  return {w,a,b};
 }

 let aid=actualCommunityAid(),control=actualCommunityAid(true),fed=actualCommunityAid(false,'fed'),escape=actualCommunityAid(false,'escape');
 let delta=control.a.eco.reserve-aid.a.eco.reserve,received=aid.b.eco.reserve-control.b.eco.reserve;
 if(Math.abs(delta-3)>1e-6||Math.abs(received-3)>1e-6||aid.w.ecology.communityTransfers!==1||(control.w.ecology.communityTransfers||0)!==0||!aid.w.effects.some(f=>f.kind==='ecoCare')||fed.b.eco.reserve<42||(fed.w.ecology.communityTransfers||0)!==0||escape.b.eco.intent.kind!=='flee'||(escape.w.ecology.communityTransfers||0)!==0)throw Error('community aid fixture '+JSON.stringify({delta,received,fed:fed.b.eco.reserve,escape:escape.b.eco.intent}));
 let w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b,v]=[1000,1001,1004].map(id=>fa.find(e=>e.id===id)),[p,q,z]=w.ecology.patches,nd=w.matter.nodes.find(n=>n.id===p.id),alt=w.matter.nodes.find(n=>n.id===q.id);
 for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.eco.homePatch=z.id;delete e.eco.waterHome;}
 for(let r of w.ecology.patches){r.amount=0;r.regen=0;}p.amount=p.capacity*.35;q.amount=Math.min(q.capacity,p.amount);
 for(let [i,e] of [a,b].entries()){e.x=nd.x+10+i*22;e.y=nd.y-35;e.eco.homePatch=p.id;e.eco.routine={version:1,patch:p.id,source:w.region.id+':'+(e===a?b:a).id,count:3,tick:0};}
 v.x=nd.x-12;v.y=nd.y;v.eco.homePatch=p.id;v.eco.reserve=65;w.p.x=w.p.y=55;
 let before=Math.hypot(v.x-alt.x,v.y-alt.y),amount=p.amount;w.ecology.accumulator=.49;E.step(w,{},1/60);
 if(v.eco.intent.territoryYield!==p.id||v.eco.intent.target!==q.id)throw Error('territory intent '+JSON.stringify(v.eco.intent));
 for(let i=0;i<12;i++)E.step(w,{},1/60);
 let after=Math.hypot(v.x-alt.x,v.y-alt.y);
 if(!(after<before)||p.amount!==amount)throw Error('territory motion '+JSON.stringify({before,after,amount,remaining:p.amount}));
 w.p.x=v.x-20;w.p.y=v.y;aid.w.p.x=aid.a.x-20;aid.w.p.y=aid.a.y;
 let territoryRaw=E.serialize(w),aidRaw=E.serialize(aid.w);
 if(!E.restore(territoryRaw)||!E.restore(aidRaw))throw Error('community save invalid');
 return {territoryRaw,aidRaw,before,after,delta,received};});
 await communityInit.close();report.community={before:community.before,after:community.after,delta:community.delta,received:community.received,trials:[]};
 for(let renderer of ['2d','webgl2'])for(let kind of ['territory','aid']){
  let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.addInitScript(save=>{localStorage.setItem('dna-world-journal-v04',save);const raf=window.requestAnimationFrame.bind(window);let t;window.requestAnimationFrame=cb=>raf(ts=>{if(t===undefined)t=ts+250;cb(t);});},kind==='territory'?community.territoryRaw:community.aidRaw);
  await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
  await page.waitForFunction(k=>{let s=dnaWorldDiagnostics.society(),hud=document.getElementById('ecoCounts').textContent;return k==='territory'?s.territoryYielders>0&&hud.includes('Yielding territory')&&document.getElementById('ecoNearby').textContent.includes('yielding feeding territory'):s.communityTransfers===1&&hud.includes('Community aid');},kind,{timeout:20000});
  if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
  await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
  let result=await page.evaluate(()=>({renderer:dnaWorldDiagnostics.renderer(),society:dnaWorldDiagnostics.society(),nearby:document.getElementById('ecoNearby').textContent,gl:dnaWorldDiagnostics.glError()}));
  if(renderer==='webgl2'&&result.gl!==0)throw Error('community GL error');
  await page.screenshot({path:path.join(out,kind+'-'+renderer+'.png')});report.community.trials.push({kind,...result});await ctx.close();
 }


 // C3: actual bundled-engine display, finite cost and the saved HUD in each renderer.
 let boundaryInit=await browser.newPage();await boundaryInit.goto(url);await boundaryInit.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let boundary=await boundaryInit.evaluate(()=>{

 function actualBoundary(E,blocked=false){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b,v]=[1000,1001,1004].map(id=>fa.find(e=>e.id===id)),[p,q,z]=w.ecology.patches,nd=w.matter.nodes.find(n=>n.id===p.id),alt=w.matter.nodes.find(n=>n.id===q.id);
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.eco.homePatch=z.id;delete e.eco.waterHome;}
  for(let r of w.ecology.patches){r.amount=0;r.regen=0;}p.amount=p.capacity*.35;q.amount=Math.min(q.capacity,p.amount);
  for(let [i,e] of [a,b].entries()){e.x=nd.x+10+i*22;e.y=nd.y-35;e.eco.homePatch=p.id;e.eco.routine={version:1,patch:p.id,source:w.region.id+':'+(e===a?b:a).id,count:3,tick:0};}
  v.x=nd.x-12;v.y=nd.y;v.eco.homePatch=z.id;v.eco.reserve=65;v.eco.routine={version:1,patch:z.id,source:w.region.id+':'+a.id,count:3,tick:0};
  let zn=w.matter.nodes.find(n=>n.id===z.id);zn.x=v.x-60;zn.y=v.y;
  if(blocked)a.eco.feedCD=b.eco.feedCD=2;
  w.p.x=w.p.y=55;w.ecology.accumulator=.49;let before=Math.hypot(v.x-alt.x,v.y-alt.y);
  E.step(w,{},1/60);
  let actor=[a,b].find(e=>e.eco.intent.territoryDisplay===v.id);
  return {w,a,b,v,p,q,alt,actor,before};
 }

  let E=dnaWorldDiagnostics.engine,d=actualBoundary(E),c=actualBoundary(E,true);
  if(!d.actor||d.w.ecology.territorialDisplays!==1||(c.w.ecology.territorialDisplays||0)!==0)throw Error('boundary arbitration '+JSON.stringify(d.v.eco.intent));
  let ring=d.w.effects.find(f=>f.kind==='factionSupport'&&f.color==='#e9b878'&&f.r===32);
  let cost=c.w.enemies.find(e=>e.id===d.actor.id).eco.reserve-d.actor.eco.reserve,after=Math.hypot(d.v.x-d.alt.x,d.v.y-d.alt.y);
  if(!ring||Math.abs(cost-1)>1e-6||!(after<d.before)||d.v.hp!==c.v.hp||d.v.eco.hostile!==c.v.eco.hostile)throw Error('boundary motion/cost/effect '+JSON.stringify({cost,after,before:d.before,ring}));
  d.w.p.x=d.actor.x-12;d.w.p.y=d.actor.y;d.w.p.altitude=0;
  let raw=E.serialize(d.w),restored=E.restore(raw);
  if(!restored||restored.ecology.territorialDisplays!==1||restored.enemies.find(e=>e.id===d.actor.id).eco.intent.territoryDisplay!==d.v.id)throw Error('boundary save invalid');
  return {raw,cost,before:d.before,after,ring: ring.kind};});
 await boundaryInit.close();report.boundary={cost:boundary.cost,before:boundary.before,after:boundary.after,ring:boundary.ring,trials:[]};
 for(let renderer of ['2d','webgl2']){
  let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.addInitScript(save=>{localStorage.setItem('dna-world-journal-v04',save);const raf=window.requestAnimationFrame.bind(window);let t;window.requestAnimationFrame=cb=>raf(ts=>{if(t===undefined)t=ts+250;cb(t);});},boundary.raw);
  await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
  await page.waitForFunction(()=>dnaWorldDiagnostics.society().territoryDisplayers===1&&document.getElementById('ecoCounts').textContent.includes('Boundary displays')&&document.getElementById('ecoNearby').textContent.includes('nonlethal boundary display'),{}, {timeout:20000});
  if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
  await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
  let result=await page.evaluate(()=>({renderer:dnaWorldDiagnostics.renderer(),society:dnaWorldDiagnostics.society(),nearby:document.getElementById('ecoNearby').textContent,gl:dnaWorldDiagnostics.glError()}));
  if(renderer==='webgl2'&&result.gl!==0)throw Error('boundary GL error');
  await page.screenshot({path:path.join(out,'boundary-'+renderer+'.png')});report.boundary.trials.push(result);await ctx.close();
 }

 // D1: actual witnessed hits, cautious movement, and saved witness provenance in both renderers.
 let relationInit=await browser.newPage();await relationInit.goto(url);await relationInit.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let relation=await relationInit.evaluate(()=>{
  let E=dnaWorldDiagnostics.engine,w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b,d]=[1000,1001,1004].map(id=>fa.find(e=>e.id===id)),p=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===p.id);
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
  for(let q of w.ecology.patches)q.regen=0;
  for(let [i,e] of [a,b,d].entries()){e.x=node.x+20+i*18;e.y=node.y;e.eco.homePatch=p.id;e.eco.age=25;e.eco.moveCD=18;e.eco.routine={version:1,patch:p.id,count:3,tick:0,source:'stilldunes:1007'};e.eco.hostile=0;}
  w.p.x=a.x-25;w.p.y=a.y;w.p.altitude=0;w.p.energy=100;
  E.hit(w,a,10,false,'impact');w.ecology.ticks=8;E.hit(w,a,10,false,'impact');
  if(b.eco.communityRelation?.score!==-30||b.eco.communityRelation.harms!==2||b.eco.learning)throw Error('witness evidence mismatch');
  delete b.eco.signals;b.eco.reserve=96;b.eco.hostile=0;w.ecology.accumulator=.49;let before=E.dist(b,w.p);E.step(w,{},1/60);let after=E.dist(b,w.p);
  if(!b.eco.intent.communityCaution||!(after>before))throw Error('witness caution motion '+JSON.stringify({before,after,intent:b.eco.intent}));
  for(let e of fa)if(e!==b){e.x=1350;e.y=800;}
  w.p.x=b.x+18;w.p.y=b.y;let raw=E.serialize(w),r=E.restore(raw);
  if(!r||r.enemies.find(e=>e.id===b.id).eco.communityRelation.score!==-30)throw Error('witness save invalid');
  return {raw,key:w.region.id+':'+b.id,before,after};});
 await relationInit.close();report.relation={before:relation.before,after:relation.after,trials:[]};
 for(let renderer of ['2d','webgl2']){
  let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.addInitScript(save=>{localStorage.setItem('dna-world-journal-v04',save);const raf=window.requestAnimationFrame.bind(window);let t;window.requestAnimationFrame=cb=>raf(ts=>{if(t===undefined)t=ts+250;cb(t);});},relation.raw);
  await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
  await page.waitForFunction(()=>dnaWorldDiagnostics.society().communityCautious>=1&&document.getElementById('ecoCounts').textContent.includes('Community witnesses')&&document.getElementById('ecoNearby').textContent.includes('witnessed reputation -30'),{}, {timeout:20000});
  if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
  await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
  let result=await page.evaluate(key=>{let D=dnaWorldDiagnostics,choice=document.getElementById('speciesChoice');choice.value=key;choice.dispatchEvent(new Event('change'));return {renderer:D.renderer(),society:D.society(),nearby:document.getElementById('ecoNearby').textContent,detail:document.getElementById('speciesDetail').textContent,gl:D.glError()};},relation.key);
  if(!result.detail.includes('Witnessed community reputation -30')||!result.detail.includes('2 harmful actions')||renderer==='webgl2'&&result.gl!==0)throw Error('witness HUD '+JSON.stringify(result));
  await page.screenshot({path:path.join(out,'relation-'+renderer+'.png')});report.relation.trials.push(result);await ctx.close();
 }


 // D2a: earned goodwill, conserved transfer and saved HUD in both renderers.
 let goodwillInit=await browser.newPage();await goodwillInit.goto(url);await goodwillInit.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let goodwill=await goodwillInit.evaluate(()=>{let E=dnaWorldDiagnostics.engine;
 let C={living:w=>w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden')},ok=(v,m)=>{if(!v)throw Error(m);};
   function relationFixture(){
   let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),[a,b,d]=fa.filter(x=>x.eco.role==='grazer'),p=w.ecology.patches[0],node=w.matter.nodes.find(x=>x.id===p.id);
   for(let x of fa){x.x=1350;x.y=800;x.altitude=0;x.eco.reserve=95;x.eco.birthCD=1000;delete x.eco.waterHome;}
   for(let q of w.ecology.patches)q.regen=0;
   for(let [i,x] of [a,b,d].entries()){x.x=node.x+20+i*18;x.y=node.y;x.eco.homePatch=p.id;x.eco.age=25;x.eco.routine={version:1,patch:p.id,count:3,tick:0,source:'stilldunes:1007'};x.eco.hostile=0;}
   w.p.x=a.x-25;w.p.y=a.y;w.p.altitude=0;w.p.energy=100;a.eco.reserve=60;a.eco.trust=0;
   return {w,a,b,d,p};
  }

   function resetLocal(x){
   let node=x.w.matter.nodes.find(n=>n.id===x.p.id);
   for(let [i,e] of [x.a,x.b,x.d].entries()){e.x=node.x+20+i*18;e.y=node.y;e.eco.moveCD=18;e.eco.reserve=i===0?78:95;}
   x.w.p.x=x.a.x-25;x.w.p.y=x.a.y;x.w.p.energy=100;
  }
  function advanceTo(x,t){while(x.w.ecology.ticks<t){resetLocal(x);x.w.ecology.accumulator=.49;E.step(x.w,{},1/60);}resetLocal(x);}
  function giftAt(x,t){
   advanceTo(x,t);x.a.eco.giftCD=0;x.a.eco.reserve=60;x.a.eco.donated=true;
   ok(E.offerEnergy(x.w),'actual public gift at '+t);
  }

   function goodwill(){
   let x=relationFixture();for(let t of [0,8,16])giftAt(x,t);
   x.w.p.x=x.b.x-5;x.w.p.y=x.b.y;x.w.p.energy=25;x.w.ecology.accumulator=.49;
   return x;
  }
  function aidStep(x){E.step(x.w,{},1/60);return x.w.enemies.filter(e=>e.eco?.intent?.communityPlayerAid);}

 let x=goodwill(),baseline=JSON.parse(JSON.stringify(x.w));for(let e of baseline.enemies)if(e.eco)delete e.eco.communityRelation;
 let donors=aidStep(x);E.step(baseline,{},1/60);
 let d=donors[0],other=d&&baseline.enemies.find(e=>e.id===d.id),cost=other&&other.eco.reserve-d.eco.reserve,gain=x.w.p.energy-baseline.p.energy;
 if(donors.length!==1||x.w.ecology.communityPlayerTransfers!==1||Math.abs(cost-3)>1e-6||Math.abs(gain-3)>1e-6||!x.w.effects.some(f=>f.kind==='ecoCare'))throw Error('goodwill conservation/effect '+JSON.stringify({cost,gain,donors:donors.length}));
 let blocked=goodwill();blocked.w.p.x=blocked.b.x-30;blocked.w.p.y=blocked.b.y;blocked.w.region={...blocked.w.region,obstacles:[{x:blocked.b.x-15,y:blocked.b.y,r:8,height:60}]};
 if(E.clearShot(blocked.w,blocked.b,blocked.w.p)||E.clearShot(blocked.w,blocked.d,blocked.w.p)||aidStep(blocked).length||blocked.w.ecology.communityPlayerTransfers)throw Error('goodwill cover control');
 x.w.p.x=d.x-5;x.w.p.y=d.y;
 let raw=E.serialize(x.w),restored=E.restore(raw);
 if(!restored||restored.ecology.communityPlayerTransfers!==1||!restored.enemies.find(e=>e.id===d.id).eco.intent.communityPlayerAid)throw Error('goodwill save invalid');
 return {raw,cost,gain,key:x.w.region.id+':'+d.id};
});
 await goodwillInit.close();report.goodwill={cost:goodwill.cost,gain:goodwill.gain,trials:[]};
 for(let renderer of ['2d','webgl2']){
  let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.addInitScript(save=>{localStorage.setItem('dna-world-journal-v04',save);const raf=window.requestAnimationFrame.bind(window);let t;window.requestAnimationFrame=cb=>raf(ts=>{if(t===undefined)t=ts+250;cb(t);});},goodwill.raw);
  await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
  await page.waitForFunction(()=>dnaWorldDiagnostics.society().communityPlayerTransfers===1&&document.getElementById('ecoCounts').textContent.includes('Community gifts to you')&&document.getElementById('ecoNearby').textContent.includes('sharing energy with you'),{}, {timeout:20000});
  if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
  await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
  let result=await page.evaluate(()=>({renderer:dnaWorldDiagnostics.renderer(),transfers:dnaWorldDiagnostics.society().communityPlayerTransfers,nearby:document.getElementById('ecoNearby').textContent,gl:dnaWorldDiagnostics.glError()}));
  if(renderer==='webgl2'&&result.gl!==0)throw Error('goodwill GL error');
  await page.screenshot({path:path.join(out,'goodwill-'+renderer+'.png')});report.goodwill.trials.push(result);await ctx.close();
 }


 // D2b: actual birth/feeding scheduler, witnessed evidence and adult movement, both HUD states.
 let generationInit=await browser.newPage();await generationInit.goto(url);await generationInit.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let generation=await generationInit.evaluate(()=>{function d2bFixture(E,C,V,ok){
 let w=E.create(73201,0,'adaptive','stilldunes'),[a,b,c]=[1000,1001,1004].map(id=>w.enemies.find(e=>e.id===id)),patch=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===patch.id);
 const resetFar=()=>{for(let e of C.living(w)){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.moveCD=18;e.eco.migrationTarget=null;delete e.eco.waterHome;}w.p.x=w.p.y=55;};
 const visible=(a,b)=>E.clearShot(w,a,b);
 const step=()=>{w.clock+=.5;C.tick(w,.5,V,{effect(){},hurtPlayer(){},observeThreat:visible,naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});};
 resetFar();for(let [i,e] of [a,b].entries()){e.x=300+i*65;e.y=750;e.eco.age=30;e.eco.birthCD=0;}
 for(let i=0;i<4;i++)step();
 let child=C.living(w).find(e=>e.eco.parents.includes(a.id));ok(child&&child.eco.parents.includes(b.id)&&C.juvenile(child),'D2b actual birth');
 resetFar();for(let p of w.ecology.patches){p.amount=0;p.regen=0;}patch.amount=patch.capacity;
 const position=()=>{a.x=node.x;a.y=node.y;child.x=node.x+40;child.y=node.y;a.eco.homePatch=child.eco.homePatch=patch.id;w.p.x=node.x-20;w.p.y=node.y;w.p.altitude=0;};
 position();a.eco.routine={version:1,patch:patch.id,source:C.individualKey(w,b),count:3,tick:w.ecology.ticks};
 function gift(e){e.eco.reserve=60;e.eco.giftCD=0;w.p.energy=100;return C.feed(w,e,visible);}
 ok(gift(a)&&!child.eco.communityRelation,'unlearned child cannot acquire reputation');
 w.p.x=w.p.y=55;
 for(let i=1;i<=17;i++){position();w.p.x=w.p.y=55;a.eco.reserve=[1,9,17].includes(i)?30:95;child.eco.reserve=95;step();}
 position();ok(C.routineStatus(w,child)?.established&&C.routineStatus(w,child).method==='parent'&&C.juvenile(child),'actual visible feeding establishes juvenile routine');
 c.x=node.x+22;c.y=node.y+22;c.eco.homePatch=patch.id;c.eco.age=30;c.eco.routine={version:1,patch:patch.id,source:C.individualKey(w,b),count:3,tick:w.ecology.ticks};
 ok(gift(c)&&!child.eco.communityRelation,'unrelated adult benefit does not teach juvenile reputation');
 c.x=1350;c.y=800;
 let region=w.region;w.region={...region,obstacles:[{x:node.x+20,y:node.y,r:8,height:60}]};
 ok(!visible(child,a)&&!visible(child,w.p)&&gift(a)&&!child.eco.communityRelation,'real physical cover prevents juvenile observation');w.region=region;
 ok(visible(child,a)&&visible(child,w.p)&&gift(a),'visible parent benefit');
 ok(C.relationEvidence(w,child)?.score===8&&!C.relationStatus(w,child),'juvenile evidence inactive');
 ok(gift(a)&&C.relationEvidence(w,child)?.gifts===1,'juvenile witness cooldown');
 E.hit(w,a,10,false,'impact');
 ok(C.relationEvidence(w,child)?.score===-7,'first harm observed');
 for(let i=0;i<8;i++){position();w.p.x=w.p.y=55;for(let e of [a,child])e.eco.reserve=95;step();}
 position();ok(C.juvenile(child),'still juvenile at second spaced harm');
 E.hit(w,a,10,false,'impact');ok(C.relationEvidence(w,child)?.score===-22&&C.relationEvidence(w,child)?.juvenileHarms===2&&!C.relationStatus(w,child),'second harm creates negative inactive evidence');
 for(let e of C.living(w))if(e!==child){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;}
 w.p.x=child.x+18;w.p.y=child.y;
 let juvenileRaw=E.serialize(w),key=C.individualKey(w,child),saved=E.restore(juvenileRaw);
 ok(saved&&C.relationEvidence(saved,saved.enemies.find(e=>e.id===child.id))?.active===false,'juvenile snapshot roundtrip');
 resetFar();while(child.eco.age<18)step();
 child.x=node.x+40;child.y=node.y;child.eco.homePatch=patch.id;child.eco.migrationTarget=null;child.eco.reserve=96;child.eco.hostile=0;delete child.eco.signals;w.p.x=child.x+43;w.p.y=child.y;w.p.altitude=0;
 ok(C.relationStatus(w,child)?.score===-22,'mature eyewitness retains exact evidence');
 let before=E.dist(child,w.p);w.ecology.accumulator=.49;E.step(w,{},1/60);let after=E.dist(child,w.p);
 ok(child.eco.intent.communityCaution&&after>before,'mature eyewitness actual cautious movement');
 let adultRaw=E.serialize(w);ok(!!E.restore(adultRaw),'adult caution snapshot roundtrip');
 return {juvenileRaw,adultRaw,key,before,after,score:-22};
}
 return d2bFixture(dnaWorldDiagnostics.engine,DNAEcology,DNAVisual,(v,m)=>{if(!v)throw Error(m);});});
 await generationInit.close();report.generation={before:generation.before,after:generation.after,score:generation.score,trials:[]};
 for(let renderer of ['2d','webgl2'])for(let stage of ['juvenile','adult']){
  let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  await page.addInitScript(save=>{localStorage.setItem('dna-world-journal-v04',save);const raf=window.requestAnimationFrame.bind(window);let t;window.requestAnimationFrame=cb=>raf(ts=>{if(t===undefined)t=ts+250;cb(t);});},stage==='juvenile'?generation.juvenileRaw:generation.adultRaw);
  await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
  if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
  await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
  await page.waitForFunction(key=>Array.from(document.getElementById('speciesChoice').options).some(o=>o.value===key),generation.key,{timeout:20000});
  let result=await page.evaluate(key=>{let D=dnaWorldDiagnostics,choice=document.getElementById('speciesChoice');choice.value=key;choice.dispatchEvent(new Event('change'));return {renderer:D.renderer(),detail:document.getElementById('speciesDetail').textContent,nearby:document.getElementById('ecoNearby').textContent,cautious:D.society().communityCautious,gl:D.glError()};},generation.key);
  if(!result.detail.includes('Witnessed community reputation -22')||!result.detail.includes('observed while young: 1 gifts / 2 harms')||(stage==='juvenile')!==result.detail.includes('not active until adulthood')||stage==='adult'&&result.cautious<1||renderer==='webgl2'&&result.gl!==0)throw Error('generation HUD '+JSON.stringify({stage,result}));
  await page.screenshot({path:path.join(out,'generation-'+stage+'-'+renderer+'.png')});report.generation.trials.push({stage,...result});await ctx.close();
 }
 if(report.errors.length)throw Error(report.errors.join('; '));
 }catch(e){report.failure=String(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));console.log(JSON.stringify(report));}})();
