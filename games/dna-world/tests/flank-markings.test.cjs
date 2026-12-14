// Flank ornaments must lie on the actual torso triangles at every rendered detail level.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function load(src){const scope={};const anchor='surfaceDetail();fittedDetail();';assert.ok(src.includes(anchor));src=src.replace(anchor,'const first=scene.length;surfaceDetail();global.flankReview={skin:scene.find(p=>p.vertices===torsoSurface?.vertices),marks:scene.slice(first)};fittedDetail();');new Function('document','performance','globalThis',src)({createElement:()=>({getContext:()=>({})})},performance,scope);return scope;}
const scope=load(fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8')),V=scope.DNAVisual;
const old=process.env.DW_FLANK_BASELINE?load(fs.readFileSync(process.env.DW_FLANK_BASELINE,'utf8')):null;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],point=(p,i)=>Array.from(p.vertices.subarray(i*6,i*6+3)),normal=(p,i)=>Array.from(p.vertices.subarray(i*6+3,i*6+6));
function triangles(mesh){const t=[];for(let i=0;i<mesh.indices.length;i+=3){const a=point(mesh,mesh.indices[i]),b=point(mesh,mesh.indices[i+1]),c=point(mesh,mesh.indices[i+2]),ab=sub(b,a),ac=sub(c,a),d00=dot(ab,ab),d01=dot(ab,ac),d11=dot(ac,ac),den=d00*d11-d01*d01;if(den>1e-16)t.push({a,ab,ac,d00,d01,d11,den,min:a.map((x,k)=>Math.min(x,b[k],c[k])-1e-6),max:a.map((x,k)=>Math.max(x,b[k],c[k])+1e-6)});}return t;}
function contains(ts,p){for(const {a,ab,ac,d00,d01,d11,den,min,max} of ts){if(p.some((x,i)=>x<min[i]||x>max[i]))continue;const ap=sub(p,a),d20=dot(ap,ab),d21=dot(ap,ac),u=(d11*d20-d01*d21)/den,v=(d00*d21-d01*d20)/den;if(u<-.0005||v<-.0005||u+v>1.0005)continue;if(Math.hypot(...ap.map((x,k)=>x-u*ab[k]-v*ac[k]))<1e-6)return true;}return false;}
let fixtures=0,marks=0,vertices=0,faces=0,oldFaces=0,low=0,lights=0;
for(let family=0;family<12;family++)for(const seed of [73201,91821,4132])for(const hybrid of [false,true])for(const detail of [.35,.72,1]){
 let g=V.pure(seed,family,seed%6);if(hybrid)g=V.combine(g,V.pure(seed+1,(family+4)%12,3),.31);
 scope.flankReview=null;const model=V.meshData(g,detail);fixtures++;
 if(detail<.72){assert.equal(scope.flankReview,null);low++;continue;}
 const {skin,marks:parts}=scope.flankReview;assert.ok(skin);assert.ok(parts.length>=2,`missing flank markings ${family}`);const ts=triangles(skin);
 for(const p of parts){const light=!!p.mat.emit,offset=light?.005:.002;if(light)lights++;assert.equal(p.group,'body');assert.ok(p.indices.length>0);marks++;
  for(let j=0;j<p.vertices.length/6;j++){const q=point(p,j),n=normal(p,j);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-5);assert.ok(contains(ts,q.map((x,k)=>x-offset*n[k])),`detached flank marking: family ${family}, seed ${seed}, detail ${detail}`);vertices++;}
  for(let j=0;j<p.indices.length;j+=3){const [a,b,c]=p.indices.subarray(j,j+3),face=cross(sub(point(p,b),point(p,a)),sub(point(p,c),point(p,a))),n=normal(p,a).map((x,k)=>x+normal(p,b)[k]+normal(p,c)[k]);assert.ok(Math.hypot(...face)>1e-10&&dot(face,n)>0);faces++;}}
 if(old){const prior=old.DNAVisual.meshData(g,detail);const priorMarks=old.flankReview.marks;oldFaces+=priorMarks.reduce((n,p)=>n+p.indices.length/3,0);assert.equal(priorMarks.length,parts.length);assert.deepEqual(model.rig,prior.rig);assert.deepEqual(model.emitters,prior.emitters);assert.deepEqual(model.socket,prior.socket);assert.equal(model.parts.length,prior.parts.length);const start=model.parts.findIndex(p=>p.vertices===parts[0].vertices);assert.ok(start>=0);for(let i=0;i<model.parts.length;i++){if(i>=start&&i<start+parts.length)continue;assert.deepEqual(model.parts[i].vertices,prior.parts[i].vertices);assert.deepEqual(model.parts[i].indices,prior.parts[i].indices);}}
}
assert.ok(lights>0);console.log('Fitted flank markings',{fixtures,low,marks,lights,vertices,faces,oldFaces});
