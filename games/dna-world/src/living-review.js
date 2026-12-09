/* Living Combat Studio: deterministic real-engine encounters, no save writes. */
function createLivingReview(V,S,M,W,C,N,make){
 const flat=make(V,S,M,W,null,null),full=make(V,S,M,W,C,N),fps=60,cases=[
 {id:"blade",name:"Blade · three committed strikes",description:"Actual three-stage weapon chain and contact-clock pose.",duration:2.1,weapon:0},
 {id:"pike",name:"Pike · three committed strikes",description:"Thrust and recovery with the existing two-handed mount.",duration:2.1,weapon:1},
 {id:"bow",name:"Bow · projectile arrival",description:"Damage occurs on projectile arrival, not on string release.",duration:3.3,weapon:2},
 {id:"focus",name:"Focus · three committed strikes",description:"Energy delivery with actual contact outcomes.",duration:2.1,weapon:3},
 {id:"opening",name:"Exposed head · follow-up",description:"One follow-up consumes a real anatomical opening; third strike receives no bonus.",duration:2.1},
 {id:"shield",name:"Exposed head · shield control",description:"A fully absorbed follow-up cannot consume the opening or injure the target.",duration:1.4},
 {id:"expired",name:"Exposed head · expiry control",description:"Delaying the follow-up beyond the opening removes its bonus.",duration:2.7},
 {id:"wrong-part",name:"Exposed head · wrong-part control",description:"Target turns before the follow-up; hitting another part cannot consume the opening.",duration:1.4},
 {id:"critical",name:"Critical head · disrupt cast",description:"An actual hit crosses critical integrity during a committed organ windup.",duration:1.2},
 {id:"warden",name:"Warden · exploit player opening",description:"Natural AI chooses the follow-up and obeys its attack budget.",duration:3.2},
 {id:"air",name:"Winged · airborne contact",description:"A committed strike respects signed elevation and live hit results.",duration:1.7},
 {id:"water",name:"Abyssal · underwater pressure",description:"A pressure skill in its aquatic habitat, using real 3D targeting.",duration:1.7}
 ];
 function create(id){let q=cases.find(a=>a.id===id)||cases[0];id=q.id;let ai=id==="warden",air=id==="air",wet=id==="water",E=ai||id==="critical"?full:flat,w=E.create(73201,air?4:wet?5:0,"adaptive",wet?"glasswater":"stilldunes"),p=w.p;p.x=650;p.y=450;p.dir=0;w.region={...w.region,obstacles:[]};w.matter.nodes.forEach((a,i)=>{a.x=150+i*30;a.y=130;});for(let a of w.enemies)a.dead=true;for(let r of w.relays)r.active=false;
 let t=w.enemies[0],weak=["opening","shield","expired","wrong-part","critical"].includes(id),distance=id==="bow"?135:id==="warden"?43:50;
 Object.assign(t,{dead:false,x:p.x+distance,y:p.y,dir:Math.PI,genome:V.pure(73201,ai?2:wet?5:0,0),hp:250,maxHp:250,wind:ai||id==="critical"?0:100,cd:ai?0:100,skillCD:100,organCD:100,masteryCD:100,queued:null,injury:weak?{head:id==="critical"?17:40}:{}});
 if(ai){p.injury={head:41};t.eco.role="warden";}
 if(id==="critical"){t.eco.role="warden";let k=E.organFor(t.genome),aim={x:p.x,y:p.y};t.queued={kind:"organ",k,style:"bite",aim,origin:{x:t.x,y:t.y,altitude:0},wait:.80,total:.80};}
 if(air){p.altitude=t.altitude=90;p.flightActive=true;p.flightFuel=100;t.flightActive=true;t.flightFuel=100;}
 if(wet){let b=w.region.water;p.x=b.x;p.y=b.y;t.x=b.x+50;t.y=b.y;p.altitude=t.altitude=-90;p.waterborne=t.waterborne=true;p.oxygen=60;}
 if(q.weapon!==undefined)p.equipped=q.weapon;
 return {q,E,w,p,t,frame:0,initialHp:t.hp,initialPlayerHp:p.hp,initialHead:E.integrity(t,"head"),contactFrame:null,openingFrame:null,exploitFrame:null,disruptFrame:null,decisions:[],lastIntent:null,maxPoseProgress:0};
 }
 function advance(s){if(s.frame>=Math.round(s.q.duration*fps))return s;let {q,E,w,p,t}=s,id=q.id,i=s.frame,ax=t.x,ay=t.y,az=E.altitude(t),input={timedSkills:true,lift:id==="air"};
 let trigger=id==="expired"?[0,120]:id==="shield"||id==="wrong-part"?[0,40]:id==="critical"||id==="air"||id==="water"?[0]:id==="warden"?[]:id==="bow"?[0,65,130]:[0,40,80];
 if(i===39&&id==="shield"){t.shield=1000;t.shieldTime=10;}if(i===39&&id==="wrong-part")t.dir=0;
 if(trigger.includes(i)){if(id==="water")input.mastery=true;else input.attack=true;Object.assign(input,{ax,ay,az});}
 E.step(w,input,1/fps);s.frame++;let rows=E.combatJournal(w,48),op=E.openingState(w,id==="warden"?p:t),cue=E.attackCue(id==="warden"?t:p);
 if(cue?.phase==="windup")s.maxPoseProgress=Math.max(s.maxPoseProgress,cue.progress);
 if(s.contactFrame===null&&rows.some(r=>r.outcome==="hit"))s.contactFrame=s.frame/fps;
 if(s.openingFrame===null&&op)s.openingFrame=s.frame/fps;
 if(s.exploitFrame===null&&rows.some(r=>r.bonus>0))s.exploitFrame=s.frame/fps;
 if(id==="critical"&&s.disruptFrame===null&&!t.queued&&E.integrity(t,"head")<15)s.disruptFrame=s.frame/fps;
 if(t.intent!==s.lastIntent){if(t.intent)s.decisions.push({at:s.frame/fps,intent:t.intent});s.lastIntent=t.intent;}
 return s;
 }
 function seek(id,t){let s=create(id),n=Math.round(Math.max(0,Math.min(s.q.duration,Number(t)||0))*fps);for(let i=0;i<n;i++)advance(s);return s;}
 function summary(s){let {E,w,p,t,q}=s,rows=E.combatJournal(w,48),opening=E.openingState(w,q.id==="warden"?p:t),cue=E.attackCue(q.id==="warden"?t:p);return {trial:q.id,time:s.frame/fps,duration:q.duration,damage:s.initialHp-t.hp,received:s.initialPlayerHp-p.hp,head:E.integrity(t,"head"),playerHead:E.integrity(p,"head"),bonus:rows.reduce((a,r)=>a+(r.bonus||0),0),hits:rows.filter(r=>r.outcome==="hit").length,blocked:rows.filter(r=>r.outcome==="blocked").length,opening,cue,contactFrame:s.contactFrame,openingFrame:s.openingFrame,exploitFrame:s.exploitFrame,disruptFrame:s.disruptFrame,decisions:s.decisions.slice(-12),journal:rows,maxPoseProgress:s.maxPoseProgress};}
 return {cases,fps,create,advance,seek,summary};
}
if(typeof module==="object"&&module.exports)module.exports=createLivingReview;else globalThis.createDNALivingReview=createLivingReview;
