// DOM/canvas mock: validates controls and state flow, not real pixels or FPS.
const fs=require('node:fs'),path=require('node:path');
function makeHarness(sources,saved=null){
 const [visual,skill,matter,world,audio,art,engine,ui]=sources;
 let now=0,frame=null,errors=[],nodes=new Map(),events={},storage=new Map(),frames=0;
 if(saved)storage.set("dna-world-journal-v04",saved);
 const cc=new Proxy({}, {get(t,k){if(k in t)return t[k];if(k==="createRadialGradient"||k==="createLinearGradient")return()=>({addColorStop(){}});return()=>{};}});
 class El{constructor(tag="div"){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.hidden=false;this.textContent="";this.value="";this.width=240;this.height=196;this.listeners={};this.classList={toggle(){}}}
 getContext(){return cc}getBoundingClientRect(){return {width:900,height:600,left:0,top:0}}
 get innerHTML(){return this._html||""}set innerHTML(v){this._html=v;this.children=[];for(let m of v.matchAll(/id="([^"]+)"/g))nodes.set(m[1],new El())}
 append(...v){this.children.push(...v)}prepend(...v){this.children.unshift(...v)}replaceChildren(...v){this.children=[...v]}
 querySelectorAll(q){return this.children.filter(x=>q==="button"&&x.tagName==="BUTTON")}focus(){}setPointerCapture(){}addEventListener(k,f){this.listeners[k]=f}matches(){return false}}
 const buttons=Array.from({length:4},()=>new El("button"));
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,new El(id==="world"||id==="minimap"?"canvas":"div"));return nodes.get(id)},createElement:tag=>new El(tag),querySelectorAll:q=>q==="[data-weapon]"?buttons:[]};
 const glob={addEventListener:(k,f)=>events[k]=f},performance={now:()=>now},con={error:(...args)=>errors.push(args.map(String).join(" ")),log:()=>{}};
 new Function("document","performance","globalThis",visual)(document,performance,glob);
 glob.DNAVisual.bake=()=>({width:160,height:100,anchorX:80,anchorY:96});glob.DNAVisual.request=glob.DNAVisual.bake;glob.DNAVisual.pump=()=>{};
 for(let src of [skill,matter,world,audio,art,engine])new Function("globalThis","module",src)(glob,undefined);
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 new Function("document","window","globalThis","localStorage","performance","devicePixelRatio","requestAnimationFrame","setTimeout","console",ui)(document,glob,glob,localStorage,performance,1,f=>{frame=f},()=>0,con);
 const el=id=>document.getElementById(id),diag=()=>glob.dnaWorldDiagnostics;
 return {el,diag,errors,storage,buttons,E:glob.makeDNAEngine(glob.DNAVisual,glob.DNASkills,glob.DNAMatter),V:glob.DNAVisual,tick(n=1){for(let i=0;i<n;i++){now+=17;if(!frame)throw Error("animation callback missing");let f=frame;frame=null;f(now);frames++;}},key(code,down=true){events[down?"keydown":"keyup"]({code,target:el("world"),preventDefault(){}})},count:()=>frames};
}
function runUI(sources,standalone){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++},h=saved=>makeHarness(sources,saved);
 let a=h();ok(a.diag().mode()==="start","new life");ok(a.el("choices").children.length===12,"12 frames");a.el("origin").value="adaptive";a.el("seed").value="73201";a.el("begin").onclick();a.tick(8);ok(a.diag().mode()==="playing"&&a.errors.length===0,"start: "+a.errors.join(" "));
 let oldArt=a.el("weaponPortrait").innerHTML;ok(oldArt.includes("<svg"),"portrait");
 a.key("Digit4");a.tick(9);a.key("Digit4",false);ok(a.diag().state().p.equipped===3,"keyboard equip");ok(a.el("weaponName").textContent.includes("Focus"),"weapon HUD");ok(a.el("weaponPortrait").innerHTML!==oldArt,"portrait changed");
 a.buttons[2].onclick();ok(a.diag().state().p.equipped===2,"click equip");a.key("KeyD");a.tick(35);a.key("KeyD",false);ok(a.diag().state().p.x>150,"move");a.key("KeyQ");a.tick(4);a.key("KeyQ",false);ok(a.diag().state().p.pulse>0,"Q");a.key("KeyR");a.tick(4);a.key("KeyR",false);ok(a.diag().state().p.reserve>0,"R");
 a.key("KeyF");ok(a.diag().mode()==="forge","empty forge");ok(a.el("forgeList").innerHTML.includes("No samples"),"empty state");a.key("Escape");ok(a.diag().mode()==="playing","close forge");a.el("save").onclick();let b=h(a.storage.get("dna-world-journal-v04"));b.tick(9);ok(b.diag().state().p.equipped===2&&b.errors.length===0,"reload weapon");
 let w=a.E.create(42,0);let node=w.matter.nodes[0];w.p.x=node.x;w.p.y=node.y;let c=h(a.E.serialize(w));c.tick(9);ok(c.el("interaction").textContent.includes("Sample"),"sample prompt");c.key("KeyE");c.tick(9);c.key("KeyE",false);ok(c.diag().state().matter.inventory.length===1,"collect");c.el("forgeBtn").onclick();ok(c.diag().mode()==="forge","open forge");ok(c.el("forgePreview").innerHTML.includes("Composite"),"forge preview");ok((c.el("forgePreview").innerHTML.match(/<svg/g)||[]).length===2,"forge portraits");c.el("forgeApply").onclick();c.tick(9);ok(c.diag().state().matter.inventory.length===0&&c.diag().state().p.weapons[0].reforges===1,"forge commit");
 let w2=a.E.create(20,0);w2.drops.push({x:w2.p.x+1,y:w2.p.y,genome:a.V.pure(92,8,3),id:0});let d=h(a.E.serialize(w2));d.key("KeyE");d.tick(3);d.key("KeyE",false);ok(d.diag().mode()==="mutation","old mutation flow");ok(d.el("skillDiff").children.length===2,"mutation augmented skills");d.el("accept").onclick();d.tick(9);ok(d.diag().state().p.genome.lineage.generation===1&&d.errors.length===0,"mutate");
 ok(a.diag().state().region.id==="lumen"&&a.el("regionName").textContent==="Lumen Root Basin","default region");
 let e=h();e.el("origin").value="adaptive";e.el("seed").value="42";e.el("birthRegion").value="glasswater";e.el("begin").onclick();e.tick(9);ok(e.diag().state().region.id==="glasswater"&&e.el("regionName").textContent==="Glasswater Expanse","choose region");ok(e.el("localObjectives").innerHTML.includes("Charge accumulation"),"local objectives");ok(e.el("lawCount").textContent==="0/12","12 laws");
 let rest=a.E.create(55,0,"adaptive","lumen");for(let r of rest.relays)r.active=false;for(let k of rest.region.required){rest.matter.evidence[k]={count:2,observed:true,confirmed:true};rest.discoveries.push(k);}rest.p.x=rest.region.sanctuary.x;rest.p.y=rest.region.sanctuary.y;let f=h(a.E.serialize(rest));f.tick(9);ok(f.el("interaction").textContent.includes("Restore sanctuary"),"restoration prompt");f.key("KeyE");f.tick(3);f.key("KeyE",false);ok(f.diag().mode()==="victory"&&f.diag().state().outcome==="restored","restore via UI");ok(f.el("dialog").innerHTML.includes("Restored"),"chronicle outcome");f.el("nextRegion").onclick();f.tick(9);ok(f.diag().mode()==="playing"&&f.diag().state().region.id==="glasswater","advance via UI");ok(f.diag().state().history.length===1&&f.diag().state().discoveries.length>=2,"history persists");
 let scripts=[...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1].trim());ok(scripts.length===8&&scripts.every((x,i)=>x===sources[i].trim()),"standalone equals modules");ok([...a.errors,...b.errors,...c.errors,...d.errors,...e.errors,...f.errors].length===0,"no simulated UI errors");return {uiChecks:n,simulatedFrames:a.count()+b.count()+c.count()+d.count()+e.count()+f.count(),errors:[...a.errors,...b.errors,...c.errors,...d.errors]};
}
const root=path.resolve(__dirname,'..');const sources=['visual-genesis.js','skill-dna.js','matter-dna.js','world-dna.js','audio-dna.js','weapon-art.js','engine.js','journey.js'].map(f=>fs.readFileSync(path.join(root,'src',f),'utf8'));console.log(runUI(sources,fs.readFileSync(path.join(root,'play.html'),'utf8')));
