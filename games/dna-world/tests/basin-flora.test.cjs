const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../src'),read=(env,name)=>fs.readFileSync(process.env[env]||path.join(root,name),'utf8');
const mod={exports:{}};new Function('module',read('DNA_GPU_SOURCE','gpu-scene.js'))(mod);const F=mod.exports.terrainBasinFlora;assert.equal(typeof F,'function');
const W=new Function(read('DNA_WORLD_SOURCE','world-dna.js')+'\nreturn makeWorldDNA();')();
const U=28;let cases=0,clumps=0,fronds=0,faces=0,vertices=0,accents=0,biomes={};
for(const id of ['lumen','glasswater'])for(let seed=73000;seed<73040;seed++){
 const reg=W.region(seed,id),b=reg.water;if(!b)continue;const depth=(x,z)=>W.waterDepth(b,x,z),p=F(reg,b,depth);assert.deepEqual(p,F(reg,b,depth));assert.equal(p.length,28);assert.notDeepEqual(p,F({...reg,seed:reg.seed+1},b,depth));cases++;
 for(const c of p){const [x,y,z]=c.base,r=Math.hypot(x*U-b.x,z*U-b.y)/b.radius;assert.ok(r>=.33&&r<.85);assert.ok(Math.abs(y+depth(x*U,z*U)/U+.035)<1e-10);assert.equal(c.fronds.length,3);clumps++;
  for(const f of c.fronds){const m=f.mesh;assert.equal(m.points.length,8);assert.deepEqual(m.points[0],c.base);assert.equal(m.faces.length,8);let tip=m.points[7],height=tip[1]-y;assert.ok(height>0&&height<=depth(x*U,z*U)/U*.72+1e-9);assert.ok(Math.hypot(tip[0]-x,tip[2]-z)<.5);fronds++;accents+=Number(f.accent);const bstat=biomes[id]||(biomes[id]={height:0,reach:0,n:0});bstat.height+=height;bstat.reach+=Math.hypot(tip[0]-x,tip[2]-z);bstat.n++;
   for(const v of m.points){assert.ok(v.every(Number.isFinite));assert.ok(v[1]<0,'frond protruded above water');assert.ok(v[1]+depth(v[0]*U,v[2]*U)/U+.055>=.019999,'frond penetrated bed');assert.ok(Math.hypot(v[0]*U-b.x,v[2]*U-b.y)<b.radius);vertices++;}
   for(const face of m.faces){const [a,b,c]=face.map(i=>m.points[i]),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);faces++;}
  }
 }
}
assert.ok(cases>=60&&accents>0&&accents<fronds/3);assert.ok(biomes.glasswater.height/biomes.glasswater.n>biomes.lumen.height/biomes.lumen.n);assert.ok(biomes.glasswater.reach/biomes.glasswater.n<biomes.lumen.reach/biomes.lumen.n);assert.deepEqual(F({},null,()=>0),[]);
console.log('Seeded basin flora',{cases,clumps,fronds,faces,vertices,accents,biomes});
