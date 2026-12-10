// Long-session bounded-state and periodic save/reload regression. No renderer or heap measurement.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{performance}=require('node:perf_hooks');
const html=fs.readFileSync(path.join(__dirname,'..','play.html'),'utf8');
const modules=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const context=vm.createContext({document:{createElement:()=>({getContext:()=>({})})},performance,console});
const markers=['global.DNAVisual={meshData,','function makeOrganCompiler(','function makeMatterDNA(','function makeWorldDNA(','function makeEcologyDNA(','function makeMemoryDNA(','function makeEngine('];
for(const marker of markers){const matches=modules.filter(s=>s.includes(marker)&&!s.trimStart().startsWith('(function journey(){'));assert.equal(matches.length,1,marker);vm.runInContext(matches[0],context);}
const E=context.makeDNAEngine(context.DNAVisual),C=context.DNAEcology;
const report=[];
for(const [seed,frame,region] of [[73201,0,'lumen'],[42,1,'glasswater'],[4294967295,4,'stilldunes']]){
 let w=E.create(seed,frame,'adaptive',region),maxBytes=0,peak=0,roundtrips=0;
 // Keep the observer alive without changing NPCs, resource regeneration, reproduction or ecology rules.
 w.p.x=55;w.p.y=55;
 for(let n=1;n<=24000;n++){
  if(n%20===1)w.p.invuln=2;
  E.step(w,{},.05);
  assert.equal(w.status,'playing',region+' tick '+n);assert.ok(!w.pending,region+' unexpected mutation');
  if(n%1200!==0)continue;
  const raw=E.serialize(w),pop=C.living(w).length,bytes=Buffer.byteLength(raw,'utf8');
  maxBytes=Math.max(maxBytes,bytes);peak=Math.max(peak,pop);
  assert.ok([w.p.x,w.p.y,w.p.hp,w.clock].every(Number.isFinite),region+' finite player state');
  for(const [name,actual,limit] of [['population',pop,14],['enemies',w.enemies.length,23],['drops',w.drops.length,36],['effects',w.effects.length,160],['remains',w.remains.length,8],['pedigree',w.ecology.species.records.length,96],['ecology events',w.ecology.events.length,10],['history',w.ecology.dynamics.history.length,24],['episodes',w.ecology.dynamics.episodes.length,12],['memory ledger',w.memory.ledger.length,64],['save bytes',bytes,524288]])assert.ok(actual<=limit,region+' '+name+' '+actual+' > '+limit);
  const restored=E.restore(raw);assert.ok(restored,region+' restore at '+n);
  assert.equal(restored.clock,w.clock);assert.equal(restored.ecology.ticks,w.ecology.ticks);
  w=restored;roundtrips++;
 }
 assert.ok(Math.abs(w.clock-1200)<.001);assert.equal(roundtrips,20);
 report.push({seed,frame,region,seconds:Math.round(w.clock),roundtrips,peak,maxBytes,pruned:w.ecology.species.pruned});
}
console.log('Long session state/save budget',JSON.stringify(report));
