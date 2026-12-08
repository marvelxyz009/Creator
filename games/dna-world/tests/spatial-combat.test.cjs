const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,make=require('../src/engine.js'),S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),E=make(V,S,M,W,require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),flat=make(V,S,M,W,null,null);
function checkSpatial(V,E,flat){
 let n=0,ok=(x,m)=>{if(!x)throw Error(m);n++},run=(w,input,count=1,F=flat)=>{for(let i=0;i<count;i++)F.step(w,input,1/60);return w;};
 const world=(family=4,region="stilldunes",F=flat)=>{let w=F.create(73201,family,"adaptive",region);w.p.x=65;w.p.y=65;for(let e of w.enemies)e.dead=true;for(let r of w.relays)r.active=false;return w;};
 const target=(w,x,y,z=0)=>{let e=w.enemies[0];e.dead=false;e.hp=e.maxHp=100;e.x=x;e.y=y;e.altitude=z;e.cd=e.skillCD=100;e.wind=100;e.queued=null;e.genome=V.pure(234,4,0);return e;};
 let w=world(),p=w.p,t=target(w,165,65,85),k={shape:"beam",range:160,width:12,maxTargets:3},aim={x:t.x,y:t.y,altitude:85};
 ok(flat.spatialTargets(w,k,p,aim,[t]).length===1,"aim up hits");ok(flat.spatialTargets(w,k,p,{...aim,altitude:0},[t]).length===0,"wrong elevation misses");
 let v=flat.aimDirection3(p,aim);ok(Math.abs(Math.hypot(v.x,v.y,v.z)-1)<1e-6&&v.z>0,"unit spatial direction");
 for(let i=0;i<200;i++){let a={x:65,y:65,altitude:0},b={x:65+i%70,y:65+i%22,altitude:i%140-70},d=flat.aimDirection3(a,b);ok([d.x,d.y,d.z].every(Number.isFinite)&&Math.abs(Math.hypot(d.x,d.y,d.z)-1)<1e-6,"bounded spatial direction "+i);}
 let high={x:165,y:65,altitude:130,id:91,hp:100};ok(flat.spatialTargets(w,{shape:"radial",range:110,maxTargets:4},p,{x:200,y:65,altitude:0},[high]).length===0,"radial real 3D range");
 w=world();p=w.p;run(w,{lift:true},70);let h=p.altitude;t=target(w,p.x+45,p.y,h);let hp=t.hp;ok(flat.queueWeapon(w,t.x,t.y,t.altitude),"airborne weapon queues");run(w,{lift:true},20);ok(t.hp<hp&&p.altitude>40,"airborne strike releases without landing");
 ok(!flat.interact(w)&&!flat.guardBegin(w,p,t.x,t.y),"ground-only interactions and defense still locked");
 p.energy=100;p.pulse=0;p.castQueue=null;p.weaponQueue=null;ok(flat.queueDNA(w,"Q",t.x,t.y,t.altitude),"airborne core queues");run(w,{lift:true},26);ok(!p.castQueue&&w.effects.some(f=>f.kind==="dnaCast"&&f.spatialAim),"airborne core release");
 w=world();p=w.p;t=target(w,165,65,85);flat.switchWeapon(w,2);p.attack=0;hp=t.hp;ok(flat.strike(w,t.x,t.y,false,t.altitude),"spatial bow releases");ok(w.projectiles[0]?.spatial&&w.projectiles[0].vz>0,"vertical velocity");run(w,{},25);ok(t.hp<hp,"upward arrow actual collision");
 w=world();p=w.p;t=target(w,165,65,85);flat.switchWeapon(w,2);p.attack=0;hp=t.hp;flat.strike(w,t.x,t.y,false,0);run(w,{},25);ok(t.hp===hp,"flat arrow misses elevated target");
 w=world();p=w.p;let o=w.region.obstacles[0];let d={x:1,y:0,z:0};ok(Number.isFinite(flat.cylinderEntry3(w,{x:o.x-o.r-20,y:o.y,altitude:0},d,200,o)),"cover at ground");ok(!Number.isFinite(flat.cylinderEntry3(w,{x:o.x-o.r-20,y:o.y,altitude:154},d,200,o)),"arrow over cover");
 w=world(1,"glasswater");p=w.p;let b=w.region.water;p.x=b.x;p.y=b.y;p.altitude=-100;p.waterborne=true;t=target(w,b.x+55,b.y,-45);flat.switchWeapon(w,2);p.attack=0;hp=t.hp;flat.strike(w,t.x,t.y,false,t.altitude);ok(w.projectiles[0]?.vz>0,"underwater angled arrow");run(w,{},45);ok(t.hp<hp,"angled underwater shot hits");
 w=world(1,"glasswater");p=w.p;b=w.region.water;p.x=b.x;p.y=b.y;p.altitude=-105;p.waterborne=true;flat.switchWeapon(w,2);p.attack=0;flat.strike(w,b.x+b.radius+60,b.y,false,-105);run(w,{},80);ok(!w.projectiles.length,"spatial arrow stops at bank");
 w=world();p=w.p;p.altitude=100;t=target(w,p.x+62,p.y,0);hp=t.hp;ok(flat.maneuverState(w).kind==="plunge"&&flat.beginManeuver(w,t.x,t.y,0),"Wing Plunge queues");ok(p.energy===76&&p.maneuver.phase==="windup","cost and windup");run(w,{},10);ok(t.hp===hp&&p.altitude===100,"windup cannot hit");run(w,{},45);ok(t.hp<hp&&!p.maneuver&&p.maneuverCD>0&&p.altitude<100,"plunge hits via path");ok(!flat.beginManeuver(w,t.x,t.y,0),"maneuver recovery");
 w=world(1,"glasswater");p=w.p;b=w.region.water;p.x=b.x;p.y=b.y;p.altitude=-100;p.waterborne=true;t=target(w,b.x+50,b.y,-22);hp=t.hp;ok(flat.maneuverState(w).kind==="breach"&&flat.beginManeuver(w,t.x,t.y,-22),"Tidal Breach queues");run(w,{},50);ok(t.hp<hp&&!p.maneuver&&p.altitude>-100,"breach strikes upward");
 w=world();p=w.p;p.altitude=100;ok(flat.beginManeuver(w,p.x+70,p.y,0),"start save trial");let save=flat.restore(flat.serialize(w));ok(save&&!save.p.maneuver&&save.p.maneuverCD>0,"maneuver transient cleared");
 w=world(4,"stilldunes",E);p=w.p;p.altitude=115;p.flightActive=true;let e=w.enemies.find(e=>E.flightFor(e.genome).eligible&&e.eco?.role==="warden");e.dead=false;e.hp=e.maxHp;e.x=p.x+110;e.y=p.y;e.cd=e.skillCD=0;run(w,{lift:true},110,E);ok(e.altitude>35&&e.flightFuel<100,"winged Warden climbs and pursues "+e.altitude);ok(E.restore(E.serialize(w))?.enemies.find(t=>t.id===e.id).altitude===e.altitude,"airborne warden persists");run(w,{},180,E);ok(e.altitude===0,"warden lands when pursuit ends");
 return {assertions:n};
}
console.log(checkSpatial(V,E,flat));
