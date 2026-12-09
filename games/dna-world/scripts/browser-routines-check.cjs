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
 if(report.errors.length)throw Error(report.errors.join('; '));
 }catch(e){report.failure=String(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));console.log(JSON.stringify(report));}})();
