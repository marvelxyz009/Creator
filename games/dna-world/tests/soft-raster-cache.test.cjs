const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// Deterministic Canvas2D adapter: exercises actual bake, CPU raster and crop,
// not native Canvas resampling or physical GPU.
function canvas(){let w=0,h=0,data=new Uint8ClampedArray();const c={get width(){return w},set width(v){w=v;data=new Uint8ClampedArray(w*h*4)},get height(){return h},set height(v){h=v;data=new Uint8ClampedArray(w*h*4)},get data(){return data},getContext(){return ctx}};
 const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),clearRect(){data.fill(0)},putImageData(img){assert.equal(img.data.length,data.length);data.set(img.data)},getImageData(){return {data:data.slice()}},drawImage(src,...a){let sx=0,sy=0,sw=src.width,sh=src.height,dx=0,dy=0,dw=sw,dh=sh;if(a.length===2)[dx,dy]=a;else if(a.length===4)[dx,dy,dw,dh]=a;else [sx,sy,sw,sh,dx,dy,dw,dh]=a;const v=src.data;for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){const i=4*(Math.floor(sy+y*sh/dh)*src.width+Math.floor(sx+x*sw/dw)),j=4*((dy+y)*w+dx+x);data[j]=v[i];data[j+1]=v[i+1];data[j+2]=v[i+2];data[j+3]=v[i+3]}}};return c;}
function load(src){let s={};new Function('document','performance','globalThis',src)({createElement:canvas},performance,s);return s.DNAVisual;}
const src=fs.readFileSync(process.env.DNA_SOFT_CANDIDATE||path.join(__dirname,'../src/visual-genesis.js'),'utf8'),reference=process.env.DNA_SOFT_REFERENCE;
const warm=load(src),cold=load(reference?fs.readFileSync(reference,'utf8'):src);let frames=0,pixels=0,nonzero=0;
function verify(g,dir,pose,res=240){if(!reference)cold.diagnose(g);const a=warm.bake(g,dir,pose,res),b=cold.bake(g,dir,pose,res);assert.deepEqual([a.width,a.height,a.anchorX,a.anchorY],[b.width,b.height,b.anchorX,b.anchorY]);assert.deepEqual(a.data,b.data);frames++;pixels+=a.width*a.height;let visible=0;for(let i=3;i<a.data.length;i+=4)if(a.data[i])visible++;assert(visible>0);nonzero+=visible;}
for(let f=0;f<12;f++){const g=warm.pure(73201+f,f,f%6);for(const [d,p] of [[0,0],[1,4],[2,8]])verify(g,d,p);}
for(let f of [0,3,5,10]){const g=warm.combine(warm.pure(73201,f),warm.pure(91821,(f+5)%12),.45);for(const [d,p] of [[0,0],[0,1],[2,8]])verify(g,d,p);}
for(let f of [0,3,5,10]){const g=warm.pure(92291,f);g.genes=g.genes.map((_,i)=>(f+i)%2?100:0);verify(g,0,0);verify(g,0,8);}
// Switch scene generation APIs and genome between uncached poses; the dynamic
// strike arc and a higher raster resolution must never reuse stale albedo.
const g=warm.pure(88,4),h=warm.pure(89,8);verify(g,0,0,720);warm.meshData(h,.72);cold.meshData(h,.72);verify(g,1,3,720);warm.diagnose(h);cold.diagnose(h);verify(g,2,8,720);verify(h,2,0);verify(g,3,2);
console.log('CPU raster rest-space cache',{frames,pixels,nonzero,pairedReference:!!reference});
