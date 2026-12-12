// Actual renderer + GL buffer capture: live social cues follow actor height, not the ground.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,...['skill','matter','world','ecology','memory'].map(x=>require('../src/'+x+'-dna.js')())),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let serial=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
function vertices(rgb,alpha){const v=[];for(const a of uploads)for(let i=0;i+7<=a.length;i+=7)if(rgb.every((c,j)=>Math.abs(a[i+3+j]-c)<3e-5)&&Math.abs(a[i+6]-alpha)<3e-5)v.push(a.slice(i,i+3));return v;}
let count=0;
for(const profile of [0,1]){
 const w=E.create(73201,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(profile);const a=w.enemies.find(e=>e.eco);assert(a);w.enemies=[a];w.relays=[];w.effects=[];w.reviewHideWeapon=true;a.x=w.p.x+25;a.y=w.p.y+12;w.ecology.companionId=a.id;a.eco.parents=[1001,1002];a.eco.age=4;a.eco.intent={kind:'packHunt'};
 const cues=[[[.57,.98,.71],.75,144,.07],[[.57,.98,.71],.38,36,1.32],[[.55,.90,.62],.45,96,.065],[[.94,.71,.38],.62,72,.07]];
 for(const h of [0,-28,42,-56,0]){
  a.altitude=h;uploads.length=0;s.render(w,w.clock,E,w.clock);
  for(const [rgb,alpha,n,y] of cues){const v=vertices(rgb,alpha);assert.equal(v.length,n,'marker geometry '+rgb+'/'+alpha);const avg=v.reduce((s,p)=>s+p[1],0)/v.length;assert(Math.abs(avg-y-h/28)<3e-5,'marker height '+rgb+'/'+alpha+' '+avg+' expected '+(y+h/28));count++;}
 }
 a.dead=true;uploads.length=0;s.render(w,w.clock,E,w.clock);for(const [rgb,alpha] of cues){assert.equal(vertices(rgb,alpha).length,0,'dead actor marker');count++;}s.stop();
}
console.log('Live community markers',count,'checks passed');
