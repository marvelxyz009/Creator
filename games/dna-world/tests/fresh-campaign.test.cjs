// Fresh campaign acceptance: no fixture teleports, HP overrides, disabled AI,
// injected discoveries or forced victories. A deterministic input driver reads
// the same world coordinates exposed by diagnostics; it is not a player AI feature.
const fs=require("node:fs"),path=require("node:path");
const g={},root=path.resolve(__dirname,"../src"),read=f=>fs.readFileSync(path.join(root,f),"utf8"),perf={now:()=>0};
new Function("document","performance","globalThis",read("visual-genesis.js"))({createElement:()=>({getContext:()=>({})})},perf,g);
for(const f of ["skill-dna.js","matter-dna.js","world-dna.js","ecology-dna.js","memory-dna.js","engine.js"])new Function("globalThis","module","performance",read(f))(g,undefined,perf);
const E=g.makeDNAEngine(g.DNAVisual),W=g.DNAWorld,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function play(seed,family,dt=1/60){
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
     tick({x:dx/n,y:dy/n,sprint:w.p.energy>35});
   }return false;
 }
 function requireStage(ok,stage){
   if(!ok)throw Error(JSON.stringify({seed,family,dt,region:w.region.id,stage,hp:w.p.hp,clock:w.clock,status:w.status,pos:[w.p.x,w.p.y],log}));
 }
 for(const region of ["lumen","glasswater","stilldunes"]){
   requireStage(w.region.id===region&&w.status==="playing","enter");
   let start=w.clock;
   for(const id of w.region.required){
     let node=w.matter.nodes.filter(n=>n.material.family===W.familyForRule[id]).sort((a,b)=>dist(w.p,a)-dist(w.p,b))[0];
     requireStage(node&&go(node,72),"approach "+id);
     for(let t=0;t<Math.ceil(15/dt)&&w.status==="playing"&&!w.matter.evidence[id]?.confirmed;t++)tick({weapon:W.ruleAction[id],attack:true,ax:node.x,ay:node.y});
     requireStage(w.matter.evidence[id]?.confirmed&&w.discoveries.includes(id),"confirm "+id);
   }
   for(const relay of w.relays){
     requireStage(go(relay,78),"approach relay "+relay.id);
     for(let t=0;t<Math.ceil(2/dt)&&relay.active&&w.status==="playing";t++)tick({interact:true});
     requireStage(!relay.active,"sever relay "+relay.id);
   }
   requireStage(E.knowledgeReady(w)&&go(w.region.sanctuary,76),"approach sanctuary");
   for(let t=0;t<Math.ceil(1/dt)&&w.status==="playing";t++)tick({interact:true});
   requireStage(w.status==="victory"&&w.outcome==="restored"&&!w.enemies[6].dead&&w.p.hp>0,"restoration victory");
   log.push({region,seconds:+(w.clock-start).toFixed(2),hp:+w.p.hp.toFixed(2),laws:[...w.region.required]});
   let restored=E.restore(E.serialize(w));
   requireStage(restored&&restored.history.length===log.length&&restored.status==="victory","save/restore completed region");
   w=restored;
   if(region!=="stilldunes"){const next=E.advance(w);requireStage(next&&next.history.length===log.length,"advance");w=next;}
 }
 requireStage(E.campaignLegacy(w).closed&&E.campaignLegacy(w).evidence.restored===3&&E.advance(w)===null,"campaign closed");
 requireStage(E.chooseLegacy(w,"restoration"),"choose earned reflection");
 w=E.restore(E.serialize(w));
 requireStage(w&&E.campaignLegacy(w).selected==="restoration"&&w.history.length===3,"reflection survives save");
 return {seed,family,dt,steps,regions:log,ending:E.campaignLegacy(w).selected,coreCount:E.coreStudy(w).count};
}
console.log(JSON.stringify(play(42,0)));
