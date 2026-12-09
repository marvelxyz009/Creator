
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
console.log('Living communication: '+n+'/'+n+' passed');
