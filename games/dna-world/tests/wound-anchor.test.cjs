// Distinguish a precise wound contact from a persistent attached injury indicator.
const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require('../src/gpu-scene.js');
let n=0,draws=0,uploads=0,serial=1,verts=[];const constants={},ok=(v,m)=>{if(!v)throw Error(m);n++;},close=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-5);
const gl=new Proxy({}, {get(o,k){
 if(k==="getShaderParameter"||k==="getProgramParameter")return()=>true;
 if(k==="getUniformLocation")return(_,name)=>name;
 if(k==="checkFramebufferStatus")return()=>gl.FRAMEBUFFER_COMPLETE;
 if(k==="bufferSubData")return(_,off,a,start,len)=>{const d=a.subarray(start,start+len);if(!d.every(Number.isFinite))throw Error("nonfinite FX");uploads++;for(let i=0;i+6<d.length;i+=7)if(Math.abs(d[i+3]-0xe3/255)<1e-6&&Math.abs(d[i+4]-0xa0/255)<1e-6&&Math.abs(d[i+5]-0x81/255)<1e-6)verts.push(Array.from(d.subarray(i,i+3)));};
 if(k==="drawElements"||k==="drawArrays")return()=>{draws++;};
 if(/^[A-Z0-9_]+$/.test(String(k))){if(!constants[k])constants[k]=serial++;return constants[k];}
 if(String(k).startsWith("create"))return()=>({id:serial++});return()=>{};
}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
for(const [family,region,alt] of [[0,"lumen",0],[3,"stilldunes",0],[1,"glasswater",-28]]){
 const w=E.create(73201,family,"adaptive",region);w.enemies=[];w.p.altitude=alt;
 const G=create(canvas,V,{adaptive:false});G.setQualityProfile(1);
 try{
  for(let i=0;i<4;i++)G.render(w,1+i/60,E,0);
  const f={x:w.p.x,y:w.p.y,altitude:alt,kind:"partWound",life:.4,max:.7,r:26,targetId:-1,part:"core",color:"#e3a081",contact:{x:w.p.x+7,y:w.p.y-5,altitude:alt}};
  function snap(t){verts=[];G.render(w,1+t,E,t);const ring=verts.slice(-84);ok(ring.length===84&&ring.every(v=>Math.abs(v[1]-ring[0][1])<1e-6),"84 wound ring vertices share height");const xs=ring.map(v=>v[0]),zs=ring.map(v=>v[2]); // fourteen segments include extrema along X; symmetric around center in Z.
   return [(Math.min(...xs)+Math.max(...xs))/2,ring[0][1],(Math.min(...zs)+Math.max(...zs))/2];}
  w.effects=[f];const a=snap(.1);
  ok(Math.abs(a[0]-f.contact.x/28)<1e-5&&Math.abs(a[2]-f.contact.y/28)<1e-5,"precise wound ring uses recorded planar contact");
  w.p.altitude+=18;w.p.x+=10;const b=snap(.15);ok(close(a,b),"precise wound does not follow moved rig");
  const status={...f};delete status.contact;w.effects=[status];const c=snap(.2),socket=G.emitterDiagnostics().find(m=>m.id===-1).core;
  ok(close(c,socket),"imprecise status still follows live core");
  w.p.x+=10;const d=snap(.25);ok(!close(c,d),"imprecise attached indicator moves");
  const absent={...status,targetId:987654,altitude:alt};w.effects=[absent];const e=snap(.3);
  ok(close(e,[absent.x/28,.6+alt/28,absent.y/28]),"missing socket fallback honors medium altitude");
 }finally{G.stop();}
}
console.log("Precise wound presentation",{checks:n,draws,uploads,fixtures:3});
