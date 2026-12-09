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
console.log('Living routines: '+n+'/'+n+' passed');
