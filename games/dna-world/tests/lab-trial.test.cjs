const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"../src"),scope={};const doc={createElement:()=>({getContext:()=>({})})};for(const name of ["visual-genesis","skill-dna","matter-dna","world-dna","ecology-dna","memory-dna","engine","genome-exchange"])new Function("document","performance","globalThis",fs.readFileSync(path.join(root,name+".js"),"utf8"))(doc,performance,scope);
const V=scope.DNAVisual,E=scope.makeDNAEngine(V),X=scope.DNAGenomeExchange;let n=0;const ok=(q,m)=>{if(!q)throw Error(m);n++};
for(let i=0;i<12;i++){let g=V.combine(V.pure(i*117,i,i%6),V.pure(0xffffffff-i,(i+5)%12,(i+2)%6),.35),raw=JSON.stringify(g),biome=["lumen","glasswater","stilldunes"][i%3],w=X.createTrial(raw,V,E,i,biome);ok(w&&w.region.id===biome,"trial "+i);ok(JSON.stringify(w.p.genome.genes)===JSON.stringify(g.genes),"exact genes "+i);ok(JSON.stringify(V.morph(w.p.genome))===JSON.stringify(V.morph(g)),"exact morph "+i);ok(w.p.hp===E.stats(g).hp,"hp "+i);let before=w.clock;for(let k=0;k<60;k++)E.step(w,{x:1,y:0,attack:k%15===0},1/60);ok(w.clock>before&&Number.isFinite(w.p.x)&&Number.isFinite(w.p.hp),"actual simulation "+i);}
ok(!X.createTrial("{}",V,E,1,"lumen"),"bad genome");let raw=JSON.stringify(V.pure(1,0,0));for(let [seed,b] of [[-1,"lumen"],[1.5,"lumen"],[4294967296,"lumen"],[1,"bad"]])ok(!X.createTrial(raw,V,E,seed,b),"bad params");
console.log(n+" Lab trial engine checks passed");

function testTrialUI(j){
 const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{value:"",textContent:"",disabled:false,focus(){}});return elements.get(id)};
 const storage=new Map(),localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null};
 const uiCode=j.slice(j.indexOf("function readSlot("),j.indexOf("function infinityDialog("));
 const ui=new Function("$","E","V","globalThis","localStorage","setTimeout",`let w=null,labTrial=null,mode="playing",pointer={},acc=0,speciesSelected="",terrain=null,saveKey="campaign",infinityKey="infinity",activeKey="active";const canvas={focus(){}},gpuOn=()=>true;function changeMode(m){mode=m}function hud(){}function startDialog(){mode="start"}function endDialog(){mode=w.status} ${uiCode} return {setWorld:x=>w=x,world:()=>w,mode:()=>mode,save,labDialog,exitLabTrial,labEndDialog,switchWorld};`)($,E,V,scope,localStorage,()=>{});
 const campaign=E.create(99,1,"adaptive","lumen"),inf=E.createInfinity(17,1,1,"adaptive");ui.setWorld(inf);ok(ui.save(),"infinity slot");ui.setWorld(campaign);ok(ui.save(),"campaign slot");
 function setup(raw,seed,biome){ui.labDialog();$("labGenome").value=raw;$("labSeed").value=String(seed);$("labRegion").value=biome;$("labBegin").onclick();}
 const raw=JSON.stringify(V.pure(1,0,0));
 setup(raw,12,"glasswater");ok(ui.world()!==campaign&&ui.world().region.id==="glasswater","UI starts isolated world");
 let snapshot=JSON.stringify([...storage]);for(let k=0;k<60;k++)E.step(ui.world(),{x:1},1/60);ok(ui.save(),"trial autosave is no-op");ok(JSON.stringify([...storage])===snapshot,"no slot writes");ok(!ui.switchWorld(inf),"guard switching during trial");ok($("save").disabled&&$("campaignMode").disabled,"disable persistent actions");
 setup("{}",13,"stilldunes");ok(ui.mode()==="lab-menu"&&ui.world().seed===12,"invalid import rejected");setup(raw,13,"stilldunes");ok(ui.world().seed===13,"replay setup");ui.world().pending={};ui.exitLabTrial();ok(ui.world().seed===13,"mutation blocks exit");ui.world().pending=null;ui.world().status="defeat";ui.labEndDialog();$("labExit").onclick();ok(ui.world()===campaign,"restore exact prior world");ok(JSON.stringify([...storage])===snapshot,"preserve slots on exit");ok(!$("save").disabled,"restore controls");
 ui.setWorld(inf);setup(raw,14,"lumen");const snap2=JSON.stringify([...storage]);ui.exitLabTrial();ok(ui.world()===inf,"restore infinity");ok(JSON.stringify([...storage])===snap2,"infinity unchanged");
 ui.setWorld(null);const snap3=JSON.stringify([...storage]);setup(raw,15,"lumen");ok(ui.world().seed===15,"start with no prior world");ui.exitLabTrial();ok(ui.world()===null&&ui.mode()==="start","return to Genesis");ok(JSON.stringify([...storage])===snap3,"no writes without prior world");
 // Failed save must leave persistent world untouched.
 ui.setWorld(campaign);const original=localStorage.setItem;localStorage.setItem=()=>{throw Error("quota")};setup(raw,16,"lumen");ok(ui.world()===campaign&&ui.mode()==="lab-menu","failed save prevents trial");localStorage.setItem=original;
}
testTrialUI(fs.readFileSync(path.join(root,"journey.js"),"utf8"));
console.log(n+" Lab trial engine and UI isolation checks passed");
