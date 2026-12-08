/* Adaptive Warden review. Natural tactical decisions, no direct cast invocation. */
function createAIReview(V,S,M,W,C,N,make){
 const E=make(V,S,M,W,C,N),fps=60;
 const cases=S.masteryDNA.profiles.map((k,i)=>({id:k.id,name:V.frames[i].name+" Warden · "+k.name,frame:i,duration:k.id==="grove"?3.9:k.id==="recoil"?3.1:2.7,description:k.desc}));
 cases.push({id:"squad-ground",name:"Ground formation",duration:4.5,description:"Four Wardens share a limited attack budget and use flank positioning."},{id:"squad-air",name:"Air interception",duration:4.2,description:"Winged interceptor climbs; grounded Wardens control airspace."},{id:"squad-water",name:"Aquatic interception",duration:4.5,description:"Aquatic Wardens enter the basin; non-aquatic Wardens hold the shore."},{id:"coil-escape",name:"Escape the hostile tether",frame:1,duration:2.7,description:"The player dodges after actual coil contact, breaking subsequent pulses."});
 function setup(id){
  let q=cases.find(x=>x.id===id)||cases[0],squad=q.id.startsWith("squad"),water=q.id==="torpedo"||q.id==="squad-water",air=q.id==="gale"||q.id==="squad-air",w=E.create(73201,water?1:air?4:0,"adaptive",water?"glasswater":"stilldunes"),p=w.p;p.x=p.y=65;for(let t of w.enemies)t.dead=true;for(let r of w.relays)r.active=false;
  const spawn=(i,frame,x,y,z=0)=>{let e=w.enemies[i];Object.assign(e,{dead:false,x,y,altitude:z,hp:85,maxHp:100,genome:V.pure(73201,frame,2),masteryCD:0,masteryEnergy:82,cd:0,skillCD:squad?0:100,organCD:squad?0:100,wind:0,queued:null,lastWoundAt:0,flightActive:z>0,flightFuel:100,waterborne:z<0});return e;};
  let focus=null,cover=null,actors=[];
  if(squad){if(q.id==="squad-air"){p.altitude=120;p.flightActive=true;actors=[spawn(0,4,150,65),spawn(1,7,180,95),spawn(2,3,110,145)];}
   else if(q.id==="squad-water"){let b=w.region.water;p.x=b.x;p.y=b.y;p.altitude=-88;p.waterborne=true;actors=[spawn(0,5,b.x+b.radius+10,b.y),spawn(1,1,b.x+b.radius*.6,b.y+20,-60),spawn(2,7,b.x-b.radius-18,b.y)];}
   else actors=[spawn(0,0,115,65),spawn(1,3,100,145),spawn(2,9,160,110),spawn(3,11,200,65)];focus=actors[0];
  }else{focus=spawn(0,q.frame,115,65);actors=[focus];if(q.id==="rend"){p.hp=45;}if(q.id==="grove"){focus.hp=50;focus.injury={head:50};let a=spawn(1,2,135,95);a.hp=45;a.masteryCD=a.cd=a.skillCD=a.organCD=a.stagger=100;actors.push(a);}
   if(air){focus.altitude=p.altitude=90;focus.flightActive=p.flightActive=true;}
   if(water){let b=w.region.water;p.x=b.x;p.y=b.y;focus.x=b.x+50;focus.y=b.y;focus.altitude=p.altitude=-90;focus.waterborne=p.waterborne=true;focus.oxygen=70;}
   if(q.id==="fracture"){cover=w.region.obstacles.find(o=>o.r<45)||w.region.obstacles[0];focus.x=cover.x-cover.r-24;focus.y=cover.y;p.x=cover.x+cover.r+25;p.y=cover.y;}
   if(q.id==="chorus"){let a=spawn(1,3,135,101);a.masteryCD=a.cd=a.skillCD=a.organCD=a.stagger=100;actors.push(a);}
  }
  return {q,E,w,focus,actors,cover,coverHP:cover?E.coverInfo(w,cover).hp:0,initialHp:p.hp,initialEnemyHp:focus.hp,initialAllyHp:actors[1]?.hp??0,initialPlayerX:p.x,frame:0,duration:q.duration,maxWindups:0,maxMasteryWindups:0,events:[],lastQueues:new Map(),guardAttacked:false,escaped:false,contact:null,initialIntegrity:E.integrity(p,"appendages"),maxDepth:0,maxHeight:0};
 }
 function advance(s){if(s.frame>=Math.round(s.duration*fps))return s;let w=s.w,p=w.p,e=s.focus,input={lift:(s.q.id==="gale"&&s.frame<90||s.q.id==="squad-air"&&s.frame<160),timedSkills:true};
  if(!s.q.id.startsWith("squad")&&e.masteryReleases>0)e.cd=e.skillCD=e.organCD=100;
  if(["bastion","veil","recoil"].includes(s.q.id)&&e.masteryGuard&&!s.guardAttacked){s.guardAttacked=true;p.attack=0;input.attack=true;input.ax=e.x;input.ay=e.y;input.az=e.altitude||0;}
  if(s.q.id==="coil-escape"&&e.enemyMasteryLink&&!s.escaped){s.escaped=true;input.dodge=true;input.x=-1;}
  E.step(w,input,1/fps);s.frame++;
  let windups=s.actors.filter(a=>!a.dead&&a.queued&&!(a.queued.kind==="mastery"&&a.queued.k.shape==="self")),masteries=windups.filter(a=>a.queued.kind==="mastery");s.maxWindups=Math.max(s.maxWindups,windups.length);s.maxMasteryWindups=Math.max(s.maxMasteryWindups,masteries.length);
  for(let a of s.actors){if(a.queued&&s.lastQueues.get(a.id)!==a.queued){s.events.push({at:s.frame/fps,id:a.id,kind:a.queued.kind,skill:a.queued.k.id||a.queued.kind,reason:a.masteryReason||null,self:a.queued.kind==="mastery"&&a.queued.k.shape==="self"});if(s.events.length>64)s.events.shift();}s.lastQueues.set(a.id,a.queued);}
  s.maxDepth=Math.max(s.maxDepth,...s.actors.map(a=>Math.max(0,-E.altitude(a))));s.maxHeight=Math.max(s.maxHeight,...s.actors.map(a=>Math.max(0,E.altitude(a))));
  if(s.contact===null&&(p.hp<s.initialHp||e.hp<s.initialEnemyHp||s.cover&&E.coverInfo(w,s.cover).hp<s.coverHP||e.enemyMasteryGrove))s.contact=s.frame/fps;
  return s;
 }
 function seek(id,time){let s=setup(id),limit=Math.round(Math.max(0,Math.min(s.duration,Number(time)||0))*fps);for(let i=0;i<limit;i++)advance(s);return s;}
 function summary(s){let w=s.w,p=w.p,e=s.focus,k=E.masteryState(w,e);return {trial:s.q.id,time:s.frame/fps,mastery:k.id,reason:e.masteryReason||null,received:Math.max(0,s.initialHp-p.hp),damage:Math.max(0,s.initialEnemyHp-e.hp),healed:Math.max(0,e.hp-s.initialEnemyHp),allyHealed:Math.max(0,(s.actors[1]?.hp??0)-s.initialAllyHp),coverDamage:s.cover?s.coverHP-E.coverInfo(w,s.cover).hp:0,energy:k.energy,phase:k.phase,releases:s.actors.reduce((n,a)=>n+(a.masteryReleases||0),0),hits:s.actors.reduce((n,a)=>n+(a.masteryHits||0),0),maxWindups:s.maxWindups,maxMasteryWindups:s.maxMasteryWindups,playerIntegrity:E.integrity(p,"appendages"),playerX:p.x,playerHeight:E.altitude(p),enemyHeight:E.altitude(e),maxDepth:s.maxDepth,maxHeight:s.maxHeight,events:s.events.slice(),wardens:s.actors.map(a=>({id:a.id,name:V.frames[a.genome.family].name,role:E.squadState(w,a).role,intent:a.intent||"Watch",energy:E.enemyMasteryEnergy(a),height:E.altitude(a),phase:E.masteryState(w,a).phase})),firstContact:s.contact};}
 return {cases,fps,create:setup,advance,seek,summary};
}
if(typeof module==="object"&&module.exports)module.exports=createAIReview;else globalThis.createDNAAdaptiveReview=createAIReview;
