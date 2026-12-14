const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require('../src/gpu-scene.js');
const journey=fs.readFileSync(path.join(__dirname,'../src/journey.js'),'utf8'),excerpt=journey.slice(journey.indexOf('function createTerrain(reg'),journey.indexOf('// The physical Source field'));
const stats={regions:0,legacyExtraMotifs:0,attacks:0,restores:0,shadowRefresh:0,coverDraws:0};
const rng=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;}};
let next=1;const constants={};let currentVAO=null,coverVAOs=new Map(),frameDraws=new Set(),pendingCover=null;
const gl=new Proxy({}, {get(o,k){
 if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;
 if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
 if(k==='getUniformLocation')return(_,name)=>name;
 if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';
 if(k==='bindVertexArray')return v=>{currentVAO=v;};
 if(k==='createVertexArray')return()=>{const v={id:next++};if(pendingCover){coverVAOs.set(pendingCover,v);pendingCover=null;}return v;};
 if(k==='drawElements')return(_,n)=>{assert.ok(n>0);frameDraws.add(currentVAO);};
 if(k==='bufferData')return(_,a)=>{if(a instanceof Float32Array)assert.ok(a.every(Number.isFinite));};
 if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=next++;return constants[k];}
 if(String(k).startsWith('create'))return()=>({id:next++});return()=>{};
}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const pack=V.packGPU;
for(const id of ['lumen','glasswater','stilldunes'])for(const seed of [1,42,73201]){
 const w=E.create(seed,0,'adaptive',id),reg=w.region,regionSnapshot=JSON.stringify(reg),expected=create.terrainGroundPatches(reg).flatMap(p=>p.motifs),colors=new Set(expected.map(m=>m.color+':'+m.weight));
 const o=reg.obstacles.find(o=>{const removed={...reg,obstacles:reg.obstacles.filter(q=>q!==o)};return create.terrainGroundPatches(removed).flatMap(p=>p.motifs).length>expected.length&&[1,-1].some(d=>E.waterDepth(w,o.x+d*(o.r+24),o.y)<=1);});assert.ok(o,'fixture must expose old fallback motif drift');
 const side=[1,-1].find(d=>E.waterDepth(w,o.x+d*(o.r+24),o.y)<=1);w.p.x=o.x+side*(o.r+24);w.p.y=o.y;w.p.altitude=0;
 let motifs=[],poly=[],circles=[];const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});if(k==='beginPath')return()=>{poly=[]};if(k==='moveTo'||k==='lineTo')return(...a)=>poly.push(a);if(k==='fill')return()=>{if(colors.has(o.fillStyle+':'+o.globalAlpha))motifs.push({vertices:poly.slice(),color:o.fillStyle,weight:o.globalAlpha});};return o[k]??(()=>{});},set(o,k,v){o[k]=v;return true;}});
 const make=new Function('document','E','rng','circle','line','glow','globalThis',excerpt+'\nreturn createWorldTerrain')({createElement:()=>({getContext:()=>ctx})},E,rng,(_,x,y,r)=>circles.push([x,y,r]),()=>{},()=>{},{createDNAGPUScene:create});
 function fallback(world,alive){motifs=[];circles=[];const t=make(world);assert.equal(t.coverRevision,world.coverRevision||0);assert.deepEqual(motifs,expected,'seeded ground motifs must not change on cover destruction or reload');assert.equal(circles.some(q=>q[0]===o.x&&q[1]===o.y&&q[2]===o.r),alive,'2D cover must follow simulation');}
 fallback(w,true);
 coverVAOs.clear();pendingCover=null;
 V.packGPU=function(parts){if(Array.isArray(parts)&&parts.length>=10&&parts.slice(0,6).every(p=>p.indices.length===105)){
  const v=parts[0].vertices;const near=reg.obstacles.find(o=>{let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let i=0;i<v.length;i+=6){minX=Math.min(minX,v[i]);maxX=Math.max(maxX,v[i]);minZ=Math.min(minZ,v[i+2]);maxZ=Math.max(maxZ,v[i+2]);}return Math.hypot((minX+maxX)/2-o.x/28,(minZ+maxZ)/2-o.y/28)<o.r/28*.3;});if(near)pendingCover=E.coverInfo(w,near).key;
 }return pack.call(V,parts);};
 const scene=create(canvas,V,{adaptive:false});scene.setCameraPreset(2);const key=E.coverInfo(w,o).key;
 try{
  frameDraws.clear();assert.ok(scene.render(w,1,E,0));const cover=coverVAOs.get(key);assert.ok(cover&&frameDraws.has(cover),'initial cover chunk submitted');stats.coverDraws++;
  const shadow=scene.stats().shadowRenders,chunks=scene.stats().terrainChunks;assert.ok(shadow>0,'shadow enabled in mock');
  // Direct public strike API, with cooldown reset solely to isolate repeated hits.
  let prev=E.coverInfo(w,o).hp;for(let i=0;i<25&&prev>0;i++){w.p.attack=0;assert.ok(E.strike(w,o.x,o.y));const hp=E.coverInfo(w,o).hp;assert.ok(hp<prev,'strike must damage targeted cover');prev=hp;stats.attacks++;}
  assert.equal(E.coverInfo(w,o).hp,0);assert.ok(w.effects.some(f=>f.kind==='coverBreak'&&f.x===o.x&&f.y===o.y));assert.ok(!E.regionObstacles(w).includes(o));
  frameDraws.clear();assert.ok(scene.render(w,1+1/60,E,0));assert.ok(!frameDraws.has(cover),'broken cover must not submit color or shadow geometry');assert.equal(scene.stats().terrainChunks,chunks,'do not rebuild static mesh');assert.equal(coverVAOs.get(key),cover,'keep cached cover geometry');assert.equal(scene.stats().shadowRenders,shadow+1,'refresh shadow immediately, not on next cadence tick');stats.shadowRefresh++;
  fallback(w,false);const old=create.terrainGroundPatches({...reg,obstacles:E.regionObstacles(w)}).flatMap(p=>p.motifs);stats.legacyExtraMotifs+=old.length-expected.length;assert.ok(old.length>expected.length);
  const restored=E.restore(E.serialize(w));assert.ok(restored,'valid save round trip');assert.equal(E.coverInfo(restored,o).hp,0);fallback(restored,false);frameDraws.clear();assert.ok(scene.render(restored,1+2/60,E,0));assert.ok(!frameDraws.has(cover),'restored destroyed cover remains absent');stats.restores++;
  assert.equal(JSON.stringify(reg),regionSnapshot,'renderer/strike must preserve seeded geometry');stats.regions++;
 }finally{scene.stop();V.packGPU=pack;}
}
console.log('Cover renderer integration',JSON.stringify(stats));
