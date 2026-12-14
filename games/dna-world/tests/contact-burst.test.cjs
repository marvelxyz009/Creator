// The shared contact streak geometry is deterministic, bounded and respects the contact normal.
const assert=require("node:assert/strict"),G=require("../src/gpu-scene.js");let checks=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
for(const n of [{x:1,y:0,z:0},{x:-1,y:0,z:0},{x:0,y:0,z:1},{x:0,y:0,z:-1},{x:0,y:1,z:0},{x:.3,y:.4,z:.5}]){
 const d=[n.x,n.z,n.y],length=Math.hypot(...d),axis=d.map(x=>x/length);
 for(const blocked of [false,true])for(const channel of ["impact","energy"])for(const combo of [0,2])for(const count of [3,4,8,10,18])for(const t of [0,.15,.5,.85,1]){
  const f={a:.7,blocked,channel,combo,contact:{normal:n,altitude:0}},before=JSON.stringify(f),q=G.contactBurstPaths(f,t,count);
  ok(q.length===count,"particle budget");ok(JSON.stringify(q)===JSON.stringify(G.contactBurstPaths(f,t,count)),"deterministic");
  ok(JSON.stringify(f)===before,"immutable input");
  for(const p of q){ok([...p.a,...p.b,p.width].every(Number.isFinite)&&Math.hypot(...p.b)<1.5&&p.width>0&&p.width<.11,"bounded finite streak");
   if(blocked)ok(Math.abs(dot(p.b,axis))<1e-10&&Math.abs(dot(p.a,axis))<1e-10,"shield tangential plane");
   else if(channel==="energy"||t<=.15)ok(dot(p.b,axis)>0,"outward contact");
  }
 }
}
for(const f of [{},{a:NaN,contact:{normal:{x:0,y:0,z:0}}},{a:1,contact:{normal:{x:NaN,y:0,z:1}}}]){
 const q=G.contactBurstPaths(f,NaN,99);ok(q.length===18&&q.every(p=>[...p.a,...p.b,p.width].every(Number.isFinite)),"finite legacy fallback");
}
const physical=G.contactBurstPaths({a:0,contact:{normal:{x:1,y:0,z:0}}},.8,10),energy=G.contactBurstPaths({a:0,channel:"energy",contact:{normal:{x:1,y:0,z:0}}},.8,10);
ok(physical.some((p,i)=>p.width>energy[i].width&&p.b[1]<energy[i].b[1]),"physical and energy presentation distinct");
console.log("Directional contact streaks",{checks});
