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


 // B3: actual births through ecology ticks, not fabricated pedigree IDs.
 function familyFixture(checkGeneration=0){
  let w=E.create(73201,0,'adaptive','stilldunes');
  for(let e of C.living(w)){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
  w.p.x=w.p.y=55;
  let [a,b,c]=[1000,1001,1004].map(id=>w.enemies.find(e=>e.id===id));
  for(let [i,e] of [a,b].entries()){e.x=300+i*65;e.y=750;e.eco.age=30;e.eco.reserve=95;e.eco.birthCD=0;}
  const step=()=>{w.clock+=.5;C.tick(w,.5,V,{effect(){},hurtPlayer(){},observeThreat:()=>true,naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});};
  for(let i=0;i<4;i++)step();
  let young=C.living(w).find(e=>e.eco.parents.includes(a.id));
  ok(young&&young.eco.parents.includes(b.id)&&young.eco.age===0,'first generation born via tick');
  ok(!C.routineStatus(w,young),'birth does not inherit routine');
  let patch=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===patch.id);
  const teach=(teacher,learner)=>{
   for(let e of C.living(w)){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.moveCD=18;e.eco.migrationTarget=null;}
   for(let p of w.ecology.patches){p.amount=0;p.regen=0;}patch.amount=patch.capacity;
   teacher.x=node.x;teacher.y=node.y;teacher.eco.homePatch=patch.id;learner.x=node.x+50;learner.y=node.y;learner.eco.homePatch=patch.id;
   const genome=JSON.stringify(learner.genome);
   for(let i=1;i<=17;i++){teacher.eco.reserve=[1,9,17].includes(i)?30:95;learner.eco.reserve=95;step();}
   ok(C.routineStatus(w,learner)?.method==='parent'&&C.routineStatus(w,learner)?.established,'actual child learns from actual parent intake');
   ok(!C.learningStatus(w,learner).food&&JSON.stringify(learner.genome)===genome,'learning is not personal intake or inherited DNA');
  };
  const observeParent=(parent,child)=>{
   let gene=JSON.stringify(child.genome);
   ok(!C.relationEvidence(w,child)&&!child.eco.communityRelation,'young starts without inherited reputation');
   ok(C.juvenile(child)&&C.routineStatus(w,child)?.established,'young has learned local routine before witnessing');
   parent.eco.routine={version:1,patch:patch.id,source:C.individualKey(w,child),count:3,tick:w.ecology.ticks};
   parent.x=node.x;parent.y=node.y;child.x=node.x+40;child.y=node.y;
   w.p.x=node.x-20;w.p.y=node.y;w.p.altitude=0;w.p.energy=100;parent.eco.reserve=60;parent.eco.giftCD=0;
   let canSee=(a,b)=>E.clearShot(w,a,b);
   ok(canSee(child,parent)&&canSee(child,w.p),'real fixture sight to parent and player');
   ok(C.feed(w,parent,()=>false)&&!child.eco.communityRelation,'occluded parent gift teaches no relation');
   parent.eco.giftCD=0;parent.eco.reserve=60;w.p.energy=100;
   ok(C.feed(w,parent,canSee),'actual parent gift');
   let r=C.relationEvidence(w,child);
   ok(r?.score===8&&r.juvenileGifts===1&&r.juvenileHarms===0&&r.active===false,'juvenile records only own observed parent benefit');
   ok(!C.relationStatus(w,child)&&!C.relationGroups(w).some(g=>g.witnesses>0&&g.score===8),'juvenile not included in active community reputation');
   ok(!C.learningStatus(w,child).gifts&&JSON.stringify(child.genome)===gene,'juvenile observation not firsthand gift or DNA');
   E.hit(w,parent,10,false,'impact');
   r=C.relationEvidence(w,child);ok(r?.score===-7&&r.juvenileHarms===1,'actual witnessed parent harm recorded');
   let saved=E.restore(E.serialize(w));ok(saved&&C.relationEvidence(saved,saved.enemies.find(e=>e.id===child.id))?.juvenileHarms===1,'juvenile evidence persists through save');
   let invalid=JSON.parse(E.serialize(w));invalid.enemies.find(e=>e.id===child.id).eco.communityRelation.juvenileGifts=2;ok(!E.restore(JSON.stringify(invalid)),'reject juvenile provenance greater than total');
   for(let e of C.living(w)){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;}
   while(child.eco.age<18)step();
   child.x=node.x+40;child.y=node.y;child.eco.homePatch=patch.id;child.eco.migrationTarget=null;
   r=C.relationStatus(w,child);ok(r?.score===-7&&r.juvenileGifts===1&&r.juvenileHarms===1,'same observed evidence becomes active after real maturation');
   ok(!!E.restore(E.serialize(w)),'mature eyewitness save valid');
  };
  teach(a,young);
  if(checkGeneration===1){observeParent(a,young);return;}
  let saved=E.restore(E.serialize(w));ok(saved&&C.routineStatus(saved,saved.enemies.find(e=>e.id===young.id))?.method==='parent','natural pedigree and routine roundtrip');
  for(let e of C.living(w)){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;}
  while(young.eco.age<18)step();
  ok(!C.juvenile(young)&&C.routineStatus(w,young)?.established,'routine persists through natural maturation');
  for(let [i,e] of [young,c].entries()){e.x=300+i*65;e.y=750;e.eco.age=Math.max(18,e.eco.age);e.eco.reserve=95;e.eco.birthCD=0;e.eco.migrationTarget=null;}
  for(let i=0;i<4;i++)step();
  let grand=C.living(w).find(e=>e.eco.parents.includes(young.id));
  ok(grand&&grand.genome.lineage.generation===2&&grand.eco.parents.includes(c.id),'second generation born via tick');
  ok(!C.routineStatus(w,grand),'second generation starts without learned routine even with established parent');
  teach(young,grand);
  if(checkGeneration===2){observeParent(young,grand);return;}
  ok(!!E.restore(E.serialize(w)),'two-generation save valid');
 }
 familyFixture();
 familyFixture(1);
 familyFixture(2);
 // Shared routine changes movement using existing night rest; no global gathering.
 function restFixture({night=true,visible=true,shared=true,hungry=false,scarce=false,threat=false,reverse=false}={}){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),[a,b]=[1000,1001].map(id=>fa.find(e=>e.id===id));
  for(let e of fa){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.altitude=0;delete e.eco.waterHome;}
  w.p.x=w.p.y=55;let patch=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===patch.id);
  a.x=node.x;a.y=node.y-50;b.x=node.x+45;b.y=node.y-50;a.eco.homePatch=b.eco.homePatch=101;
  for(let e of [a,b])e.eco.routine={version:1,patch:patch.id,source:C.individualKey(w,e===a?b:a),count:3,tick:0};
  if(!shared)b.eco.routine.patch=101;if(hungry)b.eco.reserve=40;if(scarce){patch.amount=0;patch.regen=0;}if(threat){let h=fa.find(e=>e.eco.role==='hunter');h.x=a.x+15;h.y=a.y;h.eco.reserve=40;}
  if(reverse)w.enemies.reverse();
  w.clock+=.5;C.tick(w,.5,V,{climate:()=>({night}),observeThreat:()=>visible,effect(){},hurtPlayer(){},naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});
  let before=Math.hypot(a.x-a.eco.intent.x,a.y-a.eco.intent.y);
  C.moveActor(w,a,.1,(w,e,x,y)=>{e.x=x;e.y=y;});
  let after=Math.hypot(a.x-a.eco.intent.x,a.y-a.eco.intent.y);
  return {w,a,b,before,after,intents:[a.eco.intent,b.eco.intent]};
 }
 let gathered=restFixture();
 ok(gathered.intents.every(i=>i.kind==='nightRest'&&i.socialRest)&&C.summary(gathered.w).routineResters===2,'shared routine produces mutually planned rest');
 ok(gathered.after<gathered.before,'social rest changes actual motion');
 ok(Math.abs(Math.hypot(gathered.intents[0].x-gathered.intents[1].x,gathered.intents[0].y-gathered.intents[1].y)-72)<1e-6,'separate rest slots');
 ok(JSON.stringify(gathered.intents)===JSON.stringify(restFixture({reverse:true}).intents),'rest plan stable across array permutation');
 for(let opts of [{night:false},{visible:false},{shared:false},{hungry:true},{scarce:true},{threat:true}])ok(C.summary(restFixture(opts).w).routineResters===0,'rest gathering suppressed '+JSON.stringify(opts));
 ok(!!E.restore(E.serialize(gathered.w)),'social rest save valid');

function multiRest(reverse=false){
 let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),actors=[1000,1001,1004,1007].map(id=>fa.find(e=>e.id===id));
 for(let e of fa){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.altitude=0;delete e.eco.waterHome;}
 let p=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===p.id);p.amount=p.capacity;w.p.x=w.p.y=55;
 for(let [i,e] of actors.entries()){e.x=node.x+[-25,25,-23,23][i];e.y=node.y+[-40,-40,-38,-38][i];e.eco.homePatch=101;e.eco.routine={version:1,patch:p.id,source:C.individualKey(w,actors[(i+1)%4]),count:3,tick:0};}
 if(reverse)w.enemies.reverse();
 const step=()=>{w.clock+=.5;C.tick(w,.5,V,{climate:()=>({night:true}),observeThreat:()=>true,effect(){},hurtPlayer(){},naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});};
 step();let first=actors.map(e=>({...e.eco.intent}));
 let min=Infinity;for(let i=0;i<first.length;i++)for(let j=i+1;j<first.length;j++)min=Math.min(min,Math.hypot(first[i].x-first[j].x,first[i].y-first[j].y));
 return {w,actors,step,first,min,node};
}
let multi=multiRest(),multiRev=multiRest(true);
ok(multi.first.every(i=>i.socialRest)&&C.summary(multi.w).routineResters===4,'two pairs gather at one patch');
ok(multi.min>=48-1e-6,'multiple pairs reserve nonoverlapping rest slots');
ok(JSON.stringify(multi.first)===JSON.stringify(multiRev.first),'multi-pair allocation deterministic');
for(let [i,e] of multi.actors.entries()){e.x=multi.node.x+[-10,-8,10,12][i];e.y=multi.node.y-40;}
multi.step();ok(JSON.stringify(multi.actors.map(e=>e.eco.intent))===JSON.stringify(multi.first),'mutual pairs and safe slots persist when nearest neighbour changes');
let savedMulti=E.restore(E.serialize(multi.w));ok(!!savedMulti,'multi-pair save roundtrip');
let restoredActors=multi.actors.map(e=>savedMulti.enemies.find(x=>x.id===e.id));
ok(JSON.stringify(restoredActors.map(e=>e.eco.intent))===JSON.stringify(multi.first),'rest reservations survive roundtrip');
multi.actors[0].eco.reserve=35;multi.step();ok(!multi.actors[0].eco.intent.socialRest&&multi.actors.every(e=>e.eco.intent.partner!==multi.actors[0].id),'hunger releases pair and reservation');
console.log('Multi-pair minimum separation: '+multi.min.toFixed(3));

 // C1: locally observed learned communities exert soft pressure on scarce patches.
 function territoryFixture({reverse=false,visible=true,learned=true,scarce=true,hungry=false,alternative=true,member=false,remote=false,rival=false,displayCooldown=false}={}){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),[a,b,v]=[1000,1001,1004].map(id=>fa.find(e=>e.id===id)),[p,q,z]=w.ecology.patches;
  let node=w.matter.nodes.find(n=>n.id===p.id),alt=w.matter.nodes.find(n=>n.id===q.id);
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.eco.homePatch=z.id;delete e.eco.waterHome;}
  for(let r of w.ecology.patches){r.amount=0;r.regen=0;}
  p.amount=p.capacity*(scarce?.35:.75);q.amount=alternative?Math.min(q.capacity,p.amount):0;
  for(let [i,e] of [a,b].entries()){e.x=node.x+10+i*22;e.y=node.y-35;e.eco.homePatch=p.id;if(learned)e.eco.routine={version:1,patch:p.id,source:C.individualKey(w,e===a?b:a),count:3,tick:0};}
  if(remote)b.x+=150;
  v.x=node.x-12;v.y=node.y;v.eco.homePatch=p.id;v.eco.reserve=hungry?25:65;
  if(member)v.eco.routine={version:1,patch:p.id,source:C.individualKey(w,a),count:3,tick:0};
  if(rival){v.eco.homePatch=z.id;v.eco.routine={version:1,patch:z.id,source:C.individualKey(w,a),count:3,tick:0};let zn=w.matter.nodes.find(n=>n.id===z.id);zn.x=v.x-60;zn.y=v.y;}
  if(displayCooldown)a.eco.feedCD=b.eco.feedCD=2;
  w.p.x=w.p.y=55;if(reverse)w.enemies.reverse();
  let before=p.amount;
  w.clock+=.5;C.tick(w,.5,V,{climate:()=>({night:false}),observeThreat:()=>visible,effect(){},hurtPlayer(){},naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});
  let intent={...v.eco.intent},d0=Math.hypot(v.x-alt.x,v.y-alt.y);
  C.moveActor(w,v,.1,(w,e,x,y)=>{e.x=x;e.y=y;});
  return {w,a,b,v,p,q,intent,before,d0,d1:Math.hypot(v.x-alt.x,v.y-alt.y)};
 }
 let contest=territoryFixture();
 ok(contest.intent.kind==='forage'&&contest.intent.target===contest.q.id&&contest.intent.territoryYield===contest.p.id,'visitor yields scarce community patch to viable alternative');
 ok(contest.d1<contest.d0,'territorial choice moves visitor toward alternative');
 ok(contest.p.amount===contest.before,'yield does not consume contested resource');
 ok(C.summary(contest.w).territoryYielders===1,'summary exposes current yielding visitor');
 ok(JSON.stringify(contest.intent)===JSON.stringify(territoryFixture({reverse:true}).intent),'territorial choice stable across actor permutation');
 for(let opts of [{visible:false},{learned:false},{scarce:false},{hungry:true},{alternative:false},{member:true},{remote:true}]){
  let c=territoryFixture(opts);ok(c.intent.kind==='forage'&&c.intent.target===c.p.id&&c.intent.territoryYield===undefined,'no artificial exclusion '+JSON.stringify(opts));
 }
 let savedContest=E.restore(E.serialize(contest.w));ok(!!savedContest,'territorial intent save valid');ok(savedContest.enemies.find(e=>e.id===contest.v.id).eco.intent.territoryYield===contest.p.id,'yield observation survives roundtrip');
 console.log('Territory pressure: '+JSON.stringify({intent:contest.intent,before:contest.before,after:contest.p.amount,d0:contest.d0,d1:contest.d1}));


 // C2: compare actual reserves with a no-observation control, not just intent.
 function aidFixture({reverse=false,visible=true,learned=true,hungryDonor=false,alarm=false,remote=false,cooldown=false,two=false}={}){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),[a,b,c]=[1000,1001,1004].map(id=>fa.find(e=>e.id===id)),p=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===p.id);
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.eco.homePatch=102;delete e.eco.waterHome;}
  for(let q of w.ecology.patches){q.amount=0;q.regen=0;}
  for(let [i,e] of [a,b,...(two?[c]:[])].entries()){e.x=node.x+10+i*12;e.y=node.y-20;e.eco.homePatch=p.id;e.eco.reserve=e===b?25:e===a&&hungryDonor?65:85;if(learned)e.eco.routine={version:1,patch:p.id,source:C.individualKey(w,e===a?b:a),count:3,tick:0};}
  if(remote)b.x+=80;if(cooldown)a.eco.feedCD=2;if(alarm)a.eco.hostile=4;
  w.p.x=w.p.y=55;if(reverse)w.enemies.reverse();
  let effects=[];let step=()=>{w.clock+=.5;C.tick(w,.5,V,{climate:()=>({night:false}),observeThreat:()=>visible,effect(...args){effects.push(args);},hurtPlayer(){},naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});};
  step();return {w,a,b,c,step,effects};
 }
 let aid=aidFixture(),noAid=aidFixture({visible:false});
 ok(aid.a.eco.intent.communityAid&&aid.a.eco.intent.target===aid.b.id,'observed established community donor chooses aid');
 let delta=noAid.a.eco.reserve-aid.a.eco.reserve;
 ok(Math.abs(delta-3)<1e-6&&Math.abs(aid.b.eco.reserve-noAid.b.eco.reserve-3)<1e-6,'finite exactly conserved three reserve units');
 ok(aid.w.ecology.patches.every(p=>p.amount===0),'aid does not create patch nutrients');
 ok(C.summary(aid.w).communityTransfers===1&&aid.effects.some(e=>e[2]==='ecoCare'),'transfer counted and existing visible effect emitted');
 aid.step();ok(C.summary(aid.w).communityTransfers===1,'cooldown prevents immediate repeated aid');
 for(let opts of [{visible:false},{learned:false},{hungryDonor:true},{remote:true},{cooldown:true},{alarm:true}])ok(C.summary(aidFixture(opts).w).communityTransfers===0,'no aid '+JSON.stringify(opts));
 let two=aidFixture({two:true}),rev=aidFixture({two:true,reverse:true});
 ok(C.summary(two.w).communityTransfers===1&&C.summary(rev.w).communityTransfers===1,'one donor per recipient in simultaneous tick');
 ok(two.a.eco.intent.communityAid&&rev.a.eco.intent.communityAid,'stable donor under actor permutation');
 let saveAid=E.restore(E.serialize(two.w));ok(saveAid&&C.summary(saveAid).communityTransfers===1,'community transfer save roundtrip');
 let badAid=JSON.parse(E.serialize(two.w));badAid.ecology.communityTransfers=-1;ok(!E.restore(JSON.stringify(badAid)),'reject invalid transfer counter');
 console.log('Community reserve transfer: '+JSON.stringify({donor:aid.a.id,recipient:aid.b.id,amount:delta,transfers:C.summary(aid.w).communityTransfers}));

 // C2 QA: approach over repeated ticks; retain provenance while the claim remains observed.
 function advanceTerritory(m,visible=true){
  m.w.clock+=.5;C.tick(m.w,.5,V,{climate:()=>({night:false}),observeThreat:()=>visible,effect(){},hurtPlayer(){},naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(m.w,e,cause);}});
  for(let j=0;j<5;j++)C.moveActor(m.w,m.v,.1,(w,e,x,y)=>{e.x=x;e.y=y;});
 }
 let repeat=territoryFixture(),repeatReverse=territoryFixture({reverse:true}),history=[];
 for(let i=0;i<3;i++){
  advanceTerritory(repeat);advanceTerritory(repeatReverse);
  history.push({...repeat.v.eco.intent});
  ok(repeat.v.eco.intent.target===repeat.q.id&&repeat.v.eco.intent.territoryYield===repeat.p.id,'approaching alternative retains observed yield tick '+i);
  ok(JSON.stringify(repeat.v.eco.intent)===JSON.stringify(repeatReverse.v.eco.intent),'repeated yield stable under permutation '+i);
 }
 let resumedYield=E.restore(E.serialize(repeat.w));ok(!!resumedYield,'repeated yield roundtrip');
 let resumedVisitor=resumedYield.enemies.find(e=>e.id===repeat.v.id);
 advanceTerritory({w:resumedYield,v:resumedVisitor},false);
 ok(resumedVisitor.eco.intent.territoryYield===undefined,'yield provenance clears when no claim is visible');
 repeat.v.eco.reserve=25;advanceTerritory(repeat);ok(repeat.v.eco.intent.territoryYield===undefined,'hunger overrides prior yield');
 console.log('Repeated observed yield: '+JSON.stringify(history));

 function actualCommunityAid(control=false,mode='normal'){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b]=[1000,1001].map(id=>fa.find(e=>e.id===id)),p=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===p.id);
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.eco.homePatch=102;delete e.eco.waterHome;}
  for(let q of w.ecology.patches){q.amount=0;q.regen=0;}
  for(let [i,e] of [a,b].entries()){e.x=node.x+10+i*12;e.y=node.y-20;e.eco.homePatch=p.id;e.eco.reserve=e===b?25:85;e.eco.routine={version:1,patch:p.id,source:w.region.id+':'+(e===a?b:a).id,count:3,tick:0};}
  if(control)delete a.eco.routine;
  if(mode==='fed'){p.amount=p.capacity;b.eco.reserve=41;}
  if(mode==='escape'){let h=fa.find(e=>e.eco.role==='hunter');h.x=b.x+120;h.y=b.y;h.eco.reserve=40;}
  w.p.x=w.p.y=55;w.ecology.accumulator=.49;E.step(w,{},1/60);
  return {w,a,b};
 }

 let liveAid=actualCommunityAid(),liveControl=actualCommunityAid(true);
 ok(C.summary(liveAid.w).communityTransfers===1&&C.summary(liveControl.w).communityTransfers===0,'actual engine aid and no-routine control');
 ok(Math.abs(liveControl.a.eco.reserve-liveAid.a.eco.reserve-3)<1e-6&&Math.abs(liveAid.b.eco.reserve-liveControl.b.eco.reserve-3)<1e-6,'actual engine conserves reserve');
 ok(liveAid.w.effects.some(f=>f.kind==='ecoCare')&&!!E.restore(E.serialize(liveAid.w)),'actual engine aid effect and save');
 let fedAid=actualCommunityAid(false,'fed'),escapedAid=actualCommunityAid(false,'escape');
 ok(fedAid.b.eco.reserve>=42&&C.summary(fedAid.w).communityTransfers===0,'actual feeding satisfies receiver before transfer');
 ok(escapedAid.b.eco.intent.kind==='flee'&&C.summary(escapedAid.w).communityTransfers===0,'actual escape cancels transfer');

 // C3: a local rival yields while an eligible resident performs a bounded display.
 let display=territoryFixture({rival:true}),displayRev=territoryFixture({rival:true,reverse:true}),displayControl=territoryFixture({rival:true,displayCooldown:true});
 ok(C.summary(display.w).territorialDisplays===1&&C.summary(display.w).territoryDisplayers===1,'one local boundary display');
 ok(display.intent.territoryYield===display.p.id&&display.d1<display.d0,'rival still voluntarily moves to viable alternative');
 let actor=[display.a,display.b].find(e=>e.eco.intent.territoryDisplay===display.v.id),actorRev=[displayRev.a,displayRev.b].find(e=>e.eco.intent.territoryDisplay===displayRev.v.id);
 ok(actor&&actorRev&&actor.id===actorRev.id,'stable display actor under permutation');
 ok(actor.eco.intent.x===actor.x&&actor.eco.intent.y===actor.y,'display holds position rather than chasing');
 ok(Math.abs(displayControl.w.enemies.find(e=>e.id===actor.id).eco.reserve-actor.eco.reserve-1)<1e-6,'display costs exactly one reserve unit');
 ok(display.v.hp===displayControl.v.hp&&display.v.eco.hostile===displayControl.v.eco.hostile&&display.p.amount===displayControl.p.amount,'no damage hostility or resource lock');
 for(let opts of [{rival:false},{rival:true,visible:false},{rival:true,hungry:true},{rival:true,alternative:false},{rival:true,displayCooldown:true}])ok(C.summary(territoryFixture(opts).w).territorialDisplays===0,'no display '+JSON.stringify(opts));
 ok(!!E.restore(E.serialize(display.w)),'display saves and restores');
 let malformed=JSON.parse(E.serialize(display.w));malformed.ecology.territorialDisplays=-1;ok(!E.restore(JSON.stringify(malformed)),'reject negative display count');

 // C3 QA: actual engine, cooldown, loss of observation and persisted intent.

 function actualBoundary(E,blocked=false){
  let w=E.create(73201,0,'adaptive','stilldunes'),fa=w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=='warden'),[a,b,v]=[1000,1001,1004].map(id=>fa.find(e=>e.id===id)),[p,q,z]=w.ecology.patches,nd=w.matter.nodes.find(n=>n.id===p.id),alt=w.matter.nodes.find(n=>n.id===q.id);
  for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.age=30;e.eco.moveCD=18;e.eco.homePatch=z.id;delete e.eco.waterHome;}
  for(let r of w.ecology.patches){r.amount=0;r.regen=0;}p.amount=p.capacity*.35;q.amount=Math.min(q.capacity,p.amount);
  for(let [i,e] of [a,b].entries()){e.x=nd.x+10+i*22;e.y=nd.y-35;e.eco.homePatch=p.id;e.eco.routine={version:1,patch:p.id,source:w.region.id+':'+(e===a?b:a).id,count:3,tick:0};}
  v.x=nd.x-12;v.y=nd.y;v.eco.homePatch=z.id;v.eco.reserve=65;v.eco.routine={version:1,patch:z.id,source:w.region.id+':'+a.id,count:3,tick:0};
  let zn=w.matter.nodes.find(n=>n.id===z.id);zn.x=v.x-60;zn.y=v.y;
  if(blocked)a.eco.feedCD=b.eco.feedCD=2;
  w.p.x=w.p.y=55;w.ecology.accumulator=.49;let before=Math.hypot(v.x-alt.x,v.y-alt.y);
  E.step(w,{},1/60);
  let actor=[a,b].find(e=>e.eco.intent.territoryDisplay===v.id);
  return {w,a,b,v,p,q,alt,actor,before};
 }

 let actualDisplay=actualBoundary(E),actualBlocked=actualBoundary(E,true);
 ok(actualDisplay.actor&&C.summary(actualDisplay.w).territorialDisplays===1,'actual engine emits exactly one boundary display');
 ok(actualDisplay.w.effects.some(f=>f.kind==='factionSupport'&&f.color==='#e9b878'&&f.r===32),'actual engine emits amber boundary ring');
 ok(C.summary(actualBlocked.w).territorialDisplays===0,'actual engine cooldown suppresses display');
 let resident=actualDisplay.actor,blockedResident=actualBlocked.w.enemies.find(e=>e.id===resident.id);
 ok(Math.abs(blockedResident.eco.reserve-resident.eco.reserve-1)<1e-6,'actual engine display costs one reserve unit');
 ok(actualDisplay.v.hp===actualBlocked.v.hp&&actualDisplay.v.eco.hostile===actualBlocked.v.eco.hostile,'actual engine rival health and hostility unchanged');
 ok(Math.hypot(actualDisplay.v.x-actualDisplay.alt.x,actualDisplay.v.y-actualDisplay.alt.y)<actualDisplay.before,'actual engine rival moves away voluntarily');
 ok(resident.eco.intent.x===resident.x&&resident.eco.intent.y===resident.y,'actual engine resident stationary');
 let savedBoundary=E.restore(E.serialize(actualDisplay.w));
 ok(savedBoundary&&C.summary(savedBoundary).territorialDisplays===1&&savedBoundary.enemies.find(e=>e.id===resident.id).eco.intent.territoryDisplay===actualDisplay.v.id,'boundary count and intent persist');
 ok(!savedBoundary.effects.some(f=>f.kind==='factionSupport'),'transient ring not persisted in save');
 let count=C.summary(actualDisplay.w).territorialDisplays;
 for(let e of [actualDisplay.a,actualDisplay.b])e.eco.feedCD=2;
 advanceTerritory(actualDisplay);
 ok(C.summary(actualDisplay.w).territorialDisplays===count,'cooldown across ecology tick suppresses repeated display');
 for(let e of [actualDisplay.a,actualDisplay.b])e.eco.feedCD=0;
 advanceTerritory(actualDisplay,false);
 ok(C.summary(actualDisplay.w).territorialDisplays===count,'lost observation suppresses repeated display');
 ok(actualDisplay.v.eco.intent.territoryYield===undefined,'lost observation clears yield provenance');


 // D1: real gifts/hits, only local same-community eyewitnesses; no automatic trust or resources.
 {
  function relationFixture(){
   let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),[a,b,d]=fa.filter(x=>x.eco.role==='grazer'),p=w.ecology.patches[0],node=w.matter.nodes.find(x=>x.id===p.id);
   for(let x of fa){x.x=1350;x.y=800;x.altitude=0;x.eco.reserve=95;x.eco.birthCD=1000;delete x.eco.waterHome;}
   for(let q of w.ecology.patches)q.regen=0;
   for(let [i,x] of [a,b,d].entries()){x.x=node.x+20+i*18;x.y=node.y;x.eco.homePatch=p.id;x.eco.age=25;x.eco.routine={version:1,patch:p.id,count:3,tick:0,source:'stilldunes:1007'};x.eco.hostile=0;}
   w.p.x=a.x-25;w.p.y=a.y;w.p.altitude=0;w.p.energy=100;a.eco.reserve=60;a.eco.trust=0;
   return {w,a,b,d,p};
  }
  let {w,a,b,d,p}=relationFixture(),trust=b.eco.trust,res=b.eco.reserve,oldLearning=JSON.stringify(b.eco.learning);
  ok(E.offerEnergy(w),'actual energy gift accepted');
  ok(C.relationStatus(w,b)?.score===8&&C.relationStatus(w,d)?.gifts===1,'visible members witness one beneficial gift');
  ok(!C.relationStatus(w,a),'recipient does not self-report community reputation');
  ok(b.eco.trust===trust&&b.eco.reserve===res&&JSON.stringify(b.eco.learning)===oldLearning,'witness has no fabricated trust, reserve or firsthand memory');
  ok(C.summary(w).communityRelations[0].witnesses===2&&C.summary(w).communityRelations[0].score===8,'community summary aggregates witness scores, not duplicate gifts');
  a.eco.giftCD=0;a.eco.reserve=60;ok(C.feed(w,a,()=>true)&&C.relationStatus(w,b).gifts===1,'per-kind witness cooldown');
  w.ecology.ticks=8;a.eco.giftCD=0;a.eco.reserve=100;ok(C.feed(w,a,()=>true)&&C.relationStatus(w,b).gifts===1,'full recipient creates no community benefit');
  let x=relationFixture();ok(C.feed(x.w,x.a,()=>false)&&!C.relationStatus(x.w,x.b),'occluded gift not witnessed');
  x=relationFixture();x.b.x=1350;x.b.y=800;delete x.d.eco.routine;ok(C.feed(x.w,x.a,()=>true)&&!C.relationStatus(x.w,x.b)&&!C.relationStatus(x.w,x.d),'remote or unlearned witnesses excluded');
  x=relationFixture();x.w.p.energy=0;ok(!E.offerEnergy(x.w)&&!C.relationStatus(x.w,x.b),'failed gift no reputation');
  x=relationFixture();x.a.shield=100;E.hit(x.w,x.a,10,false,'impact');ok(!C.relationStatus(x.w,x.b),'absorbed strike not recorded');
  x=relationFixture();E.hit(x.w,x.a,10,false,'impact');ok(C.relationStatus(x.w,x.b)?.score===-15,'actual damage witnessed');
  x.w.ecology.ticks=8;E.hit(x.w,x.a,10,false,'impact');ok(C.relationStatus(x.w,x.b)?.score===-30,'spaced harmful evidence accumulates');
  ok(!x.b.eco.learning,'witnessed harm not firsthand memory');
  let save=E.restore(E.serialize(x.w));ok(save&&C.relationStatus(save,save.enemies.find(e=>e.id===x.b.id))?.score===-30,'witness reputation survives save');
  let bad=JSON.parse(E.serialize(x.w));bad.enemies.find(e=>e.id===x.b.id).eco.communityRelation.lastHarm=9999;ok(!E.restore(JSON.stringify(bad)),'reject future reputation evidence');
  bad=JSON.parse(E.serialize(x.w));bad.enemies.find(e=>e.id===x.b.id).eco.communityRelation.score=-101;ok(!E.restore(JSON.stringify(bad)),'reject out-of-range reputation');
  delete x.b.eco.signals;x.b.eco.reserve=96;x.b.eco.hostile=0;
  x.w.ecology.accumulator=.49;let before=E.dist(x.b,x.w.p);E.step(x.w,{},1/60);
  ok(x.b.eco.intent.communityCaution&&E.dist(x.b,x.w.p)>before,'negative eyewitness reputation drives actual cautious spacing');
  x.b.eco.reserve=30;x.w.ecology.accumulator=.49;E.step(x.w,{},1/60);ok(!x.b.eco.intent.communityCaution,'hunger overrides community caution');
  delete x.b.eco.routine;ok(!C.relationStatus(x.w,x.b),'expired membership does not confer reputation on another community');
  // D2a: advance the ecology scheduler, not just its tick number (which breaks sampled history).
  function resetLocal(x){
   let node=x.w.matter.nodes.find(n=>n.id===x.p.id);
   for(let [i,e] of [x.a,x.b,x.d].entries()){e.x=node.x+20+i*18;e.y=node.y;e.eco.moveCD=18;e.eco.reserve=i===0?78:95;}
   x.w.p.x=x.a.x-25;x.w.p.y=x.a.y;x.w.p.energy=100;
  }
  function advanceTo(x,t){while(x.w.ecology.ticks<t){resetLocal(x);x.w.ecology.accumulator=.49;E.step(x.w,{},1/60);}resetLocal(x);}
  function giftAt(x,t){
   advanceTo(x,t);x.a.eco.giftCD=0;x.a.eco.reserve=60;x.a.eco.donated=true;
   ok(E.offerEnergy(x.w),'actual public gift at '+t);
  }
  x=relationFixture();E.hit(x.w,x.a,10,false,'impact');advanceTo(x,8);E.hit(x.w,x.a,10,false,'impact');
  giftAt(x,16);ok(C.relationStatus(x.w,x.b)?.score===-22,'one beneficial gift does not erase two harms');
  giftAt(x,24);ok(C.relationStatus(x.w,x.b)?.score===-14&&C.relationStatus(x.w,x.b).harms===2,'spaced benefit reconciles without deleting harm provenance');
  delete x.b.eco.signals;x.b.eco.reserve=96;x.w.ecology.accumulator=.49;E.step(x.w,{},1/60);
  ok(!x.b.eco.intent.communityCaution,'reconciled witness no longer selects community caution');
  ok(!!E.restore(E.serialize(x.w)),'longitudinal reconciliation preserves ecology history and save');
  function goodwill(){
   let x=relationFixture();for(let t of [0,8,16])giftAt(x,t);
   x.w.p.x=x.b.x-5;x.w.p.y=x.b.y;x.w.p.energy=25;x.w.ecology.accumulator=.49;
   return x;
  }
  function aidStep(x){E.step(x.w,{},1/60);return x.w.enemies.filter(e=>e.eco?.intent?.communityPlayerAid);}
  x=goodwill();let baseline=JSON.parse(JSON.stringify(x.w));
  for(let e of baseline.enemies)if(e.eco)delete e.eco.communityRelation;
  let aid=aidStep(x);E.step(baseline,{},1/60);
  ok(aid.length===1&&x.w.ecology.communityPlayerTransfers===1,'one eligible local witness offers energy');
  let donor=aid[0],reference=baseline.enemies.find(e=>e.id===donor.id);
  ok(Math.abs(reference.eco.reserve-donor.eco.reserve-3)<1e-6&&Math.abs(x.w.p.energy-baseline.p.energy-3)<1e-6,'actual step conserves exactly three energy/reserve units');
  ok(x.w.effects.some(e=>e.kind==='ecoCare')&&donor.eco.trust===reference.eco.trust,'aid emits actual effect without inventing personal trust');
  save=E.restore(E.serialize(x.w));ok(save&&save.ecology.communityPlayerTransfers===1&&save.ecology.communityPlayerAidAt===x.w.ecology.communityPlayerAidAt,'aid cooldown and count survive save');
  bad=JSON.parse(E.serialize(x.w));bad.ecology.communityPlayerAidAt=9999;ok(!E.restore(JSON.stringify(bad)),'reject future aid timestamp');
  bad=JSON.parse(E.serialize(x.w));delete bad.ecology.communityPlayerAidAt;ok(!E.restore(JSON.stringify(bad)),'reject missing cooldown for recorded aid');
  x.w.ecology.accumulator=.49;E.step(x.w,{},1/60);ok(x.w.ecology.communityPlayerTransfers===1,'shared cooldown prevents immediate second donor');
  let next=x.w.ecology.communityPlayerAidAt+16;advanceTo(x,next-1);x.w.p.x=x.b.x-5;x.w.p.y=x.b.y;x.w.p.energy=25;x.w.ecology.accumulator=.49;
  aidStep(x);ok(x.w.ecology.communityPlayerTransfers===2,'aid may recur after cooldown with fresh local eligibility');
  x=goodwill();x.w.p.energy=100;ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers,'full player receives no aid');
  x=goodwill();for(let e of [x.b,x.d]){e.eco.reserve=60;}ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers,'hungry witnesses do not donate');
  x=goodwill();x.w.p.x=55;x.w.p.y=55;ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers,'remote player receives no aid');
  x=goodwill();for(let e of [x.b,x.d]){e.eco.communityRelation.score=23;}ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers,'insufficient goodwill receives no aid');
  let ordered=goodwill(),reversed=goodwill(),li=reversed.w.enemies,i=li.indexOf(reversed.b),j=li.indexOf(reversed.d);[li[i],li[j]]=[li[j],li[i]];
  let one=aidStep(ordered),two=aidStep(reversed);ok(one.length===1&&two.length===1&&one[0].id===two[0].id,'stable goodwill donor across fixture permutation');

  // D2a QA: use real engine geometry, recent harm and competing needs.
  x=goodwill();
  x.w.p.x=x.b.x-30;x.w.p.y=x.b.y;
  x.w.region={...x.w.region,obstacles:[{x:x.b.x-15,y:x.b.y,r:8,height:60}]};
  ok(!E.clearShot(x.w,x.b,x.w.p)&&!E.clearShot(x.w,x.d,x.w.p),'actual cover blocks both goodwill witnesses');
  ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers,'occluded player receives no aid');
  x=relationFixture();for(let t of [0,8,16,24,32])giftAt(x,t);
  E.hit(x.w,x.a,10,false,'impact');
  ok(C.relationStatus(x.w,x.b)?.score===25&&C.relationStatus(x.w,x.b).lastHarm===32,'actual recent harm preserves sufficient goodwill but records harm');
  for(let e of [x.b,x.d]){delete e.eco.signals;e.eco.hostile=0;}
  x.w.p.x=x.b.x-5;x.w.p.y=x.b.y;x.w.p.energy=25;x.w.ecology.accumulator=.49;
  ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers,'recent harm blocks aid despite sufficient positive score');
  x=goodwill();x.w.p.attack=1;ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers,'attacking player receives no aid');
  x=goodwill();let hunter=C.living(x.w).find(e=>e.eco.role==='hunter');hunter.x=x.b.x+75;hunter.y=x.b.y;hunter.eco.reserve=30;
  ok(aidStep(x).length===0&&!x.w.ecology.communityPlayerTransfers&&[x.b,x.d].every(e=>e.eco.intent.kind==='flee'),'predator escape takes precedence over goodwill');

 }

 // D2b QA: controlled actual birth and observations, then real movement.
function d2bFixture(E,C,V,ok){
 let w=E.create(73201,0,'adaptive','stilldunes'),[a,b,c]=[1000,1001,1004].map(id=>w.enemies.find(e=>e.id===id)),patch=w.ecology.patches[0],node=w.matter.nodes.find(n=>n.id===patch.id);
 const resetFar=()=>{for(let e of C.living(w)){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;e.eco.moveCD=18;e.eco.migrationTarget=null;delete e.eco.waterHome;}w.p.x=w.p.y=55;};
 const visible=(a,b)=>E.clearShot(w,a,b);
 const step=()=>{w.clock+=.5;C.tick(w,.5,V,{effect(){},hurtPlayer(){},observeThreat:visible,naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});};
 resetFar();for(let [i,e] of [a,b].entries()){e.x=300+i*65;e.y=750;e.eco.age=30;e.eco.birthCD=0;}
 for(let i=0;i<4;i++)step();
 let child=C.living(w).find(e=>e.eco.parents.includes(a.id));ok(child&&child.eco.parents.includes(b.id)&&C.juvenile(child),'D2b actual birth');
 resetFar();for(let p of w.ecology.patches){p.amount=0;p.regen=0;}patch.amount=patch.capacity;
 const position=()=>{a.x=node.x;a.y=node.y;child.x=node.x+40;child.y=node.y;a.eco.homePatch=child.eco.homePatch=patch.id;w.p.x=node.x-20;w.p.y=node.y;w.p.altitude=0;};
 position();a.eco.routine={version:1,patch:patch.id,source:C.individualKey(w,b),count:3,tick:w.ecology.ticks};
 function gift(e){e.eco.reserve=60;e.eco.giftCD=0;w.p.energy=100;return C.feed(w,e,visible);}
 ok(gift(a)&&!child.eco.communityRelation,'unlearned child cannot acquire reputation');
 w.p.x=w.p.y=55;
 for(let i=1;i<=17;i++){position();w.p.x=w.p.y=55;a.eco.reserve=[1,9,17].includes(i)?30:95;child.eco.reserve=95;step();}
 position();ok(C.routineStatus(w,child)?.established&&C.routineStatus(w,child).method==='parent'&&C.juvenile(child),'actual visible feeding establishes juvenile routine');
 c.x=node.x+22;c.y=node.y+22;c.eco.homePatch=patch.id;c.eco.age=30;c.eco.routine={version:1,patch:patch.id,source:C.individualKey(w,b),count:3,tick:w.ecology.ticks};
 ok(gift(c)&&!child.eco.communityRelation,'unrelated adult benefit does not teach juvenile reputation');
 c.x=1350;c.y=800;
 let region=w.region;w.region={...region,obstacles:[{x:node.x+20,y:node.y,r:8,height:60}]};
 ok(!visible(child,a)&&!visible(child,w.p)&&gift(a)&&!child.eco.communityRelation,'real physical cover prevents juvenile observation');w.region=region;
 ok(visible(child,a)&&visible(child,w.p)&&gift(a),'visible parent benefit');
 ok(C.relationEvidence(w,child)?.score===8&&!C.relationStatus(w,child),'juvenile evidence inactive');
 ok(gift(a)&&C.relationEvidence(w,child)?.gifts===1,'juvenile witness cooldown');
 E.hit(w,a,10,false,'impact');
 ok(C.relationEvidence(w,child)?.score===-7,'first harm observed');
 for(let i=0;i<8;i++){position();w.p.x=w.p.y=55;for(let e of [a,child])e.eco.reserve=95;step();}
 position();ok(C.juvenile(child),'still juvenile at second spaced harm');
 E.hit(w,a,10,false,'impact');ok(C.relationEvidence(w,child)?.score===-22&&C.relationEvidence(w,child)?.juvenileHarms===2&&!C.relationStatus(w,child),'second harm creates negative inactive evidence');
 for(let e of C.living(w))if(e!==child){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.birthCD=1000;}
 w.p.x=child.x+18;w.p.y=child.y;
 let juvenileRaw=E.serialize(w),key=C.individualKey(w,child),saved=E.restore(juvenileRaw);
 ok(saved&&C.relationEvidence(saved,saved.enemies.find(e=>e.id===child.id))?.active===false,'juvenile snapshot roundtrip');
 resetFar();while(child.eco.age<18)step();
 child.x=node.x+40;child.y=node.y;child.eco.homePatch=patch.id;child.eco.migrationTarget=null;child.eco.reserve=96;child.eco.hostile=0;delete child.eco.signals;w.p.x=child.x+43;w.p.y=child.y;w.p.altitude=0;
 ok(C.relationStatus(w,child)?.score===-22,'mature eyewitness retains exact evidence');
 let before=E.dist(child,w.p);w.ecology.accumulator=.49;E.step(w,{},1/60);let after=E.dist(child,w.p);
 ok(child.eco.intent.communityCaution&&after>before,'mature eyewitness actual cautious movement');
 let adultRaw=E.serialize(w);ok(!!E.restore(adultRaw),'adult caution snapshot roundtrip');
 return {juvenileRaw,adultRaw,key,before,after,score:-22};
}
 d2bFixture(E,C,V,ok);
 console.log('Living routines: '+n+'/'+n+' passed');
