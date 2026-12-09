
const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),C=require('../src/ecology-dna.js')(),N=require('../src/memory-dna.js')(),E=require('../src/engine.js')(V,S,M,W,C,N);
let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++;};
function tick(w,count=1){for(let i=0;i<count;i++){w.clock+=.5;C.tick(w,.5,V,{effect(){},hurtPlayer(){},naturalDeath(e,cause){e.dead=true;e.hp=0;C.death(w,e,cause);}});}}
function setup(){let w=E.create(73201,0,'adaptive','stilldunes'),fa=C.living(w),pair=fa.filter(e=>e.eco.role==='grazer');for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}ok(pair.length>=2,'fixture has two grazers');return {w,fa,a:pair[0],b:pair[1],remote:pair[2]};}
let {w,fa,a,b,remote}=setup();a.x=300;a.y=300;b.x=370;b.y=300;w.p.x=280;w.p.y=300;C.onHit(w,a,20,'impact');
let sig=C.signalStatus(w,b);ok(sig.alarm?.source===C.individualKey(w,a),'actual hit transmits direct alarm');ok(C.learningStatus(w,b).fear===0,'no fabricated personal memory');ok(!C.signalStatus(w,a).alarm,'source does not receive own alarm');ok(fa.filter(e=>e!==a&&e!==b).every(e=>!C.signalStatus(w,e).alarm),'remote actors not informed');
tick(w);ok(b.eco.intent.kind==='flee','alarm changes actual AI decision');ok(C.summary(w).alarmReceivers===1,'summary observes active receiver');
let restored=E.restore(E.serialize(w));ok(restored&&C.signalStatus(restored,restored.enemies.find(e=>e.id===b.id)).alarm?.source===sig.alarm.source,'save roundtrip');
let raw=JSON.parse(E.serialize(w));raw.enemies.find(e=>e.id===b.id).eco.signals.alarm.tick=w.ecology.ticks+1;ok(!E.restore(JSON.stringify(raw)),'future cue rejected');
raw=JSON.parse(E.serialize(w));delete raw.enemies.find(e=>e.id===b.id).eco.signals;ok(!!E.restore(JSON.stringify(raw)),'legacy save accepted');
w.p.x=w.p.y=55;tick(w,61);ok(!C.signalStatus(w,b).alarm,'alarm expires');
({w,fa,a,b}=setup());a.x=300;a.y=300;b.x=340;b.y=300;b.altitude=40;C.onHit(w,a,20,'impact');ok(!C.signalStatus(w,b).alarm,'vertical separation blocks cue');
({w,fa,a,b}=setup());const node=w.matter.nodes[0],patch=w.ecology.patches[0];for(let p of w.ecology.patches)p.amount=0;patch.amount=patch.capacity;a.x=node.x;a.y=node.y;a.eco.reserve=30;a.eco.homePatch=patch.id;b.x=node.x+70;b.y=node.y;b.eco.reserve=45;w.p.x=w.p.y=55;tick(w);
sig=C.signalStatus(w,b);ok(sig.food?.patch===patch.id&&sig.food.source===C.individualKey(w,a),'real feeding emits food cue');ok(!C.learningStatus(w,b).food,'receiver does not claim to have eaten');ok(C.summary(w).foodReceivers>=1,'food receiver count');ok(!!E.restore(E.serialize(w)),'food cue saves');raw=JSON.parse(E.serialize(w));raw.enemies.find(e=>e.id===b.id).eco.signals.food.patch='invalid';ok(!E.restore(JSON.stringify(raw)),'unknown patch rejected');
a.x=1350;a.y=800;a.eco.reserve=95;b.eco.reserve=95;tick(w,81);ok(!C.signalStatus(w,b).food,'food cue expires without refresh');
// Real food transmission followed by identical worlds with and without the received cue.
({w,fa,a,b}=setup());
let p0=w.ecology.patches[0],p1=w.ecology.patches[1],p2=w.ecology.patches[2],n0=w.matter.nodes.find(x=>x.id===p0.id),n1=w.matter.nodes.find(x=>x.id===p1.id);
for(let p of w.ecology.patches){p.amount=0;p.regen=0;}p0.amount=p0.capacity;a.x=n0.x;a.y=n0.y;a.eco.reserve=30;a.eco.homePatch=p0.id;b.x=n0.x+70;b.y=n0.y;b.eco.reserve=45;w.p.x=w.p.y=55;tick(w);
ok(C.signalStatus(w,b).food?.patch===p0.id,'A/B cue originates in actual feeding');
for(let e of fa){e.x=1350;e.y=800;e.eco.reserve=95;e.eco.homePatch=p2.id;e.eco.migrationTarget=null;e.eco.moveCD=100;}
b.x=650;b.y=450;b.eco.reserve=45;n0.x=725;n0.y=450;n1.x=585;n1.y=450;let equal=Math.min(p0.capacity,p1.capacity)*.8;p0.amount=p1.amount=equal;delete b.eco.learning;
let control=JSON.parse(JSON.stringify(w)),bc=control.enemies.find(e=>e.id===b.id);delete bc.eco.signals;
tick(w);tick(control);ok(b.eco.intent.kind==='forage'&&bc.eco.intent.kind==='forage','both comparison actors forage');ok(b.eco.intent.target===p0.id&&bc.eco.intent.target===p1.id,'cue changes choice between otherwise equivalent patches');ok(!C.learningStatus(w,b).food,'choice alone does not create firsthand experience');
let depleted=JSON.parse(JSON.stringify(w)),bd=depleted.enemies.find(e=>e.id===b.id);depleted.ecology.patches.find(p=>p.id===p0.id).amount=0;tick(depleted);ok(bd.eco.intent.target===p1.id,'depleted cue does not override actual availability');
// Underwater recipients flee within the basin; no warning-driven escape onto land.
w=E.create(73201,0,'adaptive','glasswater');fa=C.living(w);[a,b]=fa.filter(e=>e.eco.role==='grazer');let basin=w.region.water;for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
for(let [i,e] of [a,b].entries()){e.x=basin.x+i*32;e.y=basin.y;e.altitude=-12;e.eco.waterHome=basin.id;e.eco.reserve=65;}
w.p.x=basin.x-12;w.p.y=basin.y;w.p.altitude=-12;C.onHit(w,a,20,'impact');ok(C.signalStatus(w,b).alarm?.source===C.individualKey(w,a),'underwater alarm received');
let dryControl=JSON.parse(JSON.stringify(w)),db=dryControl.enemies.find(e=>e.id===b.id);delete db.eco.signals;tick(w);tick(dryControl);
ok(b.eco.intent.kind==='flee'&&db.eco.intent.kind!=='flee','aquatic cue changes intent');ok(Math.hypot(b.eco.intent.x-basin.x,b.eco.intent.y-basin.y)<=basin.radius*.75+.001,'aquatic escape stays inside basin');ok(Math.hypot(b.eco.intent.x-a.x,b.eco.intent.y-a.y)>Math.hypot(b.x-a.x,b.y-a.y),'aquatic escape increases separation');ok(!C.learningStatus(w,b).danger,'aquatic cue remains social, not firsthand');
// Actual engine movement, not only intent endpoint: attacker on either side of the recipient.
function alarmMotionFixture(px,removeCue=false){let w=E.create(73201,0,'adaptive','glasswater'),fa=C.living(w),[a,b]=fa.filter(e=>e.eco.role==='grazer'),basin=w.region.water;
 for(let e of fa){e.x=1350;e.y=800;e.altitude=0;e.eco.reserve=95;e.eco.birthCD=1000;delete e.eco.waterHome;}
 for(let [i,e] of [a,b].entries()){e.x=177+i*32;e.y=177;e.altitude=-12;e.eco.waterHome=basin.id;e.eco.reserve=65;}
 w.p.x=px;w.p.y=177;w.p.altitude=-12;w.ecology.accumulator=.49;E.hit(w,a,20,false,'impact');if(removeCue)delete b.eco.signals;return {w,a,b,basin};}
function traceAlarm(px,removeCue=false){let {w,a,b,basin}=alarmMotionFixture(px,removeCue),dist=()=>Math.hypot(b.x-w.p.x,b.y-w.p.y),start=dist(),trace=[],positions=[];
 for(let i=0;i<13;i++){E.step(w,{dive:true},1/60);trace.push(dist());positions.push(Math.hypot(b.x-basin.x,b.y-basin.y));}
 return {w,a,b,basin,start,trace,positions};}

let toward=traceAlarm(257),without=traceAlarm(257,true),opposite=traceAlarm(165);
for(let t of [toward,opposite]){
 ok(t.trace[0]>t.start,'alarm moves away on the FIRST engine step');
 ok(t.trace.every((v,i)=>i===0||v>=t.trace[i-1]-1e-6)&&t.trace.at(-1)>t.start+10,'no approach over thirteen actual steps');
 ok(t.positions.every(r=>r<=t.basin.radius*.75+.001),'actual aquatic path remains inside basin');
 ok(!C.learningStatus(t.w,t.b).danger&&!C.learningStatus(t.w,t.b).fear,'no fabricated personal danger from warning');
 ok(C.signalStatus(t.w,t.b).alarm?.source===C.individualKey(t.w,t.a),'social provenance unchanged');
}
ok(toward.trace.at(-1)>without.trace.at(-1)+5,'warning improves escape relative to cue-deleted control');
ok(without.b.eco.intent.kind==='waterForage','control retains normal foraging');
ok(Math.hypot(opposite.b.eco.intent.x-opposite.basin.x,opposite.b.eco.intent.y-opposite.basin.y)<=opposite.basin.radius*.75+.001,'opposite-side destination bounded');
let hidden1=traceAlarm(95),hidden2=traceAlarm(650);
ok(JSON.stringify(hidden1.b.eco.intent)===JSON.stringify(hidden2.b.eco.intent),'out-of-range attacker positions do not affect social intent');
ok(Math.hypot(hidden1.b.x-hidden2.b.x,hidden1.b.y-hidden2.b.y)<1e-6,'no hidden-player position steering');
let blocked=alarmMotionFixture(257),visible=alarmMotionFixture(257);
for(let [f,see] of [[blocked,false],[visible,true]]){C.tick(f.w,.5,V,{observeThreat:()=>see,effect(){},hurtPlayer(){},naturalDeath(e){e.dead=true;e.hp=0;}});}
ok(blocked.b.eco.intent.x>blocked.b.x&&visible.b.eco.intent.x<visible.b.x,'line-of-sight gate uses reported location when occluded');
console.log('Alarm motion distances: '+JSON.stringify({before:toward.start,first:toward.trace[0],after:toward.trace.at(-1),control:without.trace.at(-1),opposite:opposite.trace.at(-1)}));
console.log('Living communication: '+n+'/'+n+' passed');
