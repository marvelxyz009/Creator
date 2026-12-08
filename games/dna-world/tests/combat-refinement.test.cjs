const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),C=require('../src/ecology-dna.js')(),N=require('../src/memory-dna.js')(),make=require('../src/engine.js'),E=make(V,S,M,W,C,N),flat=make(V,S,M,W,null,null),G=require('../src/gpu-scene.js');
let n=0,ok=(x,m)=>{if(!x)throw Error(m);n++};
let w=flat.create(73201,4,"adaptive","stilldunes"),o=w.region.obstacles[0],a={x:o.x-o.r-32,y:o.y,altitude:0},b={x:o.x+o.r+50,y:o.y,altitude:0};
let ray=flat.spatialTrace(w,a,b,200);ok(ray.kind==="cover"&&ray.obstacle===o&&Math.abs(ray.length-32)<.001,"clip beam at cover");
let high=flat.spatialTrace(w,{...a,altitude:145},{...b,altitude:145},200);ok(high.kind!=="cover"&&high.length>ray.length,"high ray clears cover");
let k={shape:"beam",range:200,width:12,maxTargets:2},t={...b,id:123,hp:100};ok(flat.spatialTargets(w,k,a,b,[t]).length===0,"no damage behind clipped beam");
w=flat.create(73201,1,"adaptive","glasswater");let pool=w.region.water,p={x:pool.x,y:pool.y,altitude:-100};ray=flat.spatialTrace(w,p,{x:p.x+pool.radius+80,y:p.y,altitude:-100},300);ok(ray.kind==="terrain"&&ray.length<pool.radius&&ray.end.altitude===-100,"ray clipped by sloping lake bed");
ok(Math.abs(flat.waterDepth(w,ray.end.x,ray.end.y)-100)<1,"clip matches basin depth");
ray=flat.spatialTrace(w,p,{x:p.x,y:p.y,altitude:0},300);ok(ray.end.altitude<=154.02&&ray.end.altitude>150,"vertical bounds");
for(let i=0;i<80;i++){let angle=i*.215,z=(i%7-3)*35,ray=flat.spatialTrace(w,p,{x:p.x+100*Math.cos(angle),y:p.y+100*Math.sin(angle),altitude:z},250);ok([ray.length,ray.end.x,ray.end.y,ray.end.altitude].every(Number.isFinite)&&ray.length>=0&&ray.length<=250,"finite clipped ray "+i);}
w=flat.create(73201,4,"adaptive","stilldunes");for(let e of w.enemies)e.dead=true;for(let r of w.relays)r.active=false;w.p.x=w.p.y=65;w.p.altitude=80;let e=w.enemies[0];Object.assign(e,{dead:false,x:110,y:65,altitude:115,hp:100,maxHp:100,wind:100,cd:100,skillCD:100});
ok(flat.queueWeapon(w,e.x,e.y,e.altitude),"queue elevation melee");ok(G.aimPitch(w.p)>0,"model pitch up");
let hit;for(let i=0;i<25&&!hit;i++){flat.step(w,{lift:true},1/60);hit=w.effects.find(f=>f.kind==="weaponContact");}
ok(hit&&hit.targetId===e.id&&Number.isFinite(hit.contact?.altitude),"contact snapshot");
ok(hit.altitude===hit.contact.altitude&&hit.altitude>80,"impact uses target not player altitude");
ok(e.hitPitch<0&&Number.isFinite(e.hitForward),"hit direction from below");
let r1=G.reactionPose("winged",{hit:.09,hitStrength:.7,hitPitch:1}),r2=G.reactionPose("winged",{hit:.09,hitStrength:.7,hitPitch:-1});ok(r1.pitch<r2.pitch&&r1.lift<r2.lift,"directional body recoil");
let aim=G.aimPitch({x:0,y:0,altitude:100,weaponQueue:{aim:{x:0,y:0,altitude:0}}});ok(aim<0&&aim>=-.88,"bounded vertical pose");e.altitude=0;
let save=flat.restore(flat.serialize(w));ok(save&&!save.p.castAim&&save.p.hitPitch===0,"transient pitch reset");
for(let id of ["lumen","glasswater"]){for(let seed of [41,73,151,229,73201]){let q=E.create(seed,0,"adaptive",id),fa=C.living(q),wet=fa.filter(e=>C.waterResident(q,e));ok(wet.length===2&&wet.some(e=>e.eco.role==="hunter"),"resident population "+seed);ok(fa.filter(e=>e.eco.role==="hunter"&&!C.waterResident(q,e)).length>=2,"dry hunters preserved "+seed);for(let a of fa){a.eco.reserve=50;a.eco.age=30;a.eco.migrationTarget=null;}let packs=C.planPacks(q,fa);ok(wet.every(e=>!packs.has(e.id)),"separate pack habitat "+seed);}}
console.log(n+" combat refinement assertions passed");
