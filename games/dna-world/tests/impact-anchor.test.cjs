// Confirmed impact geometry and light stay in world space while the struck rig moves.
const fs=require('node:fs'),path=require('node:path');
const scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require('../src/gpu-scene.js');
let checks=0,draws=0,uploads=0;const ok=(v,m)=>{if(!v)throw Error(m);checks++;};
let serial=1,lights=null,verts=[],capture=false;const constants={};
const gl=new Proxy({}, {get(o,k){
 if(k==="getShaderParameter"||k==="getProgramParameter")return()=>true;
 if(k==="getUniformLocation")return(_,name)=>name;
 if(k==="checkFramebufferStatus")return()=>gl.FRAMEBUFFER_COMPLETE;
 if(k==="uniform4fv")return(name,v)=>{if(name==="uFXLights[0]")lights=Array.from(v);};
 if(k==="bufferSubData")return(_,off,a,start,len)=>{const d=a.subarray(start,start+len);if(!d.every(Number.isFinite))throw Error("nonfinite FX");uploads++;if(capture)for(let i=0;i+6<d.length;i+=7)if(Math.abs(d[i+3]-1)<1e-6&&Math.abs(d[i+4]-.72)<1e-6&&Math.abs(d[i+5]-.36)<1e-6&&Math.abs(d[i+6]-.625)<1e-6)verts.push(Array.from(d.subarray(i,i+3)));};
 if(k==="drawElements"||k==="drawArrays")return()=>{draws++;};
 if(/^[A-Z0-9_]+$/.test(String(k))){if(!constants[k])constants[k]=serial++;return constants[k];}
 if(String(k).startsWith("create"))return()=>({id:serial++});return()=>{};
}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const close=(a,b)=>a?.length===3&&b?.length===3&&a.every((x,i)=>Math.abs(x-b[i])<1e-5);
for(const [family,region,alt] of [[0,"lumen",0],[3,"lumen",0],[1,"glasswater",-28]]){
 const w=E.create(73201,family,"adaptive",region);w.enemies=[];w.p.altitude=alt;
 const G=create(canvas,V,{adaptive:false});G.setQualityProfile(1);
 try{
  for(let i=0;i<4;i++)G.render(w,1+i/60,E,0);
  const event=()=>({x:w.p.x,y:w.p.y,altitude:w.p.altitude,kind:"impact",life:.2,max:.32,r:18,channel:"impact",precise:true,targetId:-1,part:"core",contact:{x:w.p.x,y:w.p.y,altitude:w.p.altitude}});
  const f=event(),bytes=JSON.stringify(f);w.effects=[f];
  function snap(t){lights=null;verts=[];capture=true;G.render(w,1+t,E,t);capture=false;return {light:lights?.slice(0,3),count:verts.length,center:verts.length?Array.from({length:3},(_,k)=>(Math.max(...verts.map(v=>v[k]))+Math.min(...verts.map(v=>v[k])))/2):null,socket:G.emitterDiagnostics().find(m=>m.id===-1)?.core};}
  const a=snap(.1);ok(a.count===144&&close(a.center,[a.light[0],a.light[1]-.2,a.light[2]]),"first ring/light agree");
  w.p.altitude+=18;w.p.x+=10;const b=snap(.15);
  ok(a.socket&&b.socket&&Math.hypot(...a.socket.map((v,i)=>v-b.socket[i]))>.1,"actual rig socket moved");
  ok(close(a.light,b.light),"confirmed impact light drift "+region+" "+family+" "+JSON.stringify([a.light,b.light]));
  ok(b.count===144&&close(a.center,b.center),"confirmed ring drift");
  ok(JSON.stringify(f)===bytes,"renderer must not mutate event");
  const f2=event();w.effects=[f2];const c=snap(.2);
  ok(c.count===144&&close(c.center,[c.light[0],c.light[1]-.2,c.light[2]]),"new impact ring/light agree");
  ok(Math.abs(c.light[0]-f2.x/28)<1e-5&&Math.abs(c.light[2]-f2.y/28)<1e-5&&!close(c.light,a.light),"new event has independent anchor");
 }finally{G.stop();}
}
console.log("Stable impact presentation",{checks,draws,uploads,fixtures:3});
