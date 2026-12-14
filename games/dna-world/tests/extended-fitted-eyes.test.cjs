// Generic extended frames and amorphous Flux use fitted, skinned eyes, not separate ovals.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function load(src){const scope={};new Function('document','performance','globalThis',src)({createElement:()=>({getContext:()=>({})})},performance,scope);return scope.DNAVisual;}
const V=load(fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8')),old=process.env.DW_EXTENDED_EYE_BASELINE?load(fs.readFileSync(process.env.DW_EXTENDED_EYE_BASELINE,'utf8')):null;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],point=(p,i)=>Array.from(p.vertices.subarray(i*6,i*6+3)),normal=(p,i)=>Array.from(p.vertices.subarray(i*6+3,i*6+6));
function triangles(mesh){const t=[];for(let i=0;i<mesh.indices.length;i+=3){const a=point(mesh,mesh.indices[i]),b=point(mesh,mesh.indices[i+1]),c=point(mesh,mesh.indices[i+2]),ab=sub(b,a),ac=sub(c,a),d00=dot(ab,ab),d01=dot(ab,ac),d11=dot(ac,ac),den=d00*d11-d01*d01;if(den>1e-16)t.push({a,ab,ac,d00,d01,d11,den,min:a.map((x,k)=>Math.min(x,b[k],c[k])-1e-6),max:a.map((x,k)=>Math.max(x,b[k],c[k])+1e-6)});}return t;}
function contains(ts,p){for(const {a,ab,ac,d00,d01,d11,den,min,max} of ts){if(p.some((x,i)=>x<min[i]||x>max[i]))continue;const ap=sub(p,a),d20=dot(ap,ab),d21=dot(ap,ac),u=(d11*d20-d01*d21)/den,v=(d00*d21-d01*d20)/den;if(u<-.0005||v<-.0005||u+v>1.0005)continue;if(Math.hypot(...ap.map((x,k)=>x-u*ab[k]-v*ac[k]))<1e-6)return true;}return false;}
let fixtures=0,eyes=0,vertices=0,faces=0,oldFaces=0,unchanged=0;
for(const family of [3,4,5,6,7,8,10])for(const seed of [73201,91821,4132,85766])for(const hybrid of [false,true])for(const detail of [.35,.72,1]){
 let g=V.pure(seed,family,seed%6);if(hybrid)g=V.combine(g,V.pure(seed+1,(family+4)%12,3),.31);const m=V.meshData(g,detail),which=m.parts.map((p,i)=>p.mat.glow===1.25?i:-1).filter(i=>i>=0);fixtures++;
 const special=!hybrid&&[3,6,7].includes(family);if(special){if(old){const b=old.meshData(g,detail);assert.deepEqual(m,b);}unchanged++;continue;}
 assert.equal(which.length,2,'two eyes');const sides=[];
 for(const i of which){const eye=m.parts[i],dark=m.parts[i-1],parent=family===10?m.parts[0]:m.parts[i-2];assert.equal(parent.pigment?.kind,family===10?'skin':'shell');assert.equal(eye.group,0);assert.equal(dark.group,0);assert.ok(eye.indices.length>0&&dark.indices.length>0,`empty eye ${family}/${seed}/${detail}`);eyes++;let z=0;const ts=triangles(parent);
  for(const [mesh,offset] of [[dark,.003],[eye,.007]]){for(let j=0;j<mesh.vertices.length/6;j++){const q=point(mesh,j),n=normal(mesh,j);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-5);assert.ok(contains(ts,q.map((x,k)=>x-offset*n[k])),`detached eye ${family}/${seed}/${detail}`);if(mesh===eye)z+=q[2];vertices++;}
  for(let j=0;j<mesh.indices.length;j+=3){const [a,b,c]=mesh.indices.subarray(j,j+3),face=cross(sub(point(mesh,b),point(mesh,a)),sub(point(mesh,c),point(mesh,a))),n=normal(mesh,a).map((x,k)=>x+normal(mesh,b)[k]+normal(mesh,c)[k]);assert.ok(Math.hypot(...face)>1e-10&&dot(face,n)>0);faces++;}}sides.push(Math.sign(z));}
 assert.ok(sides.includes(-1)&&sides.includes(1));
 if(old){const b=old.meshData(g,detail);assert.equal(m.parts.length,b.parts.length);assert.deepEqual(m.rig,b.rig);assert.deepEqual(m.emitters,b.emitters);assert.deepEqual(m.socket,b.socket);const edited=new Set(which.flatMap(i=>[i-1,i]));for(let i=0;i<m.parts.length;i++){if(edited.has(i)){oldFaces+=b.parts[i].indices.length/3;continue;}assert.deepEqual(m.parts[i],b.parts[i]);}}
}
console.log('Extended fitted eyes',{fixtures,unchanged,eyes,vertices,faces,oldFaces});
