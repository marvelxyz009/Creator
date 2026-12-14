// A blocked chase must not feed a walking pose into either renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),EC=require('../src/ecology-dna.js')(),MEM=require('../src/memory-dna.js')(),make=require('../src/engine.js');
const dt=1/60,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const results=[];
for(const [kind,ec] of [['guardian',EC],['legacy',null]]){
 const E=make(V,S,M,W,ec,MEM),w=E.create(73201,0,'adaptive','lumen');
 const cover=w.region.obstacles.find(o=>o.x===424&&o.y===186&&o.r===30);assert.ok(cover);
 const e=w.enemies.find(a=>kind==='guardian'?a.boss:!a.boss);assert.ok(e);
 for(const a of w.enemies)if(a!==e){a.x=1350;a.y=800;a.dead=true;a.hp=0;}
 w.relays.forEach(r=>r.active=false);
 Object.assign(e,{x:cover.x-cover.r-16,y:cover.y,cd:100,skillCD:100,wind:0,dir:0,altitude:0,waterborne:false,motionTime:.75});
 Object.assign(w.p,{x:cover.x+cover.r+48,y:cover.y,altitude:0,waterborne:false});
 const start=[e.x,e.y],phase=e.motionTime;
 for(let i=0;i<12;i++){
  E.step(w,{},dt);assert.equal(w.status,'playing');near(e.x,start[0]);near(e.y,start[1]);
  assert.equal(e.moving,false,kind+' blocked on cover');near(e.motionTime,phase);near(E.motionState(w,e).travel,0);
 }
 // Move the target to a clear line on the same side. Walking starts again immediately.
 Object.assign(w.p,{x:e.x-120,y:e.y});let traveled=0;
 for(let i=0;i<12;i++){
  const before=[e.x,e.y];E.step(w,{},dt);const d=Math.hypot(e.x-before[0],e.y-before[1]);assert.ok(d>.001);assert.equal(e.moving,true);traveled+=d;
  near(e.motionTime,phase+(i+1)*dt);near(E.motionState(w,e).travel,traveled);
 }
 assert.ok(e.x<start[0]);assert.equal(w.status,'playing');
 results.push({kind,blockedFrames:12,resumedFrames:12,travel:traveled,motionTime:e.motionTime});
}
console.log('Blocked pursuit gait regression',JSON.stringify(results));
