// v0.35 integrated longitudinal ecology: no forced feeding, reserves, births or routines.
const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),C=require('../src/ecology-dna.js')(),N=require('../src/memory-dna.js')(),E=require('../src/engine.js')(V,S,M,W,C,N);
let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++;};
const dt=.05,steps=7200;
function check(w,tag){
 const living=C.living(w),s=C.summary(w);
 ok(w.status==='playing'&&!w.pending,tag+' playable without player intervention');
 ok(C.validate(w),tag+' ecology validates');
 ok(s.population===living.length&&living.length<=C.cap,tag+' bounded population');
 ok(w.ecology.patches.every(p=>Number.isFinite(p.amount)&&p.amount>=0&&p.amount<=p.capacity+.001),tag+' bounded resources');
 ok(living.every(e=>[e.x,e.y,e.hp,e.eco.reserve].every(Number.isFinite)&&e.eco.reserve>=0&&e.eco.reserve<=100),tag+' finite actor state');
 ok(s.communityRelations.length===0&&living.every(e=>!e.eco.communityRelation)&&!w.ecology.communityPlayerTransfers,tag+' no unwitnessed player reputation/aid');
 const saved=E.restore(E.serialize(w));
 ok(!!saved,tag+' actual engine save roundtrip');
 ok(saved.ecology.ticks===w.ecology.ticks&&saved.ecology.births===w.ecology.births&&saved.ecology.naturalDeaths===w.ecology.naturalDeaths,tag+' preserve longitudinal counters');
 ok(JSON.stringify(C.summary(saved).communityRelations)===JSON.stringify(s.communityRelations)&&C.summary(saved).routineLearners===s.routineLearners,tag+' preserve social summary');
 return saved;
}
for(const biome of ['stilldunes','glasswater','lumen']){
 let w=E.create(73201,0,'adaptive',biome);
 // Observe from a quiet corner. No creature or ecosystem state is edited.
 w.p.x=w.p.y=55;
 let maxRoutine=0,maxRest=0,born=new Set(),secondGeneration=false,resumed=null;
 for(let i=1;i<=steps;i++){
  E.step(w,{},dt);
  if(i%10===0){
   const living=C.living(w),s=C.summary(w);
   maxRoutine=Math.max(maxRoutine,s.routineLearners);maxRest=Math.max(maxRest,s.routineResters);
   for(const e of living)if(e.eco.parents.length){if(e.eco.parents.some(id=>born.has(id)))secondGeneration=true;born.add(e.id);}
  }
  if(i%1200===0){
   ok(w.ecology.ticks===i/10,biome+' real scheduler tick count');
   const saved=check(w,biome+' '+i);
   if(i===3600)resumed=saved;
  }
  if(i>3600&&i<=4800)E.step(resumed,{},dt);
 }
 ok(resumed.ecology.ticks===480,biome+' resumed scheduler progresses');
 check(resumed,biome+' resumed 60s');
 ok(w.ecology.births>0&&w.ecology.naturalDeaths>0,biome+' actual births and deaths');
 ok(maxRoutine>0,biome+' learned routines emerge without seeded records');
 if(biome==='stilldunes'){
  ok(secondGeneration,'stilldunes actual second generation');
  ok(maxRest>=2,'stilldunes mutual learned rest emerges');
 }
 console.log('Civilization longitudinal '+JSON.stringify({biome,ticks:w.ecology.ticks,births:w.ecology.births,deaths:w.ecology.naturalDeaths,population:C.living(w).length,maxRoutine,maxRest,secondGeneration,resumedTicks:resumed.ecology.ticks}));
}

// Organic player interaction: use a naturally developed community, ordinary movement and gift input.
// No patched reserves, routine records, creature positions, or visibility.
function localHome(w,e){
 const home=C.territory(w,e),r=C.routineStatus(w,e);
 return !e.dead&&e.eco.role!=='hunter'&&!C.juvenile(e)&&!C.waterResident(w,e)&&e.eco.migrationTarget==null&&home&&r?.established&&r.patch===home.id&&E.dist(e,home)<=100?home.id:null;
}
{
 let w=E.create(73201,0,'adaptive','stilldunes'),pair=null;
 w.p.x=w.p.y=55;
 for(let i=1;i<=7200&&!pair;i++){
  E.step(w,{},dt);
  if(i%10)continue;
  const fa=C.living(w);
  for(const a of fa){
   const patch=localHome(w,a);
   if(patch==null||a.eco.reserve>97)continue;
   const b=fa.find(b=>b!==a&&b.eco.role===a.eco.role&&localHome(w,b)===patch&&E.dist(a,b)<=105&&E.clearShot(w,b,a));
   if(b){pair={a:a.id,b:b.id,patch};break;}
  }
 }
 ok(!!pair,'natural local adult community emerges');
 const foundTick=w.ecology.ticks;
 ok(C.summary(w).communityRelations.length===0,'no automatic reputation in natural community');
 const saved=E.serialize(w),v=E.restore(saved);
 ok(!!v,'natural community survives save before approach');
 const a=v.enemies.find(e=>e.id===pair.a),b=v.enemies.find(e=>e.id===pair.b);
 let gift=false,approachSteps=0;
 for(let i=0;i<1200&&v.status==='playing'&&!a.dead&&!b.dead;i++){
  if(v.pending){E.decide(v,false);continue;}
  const d=E.dist(a,v.p),dx=a.x-v.p.x,dy=a.y-v.p.y;
  const offer=d<50&&C.nearby(v)===a&&a.eco.reserve<97&&a.eco.giftCD<=0&&v.p.energy>=12;
  const movement={x:d>42?dx/Math.max(1,d):0,y:d>42?dy/Math.max(1,d):0};
  if(offer){
   const control=E.restore(E.serialize(v));
   ok(!!control,'organic gift control before input');
   const previousGifts=C.learningStatus(v,b).gifts,previousReserve=a.eco.reserve;
   E.step(control,movement,dt);
   E.step(v,{...movement,offer:true},dt);
   const relation=C.relationStatus(v,b);
   if(relation?.gifts){
    ok(relation.score===8&&relation.gifts===1&&relation.harms===0&&relation.patch===pair.patch,'actual witnessed gift earns exact local reputation');
    ok(!C.relationStatus(control,control.enemies.find(e=>e.id===b.id)),'same approach without gift earns no reputation');
    ok(a.eco.reserve>previousReserve&&v.p.energy<control.p.energy,'real gift transfers player energy into recipient reserve');
    ok(C.learningStatus(v,b).gifts===previousGifts,'witness does not gain firsthand gift memory');
    ok(v.effects.some(e=>e.kind==='ecoGift'),'gift emits its actual effect');
    const r=E.restore(E.serialize(v));
    ok(!!r&&C.relationStatus(r,r.enemies.find(e=>e.id===b.id))?.score===8,'organic witnessed evidence survives save');
    E.step(v,{offer:true},dt);
    ok(C.relationStatus(v,b)?.gifts===1,'immediate repeated input does not inflate evidence');
    gift=true;approachSteps=i+1;break;
   }
  }else E.step(v,movement,dt);
 }
 ok(gift,'ordinary player approach and gift produce organic reputation');
 console.log('Civilization organic interaction '+JSON.stringify({foundTick,approachSteps,subject:a.id,witness:b.id,patch:pair.patch,score:C.relationStatus(v,b).score,playerHP:v.p.hp}));
}

console.log('Living civilization longitudinal: '+n+'/'+n+' passed');
