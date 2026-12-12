const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8');
const anchor="dorsalInlay(fin.surface,{direction:[0,1,0]";assert.equal(source.split(anchor).length,2);
const c=vm.createContext({performance,document:{createElement:()=>({getContext:()=>({})})},captures:[]});
vm.runInContext(source.replace(anchor,"global.captures.push({fin:fin.surface,torso:torsoSurface,pivot});"+anchor),c);
const V=c.DNAVisual;
function inside(surface,p){let {vertices:v,seg,sides}=surface,hits=[];const point=(j,k)=>Array.from(v.slice((j*sides+k)*6,(j*sides+k)*6+3));function intersect(a,b,d){const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],det=ux*vy-uy*vx;if(Math.abs(det)<1e-10)return;let px=p[0]-a[0],py=p[1]-a[1],u=(px*vy-py*vx)/det,w=(ux*py-uy*px)/det;if(u<-1e-8||w<-1e-8||u+w>1+1e-8)return;let z=a[2]+u*(b[2]-a[2])+w*(d[2]-a[2]);if(z>p[2]&&!hits.some(x=>Math.abs(x-z)<1e-6))hits.push(z);}for(let j=0;j<seg;j++)for(let k=0;k<sides;k++){let a=point(j,k),b=point(j,(k+1)%sides),d=point(j+1,k),e=point(j+1,(k+1)%sides);intersect(a,b,d);intersect(b,e,d);}return hits.length%2===1;}
let fixtures=0,fins=0,vertices=0;
for(let family of [0,1,2])for(let seed of [99,21897])for(let donor of [3,4,9])for(let lod of [.28,.55,1]){const g=V.combine(V.pure(seed,family,0),V.pure(seed+17,donor,0),.35);assert.equal(g.family,family);c.captures.length=0;const d=V.meshData(g,lod);assert.equal(c.captures.length,d.groups.filter(k=>/^fin\d+_-?1$/.test(k)).length);for(const {fin,torso,pivot} of c.captures){for(let k=0;k<fin.sides;k++){let p=Array.from(fin.vertices.slice(k*6,k*6+3)).map((x,i)=>x+pivot[i]);assert(inside(torso,p),'exposed fin root '+[family,seed,donor,lod,k].join('/'));vertices++;}fins++;}fixtures++;}
assert(fins>0);console.log('Integrated fin roots',JSON.stringify({fixtures,fins,vertices}));
