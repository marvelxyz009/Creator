const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,...['skill','matter','world','ecology','memory'].map(x=>require('../src/'+x+'-dna.js')())),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let serial=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const near=(a,b)=>Math.abs(a-b)<3e-5;
function vertices(rgb){const v=[];for(const a of uploads)for(let i=0;i+7<=a.length;i+=7)if(rgb.every((c,j)=>near(a[i+3+j],c)))v.push(a.slice(i,i+3));return v;}
let count=0;
for(const profile of [0,1]){
 const w=E.create(73201,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(profile);w.enemies=[];w.reviewHideWeapon=true;
 for(const kind of ['ecoCare','ecoHunt','ecoPack','ecoGift','link','matterLink'])for(const [altitude,targetAltitude] of [[-28,-56],[42,-28],[0,0]]){
  w.effects=[{kind,x:w.p.x,y:w.p.y,tx:w.p.x+22,ty:w.p.y+12,altitude,targetAltitude,r:32,color:'#ab31e9',life:.6,max:1}];uploads.length=0;s.render(w,w.clock,E,w.clock);const v=vertices([171/255,49/255,233/255]);assert.equal(v.length,6,kind+' ribbon');
  for(const [i,j,x,y,z] of [[0,1,w.p.x/28,.7+altitude/28,w.p.y/28],[2,5,(w.p.x+22)/28,.7+targetAltitude/28,(w.p.y+12)/28]]){const p=v[i].map((n,k)=>(n+v[j][k])/2);assert(p.every((n,k)=>near(n,[x,y,z][k])),kind+' actual endpoint '+i+' '+p);}
  count++;
 }
 s.stop();
}
// Real ecology tick with hunter and prey at controlled submerged coordinates.
{
 const w=E.create(73201,1,'adaptive','glasswater'),h=w.enemies.find(e=>e.id===1002),p=w.enemies.find(e=>e.id===1001);for(const e of w.enemies){e.x=1350;e.y=800;if(e.eco){e.eco.reserve=95;e.eco.feedCD=20;}}
 w.p.x=55;w.p.y=55;h.x=177;h.y=177;p.x=196;p.y=177;for(const e of [h,p]){e.altitude=-12;e.waterborne=true;e.eco.waterHome=w.region.water.id;e.eco.feedCD=0;}h.eco.reserve=20;p.eco.reserve=85;w.ecology.accumulator=.49;
 E.step(w,{},1/60);const f=w.effects.find(f=>f.kind==='ecoHunt'||f.kind==='ecoPack');assert(f,'actual submerged hunt');assert(f.altitude===-12&&f.targetAltitude===-12&&f.x===177&&f.tx===196);assert(p.hp<p.maxHp);count++;
}
console.log('Spatial community links',count,'cases passed');
