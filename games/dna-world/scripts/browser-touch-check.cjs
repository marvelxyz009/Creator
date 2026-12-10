// Native Chromium mobile touch input, using CDP contacts (not synthetic DOM events).
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),out=path.join(root,"qa-touch");fs.mkdirSync(out,{recursive:true});
let browser,server,page,phase="startup";const report={renderers:[],errors:[]};
(async()=>{try{
 const body=fs.readFileSync(path.join(root,"play.html"));
 server=http.createServer((req,res)=>{res.writeHead(req.url==="/play.html"?200:204,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});res.end(req.url==="/play.html"?body:undefined);});
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});const url="http://127.0.0.1:"+server.address().port+"/play.html";
 const args=["--enable-unsafe-swiftshader"];if(process.env.DNA_SOFTWARE_GPU==="1")args.push("--use-gl=angle","--use-angle=swiftshader");
 browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 for(const [renderer,viewport] of [["2d",{width:360,height:800}],["webgl2",{width:390,height:844}]]){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:true,hasTouch:true});page=await ctx.newPage();const cdp=await ctx.newCDPSession(page);phase=renderer+":load";await page.bringToFront();
  page.on("pageerror",e=>report.errors.push(e.message));page.on("console",m=>{if(m.type()==="error")report.errors.push(m.text());});
  await page.goto(url);await page.waitForFunction(()=>window.dnaWorldDiagnostics?.engine);
  await page.evaluate(()=>{const E=dnaWorldDiagnostics.engine,w=E.create(73201,0,"adaptive","stilldunes");w.p.x=600;w.p.y=400;for(let e of w.enemies){e.x=1350;e.y=800;}localStorage.setItem("dna-world-journal-v04",E.serialize(w));});
  phase=renderer+":reload";await page.reload();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing");
  if(await page.evaluate(()=>dnaWorldDiagnostics.renderer())!==renderer)await page.evaluate(()=>document.getElementById("viewBtn").click());
  await page.waitForFunction(r=>dnaWorldDiagnostics.renderer()===r,renderer,{timeout:45000});
  phase=renderer+":touch enabled";await page.waitForFunction(()=>dnaWorldDiagnostics.touchInput().enabled);
  phase=renderer+":geometry";const layer=page.locator("#touchControls");await page.locator("#stage").evaluate(el=>el.scrollIntoView({block:"start"}));await layer.waitFor({state:"visible"});
  let geometry=await page.evaluate(()=>{const nodes=[...document.querySelectorAll("#touchControls button:not([hidden])")],r=nodes.map(el=>el.getBoundingClientRect());return {width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,narrow:nodes.filter((_,i)=>r[i].width<44).map(n=>({id:n.id,width:n.getBoundingClientRect().width})),minWidth:Math.min(...r.map(x=>x.width)),minHeight:Math.min(...r.map(x=>x.height)),count:nodes.length,inside:r.every(x=>x.left>=-1&&x.right<=innerWidth+1)};});
  if(geometry.minWidth<44||geometry.minHeight<44||!geometry.inside||geometry.scrollWidth>geometry.width+1)throw Error("touch target geometry "+JSON.stringify(geometry));
  // Count only calls to the live overlay canvas, not the WebGL canvas or button geometry.
  phase=renderer+":canvas layout budget";
  await page.evaluate(()=>{const canvas=document.getElementById("world"),original=canvas.getBoundingClientRect.bind(canvas);let reads=0;canvas.getBoundingClientRect=()=>{reads++;return original()};window.__canvasLayout=()=>{let r=original(),d=Math.min(devicePixelRatio||1,1.6);return {reads,width:r.width,height:r.height,backing:[canvas.width,canvas.height],expected:[Math.round(Math.max(1,r.width)*d),Math.round(Math.max(1,r.height)*d)]};};});
  const stableCanvas=async()=>{await page.waitForFunction(()=>{const v=window.__canvasLayout();return v.backing.every((n,i)=>n===v.expected[i]);},null,{timeout:45000});const sample=await page.evaluate(async()=>{const frame=()=>new Promise(r=>requestAnimationFrame(r));for(let i=0;i<3;i++)await frame();let start=window.__canvasLayout();for(let i=0;i<12;i++)await frame();let end=window.__canvasLayout();return {reads:end.reads-start.reads,start,end,frames:12};});if(sample.start.width!==sample.end.width||sample.start.height!==sample.end.height||sample.reads!==0||!sample.end.backing.every((n,i)=>n===sample.end.expected[i]))throw Error("canvas layout budget "+JSON.stringify(sample));return sample;};
  const portraitCanvas=await stableCanvas();
  const box=async id=>{let b=await page.locator("#"+id).boundingBox();if(!b)throw Error("missing "+id);return b;};
  const pnt=(b,id,fx=.5,fy=.5)=>({x:b.x+b.width*fx,y:b.y+b.height*fy,id,radiusX:4,radiusY:4,force:1});
  const send=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
  await page.evaluate(()=>{window.__touchTrace=[];for(const type of ["pointerdown","pointerup","pointercancel","lostpointercapture"])document.addEventListener(type,e=>{window.__touchTrace.push({type,id:e.pointerId,target:e.target.closest?.("[id]")?.id,x:e.clientX,y:e.clientY});if(window.__touchTrace.length>24)window.__touchTrace.shift();},true);});
  const state=()=>page.evaluate(()=>({p:dnaWorldDiagnostics.state().p,input:dnaWorldDiagnostics.touchInput(),mode:dnaWorldDiagnostics.mode()}));
  let stick=await box("touchStick"),strike=await box("touch-KeyJ"),left=pnt(stick,1,.88,.5),right=pnt(strike,2),initial=await state();
  phase=renderer+":stick contact";const hits=await page.evaluate(points=>points.map(p=>document.elementFromPoint(p.x,p.y)?.closest("button,#touchStick")?.id),[left,right]);if(hits[0]!=="touchStick"||hits[1]!=="touch-KeyJ")throw Error("contact target "+JSON.stringify(hits));await send("touchStart",[left]);await page.waitForFunction(()=>dnaWorldDiagnostics.touchInput().vector.x>.55);
  phase=renderer+":second contact";await send("touchStart",[left,right]);await page.waitForFunction(()=>dnaWorldDiagnostics.touchInput().held.includes("KeyJ")&&dnaWorldDiagnostics.touchInput().vector.x>.55);
  phase=renderer+":movement";await page.waitForFunction(p=>Math.hypot(dnaWorldDiagnostics.state().p.x-p.x,dnaWorldDiagnostics.state().p.y-p.y)>3,initial.p,{timeout:15000});
  phase=renderer+":cancel";await send("touchCancel",[]);await page.waitForFunction(()=>{let i=dnaWorldDiagnostics.touchInput();return !i.held.length&&!i.edges.length&&i.vector.x===0&&i.vector.y===0;});
  let moved=await state();
  phase=renderer+":equip recovery";await page.waitForFunction(()=>dnaWorldDiagnostics.weaponSwitchReady()&&document.getElementById("touch-Digit3").getAttribute("aria-disabled")==="false",null,{timeout:45000});
  phase=renderer+":equip";await page.locator("#touch-Digit3").tap();await page.waitForFunction(()=>dnaWorldDiagnostics.state().p.equipped===2&&document.getElementById("touch-Digit3").getAttribute("aria-pressed")==="true");
  phase=renderer+":aim";let canvas=await box("world");let aim=await page.evaluate(r=>{for(let y=Math.max(5,r.y+90);y<Math.min(innerHeight-5,r.y+r.height*.55);y+=15)for(let x=r.x+r.width*.35;x<r.x+r.width*.95;x+=20)if(document.elementFromPoint(x,y)?.id==="world")return {x,y};return null;},canvas);
  if(!aim)throw Error("no exposed aim surface");await send("touchStart",[{...aim,id:3}]);let aimed=await state();if(aimed.input.mouseAttack||aimed.input.held.length)throw Error("aim generated attack");await send("touchEnd",[]);
  phase=renderer+":portrait pause";const portraitHeight=await page.locator("#stage").evaluate(e=>e.getBoundingClientRect().height);await page.locator("#touchPause").tap();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="paused"&&!dnaWorldDiagnostics.touchInput().held.length);if(Math.abs(await page.locator("#stage").evaluate(e=>e.getBoundingClientRect().height)-portraitHeight)>2)throw Error("portrait pause resized stage");if(await layer.isVisible())throw Error("touch controls leaked into overlay");
  await page.locator("#resume").tap();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing");await layer.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(out,"touch-"+renderer+".png")});
  let gl=await page.evaluate(()=>dnaWorldDiagnostics.glError());if(renderer==="webgl2"&&gl!==0)throw Error("GL error "+gl);
  // Rotate the same active expedition; no restart or renderer swap is allowed.
  phase=renderer+":rotate";await page.setViewportSize({width:viewport.height,height:viewport.width});
  await page.locator("#stage").evaluate(el=>el.scrollIntoView({block:"start"}));
  await page.waitForFunction(()=>{let r=document.getElementById("stage").getBoundingClientRect();return Math.abs(r.top)<3&&r.width>innerWidth*.9&&r.height<=innerHeight+1;});
  const landscape=await page.evaluate(()=>{let r=document.getElementById("stage").getBoundingClientRect(),buttons=[...document.querySelectorAll("#touchControls button:not([hidden])")].map(e=>e.getBoundingClientRect());return {stage:{width:r.width,height:r.height},inside:buttons.every(b=>b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1),minWidth:Math.min(...buttons.map(b=>b.width)),minHeight:Math.min(...buttons.map(b=>b.height)),scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth};});
  if(!landscape.inside||landscape.minWidth<44||landscape.minHeight<44||landscape.scrollWidth>landscape.viewportWidth+1)throw Error("landscape controls "+JSON.stringify(landscape));
  phase=renderer+":landscape canvas layout budget";const landscapeCanvas=await stableCanvas();
  await page.locator("#touchPause").tap();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="paused");
  const pausedHeight=await page.locator("#stage").evaluate(e=>e.getBoundingClientRect().height);if(Math.abs(pausedHeight-landscape.stage.height)>2)throw Error("landscape pause resized stage");
  await page.locator("#resume").tap();await page.waitForFunction(()=>dnaWorldDiagnostics.mode()==="playing");
  await page.locator("#stage").evaluate(el=>el.scrollIntoView({block:"start"}));await page.screenshot({path:path.join(out,"landscape-"+renderer+".png")});
  report.renderers.push({renderer,viewport,geometry,landscape,portraitCanvas,landscapeCanvas,movement:Math.hypot(moved.p.x-initial.p.x,moved.p.y-initial.p.y),multitouch:true,cancel:true,aimOnly:true,weaponSwitch:true,pauseResume:true});await ctx.close();
 }
 if(report.errors.length)throw Error(report.errors.join("; "));
 }catch(e){report.failure=String(e);report.phase=phase;report.stack=e.stack;try{report.snapshot=await page.evaluate(()=>({mode:window.dnaWorldDiagnostics?.mode(),input:window.dnaWorldDiagnostics?.touchInput(),trace:window.__touchTrace,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],active:document.activeElement?.id,weaponReady:window.dnaWorldDiagnostics?.weaponSwitchReady(),action:window.dnaWorldDiagnostics?.actionState(),equipped:window.dnaWorldDiagnostics?.state()?.p?.equipped}));await page.screenshot({path:path.join(out,"failure.png")});}catch{}process.exitCode=1;}finally{fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));console.log(JSON.stringify(report));}})();
