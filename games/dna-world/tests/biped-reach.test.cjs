// Live two-leg reach audit. Ceilings preserve measured parent behavior; not final motion acceptance.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,...['skill','matter','world','ecology','memory'].map(x=>require('../src/'+x+'-dna.js')())),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let serial=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
function vertices(rgb,alpha){const v=[];for(const a of uploads)for(let i=0;i+7<=a.length;i+=7)if(rgb.every((c,j)=>Math.abs(a[i+3+j]-c)<3e-5)&&Math.abs(a[i+6]-alpha)<3e-5)v.push(a.slice(i,i+3));return v;}
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const budgets={"3/straight":[24,0.316,0.214,0.207,0.306,0],"3/soft-turn":[25,0.322,0.267,0.212,0.295,0],"3/hard-turn":[26,0.439,1.271,0.221,0.439,0],"3/stop-pivot":[24,0.434,1.686,0.229,0.434,0],"3/attack":[25,0.318,0.999,0.207,0.306,40],"3/sprint":[6,0.529,0.014,0.416,0.453,0],"6/straight":[23,0.332,0.13,0.206,0.332,0],"6/soft-turn":[23,0.313,0.126,0.212,0.3,0],"6/hard-turn":[21,0.46,1.613,0.188,0.391,0],"6/stop-pivot":[19,0.404,1.012,0.199,0.404,0],"6/attack":[19,0.332,1.059,0.206,0.332,40],"6/sprint":[3,0.399,0.029,0.28,0.399,0],"7/straight":[18,0.302,0.249,0.176,0.302,0],"7/soft-turn":[18,0.322,0.244,0.136,0.322,0],"7/hard-turn":[18,0.562,2.203,0.245,0.459,0],"7/stop-pivot":[15,0.368,1.536,0.176,0.368,0],"7/attack":[19,0.416,1.29,0.176,0.28,40],"7/sprint":[4,0.43,0.019,0.312,0.42,0]};
for(const frame of [3,6,7])for(const [label,commands] of [
 ['straight',i=>({x:1})],['soft-turn',i=>({x:1,y:Math.sin(i*.08)*.15})],['hard-turn',i=>({x:i<40?1:-1,y:i<80?0:1})],['stop-pivot',i=>i<30?{x:1}:i<60?{}:{x:-1,y:.3}],['attack',i=>({x:1,attack:i===45||i===75})],['sprint',i=>({x:1,sprint:i<50||i>80})]
]){
 const w=E.create(73201,frame,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 let prev,peak=0,clamps=0,err=0,cast=0,slip=0,landing=0,release=0;const feet=()=>s.emitterDiagnostics().find(x=>x.id===-1).feet;
 for(let i=0;i<120;i++){
  E.step(w,commands(i),1/60);if(label==='stop-pivot'&&i===45)w.p.dir=2.7;
  s.render(w,w.clock,E,w.clock);const f=feet();assert.equal(f.length,2);assert(f.every(q=>q.p.every(Number.isFinite)));
  if(w.p.castAnim>0||w.p.attack>0||w.p.weaponQueue)cast++;
  if(prev)for(let j=0;j<f.length;j++){let q=f[j],p=prev[j],d=dist(q.p,p.p);peak=Math.max(peak,d);if(q.stance&&p.stance)slip+=Math.hypot(q.p[0]-p.p[0],q.p[2]-p.p[2]);if(q.stance&&!p.stance)landing=Math.max(landing,d);if(!q.stance&&p.stance)release=Math.max(release,d);}
  clamps+=f.filter(q=>q.clamped).length;
  s.render(w,w.clock+.001,E,w.clock);const repeat=feet();err=Math.max(err,...f.map((q,j)=>dist(q.p,repeat[j].p)));
  assert(f.every((q,j)=>q.stance===repeat[j].stance&&q.clamped===repeat[j].clamped),'pause preserves stance and reach');prev=repeat;
 }
 assert(err<1e-5,'paused pose');assert.equal(clamps,0,'two-leg reach must remain unclamped');if(label==='straight')assert(slip<1e-6,'straight support must not slide');const budget=budgets[frame+'/'+label];for(const [i,value] of [clamps,peak,slip,landing,release].entries())assert(value<=budget[i]+1e-8,frame+'/'+label+' budget '+i+' '+value+' > '+budget[i]);assert.equal(cast,budget[5],'actual action timing');
 s.stop();console.log(JSON.stringify({frame,label,peak,clamps,err,cast,slip,landing,release}));
}
