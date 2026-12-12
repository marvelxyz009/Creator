// Spatial displacement and research feedback keep their event altitude.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require(process.env.DNA_ENGINE_SOURCE||'../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let serial=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const near=(a,b,eps=3e-5)=>Math.abs(a-b)<eps;
function vertices(rgb){const v=[];for(const a of uploads)for(let i=0;i+7<=a.length;i+=7)if(rgb.every((c,j)=>near(a[i+3+j],c)))v.push(a.slice(i,i+3));return v;}
const mid=(a,b)=>a.map((x,i)=>(x+b[i])/2);let count=0;
for(const profile of [0,1]){
 const w=E.create(73201,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(profile);w.enemies=[];w.reviewHideWeapon=true;
 for(const kind of ['researchScan','rareMutation','phenomenon','pushTrace'])for(const life of [.2,.6]){
  const ground=kind==='phenomenon',color='#ab31e9',rgb=[171/255,49/255,233/255],capture=(altitude,targetAltitude=altitude)=>{w.effects=[{kind,x:w.p.x,y:w.p.y,tx:w.p.x+22,ty:w.p.y+12,altitude,targetAltitude,ground,r:32,color,max:1,life}];uploads.length=0;s.render(w,w.clock,E,w.clock);return vertices(rgb);};
  const base=capture(0);assert(base.length>=24&&base.length%6===0,kind+' submits triangles');
  for(const alt of [-28,42]){const moved=capture(alt),dy=ground?0:alt/28;assert.equal(moved.length,base.length);if(kind==='pushTrace'){for(const i of [1,2])assert(moved[i].every((v,k)=>near(v,base[i][k]+(k===1?dy:0))));}for(let j=kind==='pushTrace'?12:0;j<base.length;j+=6){for(const [a,b] of [[j,j+1],[j+2,j+5]]){const p=mid(moved[a],moved[b]),q=mid(base[a],base[b]);assert(near(p[0],q[0])&&near(p[1],q[1]+dy)&&near(p[2],q[2]),kind+' preserves segment altitude');}}count++;}
  if(kind==='pushTrace'){const moved=capture(-28,42);assert.equal(moved.length,base.length);assert(near(moved[1][1],base[1][1]-1));assert(near(moved[2][1],base[2][1]+1.5));count++;}
 }
 s.stop();
}
for(const alt of [-28,42]){const w=E.create(73201,0,'adaptive','stilldunes');w.reviewStudio=true;w.p.altitude=alt;const p=w.p,source={x:p.x-20,y:p.y,dir:0};const traveled=E.physicalImpulse(w,source,p,12);assert(traveled>1);const f=w.effects.find(f=>f.kind==='pushTrace');assert(f&&near(f.altitude,alt)&&near(f.targetAltitude,alt)&&near(f.tx,p.x)&&near(f.ty,p.y));count++;}
// Real dive from the survey surface and an actual impulse crossing the basin edge.
{
 const w=E.create(73201,1,'adaptive','glasswater'),q=E.surveyPoints(w).find(q=>q.medium==='water');
 w.enemies.forEach(e=>{e.x=1350;e.y=800});w.p.x=q.x;w.p.y=q.y;w.p.altitude=0;
 let ticks=0;while(!E.surveyStatus(w).canObserve&&ticks<150){E.step(w,{dive:true},1/60);ticks++;}
 assert(ticks>0&&ticks<150&&E.submerged(w.p)&&E.surveyStatus(w).canObserve);const energy=w.p.energy;
 assert(E.observeSurvey(w,q.id)&&E.surveyStatus(w).observed===1&&near(w.p.energy,energy-6));
 const f=w.effects.find(f=>f.kind==='researchScan');assert(f&&f.altitude===q.altitude&&f.x===q.x&&f.y===q.y);
 const s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.effects=[f];uploads.length=0;s.render(w,w.clock,E,w.clock);const v=vertices([181/255,228/255,238/255]);
 assert(v.length>=48,'real underwater survey feedback submitted');
 for(let j=0;j<48;j+=6){assert(near(mid(v[j],v[j+1])[1],q.altitude/28+.15));assert(near(mid(v[j+2],v[j+5])[1],q.altitude/28+.15));}
 s.stop();count++;console.log('Actual dive survey',{ticks,playerAltitude:w.p.altitude,markerAltitude:f.altitude});
}
{
 const w=E.create(73201,1,'adaptive','glasswater'),b=w.region.water,p=w.p;p.x=b.x+110;p.y=b.y;p.altitude=-Math.min(40,E.waterDepth(w,p.x,p.y));p.waterborne=true;
 const before={x:p.x,y:p.y,altitude:p.altitude},traveled=E.physicalImpulse(w,{x:p.x-20,y:p.y,dir:0},p,60),f=w.effects.find(f=>f.kind==='pushTrace');
 assert(traveled>1&&E.waterDepth(w,p.x,p.y)===0&&!p.waterborne&&p.altitude===0);assert(f&&f.altitude===before.altitude&&f.targetAltitude===p.altitude&&f.x===before.x&&f.tx===p.x);
 const s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.effects=[f];uploads.length=0;s.render(w,w.clock,E,w.clock);const v=vertices([223/255,212/255,170/255]);
 assert(v.length>=12,'shoreline impulse feedback submitted');assert(near(v[1][0],before.x/28)&&near(v[1][1],before.altitude/28+.42));assert(near(v[2][0],p.x/28)&&near(v[2][1],p.altitude/28+.42));
 s.stop();count++;console.log('Actual shoreline impulse',{traveled,startAltitude:before.altitude,endAltitude:p.altitude});
}
console.log('Spatial research and impulse',count,'checks passed (GL mock and actual physicalImpulse at controlled heights)');
