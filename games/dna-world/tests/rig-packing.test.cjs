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


/* CPU raster consumes the same ancestry profile, without changing alpha or framing. */
{
 const assert=require('node:assert/strict');
 function canvasMock(){
  const c={width:300,height:150,pixels:null};
  const ctx={
   clearRect(){c.pixels=null;},
   createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};},
   putImageData(img){c.pixels=img.data.slice();},
   getImageData(x,y,w,h){const data=new Uint8ClampedArray(w*h*4);if(c.pixels)for(let j=0;j<h;j++)for(let i=0;i<w;i++){let k=((y+j)*c.width+x+i)*4;data.set(c.pixels.subarray(k,k+4),(j*w+i)*4);}return {data};},
   drawImage(src,...args){
    if(!src.pixels)return;let sx=0,sy=0,sw=src.width,sh=src.height,dx=0,dy=0,dw=sw,dh=sh;
    if(args.length===2)[dx,dy]=args;else if(args.length===4)[dx,dy,dw,dh]=args;else [sx,sy,sw,sh,dx,dy,dw,dh]=args;
    if(!c.pixels||c.pixels.length!==c.width*c.height*4)c.pixels=new Uint8ClampedArray(c.width*c.height*4);
    for(let j=0;j<dh;j++)for(let i=0;i<dw;i++){let k=((sy+Math.floor(j*sh/dh))*src.width+sx+Math.floor(i*sw/dw))*4,d=((dy+j)*c.width+dx+i)*4;c.pixels.set(src.pixels.subarray(k,k+4),d);}
   }
  };c.getContext=()=>ctx;return c;
 }
 const source=fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8');
 const marker='function pigmentProfile(g){';assert.ok(source.includes(marker));
 // Change only the coefficients in the test isolate, not genotype or geometry.
 const instrumented=source.replace(marker,marker+' if(globalThis.__testProfile)return globalThis.__testProfile;');
 function load(profile){const scope={__testProfile:profile};new Function('document','performance','globalThis',instrumented)({createElement:canvasMock},performance,scope);return scope.DNAVisual;}
 const a=load(null),b=load([.14,1.37,.88,.26]);
 for(const [family,pose] of [[0,0],[5,2],[7,0],[10,3]]){
  const g=a.pure(73201,family,0),p=a.bake(g,0,pose),q=b.bake(g,0,pose);
  assert.equal(p.width,q.width);assert.equal(p.height,q.height);assert.equal(p.anchorX,q.anchorX);assert.equal(p.anchorY,q.anchorY);
  let visible=0,changed=0;
  for(let k=0;k<p.pixels.length;k+=4){assert.equal(p.pixels[k+3],q.pixels[k+3]);if(p.pixels[k+3]){visible++;if(p.pixels[k]!==q.pixels[k]||p.pixels[k+1]!==q.pixels[k+1]||p.pixels[k+2]!==q.pixels[k+2])changed++;}}
  assert.ok(visible>0&&changed>0,'CPU raster must use inherited profile');
 }
 console.log('4 CPU raster profile and silhouette fixtures passed');
}
