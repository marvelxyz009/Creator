const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,counts={fixtures:0,vertices:0,pigmented:0,unchanged:0,otherChannels:0};
function verify(g,lod){
 const m=V.meshData(g,lod),plain=V.packGPU(m.parts.map(({pigment,...part})=>part)),colored=V.packGPU(m.parts);
 assert.deepEqual(plain.idx,colored.idx);assert.equal(colored.idx.length,m.triangles*3);assert.equal(plain.v.length,colored.v.length);
 let offset=0,changed=0;
 for(const part of m.parts){let tones=new Set();for(let j=0;j<part.vertices.length/6;j++,offset++){let k=offset*17,modified=false;
  for(let c=0;c<17;c++){let a=plain.v[k+c],b=colored.v[k+c];if(c<6||c>8||!part.pigment){assert.equal(a,b);counts.otherChannels++;}else{assert(Number.isFinite(b)&&b>=0&&b<=1);modified||=Math.abs(a-b)>1e-6;}}
  if(modified){counts.pigmented++;changed++;}else counts.unchanged++;if(part.pigment)tones.add(colored.v[k+6].toFixed(5));}
  if(part.pigment&&part.vertices.length>100&&part.mat.c[0]>.001)assert(tones.size>1);
 }
 assert(changed>0);assert.deepEqual(V.packGPU(V.meshData(g,lod).parts).v,colored.v);counts.fixtures++;counts.vertices+=colored.v.length/17;
}
for(let f=0;f<12;f++)for(let lod of [.55,1])verify(V.pure(73201+f,f,f%6),lod);
for(let f=0;f<12;f++)verify(V.combine(V.pure(73201,f,f%6),V.pure(24571,(f+5)%12,(f+3)%6),.45),.8);
// Other GPU pack callers (terrain/weapon/etc.) have no pigment metadata.
const p={vertices:new Float32Array([0,0,0,0,1,0,1,0,0,0,1,0,0,0,1,0,1,0]),indices:new Uint32Array([0,1,2]),mat:{c:[.2,.4,.6],rough:.5,metal:0},group:0};
const q=V.packGPU([p]);for(let i=0;i<3;i++)assert.deepEqual(Array.from(q.v.slice(i*17+6,i*17+9)),Array.from(new Float32Array(p.mat.c)));
console.log('Creature pigmentation',counts);
