/* Deterministic Creature Mastery showcase. Uses actual committed skills and Warden combat. */
function createMasteryReview(V,S,M,W,C,N,make){
 const flat=make(V,S,M,W,null,null),full=make(V,S,M,W,C,N),fps=60;
 const cases=S.masteryDNA.profiles.map((p,i)=>({id:p.id,frame:i,name:V.frames[i].name+" · "+p.name,description:p.desc,duration:p.id==="grove"?5.1:p.id==="recoil"?3.0:2.6}));
 cases.push({id:"rend-control",frame:0,name:"Vesper · healthy prey control",description:"No vitality recovery against a healthy target.",duration:2.6},{id:"coil-break",frame:1,name:"Nacre · tether escape",description:"The target leaves range before the first constriction pulse.",duration:2.6},{id:"recoil-control",frame:10,name:"Flux · no-contact control",description:"No counterburst when the compression window receives no hit.",duration:3});
 function create(id){let q=cases.find(x=>x.id===id)||cases[0],pId=S.masteryDNA.profiles[q.frame].id,reactive=["bastion","veil","recoil"].includes(pId),wet=pId==="torpedo",E=reactive?full:flat,w=E.create(73201,q.frame,"adaptive",wet?"glasswater":"stilldunes"),p=w.p;p.x=p.y=65;
  if(wet){p.x=w.region.water.x;p.y=w.region.water.y;p.altitude=-90;p.waterborne=true;p.oxygen=60;}if(pId==="gale"){p.altitude=90;p.flightActive=true;}
  for(let t of w.enemies)t.dead=true;for(let r of w.relays)r.active=false;
  const target=(i,dx)=>{let t=w.enemies[i];Object.assign(t,{dead:reactive,x:p.x+dx,y:p.y,altitude:p.altitude||0,hp:100,maxHp:100,wind:100,cd:100,skillCD:100,genome:V.pure(1234,wet?5:2,2),queued:null});return t;};
  let t=target(0,pId==="gale"?65:50),targets=[t];if(["torpedo","chorus","gale"].includes(pId))targets.push(target(1,wet?70:82));
  if(pId==="rend"){p.hp=30;if(id!=="rend-control")t.hp=45;}if(pId==="grove"){p.hp=35;p.injury={head:50};}
  if(pId==="fracture"){let o=w.region.obstacles[0];p.x=o.x-o.r-32;p.y=o.y;t.x=o.x+o.r+32;t.y=o.y;w.reviewCover=o;}
  let k=E.masteryFor(p.genome),aim={x:pId==="fracture"?w.reviewCover.x+70:t.x,y:t.y,altitude:t.altitude||0};
  return {q,pId,E,w,k,targets,aim,initialHp:targets.map(t=>t.hp),initialPlayerHp:p.hp,initialEnergy:p.energy,initialCover:w.reviewCover?E.coverInfo(w,w.reviewCover).hp:null,frame:0,contactFrame:null,armed:false,duration:q.duration};
 }
 function advance(s){if(s.frame>=Math.round(s.duration*fps))return s;let p=s.w.p,e=s.targets[0],input={lift:s.pId==="gale"&&s.frame<65,timedSkills:true};
  if(s.frame===0){input.mastery=true;input.ax=s.aim.x;input.ay=s.aim.y;input.az=s.aim.altitude;}
  if(!s.armed&&p.masteryGuard&&s.q.id!=="recoil-control"){s.armed=true;e.dead=false;e.eco.role="warden";e.wind=0;e.queued={kind:"melee",k:{shape:"arc",range:90,halfAngle:1,width:40,maxTargets:1,damage:30},aim:{x:p.x,y:p.y,altitude:p.altitude||0},origin:{x:e.x,y:e.y,altitude:e.altitude||0},wait:.18,total:.18};}
  if(s.q.id==="coil-break"&&s.w.masteryLink)e.x=700;
  s.E.step(s.w,input,1/fps);s.frame++;
  let m=summary(s);if(s.contactFrame===null&&(m.damage>0||m.coverDamage>0||m.healed>0||m.received>0))s.contactFrame=s.frame/fps;
  return s;
 }
 function seek(id,time){let s=create(id),limit=Math.round(Math.max(0,Math.min(s.duration,Number(time)||0))*fps);for(let i=0;i<limit;i++)advance(s);return s;}
 function summary(s){let p=s.w.p,e=s.targets[0],k=s.E.masteryState(s.w);return {trial:s.q.id,time:s.frame/fps,mastery:s.pId,damage:s.targets.reduce((n,t,i)=>n+Math.max(0,s.initialHp[i]-t.hp),0),received:Math.max(0,s.initialPlayerHp-p.hp),healed:Math.max(0,p.hp-s.initialPlayerHp),energy:p.energy,oxygen:p.oxygen??100,partIntegrity:s.E.integrity(e,"appendages"),selfIntegrity:s.E.integrity(p,"head"),coverDamage:s.initialCover===null?0:s.initialCover-s.E.coverInfo(s.w,s.w.reviewCover).hp,targetX:e.x,playerHeight:p.altitude||0,phase:k.phase,guardStored:p.masteryGuard?.stored||0,guardLeft:p.masteryGuard?.left||0,link:!!s.w.masteryLink,grove:!!s.w.masteryGrove,firstContact:s.contactFrame};}
 return {cases,fps,create,advance,seek,summary};
}
if(typeof module==="object"&&module.exports)module.exports=createMasteryReview;else globalThis.createDNAMasteryReview=createMasteryReview;
