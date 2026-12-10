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
console.log('Living civilization longitudinal: '+n+'/'+n+' passed');
