const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let numbers=1;const constants={};const gl=new Proxy({}, {get(o,k){if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:numbers++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
function scene(){let s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);return s;}
function get(s){return s.emitterDiagnostics().find(x=>x.id===-1);}
function diff(a,b){const points=m=>[m.head,m.core,m.jaw,...m.limbs.map(l=>l.p),...m.feet.map(f=>f.p)].filter(Boolean);let x=points(a),y=points(b);assert.equal(x.length,y.length);return Math.max(...x.map((p,i)=>Math.hypot(...p.map((v,j)=>v-y[i][j]))));}
let failures=0,fixtures=0;
for(const [frame,donor] of [[0,1],[0,7],[2,1]]){
 const w=E.create(73201,frame,'adaptive','glasswater'),s=scene();w.enemies=[];w.reviewHideWeapon=true;
 const basin=w.region.water;Object.assign(w.p,{x:basin.x+basin.radius-10,y:basin.y,dir:0,altitude:-2,moving:false,waterborne:true});
 for(let i=0;i<30;i++)s.render(w,1+i/60,E,1+i/60);
 const t=1+29/60;Object.assign(w.p,{x:basin.x+basin.radius+1,altitude:0,waterborne:false});assert(E.waterDepth(w,w.p.x,w.p.y)<=1);
 s.render(w,t+.001,E,t);const before=get(s);
 // A value-equivalent genome must preserve the residual blend on ordinary paused exits.
 w.p.genome=JSON.parse(JSON.stringify(w.p.genome));s.render(w,t+.0015,E,t);assert(diff(before,get(s))<1e-8);
 w.pending={id:-1,genome:V.combine(w.p.genome,V.pure(73202,donor,2),.36)};assert(E.decide(w,true));
 s.render(w,t+.002,E,t);const after=get(s),fresh=scene();fresh.render(w,t,E,t);const expected=get(fresh),error=diff(after,expected);
 console.log({frame,donor,oldStance:before.feet.filter(f=>f.stance).length,newStance:after.feet.filter(f=>f.stance).length,freshStance:expected.feet.filter(f=>f.stance).length,error});fixtures++;
 if(error>1e-5||after.feet.some((f,i)=>f.stance!==expected.feet[i].stance))failures++;
 for(let i=1;i<=4;i++){s.render(w,t+.002+i/60,E,t);assert(diff(after,get(s))<1e-8,'paused mutation pose remains stable');}
 fresh.stop();s.stop();
}
assert.equal(fixtures,3);assert.equal(failures,0,'mutation must not inherit residual wet animation from old anatomy');

failures=0;fixtures=0;
for(const mode of ['gait','flap'])for(const [frame,donor] of [[0,1],[4,0],[7,4]]){
 const w=E.create(73201,frame,'adaptive','lumen'),s=scene();w.enemies=[];w.reviewHideWeapon=true;
 Object.assign(w.p,{dir:0,altitude:mode==='flap'?40:0,moving:mode==='gait',waterborne:false,flightActive:mode==='flap',motionTime:2});
 for(let i=0;i<30;i++)s.render(w,1+i/60,E,1+i/60);
 const t=1+29/60;Object.assign(w.p,{moving:false,flightActive:false});
 s.render(w,t+.001,E,t);const before=get(s);
 w.p.genome=JSON.parse(JSON.stringify(w.p.genome));s.render(w,t+.0015,E,t);assert(diff(before,get(s))<1e-8);
 w.pending={id:-1,genome:V.combine(w.p.genome,V.pure(73202,donor,2),.36)};assert(E.decide(w,true));
 s.render(w,t+.002,E,t);const after=get(s),fresh=scene();fresh.render(w,t,E,t);const expected=get(fresh),error=diff(after,expected);
 console.log({mode,frame,donor,error});fixtures++;
 if(error>1e-5||after.feet.some((f,i)=>f.stance!==expected.feet[i].stance))failures++;
 for(let i=1;i<=4;i++){s.render(w,t+.002+i/60,E,t);assert(diff(after,get(s))<1e-8,'paused mutation pose remains stable');}
 fresh.stop();s.stop();
}
assert.equal(fixtures,6);assert.equal(failures,0,'mutation must reset residual gait and flap animation');
