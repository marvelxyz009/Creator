// Real download -> Lab import/recombine -> download -> isolated game trial, native Chromium.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),out=path.join(root,"qa-genome");fs.mkdirSync(out,{recursive:true});
const pages={"/play.html":fs.readFileSync(path.join(root,"play.html")),"/prototypes/genome-lab-v037.html":fs.readFileSync(path.join(root,"prototypes/genome-lab-v037.html"))};
let server,browser,page,phase="startup";const report={trials:[],errors:[]};
(async()=>{try{
 server=http.createServer((req,res)=>{const body=pages[req.url];res.writeHead(body?200:204,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});res.end(body);});
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});const url="http://127.0.0.1:"+server.address().port;
 const args=["--enable-unsafe-swiftshader"];if(process.env.DNA_SOFTWARE_GPU==="1")args.push("--use-gl=angle","--use-angle=swiftshader");
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:1440,height:920},deviceScaleFactor:1,acceptDownloads:true});page=await ctx.newPage();await page.bringToFront();
 page.on("pageerror",e=>report.errors.push(e.message));page.on("console",m=>{if(m.type()==="error")report.errors.push(m.text());});
 // Fixture initialization is limited to saved starting worlds; actual exchange and trial use UI controls.
 await page.goto(url+"/play.html");await page.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
 await page.evaluate(()=>{const E=dnaWorldDiagnostics.engine;localStorage.setItem("dna-world-journal-v04",E.serialize(E.create(99,1,"adaptive","lumen")));localStorage.setItem("dna-world-infinity-v01",E.serialize(E.createInfinity(17,1,1,"adaptive")));localStorage.setItem("dna-world-active-mode-v01","campaign");});
 await page.reload();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing");
 async function download(id,name){const pending=page.waitForEvent("download");await page.evaluate(id=>document.getElementById(id).click(),id);const file=await pending;const dest=path.join(out,name);await file.saveAs(dest);return JSON.parse(fs.readFileSync(dest,"utf8"));}
 const exported=await download("exportGenome","campaign-genome.json");if(exported.family!==1||exported.schemaVersion!==2)throw Error("Campaign export identity");
 await page.goto(url+"/prototypes/genome-lab-v037.html");await page.waitForFunction(()=>document.getElementById("preview").querySelector("canvas"),{},{timeout:45000});
 await page.locator("#genomeImportFile").setInputFiles(path.join(out,"campaign-genome.json"));
 await page.waitForFunction(()=>document.getElementById("genomeImportStatus").textContent.startsWith("Imported "),{},{timeout:45000});
 const roundtrip=await download("export","roundtrip.json");if(JSON.stringify(roundtrip.genes)!==JSON.stringify(exported.genes)||roundtrip.seed!==exported.seed)throw Error("Lab roundtrip altered genome");
 await page.locator("#adopt").click();await page.locator("#combine").click();const hybrid=await download("export","hybrid.json");if(!(hybrid.lineage?.generation>=1))throw Error("Lab recombination missing lineage");
 await page.screenshot({path:path.join(out,"lab-hybrid.png")});
 await page.goto(url+"/play.html");await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing");
 for(const renderer of ["2d","webgl2"]){
   phase=renderer+":renderer";await page.bringToFront();
   if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById("viewBtn").click());
   await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
   phase=renderer+":trial menu";await page.evaluate(()=>document.getElementById("labTrialMenu").click());
   await page.locator("#labGenome").fill("{}");await page.locator("#labBegin").click();
   if(!await page.locator("#labMessage").textContent().then(t=>t.includes("Invalid")))throw Error("bad genome not rejected");
   await page.locator("#labFile").setInputFiles(path.join(out,"hybrid.json"));
   await page.waitForFunction(()=>document.getElementById("labGenome").value.length>10);
   await page.locator("#labSeed").fill("43121");await page.locator("#labRegion").selectOption("stilldunes");await page.locator("#labBegin").click();
   await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing"&&dnaWorldDiagnostics.state()?.seed===43121,{},{timeout:45000});
   let initial=await page.evaluate(()=>({state:dnaWorldDiagnostics.state(),slots:[localStorage.getItem("dna-world-journal-v04"),localStorage.getItem("dna-world-infinity-v01"),localStorage.getItem("dna-world-active-mode-v01")]}));
   if(JSON.stringify(initial.state.p.genome.genes)!==JSON.stringify(hybrid.genes)||initial.state.region.id!=="stilldunes")throw Error("wrong trial body or region");
   if(!await page.locator("#save").isDisabled()||!await page.locator("#infinityMenu").isDisabled())throw Error("trial save controls enabled");
   phase=renderer+":movement";await page.locator("#world").focus();await page.keyboard.down("KeyD");try{await page.waitForFunction(p=>Math.hypot(dnaWorldDiagnostics.state().p.x-p.x,dnaWorldDiagnostics.state().p.y-p.y)>1,initial.state.p,{timeout:15000});}finally{await page.keyboard.up("KeyD");}
   await page.waitForTimeout(2800);let final=await page.evaluate(()=>({state:dnaWorldDiagnostics.state(),slots:[localStorage.getItem("dna-world-journal-v04"),localStorage.getItem("dna-world-infinity-v01"),localStorage.getItem("dna-world-active-mode-v01")],gl:dnaWorldDiagnostics.glError()}));
   if(JSON.stringify(final.slots)!==JSON.stringify(initial.slots))throw Error("autosave contaminated slots");
   if(renderer==="webgl2"&&final.gl!==0)throw Error("GL error "+final.gl);
   await page.screenshot({path:path.join(out,"trial-"+renderer+".png")});report.trials.push({renderer,seed:final.state.seed,distance:Math.hypot(final.state.p.x-initial.state.p.x,final.state.p.y-initial.state.p.y),slotIsolation:true});
   phase=renderer+":exit or reload";if(renderer==="2d"){await page.evaluate(()=>document.getElementById("labTrialMenu").click());await page.waitForFunction(()=>dnaWorldDiagnostics.state()?.seed===99);}
   else{await page.reload();await page.waitForFunction(()=>dnaWorldDiagnostics.state()?.seed===99);if(await page.evaluate(()=>localStorage.getItem("dna-world-active-mode-v01"))!=="campaign")throw Error("reload changed active mode");}
 }
 // Seed precise interrupted-write states before page scripts run in isolated real
 // storage contexts. No pagehide from another expedition can overwrite fixtures.
 phase="save switch recovery";
 const saveFixtures=await page.evaluate(()=>{
   const E=dnaWorldDiagnostics.engine;
   return {campaign:E.serialize(E.create(501,0,"adaptive","lumen")),old:E.serialize(E.createInfinity(17,1,0,"adaptive")),next:E.serialize(E.createInfinity(876,1,0,"adaptive")),other:E.serialize(E.createInfinity(999,1,0,"adaptive"))};
 });
 report.saveRecovery=[];
 for(const test of [
   {name:"before-destination",active:"campaign",destination:"old",old:"old",expected:"old",seed:501},
   {name:"before-commit",active:"campaign",destination:"next",old:"old",expected:"old",seed:501},
   {name:"new-destination",active:"campaign",destination:"next",old:null,expected:null,seed:501},
   {name:"after-commit",active:"infinity",destination:"next",old:"old",expected:"next",baseSeed:876},
   {name:"conflicting-destination",active:"campaign",destination:"other",old:"old",expected:"other",seed:501,blocked:true},
   {name:"invalid-marker",active:"campaign",destination:"old",old:"old",expected:"old",seed:501,blocked:true,invalid:true}
 ]){
   phase="save switch recovery: "+test.name;
   const fresh=await browser.newContext({viewport:{width:1024,height:768}});
   try{
     const c="dna-world-journal-v04",i="dna-world-infinity-v01",a="dna-world-active-mode-v01",j="dna-world-save-switch-v01";
     const value=key=>key===null?null:saveFixtures[key];
     const marker=test.invalid?"{broken":JSON.stringify({v:1,target:"infinity",prior:"campaign",old:value(test.old),next:saveFixtures.next});
     const entries=[[c,saveFixtures.campaign],[a,test.active],[j,marker]];
     if(test.destination!==null)entries.push([i,value(test.destination)]);
     // Only this first document is opened in the fresh context.
     await fresh.addInitScript(({entries,url})=>{if(location.origin===url)for(const [key,value] of entries)localStorage.setItem(key,value);},{entries,url});
     const recoveryPage=await fresh.newPage();recoveryPage.on("pageerror",e=>report.errors.push(e.message));
     await recoveryPage.goto(url+"/play.html");
     await recoveryPage.waitForFunction(()=>window.dnaWorldDiagnostics?.mode()==="playing",{},{timeout:45000});
     const state=await recoveryPage.evaluate(({i,a,j,blocked})=>{
       if(blocked)document.getElementById("save").click();
       const w=dnaWorldDiagnostics.state();
       return {seed:w.seed,baseSeed:w.infinity?.baseSeed,active:localStorage.getItem(a),destination:localStorage.getItem(i),marker:localStorage.getItem(j),label:document.getElementById("save").textContent};
     },{i,a,j,blocked:!!test.blocked});
     if(state.active!==test.active||(test.name==="after-commit"?JSON.parse(state.destination||"null")?.infinity?.baseSeed!==876:state.destination!==value(test.expected))||state.marker!==(test.blocked?marker:null)||(test.baseSeed!==undefined?state.baseSeed!==test.baseSeed:state.seed!==test.seed)||test.blocked&&state.label!=="Save recovery needed")throw Error("Wrong recovery "+test.name+": "+JSON.stringify({seed:state.seed,baseSeed:state.baseSeed,active:state.active,destinationMatches:state.destination===value(test.expected),markerMatches:state.marker===(test.blocked?marker:null),label:state.label}));
     report.saveRecovery.push({name:test.name,passed:true,blocked:!!test.blocked});
   }finally{await fresh.close();}
 }
 if(report.errors.length)throw Error(report.errors.join("; "));await ctx.close();
 }catch(e){report.failure=String(e);report.phase=phase;report.stack=e.stack;try{report.snapshot=await page.evaluate(()=>({mode:window.dnaWorldDiagnostics?.mode(),renderer:window.dnaWorldDiagnostics?.renderer(),seed:window.dnaWorldDiagnostics?.state()?.seed,active:document.activeElement?.id,trialMenu:document.getElementById("labTrialMenu")?.textContent,action:window.dnaWorldDiagnostics?.actionState()}));await page.screenshot({path:path.join(out,"failure.png")});}catch{}process.exitCode=1;}finally{fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));console.log(JSON.stringify(report));}})();
