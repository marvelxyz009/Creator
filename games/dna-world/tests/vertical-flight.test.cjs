const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,make=require('../src/engine.js'),S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),E=make(V,S,M,W,require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),flat=make(V,S,M,W);
function checkFlight(V,E,flat){
 let n=0,eligible=[],hybrids=0,ok=(value,msg)=>{if(!value)throw Error(msg);n++;};
 const world=(frame=4,region="stilldunes",engine=E)=>{let w=engine.create(73201,frame,"adaptive",region);w.p.x=65;w.p.y=65;return w;};
 const run=(w,input,ticks=1,engine=E)=>{for(let i=0;i<ticks;i++)engine.step(w,input,1/60);return w;};
 for(let i=0;i<12;i++){let w=world(i),f=E.flightFor(w.p.genome);ok(Number.isFinite(f.max)&&f.max<=154&&f.cost>0,"finite profile "+i);run(w,{lift:true},30);ok(E.airborne(w.p)===f.eligible,"wing morphology controls flight "+i);if(f.eligible)eligible.push(i);}
 for(let i=0;i<12;i++)for(let j=0;j<12;j++)if(i!==j){
  const g=V.combine(V.pure(131+i,i,0),V.pure(231+j,j,1),.4),f=E.flightFor(g);
  ok(f===E.flightFor(g)&&f.eligible===(V.morph(g).wing>=.52),"hybrid eligibility "+i+"/"+j);if(f.eligible)hybrids++;
 }
 ok(eligible.length>0&&eligible.length<12&&hybrids>0&&hybrids<132,"wing not hard-locked to family");
 let w=world(),p=w.p;run(w,{lift:true},70);ok(E.altitude(p)>80&&p.energy<100&&p.invuln===0,"real takeoff, cost, no invulnerability");let h=E.altitude(p);run(w,{x:1,lift:true},20);ok(p.x>80&&E.altitude(p)>=h,"flight movement");
 ok(!E.queueWeapon(w,p.x+50,p.y)&&!E.queueDNA(w,"Q",p.x+50,p.y)&&!E.queueOrgan(w,p.x+50,p.y)&&!E.guardBegin(w,p,p.x+50,p.y)&&!E.interact(w),"airborne ground action lock");
 ok(!E.verticalReach({shape:"arc"},{altitude:0},p)&&!E.verticalReach({shape:"radial",ground:true},{altitude:0},p)&&E.verticalReach({shape:"beam"},{altitude:0},p),"height-sensitive hit volumes");
 const save=E.serialize(w),clone=E.restore(save);ok(clone&&E.altitude(clone.p)===E.altitude(p)&&!clone.p.flightActive&&clone.p.verticalSpeed===0,"mid-air save glides safely");
 run(clone,{},170);ok(E.altitude(clone.p)===0,"reload lands");let bad=JSON.parse(save);bad.p.altitude=999;ok(E.restore(JSON.stringify(bad))===null,"reject invalid altitude");let legacy=JSON.parse(save);delete legacy.p.altitude;delete legacy.p.verticalSpeed;delete legacy.p.flightCD;delete legacy.p.flightActive;ok(E.restore(JSON.stringify(legacy))?.p.altitude===0,"legacy save migration");
 run(w,{},170);ok(E.altitude(p)===0,"release lands");w=world();w.p.injury={appendages:0};run(w,{lift:true},70);ok(!E.airborne(w.p)&&!E.flightState(w).enabled,"wing injury disables");
 w=world();w.p.energy=0;run(w,{lift:true},30);ok(!E.airborne(w.p),"energy threshold");w=world();run(w,{lift:true},60);w.p.injury={appendages:0};run(w,{lift:true},160);ok(!E.airborne(w.p),"injury forces landing");
 // Isolated deterministic cover trial: test actual displacement, not a teleport through the obstacle.
 const coverWorld=()=>{let w=world(4,"stilldunes",flat);for(let e of w.enemies)e.dead=true;return w;};
 let a=coverWorld(),b=coverWorld(),o=a.region.obstacles.slice().sort((x,y)=>flat.coverCeiling(a,x)-flat.coverCeiling(a,y))[0],start=o.x-o.r-16-22;
 for(let q of [a,b]){q.p.x=start;q.p.y=o.y;}
 run(a,{x:1},60,flat);ok(a.p.x<=o.x-o.r-15.9,"ground blocked by cover");
 run(b,{lift:true},90,flat);ok(flat.altitude(b.p)>flat.coverCeiling(b,o)+.8,"flight clears cover top");
 run(b,{lift:true,x:1},46,flat);ok(b.p.x>o.x+o.r+16,"flight crosses cover through actual movement "+b.p.x+" "+o.x);
 let c=coverWorld();c.p.x=start;c.p.y=o.y;run(c,{lift:true},90,flat);run(c,{lift:true,x:1},24,flat);ok(Math.hypot(c.p.x-o.x,c.p.y-o.y)<o.r+16,"hover above cover");
 let position={x:c.p.x,y:c.p.y};run(c,{},170,flat);ok(flat.altitude(c.p)===0&&Math.hypot(c.p.x-o.x,c.p.y-o.y)>=o.r+15.9&&Math.hypot(c.p.x-position.x,c.p.y-position.y)>0,"auto glide to clear landing");
 ok(!flat.clearShot(a,{x:start,y:o.y},{x:o.x+o.r+30,y:o.y}),"ground cover occlusion");ok(flat.clearShot(a,{x:start,y:o.y,altitude:130},{x:o.x+o.r+30,y:o.y,altitude:130}),"line of sight over cover");
 // Warden anti-air is a real queued attack; committed height allows evasion.
 const airTrial=()=>{let w=world();run(w,{lift:true},100);let e=w.enemies.find(t=>t.eco?.role==="warden");for(let t of w.enemies)if(t!==e)t.dead=true;e.x=w.p.x+105;e.y=w.p.y;e.cd=e.skillCD=0;e.queued=null;e.wind=0;e.stagger=0;e.defense=null;e.evadePlan=null;w.p.invuln=0;run(w,{lift:true});return {w,e};};
 let t=airTrial();ok(t.e.queued?.kind==="antiAir"&&t.e.queued.aim.altitude>100&&t.w.effects.some(f=>f.airAim&&f.kind==="dnaWarning"),"anti-air locked 3D telegraph");
 let hp=t.w.p.hp;run(t.w,{lift:true},58);ok(t.w.p.hp<hp&&t.w.effects.some(f=>f.kind==="airward"&&f.points.length),"airward hits committed altitude");
 t=airTrial();hp=t.w.p.hp;run(t.w,{},58);ok(t.w.p.hp===hp&&t.w.effects.some(f=>f.kind==="airward"&&!f.points.length),"descending evades locked airward");
 return {assertions:n,eligiblePure:eligible,eligibleDirectedHybrids:hybrids};
}
console.log(checkFlight(V,E,flat));
