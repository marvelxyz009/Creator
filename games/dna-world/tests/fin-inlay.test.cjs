const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8');
const anchor="if(options.group)return mesh(out,idx,mat[options.material||'edge'],options.group);";
assert.equal(source.split(anchor).length,2);const context=vm.createContext({performance,document:{createElement:()=>({getContext:()=>({})})},capture:[]});
vm.runInContext(source.replace(anchor,"if(options.group?.startsWith('fin'))global.capture.push({surface,options,out,idx});"+anchor),context);
const V=context.DNAVisual;let fixtures=0,inlays=0,vertices=0;const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
function onTriangle(p,a,b,c){if(p.some((x,i)=>x<Math.min(a[i],b[i],c[i])-1e-6||x>Math.max(a[i],b[i],c[i])+1e-6))return false;const u=sub(b,a),v=sub(c,a),w=sub(p,a),uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),wu=dot(w,u),wv=dot(w,v),d=uu*vv-uv*uv;if(d<1e-15)return false;const s=(vv*wu-uv*wv)/d,t=(uu*wv-uv*wu)/d;return s>=-1e-5&&t>=-1e-5&&s+t<=1+1e-5&&Math.hypot(...w.map((x,i)=>x-s*u[i]-t*v[i]))<1e-6;}
for(const family of [0,1,2])for(const seed of [99,21897])for(const donor of [3,4,9])for(const lod of [.28,.55,1]){
 const g=V.combine(V.pure(seed,family,0),V.pure(seed+17,donor,0),.35);assert.equal(g.family,family);context.capture.length=0;const data=V.meshData(g,lod);const groups=data.groups.filter(k=>/^fin\d+_[-\d]+$/.test(k));assert.equal(context.capture.length,groups.length);
 for(const {surface,options,out,idx} of context.capture){assert(out.length>0&&idx.length>0);assert(groups.includes(options.group));const tris=[],{vertices:raw,seg,sides}=surface;const point=(j,k)=>Array.from(raw.slice((j*sides+k)*6,(j*sides+k)*6+3));for(let j=Math.max(1,Math.round(seg*options.start));j<Math.min(seg-1,Math.round(seg*options.end));j++)for(let k=0;k<sides;k++){let a=point(j,k),b=point(j,(k+1)%sides),c=point(j+1,k),d=point(j+1,(k+1)%sides);tris.push([a,b,c],[b,d,c]);}for(let k=0;k<out.length;k+=6){const p=out.slice(k,k+3).map((x,i)=>x-.002*out[k+3+i]);assert(tris.some(t=>onTriangle(p,...t)),`detached ${family}/${seed}/${donor}/${lod}`);vertices++;}inlays++;
 }fixtures++;
}
assert(inlays>0);console.log('Inherited fin inlays',JSON.stringify({fixtures,inlays,vertices}));
