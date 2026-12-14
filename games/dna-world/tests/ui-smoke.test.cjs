// DOM/canvas mock: validates controls and state flow, not real pixels or FPS.
const fs=require('node:fs'),path=require('node:path');
function makeHarness(sources,saved=null,gpuEnabled=false,observeLayout=false,observeFX=false){
 const [visual,skill,matter,world,eco,memory,audio,art,engine,gpu,exchange,ui]=sources;
 let now=0,frame=null,errors=[],nodes=new Map(),events={},storage=new Map(),frames=0;
 if(saved instanceof Map){for(const [k,v] of saved)storage.set(k,v);}else if(saved)storage.set("dna-world-journal-v04",saved);
 const floorTiles=[],floorColors=new Set(["#192e35","#1a3037","#1b3239"]);
 const fxArcs=[],fxLines=[];let pendingArc=null,pendingLine=null;const cc=new Proxy({beginPath(){pendingArc=null;pendingLine=null;},moveTo(x,y){pendingLine=[[x,y]];},lineTo(x,y){if(pendingLine)pendingLine.push([x,y]);},arc(x,y,r){pendingArc=[x,y,r];},stroke(){if(observeFX&&pendingArc)fxArcs.push({point:pendingArc.slice(),color:cc.strokeStyle});if(observeFX&&pendingLine)fxLines.push({points:pendingLine.slice(),color:cc.strokeStyle});pendingArc=null;pendingLine=null;},fill(){pendingArc=null;},fillRect:(x,y,w,h)=>{if(floorColors.has(cc.fillStyle))floorTiles.push([x,y,w,h]);}}, {get(t,k){if(k in t)return t[k];if(k==="createRadialGradient"||k==="createLinearGradient")return()=>({addColorStop(){}});return()=>{};}});
 let serial=1;const constants={},gl=new Proxy({}, {get(o,k){if(k==="getShaderParameter"||k==="getProgramParameter")return()=>true;if(k==="getUniformLocation")return(_,name)=>name;if(k==="checkFramebufferStatus")return()=>gl.FRAMEBUFFER_COMPLETE;if(k==="getError")return()=>0;if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith("create"))return()=>({id:serial++});return()=>{};}});
 class El{constructor(tag="div"){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.hidden=false;this.textContent="";this.value="";this.width=240;this.height=196;this.listeners={};this.classList={toggle(){}}}
 get textContent(){return this._textContent||""}set textContent(v){this.textWrites=(this.textWrites||0)+1;this._textContent=String(v)}
 setAttribute(k,v){this[k]=String(v)}
 getContext(type){return type==='webgl2'?(gpuEnabled?gl:null):cc}getBoundingClientRect(){this.rectReads=(this.rectReads||0)+1;return this.rect||{width:900,height:600,left:0,top:0}}
 get innerHTML(){return this._html||""}set innerHTML(v){this._html=v;this.children=[];for(let m of v.matchAll(/id="([^"]+)"/g))nodes.set(m[1],new El())}
 remove(){}append(...v){this.children.push(...v)}prepend(...v){this.children.unshift(...v)}replaceChildren(...v){this.children=[...v]}
 querySelectorAll(q){return this.children.filter(x=>q==="button"&&x.tagName==="BUTTON")}focus(){}setPointerCapture(id){(this.captured??=new Set()).add(id)}hasPointerCapture(id){return this.captured?.has(id)||false}releasePointerCapture(id){this.captured?.delete(id);this.listeners.lostpointercapture?.({pointerId:id})}addEventListener(k,f){this.listeners[k]=f}matches(){return false}}
 const buttons=Array.from({length:4},()=>new El("button"));
 const document={hidden:false,focused:true,hasFocus(){return this.focused;},addEventListener(k,f){events[k]=f},getElementById(id){if(!nodes.has(id))nodes.set(id,new El(id==="world"||id==="minimap"?"canvas":"div"));return nodes.get(id)},createElement:tag=>new El(tag),querySelector:()=>null,querySelectorAll:q=>q==="[data-weapon]"?buttons:[]};
 const glob={addEventListener:(k,f)=>events[k]=f},performance={now:()=>now},con={error:(...args)=>errors.push(args.map(String).join(" ")),log:()=>{}};
 new Function("document","performance","globalThis",visual)(document,performance,glob);
 const pack=glob.DNAVisual.packGPU;glob.DNAVisual.packGPU=function(parts){for(const p of parts){let a=p.vertices;if(!a?.length||Math.abs(a[1]+.049)>1e-6||!Array.from({length:a.length/6},(_,i)=>Math.abs(a[i*6+1]+.049)<1e-6).every(Boolean))continue;const xs=[],zs=[];for(let i=0;i<a.length;i+=6){xs.push(a[i]*28);zs.push(a[i+2]*28);if(a[i+4]<.99)throw Error("Source panel normal");}if(p.indices.length!==6)throw Error("Source panel triangle count");for(let i=0;i<6;i+=3){const [A,B,C]=Array.from(p.indices.slice(i,i+3),k=>[a[k*6],a[k*6+2]]);if((B[1]-A[1])*(C[0]-A[0])-(B[0]-A[0])*(C[1]-A[1])<=0)throw Error("Source panel winding");}const x=Math.min(...xs),z=Math.min(...zs);floorTiles.push([x,z,Math.max(...xs)-x,Math.max(...zs)-z].map(Math.round));}return pack.call(this,parts);};
 glob.DNAVisual.bake=()=>({width:160,height:100,anchorX:80,anchorY:96});glob.DNAVisual.request=glob.DNAVisual.bake;glob.DNAVisual.pump=()=>{};
 for(let src of [skill,matter,world,eco,memory,audio,art,engine,gpu,exchange])new Function("globalThis","module","performance",src)(glob,undefined,performance);
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const layoutCallbacks=new Map();const Observer=observeLayout?class{constructor(cb){this.cb=cb}observe(el){layoutCallbacks.set(el,this.cb)}disconnect(){for(let [el,cb] of layoutCallbacks)if(cb===this.cb)layoutCallbacks.delete(el)} }:undefined;glob.ResizeObserver=Observer;
 const testUI=observeFX?ui.replace("window.dnaWorldDiagnostics={state:","window.dnaWorldDiagnostics={qaRenderEffects:effects=>{w.effects=effects;render(w.clock);},state:"):ui;
 new Function("document","window","globalThis","localStorage","performance","devicePixelRatio","requestAnimationFrame","setTimeout","console","ResizeObserver",testUI)(document,glob,glob,localStorage,performance,1,f=>{frame=f},()=>0,con,Observer);
 const el=id=>document.getElementById(id),diag=()=>glob.dnaWorldDiagnostics;
 return {el,diag,errors,storage,buttons,floorTiles,captureFX(effects){if(!observeFX)throw Error("FX observation disabled");fxArcs.length=0;diag().qaRenderEffects(effects);return fxArcs.slice();},captureFXLines(effects){if(!observeFX)throw Error('FX observation disabled');fxLines.length=0;diag().qaRenderEffects(effects);return fxLines.slice();},audio:glob.DNAAudio,resizeCanvas(width,height,via="observer"){el("world").rect={width,height,left:0,top:0};if(via==="observer")layoutCallbacks.get(el("world"))?.();else if(via==="window")events.resize?.();},resizeGPU(width,height,notify=true){el("world3d").rect={width,height,left:0,top:0};if(notify)layoutCallbacks.get(el("world3d"))?.();},setDPR(value){glob.devicePixelRatio=value;},fire(id,event,props={}){let fn=el(id).listeners[event];if(!fn)throw Error("missing event "+id+" "+event);fn({pointerId:1,button:0,clientX:450,clientY:300,preventDefault(){},...props});},event(name,props={}){if(name==="visibilitychange")document.hidden=props.hidden??true;if(name==="blur")document.focused=false;if(name==="focus")document.focused=true;events[name]?.(props);},E:glob.makeDNAEngine(glob.DNAVisual,glob.DNASkills,glob.DNAMatter),V:glob.DNAVisual,C:glob.DNAEcology,tick(n=1){for(let i=0;i<n;i++){now+=17;if(!frame)throw Error("animation callback missing");let f=frame;frame=null;f(now);frames++;}},key(code,down=true,props={}){events[down?"keydown":"keyup"]({code,target:el("world"),preventDefault(){},...props})},count:()=>frames};
}
function runUI(sources,standalone){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++},h=saved=>makeHarness(sources,saved);
 let a=h();ok(a.diag().mode()==="start","new life");ok(a.el("choices").children.length===12,"12 frames");a.el("origin").value="adaptive";a.el("seed").value="73201";a.el("begin").onclick();a.tick(8);ok(a.diag().mode()==="playing"&&a.errors.length===0,"start: "+a.errors.join(" "));
 const focusBefore=JSON.stringify(a.diag().state());a.el("focusViewBtn").onclick();
 ok(a.el("focusViewBtn")["aria-pressed"]==="true"&&a.el("focusViewBtn").textContent==="Show panels","focus toggle");
 ok(a.el("focusHp").textContent==="HP "+a.el("hpText").textContent&&a.el("focusEnergy").textContent==="EN "+a.el("energyText").textContent&&a.el("focusWeapon").textContent===a.el("weaponName").textContent&&a.el("focusOxygen").hidden,"focus live vitals");
 ok(JSON.stringify(a.diag().state())===focusBefore,"focus presentation does not mutate save state");
 let oldArt=a.el("weaponPortrait").innerHTML;ok(oldArt.includes("<svg"),"portrait");
 a.key("Digit4");a.tick(9);a.key("Digit4",false);ok(a.diag().state().p.equipped===3,"keyboard equip");ok(a.el("weaponName").textContent.includes("Focus"),"weapon HUD");ok(a.el("weaponPortrait").innerHTML!==oldArt,"portrait changed");ok(a.el("focusWeapon").textContent===a.el("weaponName").textContent,"focus weapon HUD");a.el("focusViewBtn").onclick();ok(a.el("focusViewBtn")["aria-pressed"]==="false","focus restore");
 a.buttons[2].onclick();ok(a.diag().state().p.equipped===2,"click equip");a.key("KeyD");a.tick(35);a.key("KeyD",false);ok(a.diag().state().p.x>150,"move");a.key("KeyQ");a.tick(4);a.key("KeyQ",false);ok(a.diag().state().p.pulse>0,"Q");a.tick(17);a.key("KeyR");a.tick(4);a.key("KeyR",false);ok(a.diag().state().p.reserve>0,"R");a.tick(17);
 a.key("KeyF");ok(a.diag().mode()==="forge","empty forge");ok(a.el("forgeList").innerHTML.includes("No samples"),"empty state");a.key("Escape");ok(a.diag().mode()==="playing","close forge");a.el("save").onclick();let b=h(a.storage.get("dna-world-journal-v04"));b.tick(9);ok(b.diag().state().p.equipped===2&&b.errors.length===0,"reload weapon");
 let w=a.E.create(42,0);let node=w.matter.nodes[0];w.p.x=node.x;w.p.y=node.y;let c=h(a.E.serialize(w));c.tick(9);ok(c.el("interaction").textContent.includes("Sample"),"sample prompt");c.key("KeyE");c.tick(9);c.key("KeyE",false);ok(c.diag().state().matter.inventory.length===1,"collect");c.el("forgeBtn").onclick();ok(c.diag().mode()==="forge","open forge");ok(c.el("forgePreview").innerHTML.includes("Composite"),"forge preview");ok((c.el("forgePreview").innerHTML.match(/<svg/g)||[]).length===2,"forge portraits");c.el("forgeApply").onclick();c.tick(9);ok(c.diag().state().matter.inventory.length===0&&c.diag().state().p.weapons[0].reforges===1,"forge commit");
 let w2=a.E.create(20,0);w2.drops.push({x:w2.p.x+1,y:w2.p.y,genome:a.V.pure(92,8,3),id:0});let d=h(a.E.serialize(w2));d.key("KeyE");d.tick(3);d.key("KeyE",false);ok(d.diag().mode()==="mutation","old mutation flow");ok(d.el("skillDiff").children.length===2,"mutation augmented skills");d.el("accept").onclick();d.tick(9);ok(d.diag().state().p.genome.lineage.generation===1&&d.errors.length===0,"mutate");
 ok(a.diag().state().region.id==="lumen"&&a.el("regionName").textContent==="Lumen Root Basin","default region");
 let e=h();e.el("origin").value="adaptive";e.el("seed").value="42";e.el("birthRegion").value="glasswater";e.el("begin").onclick();e.tick(9);ok(e.diag().state().region.id==="glasswater"&&e.el("regionName").textContent==="Glasswater Expanse","choose region");ok(e.el("localObjectives").innerHTML.includes("Charge accumulation"),"local objectives");ok(e.el("lawCount").textContent==="0/12","12 laws");
 let rest=a.E.create(55,0,"adaptive","lumen");for(let r of rest.relays)r.active=false;for(let k of rest.region.required){rest.matter.evidence[k]={count:2,observed:true,confirmed:true};rest.discoveries.push(k);}rest.p.x=rest.region.sanctuary.x;rest.p.y=rest.region.sanctuary.y;let f=h(a.E.serialize(rest));f.tick(9);ok(f.el("interaction").textContent.includes("Restore sanctuary"),"restoration prompt");f.key("KeyE");f.tick(3);f.key("KeyE",false);ok(f.diag().mode()==="victory"&&f.diag().state().outcome==="restored","restore via UI");ok(f.el("dialog").innerHTML.includes("Restored"),"chronicle outcome");f.el("nextRegion").onclick();f.tick(9);ok(f.diag().mode()==="playing"&&f.diag().state().region.id==="glasswater","advance via UI");ok(f.diag().state().history.length===1&&f.diag().state().discoveries.length>=2,"history persists");
 ok(a.diag().state().ecology&&a.el("ecoPopulation").textContent.startsWith("8/"),"population HUD");ok(a.el("ecoRoles").innerHTML.includes("Grazer")&&a.el("ecoRoles").innerHTML.includes("Hunter"),"roles in HUD");ok(a.el("ecoResourceBar").style.width.endsWith("%"),"resource bar");
 let wild=a.E.create(82,0);let donor=wild.enemies.find(e=>e.id>=1000&&e.eco.role==="grazer");wild.p.x=donor.x-25;wild.p.y=donor.y;donor.eco.trust=.38;donor.eco.giftCD=0;let g=h(a.E.serialize(wild));g.tick(9);ok(g.el("ecoNearby").textContent.includes("Grazer"),"nearby organism inspector");ok(g.el("interaction").textContent.includes("Share energy"),"share prompt");g.key("KeyG");g.tick(3);g.key("KeyG",false);ok(g.diag().mode()==="mutation"&&g.el("dialog").innerHTML.includes("Symbiotic imprint"),"peaceful mutation dialog");g.el("accept").onclick();g.tick(9);ok(g.diag().state().p.genome.lineage.generation===1&&g.diag().state().kills===0&&g.diag().state().enemies.find(e=>e.id===donor.id).eco.donated,"peaceful donor survives");ok(g.el("ecoCounts").innerHTML.includes("Energy gifts"),"ecology counters");ok(f.diag().state().history[0].ecology.population>=0,"ecology carried in chronicle");
 ok(a.diag().state().memory.npcs.length===3&&a.el("factionSummary").innerHTML.includes("Verdant Covenant"),"faction HUD");
 a.key("KeyL");ok(a.diag().mode()==="memory"&&a.el("dialog").innerHTML.includes("What the world remembers"),"journal keyboard");a.el("memoryClose").onclick();ok(a.diag().mode()==="playing","journal return");
 let local=a.E.create(73,0),env=local.memory.npcs[2];local.p.x=env.x;local.p.y=env.y;let j=h(a.E.serialize(local));j.tick(9);ok(j.el("interaction").textContent.includes("Speak to"),"envoy prompt");j.key("KeyT");ok(j.diag().mode()==="talk"&&j.el("dialog").innerHTML.includes("Material survey"),"talk opens");j.el("contractAction").onclick();ok(j.diag().state().memory.contracts.meridian.accepted,"accept contract UI");ok(j.el("dialog").innerHTML.includes("Continue objective"),"incomplete contract");j.el("npcClose").onclick();ok(j.diag().mode()==="playing","talk return");
 let claim=j.diag().state();for(let node of claim.matter.nodes.slice(0,2)){claim.p.x=node.x;claim.p.y=node.y;ok(a.E.interact(claim),"sample for contract");}claim.p.x=env.x;claim.p.y=env.y;let k=h(a.E.serialize(claim));k.tick(9);k.el("talkBtn").onclick();ok(k.diag().mode()==="talk"&&k.el("dialog").innerHTML.includes("Report evidence & claim"),"verified report UI");let stock=k.diag().state().matter.inventory.length;k.el("contractAction").onclick();ok(k.diag().state().matter.inventory.length===stock+1&&k.diag().state().memory.contracts.meridian.claimed,"actual claim");ok(k.el("dialog").innerHTML.includes("Reward received"),"claim locked");k.el("npcSupport").onclick();ok(k.diag().state().memory.services.meridian&&k.diag().state().matter.inventory.length===stock+2,"reputation support");k.key("Escape");ok(k.diag().mode()==="playing","escape talk");k.key("KeyL");ok(k.el("dialog").innerHTML.includes("Contract fulfilled")&&k.el("dialog").innerHTML.includes("reported"),"journal displays report");k.key("Escape");ok(k.diag().mode()==="playing","escape journal");ok(f.diag().state().history[0].memory&&f.diag().state().memory.reputation.verdant===13,"regional faction carry");
 ok(a.el("organBook").innerHTML.includes("Inherited organ")&&a.el("organSkillName").textContent.length>0,"organ HUD");a.key("KeyX");a.tick(26);ok(a.diag().state().p.innate>0,"organ input");ok(a.diag().renderer()==="2d"&&a.el("viewBtn").disabled,"WebGL fallback");
 ok(a.el("qualityBtn").disabled,"fallback quality disabled");a.el("motionBtn").onclick();ok(a.el("motionBtn").textContent==="Reduced motion","motion control");
 let glUI=makeHarness(sources,null,true);glUI.el("origin").value="adaptive";glUI.el("seed").value="73201";glUI.el("begin").onclick();glUI.tick(8);ok(glUI.diag().mode()==="playing"&&glUI.diag().renderer()==="webgl2","3D UI integration");ok(glUI.diag().renderStats().models>0&&glUI.diag().renderStats().shadows,"GPU mock draw");ok(glUI.el("qualityBtn").textContent==="Balanced","quality control");glUI.el("qualityBtn").onclick();glUI.tick(2);ok(glUI.diag().renderStats().profile==="High","quality cycle");glUI.el("cameraBtn").onclick();ok(glUI.el("cameraBtn").textContent.includes("Tactical"),"camera control");glUI.el("motionBtn").onclick();ok(glUI.el("motionBtn").textContent==="Reduced motion","3D reduce motion");glUI.el("viewBtn").onclick();glUI.tick(2);ok(glUI.diag().renderer()==="2d","manual fallback");glUI.el("viewBtn").onclick();glUI.tick(2);ok(glUI.diag().renderer()==="webgl2"&&glUI.errors.length===0,"return 3D");
 let social=a.E.create(91,0),sv=social.memory.npcs[0],pet=social.enemies.find(e=>e.id>=1000&&e.eco.role==="grazer");social.p.x=sv.x;social.p.y=sv.y;social.p.hp=30;for(let [i,e] of social.enemies.entries()){e.x=1350;e.y=70+i*35;}pet.x=sv.x+24;pet.y=sv.y;pet.eco.age=30;pet.eco.trust=.9;pet.eco.donated=true;pet.eco.reserve=80;let civ=h(a.E.serialize(social));civ.tick(9);ok(!civ.el("bondBtn").disabled,"bond button available");civ.key("KeyT");ok(civ.el("dialog").innerHTML.includes("Accept field request"),"field dialog");civ.el("fieldAction").onclick();ok(civ.diag().state().memory.fieldRequests.verdant&&!civ.diag().state().memory.fieldRequests.verdant.claimed,"UI field accepted");civ.el("npcClose").onclick();civ.el("bondBtn").onclick();ok(civ.diag().state().ecology.companionId===pet.id&&civ.el("companionStatus").textContent.includes("Grazer"),"UI bond actual actor");civ.el("companionSupportBtn").onclick();ok(civ.diag().state().p.hp===42&&civ.diag().state().ecology.supportCD===12,"UI companion support");civ.el("companionModeBtn").onclick();ok(civ.diag().state().ecology.companionMode==="stay","UI stay");civ.el("companionReleaseBtn").onclick();ok(civ.diag().state().ecology.companionId===null,"UI release");civ.key("KeyL");ok(civ.el("dialog").innerHTML.includes("Active field journal"),"field journal");ok(civ.errors.length===0,"civilization UI errors");civ.el("memoryClose").onclick();civ.tick(9);ok(!civ.el("scanBtn").disabled,"scan available");civ.el("scanBtn").onclick();ok(civ.diag().state().research.specimens.length===1,"actual scan UI");civ.key("KeyL");ok(civ.el("dialog").innerHTML.includes("Research archive")&&civ.el("dialog").innerHTML.includes("Sample stored"),"research journal");civ.el("memoryClose").onclick();ok(civ.errors.length===0,"research UI errors");ok(civ.el("climateStatus").textContent.includes("Day ")&&civ.el("landmarkList").innerHTML.includes("hidden cache"),"expedition HUD");let explorer=a.E.create(41,0);let points=a.E.expeditionPoints(explorer);for(let q of points){explorer.p.x=q.x;explorer.p.y=q.y;a.E.step(explorer,{},1/60);}let cache=a.E.expeditionPoints(explorer).find(q=>q.kind==="cache");explorer.p.x=cache.x;explorer.p.y=cache.y;a.E.step(explorer,{},1/60);let ex=h(a.E.serialize(explorer));ex.tick(9);ok(!ex.el("cacheBtn").disabled,"cache ready UI");ex.el("cacheBtn").onclick();ok(ex.diag().state().expedition.claimed.length===1&&ex.diag().state().matter.inventory.length===1,"cache actual claim UI");ok(ex.errors.length===0,"expedition UI errors");
 let defensive=a.E.create(73201,2);defensive.p.x=150;defensive.p.y=460;let dh=h(a.E.serialize(defensive));dh.tick(9);ok(dh.el("defenseName").textContent==="Carapace Brace"&&dh.el("identityBook").innerHTML.includes("mitigation"),"identity HUD");dh.key("KeyV");dh.tick(4);ok(dh.diag().actionState().defense.remaining>0&&dh.diag().actionState().defense.cooldownLeft>0,"actual defense key");dh.key("Space");dh.tick(4);ok(dh.diag().actionState().defense.remaining===0&&dh.diag().actionState().defense.cooldownLeft>0,"defense cancel");ok(dh.errors.length===0,"identity UI no errors");
 for(let useGPU of [false,true]){
  let travel=makeHarness(sources,null,useGPU);travel.el("origin").value="adaptive";travel.el("seed").value="73201";travel.el("begin").onclick();travel.tick(8);
  let p=travel.diag().state().p,x=p.x,y=p.y,energy=p.energy,key=useGPU?"ShiftRight":"ShiftLeft";
  travel.key(key);travel.key("KeyD");travel.tick(18);
  // Diagnostics state() returns a serialized save with transient traversal cleared.
  let moved=travel.diag().state().p;
  ok(travel.el("traverseStatus").textContent==="Active","Shift activates inherited movement "+useGPU);
  ok(moved.energy<energy&&Math.hypot(moved.x-x,moved.y-y)>5,"Shift changes position and consumes energy "+useGPU);
  ok(travel.el("traverseDetails").textContent.includes("Shift + move"),"live traversal HUD "+useGPU);
  travel.key(key,false);travel.key("KeyD",false);travel.tick(15);
  ok(travel.el("traverseStatus").textContent!=="Active"&&travel.errors.length===0,"release traversal without UI errors "+useGPU);
 }
 for(let useGPU of [false,true]){
  let wing=a.E.create(73201,4,"adaptive","lumen"),air=makeHarness(sources,a.E.serialize(wing),useGPU);
  air.tick(8);ok(air.diag().mode()==="playing"&&air.el("altitudeStatus").textContent.includes("B hold"),"wing flight HUD "+useGPU);
  air.key("KeyB");air.tick(30);
  let elevated=air.diag().state().p;ok(elevated.altitude>20&&elevated.energy<100&&air.el("flightStatus").textContent.includes("Flying"),"B raises altitude, costs energy and HUD "+useGPU);
  air.key("KeyB",false);air.tick(12);ok(air.el("flightStatus").textContent.includes("Gliding"),"release glides "+useGPU);
  air.tick(65);ok(air.diag().state().p.altitude===0&&air.errors.length===0,"actual landing and renderer flow "+useGPU);
 }
 for(let useGPU of [false,true]){
  let w=a.E.create(73201,1,"adaptive","glasswater");w.p.x=w.region.water.x;w.p.y=w.region.water.y;
  let sea=makeHarness(sources,a.E.serialize(w),useGPU);sea.tick(8);
  ok(sea.diag().mode()==="playing"&&!sea.el("oxygenPanel").hidden&&sea.el("swimDetails").textContent.includes("Z dive"),"aquatic HUD "+useGPU);
  sea.key("KeyZ");sea.tick(50);let dive=sea.diag().state().p;
  ok(dive.altitude<-35&&dive.oxygen<100&&sea.el("swimStatus").textContent.includes("submerged"),"Z dives and consumes oxygen "+useGPU);
  ok(sea.diag().renderer()===(useGPU?"webgl2":"2d")&&sea.errors.length===0,"underwater rendering mode "+useGPU);
  sea.key("KeyZ",false);sea.key("KeyB");sea.tick(160);sea.key("KeyB",false);sea.tick(15);
  let surfaced=sea.diag().state().p;
  ok(surfaced.altitude===0&&sea.el("swimStatus").textContent.includes("surface"),"B surfaces "+useGPU+" / "+surfaced.altitude+" / "+sea.el("swimStatus").textContent);
 }
 for(let useGPU of [false,true]){
  for(let trial of ["plunge","breach"]){
   let w=a.E.create(73201,trial==="plunge"?4:1,"adaptive",trial==="plunge"?"stilldunes":"glasswater");if(trial==="plunge"){w.p.x=65;w.p.y=65;w.p.altitude=110;}else{w.p.x=w.region.water.x;w.p.y=w.region.water.y;w.p.altitude=-100;w.p.waterborne=true;}
   let lab=makeHarness(sources,a.E.serialize(w),useGPU);lab.tick(3);
   let m=lab.diag().actionState().maneuver;ok(m.kind===trial&&m.ready,"spatial HUD ready "+trial+" "+useGPU);
   lab.key("KeyH");lab.tick(3);lab.key("KeyH",false);
   ok(lab.diag().actionState().maneuver.phase==="windup","H commits "+trial+" "+useGPU);
   let start=lab.diag().state().p.altitude;lab.tick(65);
   let state=lab.diag().state().p,post=lab.diag().actionState().maneuver;
   ok(post.phase==="ready"&&post.remaining>0&&(trial==="plunge"?state.altitude<start:state.altitude>start),"spatial movement releases "+trial+" "+useGPU);
   ok(lab.diag().renderer()===(useGPU?"webgl2":"2d")&&lab.errors.length===0,"spatial render flow "+trial+" "+useGPU);
  }
  let w=a.E.create(73201,4,"adaptive","stilldunes");w.p.x=65;w.p.y=65;w.p.altitude=110;
  let air=makeHarness(sources,a.E.serialize(w),useGPU);air.tick(3);air.key("KeyQ");air.tick(3);air.key("KeyQ",false);
  ok(air.diag().actionState().pulse>0&&air.diag().state().p.altitude>40,"Q available while airborne "+useGPU);
 }
 for(let useGPU of [false,true]){
  let m=a.E.create(73201,2,"adaptive","stilldunes");m.p.x=m.p.y=65;
  let h=makeHarness(sources,a.E.serialize(m),useGPU);h.tick(12);
  ok(h.diag().actionState().mastery.id==="bastion"&&h.el("masteryBook").innerHTML.includes("Carapace Retort"),"mastery HUD "+useGPU);
  h.key("KeyY");h.tick(3);h.key("KeyY",false);
  ok(h.diag().actionState().mastery.phase==="windup"&&h.diag().state().p.masteryCD>0,"Y commits mastery "+useGPU);
  h.tick(34);ok(h.diag().actionState().mastery.phase==="guard"&&h.diag().renderer()===(useGPU?"webgl2":"2d")&&h.errors.length===0,"mastery guard renders "+useGPU);
  let k=a.E.create(73201,6,"adaptive","lumen");k.p.x=k.p.y=65;k.p.hp=35;
  let g=makeHarness(sources,a.E.serialize(k),useGPU);g.tick(5);g.key("KeyY");g.tick(45);g.key("KeyY",false);
  ok(g.diag().actionState().mastery.phase==="field"&&g.diag().state().p.hp>35&&g.errors.length===0,"root mastery real healing "+useGPU);
 }
 for(let useGPU of [false,true]){
  let w=a.E.create(73201,0,"adaptive","stilldunes");w.p.x=w.p.y=65;w.p.hp=45;
  for(let e of w.enemies)e.dead=true;let enemy=w.enemies[0];Object.assign(enemy,{dead:false,x:115,y:65,hp:85,maxHp:100,genome:w.p.genome,masteryCD:0,masteryEnergy:82,cd:0,organCD:100,skillCD:100,wind:0});for(let r of w.relays)r.active=false;
  let lab=makeHarness(sources,a.E.serialize(w),useGPU);lab.tick(5);let plan=lab.diag().actionState().wardens.find(e=>e.actorId===0);
  ok(plan?.phase==="windup"&&plan.id==="rend"&&plan.name==="Ravenous Rend","hostile mastery readout "+useGPU+" "+JSON.stringify(plan));
  lab.tick(47);let end=lab.diag().actionState().wardens.find(e=>e.actorId===0);ok(end.releases>0&&lab.diag().state().p.hp<45&&lab.errors.length===0,"hostile mastery release "+useGPU);
 }

 // Exercise the actual circuit UI callbacks, reloading at seeded travel stages.
 let routeW=a.E.create(73201,0,"adaptive","lumen");routeW.enemies.forEach((e,i)=>{e.x=1350;e.y=70+i*35;e.cd=e.skillCD=e.organCD=e.masteryCD=99;});
 let shelter=a.E.expeditionPoints(routeW).find(q=>q.kind==="shelter");routeW.p.x=shelter.x;routeW.p.y=shelter.y;routeW.p.energy=100;
 let rh1=makeHarness(sources,a.E.serialize(routeW));rh1.tick(6);ok(!rh1.el("worldRouteAction").disabled,"circuit start UI");rh1.el("worldRouteAction").onclick();ok(rh1.diag().worldRoute().stage==="middle","circuit start callback");
 routeW=a.E.restore(rh1.storage.get("dna-world-journal-v04"));let site=a.E.surveyPoints(routeW).find(q=>q.medium==="land");routeW.p.x=site.x;routeW.p.y=site.y;
 let rh2=makeHarness(sources,a.E.serialize(routeW));rh2.tick(80);ok(!rh2.el("surveyObserve").disabled,"circuit survey UI");rh2.el("surveyObserve").onclick();ok(!rh2.el("worldRouteAction").disabled,"middle enabled after survey");rh2.el("worldRouteAction").onclick();ok(rh2.diag().worldRoute().stage==="finish","circuit middle callback");
 routeW=a.E.restore(rh2.storage.get("dna-world-journal-v04"));let vista=a.E.expeditionPoints(routeW).find(q=>q.kind==="vista");routeW.p.x=vista.x;routeW.p.y=vista.y;
 let rh3=makeHarness(sources,a.E.serialize(routeW));rh3.tick(80);rh3.el("worldSpec-naturalist").onclick();ok(rh3.diag().worldRoute().record.finish.specialty==="naturalist","specialty UI callback");ok(rh3.diag().chronicle().specialties.find(s=>s.id==="naturalist").rank===1,"chronicle UI diagnostic");ok([rh1,rh2,rh3].every(h=>h.errors.length===0),"circuit UI no exceptions");


 let evoW=a.E.create(73201,0,"adaptive","stilldunes");evoW.p.x=evoW.p.y=55;for(let e of evoW.enemies){e.x=1350;e.y=70+(e.id%14)*35;e.cd=e.skillCD=e.organCD=e.masteryCD=99;if(e.eco)e.eco.reserve=95;}
 for(let i=0;i<610;i++){evoW.ecology.disturbance=65;a.E.step(evoW,{},1/60);}
 let evoUI=makeHarness(sources,a.E.serialize(evoW));evoUI.tick(8);ok(evoUI.diag().evolution().active.kind==="disturbance","real crisis UI diagnostics");ok(evoUI.el("evolutionState").textContent.includes("Habitat disturbance"),"crisis UI label");ok(["Grazer","Hunter","Symbiont"].every(r=>evoUI.el("evolutionGuilds").innerHTML.includes(r)),"three actual guilds in UI");ok(evoUI.el("evolutionTrend").textContent.includes("nutrients")&&evoUI.errors.length===0,"ecological trend UI");
 evoUI.el("save").onclick();let evoReload=makeHarness(sources,evoUI.storage.get("dna-world-journal-v04"));evoReload.tick(8);ok(evoReload.diag().evolution().active.kind==="disturbance","evolution UI save/reload");


 let studyW=a.E.create(73201,0,"adaptive","stilldunes"),studyQ=a.E.surveyPoints(studyW).find(q=>q.medium==="land");studyW.p.x=studyQ.x;studyW.p.y=studyQ.y;studyW.p.energy=100;studyW.enemies.forEach((e,i)=>{e.x=1350;e.y=70+(i%14)*35;e.cd=e.skillCD=e.organCD=e.masteryCD=99;if(e.eco)e.eco.reserve=95;});a.E.step(studyW,{},1/60);ok(a.E.observeSurvey(studyW,studyQ.id),"study survey fixture");for(let i=0;i<610;i++){studyW.ecology.disturbance=65;a.E.step(studyW,{},1/60);}studyW.p.energy=100;
 let stUI=makeHarness(sources,a.E.serialize(studyW));stUI.tick(8);ok(!stUI.el("evoRecovery").disabled,"recovery study UI enabled");stUI.el("evoRecovery").onclick();ok(stUI.diag().evolutionStudy().stage==="followup","study begin callback");ok(stUI.el("evoFinish").disabled,"no instant finish UI");
 studyW=a.E.restore(stUI.storage.get("dna-world-journal-v04"));for(let i=0;i<1900;i++){studyW.ecology.disturbance=10;a.E.step(studyW,{},1/60);}studyW.p.x=studyQ.x;studyW.p.y=studyQ.y;studyW.p.altitude=0;studyW.p.energy=100;
 let sfUI=makeHarness(sources,a.E.serialize(studyW));sfUI.tick(8);ok(!sfUI.el("evoFinish").disabled,"study followup UI ready");sfUI.el("evoFinish").onclick();ok(sfUI.diag().evolutionStudy().record.finish.episode.kind==="disturbance","actual study episode UI");ok(sfUI.el("evoStudyEvidence").innerHTML.includes("Follow-up"),"measured evidence UI");
 studyW=a.E.restore(sfUI.storage.get("dna-world-journal-v04"));let envoy=studyW.memory.npcs.find(n=>n.faction==="archive");studyW.p.x=envoy.x;studyW.p.y=envoy.y;
 let srUI=makeHarness(sources,a.E.serialize(studyW));srUI.tick(8);ok(!srUI.el("evoReport").disabled,"archive report UI");srUI.el("evoReport").onclick();ok(srUI.diag().evolutionStudy().record.report&&srUI.el("evoReport").disabled,"report verified once UI");ok([stUI,sfUI,srUI].every(h=>!h.errors.length),"study UI no errors");


 let speciesW=a.E.create(73201,0,"adaptive","stilldunes"),SC=a.diag().engine; // same engine; test actual selected identity and displayed DNA.
 let first=speciesW.ecology.species.records[0],speciesUI=makeHarness(sources,a.E.serialize(speciesW));speciesUI.tick(8);ok(speciesUI.diag().species().records===8,"species HUD diagnostics");ok(speciesUI.el("speciesSummary").textContent.includes("8 known"),"species HUD count");speciesUI.el("speciesChoice").value=first.key;speciesUI.el("speciesChoice").onchange();let firstDetail=speciesUI.diag().species(first.key);ok(speciesUI.el("speciesDetail").innerHTML.includes(firstDetail.name)&&speciesUI.el("speciesDetail").innerHTML.includes("First observed DNA"),"real selected individual UI");ok(speciesUI.el("speciesChoice").innerHTML.includes(first.key),"stable individual options");speciesUI.el("save").onclick();let reloadSpecies=makeHarness(sources,speciesUI.storage.get("dna-world-journal-v04"));reloadSpecies.tick(8);ok(reloadSpecies.diag().species(first.key).key===first.key&&!reloadSpecies.errors.length,"species reload");


 let lineW=a.E.create(73201,0,"adaptive","stilldunes"),parentsLine=a.C.living(lineW).filter(e=>e.eco.role==="grazer").slice(0,3),Vline=a.V;
 for(let e of parentsLine){e.genome=Vline.compact(Vline.pure(1123,2,0));e.eco.role="grazer";}function linePrep(x,y){for(let [i,e] of [x,y].entries()){e.x=300+i*65;e.y=750;e.eco.age=30;e.eco.reserve=90;e.eco.birthCD=0;}}
 linePrep(parentsLine[0],parentsLine[1]);let lineChild=a.C.birth(lineW,parentsLine[0],parentsLine[1],Vline);ok(!!lineChild,"UI lineage F1 fixture");lineChild.eco.role="grazer";linePrep(lineChild,parentsLine[2]);let lineGrand=a.C.birth(lineW,lineChild,parentsLine[2],Vline);ok(!!lineGrand,"UI lineage F2 fixture");let lineKey=a.C.individualKey(lineW,lineGrand);
 let lineUI=makeHarness(sources,a.E.serialize(lineW));lineUI.tick(8);ok(lineUI.diag().lineages().confirmed===1&&lineUI.el("lineageSummary").textContent.includes("1 documented"),"actual lineage catalog UI");lineUI.el("speciesChoice").value=lineKey;lineUI.el("speciesChoice").onchange();ok(lineUI.el("speciesDetail").innerHTML.includes("Current morphology")&&lineUI.el("speciesDetail").innerHTML.includes("documented line"),"current and inherited morphology UI");ok(!lineUI.errors.length,"lineage UI no errors");

 let routineW=a.E.create(73201,0,"adaptive","stilldunes"),rf=a.C.living(routineW),[teacher,learner]=rf.filter(e=>e.eco.role==="grazer");for(let e of rf){e.x=1350;e.y=800;e.altitude=0;delete e.eco.waterHome;}learner.x=600;learner.y=450;routineW.p.x=620;routineW.p.y=450;routineW.p.altitude=0;learner.eco.routine={version:1,patch:routineW.ecology.patches[0].id,source:a.C.individualKey(routineW,teacher),count:3,tick:routineW.ecology.ticks};let routineKey=a.C.individualKey(routineW,learner);
 for(let gpuMode of [false,true]){let rUI=makeHarness(sources,a.E.serialize(routineW),gpuMode);rUI.tick(8);ok(rUI.diag().society().routineLearners===1,"routine summary diagnostic "+gpuMode);ok(rUI.el("ecoCounts").innerHTML.includes("<b>1</b><small>Learned routines</small>"),"routine count visible "+gpuMode);ok(rUI.el("ecoNearby").textContent.includes("learned feeding routine"),"nearby routine visible "+gpuMode);rUI.el("speciesChoice").value=routineKey;rUI.el("speciesChoice").onchange();ok(rUI.el("speciesDetail").innerHTML.includes("Learned feeding routine")&&rUI.el("speciesDetail").innerHTML.includes("3 reports"),"routine provenance visible "+gpuMode);ok(!rUI.errors.length,"routine UI no exceptions "+gpuMode);}

 for(let gpuMode of [false,true]){
   let touch=makeHarness(sources,a.E.serialize(a.E.create(73201,0,"adaptive","stilldunes")),gpuMode),d=touch.diag();
   touch.el("touchToggle").onclick();ok(d.touchInput().enabled&&!touch.el("touchControls").hidden,"touch controls enabled "+gpuMode);
   touch.fire("touchStick","pointerdown",{pointerId:10,clientX:800,clientY:300});ok(d.touchInput().vector.x>.9,"stick right");
   touch.fire("touch-KeyJ","pointerdown",{pointerId:11});ok(d.touchInput().held.includes("KeyJ")&&d.touchInput().vector.x>.9,"simultaneous strike/move");
   let before=d.state().p;touch.tick(1);ok(!d.weaponSwitchReady(),"committed attack locks weapon switching "+gpuMode);ok(touch.el("touch-Digit3")["aria-disabled"]==="true","busy weapon state exposed "+gpuMode);touch.fire("touch-Digit4","pointerdown",{pointerId:33});touch.fire("touch-Digit4","pointerup",{pointerId:33});ok(d.state().p.equipped===0,"locked tap rejected by engine");touch.tick(17);let after=d.state().p;ok(Math.hypot(after.x-before.x,after.y-before.y)>1,"touch actual movement "+gpuMode);
   touch.fire("touch-KeyJ","pointerup",{pointerId:11});ok(!d.touchInput().held.includes("KeyJ")&&d.touchInput().vector.x>.9,"independent release");
   touch.fire("touchStick","lostpointercapture",{pointerId:10});ok(d.touchInput().vector.x===0,"lost stick capture");
   for(let wait=0;wait<240&&(!d.weaponSwitchReady()||touch.el("touch-Digit3")["aria-disabled"]!=="false");wait++)touch.tick();ok(d.weaponSwitchReady()&&touch.el("touch-Digit3")["aria-disabled"]==="false","weapon lock clears after actual recovery "+gpuMode+" "+JSON.stringify({ready:d.weaponSwitchReady(),aria:touch.el("touch-Digit3")["aria-disabled"],action:d.actionState()}));touch.fire("touch-Digit3","pointerdown",{pointerId:12});ok(d.state().p.equipped===0&&!d.touchInput().edges.includes("Digit3"),"weapon waits for release");touch.fire("touch-Digit3","pointercancel",{pointerId:12});ok(d.state().p.equipped===0,"cancel does not select weapon");touch.fire("touch-Digit3","pointerdown",{pointerId:13});touch.fire("touch-Digit3","pointerup",{pointerId:13});touch.fire("touch-Digit3","lostpointercapture",{pointerId:13});ok(d.state().p.equipped===2,"quick tap commits before next frame");touch.tick(12);ok(d.state().p.equipped===2,"touch weapon switch");ok(touch.el("touch-Digit3")["aria-pressed"]==="true"&&touch.el("touch-Digit1")["aria-pressed"]==="false","accessible selected weapon "+gpuMode);touch.fire("touch-Digit4","click",{detail:0});ok(d.state().p.equipped===3,"accessible activation selects weapon");touch.fire("touch-Digit3","click",{detail:1});ok(d.state().p.equipped===3,"pointer-generated click not replayed");ok(touch.el("touchHP").textContent.startsWith("HP ")&&touch.el("touchEnergy").textContent.startsWith("EN "),"touch vitals HUD");ok(touch.el("touch-status-KeyQ").textContent===touch.el("qStatus").textContent&&touch.el("touch-status-KeyQ").textContent.length>0,"full accessible touch signature status");
   touch.fire("world","pointerdown",{pointerId:15,pointerType:"touch",clientX:250,clientY:200});ok(!d.touchInput().held.length&&!d.touchInput().edges.length&&!d.touchInput().mouseAttack,"touch aim has no attack input");
   // Canvas events retain their owner and distinguish a completed tap from cancellation.
   const mouse=(event,id,extra={})=>touch.fire("world",event,{pointerId:id,pointerType:"mouse",...extra});
   mouse("pointerdown",20);ok(d.touchInput().mouseAttack,"mouse attack queued");
   touch.fire("world","pointerup",{pointerId:21,pointerType:"touch"});ok(d.touchInput().mouseAttack,"unrelated release cannot cancel owner");
   mouse("pointercancel",20);ok(!d.touchInput().mouseAttack,"canceled canvas click discards queued attack");
   mouse("pointerdown",22);mouse("lostpointercapture",22);ok(!d.touchInput().mouseAttack,"lost canvas capture discards queued attack");
   mouse("pointerdown",23);mouse("pointerup",23);mouse("lostpointercapture",23);ok(d.touchInput().mouseAttack,"completed quick canvas click survives normal capture loss");
   let attackInputs=0,step=d.engine.step;d.engine.step=function(world,input,dt){if(input.attack)attackInputs++;return step(world,input,dt);};touch.tick(2);d.engine.step=step;
   ok(attackInputs===1&&!d.touchInput().mouseAttack,"quick click delivers exactly one engine attack input");
   mouse("pointerdown",26);mouse("pointerup",26);mouse("pointerdown",27);mouse("pointercancel",27);
   ok(d.touchInput().mouseAttack,"completed canvas tap survives later canceled capture");
   attackInputs=0;d.engine.step=function(world,input,dt){if(input.attack)attackInputs++;return step(world,input,dt);};touch.tick(2);d.engine.step=step;
   ok(attackInputs===1&&!d.touchInput().mouseAttack,"completed canvas tap consumed once");
   touch.fire("touch-KeyQ","pointerdown",{pointerId:28});touch.fire("touch-KeyQ","pointerup",{pointerId:28});
   touch.fire("touch-KeyQ","pointerdown",{pointerId:29});touch.fire("touch-KeyQ","pointercancel",{pointerId:29});
   ok(d.touchInput().edges.includes("KeyQ"),"completed touch pulse survives later canceled capture");
   let pulses=0;d.engine.step=function(world,input,dt){if(input.pulse)pulses++;return step(world,input,dt);};touch.tick(2);d.engine.step=step;
   ok(pulses===1&&!d.touchInput().edges.includes("KeyQ"),"completed touch pulse consumed once");
   touch.fire("touch-KeyR","click",{detail:0});touch.fire("touch-KeyR","pointerdown",{pointerId:30});touch.fire("touch-KeyR","pointercancel",{pointerId:30});
   ok(d.touchInput().edges.includes("KeyR"),"accessible click survives later canceled capture");
   touch.tick(2);
   mouse("pointerdown",24);ok(touch.el("world").hasPointerCapture(24),"canvas capture before pause");
   touch.key("Escape");ok(d.mode()==="paused"&&!d.touchInput().mouseAttack&&!touch.el("world").hasPointerCapture(24),"pause releases canvas capture and clears queue");
   touch.el("resume").onclick();
   touch.fire("touch-KeyB","pointerdown",{pointerId:16});touch.fire("touch-KeyB","pointercancel",{pointerId:16});ok(!d.touchInput().held.length&&!d.touchInput().edges.length,"cancel action");
   touch.fire("touchStick","pointerdown",{pointerId:17,clientX:800});touch.fire("touch-KeyJ","pointerdown",{pointerId:18});touch.event("visibilitychange");ok(d.mode()==="paused"&&!d.touchInput().held.length&&d.touchInput().vector.x===0&&touch.el("touchControls").hidden,"visibility reset and pause");
   ok(!touch.el("touchStick").hasPointerCapture(17)&&!touch.el("touch-KeyJ").hasPointerCapture(18),"pause releases both native captures");touch.el("resume").onclick();ok(!touch.el("touchControls").hidden&&d.touchInput().vector.x===0,"resume without stale input");
   touch.fire("touch-KeyQ","pointerdown",{pointerId:19});touch.fire("touch-KeyQ","pointercancel",{pointerId:19});ok(!d.touchInput().edges.length,"cancel queued one-shot");
   touch.tick(3);ok(touch.errors.length===0,"touch no runtime errors "+touch.errors.join(" "));
 }
 // Auto-repeat must not toggle modal state or resurrect a held key after input reset.
 for(const gpu of [false,true]){
   const r=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),gpu),d=r.diag();
   r.key("Escape");ok(d.mode()==="paused","initial Escape pauses "+gpu);
   r.key("Escape",true,{repeat:true});ok(d.mode()==="paused","held Escape does not resume "+gpu);
   r.key("Escape",false);r.key("Escape");ok(d.mode()==="playing","fresh Escape resumes "+gpu);
   r.key("KeyF");ok(d.mode()==="forge","initial F opens forge "+gpu);
   r.key("KeyF",true,{repeat:true});ok(d.mode()==="forge","held F does not close forge "+gpu);
   r.key("KeyF",false);r.key("KeyF");ok(d.mode()==="playing","fresh F closes forge "+gpu);
   let actions=[],step=d.engine.step;d.engine.step=function(w,input,dt){actions.push({x:input.x,y:input.y,pulse:input.pulse});return step(w,input,dt);};
   r.key("KeyD");r.key("KeyQ");r.tick(2);ok(actions.some(x=>Math.hypot(x.x,x.y)>.5)&&actions.some(x=>x.pulse),"fresh movement and pulse "+gpu);
   r.key("Escape");r.el("resume").onclick();actions=[];
   r.key("KeyD",true,{repeat:true});r.key("KeyQ",true,{repeat:true});r.tick(2);
   ok(actions.length>0&&actions.every(x=>Math.hypot(x.x,x.y)===0&&!x.pulse),"modal reset rejects stale repeated keys "+gpu);
   r.key("KeyD",false);r.key("KeyQ",false);actions=[];r.key("KeyD");r.key("KeyQ");r.tick(2);
   ok(actions.some(x=>Math.hypot(x.x,x.y)>.5)&&actions.some(x=>x.pulse)&&!r.errors.length,"fresh keys work after reset "+gpu);
 }
 // Browser shortcuts and IME composition are not game input.
 for(const gpu of [false,true]){
   const r=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),gpu),d=r.diag();
   let calls=[],prevented=0,step=d.engine.step;
   d.engine.step=function(w,input,dt){calls.push({x:input.x,y:input.y,pulse:input.pulse,reserve:input.reserve,sprint:input.sprint});return step(w,input,dt);};
   for(const [code,props] of [["KeyW",{ctrlKey:true}],["KeyR",{ctrlKey:true}],["KeyD",{metaKey:true}],["KeyQ",{altKey:true}],["KeyF",{ctrlKey:true}],["KeyC",{metaKey:true}],["Escape",{isComposing:true}],["KeyD",{isComposing:true}]]){
     r.key(code,true,{...props,preventDefault(){prevented++}});
     ok(d.mode()==="playing","modified input does not toggle mode "+code+" "+gpu);
     r.tick(2);r.key(code,false);
   }
   ok(prevented===0,"browser shortcut default action untouched "+gpu);
   ok(calls.length>0&&calls.every(x=>Math.hypot(x.x,x.y)===0&&!x.pulse&&!x.reserve),"modified keys do not reach simulation "+gpu);
   calls=[];r.key("ShiftLeft");r.key("KeyD",true,{shiftKey:true});r.key("KeyQ");r.tick(2);
   ok(calls.some(x=>Math.hypot(x.x,x.y)>.5&&x.sprint)&&calls.some(x=>x.pulse)&&!r.errors.length,"unmodified controls and Shift sprint preserved "+gpu);
   r.key("ShiftLeft",false);r.key("KeyD",false);r.key("KeyQ",false);
 }
 // Editable form controls own their keys before global game shortcuts.
 for(const gpu of [false,true]){
   const r=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),gpu),d=r.diag();
   let calls=[],prevented=0,step=d.engine.step;
   d.engine.step=function(w,input,dt){calls.push({x:input.x,y:input.y,pulse:input.pulse});return step(w,input,dt);};
   for(const [tag,code] of [["input","KeyF"],["select","KeyC"],["textarea","Escape"],["editable","KeyT"],["editable","KeyL"],["editable","KeyD"],["input","KeyQ"]]){
     const target={isContentEditable:tag==="editable",matches:q=>q.split(",").includes(tag)};
     r.key(code,true,{target,preventDefault(){prevented++}});
     ok(d.mode()==="playing","editable focus retains mode "+tag+" "+code+" "+gpu);
     r.tick(2);r.key(code,false,{target});
   }
   ok(prevented===0,"editable native default untouched "+gpu);
   ok(calls.length>0&&calls.every(x=>Math.hypot(x.x,x.y)===0&&!x.pulse),"editable input never reaches gameplay "+gpu);
   calls=[];r.key("KeyD");r.key("KeyQ");r.tick(2);
   ok(calls.some(x=>Math.hypot(x.x,x.y)>.5)&&calls.some(x=>x.pulse)&&!r.errors.length,"canvas controls restored "+gpu);
   r.key("KeyD",false);r.key("KeyQ",false);
 }
 // Moving focus to an editor relinquishes only keyboard-owned actions.
 for(const gpu of [false,true]){
   const r=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),gpu),d=r.diag();
   let calls=[],step=d.engine.step;
   d.engine.step=function(w,input,dt){calls.push({x:input.x,y:input.y,pulse:input.pulse,sprint:input.sprint,attack:input.attack});return step(w,input,dt);};
   const target={matches:q=>q.split(",").includes("input")};
   r.key("KeyD");r.key("ShiftLeft");r.tick(2);
   ok(calls.some(x=>x.x>.5&&x.sprint),"held keys active before editor focus "+gpu);
   calls=[];r.key("KeyQ");r.event("focusin",{target});r.tick(2);
   ok(calls.length>0&&calls.every(x=>Math.hypot(x.x,x.y)===0&&!x.pulse&&!x.sprint),"editor focus cancels held keys and pending keyboard edges "+gpu);
   calls=[];r.key("KeyD",true,{repeat:true});r.tick(2);
   ok(calls.every(x=>Math.hypot(x.x,x.y)===0),"editor handoff rejects stale repeat "+gpu);
   r.key("KeyD",false);r.key("ShiftLeft",false);r.key("KeyQ",false);
   calls=[];r.key("KeyD");r.key("KeyQ");r.tick(2);
   ok(calls.some(x=>x.x>.5)&&calls.some(x=>x.pulse),"fresh gameplay keys work after editor "+gpu);
   r.key("KeyD",false);r.key("KeyQ",false);
   calls=[];r.fire("world","pointerdown");r.fire("world","pointerup");r.event("focusin",{target});r.tick(2);
   ok(calls.some(x=>x.attack),"editor handoff preserves completed pointer edge "+gpu);
   calls=[];r.key("KeyD");r.key("KeyD",true,{target,repeat:true});r.tick(2);
   ok(calls.every(x=>Math.hypot(x.x,x.y)===0)&&!r.errors.length,"editable key fallback releases held movement "+gpu);
   r.key("KeyD",false);
 }
 // Native non-editor controls must also own game shortcuts and held keyboard state.
 for(const gpu of [false,true]){
   const r=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),gpu),d=r.diag();
   let calls=[],prevented=0,step=d.engine.step;
   d.engine.step=function(w,input,dt){calls.push(input);return step(w,input,dt);};
   const button={matches:q=>q.split(",").includes("button")};
   const linkChild={matches:()=>false,closest:q=>q.includes("a[href]")?{}:null};
   const targets=[button,linkChild,{matches:q=>q.split(",").includes("summary")},{matches:q=>q.split(",").includes("[role=button]")}];
   for(const target of targets)for(const code of ["KeyF","KeyL","KeyC","KeyT","KeyD","KeyQ","Space","Digit4"]){
     r.key(code,true,{target,preventDefault(){prevented++}});r.tick(1);r.key(code,false,{target});
     ok(d.mode()==="playing","native control retains mode "+code+" "+gpu);
   }
   ok(prevented===0,"native control default preserved "+gpu);
   ok(calls.length>0&&calls.every(x=>Math.hypot(x.x,x.y)===0&&!x.pulse&&!x.dodge&&x.weapon===undefined),"native controls do not reach game "+gpu);
   calls=[];r.key("KeyD");r.key("ShiftLeft");r.tick(2);ok(calls.some(x=>Math.hypot(x.x,x.y)>.5&&x.sprint),"canvas movement before control handoff "+gpu);
   calls=[];r.key("KeyQ");r.event("focusin",{target:linkChild});r.tick(2);
   ok(calls.length>0&&calls.every(x=>Math.hypot(x.x,x.y)===0&&!x.pulse&&!x.sprint),"link focus clears keyboard state "+gpu);
   calls=[];r.key("KeyD",true,{repeat:true});r.tick(2);ok(calls.every(x=>Math.hypot(x.x,x.y)===0),"stale movement repeat ignored "+gpu);
   r.key("KeyD",false);r.key("ShiftLeft",false);r.key("KeyQ",false);
   calls=[];r.fire("world","pointerdown");r.fire("world","pointerup");r.event("focusin",{target:button});r.tick(2);ok(calls.some(x=>x.attack),"native focus preserves mouse edge "+gpu);
   r.key("Escape",true,{target:button});ok(d.mode()==="paused","Escape still pauses from button "+gpu);
   r.key("Escape",false,{target:button});r.key("Escape",true,{target:button});ok(d.mode()==="playing","Escape still resumes from button "+gpu);
   calls=[];r.key("KeyD");r.tick(2);r.key("KeyD",false);ok(calls.some(x=>Math.hypot(x.x,x.y)>.5)&&!r.errors.length,"canvas input restored "+gpu);
 }
 // A pointer click on non-modal actions returns play focus; keyboard activation keeps native focus.
 for(const gpu of [false,true]){
   const h=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),gpu),d=h.diag(),focus=[];
   h.el("world").focus=options=>focus.push(options);
   ok(h.el("save").onclick({detail:0})===true&&focus.length===0,"keyboard Save retains UI focus "+gpu);
   const original=h.storage.get("dna-world-journal-v04");
   ok(h.el("save").onclick({detail:1})===true&&focus.length===1&&focus[0]?.preventScroll===true,"pointer Save returns canvas focus "+gpu);
   ok(h.storage.get("dna-world-journal-v04")===original,"Save focus handoff preserves canonical bytes "+gpu);
   h.el("touchToggle").onclick({detail:0});ok(d.touchInput().enabled&&focus.length===1,"keyboard touch toggle retains UI focus "+gpu);
   h.el("touchToggle").onclick({detail:1});ok(!d.touchInput().enabled&&focus.length===2&&focus[1]?.preventScroll===true,"pointer touch toggle returns canvas focus "+gpu);
 }
 // Physical Source field buttons must follow actual engine action availability, not just experiment status.
 // This is a UI fixture; fresh-campaign.test.cjs independently exercises the earned seven-core route.
 let sourceCampaign=a.E.create(42,0,"guardian");
 for(const region of ["lumen","glasswater","stilldunes"]){
   for(const r of sourceCampaign.relays)r.active=false;
   for(const id of sourceCampaign.region.required){sourceCampaign.matter.evidence[id]={count:2,observed:true,confirmed:true};if(!sourceCampaign.discoveries.includes(id))sourceCampaign.discoveries.push(id);}
   if(region==="glasswater")sourceCampaign.discoveries.push("stasis","relation");
   sourceCampaign.p.x=sourceCampaign.region.sanctuary.x;sourceCampaign.p.y=sourceCampaign.region.sanctuary.y;
   a.E.step(sourceCampaign,{interact:true},1/60);
   if(region!=="stilldunes")sourceCampaign=a.E.advance(sourceCampaign);
 }
 ok(a.E.coreStudy(sourceCampaign).complete&&a.E.campaignLegacy(sourceCampaign).closed,"physical Source fixture");
 for(const gpu of [false,true]){
   const h=makeHarness(sources,a.E.serialize(sourceCampaign),gpu),d=h.diag();
   h.floorTiles.length=0;h.el("source-field").onclick();h.tick(2);
   const expectedTiles=[];for(let z=0;z<920;z+=112)for(let x=0;x<1440;x+=112)expectedTiles.push([x+1,z+1,Math.min(112,1440-x)-2,Math.min(112,920-z)-2]);
   ok(expectedTiles.length===117&&JSON.stringify(h.floorTiles)===JSON.stringify(expectedTiles),"Source segmented floor geometry "+gpu+" count "+h.floorTiles.length);
   h.tick(1);ok(h.floorTiles.length===117,"Source floor cache reused "+gpu);
   if(gpu){ok(d.renderStats().terrainPresentation==="source"&&d.renderStats().sceneryChunks===0&&d.renderStats().terrainChunks===3,"physical Source uses isolated deck and actual cover "+gpu);}
   ok(!h.el("field-wait").hidden&&h.el("field-controls-hint").textContent.includes("WASD"),"desktop Source layout "+gpu);
   const turnsBeforeFold=d.sourceField().turns;
   const focus=[];h.el("world").focus=options=>focus.push(options);
   h.el("field-fold").onclick({detail:0});ok(h.el("field-details").hidden&&focus.length===0,"keyboard Source fold retains UI focus "+gpu);
   h.el("field-fold").onclick({detail:1});ok(!h.el("field-details").hidden&&focus.length===1&&focus[0]?.preventScroll===true,"pointer Source fold returns canvas focus "+gpu);
   ok(d.sourceField().turns===turnsBeforeFold,"Source focus handoff consumes no turn "+gpu);
   ok(!h.el("field-details").hidden&&h.el("field-fold")["aria-expanded"]==="true","Source details initially expanded "+gpu);
   h.el("field-fold").onclick();h.tick(1);
   ok(h.el("field-details").hidden&&h.el("field-fold")["aria-expanded"]==="false"&&h.el("field-fold").textContent==="Show details","Source desktop details collapse "+gpu);
   ok(h.el("field-feedback").textContent===d.sourceField().last,"Source folded live feedback stays updated "+gpu);
   ok(d.sourceField().turns===turnsBeforeFold&&d.mode()==="source-field","Source collapse does not consume turn "+gpu);
   h.el("field-touch").onclick();
   ok(!h.el("field-details").hidden&&h.el("field-fold").hidden,"Source touch restores details "+gpu);
   h.el("field-touch").onclick();
   ok(h.el("field-details").hidden&&!h.el("field-fold").hidden,"Source desktop collapse preference restored "+gpu);
   h.el("field-fold").onclick();
   ok(!h.el("field-details").hidden&&h.el("field-fold")["aria-expanded"]==="true","Source desktop details reopen "+gpu);
   h.el("field-touch").onclick();
   ok(h.el("field-wait").hidden&&h.el("field-weapon-0").hidden&&h.el("field-touch").style.minHeight==="44px"&&h.el("field-controls-hint").textContent.includes("stick")&&d.touchInput().enabled,"compact touch Source layout "+gpu);
   ok(d.mode()==="source-field"&&!h.el("field-wait").disabled&&!h.el("touch-KeyE").disabled&&!h.el("field-weapon-0").disabled,"source controls initially ready "+gpu);
   h.key("KeyJ");h.tick(1);h.key("KeyJ",false);
   ok(!d.weaponSwitchReady()&&h.el("field-wait").disabled&&h.el("touch-KeyE").disabled&&h.el("field-weapon-0").disabled,"source controls lock on actual committed strike "+gpu);
   const step=d.engine.sourceFieldStep,calls=[];d.engine.sourceFieldStep=(world,input,dt)=>{calls.push(input);return step(world,input,dt);};
   h.el("field-wait").onclick();h.el("field-weapon-0").onclick();
   h.fire("touch-KeyE","pointerdown");h.fire("touch-KeyE","pointerup");h.fire("touch-KeyE","click",{detail:0});
   h.tick(1);ok(calls.length&&calls.every(x=>!x.wait&&x.weapon===undefined),"locked source controls do not dispatch discarded commands "+gpu);
   for(let i=0;i<120&&h.el("field-wait").disabled;i++)h.tick();
   ok(!h.el("field-wait").disabled&&!h.el("touch-KeyE").disabled&&!h.el("field-weapon-0").disabled,"source controls unlock after strike "+gpu);
   h.el("field-touch").onclick();ok(!h.el("field-wait").hidden&&!h.el("field-weapon-0").hidden&&!d.touchInput().enabled,"desktop Source layout restored "+gpu);
   let turns=d.sourceField().turns;h.el("field-wait").onclick();h.tick(2);
   ok(d.sourceField().turns===turns+1,"ready wait actually advances canonical turn "+gpu);
   h.el("field-touch").onclick();turns=d.sourceField().turns;h.fire("touch-KeyE","pointerdown");h.fire("touch-KeyE","pointerup");h.tick(2);
   ok(d.sourceField().turns===turns+1,"ready touch wait advances canonical turn "+gpu);
   h.fire("touch-KeyE","pointerdown",{pointerId:77});h.tick(2);
   ok(d.touchInput().held.includes("KeyE")&&h.el("touch-KeyE").hasPointerCapture(77),"held source wait owns pointer before lock "+gpu);
   h.key("KeyJ");for(let i=0;i<60&&d.weaponSwitchReady();i++){h.key("KeyJ",false);h.key("KeyJ");h.tick();}h.key("KeyJ",false);
   ok(!d.weaponSwitchReady()&&!d.touchInput().held.includes("KeyE")&&!h.el("touch-KeyE").hasPointerCapture(77),"source wait lock relinquishes in-flight touch capture "+gpu);
   h.el("field-exit").onclick();
   ok(d.mode()==="victory"&&!h.el("touch-KeyE").disabled&&!h.errors.length,"source exit restores shared touch control "+gpu);
   if(gpu){h.el("source-field").onclick();h.tick(2);ok(d.renderStats().terrainPresentation==="source"&&!h.errors.length,"source terrain re-entry "+gpu);h.el("field-exit").onclick();}
 }
 // Inactive Source field must preserve an already committed strike, not simulate in the background.
 for(const gpu of [false,true]){
   const h=makeHarness(sources,a.E.serialize(sourceCampaign),gpu),d=h.diag();
   h.el("source-field").onclick();h.tick(2);
   const original=d.engine.sourceFieldStep;let field=null,steps=0;
   d.engine.sourceFieldStep=(world,input,dt)=>{field=world;steps++;return original(world,input,dt);};
   h.key("KeyJ");h.tick(1);h.key("KeyJ",false);
   ok(field?.p.weaponQueue&&!d.weaponSwitchReady(),"committed Source strike before focus loss "+gpu);
   const clock=field.clock,queue=JSON.stringify(field.p.weaponQueue),status=JSON.stringify(d.sourceField()),save=h.storage.get("dna-world-journal-v04"),count=steps;
   h.event("blur");h.tick(24);
   ok(steps===count&&field.clock===clock&&JSON.stringify(field.p.weaponQueue)===queue,"Source committed strike freezes on blur "+gpu);
   ok(JSON.stringify(d.sourceField())===status&&h.storage.get("dna-world-journal-v04")===save&&d.mode()==="source-field","Source canonical state unchanged while blurred "+gpu);
   ok(h.el("field-feedback").textContent.includes("Paused")&&h.el("field-wait").disabled&&h.el("field-weapon-0").disabled,"Source suspended feedback and controls "+gpu);
   h.event("visibilitychange",{hidden:true});h.event("focus");h.tick(4);
   ok(steps===count,"focus while hidden does not resume Source "+gpu);
   h.event("blur");h.event("visibilitychange",{hidden:false});h.tick(4);
   ok(steps===count,"visibility while unfocused does not resume Source "+gpu);
   h.event("focus");h.tick(1);
   ok(steps>count&&field.clock>clock&&field.clock-clock<=2/60&&!h.el("field-feedback").textContent.includes("Paused"),"Source resumes without elapsed-time catchup "+gpu);
   for(let i=0;i<120&&!d.weaponSwitchReady();i++)h.tick(1);
   ok(d.weaponSwitchReady()&&!h.el("field-wait").disabled&&!h.errors.length,"Source finishes original strike and unlocks "+gpu);
   h.event("blur");h.el("field-exit").onclick();h.event("focus");
   ok(d.mode()==="victory"&&d.sourceField()===null,"Source can leave while suspended "+gpu);
   h.el("source-field").onclick();h.tick(2);
   ok(d.mode()==="source-field"&&d.weaponSwitchReady()&&!h.el("field-feedback").textContent.includes("Paused"),"Source re-entry resets suspension "+gpu);
   h.el("field-exit").onclick();
 }
 // A disposable Lab trial must be escapable even with an undecided mutation.
 let trial=h(a.E.serialize(a.E.create(98765,0,"adaptive","lumen")));
 trial.el("labTrialMenu").onclick();trial.el("labGenome").value=JSON.stringify(a.V.compact(a.V.pure(741,1,0)));trial.el("labSeed").value="43121";trial.el("labRegion").value="stilldunes";trial.el("labBegin").onclick();
 ok(trial.diag().state().seed===43121,"trial fixture started");
 let beforeTrialExit=trial.storage.get("dna-world-journal-v04"), trialEngine=trial.diag().engine,originalTrialStep=trialEngine.step;
 trialEngine.step=function(world,input,dt){world.drops.push({x:world.p.x+1,y:world.p.y,genome:a.V.pure(92,8,3),id:12345});trialEngine.interact(world);trialEngine.step=originalTrialStep;return originalTrialStep(world,input,dt);};
 trial.tick(2);ok(trial.diag().mode()==="mutation","trial mutation actually pending");
 trial.el("labTrialMenu").onclick();ok(trial.diag().state().seed===98765&&trial.diag().mode()==="playing"&&trial.storage.get("dna-world-journal-v04")===beforeTrialExit,"discard pending trial without contaminating campaign");
 // Failure to persist a destination must not change the active expedition or destroy its save.
 let saveUI=h(a.E.serialize(a.E.create(987,0,"adaptive","lumen"))),store=saveUI.storage;
 const cKey="dna-world-journal-v04",iKey="dna-world-infinity-v01",aKey="dna-world-active-mode-v01";
 saveUI.el("save").onclick();
 let campaignRaw=store.get(cKey),oldInf=a.E.serialize(a.E.createInfinity(17,1,0,"adaptive"));store.set(iKey,oldInf);
 const startInfinity=()=>{saveUI.el("infinityMenu").onclick();saveUI.el("infinitySeed").value="876";saveUI.el("infinityFamily").value="0";saveUI.el("infinityOrigin").value="adaptive";saveUI.el("infinityBegin").onclick();};
 const set=store.set.bind(store);store.set=(k,v)=>{if(k===iKey)throw Error("destination quota");return set(k,v);};
 startInfinity();ok(saveUI.diag().state().seed===987&&saveUI.diag().mode()==="infinity-menu","destination failure leaves campaign active");
 ok(store.get(iKey)===oldInf&&store.get(cKey)===campaignRaw&&store.get(aKey)==="campaign","destination failure preserves both slots");
 store.set=(k,v)=>{if(k===aKey&&v==="infinity")throw Error("active key quota");return set(k,v);};
 startInfinity();ok(saveUI.diag().state().seed===987&&store.get(iKey)===oldInf&&store.get(aKey)==="campaign","active pointer failure rolls back existing destination");
 store.delete(iKey);startInfinity();ok(!store.has(iKey)&&saveUI.diag().state().seed===987,"active pointer failure removes newly created destination");
 store.set=set;startInfinity();ok(saveUI.diag().state().infinity?.baseSeed===876&&store.get(aKey)==="infinity","retry commits both destination and active pointer");
 saveUI.el("campaignMode").onclick();ok(saveUI.diag().state().seed===987&&store.get(aKey)==="campaign","return to saved campaign");
 saveUI.el("new").onclick();saveUI.el("origin").value="adaptive";saveUI.el("seed").value="555";saveUI.el("birthRegion").value="lumen";
 store.set=(k,v)=>{if(k===cKey&&JSON.parse(v).seed===555)throw Error("new campaign quota");return set(k,v);};
 saveUI.el("begin").onclick();ok(saveUI.diag().state().seed===987&&saveUI.diag().mode()==="start"&&store.get(cKey)===campaignRaw,"failed replacement keeps existing campaign");
 store.set=set;saveUI.el("begin").onclick();ok(saveUI.diag().state().seed===555&&store.get(aKey)==="campaign"&&saveUI.errors.length===0,"new campaign retry succeeds");
 // Recovery after an interrupted cross-slot save, including both commit phases.
 const jKey="dna-world-save-switch-v01",newInf=a.E.serialize(a.E.createInfinity(876,1,0,"adaptive"));
 const crashJournal=(old,next=newInf)=>JSON.stringify({v:1,target:"infinity",prior:"campaign",old,next});
 const crash=(active,destination,old=oldInf,marker=crashJournal(old))=>{
   const initial=new Map([[cKey,campaignRaw],[aKey,active],[jKey,marker]]);
   if(destination!==null)initial.set(iKey,destination);
   return h(initial);
 };
 let beforeWrite=crash("campaign",oldInf);
 ok(beforeWrite.diag().state().seed===987&&beforeWrite.storage.get(iKey)===oldInf&&!beforeWrite.storage.has(jKey),"recover crash before destination write");
 let afterWrite=crash("campaign",newInf);
 ok(afterWrite.diag().state().seed===987&&afterWrite.storage.get(iKey)===oldInf&&!afterWrite.storage.has(jKey),"recover crash before active pointer commit");
 let afterNew=crash("campaign",newInf,null);
 ok(afterNew.diag().state().seed===987&&!afterNew.storage.has(iKey)&&!afterNew.storage.has(jKey),"recover interrupted creation removes only staged slot");
 let committed=crash("infinity",newInf);
 ok(committed.diag().state().infinity?.baseSeed===876&&committed.storage.get(iKey)===newInf&&!committed.storage.has(jKey),"committed switch survives crash before cleanup");
 let unrelated=crash("campaign",a.E.serialize(a.E.createInfinity(999,1,0,"adaptive")));
 let unrelatedRaw=unrelated.storage.get(iKey);unrelated.el("save").onclick();
 ok(unrelated.diag().state().seed===987&&unrelated.storage.get(iKey)===unrelatedRaw&&unrelated.storage.has(jKey)&&unrelated.el("save").textContent==="Save recovery needed","conflicting slot is not overwritten");
 let malformed=crash("campaign",oldInf,oldInf,"{broken");
 malformed.el("save").onclick();
 ok(malformed.storage.get(iKey)===oldInf&&malformed.storage.get(jKey)==="{broken"&&malformed.el("save").textContent==="Save recovery needed","invalid marker fails closed");
 ok(![beforeWrite,afterWrite,afterNew,committed,unrelated,malformed].some(x=>x.errors.length),"crash recovery UI has no runtime errors");
 // Terminal effects must reach audio before an immediate 2D or 3D victory dialog.
 for(const gpu of [false,true]){
   const terminal=a.E.create(55,0,"adaptive","lumen");
   for(const r of terminal.relays)r.active=false;
   for(const k of terminal.region.required){terminal.matter.evidence[k]={count:2,observed:true,confirmed:true};terminal.discoveries.push(k);}
   terminal.p.x=terminal.region.sanctuary.x;terminal.p.y=terminal.region.sanctuary.y;
   const h=makeHarness(sources,a.E.serialize(terminal),gpu),heard=[];
   h.audio.process=(fx)=>{for(const f of fx)if(f.kind==="mutation")heard.push(h.diag().mode());};
   h.key("KeyE");h.tick(3);h.key("KeyE",false);
   ok(h.diag().mode()==="victory"&&heard.includes("playing")&&!h.errors.length,"terminal audio before victory overlay "+gpu);
 }
 // ResizeObserver path: stable frame does not read layout; actual viewport or layout changes do.
 for(const gpu of [false,true]){
  let layout=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),gpu,true),cv=layout.el("world");
  layout.tick(2);let initial=cv.rectReads;
  ok(initial>0&&cv.width===900&&cv.height===600,"initial canvas size "+gpu);
  layout.tick(60);ok(cv.rectReads===initial,"stable canvas avoids 60 layout reads "+gpu);
  layout.resizeCanvas(390,520);layout.tick(1);ok(cv.width===390&&cv.height===520&&cv.rectReads===initial+1,"observer portrait resize "+gpu);
  layout.resizeCanvas(844,360,"window");layout.tick(1);ok(cv.width===844&&cv.height===360&&cv.rectReads===initial+2,"window landscape resize "+gpu);
  layout.el("touchToggle").onclick();layout.resizeCanvas(320,500,"none");
  layout.tick(1);ok(cv.width===320&&cv.height===500&&layout.errors.length===0,"touch layout invalidates "+gpu);
 }
 let fallback=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),false,false),fc=fallback.el("world");
 fallback.tick(1);fallback.resizeCanvas(420,320,"none");fallback.tick(1);
 ok(fc.width===420&&fc.height===320&&fallback.errors.length===0,"canvas resize without observer fallback");
 // GPU sizing has its own observer; backing size still follows DPR/quality without layout reads.
 let gpuLayout=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),true,true),gc=gpuLayout.el("world3d");
 gpuLayout.tick(2);let gpuReads=gc.rectReads;
 ok(gpuReads>0&&gc.width===900&&gc.height===600,"initial GPU canvas size");
 gpuLayout.tick(60);ok(gc.rectReads===gpuReads,"GPU stable layout avoids 60 rect reads");
 gpuLayout.resizeGPU(390,520);gpuLayout.tick(1);ok(gc.width===390&&gc.height===520&&gc.rectReads===gpuReads+1,"GPU observer changes CSS size");
 gpuLayout.setDPR(2);gpuLayout.tick(1);ok(gc.width===585&&gc.height===780&&gc.rectReads===gpuReads+1,"GPU DPR change without layout read");
 gpuLayout.el("qualityBtn").onclick();gpuLayout.el("qualityBtn").onclick();gpuLayout.tick(1);ok(gc.width===293&&gc.height===390,"GPU performance profile changes backing size");
 gpuLayout.resizeGPU(844,360,false);gpuLayout.el("viewBtn").onclick();gpuLayout.el("viewBtn").onclick();gpuLayout.tick(1);ok(gc.width===633&&gc.height===270,"GPU view toggle invalidates CSS size");
 ok(gpuLayout.errors.length===0,"GPU resize no runtime errors");
 const layout=gpuLayout.diag().layoutWorldLabels,labels=[{key:"ore",priority:0,distance:10,x:100,y:100,width:42},{key:"relay",priority:5,distance:50,x:100,y:100,width:56},{key:"survey",priority:4,distance:20,x:100,y:100,width:52}],blocked=[{left:75,right:125,top:90,bottom:110}],out=layout(labels,blocked,300,300);
 const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 ok(out.length===3&&out[0].key==="relay","world labels reserve objective first");
 ok(out.every(a=>!blocked.some(b=>overlap(a.rect,b)))&&out.every((a,i)=>out.slice(i+1).every(b=>!overlap(a.rect,b.rect))),"world labels avoid body and one another");
 ok(JSON.stringify(out)===JSON.stringify(layout(labels.slice().reverse(),blocked,300,300)),"world label order deterministic");
 ok(layout(labels,[{left:0,right:300,top:0,bottom:300}],300,300).length===0,"world labels yield to fully blocked body");
 const edgeLabel=layout([{key:"edge",priority:1,distance:1,x:3,y:40,width:48}],[],100,100)[0];
 ok(edgeLabel.rect.left>=2&&edgeLabel.rect.right<=98,"world labels clamp at viewport edge");
 const rect=gpuLayout.diag().playerBodyRect();
 ok(rect&&rect.right>rect.left&&rect.bottom>rect.top&&Object.values(rect).every(Number.isFinite),"actual renderer projects player body bounds");
 let gpuFallback=makeHarness(sources,a.E.serialize(a.E.create(73201,0)),true,false),gfc=gpuFallback.el("world3d");gpuFallback.tick(1);gpuFallback.resizeGPU(420,320,false);gpuFallback.tick(1);ok(gfc.width===420&&gfc.height===320&&gpuFallback.errors.length===0,"GPU resize without observer fallback");
 // Identical HUD labels must not be rewritten; touch status uses displayed source.
 let hudUI=makeHarness(sources,a.E.serialize(a.E.create(73201,0,"adaptive","stilldunes")),false);
 hudUI.el("touchToggle").onclick();hudUI.tick(12);
 const stableIds=["lifeTitle","lifeSub","regionName","regionSubtitle","regionFlavor","regionProgress","relayCount","lawCount","goalHint"],writes=stableIds.map(id=>hudUI.el(id).textWrites);
 hudUI.tick(60);ok(stableIds.every((id,i)=>hudUI.el(id).textWrites===writes[i]),"unchanged static HUD avoids repeated text writes");
 hudUI.el("regionName").textContent="stale";hudUI.tick(12);ok(hudUI.el("regionName").textContent!=="stale"&&hudUI.el("regionName").textContent.length>0,"HUD reconciles live text, not stale cache");
 ok(hudUI.el("touch-status-KeyQ").textContent===hudUI.el("qStatus").textContent&&hudUI.errors.length===0,"touch HUD remains synchronized");
 // Native Canvas call flow through the real fallback renderer (mock context, not pixels).
 for(const [region,alt] of [["lumen",0],["stilldunes",56],["glasswater",-28]]){
  const contactWorld=a.E.create(73201,1,"adaptive",region),contactUI=makeHarness(sources,a.E.serialize(contactWorld),false,false,true);
  const p=contactUI.diag().state().p,base={x:p.x+24,y:p.y+14,altitude:0,life:.2,max:.4,r:18,targetId:-1,contact:{x:p.x+7,y:p.y-5,altitude:alt}};
  const cx=base.contact.x,cy=base.contact.y-alt*.65;
  const cases=[["impact","#ffc078",{channel:"impact"}],["impact","#87caff",{channel:"energy"}],["weaponContact","#a9d8ff",{blocked:true,combo:1}],["partWound","#e3a081",{color:"#e3a081"}],["partBreak","#f1c68b",{color:"#f1c68b"}],["weaknessExploit","#e3a081",{color:"#e3a081"}]];
  for(const [kind,color,extra] of cases){const event={...base,kind,...extra},bytes=JSON.stringify(event),arcs=contactUI.captureFX([event]);ok(arcs.some(q=>q.color===color&&Math.abs(q.point[0]-cx)<1e-8&&Math.abs(q.point[1]-cy)<1e-8),"precise 2D "+kind+" uses recorded contact "+region);ok(JSON.stringify(event)===bytes,"2D presentation leaves event unchanged");}
  for(const nx of [-1,1]){const event={...base,kind:"weaponContact",channel:"energy",color:"#19bad1",combo:0,a:0,contact:{...base.contact,normal:{x:nx,y:0,z:0}}},lines=contactUI.captureFXLines([event]).filter(q=>q.color===event.color&&q.points.length===2);ok(lines.length===4,"fallback uses four contact streaks "+region);ok(lines.every(q=>(q.points[1][0]-cx)*nx>0),"fallback streaks follow recorded contact normal "+region);}
  const noContact={...base,kind:"partWound",color:"#e3a081"};delete noContact.contact;
  ok(contactUI.captureFX([noContact]).some(q=>q.color==="#e3a081"&&Math.abs(q.point[0]-p.x)<1e-8&&Math.abs(q.point[1]-(p.y-(p.altitude||0)*.65))<1e-8),"imprecise wound follows actor in 2D");
  const missing={...noContact,targetId:987654,altitude:alt};ok(contactUI.captureFX([missing]).some(q=>q.color==="#e3a081"&&Math.abs(q.point[0]-missing.x)<1e-8&&Math.abs(q.point[1]-(missing.y-alt*.65))<1e-8),"2D wound fallback uses recorded altitude");
  ok(contactUI.errors.length===0,"2D contact fixture no runtime errors");
 }
 let scripts=[...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1].trim());ok(scripts.length===sources.length&&scripts.every((x,i)=>x===sources[i].trim()),"standalone equals modules");ok([...a.errors,...b.errors,...c.errors,...d.errors,...e.errors,...f.errors,...g.errors,...j.errors,...k.errors,...glUI.errors].length===0,"no simulated UI errors");return {uiChecks:n,simulatedFrames:a.count()+b.count()+c.count()+d.count()+e.count()+f.count()+g.count()+j.count()+k.count()+glUI.count()+rh1.count()+rh2.count()+rh3.count()+evoUI.count()+evoReload.count()+stUI.count()+sfUI.count()+srUI.count()+speciesUI.count()+reloadSpecies.count()+lineUI.count(),errors:[...a.errors,...b.errors,...c.errors,...d.errors,...e.errors,...f.errors,...g.errors,...j.errors,...k.errors,...glUI.errors]};
}
const root=path.resolve(__dirname,'..');const sources=['visual-genesis.js','skill-dna.js','matter-dna.js','world-dna.js','ecology-dna.js','memory-dna.js','audio-dna.js','weapon-art.js','engine.js','gpu-scene.js','genome-exchange.js','journey.js'].map(f=>fs.readFileSync(path.join(root,'src',f),'utf8'));console.log(runUI(sources,fs.readFileSync(path.join(root,'play.html'),'utf8')));
