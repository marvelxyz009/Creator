// Native browser audio graph acceptance; analyser is inserted only by the QA page.
// This measures actual synthesized PCM before the output device, not listening quality.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),out=path.join(root,"qa-audio");fs.mkdirSync(out,{recursive:true});
let server,browser,page,phase="startup";const report={checks:[],errors:[]};
(async()=>{try{
 const body=fs.readFileSync(path.join(root,"play.html"));
 server=http.createServer((req,res)=>{res.writeHead(req.url==="/play.html"?200:204,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});res.end(req.url==="/play.html"?body:undefined);});
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const url="http://127.0.0.1:"+server.address().port;
 const args=["--enable-unsafe-swiftshader"];if(process.env.DNA_SOFTWARE_GPU==="1")args.push("--use-gl=angle","--use-angle=swiftshader");
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});page=await ctx.newPage();
 await page.addInitScript(()=>{
   const probe=window.__dnaAudioProbe={peak:0,samples:0,graphs:0,state:null};
   const original=AudioNode.prototype.connect,meters=new WeakMap();
   AudioNode.prototype.connect=function(dest,...args){
     if(dest===this.context.destination&&this instanceof GainNode&&!meters.has(this.context)){
       const analyser=this.context.createAnalyser();analyser.fftSize=1024;meters.set(this.context,analyser);
       original.call(this,analyser);original.call(analyser,dest);probe.graphs++;
       const data=new Float32Array(analyser.fftSize),context=this.context;
       setInterval(()=>{analyser.getFloatTimeDomainData(data);let sum=0;for(let x of data)sum+=x*x;probe.peak=Math.max(probe.peak,Math.sqrt(sum/data.length));probe.samples++;probe.state=context.state;},20);
       return dest;
     }
     return original.call(this,dest,...args);
   };
 });
 page.on("pageerror",e=>report.errors.push(e.message));page.on("console",m=>{if(m.type()==="error")report.errors.push(m.text());});
 await page.goto(url+"/play.html");await page.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==="start");
 await page.locator("#begin").click();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing");
 if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!=="2d")await page.locator("#viewBtn").click();
 await page.waitForFunction(()=>dnaWorldDiagnostics.renderer()==="2d");
 if(await page.evaluate(()=>__dnaAudioProbe.graphs)!==0)throw Error("Audio graph created before consent");
 report.checks.push({name:"silent-by-default",passed:true});
 const reset=()=>page.evaluate(()=>{__dnaAudioProbe.peak=0;__dnaAudioProbe.samples=0;});
 const snapshot=()=>page.evaluate(()=>({...__dnaAudioProbe}));
 phase="native gesture unlock";await page.locator("#sound").click();
 await page.waitForFunction(()=>document.getElementById("sound").textContent==="Sound on"&&__dnaAudioProbe.state==="running",{},{timeout:15000});
 if((await snapshot()).graphs!==1)throw Error("Expected one native output graph");
 phase="native attack output";await reset();await page.locator("#world").focus();await page.keyboard.down("KeyJ");
 try{await page.waitForFunction(()=>__dnaAudioProbe.peak>0.00001,{},{timeout:12000});}finally{await page.keyboard.up("KeyJ");}
 report.checks.push({name:"attack-PCM",...await snapshot()});
 phase="muted output";await page.locator("#sound").click();await page.waitForFunction(()=>document.getElementById("sound").textContent==="Sound off");
 // Allow the designed exponential gain ramp and any already scheduled envelopes to decay.
 await page.waitForTimeout(550);await reset();
 const move=async()=>{const p=await page.evaluate(()=>dnaWorldDiagnostics.state().p);await page.locator("#world").focus();await page.keyboard.down("KeyD");try{await page.waitForFunction(p=>Math.hypot(dnaWorldDiagnostics.state().p.x-p.x,dnaWorldDiagnostics.state().p.y-p.y)>35,p,{timeout:15000});}finally{await page.keyboard.up("KeyD");}};
 await move();await page.waitForFunction(()=>__dnaAudioProbe.samples>=12,{},{timeout:12000});
 const muted=await snapshot();if(muted.peak>0.00001)throw Error("Muted graph produced PCM "+muted.peak);
 report.checks.push({name:"muted-while-moving",...muted});
 phase="resume and movement";await page.locator("#sound").click();await page.waitForFunction(()=>document.getElementById("sound").textContent==="Sound on");
 await reset();await move();await page.waitForFunction(()=>__dnaAudioProbe.peak>0.00001,{},{timeout:12000});
 const resumed=await snapshot();if(resumed.graphs!==1||resumed.state!=="running")throw Error("Audio context recreated or suspended");
 report.checks.push({name:"movement-after-unmute",...resumed});
 if(report.errors.length)throw Error(report.errors.join("; "));await ctx.close();
 }catch(e){report.failure=String(e);report.phase=phase;report.stack=e.stack;try{await page.screenshot({path:path.join(out,"failure.png")});}catch{}process.exitCode=1;}finally{fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));console.log(JSON.stringify(report));}})();
