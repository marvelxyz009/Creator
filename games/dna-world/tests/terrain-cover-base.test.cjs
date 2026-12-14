const assert=require('node:assert/strict'),G=require('../src/gpu-scene.js');
let cases=0,faces=0,maxRadius=0;
for(const id of ['lumen','glasswater','stilldunes'])for(let seed=0;seed<100;seed++)for(const R of [.35,1.2,2.8]){
 let draws=0,s=seed+1;const rng=()=>{draws++;s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const x=8+seed*.37,z=17-seed*.09,form=G.terrainForm(seed,x,z),snapshot=JSON.stringify(form),parts=G.terrainCoverBaseGeometry(id,x,z,R,rng,form);
 assert.equal(draws,146);assert.equal(parts.length,6);assert.equal(JSON.stringify(form),snapshot);
 for(const p of parts){assert.equal(p.faces.length,35);for(const q of p.points){assert.ok(q.every(Number.isFinite));assert.ok(q[1]>=0);let d=Math.hypot(q[0]-x,q[2]-z)/R;maxRadius=Math.max(maxRadius,d);assert.ok(d<=1,'foundation outside collision footprint');}
 for(const f of p.faces){const [a,b,c]=f.map(i=>p.points[i]),u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8);faces++;}}cases++;
}
console.log('Cover foundation geometry',JSON.stringify({cases,faces,maxRadius}));
