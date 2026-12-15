const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.DNA_SRC||path.join(__dirname,'../src'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const scope={};new Function('document','performance','globalThis',read('visual-genesis.js'))({createElement:()=>({getContext:()=>({})})},performance,scope);const V=scope.DNAVisual;
function load(n){const m={exports:{}};new Function('module',read(n))(m);return m.exports;}
const E=load('engine.js')(V,load('skill-dna.js')(),load('matter-dna.js')(),load('world-dna.js')(),load('ecology-dna.js')(),load('memory-dna.js')());
const pose=(p,t)=>V.motionPose(p.genome,p.motionTime||0,!!p.moving,p.castAnim||0,t,p);
const counts={attempt:0,queued:0,windup:0,contact:0,recovery:0,exit:0,cancel:0};const rejected=[],issues=[];
for(const seed of [0,42,73201])for(let f=0;f<12;f++)for(const slot of ['Q','R','X','Y']){
 const w=E.create(seed,f,'adaptive','lumen'),p=w.p;for(let i=0;i<16;i++)E.step(w,{},1/60);
 const q=()=>slot==='X'?E.queueOrgan(w,p.x+80,p.y):slot==='Y'?E.queueMastery(w,p.x+80,p.y):E.queueDNA(w,slot,p.x+80,p.y);
 counts.attempt++;if(!q()){rejected.push({seed,f,slot,mastery:slot==='Y'?E.masteryState(w):null});continue;}
 counts.queued++;let steps=0;while(p.castQueue){assert.equal(pose(p,w.clock),7);counts.windup++;E.step(w,{},1/60);assert.ok(++steps<90);}
 if(!(p.castAnim>0&&pose(p,w.clock)===8)){issues.push({seed,f,slot,cast:p.castAnim,duration:p.motionDuration,style:p.motionStyle,pose:pose(p,w.clock)});continue;}
 counts.contact++;let gotRecovery=false;while(p.castAnim>0){const progress=1-p.castAnim/p.motionDuration;const actual=pose(p,w.clock);assert.equal(actual,progress<.4?8:9);if(actual===9){gotRecovery=true;counts.recovery++;}else counts.contact++;E.step(w,{},1/60);assert.ok(++steps<150);}
 assert.ok(gotRecovery);assert.ok(pose(p,w.clock)<=6);counts.exit++;
 // fresh independent fixture, cancel queued attack with actual dodge input before release
 const c=E.create(seed,f,'adaptive','lumen'),a=c.p;for(let i=0;i<16;i++)E.step(c,{},1/60);
 const accepted=slot==='X'?E.queueOrgan(c,a.x+80,a.y):slot==='Y'?E.queueMastery(c,a.x+80,a.y):E.queueDNA(c,slot,a.x+80,a.y);
 assert.ok(accepted);assert.equal(pose(a,c.clock),7);E.step(c,{dodge:true},1/60);
 if(a.castQueue||a.castAnim>0||pose(a,c.clock)>6){issues.push({seed,f,slot,cancel:true,cast:a.castAnim,queued:!!a.castQueue,pose:pose(a,c.clock)});}else counts.cancel++;
}
assert.deepEqual(rejected,[]);assert.deepEqual(issues,[]);assert.equal(counts.queued,144);assert.equal(counts.exit,144);assert.equal(counts.cancel,144);console.log('2D actual skill phase and dodge cancellation',counts);
