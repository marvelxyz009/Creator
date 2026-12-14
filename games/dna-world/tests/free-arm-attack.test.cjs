const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const create=require('../src/gpu-scene.js'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')());
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const attack=create.freeArmAttackOffset;
for(const weapon of ['blade','focus','bow','pike'])for(const phase of ['idle','windup','release'])for(const side of [-1,1])for(const wet of [0,.5,1]){
 const act={kind:weapon,phase,flare:.75,lunge:phase==='windup'?-.07:.17},q=attack(1,wet,side,2,weapon,act,0);
 const enabled=side===-1&&(weapon==='blade'||weapon==='focus')&&phase!=='idle';
 check(enabled?Array.isArray(q)&&q.every(Number.isFinite)&&Math.abs(q[0])<=.05&&q[1]>=0&&q[1]<=.08&&q[2]<=0&&q[2]>=-.06:q===null,'bounded attack counterweight');
 if(enabled){const dry=attack(1,0,side,2,weapon,act,0);check(q.every((v,i)=>Math.abs(v-dry[i]*(1-wet))<1e-12),'wet envelope');}
 check(attack(null,wet,side,2,weapon,act,0)===null&&attack(1,wet,side,4,weapon,act,0)===null&&attack(1,wet,side,2,weapon,act,.5)===null,'excluded state');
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
for(const frame of [3,6,7])for(const weapon of ['blade','focus','pike','bow']){
 const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
 world.enemies=[];if(world.memory)world.memory.npcs=[];scene.setQualityProfile(0);Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});world.p.equipped=world.p.weapons.findIndex(w=>w.id===weapon);check(world.p.equipped>=0,'weapon present');
 const mesh=V.meshData(world.p.genome,1);let previous=null,peak=0,clamps=0,wind=0,release=0;
 for(let i=0;i<95;i++){
  if(i)E.step(world,{x:i<25?1:0,timedSkills:true,attack:i===40,ax:world.p.x+100,ay:world.p.y},1/60);
  captured=[];scene.render(world,1+world.clock,E,world.clock);
  const pack=captured.find(q=>q.bones.length===mesh.groups.length*16),m=scene.emitterDiagnostics().find(m=>m.id===-1);check(!!pack&&m.weapon?.every(Number.isFinite),'submitted weapon pose');
  const hands=['arm-1','arm1'].map(kind=>{const j=mesh.groups.indexOf(kind+'$lower');return transform(pack.model,transform(pack.bones.slice(j*16,j*16+16),mesh.rig[kind].joints[2]));});
  const act=create.sampleAction(world.p,weapon,true);wind+=Number(act.phase==='windup');release+=Number(act.phase==='release');clamps+=m.feet.filter(q=>q.clamped).length;
  check(hands.every(p=>p.every(Number.isFinite))&&m.feet.every(q=>q.p.every(Number.isFinite)),'finite limb and foot positions');
  if(previous)peak=Math.max(peak,dist(hands[0],previous));previous=hands[0];
  if(process.env.DNA_TRACE)traces.push({frame,weapon,i,act:act.phase,position:[world.p.x,world.p.y,world.p.hp,world.p.energy],hands,tip:m.weapon,feet:m.feet});
 }
 scene.stop();check(wind>0&&release>0,'actual weapon windup and release');check(clamps===0,'zero leg clamps');if(weapon==='blade'||weapon==='focus')check(peak<.30,'bounded one-handed free-arm displacement');if(!process.env.DNA_TRACE)traces.push({frame,weapon,wind,release,peak,clamps});
}
console.log(JSON.stringify({checks,traces,draws}));
