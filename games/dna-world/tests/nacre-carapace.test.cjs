const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8');
const anchor="const scute=mesh(vertices,indices,mat.shell,'body');";
assert.equal(source.split(anchor).length,2);
const context=vm.createContext({performance,document:{createElement:()=>({getContext:()=>({})})},capture:[]});
vm.runInContext(source.replace(anchor,"global.capture.push({surface,t0,t1,width,height,direction,rows,cols,vertices,indices,sideSurfaceAngle});"+anchor),context);
const V=context.DNAVisual;let fixtures=0,plates=0,faces=0,margins=0;
for(const seed of [0,73201,4294967295])for(const donor of [0,2,4,7,9,10,11])for(const lod of [.34,.48,.72,1]){
 const g=V.combine(V.pure(seed,1),V.pure(seed+1,donor),.35);assert.equal(g.family,1);context.capture.length=0;
 const result=V.meshData(g,lod);assert(result.parts.every(p=>p.vertices.every(Number.isFinite)&&p.indices.every(i=>i<p.vertices.length/6)));
 const shell=Math.max(0,Math.min(1,g.lineage.morph.shell+(g.genes[3]-50)*.003));assert.equal(context.capture.length,2*Math.round(6-3*shell));
 for(const s of context.capture){const {rows,cols,vertices,indices}=s,stride=cols+1,count=(rows+1)*stride;assert.equal(vertices.length/6,2*count);assert.equal(s.direction[0],0);assert.equal(s.direction[1],.75);assert(Math.abs(s.direction[2])===1);const edges=new Map();
  for(let k=0;k<indices.length;k+=3){const ids=indices.slice(k,k+3);assert.equal(new Set(ids).size,3);const [a,b,c]=ids.map(i=>vertices.slice(i*6,i*6+3)),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert(Math.hypot(...n)>1e-10);if(k<rows*cols*12)assert(n.reduce((z,x,i)=>z+x*ids.reduce((q,j)=>q+vertices[j*6+3+i],0),0)>-1e-10);for(let j=0;j<3;j++){const x=ids[j],y=ids[(j+1)%3],key=Math.min(x,y)+','+Math.max(x,y),e=edges.get(key)||[0,0];e[0]++;e[1]+=x<y?1:-1;edges.set(key,e);}faces++;}
  assert([...edges.values()].every(e=>e[0]===2&&e[1]===0));
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){if(i!==0&&i!==rows&&j!==0&&j!==cols)continue;const u=i/rows,t=s.t0+(s.t1-s.t0)*u,angle=s.sideSurfaceAngle(s.surface,t,s.direction)+s.width*(2*j/cols-1)*(.65+.35*Math.sin(Math.PI*u)),p=V.sampleTorsoSurface(s.surface,t,angle,-.004),q=vertices.slice((i*stride+j)*6,(i*stride+j)*6+3);assert(Math.hypot(...p.map((x,k)=>x-q[k]))<1e-8);margins++;}plates++;
 }fixtures++;
}
console.log('Nacre inherited carapace',JSON.stringify({fixtures,plates,faces,margins}));
