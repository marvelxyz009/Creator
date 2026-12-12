// Resolved burst markers preserve event elevation while explicitly ground-bound fields stay grounded.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require(process.env.DNA_ENGINE_SOURCE||'../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let serial=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const near=(a,b,eps=3e-5)=>Math.abs(a-b)<eps;
function vertices(rgb){const v=[];for(const a of uploads)for(let i=0;i+7<=a.length;i+=7)if(rgb.every((c,j)=>near(a[i+3+j],c)))v.push(a.slice(i,i+3));return v;}
let count=0;
for(const profile of [0,1]){
 const w=E.create(73201,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(profile);w.enemies=[];w.reviewHideWeapon=true;
 for(const kind of ['ward','enemyhit','mutation','pulse','matterReaction','factionSupport'])for(const life of [.2,.6]){
  const ground=kind==='matterReaction',colors=[[171/255,49/255,233/255],[245/255,255/255,232/255]],capture=altitude=>{
   w.effects=[{kind,x:w.p.x,y:w.p.y,altitude,ground,r:32,color:'#ab31e9',max:1,life}];uploads.length=0;s.render(w,w.clock,E,w.clock);return colors.map(vertices);
  };
  const baseline=capture(0);assert(baseline[0].length>240&&baseline[1].length===240,'both rings and particles submitted');assert(baseline[0].slice(0,240).every(p=>near(p[1],.08)));assert(baseline[1].every(p=>near(p[1],.35+(1-life)*.25)));
  for(const altitude of [-28,42]){
   const moved=capture(altitude),dy=ground?0:altitude/28;
   for(let i=0;i<2;i++){assert.equal(moved[i].length,baseline[i].length,'same geometry count');const midpoint=(a,b)=>a.map((v,k)=>(v+b[k])/2);for(let j=0;j<moved[i].length;j+=6){const p=midpoint(moved[i][j],moved[i][j+1]),q=midpoint(baseline[i][j],baseline[i][j+1]);assert(near(p[0],q[0])&&near(p[1],q[1]+dy)&&near(p[2],q[2]),'burst segment start preserves elevation '+kind);const r=midpoint(moved[i][j+2],moved[i][j+5]),t=midpoint(baseline[i][j+2],baseline[i][j+5]);assert(near(r[0],t[0])&&near(r[1],t[1]+dy)&&near(r[2],t[2]),'burst segment end preserves elevation '+kind);}}
   count++;
  }
 }
 s.stop();
}
// Actual DNA decision emits a mutation at the player location, preserving elevation.
for(const altitude of [-28,42]){
 const q=E.create(73201,1,'adaptive','glasswater');q.p.altitude=altitude;q.p.waterborne=altitude<0;const genome=E.create(73202,3,'adaptive','glasswater').p.genome;assert.notDeepEqual(q.p.genome,genome);q.pending={genome,source:'research'};assert(E.decide(q,true));assert.deepEqual(q.p.genome,genome);const f=q.effects.find(f=>f.kind==='mutation');assert(f&&f.sourceId===-1&&near(f.altitude,altitude),'actual mutation altitude');count++;
}
console.log('Spatial burst effects',count,'checks passed (controlled render events and actual DNA decision)');
