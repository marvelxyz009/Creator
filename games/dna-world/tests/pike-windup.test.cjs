const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const create=require('../src/gpu-scene.js'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')());
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const phase=create.choreographyT;
check(phase('pike','windup',0)===0&&Math.abs(phase('pike','windup',.36)-.5)<1e-12&&phase('pike','release',.36)===.5&&phase('pike','release',1)===1,'unchanged contact and recovery boundaries');
check(Math.abs(phase('pike','windup',.36*.45)-.36)<1e-12,'earlier thrust preparation');
for(let i=0;i<=100;i++){
 const t=.36*i/100;
 for(const kind of ['blade','bow','focus','bite','natural']){const peak=kind==='blade'||kind==='bow'||kind==='bite'?.5:kind==='focus'?.46:.48,u=t/.36,old=u<=.76?.36*u/.76:.36+(peak-.36)*(u-.76)/.24;check(Math.abs(phase(kind,'windup',t)-old)<1e-12,'non-pike windup unchanged');}
 if(i)check(phase('pike','windup',t)>phase('pike','windup',.36*(i-1)/100),'monotone pike choreography');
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
 const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false}),weapon='pike';
 world.enemies=[];if(world.memory)world.memory.npcs=[];scene.setQualityProfile(0);Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});world.p.equipped=world.p.weapons.findIndex(w=>w.id===weapon);
 const mesh=V.meshData(world.p.genome,1);let previous=null,clamps=0,starts=0,combos=new Set(),peaks=[0,0,0],wind=[0,0,0];
 for(let i=0;i<240;i++){
  if(i){const attack=i>=40&&starts<3&&world.p.attack<=0&&!world.p.weaponQueue&&!world.p.castQueue;if(attack)starts++;E.step(world,{x:i<25?1:0,timedSkills:true,attack,ax:world.p.x+100,ay:world.p.y},1/60);}
  captured=[];scene.render(world,1+world.clock,E,world.clock);
  const pack=captured.find(q=>q.bones.length===mesh.groups.length*16),m=scene.emitterDiagnostics().find(m=>m.id===-1);check(!!pack&&m.weapon?.every(Number.isFinite),'submitted weapon pose');
  const hands=['arm-1','arm1'].map(kind=>{const j=mesh.groups.indexOf(kind+'$lower');return transform(pack.model,transform(pack.bones.slice(j*16,j*16+16),mesh.rig[kind].joints[2]));});
  const act=create.sampleAction(world.p,weapon,true);if(act.phase==='windup'){combos.add(act.combo);wind[act.combo]++;}
  const points=[...hands,m.weapon];if(previous)for(let j=0;j<3;j++)peaks[j]=Math.max(peaks[j],dist(points[j],previous[j]));previous=points;
  clamps+=m.feet.filter(q=>q.clamped).length;check(points.every(p=>p.every(Number.isFinite)),'finite hand/weapon');
  if(process.env.DNA_TRACE)traces.push({frame,i,phase:act.phase,combo:act.combo,position:[world.p.x,world.p.y,world.p.hp,world.p.energy,world.p.attack,world.p.castAnim],hands,tip:m.weapon,feet:m.feet});
 }
 scene.stop();check(combos.size===3&&wind.every(n=>n>0),'all three actual pike combo stages');check(clamps===0,'zero leg clamps');check(peaks[0]<.43&&peaks[1]<.47&&peaks[2]<.78,'bounded three-stage pike hand and tip movement');if(!process.env.DNA_TRACE)traces.push({frame,peaks,clamps,wind});
}
console.log(JSON.stringify({checks,traces,draws}));
