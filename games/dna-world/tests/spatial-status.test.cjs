// Status geometry uses the event height; a pending echo mark tracks its live target.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require(process.env.DNA_ENGINE_SOURCE||'../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let numbers=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:numbers++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const near=(a,b,eps=3e-5)=>Math.abs(a-b)<eps;
function vertices(rgb){const v=[];for(const a of uploads)for(let i=0;i+7<=a.length;i+=7)if(rgb.every((c,j)=>near(a[i+3+j],c)))v.push(a.slice(i,i+3));return v;}
const w=E.create(73201,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
let count=0;
for(const [kind,color] of [['heal',[.47,.95,.40]],['slow',[.55,.66,1]],['echo',[.82,.55,1]]])for(const altitude of [-28,0,42]){
 w.effects=[{kind,x:w.p.x,y:w.p.y,altitude,max:.5,life:.3}];uploads.length=0;s.render(w,w.clock,E,w.clock);let v=vertices(color);assert(v.length>=240,'status ring submitted');assert(v.slice(0,240).every(p=>near(p[1],altitude/28+.1)),'status ring event height '+kind);count++;
}
// Original marker location is deliberately far outside the current view; target position wins.
for(const altitude of [-28,0,42]){
 w.p.altitude=altitude;w.effects=[{kind:'echoMark',x:99999,y:99999,altitude:0,targetId:-1,color:'#a712ed',max:.5,life:.3}];uploads.length=0;s.render(w,w.clock,E,w.clock);let v=vertices([167/255,18/255,237/255]);assert.equal(v.length,48,'live mark survives stale event culling');let mean=v.reduce((a,p)=>a.map((x,i)=>x+p[i]/v.length),[0,0,0]);assert(near(mean[0],w.p.x/28)&&near(mean[1],altitude/28+.08)&&near(mean[2],w.p.y/28),'live mark tracks current altitude and position');count++;
}
s.stop();
// Actual simulation releases a delayed echo on a submerged player; event follows recorded target height.
const q=E.create(73201,1,'adaptive','glasswater'),basin=E.waterBasin(q);q.enemies=[];q.p.x=basin.x;q.p.y=basin.y;q.p.altitude=-12;q.p.waterborne=true;q.p.invuln=0;q.echoes=[{player:true,id:-1,wait:.001,amount:2}];let hp=q.p.hp;E.step(q,{dive:true},1/60);let f=q.effects.find(e=>e.kind==='echo');assert(f&&f.targetId===-1&&near(f.altitude,q.p.altitude)&&f.altitude<0,'actual echo records player altitude');assert(q.p.hp<hp,'echo damage unchanged');assert.equal(q.echoes.length,0);count++;
// An enemy echo uses that enemy's current depth, never the player's.
const eworld=E.create(73201,1,'adaptive','glasswater'),pool=E.waterBasin(eworld),enemy=eworld.enemies.find(e=>e.eco?.role==='grazer')||eworld.enemies.find(e=>!e.boss);assert(enemy);eworld.enemies=[enemy];eworld.p.x=55;eworld.p.y=55;enemy.x=pool.x;enemy.y=pool.y;enemy.altitude=-12;enemy.waterborne=true;enemy.waterHome=pool;enemy.cd=99;enemy.skillCD=99;eworld.echoes=[{player:false,id:enemy.id,wait:.001,amount:2}];let enemyHp=enemy.hp;E.step(eworld,{},1/60);let impact=eworld.effects.find(e=>e.kind==='echo');assert(impact&&impact.targetId===enemy.id&&near(impact.altitude,enemy.altitude)&&impact.altitude<0,'actual enemy echo records enemy altitude');assert(enemy.hp<enemyHp,'enemy echo damage unchanged');assert.equal(eworld.echoes.length,0);count++;
console.log('Spatial status effects',count,'traces passed');
