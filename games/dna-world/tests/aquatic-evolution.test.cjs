const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,make=require('../src/engine.js'),S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),E=make(V,S,M,W,require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),flat=make(V,S,M,W);
function checkAquatic(V,W,E,flat){
 let n=0,basins=0,swimmers=0,hybrids=0,ok=(v,msg)=>{if(!v)throw Error(msg);n++;};
 for(let i=0;i<150;i++)for(let id of ["lumen","glasswater"]){
  let r=W.region((73201+i*7919)>>>0,id),b=r.water;ok(!!b&&W.validate(r),"optional basin "+id+"/"+i);basins++;
  ok(W.waterDepth(b,b.x,b.y)===b.maxDepth&&W.waterDepth(b,b.x+b.radius+1,b.y)===0,"depth endpoints");
  ok(r.obstacles.every(o=>Math.hypot(o.x-b.x,o.y-b.y)>o.r+b.radius+29),"dry obstacles");
  ok([r.spawn,r.guardian,r.sanctuary,...r.relays,...r.enemies,...r.sites.map(([x,y])=>({x,y})),...W.landmarks(r)].every(q=>Math.hypot(q.x-b.x,q.y-b.y)>b.radius+80),"dry objectives");
 }
 ok(!W.region(1,"stilldunes").water&&!W.region(1,"lumen",true).water,"dry and legacy maps");
 const world=(frame=1,engine=flat,region="glasswater")=>{let w=engine.create(73201,frame,"adaptive",region);w.p.x=w.region.water.x;w.p.y=w.region.water.y;return w;};
 const run=(w,i,t=1,engine=flat)=>{for(let j=0;j<t;j++)engine.step(w,i,1/60);return w;};
 for(let frame=0;frame<12;frame++){let w=world(frame),s=flat.swimState(w);ok(s.inside&&s.speed>.4&&s.speed<=1.12&&s.maxDepth>0,"pure swim traits "+frame);run(w,{dive:true},90);ok(w.p.altitude<0&&-w.p.altitude<=s.maxDepth+.001&&w.p.oxygen<=100,"actual dive "+frame);if(s.aquatic)swimmers++;}
 for(let i=0;i<12;i++)for(let j=0;j<12;j++)if(i!==j){let g=V.combine(V.pure(131+i,i,0),V.pure(231+j,j,1),.4),s=flat.swimFor(g);ok(s===flat.swimFor(g)&&s.aquatic===(s.score>=.52)&&s.maxDepth===(s.aquatic?148:42),"hybrid propulsion "+i+"/"+j);if(s.aquatic)hybrids++;}
 ok(swimmers>0&&swimmers<12&&hybrids>0&&hybrids<132,"morphological variety");
 let w=world(),p=w.p,b=w.region.water;run(w,{dive:true},100);ok(p.altitude< -110&&p.oxygen<100&&p.energy<100,"depth, oxygen, energy");let old=p.altitude;run(w,{},30);ok(Math.abs(p.altitude-old)<20,"neutral buoyancy");
 let saved=flat.restore(flat.serialize(w));ok(saved&&saved.p.altitude===p.altitude&&saved.p.oxygen===p.oxygen&&saved.p.verticalSpeed===0,"submerged save");
 let bad=JSON.parse(flat.serialize(w));bad.p.x=55;bad.p.y=55;ok(flat.restore(JSON.stringify(bad))===null,"reject dry submerged save");
 bad=JSON.parse(flat.serialize(w));bad.p.oxygen=101;ok(flat.restore(JSON.stringify(bad))===null,"reject oxygen range");
 run(w,{lift:true},160);ok(p.altitude===0&&p.oxygen>90,"surface and recover");
 w=world();run(w,{dive:true},100);p=w.p;p.oxygen=5;let depth=p.altitude;run(w,{dive:true},60);ok(p.swimEmergency&&p.altitude>depth,"low oxygen overrides dive after braking");run(w,{dive:true},90);ok(p.altitude===0&&p.oxygen>5,"emergency surface");
 w=world();run(w,{dive:true},90);p=w.p;depth=p.altitude;p.injury={[flat.swimFor(p.genome).part]:0};run(w,{dive:true},1);ok(p.swimEmergency&&Math.abs(p.altitude-depth)<4,"injury does not teleport");run(w,{dive:true},260);ok(p.altitude===0,"injury forces ascent");
 w=world();run(w,{dive:true},90);for(let i=0;i<120;i++){flat.step(w,{x:1},1/60);ok(w.p.altitude>=-flat.waterDepth(w,w.p.x,w.p.y)-.001,"shore floor collision "+i);}ok(!flat.inWater(w,w.p)&&w.p.altitude===0,"walk out of basin");
 w=world(4);run(w,{lift:true},90);ok(w.p.altitude===0&&!w.p.flightActive,"B surfaces rather than flies in water");
 w=world();p=w.p;b=w.region.water;let t=w.enemies[0];for(let e of w.enemies)if(e!==t)e.dead=true;for(let r of w.relays)r.active=false;p.altitude=-86;p.waterborne=true;t.x=p.x+45;t.y=p.y;t.altitude=-86;t.genome=V.pure(9001,1,0);t.cd=t.skillCD=100;let hp=t.hp;
 ok(flat.strike(w,t.x,t.y)&&t.hp<hp,"same-depth melee contact");
 p.attack=0;t.altitude=0;hp=t.hp;flat.strike(w,t.x,t.y);ok(t.hp===hp,"melee misses surface target");
 ok(!flat.clearShot(w,p,{x:b.x+b.radius+30,y:b.y,altitude:-86}),"bank occludes underwater ray");
 ok(!flat.interact(w)&&!flat.reforge(w,0),"land interaction restricted underwater");
 t.x=p.x+50;t.altitude=-86;flat.switchWeapon(w,2);p.attack=0;hp=t.hp;flat.strike(w,t.x,t.y);
 ok(w.projectiles.length===1&&w.projectiles[0].altitude===p.altitude,"underwater arrow spawn");run(w,{},22);ok(t.hp<hp,"underwater projectile hits same-depth prey");
 w=world();p=w.p;b=w.region.water;for(let e of w.enemies)e.dead=true;p.altitude=-100;p.waterborne=true;flat.switchWeapon(w,2);p.attack=0;flat.strike(w,b.x+b.radius+90,b.y);run(w,{},100);ok(w.projectiles.length===0,"arrow stops at basin wall");
 w=world(1,E);b=w.region.water;let residents=w.enemies.filter(e=>e.eco?.waterHome===b.id);ok(residents.length===2&&residents.every(e=>E.swimFor(e.genome).aquatic),"aquatic wildlife spawn");
 run(w,{},80,E);ok(residents.every(e=>e.altitude< -20&&E.inWater(w,e)),"wildlife dives");
 let hunter=residents.find(e=>e.eco.role==="hunter");p=w.p;p.x=b.x;p.y=b.y;p.altitude=-85;p.waterborne=true;hunter.x=p.x+25;hunter.y=p.y;hunter.altitude=0;hunter.eco.hostile=10;hunter.eco.feedCD=0;
 let prior=p.hp;run(w,{},24,E);ok(p.hp===prior,"surface hunter cannot bite deep target");
 run(w,{},130,E);ok(hunter.altitude< -40&&p.hp<prior,"hunter tracks depth and attacks");
 ok(Number.isFinite(w.ecology.waterNutrients)&&w.ecology.waterNutrients>=0&&w.ecology.waterNutrients<=100,"bounded aquatic nutrients");
 return {assertions:n,seededBasins:basins,aquaticPure:swimmers,aquaticDirectedHybrids:hybrids};
}
console.log(checkAquatic(V,W,E,flat));
