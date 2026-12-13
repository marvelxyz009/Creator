// Real engine traversal and pause audit, renderer GL calls mocked; not native visual acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,...['skill','matter','world','ecology','memory'].map(x=>require('../src/'+x+'-dna.js')())),create=require('../src/gpu-scene.js');
let serial=1;const constants={};const gl=new Proxy({}, {get(o,k){if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const straight=i=>({x:1}),cases=[
 [73201,'straight',straight,[.343,.000001,.238,.322,.148,.042,0]],
 [73201,'soft-turn',i=>({x:1,y:Math.sin(i*.08)*.15}),[.348,.000001,.240,.321,.144,.042,0]],
 [73201,'hard-turn',i=>({x:i<40?1:-1,y:i<80?0:1}),[.749,2.65,.275,.481,.498,.045,0]],
 [73201,'stop-pivot',i=>i<30?{x:1}:i<60?{}:{x:-1,y:.3},[.464,2.82,.254,.464,.314,.057,0]],
 [73201,'attack',i=>({x:1,attack:i===45||i===75}),[.594,1.85,.238,.322,.287,.212,40]],
 [73201,'sprint',i=>({x:1,sprint:i<50||i>80}),[.499,.392,.405,.429,.021,.234,0]],
 ...[1,12345,99999].map(seed=>[seed,'straight',straight,[.343,.000001,.238,.322,.148,.042,0]]),
 ...[1,12345,99999].flatMap(seed=>[
  [seed,'hard-turn',i=>({x:i<40?1:-1,y:i<80?0:1}),[.749,2.8,.275,.481,.498,.045,0]],
  [seed,'stop-pivot',i=>i<30?{x:1}:i<60?{}:{x:-1,y:.3},[.464,3.15,.254,.464,.314,.057,0]]
 ])
];
for(const [seed,label,commands,budget] of cases){
 const w=E.create(seed,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 let prev,peak=0,clamps=0,err=0,cast=0,slip=0,landing=0,release=0,slipPeak=0,ymin=Infinity,ymax=-Infinity,contacts=0;const feet=()=>s.emitterDiagnostics().find(x=>x.id===-1).feet;
 const start=[w.p.x,w.p.y];
 for(let i=0;i<120;i++){
  E.step(w,commands(i),1/60);if(label==='stop-pivot'&&i===45)w.p.dir=2.7;
  s.render(w,w.clock,E,w.clock);const f=feet();assert.equal(f.length,4);assert(f.every(q=>q.p.every(Number.isFinite)));
  if(w.p.castAnim>0||w.p.attack>0||w.p.weaponQueue)cast++;
  for(let j=0;j<f.length;j++){let q=f[j],p=prev?.[j];if(q.stance){contacts++;ymin=Math.min(ymin,q.p[1]);ymax=Math.max(ymax,q.p[1]);}if(p){assert.equal(q.kind,p.kind);let d=dist(q.p,p.p);peak=Math.max(peak,d);if(q.stance&&p.stance){let z=Math.hypot(q.p[0]-p.p[0],q.p[2]-p.p[2]);slip+=z;slipPeak=Math.max(slipPeak,z);}if(q.stance&&!p.stance)landing=Math.max(landing,d);if(!q.stance&&p.stance)release=Math.max(release,d);}}
  clamps+=f.filter(q=>q.clamped).length;
  s.render(w,w.clock+.001,E,w.clock);const repeat=feet();err=Math.max(err,...f.map((q,j)=>dist(q.p,repeat[j].p)));assert(f.every((q,j)=>q.stance===repeat[j].stance&&q.clamped===repeat[j].clamped));prev=repeat;
 }
 assert.equal(clamps,0,'Vesper support must remain reachable');assert(err<1e-5,'pause holds contacts');assert(contacts>0&&landing>0&&release>0&&dist(start,[w.p.x,w.p.y])>10,'live traversal');
 const ydrift=ymax-ymin;for(const [i,value] of [peak,slip,landing,release,slipPeak,ydrift].entries())assert(value<=budget[i]+1e-8,`${seed}/${label} budget ${i}: ${value} > ${budget[i]}`);assert.equal(cast,budget[6]);
 if(label==='straight')assert(slip<.16&&ydrift<1e-5,'straight stance preserves support plane and reduces drift');
 s.stop();console.log(JSON.stringify({seed,label,peak,clamps,err,cast,slip,landing,release,slipPeak,ydrift}));
}
