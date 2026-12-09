const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),C=require('../src/ecology-dna.js')(),N=require('../src/memory-dna.js')(),E=require('../src/engine.js')(V,S,M,W,C,N);
let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++;};
function tick(w,count=1){for(let i=0;i<count;i++){w.clock+=.5;C.tick(w,.5,V,{effect(){},hurtPlayer(){},naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});}}
let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),[a,b]=fa.filter(e=>e.eco.role==='grazer'),[p0,p1,p2]=w.ecology.patches,n0=w.matter.nodes.find(x=>x.id===p0.id),n1=w.matter.nodes.find(x=>x.id===p1.id);
for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
for(let p of w.ecology.patches){p.amount=0;p.regen=0;}p0.amount=p0.capacity;
a.x=n0.x;a.y=n0.y;a.eco.homePatch=p0.id;a.eco.reserve=30;b.x=n0.x+70;b.y=n0.y;b.eco.reserve=95;w.p.x=w.p.y=55;
const gene=JSON.stringify(b.genome);
tick(w);ok(C.routineStatus(w,b)?.count===1&&!C.routineStatus(w,b).established,'one feeding not a routine');
tick(w,7);ok(C.routineStatus(w,b)?.count===1,'rapid feeding cannot inflate observations');
a.eco.reserve=30;tick(w);ok(C.routineStatus(w,b)?.count===2,'second independent report');
a.eco.reserve=30;tick(w,8);ok(C.routineStatus(w,b)?.established&&C.routineStatus(w,b).count===3,'third report establishes routine');
ok(!C.learningStatus(w,b).food,'no fabricated firsthand memory');ok(JSON.stringify(b.genome)===gene,'no genetic change');ok(C.summary(w).routineLearners===1,'summary exposes learner');
let restored=E.restore(E.serialize(w));ok(restored&&C.routineStatus(restored,restored.enemies.find(e=>e.id===b.id))?.established,'routine survives save roundtrip');
for(let [key,val] of [['count',7],['count',0],['tick',w.ecology.ticks+1],['patch','invalid'],['source',C.individualKey(w,b)]]){let raw=JSON.parse(E.serialize(w));raw.enemies.find(e=>e.id===b.id).eco.routine[key]=val;ok(!E.restore(JSON.stringify(raw)),'reject malformed '+key);}
let raw=JSON.parse(E.serialize(w));delete raw.enemies.find(e=>e.id===b.id).eco.routine;ok(!!E.restore(JSON.stringify(raw)),'legacy save accepted');
for(let e of fa){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.homePatch=p2.id;e.eco.migrationTarget=null;e.eco.moveCD=100;}tick(w,81);
ok(!C.signalStatus(w,b).food&&C.routineStatus(w,b)?.established,'routine outlasts temporary cue');
b.x=650;b.y=450;b.eco.reserve=45;n0.x=725;n0.y=450;n1.x=585;n1.y=450;let equal=Math.min(p0.capacity,p1.capacity)*.8;p0.amount=p1.amount=equal;delete b.eco.learning;
let control=JSON.parse(JSON.stringify(w)),bc=control.enemies.find(e=>e.id===b.id);delete bc.eco.routine;tick(w);tick(control);
ok(b.eco.intent.kind==='forage'&&bc.eco.intent.kind==='forage','both forage');ok(b.eco.intent.target===p0.id&&bc.eco.intent.target===p1.id,'established routine changes actual choice after cue expires');ok(!C.learningStatus(w,b).food,'choice alone does not teach personal memory');
let depleted=JSON.parse(JSON.stringify(w)),bd=depleted.enemies.find(e=>e.id===b.id);depleted.ecology.patches.find(p=>p.id===p0.id).amount=0;tick(depleted);ok(bd.eco.intent.target===p1.id,'scarcity overrides routine');
w.ecology.ticks=b.eco.routine.tick+361;ok(!C.routineStatus(w,b),'routine expires without reinforcement');

 // Same-tick food reports must not depend on the enemy array order.
 function competingReports(reverse=false,restoreMidway=false,single=false,extra=true){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w);
  let [a,b,r]=[1000,1001,1004].map(id=>fa.find(e=>e.id===id));
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
  for(let p of w.ecology.patches){p.amount=[100,101].includes(p.id)?65:0;p.regen=0;}
  for(let [e,x,y,p] of [[a,318,351,100],[b,421,344,101],[r,369.5,347.5,null]]){e.x=x;e.y=y;e.eco.homePatch=p;}
  w.p.x=w.p.y=55;
  if(reverse){let i=w.enemies.indexOf(a),j=w.enemies.indexOf(b);[w.enemies[i],w.enemies[j]]=[w.enemies[j],w.enemies[i]];}
  let trace=[],feedTicks=extra?[1,2,9,17]:[1,9,17];
  for(let i=1;i<=17;i++){
   a.eco.reserve=feedTicks.includes(i)?30:95;
   b.eco.reserve=!single&&feedTicks.includes(i)?30:95;
   tick(w);
   if(feedTicks.includes(i))trace.push({routine:C.routineStatus(w,r),cue:C.signalStatus(w,r).food});
   if(i===9&&restoreMidway){w=E.restore(E.serialize(w));ok(!!w,'competing reports mid-run restore');[a,b,r]=[1000,1001,1004].map(id=>w.enemies.find(e=>e.id===id));}
  }
  let resources=w.ecology.patches.filter(p=>[100,101].includes(p.id)).map(p=>p.amount);
  ok(!!E.restore(E.serialize(w)),'competing reports save valid');
  ok(!C.learningStatus(w,r).food,'competing reports are not personal experience');
  let final=C.routineStatus(w,r);
  for(let e of C.living(w)){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;}
  tick(w,81);ok(!C.signalStatus(w,r).food&&C.routineStatus(w,r)?.patch===final.patch,'same-tick learned choice survives cue expiry');
  return {trace,resources,final};
 }
 let forward=competingReports(),reversed=competingReports(true),resumed=competingReports(true,true),single=competingReports(false,false,true);
 ok(JSON.stringify(forward)===JSON.stringify(reversed),'permutation must preserve routine, cue and resource totals');
 ok(JSON.stringify(forward)===JSON.stringify(resumed),'save/restore preserves arbitration outcome');
 ok(forward.trace[0].routine.patch===forward.trace[0].cue.patch&&forward.trace[0].cue.source===forward.trace[0].routine.source,'cue and learning use the same selected report');
 ok(forward.trace[0].cue.patch===101,'stronger actual intake wins even if source ID is higher');
 ok(forward.trace[1].routine.count===1&&forward.trace[1].cue.tick===1,'same-source cooldown remains intact');
 ok(forward.final.established&&forward.final.count===3,'three separated ticks establish one routine');
 ok(single.final.patch===100&&single.final.count===3,'single source still establishes routine');
 let exact=competingReports(false,false,false,false),exactReverse=competingReports(true,false,false,false);
 ok(JSON.stringify(exact)===JSON.stringify(exactReverse),'exact QA fixture stable under permutation');
 ok(exact.final.patch===101&&exact.final.count===3&&exact.trace.every(x=>x.cue.patch===x.routine.patch),'exact QA fixture chooses consistent evidence');
 console.log('Competing reports: '+JSON.stringify({exact:exact.final,resources:exact.resources,reverse:exactReverse.final,cooldown:forward.trace[1],single:single.final}));


 // B2: learn only from actual demonstrations; parent, peer and ordinary cue share one arbitration.
 function observationFixture({visible=true,parent=false,peer=false,dry=true,far=false,feed=true,reverse=false}={}){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w);
  let a=fa.find(e=>e.eco.role==='grazer'),b=parent?fa.find(e=>e.eco.role==='symbiont'):fa.filter(e=>e.eco.role==='grazer')[1];
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
  let p=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===p.id);
  for(let q of w.ecology.patches){q.amount=0;q.regen=0;}p.amount=p.capacity;
  a.x=node.x;a.y=node.y;a.eco.homePatch=p.id;a.eco.age=30;
  b.x=node.x+(far?70:50);b.y=node.y;b.eco.reserve=95;
  if(parent){b.eco.age=2;b.eco.parents=[a.id];}if(!dry)b.altitude=40;
  if(peer)a.eco.routine={version:1,patch:p.id,source:C.individualKey(w,b),count:3,tick:0};
  w.p.x=w.p.y=55;
  if(reverse)w.enemies.reverse();
  let genes=JSON.stringify(b.genome);
  for(let i=1;i<=17;i++){a.eco.reserve=feed&&[1,9,17].includes(i)?30:95;b.eco.reserve=95;w.clock+=.5;C.tick(w,.5,V,{effect(){},hurtPlayer(){},observeThreat:()=>visible,naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});}
  ok(!C.learningStatus(w,b).food,'observation never creates personal food memory');ok(JSON.stringify(b.genome)===genes,'observation never changes DNA');
  return {w,a,b,p,routine:C.routineStatus(w,b),cue:C.signalStatus(w,b).food};
 }
 let parentObs=observationFixture({parent:true});
 ok(parentObs.routine?.established&&parentObs.routine.method==='parent','local adult parent can demonstrate real food across non-hunter roles');
 ok(parentObs.cue?.source===C.individualKey(parentObs.w,parentObs.a),'parent source is actual eater');
 ok(!observationFixture({parent:true,visible:false}).routine,'occluded cross-role parent cannot teach');
 ok(!observationFixture({parent:true,far:true}).routine,'remote cross-role parent cannot teach');
 ok(!observationFixture({parent:true,dry:false}).routine,'vertical separation blocks parent observation');
 ok(!observationFixture({parent:true,feed:false}).routine,'parent presence alone cannot teach');
 let parentReversed=observationFixture({parent:true,reverse:true});
 ok(JSON.stringify(parentObs.routine)===JSON.stringify(parentReversed.routine),'parent observation stable under actor permutation');
 let peerObs=observationFixture({peer:true});
 ok(peerObs.routine?.established&&peerObs.routine.method==='peer','established peer demonstrates routine by actual eating');
 ok(!observationFixture({peer:true,feed:false}).routine,'routine is not a remote broadcast without intake');
 let hiddenPeer=observationFixture({peer:true,visible:false});
 ok(hiddenPeer.routine?.established&&!hiddenPeer.routine.method,'ordinary same-role cue still works without claimed visual observation');
 let plain=observationFixture();
 ok(plain.routine?.established&&!plain.routine.method,'ordinary report remains backward compatible');
 let pr=E.restore(E.serialize(peerObs.w));
 ok(pr&&C.routineStatus(pr,pr.enemies.find(e=>e.id===peerObs.b.id))?.method==='peer','peer observation provenance survives save');
 let invalid=JSON.parse(E.serialize(peerObs.w));invalid.enemies.find(e=>e.id===peerObs.b.id).eco.routine.method='telepathy';
 ok(!E.restore(JSON.stringify(invalid)),'invalid observation provenance rejected');

console.log('Living routines: '+n+'/'+n+' passed');
