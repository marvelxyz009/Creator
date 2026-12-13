// Known reach issue: retain a reproducible budget until the grounded support solver improves.
// Counts are ceilings, not evidence that IK is correct. This uses actual E.step, not synthetic poses.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let numbers=1;const constants={};const gl=new Proxy({}, {get(o,k){if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:numbers++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const [frame,legs,cap,stepCap] of [[0,4,0,.343],[2,6,0,.435],[3,2,24,.317],[6,2,23,.332],[7,2,18,.302]]){
 const w=E.create(73201,frame,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 const start=[w.p.x,w.p.y],feet=()=>s.emitterDiagnostics().find(x=>x.id===-1).feet;
 let clamps=0,peak=0,prev=null,release=0,landing=0,stanceClamps=0,swingClamps=0,releasePeak=0,landingPeak=0,contacts=0,stanceSlip=0,stanceSlipPeak=0,stancePairs=0,stanceMin=Infinity,stanceMax=-Infinity;
 for(let i=0;i<120;i++){
  E.step(w,{x:1},1/60);s.render(w,w.clock,E,w.clock);const f=feet();
  assert.equal(f.length,legs);assert(f.every(q=>q.p.every(Number.isFinite)));
  for(let j=0;j<legs;j++){
   const q=f[j],p=prev?.[j];if(q.stance){contacts++;stanceMin=Math.min(stanceMin,q.p[1]);stanceMax=Math.max(stanceMax,q.p[1]);if(p?.stance){let drift=Math.hypot(q.p[0]-p.p[0],q.p[2]-p.p[2]);stanceSlip+=drift;stanceSlipPeak=Math.max(stanceSlipPeak,drift);stancePairs++;}}if(q.clamped){clamps++;if(q.stance)stanceClamps++;else swingClamps++;}
   if(p){assert.equal(p.kind,q.kind);const d=dist(p.p,q.p);peak=Math.max(peak,d);if(p.stance&&!q.stance){release++;releasePeak=Math.max(releasePeak,d);}if(!p.stance&&q.stance){landing++;landingPeak=Math.max(landingPeak,d);}}
  }
  prev=f;
 }
 assert(dist(start,[w.p.x,w.p.y])>30,'actual travel');assert(contacts>0&&release>0&&landing>0,'sample both gait phases');
 if(frame===2)assert(releasePeak<=.435&&landingPeak<=.207,'ordinary six-leg release improves without worsening landing');
 // These are measured ceilings, not an assertion of anatomically correct contact.
 const supportBudget={0:[.905,.148,.042],2:[.018,.018,.00001],3:[.214,.127,.035],6:[.130,.016,.030],7:[.249,.094,.037]}[frame];
 assert(stancePairs>0&&stanceSlip<=supportBudget[0]&&stanceSlipPeak<=supportBudget[1]&&stanceMax-stanceMin<=supportBudget[2],'do not exchange fewer reach clamps for stance sliding or vertical drift');
 if(frame===0)assert(clamps===0&&stanceSlip<.16&&stanceMax-stanceMin<1e-5,'Vesper support stays reachable and preserves height');
 if([3,6,7].includes(frame))assert(clamps===0&&stanceSlip<1e-6&&stanceSlipPeak<1e-6&&stanceMax-stanceMin<1e-5,'two-leg straight support stays reachable and planted');
 assert(clamps<=cap,'known reach budget must not increase');assert(peak<=stepCap,'no worse frame-to-frame foot snap');
 const t=w.clock,held=feet();for(let i=1;i<=4;i++){s.render(w,t+i/60,E,t);const f=feet();assert(f.every((q,j)=>dist(q.p,held[j].p)<1e-6&&q.stance===held[j].stance),'pause holds contact');}
 s.stop();console.log('Ground reach audit',{frame,legs,clamps,stanceClamps,swingClamps,peak,release,landing,releasePeak,landingPeak,contacts,stanceSlip,stanceSlipPeak,stancePairs,stanceMin,stanceMax,travel:dist(start,[w.p.x,w.p.y])});
}

 // Ordinary release must not bleed into turns, interrupted pivots, attack or pause.
for(const [label,commands,cap] of [
 ['straight',i=>({x:1}),.435],
 ['soft-turn',i=>({x:1,y:Math.sin(i*.08)*.15}),.471],
 ['hard-turn',i=>({x:i<40?1:-1,y:i<80?0:1}),1.198],
 ['stop-pivot',i=>i<30?{x:1}:i<60?{}:{x:-1,y:.3},.705],
 ['attack',i=>({x:1,attack:i===45||i===75}),.550]
]){
 const w=E.create(73201,2,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 let prev,peak=0,clamps=0,err=0,cast=0;const feet=()=>s.emitterDiagnostics().find(x=>x.id===-1).feet;
 for(let i=0;i<120;i++){
  E.step(w,commands(i),1/60);if(label==='stop-pivot'&&i===45)w.p.dir=2.7;
  s.render(w,w.clock,E,w.clock);const f=feet();
  assert.equal(f.length,6);assert(f.every(q=>q.p.every(Number.isFinite)));
  if(w.p.castAnim>0||w.p.attack>0||w.p.weaponQueue)cast++;
  if(prev)peak=Math.max(peak,...f.map((q,j)=>dist(q.p,prev[j].p)));clamps+=f.filter(q=>q.clamped).length;
  s.render(w,w.clock+.001,E,w.clock);const repeat=feet();
  err=Math.max(err,...f.map((q,j)=>dist(q.p,repeat[j].p)));
  assert(f.every((q,j)=>q.stance===repeat[j].stance&&q.clamped===repeat[j].clamped),'pause preserves stance and reach');
  prev=repeat;
 }
 assert(clamps===0&&peak<=cap&&err<1e-5,'six-leg release envelope '+label);
 if(label==='attack')assert(cast>0,'real attack occurred');
 s.stop();console.log('Regular swing isolation',{label,peak,clamps,err,cast});
}
