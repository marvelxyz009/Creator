// Fresh campaign acceptance: no fixture teleports, HP overrides, disabled AI,
// injected discoveries or forced victories. A deterministic input driver reads
// the same world coordinates exposed by diagnostics; it is not a player AI feature.
const fs=require("node:fs"),path=require("node:path");
const g={},root=path.resolve(__dirname,"../src"),read=f=>fs.readFileSync(path.join(root,f),"utf8"),perf={now:()=>0};
new Function("document","performance","globalThis",read("visual-genesis.js"))({createElement:()=>({getContext:()=>({})})},perf,g);
for(const f of ["skill-dna.js","matter-dna.js","world-dna.js","ecology-dna.js","memory-dna.js","engine.js"])new Function("globalThis","module","performance",read(f))(g,undefined,perf);
const E=g.makeDNAEngine(g.DNAVisual),W=g.DNAWorld,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function play(seed,family,dt=1/60,full=false,evade=false,social=false,conquest=null){
 let w=E.create(seed,family,"guardian"),log=[],steps=0;
 const tick=(input={})=>{if(w.pending)E.decide(w,false);E.step(w,{timedSkills:true,...input},dt);steps++};
 function pathTo(goal,radius){
   const stride=32,nx=44,ny=28,pts=Array.from({length:nx*ny},(_,i)=>({x:32+(i%nx)*stride,y:32+Math.floor(i/nx)*stride})),p=w.p;
   const walls=E.regionObstacles(w),bad=q=>walls.some(o=>dist(o,q)<o.r+21)||(w.region.water&&dist(w.region.water,q)<w.region.water.radius+6);
   const hostiles=w.enemies.filter(a=>!a.dead&&(a.boss||["warden","hunter"].includes(a.eco?.role)));
   const risk=q=>hostiles.reduce((s,a)=>s+Math.max(0,1-dist(a,q)/165)*(a.boss?8:2.5),0);
   const start=pts.map((q,i)=>[dist(q,p),i]).filter(([,i])=>!bad(pts[i])).sort((a,b)=>a[0]-b[0])[0]?.[1];
   if(start===undefined)return [];
   const ds=new Float64Array(pts.length).fill(Infinity),prev=new Int32Array(pts.length).fill(-1),open=[start];ds[start]=0;let end=-1;
   const score=i=>ds[i]+Math.max(0,dist(pts[i],goal)-radius);
   while(open.length){
     open.sort((a,b)=>score(b)-score(a));const k=open.pop(),q=pts[k];
     if(dist(q,goal)<=radius&&E.clearShot(w,q,goal)){end=k;break;}
     for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
       if(!dx&&!dy)continue;let x=k%nx+dx,y=Math.floor(k/nx)+dy;
       if(x<0||x>=nx||y<0||y>=ny)continue;let j=y*nx+x,v=pts[j];
       if(bad(v)||bad({x:(v.x+q.x)/2,y:(v.y+q.y)/2}))continue;
       let c=ds[k]+dist(q,v)*(1+risk(v));if(c<ds[j]){ds[j]=c;prev[j]=k;if(!open.includes(j))open.push(j);}
     }
   }
   if(end<0)return [];let route=[];while(end!==-1){route.unshift(pts[end]);end=prev[end];}return route;
 }
 function go(goal,radius){
   let route=[];for(let t=0;t<Math.ceil(65/dt)&&w.status==="playing";t++){
     if(dist(w.p,goal)<radius&&E.clearShot(w,w.p,goal))return true;
     if(t%Math.round(.5/dt)===0||!route.length)route=pathTo(goal,radius-7);
     while(route.length&&dist(w.p,route[0])<14)route.shift();
     let q=route[0]||goal,dx=q.x-w.p.x,dy=q.y-w.p.y,n=Math.hypot(dx,dy)||1;
     // Respond to already-started enemy windups using legal movement and dodge input.
     let imminent=evade&&w.enemies.some(a=>!a.dead&&dist(a,w.p)<160&&((a.wind>0&&a.wind<.2)||(a.queued?.wait>0&&a.queued.wait<.18)));
     tick({x:dx/n,y:dy/n,sprint:w.p.energy>35,dodge:imminent&&w.p.energy>=22});
   }return false;
 }
 function requireStage(ok,stage){
   if(!ok)throw Error(JSON.stringify({seed,family,dt,region:w.region.id,stage,hp:w.p.hp,clock:w.clock,status:w.status,pos:[w.p.x,w.p.y],log}));
 }
 for(const region of ["lumen","glasswater","stilldunes"]){
   requireStage(w.region.id===region&&w.status==="playing","enter");
   let start=w.clock;
   for(const id of [...(conquest===region?[]:w.region.required),...(full&&region==="glasswater"?["stasis"]:[])]){
     let node=w.matter.nodes.filter(n=>n.material.family===W.familyForRule[id]).sort((a,b)=>dist(w.p,a)-dist(w.p,b))[0];
     requireStage(node&&go(node,72),"approach "+id);
     for(let t=0;t<Math.ceil(15/dt)&&w.status==="playing"&&!w.matter.evidence[id]?.confirmed;t++)tick({weapon:W.ruleAction[id],attack:true,ax:node.x,ay:node.y});
     requireStage(w.matter.evidence[id]?.confirmed&&w.discoveries.includes(id),"confirm "+id);
   }
   function proveRelation(relay,verified){
     const done=()=>verified?relay.verified:relay.observed;
     for(let attempt=0;attempt<4&&!done()&&w.status==="playing";attempt++){
       const target=w.enemies.filter(e=>!e.dead&&!e.boss&&e.group===relay.id).sort((a,b)=>dist(w.p,a)-dist(w.p,b))[0];
       if(!target){if(verified){go(relay,78);tick({interact:true});}break;}
       if(!go(target,170))break;
       for(let t=0;t<Math.ceil(2/dt)&&!done()&&!target.dead&&w.status==="playing";t++)tick({weapon:2,attack:true,ax:target.x,ay:target.y,az:E.altitude(target)});
     }
     requireStage(done(),"relation "+(verified?"verified":"observed"));
   }
   for(const relay of w.relays){
     if(full&&region==="lumen"&&relay.id===0)proveRelation(relay,false);
     requireStage(go(relay,78),"approach relay "+relay.id);
     for(let t=0;t<Math.ceil(2/dt)&&relay.active&&w.status==="playing";t++)tick({interact:true});
     requireStage(!relay.active,"sever relay "+relay.id);
     if(full&&region==="lumen"&&relay.id===0)proveRelation(relay,true);
   }
   // Learn through actual gifts and an accepted DNA offer, not seeded social counters.
   if(social&&region!=="stilldunes"){
     let prior=w.ecology.symbioses;
     for(let attempt=0;attempt<8&&w.status==="playing";attempt++){
       let target=w.enemies.filter(a=>!a.dead&&a.eco&&a.eco.role!=="warden"&&a.eco.age>=18&&!E.submerged(a)&&(!w.region.water||dist(a,w.region.water)>w.region.water.radius+45)).sort((a,b)=>dist(a,w.p)-dist(b,w.p))[0];
       if(!target||!go(target,65))break;
       for(let t=0;t<180&&w.status==="playing";t++){
         if(dist(w.p,target)>82)break;
         tick({offer:true});
         if(w.pending)E.decide(w,w.mutations===0);
         let e=E.nearbyEcology(w);
         if(e&&E.bondCompanion(w,e.id))break;
         if(E.companionState(w)&&w.ecology.symbioses>prior)break;
       }
       if(w.ecology.symbioses>prior&&(E.companionState(w)||attempt>=2))break;
     }
     requireStage(w.ecology.symbioses>prior,"share energy "+region);
   }
   let guardianPhases=null;
   if(conquest===region){
     // Fight the active guardian without pacifying it by learning the local laws.
     const boss=w.enemies[6];requireStage(!E.knowledgeReady(w)&&E.guardianPhase(w,boss)===1,"active guardian");
     requireStage(go(boss,235),"approach active guardian");let phases=new Set();
     for(let i=0;i<Math.ceil(120/dt)&&w.status==="playing";i++){
       let p=w.p,dx=boss.x-p.x,dy=boss.y-p.y,d=Math.hypot(dx,dy)||1,phase=E.guardianPhase(w,boss);phases.add(phase);
       const b=boss.bioPlan,imminent=b&&b.wait<.22;
       const radial=d<170?-1:d>240?1:0,side=imminent?1:0;
       tick({x:dx/d*radial-dy/d*side,y:dy/d*radial+dx/d*side,weapon:2,attack:!imminent&&d<290,ax:boss.x,ay:boss.y,az:E.altitude(boss),dodge:!!imminent&&p.energy>=22,sprint:d<170});
     }
     guardianPhases=[...phases];
     requireStage(w.status==="victory"&&w.outcome==="conquered"&&boss.dead&&w.p.hp>0&&phases.has(1)&&phases.has(2)&&phases.has(3),"active guardian conquest "+JSON.stringify({boss:boss.hp,phases:guardianPhases}));
   }else{
   requireStage(E.knowledgeReady(w)&&go(w.region.sanctuary,76),"approach sanctuary");
   for(let t=0;t<Math.ceil(1/dt)&&w.status==="playing";t++)tick({interact:true});
   requireStage(w.status==="victory"&&w.outcome==="restored"&&!w.enemies[6].dead&&w.p.hp>0,"restoration victory");}
   log.push({region,seconds:+(w.clock-start).toFixed(2),hp:+w.p.hp.toFixed(2),laws:w.region.required.filter(id=>w.discoveries.includes(id)),...(guardianPhases?{guardianPhases,route:w.outcome}:{})});
   let restored=E.restore(E.serialize(w));
   requireStage(restored&&restored.history.length===log.length&&restored.status==="victory","save/restore completed region");
   w=restored;
   if(region!=="stilldunes"){const next=E.advance(w);requireStage(next&&next.history.length===log.length,"advance");w=next;}
 }
 requireStage(E.campaignLegacy(w).closed&&E.campaignLegacy(w).evidence.restored===(conquest?2:3)&&E.advance(w)===null,"campaign closed");
 let alternatives=null;
 if(social){
   const l=E.campaignLegacy(w);alternatives={evidence:l.evidence,verified:[]};
   requireStage(l.choices.find(c=>c.id==="symbiosis").eligible&&l.choices.find(c=>c.id==="transformation").eligible&&l.evidence.exchangeRegions>=2&&l.evidence.bondRegions>=1&&l.evidence.mutations>0,"earned social choices");
   // Independently choose each reflection from the same legitimately completed save.
   for(const id of ["symbiosis","transformation"]){
     let c=E.restore(E.serialize(w));requireStage(E.chooseLegacy(c,id),"choose "+id);
     c=E.restore(E.serialize(c));requireStage(c&&E.campaignLegacy(c).selected===id&&JSON.stringify(c.history)===JSON.stringify(w.history)&&!E.chooseLegacy(c,"restoration"),"persist and lock "+id);
     alternatives.verified.push(id);
   }
 }
 if(conquest)requireStage(w.history[["lumen","glasswater","stilldunes"].indexOf(conquest)].route==="conquered"&&E.campaignLegacy(w).evidence.conquered===1&&w.mutations===0,"conquest evidence without mutation");
 requireStage(E.chooseLegacy(w,conquest?"transformation":"restoration"),"choose earned reflection");
 w=E.restore(E.serialize(w));
 requireStage(w&&E.campaignLegacy(w).selected===(conquest?"transformation":"restoration")&&w.history.length===3,"reflection survives save");
 let source=null;
 if(full){
   requireStage(E.coreStudy(w).complete,"seven cores");
   const before=JSON.stringify(w.history),field=E.createSourceField(w);
   requireStage(field,"source field starts");
   const fieldTick=(input={})=>E.sourceFieldStep(field,input,dt);
   for(const weapon of [1,1,3,3,3,3,3]){
     let state=E.sourceFieldStatus(field),goal=state.target;
     for(let i=0;i<Math.ceil(10/dt)&&dist(field.p,goal)>55;i++){
       let dx=goal.x-field.p.x,dy=goal.y-field.p.y,n=Math.hypot(dx,dy)||1;fieldTick({x:dx/n,y:dy/n});
     }
     requireStage(dist(field.p,goal)<60,"source walk");
     for(let i=0;i<Math.ceil(.7/dt);i++)fieldTick({weapon});
     fieldTick({attack:true,ax:goal.x,ay:goal.y});
     for(let i=0;i<Math.ceil(2/dt)&&E.sourceFieldStatus(field).turns===state.turns;i++)fieldTick();
     requireStage(E.sourceFieldStatus(field).turns===state.turns+1,"source contact "+state.turns);
   }
   source=E.sourceFieldStatus(field);requireStage(source.status==="resolved"&&JSON.stringify(w.history)===before,"physical Source complete");
   E.closeSourceField(field);w=E.restore(E.serialize(w));
   requireStage(w&&E.sourceStatus(w).status==="resolved","source save");
 }
 return {seed,family,dt,steps,regions:log,ending:E.campaignLegacy(w).selected,...(alternatives?{alternatives}:{}),coreCount:E.coreStudy(w).count,source:source&&{status:source.status,turns:source.turns,reserve:source.reserve}};
}
console.log(JSON.stringify(play(42,0)));
// Cover the default seed, zero seed, and additional biological frames.
// All cases must pass; no filtering based on the outcome.
for(const [seed,family] of [[42,0],[73201,0],[0,1],[99,4],[42,11]])console.log(JSON.stringify(play(seed,family,1/60,true)));

// Keep the original six routes above; expand the default seed to all twelve body frames.
// Mycel (6) dies on the unresponsive navigation-only driver; legal evasive input resolves it.
for(let family=0;family<12;family++)console.log(JSON.stringify(play(73201,family,1/60,true,true)));
// Independently persist both additional reflections, using actual ecological interaction.
for(const seed of [42,73201,99])console.log(JSON.stringify(play(seed,0,1/60,false,true,true)));

// The alternate Transformation route can also be earned through actual guardian combat.
for(const region of ["lumen","glasswater","stilldunes"])for(const seed of [42,73201,99])console.log(JSON.stringify(play(seed,0,1/60,false,true,false,region)));
