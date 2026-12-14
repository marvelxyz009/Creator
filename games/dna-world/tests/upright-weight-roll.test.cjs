const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const create=require('../src/gpu-scene.js'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')());
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const roll=create.uprightWeightRoll;
for(let i=0;i<64;i++)for(const gait of [0,.25,.5,1]){
 const p=i*Math.PI/32,x=roll(p,gait,0,2,1.2,.5,'idle',0);
 check(Math.abs(x)<=.018&&Math.abs(x+roll(p+Math.PI,gait,0,2,1.2,.5,'idle',0))<1e-12,'bounded opposing support');
 check(Math.abs(roll(p,gait,.5,2,1.2,.5,'idle',0)-x*.5)<1e-12,'wet blend');
 for(const args of [[p,gait,0,4,1.2,.5,'idle',0],[null,gait,0,2,1.2,.5,'idle',0],[p,gait,0,2,1.2,.5,'windup',0],[p,gait,0,2,1.2,.5,'release',0],[p,gait,0,2,1.2,.5,'idle',.5]])check(roll(...args)===0,'excluded pose');
}
let captured=[],model=null,numbers=1,draws=0;const constants={};
const gl=new Proxy({}, {get(o,k){
 if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;
 if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
 if(k==='getUniformLocation')return(_,name)=>name;
 if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';
 if(k==='uniformMatrix4fv')return(name,_,m)=>{if(name==='uModel')model=Array.from(m);if(name==='uBones[0]')captured.push({model,bones:Array.from(m)});};
 if(k==='bufferSubData')return(_,offset,a,start,length)=>{assert.ok(a.subarray(start,start+length).every(Number.isFinite),'finite FX');};
 if(k==='bufferData')return(_,a)=>{if(a instanceof Float32Array)assert.ok(a.every(Number.isFinite),'finite GPU upload');};
 if(k==='drawElements'||k==='drawArrays')return(...v)=>{draws++;assert.ok(Number.isFinite(k==='drawArrays'?v[2]:v[1]));};
 if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}
 if(String(k).startsWith('create'))return()=>({id:numbers++});return()=>{};
}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const transform=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]],dist=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]));
const traces=[];
for(const frame of [3,6,7]){
 const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
 world.enemies=[];if(world.memory)world.memory.npcs=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
 const mesh=V.meshData(world.p.genome,1);let prev=null,peak=0,stop=0,clamps=0,moves=0,low=Infinity,high=-Infinity;
 const renderHands=()=>{
  captured=[];scene.render(world,1+world.clock,E,world.clock);
  const pack=captured.find(q=>q.bones.length===mesh.groups.length*16);check(!!pack,'actual player bone upload');
  const root=pack.bones.slice(0,16);if(world.p.moving){const tilt=Math.atan2(root[6],root[5]);low=Math.min(low,tilt);high=Math.max(high,tilt);}
  return ['arm-1','arm1'].map(kind=>{const i=mesh.groups.indexOf(kind+'$lower');check(i>=0,'lower arm rig');return transform(pack.model,transform(pack.bones.slice(i*16,i*16+16),mesh.rig[kind].joints[2]));});
 };
 for(let i=0;i<130;i++){
  if(i)E.step(world,i<95?{x:1,y:i>55?.2:0}:{},1/60);
  const a=renderHands(),m=scene.emitterDiagnostics().find(m=>m.id===-1);check(a.every(q=>q.every(Number.isFinite))&&m.feet.every(q=>q.p.every(Number.isFinite)),'finite arm and feet positions');
  if(prev){const d=Math.max(...a.map((q,j)=>dist(q,prev[j])));if(i<95)peak=Math.max(peak,d);else stop=Math.max(stop,d);}
  prev=a;clamps+=m.feet.filter(q=>q.clamped).length;moves+=Number(world.p.moving);
  if(i===80){const hold=renderHands();check(a.every((p,j)=>dist(p,hold[j])<1e-6),'paused arm pose invariant');}
 }
 scene.stop();check(peak<.16&&stop<.12,'existing bounded hand displacement');check(clamps===0&&moves>90,'preserved leg reach and movement');check(low<-.005&&high>.005,'submitted root leans both directions');traces.push({frame,peak,stop,clamps,moves,low,high});
}
console.log(JSON.stringify({checks,traces,draws}));
