// Resolved multi-target organ/mastery endpoint geometry does not track moving actors or display misses.
const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require('../src/gpu-scene.js');
let n=0,draws=0,uploads=0,serial=1,verts=[],rgb=[];const constants={},ok=(v,m)=>{if(!v)throw Error(m);n++;},close=(a,b)=>a?.length===3&&b?.length===3&&a.every((v,i)=>Math.abs(v-b[i])<1e-5);
const gl=new Proxy({}, {get(o,k){
 if(k==="getShaderParameter"||k==="getProgramParameter")return()=>true;
 if(k==="getUniformLocation")return(_,name)=>name;
 if(k==="checkFramebufferStatus")return()=>gl.FRAMEBUFFER_COMPLETE;
 if(k==="bufferSubData")return(_,off,a,start,len)=>{const d=a.subarray(start,start+len);if(!d.every(Number.isFinite))throw Error("nonfinite FX");uploads++;for(let i=0;i+6<d.length;i+=7)if(rgb.length===3&&rgb.every((v,j)=>Math.abs(d[i+3+j]-v/255)<1e-6))verts.push(Array.from(d.subarray(i,i+3)));};
 if(k==="drawElements"||k==="drawArrays")return()=>{draws++;};
 if(/^[A-Z0-9_]+$/.test(String(k))){if(!constants[k])constants[k]=serial++;return constants[k];}
 if(String(k).startsWith("create"))return()=>({id:serial++});return()=>{};
}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const mean=vs=>[0,1,2].map(i=>vs.reduce((s,v)=>s+v[i],0)/vs.length);
for(const kind of ["organCast","masteryCast"]){
 const w=E.create(73201,1,"adaptive","glasswater");w.enemies=[];w.p.altitude=-28;
 const G=create(canvas,V,{adaptive:false});G.setQualityProfile(1);
 try{
  for(let i=0;i<4;i++)G.render(w,1+i/60,E,0);
  const isOrgan=kind==="organCast",contact=(x,y,altitude,part="core")=>({x,y,altitude,part,side:"center"});
  const hit={id:-1,outcome:"hit",contact:contact(w.p.x,w.p.y,-28)},hit2={id:98765,outcome:"hit",contact:contact(w.p.x+22,w.p.y+12,-14)},miss={id:98766,outcome:"miss",contact:contact(w.p.x+42,w.p.y+22,-14)};
  const f={kind,life:.375,max:.75,x:w.p.x-20,y:w.p.y,altitude:-28,sourceId:98767,a:0,r:90,shape:"chain",color:"#123456",resolved:true,points:[hit,miss,hit2],...(isOrgan?{organId:"tentacle",organ:"tentacle"}:{masteryId:"chorus",organ:"core"})};
  const before=JSON.stringify(f);w.effects=[f];rgb=isOrgan?[0xf5,0xff,0xe8]:[0x12,0x34,0x56];
  function snap(t){verts=[];G.render(w,1+t,E,t);const stride=isOrgan?36:48,skip=isOrgan?0:12;ok(verts.length===stride*2,"exactly two resolved contact rings, no miss "+kind+" "+verts.length);return [0,1].map(i=>mean(verts.slice(i*stride+skip,(i+1)*stride)));}
  const a=snap(.1);for(let i=0;i<2;i++){const c=[hit,hit2][i].contact;ok(Math.abs(a[i][0]-c.x/28)<1e-5&&Math.abs(a[i][2]-c.y/28)<1e-5,"first target exact planar");}
  w.p.altitude+=18;w.p.x+=10;const b=snap(.15);ok(close(a[0],b[0]),"resolved moving target drift "+kind+" "+JSON.stringify([a[0],b[0]]));ok(close(a[1],b[1]),"other target stable");
  ok(JSON.stringify(f)===before,"resolved feedback remains immutable");
  const fresh={...f,points:[{...hit,contact:contact(w.p.x,w.p.y,w.p.altitude)},miss,hit2]};w.effects=[fresh];const c=snap(.2);ok(!close(c[0],a[0])&&close(c[1],a[1]),"independent new event retains separate targets");
 }finally{G.stop();}
}
console.log("Resolved organ/mastery contacts",{checks:n,draws,uploads,fixtures:2});
