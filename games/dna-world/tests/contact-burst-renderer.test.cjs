// Exercise the actual WebGL renderer's batched geometry using a GL adapter (not pixels).
const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require('../src/gpu-scene.js');
let checks=0,draws=0,uploads=0,serial=1,capture=null,verts=[];const constants={};const ok=(v,m)=>{if(!v)throw Error(m);checks++;},close=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<2e-5);
const gl=new Proxy({}, {get(o,k){
 if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;
 if(k==='getUniformLocation')return(_,name)=>name;
 if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
 if(k==='bufferSubData')return(_,off,a,start,len)=>{const d=a.subarray(start,start+len);ok(d.every(Number.isFinite),'finite upload');uploads++;if(capture)for(let i=0;i+6<d.length;i+=7)if(close(Array.from(d.subarray(i+3,i+7)),capture))verts.push(Array.from(d.subarray(i,i+3)));};
 if(k==='drawElements'||k==='drawArrays')return()=>{draws++;};
 if(/^[A-Z0-9_]+$/.test(String(k))){if(!constants[k])constants[k]=serial++;return constants[k];}
 if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};
}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2),sub=(a,b)=>a.map((v,i)=>v-b[i]);
for(const [family,region,alt] of [[0,'lumen',0],[1,'glasswater',-28],[3,'stilldunes',18]])for(const profile of [0,1]){
 const w=E.create(73201,family,'adaptive',region);w.enemies=[];w.p.altitude=alt;const G=create(canvas,V,{adaptive:false});G.setQualityProfile(profile);
 try{
  G.render(w,1,E,0);
  for(const combo of [0,2])for(const kind of ['impact','energy','blocked'])for(const normal of [{x:1,y:0,z:0},{x:0,y:0,z:-1}]){
   const f={x:w.p.x,y:w.p.y,altitude:w.p.altitude,kind:'weaponContact',life:.2,max:.4,r:19,channel:kind==='energy'?'energy':'impact',blocked:kind==='blocked',combo,a:0,targetId:-1,part:'core',contact:{x:w.p.x,y:w.p.y,altitude:w.p.altitude,normal}},before=JSON.stringify(f);w.effects=[f];
   const count=profile===0?(combo===2?4:3):(combo===2?18:10),q=create.contactBurstPaths(f,.5,count);let anchor;
   function snap(time){verts=[];capture=[...(f.blocked?[.52,.82,1]:f.channel==='energy'?[.6,.86,1]:[1,.75,.42]),.36];G.render(w,time,E,time);capture=null;ok(verts.length===count*6,'streak vertex budget '+region+' '+profile+' '+kind+' '+verts.length);
    let origins=[];for(let i=0;i<count;i++){let a=mid(verts[i*6],verts[i*6+1]),b=mid(verts[i*6+2],verts[i*6+5]);ok(close(sub(b,a),sub(q[i].b,q[i].a)),'submitted path direction/length');let o=sub(b,q[i].b);ok(close(o,sub(a,q[i].a)),'same origin for both endpoints');origins.push(o);}
    ok(origins.every(o=>close(o,origins[0])),'all streaks share contact');ok(Math.abs(origins[0][0]-f.contact.x/28)<2e-5&&Math.abs(origins[0][2]-f.contact.y/28)<2e-5,'contact planar anchor');return origins[0];}
   anchor=snap(1.1);w.p.x+=7;w.p.altitude+=4;ok(close(anchor,snap(1.2)),'stable contact after target motion');w.p.x-=7;w.p.altitude-=4;ok(JSON.stringify(f)===before,'event unchanged');
  }
 }finally{G.stop();}
}
console.log('Actual contact streak renderer',{checks,draws,uploads,fixtures:72});
