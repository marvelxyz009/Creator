const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,G=require('../src/gpu-scene.js');let meshes=0,joints=0,weights=0,maxBones=0,angles=0;
function check(g,detail){const d=V.meshData(g,detail),p=V.packGPU(d.parts);assert.ok(d.groups.length<=48);maxBones=Math.max(maxBones,d.groups.length);assert.ok(p.v.every(Number.isFinite));assert.equal(p.idx.length,d.triangles*3);
for(const [k,r] of Object.entries(d.rig)){if(!r.softJoints||!r.joints)continue;const a=d.groups.indexOf(k),b=d.groups.indexOf(k+'$lower');assert.ok(a>=0&&b>=0);assert.ok(d.parts.some(x=>x.group===a&&x.group2===b));joints++;}
for(let i=14;i<p.v.length;i+=17){assert.ok(p.v[i]>=0&&p.v[i]<d.groups.length&&p.v[i+1]>=0&&p.v[i+1]<d.groups.length&&p.v[i+2]>=0&&p.v[i+2]<=1);if(p.v[i+2]>0&&p.v[i+2]<1)weights++;}
for(const s of [d.emitters.head,d.emitters.core,...d.emitters.limbs])assert.ok(s.group>=0&&s.group<d.groups.length&&s.point.every(Number.isFinite));meshes++;}
for(let i=0;i<12;i++){const a=V.pure(1729+i,i,i%6);check(a,1);check(a,.48);for(let j=0;j<12;j++)if(i!==j)check(V.combine(a,V.pure(909+j,j,j%6),.44),.48);}
assert.ok(joints>0&&weights>0);
for(const kind of ['wing1','fin0_1','tail','tentacle2']){const wing=kind.startsWith('wing'),a={moving:true,altitude:wing?30:0,flightActive:wing,waterborne:!wing},inj={...a,injury:{appendages:0,axial:0}};let healthy=[],hurt=[];
for(let i=0;i<120;i++){let t=i/60,p=G.softJointAngles(kind,a,t,1,2,null,1),q=G.softJointAngles(kind,inj,t,1,2,null,1);assert.ok(p.every(Number.isFinite)&&q.every(Number.isFinite));healthy.push(p);hurt.push(q);angles+=2;}
const range=arr=>arr[0].map((_,k)=>Math.max(...arr.map(v=>v[k]))-Math.min(...arr.map(v=>v[k]))).reduce((s,v)=>s+v,0);assert.ok(range(healthy)>.1);assert.ok(range(hurt)<range(healthy)*.30);
const dead={...a,dead:true,deathAge:1},d=G.softJointAngles(kind,dead,3);assert.deepEqual(d,G.softJointAngles(kind,dead,4));}
for(const [kind,action] of [['wing1','wing'],['tail','tail'],['tentacle2','grasp']]){const actor={moving:true},p=G.softJointAngles(kind,actor,1,1,0,{kind:action,phase:'windup',t:.36},1),q=G.softJointAngles(kind,actor,1,1,0,{kind:action,phase:'release',t:.36},1);assert.deepEqual(p,q);}
console.log({meshes,joints,weights,maxBones,angles,releaseContinuity:3});
