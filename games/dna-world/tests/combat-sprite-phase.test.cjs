const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.DNA_SRC||path.join(__dirname,'../src'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const visual=read('visual-genesis.js'),scope={};new Function('document','performance','globalThis',visual)({createElement:()=>({getContext:()=>({})})},performance,scope);const V=scope.DNAVisual;
function load(n){const m={exports:{}};new Function('module',read(n))(m);return m.exports;}
const E=load('engine.js')(V,load('skill-dna.js')(),load('matter-dna.js')(),load('world-dna.js')(),load('ecology-dna.js')(),load('memory-dna.js')());
const pose=(p,time=0)=>V.motionPose(p.genome,p.motionTime||0,!!p.moving,p.castAnim||0,time,p);let cases=0,windup=0,contact=0,recovery=0,idle=0,legacy=0;
for(let f=0;f<12;f++)for(let weapon=0;weapon<4;weapon++){
 const w=E.create(73201,f,'adaptive','lumen'),p=w.p;assert.ok(E.switchWeapon(w,weapon));
 for(let i=0;i<16;i++)E.step(w,{},1/60);assert.equal(p.attack,0);let steps=0;
 for(let stage=0;stage<3;stage++){
  while(p.attack>0||p.castAnim>0){E.step(w,{},1/60);assert.ok(++steps<300);}
  assert.ok(E.queueWeapon(w,p.x+80,p.y));assert.equal(p.weaponQueue.combo,stage);let seen=0,phase=0;
  while(p.weaponQueue){assert.equal(pose(p,w.clock),7);windup++;E.step(w,{},1/60);assert.ok(++seen<90);}
  assert.ok(p.castAnim>0);assert.equal(pose(p,w.clock),8,'first actual release frame must show contact');contact++;
  while(p.castAnim>0){let actual=pose(p,w.clock),progress=1-p.castAnim/p.motionDuration;assert.equal(actual,progress<.40?8:9);if(actual===9){phase++;recovery++;}else contact++;E.step(w,{},1/60);assert.ok(++seen<90);}
  assert.ok(phase>0);assert.ok(pose(p,w.clock)<=6);idle++;cases++;
 }
 for(const t of [.30,.18,.06,0]){assert.equal(V.motionPose(p.genome,0,false,t,0),t>.24?7:t>.12?8:t>0?9:V.motionPose(p.genome,0,false,0,0,p));legacy++;}
}
const g=V.pure(42,0,0);for(const key of ['weaponQueue','castQueue','bioPlan','queued'])assert.equal(pose({genome:g,[key]:{},castAnim:0}),7);assert.equal(pose({genome:g,wind:.1}),7);assert.equal(pose({genome:g,dead:true,castAnim:.32}),0);
console.log('2D actual weapon combo phase mapping',{cases,windup,contact,recovery,idle,legacy});
