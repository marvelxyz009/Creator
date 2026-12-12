const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let numbers=1;const constants={};const gl=new Proxy({}, {get(o,k){if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:numbers++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
function scene(){let s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);return s;}
function get(s){return s.emitterDiagnostics().find(x=>x.id===-1);}
function diff(a,b){const points=m=>[m.head,m.core,m.jaw,...m.limbs.map(l=>l.p),...m.feet.map(f=>f.p)].filter(Boolean);let x=points(a),y=points(b);assert.equal(x.length,y.length);return Math.max(...x.map((p,i)=>Math.hypot(...p.map((v,j)=>v-y[i][j]))));}
let failures=0,fixtures=0;
for(const [frame,donor] of [[0,1],[4,0],[7,4],...Array.from({length:12},(_,i)=>[i,(i+5)%12])]){
 const w=E.create(73201,frame,'adaptive','stilldunes'),s=scene();w.enemies=[];w.reviewHideWeapon=true;
 for(let i=0;i<30;i++){E.step(w,{x:1},1/60);s.render(w,w.clock,E,w.clock);}
 assert(w.p.moving,'real movement before mutation');const t=w.clock;
 w.pending={id:-1,genome:V.combine(w.p.genome,V.pure(73202,donor,2),.36)};assert(E.decide(w,true));assert(w.p.moving);
 s.render(w,t+.001,E,t);const after=get(s),fresh=scene();fresh.render(w,t,E,t);const expected=get(fresh),error=diff(after,expected);
 const stances=after.feet.filter(f=>f.stance).length, freshStances=expected.feet.filter(f=>f.stance).length;
 console.log({frame,donor,error,stances,freshStances});fixtures++;
 if(error>1e-5||stances!==freshStances)failures++;
 for(let i=1;i<=4;i++){fresh.render(w,t+i/60,E,t);s.render(w,t+i/60,E,t);assert(diff(after,get(s))<1e-8);assert(diff(expected,get(fresh))<1e-8);}
 let resumed=0;
 for(let i=1;i<=20;i++){E.step(w,{x:1},1/60);fresh.render(w,w.clock,E,w.clock);s.render(w,w.clock,E,w.clock);const a=get(s),b=get(fresh);assert(diff(a,b)<1e-5);resumed=Math.max(resumed,diff(after,a));}
 assert(resumed>.01,'real movement resumes after mutation');
 fresh.stop();s.stop();
}
assert.equal(fixtures,15);assert.equal(failures,0,'active mutation must agree with first render of active actor');
