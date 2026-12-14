const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,counts={fixtures:0,vertices:0,pigmented:0,unchanged:0,otherChannels:0};
// The remainder-based reference independently checks the inherited profile and legacy fallback.
function referenceRGB(part,j){
 const p=part.pigment,c=part.mat.c,raw=part.vertices,k=j*6,x=raw[k]+p.origin[0],y=raw[k+1]+p.origin[1],z=p.profile?Math.abs(raw[k+2]+p.origin[2]):raw[k+2]+p.origin[2];
 let f=(z*.49-x*.22)%1;if(f<0)f+=1;let t=f<.5?f*2:(1-f)*2;
 const wave=p.profile?x*p.profile[0]+y*p.profile[1]+z*p.profile[2]+p.phase*.159+p.profile[3]*t*t*(3-2*t):x*.54+y*.25+z*.35+p.phase*.159+.09*t*t*(3-2*t);
 f=wave%1;if(f<0)f+=1;t=f<.5?f*2:(1-f)*2;
 const band=t*t*(3-2*t),shell=p.kind==="shell",amount=p.strength*(shell?.10+.24*band:.06+.16*band),tone=1-(shell?.16:.09)*p.strength*band;
 // Rest-space anatomical tone multiplies the inherited band; legacy packs omit the axis.
 let anatomical=1;
 if(p.shadeAxis){let u=Math.max(0,Math.min(1,.5+.5*(raw[k+3]*p.shadeAxis[0]+raw[k+4]*p.shadeAxis[1])));u=u*u*(3-2*u);anatomical=1+p.strength*(shell?.10-.34*u:.24-.44*u);}
 return c.map((v,i)=>{const value=(v+(p.accent[i]-v)*amount)*(tone*anatomical);return Math.fround(p.shadeAxis?Math.min(1,Math.max(0,value)):value);});
}
function verify(g,lod){
 const m=V.meshData(g,lod),plain=V.packGPU(m.parts.map(({pigment,...part})=>part)),colored=V.packGPU(m.parts);
 assert.deepEqual(plain.idx,colored.idx);assert.equal(colored.idx.length,m.triangles*3);assert.equal(plain.v.length,colored.v.length);
 let offset=0,changed=0;
 for(const part of m.parts){let tones=new Set();for(let j=0;j<part.vertices.length/6;j++,offset++){let k=offset*17,modified=false;if(part.pigment){let ref=referenceRGB(part,j);for(let c=0;c<3;c++)assert.equal(colored.v[k+6+c],ref[c]);}
  for(let c=0;c<17;c++){let a=plain.v[k+c],b=colored.v[k+c];if(c<6||c>8||!part.pigment){assert.equal(a,b);counts.otherChannels++;}else{assert(Number.isFinite(b)&&b>=0&&b<=1);modified||=Math.abs(a-b)>1e-6;}}
  if(modified){counts.pigmented++;changed++;}else counts.unchanged++;if(part.pigment)tones.add(colored.v[k+6].toFixed(5));}
  if(part.pigment&&part.vertices.length>100&&part.mat.c[0]>.001)assert(tones.size>1);
 }
 assert(changed>0);assert.deepEqual(V.packGPU(V.meshData(g,lod).parts).v,colored.v);counts.fixtures++;counts.vertices+=colored.v.length/17;
}
for(let f=0;f<12;f++)for(let lod of [.55,1])verify(V.pure(73201+f,f,f%6),lod);
for(let f=0;f<12;f++)verify(V.combine(V.pure(73201,f,f%6),V.pure(24571,(f+5)%12,(f+3)%6),.45),.8);
for(let i=0;i<12;i++){let g=V.pure(99991+i,i,i%6);g.genes=g.genes.map((_,j)=>(i+j)%2?100:0);verify(g,.72);}
// Other GPU pack callers (terrain/weapon/etc.) have no pigment metadata.
const p={vertices:new Float32Array([0,0,0,0,1,0,1,0,0,0,1,0,0,0,1,0,1,0]),indices:new Uint32Array([0,1,2]),mat:{c:[.2,.4,.6],rough:.5,metal:0},group:0};
const q=V.packGPU([p]);for(let i=0;i<3;i++)assert.deepEqual(Array.from(q.v.slice(i*17+6,i*17+9)),Array.from(new Float32Array(p.mat.c)));
console.log('Creature pigmentation',counts);

 // Nacre's surface-conforming dorsal armour: preserve a closed, nondegenerate
 // manifold and consistent face/vertex normals at every supported detail level.
 let scutesChecked=0,scuteFaces=0;
 for(let lod of [.34,.48,.55,.72,.8,1])for(let form of [0,50,100])for(let stability of [0,50,100]){
  const g=V.pure(73201,1,1);g.genes[1]=form;g.genes[3]=stability;
  const m=V.meshData(g,lod),rows=lod<.4?3:Math.max(5,Math.round(12*lod)),cols=lod<.4?4:Math.max(4,Math.round(8*Math.sqrt(lod))),count=2*(rows+1)*(cols+1);
  for(let p of m.parts.slice(1,10)){
   assert.equal(p.vertices.length,count*6);assert.equal(p.indices.length,3*(4*rows*cols+4*(rows+cols)));assert.equal(p.group,0);assert.equal(p.pigment.kind,'shell');assert(p.vertices.every(Number.isFinite));
   const edges=new Map();
   for(let i=0;i<p.indices.length;i+=3){
    const ids=Array.from(p.indices.slice(i,i+3));assert(ids.every(id=>id<count));assert.equal(new Set(ids).size,3);
    for(let j=0;j<3;j++){let a=ids[j],b=ids[(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b),old=edges.get(key)||[0,0];old[0]++;old[1]+=a<b?1:-1;edges.set(key,old);}
    let [a,b,c]=ids.map(id=>Array.from(p.vertices.slice(id*6,id*6+3))),u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    assert(Math.hypot(...n)>1e-10);scuteFaces++;
    if(i<rows*cols*4*3){let avg=[0,0,0];for(let id of ids)for(let j=0;j<3;j++)avg[j]+=p.vertices[id*6+3+j];assert(n.reduce((s,x,j)=>s+x*avg[j],0)>=-1e-9);}
   }
   for(let [degree,winding] of edges.values()){assert.equal(degree,2);assert.equal(winding,0);}scutesChecked++;
  }
 }
 console.log('Nacre dorsal scute topology',{scutesChecked,scuteFaces});

 // Vesper inlay: each decorated vertex must sit on its actual plate face
 // after removing the intentional 0.002 normal offset.
 {
 const v=(a,k)=>Array.from(a.slice(k,k+3)),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a);
 function segment(p,a,b){let d=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),d)/(dot(d,d)||1)));return len(sub(p,add(a,mul(d,t))));}
 function triangle(p,a,b,c){let u=sub(b,a),w=sub(c,a),q=sub(p,a),uu=dot(u,u),uw=dot(u,w),ww=dot(w,w),qu=dot(q,u),qw=dot(q,w),den=uu*ww-uw*uw;if(den>1e-18){let x=(ww*qu-uw*qw)/den,y=(uu*qw-uw*qu)/den;if(x>=0&&y>=0&&x+y<=1)return len(sub(q,add(mul(u,x),mul(w,y))));}return Math.min(segment(p,a,b),segment(p,b,c),segment(p,c,a));}
 let inlays=0,faces=0,vertices=0;
 for(let lod of [.34,.48,.72,1])for(let form of [0,50,100])for(let stability of [0,50,100]){
  const g=V.pure(73201,0);g.genes[1]=form;g.genes[3]=stability;const m=V.meshData(g,lod);
  for(let i of [2,4,6,8,10]){const plate=m.parts[i-1],seam=m.parts[i];assert(seam.indices.length>0);assert.equal(seam.group,plate.group);assert.deepEqual(seam.spine,plate.spine);const ts=[];
   for(let j=0;j<plate.indices.length;j+=3)ts.push([0,1,2].map(k=>v(plate.vertices,plate.indices[j+k]*6)));
   for(let j=0;j<seam.vertices.length;j+=6){let p=sub(v(seam.vertices,j),mul(v(seam.vertices,j+3),.002)),best=Infinity;for(let t of ts){if(t.some(q=>Math.abs(q[0]-p[0])>.3))continue;best=Math.min(best,triangle(p,...t));if(best<1e-7)break;}assert(best<2e-6);vertices++;}
   for(let j=0;j<seam.indices.length;j+=3){let ids=[0,1,2].map(k=>seam.indices[j+k]*6),[a,b,c]=ids.map(k=>v(seam.vertices,k)),n=ids.map(k=>v(seam.vertices,k+3)).reduce(add),z=cross(sub(b,a),sub(c,a));assert(len(z)>1e-10);assert(dot(z,n)>0);faces++;}inlays++;
  }
 }
 console.log('Vesper fitted dorsal inlay',{inlays,faces,vertices});
 }

 // Gene-gated flank decoration: identify expected attachment parts by their
 // authored order; test rest-pose geometry with independent nearest-face math.
 {
 const v=(a,k)=>Array.from(a.slice(k,k+3)),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a);
 function segment(p,a,b){let d=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),d)/(dot(d,d)||1)));return len(sub(p,add(a,mul(d,t))));}
 function triangle(p,a,b,c){let u=sub(b,a),w=sub(c,a),q=sub(p,a),uu=dot(u,u),uw=dot(u,w),ww=dot(w,w),qu=dot(q,u),qw=dot(q,w),den=uu*ww-uw*uw;if(den>1e-18){let x=(ww*qu-uw*qw)/den,y=(uu*qw-uw*qu)/den;if(x>=0&&y>=0&&x+y<=1)return len(sub(q,add(mul(u,x),mul(w,y))));}return Math.min(segment(p,a,b),segment(p,b,c),segment(p,c,a));}
 let checked=0;
 for(let lod of [.34,.48,.72,1])for(let relation of [0,31,53,100])for(let memory of [0,34,100]){
  const g=V.pure(73201,0);g.genes[5]=relation;g.genes[6]=memory;g.genes[1]=relation;g.genes[3]=memory;const m=V.meshData(g,lod);
  // Inlay meshes are unpigmented, indexed as sequential independent triangles.
  const seams=m.parts.filter((p,i)=>i>=11&&p.group===0&&!p.pigment&&p.indices.length>0&&p.vertices.length/6===p.indices.length&&p.indices.every((x,j)=>x===j));
  // Three crown and two jaw inlays are always present on pure Vesper.
  const authored=17+(g.genes[4]>45?2:0)+(relation>30?6:0)+(memory>33?4:0)+(relation>52?2:0);
  // At the two near LODs the shared flank pass appends tapered torso inlays.
  const bands=memory>65?4:3,extra=lod>=.72?2*bands+(relation>57?2*Math.ceil(bands/2):0):0;
  assert.equal(seams.length,authored+extra);
  assert.equal(seams.filter(p=>p.mat.glow===1.25).length,2);
  const parents=m.parts.filter(p=>p.group===0&&p.pigment).map(p=>{const ts=[];for(let j=0;j<p.indices.length;j+=3){let t=[0,1,2].map(k=>v(p.vertices,p.indices[j+k]*6));ts.push({t,min:[0,1,2].map(k=>Math.min(...t.map(q=>q[k]))),max:[0,1,2].map(k=>Math.max(...t.map(q=>q[k])))});}return ts;});
  function near(p,ts){let best=Infinity;for(let {t,min,max} of ts){if(p.some((x,k)=>x<min[k]-2e-6||x>max[k]+2e-6))continue;best=Math.min(best,triangle(p,...t));if(best<1e-7)break;}return best;}
  for(let [i,p] of seams.entries()){const shared=i>=authored,points=[];for(let j=0;j<p.vertices.length;j+=6)points.push(sub(v(p.vertices,j),mul(v(p.vertices,j+3),p.mat.glow===1.25||(shared&&p.mat.glow>0)?.005:.002)));const candidates=shared?[parents[0]]:parents;assert(candidates.some(ts=>near(points[0],ts)<2e-6&&points.every(q=>near(q,ts)<2e-6)));for(let j=0;j<p.indices.length;j+=3){let ids=[0,1,2].map(k=>p.indices[j+k]*6),[a,b,c]=ids.map(k=>v(p.vertices,k)),n=ids.map(k=>v(p.vertices,k+3)).reduce(add),z=cross(sub(b,a),sub(c,a));assert(len(z)>1e-10);assert(dot(z,n)>0);}checked++;}
 }
 console.log('Vesper gene-gated flank inlays',{checked});
 }

 // The shoulder centreline no longer doubles back into a broad swept ring.
 // Check both shoulder plates at actual actor LODs and extreme shape genes.
 {
 let plates=0,faces=0;
 for(const lod of [.34,.48,.72,1])for(const form of [0,50,100])for(const stability of [0,50,100])for(const relation of [0,100]){
  const g=V.pure(73201,0);g.genes[1]=form;g.genes[3]=stability;g.genes[5]=relation;
  const h=.04+(form-50)/100*.19,m=V.meshData(g,lod);
  const shoulders=m.parts.filter(p=>p.group===0&&p.pigment?.kind==='shell'&&Math.abs(p.vertices[0]-.20)<.01&&Math.abs(p.vertices[1]-(1.70+h))<.01&&Math.abs(Math.abs(p.vertices[2])-.25)<.01);
  assert.equal(shoulders.length,2);assert(shoulders.some(p=>p.vertices[2]>0)&&shoulders.some(p=>p.vertices[2]<0));
  for(const p of shoulders){const v=p.vertices;assert(v.every(Number.isFinite));
   for(let i=0;i<p.indices.length;i+=3){const [a,b,c]=Array.from(p.indices.slice(i,i+3),j=>j*6),u=[v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2]],w=[v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    assert(Math.hypot(...n)>1e-10);assert(n.reduce((s,x,j)=>s+x*(v[a+3+j]+v[b+3+j]+v[c+3+j]),0)>0);faces++;
   }plates++;
  }
 }
 console.log('Vesper shoulder winding',{plates,faces});
 }

 // Pure Vesper dorsal plate sweeps must not fold at low detail or extreme Stability.
 {
 let plates=0,faces=0;
 for(const lod of [.34,.48,.72,1])for(const form of [0,50,100])for(const stability of [0,50,100]){
  const g=V.pure(73201,0);g.genes[1]=form;g.genes[3]=stability;const m=V.meshData(g,lod);
  for(const j of [1,3,5,7,9]){const p=m.parts[j],v=p.vertices;assert.equal(p.group,0);assert.equal(p.pigment.kind,'shell');assert(v.every(Number.isFinite));
   for(let i=0;i<p.indices.length;i+=3){const [a,b,c]=Array.from(p.indices.slice(i,i+3),j=>j*6),u=[v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2]],w=[v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    assert(Math.hypot(...n)>1e-10);assert(n.reduce((s,x,k)=>s+x*(v[a+3+k]+v[b+3+k]+v[c+3+k]),0)>0);faces++;
   }plates++;
  }
 }
 console.log('Vesper dorsal plate winding',{plates,faces});
 }

// Pure Vesper terminal muzzle cap: copied skin ring geometry, exact tip closure and finite winding.
{
 let caps=0,faces=0;
 const v=(a,k)=>Array.from(a.slice(k,k+3)),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 for(let lod of [.34,.48,.72,1])for(let form of [0,50,100])for(let stability of [0,50,100]){
  const g=V.pure(73201,0);g.genes[1]=form;g.genes[3]=stability;const m=V.meshData(g,lod),body=m.parts[0],seg=Math.max(5,Math.round(Math.round(78*.72)*lod)),sides=Math.max(5,Math.round(Math.round(32*.82)*Math.sqrt(lod))),first=Math.max(1,Math.round(seg*.91)),rows=seg-first;
  const count=(rows+2)*sides+1,parts=m.parts.filter(p=>p.group===0&&!p.pigment&&p.vertices.length/6===count&&p.indices.length===3*(2*rows+1)*sides);
  assert.equal(parts.length,1);const p=parts[0];assert(p.vertices.every(Number.isFinite));
  for(let j=0;j<=(rows);j++)for(let k=0;k<sides;k++){const a=((first+j)*sides+k)*6,b=(j*sides+k)*6;for(let q=0;q<3;q++)assert(Math.abs(p.vertices[b+q]-body.vertices[a+q]-.003*body.vertices[a+q+3])<2e-7);}
  for(let k=0;k<sides;k++)assert.deepEqual(v(p.vertices,(rows*sides+k)*6),v(p.vertices,((rows+1)*sides+k)*6));
  for(let i=0;i<p.indices.length;i+=3){const ids=[0,1,2].map(k=>p.indices[i+k]*6),[a,b,c]=ids.map(k=>v(p.vertices,k)),n=cross(sub(b,a),sub(c,a)),avg=[0,1,2].map(k=>ids.reduce((s,id)=>s+p.vertices[id+3+k],0));assert(Math.hypot(...n)>1e-10);assert(dot(n,avg)>0);faces++;}
  caps++;
 }
 console.log('Vesper fitted muzzle cap',{caps,faces});
}

// Pure Mycel thigh sweep and Vesper ankle/forefoot skin must remain finite and
// consistently wound at every shipping LOD without changing the articulated rig.
{
 let fixtures=0,parts=0,faces=0;
 for(let f of [0,6])for(let seed of [73201,24491,99991])for(let lod of [.34,.48,.72,1])for(let form of [0,50,100])for(let stability of [0,50,100]){
  const g=V.pure(seed,f);g.genes[1]=form;g.genes[3]=stability;const m=V.meshData(g,lod);
  const legs=m.parts.filter(p=>m.groups[p.group].startsWith('leg')&&p.pigment?.kind==='skin');
  assert.equal(legs.length,f===0?4:2);
  for(let p of legs){assert(p.vertices.every(Number.isFinite));assert(p.joints?.length===3);
   const v=p.vertices;for(let i=0;i<p.indices.length;i+=3){
    const a=p.indices[i]*6,b=p.indices[i+1]*6,c=p.indices[i+2]*6;assert([a,b,c].every(k=>k>=0&&k+5<v.length));
    const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2];
    const nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;assert(Math.hypot(nx,ny,nz)>1e-10);
    assert(nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5])>0);faces++;
   }parts++;
  }fixtures++;
 }
 console.log('Pure Mycel and Vesper limb sweep winding',{fixtures,parts,faces});
}

// Nacre's pure flank gills and fitted seams: both sides, all shipped LODs,
// and the optional horn/resonance branches which shift the second side.
{
 let fixtures=0,plates=0,inlays=0,faces=0;
 function verifyFlank(g,lod){
  const m=V.meshData(g,lod),second=37+(g.genes[4]>42?2:0)+(g.genes[5]>42?1:0);
  for(let first of [10,second])for(let j=0;j<12;j++){
   const p=m.parts[first+j],plate=j%2===0;assert.equal(p.group,0);
   assert.equal(p.pigment?.kind==='shell',plate);assert(p.vertices.every(Number.isFinite));assert(p.indices.length>0);
   const v=p.vertices;for(let i=0;i<p.indices.length;i+=3){
    const a=p.indices[i]*6,b=p.indices[i+1]*6,c=p.indices[i+2]*6;assert([a,b,c].every(k=>k>=0&&k+5<v.length));
    const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2];
    const nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;assert(Math.hypot(nx,ny,nz)>1e-10);
    assert(nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5])>0);faces++;
   }if(plate)plates++;else inlays++;
  }fixtures++;
 }
 for(let seed of [73201,24491,99991])for(let lod of [.34,.48,.72,1])for(let form of [0,50,100])for(let st of [0,50,100]){let g=V.pure(seed,1);g.genes[1]=form;g.genes[3]=st;verifyFlank(g,lod);}
 for(let lod of [.34,1])for(let mu of [0,42,43,100])for(let re of [0,42,43,100]){let g=V.pure(73201,1);g.genes[4]=mu;g.genes[5]=re;verifyFlank(g,lod);}
 console.log('Nacre flank gill winding',{fixtures,plates,inlays,faces});
}

// Branch leaves are paired shell surfaces on the same inherited stalk.
{
 let fixtures=0,leaves=0,faces=0;
 for(let f=3;f<12;f++)for(let lod of [.34,.48,.72,1])for(let seed of [73201,43]){
  const g=V.pure(seed,f),m=V.meshData(g,lod),branch=V.morph(g).branch,expected=branch>.32?2*(2+Math.round(branch*3)):0;
  const hits=[];for(let j=0;j<m.parts.length-1;j++){const a=m.parts[j],b=m.parts[j+1],u=a.vertices,v=b.vertices;if(a.group===0&&b.group===0&&a.pigment?.kind==='shell'&&b.pigment?.kind==='shell'&&u.length===v.length&&Math.abs(v[0]-u[0]+.14)<1e-5&&Math.abs(v[1]-u[1]-.15)<1e-5&&Math.abs(Math.abs(v[2]-u[2])-.12)<1e-5)hits.push(a,b);}
  assert.equal(hits.length,expected);
  for(let p of hits){const v=p.vertices;assert(v.every(Number.isFinite));for(let i=0;i<p.indices.length;i+=3){const a=p.indices[i]*6,b=p.indices[i+1]*6,c=p.indices[i+2]*6;const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2],nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;assert(Math.hypot(nx,ny,nz)>1e-10);assert(nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5])>0);faces++;}leaves++;}fixtures++;
 }
 console.log('Extended branch leaf winding',{fixtures,leaves,faces});
}

// Pure upright lower torso armor: closed, surface-aligned scutes with paired inlays.
{
 let fixtures=0,plates=0,seams=0,faces=0;
 function check(p,limit){const v=p.vertices;assert(v.every(Number.isFinite));assert(p.indices.length>0);for(let i=0;i<p.indices.length;i+=3){const a=p.indices[i]*6,b=p.indices[i+1]*6,c=p.indices[i+2]*6;assert([a,b,c].every(k=>k>=0&&k+5<v.length));const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2],nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;assert(Math.hypot(nx,ny,nz)>1e-10);if(i/3<limit)assert(nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5])>0);faces++;}}
 for(let f of [3,7])for(let seed of [73201,24491,99991])for(let lod of [.34,.48,.72,1])for(let form of [0,50,100])for(let st of [0,50,100]){
  const g=V.pure(seed,f);g.genes[1]=form;g.genes[3]=st;g.genes[5]=st===0?42:43;const m=V.meshData(g,lod),shell=Math.max(0,Math.min(1,V.morph(g).shell+(st-50)*.003)),n=Math.round(6+(3-6)*shell),rows=lod<.4?3:Math.max(5,Math.round(12*lod)),cols=lod<.4?4:Math.max(4,Math.round(8*Math.sqrt(lod)));let found=0;
  for(let j=0;j<m.parts.length;j++){const p=m.parts[j];if(p.group!==0||p.pigment?.kind!=='shell'||p.vertices.length/6!==2*(rows+1)*(cols+1)||p.indices.length/3!==4*rows*cols+4*(rows+cols))continue;
   check(p,4*rows*cols);const edges=new Map();for(let i=0;i<p.indices.length;i+=3)for(let k=0;k<3;k++){const a=p.indices[i+k],b=p.indices[i+(k+1)%3],id=Math.min(a,b)+':'+Math.max(a,b),e=edges.get(id)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(id,e);}assert([...edges.values()].every(([n,s])=>n===2&&s===0));
   for(let k=1;k<=(g.genes[5]>42?2:1);k++){const q=m.parts[j+k];assert.equal(q.group,0);assert(!q.pigment);check(q,Infinity);seams++;}found++;plates++;
  }assert.equal(found,2*Math.max(0,n-2));fixtures++;
 }
 console.log('Upright lower scute and fitted seam winding',{fixtures,plates,seams,faces});
}

// Confirm the offset markings are on the exact top triangles and lower scutes
// have no head-bone blending. This protects attachment when the head animates.
{
 let fixtures=0,plates=0,marks=0,vertices=0;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((x,i)=>x-b[i]);
 for(let f of [3,7])for(let lod of [.34,.48,.72,1])for(let st of [0,100])for(let re of [42,43]){
  const g=V.pure(73201,f);g.genes[1]=st;g.genes[3]=st;g.genes[5]=re;const m=V.meshData(g,lod),rows=lod<.4?3:Math.max(5,Math.round(12*lod)),cols=lod<.4?4:Math.max(4,Math.round(8*Math.sqrt(lod)));
  for(let j=0;j<m.parts.length;j++){
   const p=m.parts[j];if(p.group!==0||p.pigment?.kind!=='shell'||p.vertices.length/6!==2*(rows+1)*(cols+1)||p.indices.length/3!==4*rows*cols+4*(rows+cols))continue;
   const triangles=[];for(let i=0;i<6*rows*cols;i+=3){const [a,b,c]=[0,1,2].map(k=>Array.from(p.vertices.subarray(p.indices[i+k]*6,p.indices[i+k]*6+3))),u=sub(b,a),v=sub(c,a),uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),den=uu*vv-uv*uv;assert(den>1e-20);triangles.push({a,u,v,uu,uv,vv,den,min:a.map((x,k)=>Math.min(x,b[k],c[k])-2e-6),max:a.map((x,k)=>Math.max(x,b[k],c[k])+2e-6)});}
   for(let i=0;i<p.vertices.length;i+=6)assert.deepEqual(V.spineWeights(p.spine,Array.from(p.vertices.subarray(i,i+3))),[0,0,0]);
   for(let k=1;k<=(re>42?2:1);k++){
    const q=m.parts[j+k],v=q.vertices;for(let i=0;i<v.length;i+=6){const position=Array.from(v.subarray(i,i+3)),point=position.map((x,k)=>x-.002*v[i+k+3]);assert.deepEqual(V.spineWeights(q.spine,position),[0,0,0]);
     assert(triangles.some(t=>{if(point.some((x,k)=>x<t.min[k]||x>t.max[k]))return false;let w=sub(point,t.a),wu=dot(w,t.u),wv=dot(w,t.v),b=(wu*t.vv-wv*t.uv)/t.den,c=(wv*t.uu-wu*t.uv)/t.den;if(b< -1e-4||c< -1e-4||b+c>1.0001)return false;return Math.hypot(...w.map((x,k)=>x-b*t.u[k]-c*t.v[k]))<2e-6;}),'Scute seam detached from parent triangle');vertices++;
    }marks++;
   }plates++;
  }fixtures++;
 }
 console.log('Upright scute triangle attachment and skinning',{fixtures,plates,marks,vertices});
}
