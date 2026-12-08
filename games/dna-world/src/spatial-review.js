/* Deterministic live spatial combat trials, using the real journey engine. */
function createSpatialReview(V,S,M,W,C,N,make){
 const flat=make(V,S,M,W,null,null),full=make(V,S,M,W,C,N),fps=60;
 const trials=[
  {id:"arrow-up",name:"Ground → Air",description:"Aimed upward projectile intersects an elevated target.",frame:4,weapon:2,height:0,targetHeight:85,dx:100,duration:2.2},
  {id:"wrong-height",name:"Ground → Air · control",description:"Same target, horizontal aim: the arrow passes below it.",frame:4,weapon:2,height:0,targetHeight:85,dx:100,duration:2.2},
  {id:"air-strike",name:"Air → Air",description:"A committed weapon strike while sustaining lift.",frame:4,weapon:0,height:112,targetHeight:112,dx:45,duration:2.2},
  {id:"wing-plunge",name:"Wing Plunge",description:"Wing-driven descent and first-contact impact.",frame:4,height:100,targetHeight:0,dx:62,duration:2.1,maneuver:true},
  {id:"underwater-arrow",name:"Depth → Depth",description:"An angled arrow travels through water and strikes at a shallower depth.",frame:1,weapon:2,height:-100,targetHeight:-45,dx:55,duration:2.6,water:true},
  {id:"tidal-breach",name:"Tidal Breach",description:"A committed upward thrust from deep water.",frame:1,height:-100,targetHeight:-22,dx:50,duration:2.3,water:true,maneuver:true},
  {id:"aerial-pursuit",name:"Winged Warden pursuit",description:"Live enemy AI climbs, tracks elevation and uses committed attacks.",frame:4,height:115,dx:110,duration:4.5,ai:true}
 ];
 function create(id){let q=trials.find(t=>t.id===id)||trials[0],E=q.ai?full:flat,w=E.create(73201,q.frame,"adaptive",q.water?"glasswater":"stilldunes"),p=w.p,b=w.region.water;p.x=q.water?b.x:65;p.y=q.water?b.y:65;p.altitude=q.height;p.waterborne=!!q.water;p.flightActive=q.height>0;p.dir=0;
  for(let e of w.enemies)e.dead=true;for(let r of w.relays)r.active=false;let e=q.ai?w.enemies.find(e=>e.eco?.role==="warden"&&E.flightFor(e.genome).eligible):w.enemies[0];e.dead=false;e.hp=e.maxHp=100;e.x=p.x+q.dx;e.y=p.y;e.altitude=q.targetHeight||0;e.cd=e.skillCD=q.ai?0:100;e.wind=q.ai?0:100;e.queued=null;if(!q.ai)e.genome=V.pure(234,q.water?1:4,2);
  if(q.weapon!==undefined){E.switchWeapon(w,q.weapon);p.attack=0;}return {q,E,w,target:e,frame:0,initialHp:e.hp,initialPlayerHp:p.hp,firstHit:null,events:[],duration:q.duration};
 }
 function advance(s){if(s.frame>=Math.round(s.duration*fps))return s;let q=s.q,p=s.w.p,e=s.target,input={lift:q.ai?s.frame<195:q.id==="air-strike"&&s.frame<60,timedSkills:true};
  if(s.frame===0&&!q.ai){input.ax=e.x;input.ay=e.y;input.az=q.id==="wrong-height"?0:e.altitude;if(q.maneuver)input.maneuver=true;else input.attack=true;}
  s.E.step(s.w,input,1/fps);s.frame++;let damage=s.initialHp-e.hp;if(damage>0&&s.firstHit===null)s.firstHit=s.frame/fps;return s;
 }
 function seek(id,time){let s=create(id),limit=Math.round(Math.max(0,Math.min(s.duration,Number(time)||0))*fps);for(let i=0;i<limit;i++)advance(s);return s;}
 function summary(s){let p=s.w.p,e=s.target;return {trial:s.q.id,time:s.frame/fps,damage:Math.max(0,s.initialHp-e.hp),received:Math.max(0,s.initialPlayerHp-p.hp),firstHit:s.firstHit,playerHeight:p.altitude||0,targetHeight:e.altitude||0,phase:p.maneuver?.phase||p.weaponQueue?"committed":"ready",projectiles:s.w.projectiles.length,enemyIntent:e.intent||"Stationary target",fuel:e.flightFuel??100};}
 return {trials,fps,create,advance,seek,summary};
}
if(typeof module==="object"&&module.exports)module.exports=createSpatialReview;else globalThis.createDNASpatialReview=createSpatialReview;
