// Known reach issue: retain a reproducible budget until the grounded support solver improves.
// Counts are ceilings, not evidence that IK is correct. This uses actual E.step, not synthetic poses.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let numbers=1;const constants={};const gl=new Proxy({}, {get(o,k){if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:numbers++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const [frame,legs,cap,stepCap] of [[0,4,80,.343],[2,6,0,.490],[3,2,24,.317],[6,2,23,.332],[7,2,18,.302]]){
 const w=E.create(73201,frame,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 const start=[w.p.x,w.p.y],feet=()=>s.emitterDiagnostics().find(x=>x.id===-1).feet;
 let clamps=0,peak=0,prev=null,release=0,landing=0,stanceClamps=0,swingClamps=0,releasePeak=0,landingPeak=0,contacts=0;
 for(let i=0;i<120;i++){
  E.step(w,{x:1},1/60);s.render(w,w.clock,E,w.clock);const f=feet();
  assert.equal(f.length,legs);assert(f.every(q=>q.p.every(Number.isFinite)));
  for(let j=0;j<legs;j++){
   const q=f[j],p=prev?.[j];if(q.stance)contacts++;if(q.clamped){clamps++;if(q.stance)stanceClamps++;else swingClamps++;}
   if(p){assert.equal(p.kind,q.kind);const d=dist(p.p,q.p);peak=Math.max(peak,d);if(p.stance&&!q.stance){release++;releasePeak=Math.max(releasePeak,d);}if(!p.stance&&q.stance){landing++;landingPeak=Math.max(landingPeak,d);}}
  }
  prev=f;
 }
 assert(dist(start,[w.p.x,w.p.y])>30,'actual travel');assert(contacts>0&&release>0&&landing>0,'sample both gait phases');
 assert(clamps<=cap,'known reach budget must not increase');assert(peak<=stepCap,'no worse frame-to-frame foot snap');
 const t=w.clock,held=feet();for(let i=1;i<=4;i++){s.render(w,t+i/60,E,t);const f=feet();assert(f.every((q,j)=>dist(q.p,held[j].p)<1e-6&&q.stance===held[j].stance),'pause holds contact');}
 s.stop();console.log('Ground reach audit',{frame,legs,clamps,stanceClamps,swingClamps,peak,release,landing,releasePeak,landingPeak,contacts,travel:dist(start,[w.p.x,w.p.y])});
}
