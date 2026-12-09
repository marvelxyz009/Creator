const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,G=require('../src/gpu-scene.js');let meshes=0,spines=0,jaws=0,swimmers=0,blended=0,maxBones=0,angles=0;
function check(gen,detail){let d=V.meshData(gen,detail),p=V.packGPU(d.parts);meshes++;maxBones=Math.max(maxBones,d.groups.length);
assert.ok(d.groups.length<=48&&p.v.every(Number.isFinite));assert.equal(p.idx.length,d.triangles*3);
if(d.spine){spines++;let s=d.spine;if(s.jaw){jaws++;assert.ok(s.jaw.parent<s.jaw.group&&d.parts.some(p=>p.group===s.jaw.group));assert.equal(d.emitters.jaw.group,s.jaw.group);}
if(s.bones.some(b=>b.kind==='Tail'))swimmers++;
for(const b of s.bones)assert.ok(b.parent<b.group&&b.pivot.every(Number.isFinite));
for(const t of s.transitions){let p=[0,0,0];p[s.axis]=t.at;let [a,b,w]=V.spineWeights(s,p);assert.ok(a!==b&&b===t.to&&Math.abs(w-.5)<1e-7);p[s.axis]=t.at-t.width;assert.ok(V.spineWeights(s,p)[2]<1e-7);p[s.axis]=t.at+t.width;assert.ok(Math.abs(V.spineWeights(s,p)[2]-1)<1e-7);}
for(const r of Object.values(d.rig)){assert.deepEqual(r.spineBind,V.spineWeights(s,r.pivot));}
for(const e of [d.socket,d.emitters.head,d.emitters.core,...d.emitters.limbs]){assert.ok(e.group>=0&&e.group<d.groups.length&&e.point.every(Number.isFinite));if(e.group2!==undefined)assert.ok(e.group2>=0&&e.group2<d.groups.length&&e.weight>=0&&e.weight<=1);}}
for(let i=14;i<p.v.length;i+=17){assert.ok(p.v[i]>=0&&p.v[i]<d.groups.length&&p.v[i+1]>=0&&p.v[i+1]<d.groups.length&&p.v[i+2]>=0&&p.v[i+2]<=1);if(p.v[i+2]>0&&p.v[i+2]<1)blended++;}}
for(let i=0;i<12;i++){let a=V.pure(73201+i,i,i%6);check(a,1);check(a,.48);for(let j=0;j<12;j++)if(i!==j)check(V.combine(a,V.pure(933+j,j,j%6),.44),.48);}
assert.ok(spines>0&&jaws>0&&swimmers>0&&blended>0);
for(const kind of ['Rear','Tail','Neck','Head','Jaw']){let a={waterborne:true,moving:true},p=G.spineAngles(kind,a,1,{kind:'bite',phase:'windup',t:.36},1,'swimmer'),q=G.spineAngles(kind,a,1,{kind:'bite',phase:'release',t:.36},1,'swimmer');assert.deepEqual(p,q);
for(let i=0;i<120;i++){let t=i/60,action={kind:'bite',phase:'release',t:.36+.64*i/120};assert.ok(G.spineAngles(kind,a,t,action,1,'swimmer').every(Number.isFinite));angles++;}}
let bite={kind:'bite',phase:'windup',t:.36},a={moving:false};assert.ok(G.spineAngles('Jaw',a,1,bite)[2]<-.5);assert.ok(Math.abs(G.spineAngles('Jaw',{...a,injury:{head:0}},1,bite)[2])<.1);assert.ok(Math.abs(G.spineAngles('Jaw',a,1,{kind:'bite',phase:'release',t:.52})[2])<.01);
let A=Float32Array.from({length:16},(_,i)=>i),B=Float32Array.from(A,v=>v+2);assert.deepEqual(Array.from(G.blendPoseMatrix([A,B],0,1,.5)),Array.from(A,v=>v+1));
console.log({meshes,spines,jaws,swimmers,blended,maxBones,angles,releaseContinuity:5});
