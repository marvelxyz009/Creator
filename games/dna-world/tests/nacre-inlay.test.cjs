const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8');
const anchor="return mesh(out,idx,mat[options.material||'edge'],'body');";
assert.equal(source.split(anchor).length,2);const context=vm.createContext({performance,document:{createElement:()=>({getContext:()=>({})})},capture:[]});
vm.runInContext(source.replace(anchor,"if(options.direction?.[0]===0&&[-.35,-.28].includes(options.direction?.[1]))global.capture.push({surface,options,out,idx});"+anchor),context);
const V=context.DNAVisual;let fixtures=0,inlays=0,vertices=0;const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
function onTriangle(p,a,b,c){if(p.some((x,i)=>x<Math.min(a[i],b[i],c[i])-1e-6||x>Math.max(a[i],b[i],c[i])+1e-6))return false;const u=sub(b,a),v=sub(c,a),w=sub(p,a),uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),wu=dot(w,u),wv=dot(w,v),d=uu*vv-uv*uv;if(d<1e-15)return false;const s=(vv*wu-uv*wv)/d,t=(uu*wv-uv*wu)/d;return s>=-1e-5&&t>=-1e-5&&s+t<=1+1e-5&&Math.hypot(...w.map((x,i)=>x-s*u[i]-t*v[i]))<1e-6;}
for(const seed of [99,73201])for(const donor of [0,4,7])for(const relation of [30,80])for(const lod of [.34,.72,1]){
 const g=V.combine(V.pure(seed,1),V.pure(seed+1,donor),.35);g.genes[5]=relation;context.capture.length=0;V.meshData(g,lod);assert.equal(context.capture.length,relation>42?4:2);
 for(const {surface,options,out,idx} of context.capture){assert(out.length>0&&idx.length>0);const tris=[],{vertices:raw,seg,sides}=surface;const point=(j,k)=>Array.from(raw.slice((j*sides+k)*6,(j*sides+k)*6+3));for(let j=Math.max(1,Math.round(seg*options.start));j<Math.min(seg-1,Math.round(seg*options.end));j++)for(let k=0;k<sides;k++){let a=point(j,k),b=point(j,(k+1)%sides),c=point(j+1,k),d=point(j+1,(k+1)%sides);tris.push([a,b,c],[b,d,c]);}for(let k=0;k<out.length;k+=6){const p=out.slice(k,k+3).map((x,i)=>x-.002*out[k+3+i]);assert(tris.some(t=>onTriangle(p,...t)),`detached ${seed}/${donor}/${lod}/${relation}`);vertices++;}inlays++;
 }fixtures++;
}
console.log('Nacre inherited inlays',JSON.stringify({fixtures,inlays,vertices}));
