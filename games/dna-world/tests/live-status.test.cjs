// Persistent status markers track the actual actor altitude without changing combat state.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let serial=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const near=(a,b,eps=3e-5)=>Math.abs(a-b)<eps;
function vertices(rgb){const v=[];for(const a of uploads)for(let i=0;i+7<=a.length;i+=7)if(rgb.every((c,j)=>near(a[i+3+j],c)))v.push(a.slice(i,i+3));return v;}
let count=0;
for(const profile of [0,1]){
 const w=E.create(73201,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(profile);const enemy=w.enemies.find(e=>!e.boss);assert(enemy);w.enemies=[enemy];enemy.x=w.p.x+45;enemy.y=w.p.y;w.reviewHideWeapon=true;
 for(const a of [w.p,enemy]){
  for(const altitude of [-28,0,42]){
   a.altitude=altitude;a.slowTime=.75;a.stagger=.4;w.effects=[];uploads.length=0;s.render(w,w.clock,E,w.clock);
   for(const [rgb,base,n] of [[[.58,.68,1],.07,60],[[.95,.8,.4],1.5,30]]){
    const v=vertices(rgb);assert.equal(v.length,n,'one active status ring');const mean=v.reduce((sum,p)=>sum.map((x,i)=>x+p[i]/v.length),[0,0,0]);
    assert(near(mean[0],a.x/28)&&near(mean[1],altitude/28+base)&&near(mean[2],a.y/28),'ring follows actor altitude and position');count++;
   }
   assert.equal(a.slowTime,.75);assert.equal(a.stagger,.4);
  }
  a.altitude=0;a.slowTime=0;a.stagger=0;uploads.length=0;s.render(w,w.clock,E,w.clock);assert.equal(vertices([.58,.68,1]).length,0);assert.equal(vertices([.95,.8,.4]).length,0);count++;
 }
 w.p.dead=true;w.p.slowTime=.75;w.p.stagger=.4;uploads.length=0;s.render(w,w.clock,E,w.clock);assert.equal(vertices([.58,.68,1]).length,0);assert.equal(vertices([.95,.8,.4]).length,0);count++;
 s.stop();
}
console.log('Live status markers',count,'checks passed (controlled actor state, two profiles, GL mock)');
