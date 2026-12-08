const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);const V=scope.DNAVisual,R=require('../src/vfx-review.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/engine.js'));
function checkPresentation(V,R,create){
 let n=0;const ok=(x,msg)=>{if(!x)throw Error(msg);n++},atlas=create.makeSurfaceAtlas(),atlas2=create.makeSurfaceAtlas(),styles=["blade","pike","bow","focus","arc","beam","radial","chain","self","natural"],signatures=new Set();
 ok(atlas.length===65536&&atlas.every((v,i)=>v===atlas2[i]),"deterministic texture");
 for(let k=0;k<4;k++){let min=255,max=0;for(let i=k;i<atlas.length;i+=4){min=Math.min(min,atlas[i]);max=Math.max(max,atlas[i]);}ok(max-min>40,"distinct material texture");}
 for(let style of styles){let a=create.sampleAction({weaponQueue:{style,wait:0,total:.2}}),b=create.sampleAction({motionStyle:style,castAnim:.36,motionDuration:.36});ok(Object.keys(a).every(k=>typeof a[k]!=="number"||Math.abs(a[k]-b[k])<1e-8),"release continuity");signatures.add(JSON.stringify(create.sampleAction({motionStyle:style,castAnim:.27,motionDuration:.36})));for(let i=0;i<60;i++){let c=create.sampleAction({motionStyle:style,castAnim:.36*(1-i/60),motionDuration:.36});ok(Object.values(c).every(v=>typeof v!=="number"||Number.isFinite(v)),"finite action sample");}}
 ok(signatures.size===10,"10 distinct actions");
 for(let frame=0;frame<12;frame++){let g=V.pure(73201+frame,frame,frame%6),h=V.meshData(g,1),l=V.meshData(g,.48),packed=V.packGPU(h.parts);ok(h.triangles>l.triangles&&h.groups.length<=48&&packed.v.every(Number.isFinite)&&!packed.idx.some(x=>x>=packed.v.length/17),"refined mesh");
 for(let selection of ["inspect","walk"]){let s=R.seek({frame,selection,hideWeapon:true},.5);ok(s.w.reviewStudio&&s.w.reviewHideWeapon&&s.w.enemies.length===0&&s.totalDamage===0&&s.frame===30&&s.w.p.moving===(selection==="walk"),"studio");}}
 for(let weapon=0;weapon<4;weapon++){let cfg={frame:3,selection:"basic",weapon},a=R.create(cfg),early=R.seek(cfg,a.wind*.5),end=R.seek(cfg,1.35);ok(early.totalDamage===0&&end.totalDamage>0&&end.hitTime>=a.wind-.02,"original weapon timing");}
 return n;
}
console.log(checkPresentation(V,R,require('../src/gpu-scene.js'))+' presentation assertions passed');
