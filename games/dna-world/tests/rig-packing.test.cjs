const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);const V=scope.DNAVisual,create=require('../src/gpu-scene.js');let ik=0,meshes=0,weights=0;for(let i=0;i<300;i++){let rest=[[0,0,0],[.1,-.5,.2],[.2,-.9,.1]],q=create.solveLimb(rest,[Math.sin(i)*.7,-.6+Math.cos(i)*.4,.2]);if(Math.abs(Math.hypot(...q.joint)-q.lengths[0])>1e-7||Math.abs(Math.hypot(...q.end.map((x,j)=>x-q.joint[j]))-q.lengths[1])>1e-7)throw Error('IK');ik++;}for(let i=0;i<48;i++){let d=V.meshData(V.pure(1729+i,i%12,i%6),i%2?.48:1),p=V.packGPU(d.parts);if(p.idx.length!==d.triangles*3||!p.v.every(Number.isFinite)||p.idx.some(x=>x>=p.v.length/17))throw Error('packed bounds');for(let j=0;j<p.v.length;j+=17){if(p.v[j+14]>=d.groups.length||p.v[j+15]>=d.groups.length||p.v[j+16]<0||p.v[j+16]>1)throw Error('weight');if(p.v[j+16]>0&&p.v[j+16]<1)weights++;}meshes++;}console.log({ik,meshes,weights});


/* Inherited rest-space pigmentation: same geometry, independently inherited profiles. */
{
 const assert=require('node:assert/strict');
 const sample=[-.53,.37,.29,.21,1.43,.48,.87,2.05,.15,-.17,1.13,.82];
 const samplePart=(pig,zSign=1)=>({vertices:new Float32Array(Array.from({length:4},(_,i)=>[sample[i*3],sample[i*3+1],sample[i*3+2]*zSign,0,1,0]).flat()),indices:new Uint32Array([0,1,2]),mat:{c:[.52,.46,.38],rough:.6,metal:0},pigment:{...pig,origin:[0,0,0],accent:[.08,.09,.10],phase:.3,strength:.8}});
 const signature=p=>Array.from(V.packGPU([samplePart(p)]).v).filter((_,i)=>i%17===6).map(x=>x.toFixed(5)).join(',');
 const profiles=[],signatures=new Set();
 for(let i=0;i<12;i++){
  const d=V.meshData(V.pure(73201,i,0),.48),pig=d.parts.filter(p=>p.pigment);
  assert.ok(pig.length>0);const profile=pig[0].pigment.profile;assert.equal(profile.length,4);assert.ok(profile.every(Number.isFinite));
  for(const p of pig)assert.deepEqual(p.pigment.profile,profile);
  profiles.push(profile);signatures.add(signature(pig[0].pigment));
  const pp=pig[0].pigment,a=V.packGPU([samplePart(pp,1)]).v,b=V.packGPU([samplePart(pp,-1)]).v;
  for(let k=0;k<a.length;k+=17)for(let j=6;j<9;j++)assert.equal(a[k+j],b[k+j]);
 }
 assert.equal(new Set(profiles.map(p=>p.join(','))).size,12);assert.equal(signatures.size,12);
 for(const [a,b,w] of [[0,1,.3],[3,7,.5],[4,5,.7],[9,10,.2]]){
  const g=V.combine(V.pure(1,a,0),V.pure(2,b,1),w),d=V.meshData(g,.48),p=d.parts.find(p=>p.pigment).pigment;
  const ancestry=g.lineage.ancestry;
  for(let j=0;j<4;j++){let expected=0;V.frames.forEach((f,i)=>expected+=ancestry[f.id]*profiles[i][j]);assert.ok(Math.abs(p.profile[j]-expected)<1e-12);}
  const packed=V.packGPU(d.parts);assert.ok(packed.v.every(Number.isFinite));assert.deepEqual(V.packGPU(d.parts).v,packed.v);
 }
 console.log('12 distinct bilateral pigment profiles and 4 inherited profile fixtures passed');
}
