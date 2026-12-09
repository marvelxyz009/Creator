// Exact submerged alarm motion in the bundled engine; verify actual cue drawing in both renderers.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-communication');fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(root,'play.html'));let server,browser;
(async()=>{let report={errors:[],trials:[]};try{
 server=http.createServer((req,res)=>{if(req.url==='/play.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);}else{res.writeHead(204);res.end();}});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});let url='http://127.0.0.1:'+server.address().port+'/play.html';
 const args=['--enable-unsafe-swiftshader'];if(process.env.DNA_SOFTWARE_GPU==='1')args.push('--use-gl=angle','--use-angle=swiftshader');
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 let init=await browser.newPage();await init.goto(url);await init.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 let fixture=await init.evaluate(()=>{let E=dnaWorldDiagnostics.engine;
 function alarmMotionFixture(px,removeCue=false){let w=E.create(73201,0,'adaptive','glasswater'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b]=fa.filter(e=>e.eco.role==='grazer'),basin=w.region.water;
 for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
 for(let [i,e] of [a,b].entries()){e.x=177+i*32;e.y=177;e.altitude=-12;e.eco.waterHome=basin.id;e.eco.reserve=65;}
 w.p.x=px;w.p.y=177;w.p.altitude=-12;w.ecology.accumulator=.49;E.hit(w,a,20,false,'impact');if(removeCue)delete b.eco.signals;return {w,a,b,basin};}
function traceAlarm(px,removeCue=false){let {w,a,b,basin}=alarmMotionFixture(px,removeCue),dist=()=>Math.hypot(b.x-w.p.x,b.y-w.p.y),start=dist(),trace=[],positions=[];
 for(let i=0;i<13;i++){E.step(w,{dive:true},1/60);trace.push(dist());positions.push(Math.hypot(b.x-basin.x,b.y-basin.y));}
 return {w,a,b,basin,start,trace,positions};}

 let measurements=[];for(let [px,control] of [[257,false],[257,true],[165,false]]){let t=traceAlarm(px,control);if(t.positions.some(r=>r>t.basin.radius*.75+.001))throw Error('basin escape');if(!control&&(!(t.trace[0]>t.start)||t.trace.some((v,i)=>i&&v<t.trace[i-1]-1e-6)||t.trace.at(-1)<=t.start+10||t.b.eco.learning?.danger))throw Error('bad browser engine alarm motion '+JSON.stringify(t.trace));measurements.push({px,control,start:t.start,first:t.trace[0],end:t.trace.at(-1)});}
 if(measurements[0].end<=measurements[1].end+5)throw Error('cue control comparison');
 let f=alarmMotionFixture(257);f.b.eco.reserve=20;let raw=E.serialize(f.w);if(!E.restore(raw))throw Error('bad live fixture');return {raw,id:f.b.id,measurements};});
 report.motion=fixture.measurements;
 // Independently boot each renderer; count the real triangle fill on the overlay rather than infer from state alone.
 for(let renderer of ['2d','webgl2']){let ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1}),page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.addInitScript(save=>{localStorage.setItem('dna-world-journal-v04',save);window.qaAlarmFills=0;let proto=CanvasRenderingContext2D.prototype,original=proto.fill;proto.fill=function(...args){if(this.fillStyle==='#ffb27c'&&this.strokeStyle==='#132323')window.qaAlarmFills++;return original.apply(this,args);};},fixture.raw);
 await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==='playing',{}, {timeout:45000});
 if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById('viewBtn').click());
 await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
 await page.evaluate(()=>{window.qaAlarmFills=0;});await page.waitForFunction(()=>window.qaAlarmFills>0,{}, {timeout:20000});
 let result=await page.evaluate(id=>{let D=dnaWorldDiagnostics,w=D.state();return {renderer:D.renderer(),fills:window.qaAlarmFills,gl:D.glError(),alarm:!!w.enemies.find(e=>e.id===id)?.eco?.signals?.alarm};},fixture.id);
 if(!result.alarm||result.fills<=0||renderer==='webgl2'&&result.gl!==0)throw Error('cue rendering '+JSON.stringify(result));
 await page.screenshot({path:path.join(out,renderer+'.png')});report.trials.push(result);await ctx.close();}
 if(report.errors.length)throw Error(report.errors.join('; '));
 }catch(e){report.failure=String(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));console.log(JSON.stringify(report));}})();
