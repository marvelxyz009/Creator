const assert=require('node:assert/strict');
const gpu=require('../src/gpu-scene.js'),world=require('../src/world-dna.js')();
function inside(p,poly){let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],c=poly[j];if((a[1]>p[1])!==(c[1]>p[1])&&p[0]<(c[0]-a[0])*(p[1]-a[1])/(c[1]-a[1])+a[0])b=!b;}return b;}
const totals={regions:0,patches:0,motifs:0,triangles:0,maxTriangles:0};
for(const id of ['lumen','glasswater','stilldunes'])for(const seed of [0,1,73201,43210,0xffffffff,...Array.from({length:95},(_,i)=>Math.imul(i+1,2654435761)>>>0)]){
 const reg=world.region(seed,id),saved=JSON.stringify(reg),patches=gpu.terrainGroundPatches(reg);
 assert.equal(JSON.stringify(reg),saved);assert.deepEqual(patches,gpu.terrainGroundPatches(reg));
 let triangles=0;
 for(const p of patches){assert.equal(p.motifs.length,id==='lumen'?7:id==='glasswater'?6:9);totals.patches++;
  for(const m of p.motifs){assert.match(m.color,/^#[0-9a-f]{6}$/);assert.ok(m.weight>0&&m.weight<=.5);
   for(const v of m.vertices){assert.ok(v.every(Number.isFinite)&&inside(v,p.outer),'motif escaped patch');if(reg.water)assert.ok(Math.hypot(v[0]-reg.water.x,v[1]-reg.water.y)>reg.water.radius);for(const o of reg.obstacles)assert.ok(Math.hypot(v[0]-o.x,v[1]-o.y)>o.r);}
   // Fan triangulation used by the scene must produce nondegenerate upward-facing faces.
   for(let i=1;i<m.vertices.length-1;i++){let a=m.vertices[0],b=m.vertices[i],c=m.vertices[i+1];assert.ok((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])< -1e-5,'invalid winding or concavity');triangles++;}
   totals.motifs++;
  }
 }
 assert.ok(triangles<=70*26);totals.maxTriangles=Math.max(totals.maxTriangles,triangles);totals.triangles+=triangles;totals.regions++;
}
console.log('Biome ground motif QA',JSON.stringify(totals));
