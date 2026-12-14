const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require('../src/gpu-scene.js');
const journey=fs.readFileSync(path.join(__dirname,'../src/journey.js'),'utf8'),excerpt=journey.slice(journey.indexOf('function createTerrain(reg,'),journey.indexOf('// The physical Source field'));
const stats={regions:0,motifs:0,triangles:0,draws:0,uploads:0};
let next=1;const constants={},gl=new Proxy({}, {get(o,k){
 if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;
 if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
 if(k==='getUniformLocation')return(_,name)=>name;
 if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';
 if(k==='bufferData')return(_,a)=>{if(a instanceof Float32Array){assert.ok(a.every(Number.isFinite),'nonfinite upload');stats.uploads++;}};
 if(k==='drawElements'||k==='drawArrays')return(...v)=>{assert.ok(Number.isFinite(k==='drawArrays'?v[2]:v[1]));stats.draws++;};
 if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=next++;return constants[k];}
 if(String(k).startsWith('create'))return()=>({id:next++});return()=>{};
}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const pack=V.packGPU;
const same=(a,b)=>a.length===b.length&&a.every((p,i)=>p.every((v,j)=>Math.abs(v-b[i][j])<.0002));
for(const id of ['lumen','glasswater','stilldunes'])for(const seed of [1,42,73201]){
 const w=E.create(seed,0,'adaptive',id),reg=w.region,saved=JSON.stringify(reg),expected=create.terrainGroundPatches(reg).flatMap(p=>p.motifs),colors=new Set(expected.map(m=>m.color+':'+m.weight));
 let canvasPolys=[],poly=[],gpuPolys=[];
 const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});if(k==='beginPath')return()=>{poly=[]};if(k==='moveTo'||k==='lineTo')return(...a)=>poly.push(a);if(k==='fill')return()=>{if(colors.has(o.fillStyle+':'+o.globalAlpha))canvasPolys.push({vertices:poly.slice(),color:o.fillStyle,weight:o.globalAlpha});};return o[k]??(()=>{});},set(o,k,v){o[k]=v;return true;}});
 const make=new Function('document','E','rng','circle','line','glow','globalThis',excerpt+'\nreturn createTerrain')({createElement:()=>({getContext:()=>ctx})},E,()=>()=>.5,()=>{},()=>{},()=>{},{createDNAGPUScene:create});make(reg);
 assert.deepEqual(canvasPolys,expected,'Canvas 2D must submit every shared motif in order');
 V.packGPU=function(parts){
  for(const p of parts){const a=p.vertices;if(a.length<18||a.length>30||!Array.from({length:a.length/6},(_,i)=>Math.abs(a[i*6+1]+.041)<1e-7).every(Boolean))continue;
   const vertices=[];for(let k=0;k<a.length;k+=6){assert.ok(a[k+4]>.99,'ground motif normal');vertices.push([a[k]*28,a[k+2]*28]);}
   assert.equal(p.indices.length,(vertices.length-2)*3);gpuPolys.push(vertices);stats.triangles+=p.indices.length/3;
  }return pack.call(V,parts);
 };
 const scene=create(canvas,V,{adaptive:false,post:false});try{assert.ok(scene.render(w,1,E,0));assert.ok(scene.stats().terrainChunks>0);}finally{scene.stop();V.packGPU=pack;}
 assert.equal(gpuPolys.length,expected.length,'GPU submits same count');
 for(const m of expected){const i=gpuPolys.findIndex(p=>same(p,m.vertices));assert.ok(i>=0,'GPU motif coordinates differ');gpuPolys.splice(i,1);}
 assert.equal(JSON.stringify(reg),saved,'terrain build must not mutate world region');stats.regions++;stats.motifs+=expected.length;
}
console.log('Biome renderer integration',JSON.stringify(stats));
