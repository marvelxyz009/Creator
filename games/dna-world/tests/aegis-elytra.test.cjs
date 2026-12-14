// Check pure Aegis elytra markings against the actual shell triangles.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const scope={};new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))({createElement:()=>({getContext:()=>({})})},performance,scope);const V=scope.DNAVisual;
function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}function sub(a,b){return a.map((v,i)=>v-b[i])}function point(p,i){return Array.from(p.vertices.subarray(i*6,i*6+3))}
function contains(mesh,p){for(let i=0;i<mesh.indices.length;i+=3){let a=point(mesh,mesh.indices[i]),b=point(mesh,mesh.indices[i+1]),c=point(mesh,mesh.indices[i+2]),ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d00=dot(ab,ab),d01=dot(ab,ac),d11=dot(ac,ac),d20=dot(ap,ab),d21=dot(ap,ac),den=d00*d11-d01*d01;if(den<1e-16)continue;let v=(d11*d20-d01*d21)/den,w=(d00*d21-d01*d20)/den;if(v<-.0005||w<-.0005||v+w>1.0005)continue;if(Math.hypot(...ap.map((x,k)=>x-v*ab[k]-w*ac[k]))<1e-6)return true;}return false;}
let fixtures=0,seams=0,vertices=0,triangles=0;
for(const seed of [73201,91821,4132,85766])for(const detail of [.35,.72,1]){
 const m=V.meshData(V.pure(seed,2,seed%6),detail),eyes=m.parts.map((p,i)=>p.mat.glow===1.25?i:-1).filter(i=>i>=0);assert.equal(eyes.length,2);fixtures++;
 for(const i of eyes){const shell=m.parts[i-7];assert.equal(shell.pigment?.kind,'shell');for(const j of [i-5,i-4]){const p=m.parts[j];assert.equal(p.group,0);assert.ok(p.indices.length>0);seams++;triangles+=p.indices.length/3;
 for(let k=0;k<p.vertices.length;k+=6){const q=Array.from(p.vertices.subarray(k,k+3)).map((v,i)=>v-.002*p.vertices[k+3+i]);assert.ok(contains(shell,q),'marking not on shell');vertices++;}}}
}
console.log('Aegis elytra attachment',{fixtures,seams,vertices,triangles});
