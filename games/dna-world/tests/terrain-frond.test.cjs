const assert=require('node:assert/strict');
const create=require('../src/gpu-scene.js');
const stats={cases:0,faces:0,maxVertices:0};
for(const seed of [0,1,73201,0xffffffff])for(let i=0;i<120;i++){
 const f=create.terrainForm(seed,i*.21,i*.31),a=[i*.2,Math.sin(i)*.5,i*.3],ang=f.turn,run=i%10===0?0:.12+f.aspect*.7;
 const b=[a[0]+Math.cos(ang)*run,a[1]+.23+f.height*.17,a[2]+Math.sin(ang)*run],w=.11+f.spread*.13;
 const q=create.terrainFrondGeometry(a,b,w,.08);
 assert.deepEqual(q,create.terrainFrondGeometry(a,b,w,.08));assert.deepEqual(q.points[0],a);assert.deepEqual(q.points.at(-1),b);
 assert.equal(q.points.length,8);assert.equal(q.faces.length,8);
 for(const p of q.points)assert.ok(p.every(Number.isFinite));
 for(const face of q.faces){const [p,r,s]=face.map(i=>q.points[i]),u=r.map((x,i)=>x-p[i]),v=s.map((x,i)=>x-p[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert.ok(Math.hypot(...cross)>1e-7);if(run>0)assert.ok(cross[1]>0,'face not up-facing');stats.faces++;}
 // Every internal edge belongs to exactly two triangles.
 const edges=new Map();for(const f of q.faces)for(let j=0;j<3;j++){const key=[f[j],f[(j+1)%3]].sort((a,b)=>a-b).join(':');edges.set(key,(edges.get(key)||0)+1);}
 assert.equal([...edges.values()].filter(n=>n===1).length,6);assert.ok([...edges.values()].every(n=>n===1||n===2));stats.cases++;stats.maxVertices=Math.max(stats.maxVertices,q.points.length);
}
console.log('Terrain frond QA',JSON.stringify(stats));
