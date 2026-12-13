const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);const V=scope.DNAVisual;
let out={fixtures:0,parts:0,faces:0,bad:0,deg:0},issues=[];
for(let f of [0,2])for(let seed of [73201,1,12345])for(let mate of [1,3,7])for(let blend of [.2,.35,.49])for(let lod of [.34,.48,.72,1]){let g=V.combine(V.pure(seed,f,0),V.pure(seed+1,mate,1),blend),m=V.meshData(g,lod),bad=0,deg=0;if(![0,2].includes(g.family))continue;out.fixtures++;
for(let p of m.parts.filter(p=>m.groups[p.group].startsWith('geneLeg')&&p.pigment?.kind==='skin'&&p.joints?.length===3)){out.parts++;const v=p.vertices;for(let i=0;i<p.indices.length;i+=3){let [a,b,c]=Array.from(p.indices.subarray(i,i+3),k=>k*6),x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2],nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;out.faces++;if(!(Math.hypot(nx,ny,nz)>1e-10))deg++;if(!(nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5])>0))bad++;}}
out.bad+=bad;out.deg+=deg;if(bad||deg)issues.push({f,seed,mate,blend,lod,bad,deg});}
assert(out.parts>0&&out.faces>0);assert.equal(out.deg,0);assert.equal(out.bad,0,JSON.stringify(issues.slice(0,8)));console.log('Hybrid ground limb skin winding',out);

// Aquatic-dominant inherited limbs (including non-IK one-pair fins).
let aquatic={fixtures:0,parts:0,faces:0,bad:0,deg:0},aquaticIssues=[];
for(let f of [1,5])for(let mate of [0,2,3,6,7,8,11])for(let seed of [73201,1,12345])for(let blend of [.20,.35,.49])for(let lod of [.34,.72,1]){
 const g=V.combine(V.pure(seed,f,0),V.pure(seed+1,mate,1),blend);if(![1,5].includes(g.family))continue;const m=V.meshData(g,lod);aquatic.fixtures++;let bad=0,deg=0;
 for(const p of m.parts.filter(p=>m.groups[p.group].startsWith('geneLeg')&&p.pigment?.kind==='skin')){aquatic.parts++;const v=p.vertices;for(let i=0;i<p.indices.length;i+=3){let [a,b,c]=Array.from(p.indices.subarray(i,i+3),k=>k*6),x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2],nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;aquatic.faces++;if(!(Math.hypot(nx,ny,nz)>1e-10))deg++;if(!(nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5])>0))bad++;}}
 aquatic.bad+=bad;aquatic.deg+=deg;if(bad||deg)aquaticIssues.push({f,seed,mate,blend,lod,bad,deg});}
assert(aquatic.parts>0&&aquatic.faces>0);assert.equal(aquatic.deg,0);assert.equal(aquatic.bad,0,JSON.stringify(aquaticIssues.slice(0,8)));console.log('Hybrid aquatic limb skin winding',aquatic);


// Aegis-dominant inherited tail: the short mid-tail bend must not fold the
// skin at any of the game LODs, including different seed/donor combinations.
let tails={fixtures:0,parts:0,faces:0,bad:0,deg:0},tailIssues=[],tailArmor={parts:0,faces:0,bad:0,deg:0},armorIssues=[];
for(const mate of [0,1,3,4,5,6,7,8,9,10,11])for(const seed of [73201,1,12345,99999])for(const blend of [.2,.35,.49])for(const lod of [.34,.48,.72,1]){
 const g=V.combine(V.pure(seed,2,0),V.pure(seed+1,mate,1),blend);if(g.family!==2)continue;const m=V.meshData(g,lod);tails.fixtures++;let bad=0,deg=0,armorBad=0,armorDeg=0;
 for(const p of m.parts.filter(p=>m.groups[p.group]==='tail'&&['skin','shell'].includes(p.pigment?.kind))){const shell=p.pigment.kind==='shell',stats=shell?tailArmor:tails;stats.parts++;const v=p.vertices;for(let i=0;i<p.indices.length;i+=3){const [a,b,c]=Array.from(p.indices.subarray(i,i+3),k=>k*6),x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2],nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;stats.faces++;if(!(Math.hypot(nx,ny,nz)>1e-10)){if(shell)armorDeg++;else deg++;}if(!(nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5])>0)){if(shell)armorBad++;else bad++;}}}
 tails.bad+=bad;tails.deg+=deg;if(bad||deg)tailIssues.push({mate,seed,blend,lod,bad,deg});tailArmor.bad+=armorBad;tailArmor.deg+=armorDeg;if(armorBad||armorDeg)armorIssues.push({mate,seed,blend,lod,bad:armorBad,deg:armorDeg});
}
assert.equal(tails.fixtures,496);assert.equal(tails.parts,440);assert.equal(tails.faces,331540);assert.equal(tails.deg,0);assert.equal(tails.bad,0,JSON.stringify(tailIssues.slice(0,8)));console.log('Hybrid Aegis tail skin winding',tails);
assert.equal(tailArmor.parts,2524);assert.equal(tailArmor.faces,824086);assert.equal(tailArmor.deg,0);assert.equal(tailArmor.bad,0,JSON.stringify(armorIssues.slice(0,8)));console.log('Hybrid Aegis tail armor winding',tailArmor);
