const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src'),read=(env,name)=>fs.readFileSync(process.env[env]||path.join(root,name),'utf8');
const m={exports:{}};new Function('module',read('DNA_GPU_SOURCE','gpu-scene.js'))(m);const F=m.exports;assert.equal(typeof F.terrainCanopyFronds,'function');
const W=new Function(read('DNA_WORLD_SOURCE','world-dna.js')+'\nreturn makeWorldDNA();')();
let trees=0,branches=0,leaves=0,faces=0,vertices=0,draws=0,accents=0,minRootGap=Infinity,maxLeafReach=0;
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-9),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(let seed=73000;seed<73040;seed++){
 const reg=W.region(seed,'lumen');for(const o of reg.obstacles){trees++;const x=o.x/28,z=o.y/28,R=o.r/28,form=F.terrainForm(reg.seed,x,z),h=Math.min(3.5,R*1.65*form.height),lean=Math.min(R*.35,form.lean),dx=Math.cos(form.turn)*lean,dz=Math.sin(form.turn)*lean,base=[x,.18,z],mid=[x-dx*.45,h*.62,z-dz*.45],top=[x+dx,h,z+dz];
  for(let j=0;j<6;j++){const a=form.turn+j*2.399+form.twist*j/5,dx=Math.cos(a),dz=Math.sin(a),a0=F.terrainTrunkPoint(base,mid,top,.36+j*.07),b0=[a0[0]+dx*R*.54*form.spread,h*(.62+j*.035),a0[2]+dz*R*.54*form.spread],c0=[a0[0]+dx*R*.82*form.spread,h*(.73+j*.025),a0[2]+dz*R*.82*form.spread];let n=0;const rng=()=>{n++;return (n*.371)%1;},f=F.terrainCanopyFronds(b0,c0,a,R,form,rng);assert.equal(n,5);draws+=n;n=0;assert.deepEqual(f,F.terrainCanopyFronds(b0,c0,a,R,form,rng));assert.equal(f.length,5);branches++;
   let prior=null;for(let k=0;k<5;k++){let q=f[k].mesh,p=q.points[0],tip=q.points[7],t=[.16,.32,.53,.73,.92][k];p.forEach((v,i)=>close(v,b0[i]+(c0[i]-b0[i])*t));if(prior){let gap=dist(prior,p);assert.ok(gap>0);minRootGap=Math.min(minRootGap,gap);}prior=p;assert.equal(f[k].accent,k===4);accents+=Number(f[k].accent);let reach=Math.hypot(tip[0]-p[0],tip[2]-p[2]);assert.ok(reach>.28&&reach<.46);maxLeafReach=Math.max(maxLeafReach,reach);assert.ok(tip[1]>p[1]);assert.equal(q.points.length,8);assert.equal(q.faces.length,8);leaves++;
    for(const v of q.points){assert.ok(v.every(Number.isFinite));assert.ok(v[1]>.15);vertices++;}for(const face of q.faces){let [p0,p1,p2]=face.map(i=>q.points[i]),u=p1.map((v,i)=>v-p0[i]),v=p2.map((v,i)=>v-p0[i]);assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);faces++;}
   }
  }
 }
}
assert.ok(trees&&branches===trees*6&&leaves===branches*5&&faces===leaves*8&&draws===leaves&&accents===branches);console.log('Lumen branch canopy',{trees,branches,leaves,faces,vertices,draws,accents,minRootGap,maxLeafReach});
