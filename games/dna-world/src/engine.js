/* Deterministic simulation, independent of renderer */
function makeEngine(genetics,skillDNA=typeof globalThis.DNASkills==='object'?globalThis.DNASkills:null){
 const skillCache=new WeakMap();
 function skillFor(g,slot='Q'){if(!skillDNA)return null;let k=skillCache.get(g);if(!k){let m=genetics.morph?.(g)||{};k={Q:skillDNA.compile(g,m,'Q'),R:skillDNA.compile(g,m,'R')};skillCache.set(g,k);}return k[slot];}
 function describeSkill(g,slot){let k=skillFor(g,slot);return k?skillDNA.describe(k):'Legacy pulse';}
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const MAX_X=1440,MAX_Y=920,coreNames=["Energy","Form","Time","Stability","Mutation","Relation","Memory"];
 const obstacles=[{x:410,y:202,r:55},{x:690,y:730,r:58},{x:890,y:235,r:48},{x:1100,y:700,r:52},{x:225,y:655,r:40},{x:825,y:460,r:32}];
 function stats(g){let [e,f,t,s,m,r,me]=g.genes,k=skillFor(g,'Q');return {hp:76+s*.76,damage:12+e*.24,reach:58+f*.48,speed:145+t*.68,armor:s*.0032,cooldown:.64-t*.003,pulse:k?k.range:66+r*.7,pulseCost:k?k.cost:22+(e+m)*.055,regen:8+s*.06,echo:me*.003,mutation:m};}
 function create(seed=73201,family=0,origin="adaptive"){
  seed=seed>>>0;let genome=genetics.pure(seed,family,0);
  genome.genes=genome.genes.map((g,i)=>clamp(g+(origin==="guardian"&&i===3?18:origin==="hunter"&&i===0?18:origin==="adaptive"&&i===4?12:0),0,100));
  const st=stats(genome),p={x:150,y:460,hp:st.hp,energy:100,genome,dir:0,attack:0,pulse:0,reserve:0,dodge:0,invuln:0,dx:0,dy:0,shield:0,shieldTime:0,slow:0,slowTime:0,moving:false,motionTime:0,castAnim:0};
  let relays=[{id:0,x:575,y:325,active:true,observed:false,verified:false},{id:1,x:1010,y:600,active:true,observed:false,verified:false}];
  let enemies=[];const frameCount=genetics.frames?.length||3,offset=frameCount>3?seed%frameCount:0;const coords=[[520,205,0,0],[685,300,1,0],[605,450,0,0],[900,610,2,1],[1090,530,1,1],[1080,765,2,1]];
  coords.forEach(([x,y,f,g],i)=>{let frame=frameCount>3?(offset+i*5)%frameCount:f;let gg=genetics.pure((seed+104729*(i+1))>>>0,frame,(g+i)%6);enemies.push({id:i,x,y,hp:62,maxHp:62,genome:gg,group:g,cd:.25+i*.13,wind:0,hit:0,dir:2,boss:false,dead:false,shield:0,shieldTime:0,slow:0,slowTime:0,moving:false,motionTime:0,castAnim:0,skillCD:4+i*.7,queued:null});});
  enemies.push({id:6,x:1270,y:435,hp:240,maxHp:240,genome:genetics.combine(genetics.pure((seed+998)>>>0,frameCount>3?(offset+7)%frameCount:2,1),genetics.pure((seed+424)>>>0,frameCount>3?(offset+10)%frameCount:1,3),.42),group:-1,cd:1,wind:0,hit:0,dir:2,boss:true,dead:false,shield:0,shieldTime:0,slow:0,slowTime:0,moving:false,motionTime:0,castAnim:0,skillCD:3,queued:null});
  return {version:1,seed,origin,p,relays,enemies,drops:[],effects:[],clock:0,status:"playing",pending:null,discoveries:[],echoes:[],log:["You awaken in Lumen Root Basin.","Reach the far sanctuary. Observe the linked life around you."],kills:0,mutations:0};
 }
 function note(w,s){w.log.unshift(s);if(w.log.length>12)w.log.length=12;}
 function effect(w,x,y,kind,life=.35,extra={}){if(w.effects.length<160)w.effects.push({x,y,kind,life,max:life,...extra});}
 function move(entity,x,y){let nx=clamp(x,24,MAX_X-24),ny=clamp(y,24,MAX_Y-24);for(let o of obstacles){let d=Math.hypot(nx-o.x,ny-o.y),r=o.r+16;if(d<r){if(d<.01){nx=o.x+r;ny=o.y;}else{nx=o.x+(nx-o.x)*r/d;ny=o.y+(ny-o.y)*r/d;}}}entity.x=nx;entity.y=ny;}
 function kill(w,e){if(e.dead)return;e.dead=true;e.hp=0;w.kills++;w.drops.push({x:e.x,y:e.y,genome:e.genome,id:e.id});effect(w,e.x,e.y,"death",.8);if(e.boss){w.status="victory";note(w,"The guardian has fallen. The basin is yours to remember.");}else note(w,"A defeated organism left viable DNA.");}
 function rawHit(w,e,amount){if(e.dead)return;let absorbed=Math.min(e.shield||0,Math.max(0,amount));e.shield=Math.max(0,(e.shield||0)-absorbed);if(absorbed>0)effect(w,e.x,e.y,'ward',.25,{r:26});const dmg=Math.min(e.hp,Math.max(0,amount-absorbed));e.hp-=dmg;e.hit=.18;effect(w,e.x,e.y-22,"number",.65,{text:Math.round(dmg)});if(e.hp<=.001)kill(w,e);}
 function hit(w,e,amount,propagate=true){
  if(e.dead)return;
  if(e.boss){if(w.relays.some(r=>r.active))amount=Math.min(amount*.15,Math.max(0,e.hp-1));rawHit(w,e,amount);return;}
  let relay=w.relays[e.group],targets=w.enemies.filter(o=>!o.dead&&!o.boss&&o.group===e.group&&o!==e);
  if(propagate&&relay.active&&targets.length){const before=targets.map(t=>t.hp);let shared=amount*.38;rawHit(w,e,amount-shared);targets.forEach((t,i)=>{rawHit(w,t,shared/targets.length);if(t.hp<before[i])effect(w,e.x,e.y,"link",.4,{tx:t.x,ty:t.y});});if(!relay.observed){relay.observed=true;note(w,"Observation: striking one creature changes the health of another.");}}
  else {rawHit(w,e,amount);if(!relay.active&&relay.observed&&!relay.verified){relay.verified=true;discover(w);}}
 }
 function discover(w){if(!w.discoveries.includes("relation")){w.discoveries.push("relation");note(w,"LAW DISCOVERED: active relays distribute impact through living links.");}}
 function playerHurt(w,amount){let p=w.p;if(p.invuln>0||w.status!=="playing")return;let damage=amount*(1-stats(p.genome).armor),absorbed=Math.min(p.shield||0,damage);p.shield=Math.max(0,(p.shield||0)-absorbed);damage-=absorbed;p.hp-=damage;p.invuln=.4;effect(w,p.x,p.y,absorbed>0?"ward":"hurt",.4,{r:32});if(p.hp<=0){p.hp=0;w.status="defeat";note(w,"Your lineage ends here. The knowledge may guide your next life.");}}
 function ageActor(a,dt){for(let key of ["shieldTime","slowTime","castAnim"])a[key]=Math.max(0,(a[key]||0)-dt);if(!a.shieldTime)a.shield=0;if(!a.slowTime)a.slow=0;a.moving=false;}
 function aimPoint(actor,ax,ay){return {x:Number.isFinite(ax)?ax:actor.x+Math.cos(actor.dir||0)*100,y:Number.isFinite(ay)?ay:actor.y+Math.sin(actor.dir||0)*100};}
 function applyDNA(w,actor,k,aim,enemy=false){
  if(!skillDNA||!skillDNA.validate(k)||w.status!=="playing")return false;
  let angle=Math.atan2(aim.y-actor.y,aim.x-actor.x),targets=skillDNA.targets(k,actor,aim,enemy?[w.p]:w.enemies),factor=enemy?(actor.boss?.54:.31):1;
  actor.dir=angle;actor.castAnim=.36;
  let color=genetics.colors?.(actor.genome)?.glow||"#9ae3c7";
  effect(w,actor.x,actor.y,"dnaCast",.48,{shape:k.shape,a:angle,r:k.range,width:k.width,halfAngle:k.halfAngle,color,enemy,points:targets.map(t=>({x:t.x,y:t.y}))});
  skillDNA.execute(k,{selected:targets,
   damage:(t,n)=>{if(w.status==="playing"){if(enemy)playerHurt(w,n*factor);else hit(w,t,n);}},
   shield:(n,seconds)=>{actor.shield=Math.min(enemy?35:65,Math.max(actor.shield||0,n*factor));actor.shieldTime=Math.max(actor.shieldTime||0,seconds);effect(w,actor.x,actor.y,"ward",.5,{r:35});},
   slow:(t,n,seconds)=>{if(t.dead||w.status!=="playing")return;t.slow=Math.max(t.slow||0,Math.min(.65,n*(enemy?.7:1)));t.slowTime=Math.max(t.slowTime||0,seconds);effect(w,t.x,t.y,"slow",.65,{r:28});},
   echo:(t,n,delay)=>{if(!t.dead&&w.echoes.length<16&&w.status==="playing")w.echoes.push({id:t.id??-1,player:enemy,wait:delay,amount:n*factor});},
   heal:n=>{let cap=enemy?actor.maxHp:stats(actor.genome).hp;actor.hp=Math.min(cap,actor.hp+n*factor);effect(w,actor.x,actor.y,"heal",.65,{r:30});},
   push:(t,n)=>{if(t.dead||w.status!=="playing"||t.boss)return;let d=dist(t,actor)||1;move(t,t.x+(t.x-actor.x)/d*n*factor,t.y+(t.y-actor.y)/d*n*factor);}
  });
  return true;
 }
 function castDNA(w,slot,ax,ay){let p=w.p,k=skillFor(p.genome,slot),timer=slot==="R"?"reserve":"pulse";if(!k||w.status!=="playing"||w.pending||(p[timer]||0)>0||p.energy<k.cost)return false;p.energy-=k.cost;p[timer]=k.cooldown;let aim=aimPoint(p,ax,ay);applyDNA(w,p,k,aim);return true;}

 function strike(w,ax,ay,pulse=false){let p=w.p,s=stats(p.genome),angle=Math.atan2(ay-p.y,ax-p.x);if(pulse){if(skillDNA)return castDNA(w,"Q",ax,ay);if(p.pulse>0||p.energy<s.pulseCost)return false;p.pulse=2.8-s.cooldown;p.energy-=s.pulseCost;effect(w,p.x,p.y,"pulse",.5,{r:s.pulse});for(let e of w.enemies)if(!e.dead&&dist(e,p)<s.pulse+18)hit(w,e,s.damage*1.25);}else{if(p.attack>0)return false;p.attack=s.cooldown;p.castAnim=.24;p.dir=angle;effect(w,p.x,p.y,"slash",.3,{a:angle,r:s.reach});for(let e of w.enemies){if(e.dead)continue;let a=Math.atan2(e.y-p.y,e.x-p.x);let da=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));if(dist(p,e)<=s.reach+(e.boss?27:15)&&Math.abs(da)<1.05){hit(w,e,s.damage);if(!e.dead&&p.genome.genes[6]>=55&&w.echoes.length<16)w.echoes.push({id:e.id,wait:.75,amount:s.damage*s.echo});}}}return true;}
 function interact(w){if(w.status!=="playing"||w.pending)return false;let p=w.p,relay=w.relays.find(r=>dist(p,r)<85);
  if(relay){if(relay.active){if(p.energy<12){note(w,"Need 12 energy to sever the relay.");return false;}p.energy-=12;relay.active=false;note(w,"Relay severed. Test the surviving organisms for a change in propagation.");effect(w,relay.x,relay.y,"pulse",.6,{r:90});return true;}
   if(relay.observed&&!relay.verified){let has=w.enemies.some(e=>!e.dead&&!e.boss&&e.group===relay.id);if(!has){relay.verified=true;discover(w);return true;}note(w,"A remaining organism can test your hypothesis.");return false;}}
  let d=w.drops.filter(d=>dist(p,d)<66).sort((a,b)=>dist(a,p)-dist(b,p))[0];if(d){let g=genetics.combine(p.genome,d.genome,.36);w.pending={id:d.id,genome:g,oldStats:stats(p.genome),newStats:stats(g)};return true;}return false;
 }
 function decide(w,accept){if(!w.pending||w.status!=="playing")return false;let p=w.p,offer=w.pending;if(accept){let ratio=p.hp/stats(p.genome).hp;p.genome=offer.genome;p.pulse=Math.max(p.pulse||0,.5);p.reserve=Math.max(p.reserve||0,.8);p.hp=Math.min(stats(p.genome).hp,ratio*stats(p.genome).hp+12);p.energy=Math.max(0,p.energy-16);w.mutations++;w.drops=w.drops.filter(d=>d.id!==offer.id);note(w,"Genome recombined: anatomy, material and combat traits inherited.");effect(w,p.x,p.y,"mutation",1,{r:80});}w.pending=null;return true;}
 function step(w,input={},dt=1/60){if(w.status!=="playing"||w.pending)return;dt=clamp(dt,0,.05);let p=w.p,s=stats(p.genome);w.clock+=dt;
  ageActor(p,dt);for(let k of ["attack","pulse","reserve","dodge","invuln"])p[k]=Math.max(0,(p[k]||0)-dt);p.energy=Math.min(100,p.energy+s.regen*dt);
  let mx=clamp(input.x||0,-1,1),my=clamp(input.y||0,-1,1),l=Math.hypot(mx,my);if(l){mx/=l;my/=l;p.dir=Math.atan2(my,mx);}
  if(input.dodge&&p.dodge<=0&&p.energy>=16){p.energy-=16;p.dodge=.83;p.invuln=.24;let a=l?Math.atan2(my,mx):p.dir;p.dx=Math.cos(a);p.dy=Math.sin(a);effect(w,p.x,p.y,"dash",.3);}
  if(p.dodge>.61){move(p,p.x+p.dx*530*dt,p.y+p.dy*530*dt);p.moving=true;}else if(l){move(p,p.x+mx*s.speed*(1-(p.slow||0))*dt,p.y+my*s.speed*(1-(p.slow||0))*dt);p.moving=true;}if(p.moving)p.motionTime=(p.motionTime||0)+dt;
  if(input.attack)strike(w,input.ax??p.x+Math.cos(p.dir)*100,input.ay??p.y+Math.sin(p.dir)*100);
  if(input.pulse&&w.status==="playing"){let aim=aimPoint(p,input.ax,input.ay);strike(w,aim.x,aim.y,true);}
  if(input.reserve&&w.status==="playing")castDNA(w,"R",input.ax,input.ay);
  if(w.status!=="playing")return;
  if(input.interact)interact(w);
  if(w.pending)return;
  for(let e of w.enemies){if(e.dead||w.status!=="playing")continue;ageActor(e,dt);e.hit=Math.max(0,e.hit-dt);e.cd=Math.max(0,e.cd-dt);e.skillCD=Math.max(0,(e.skillCD??4)-dt);let d=dist(p,e),range=e.boss?94:50,speed=(e.boss?73:86)*(1-(e.slow||0)),k=skillFor(e.genome,"Q");
   if(e.queued){e.queued.wait-=dt;if(e.queued.wait<=0){if(k)applyDNA(w,e,k,e.queued.aim,true);e.queued=null;e.skillCD=e.boss?4.7:7.5;e.cd=.8;}continue;}
   if(k&&e.wind<=0&&e.skillCD<=0&&d<Math.min(210,k.range*.85+22)&&d>22){e.queued={wait:e.boss?.8:.95,aim:{x:p.x,y:p.y}};e.dir=Math.atan2(p.y-e.y,p.x-e.x);effect(w,e.x,e.y,"dnaWarning",e.queued.wait,{shape:k.shape,a:e.dir,r:k.range,width:k.width,halfAngle:k.halfAngle,color:"#f3a486",enemy:true});continue;}
   if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.castAnim=.28;if(d<range+20)playerHurt(w,e.boss?32:13);effect(w,e.x,e.y,"enemyhit",.35,{r:range});e.cd=e.boss?1.7:1.1;}}else if(d<range&&e.cd<=0){e.wind=e.boss?.64:.40;effect(w,e.x,e.y,"warning",e.wind,{r:range+20});}
   else if(d<(e.boss?300:225)&&d>range*.8){let dx=p.x-e.x,dy=p.y-e.y;e.dir=Math.atan2(dy,dx);move(e,e.x+dx/d*speed*dt,e.y+dy/d*speed*dt);e.moving=true;e.motionTime=(e.motionTime||0)+dt;}
  }
  for(let echo of w.echoes){echo.wait-=dt;if(echo.wait<=0&&w.status==="playing"){if(echo.player){playerHurt(w,echo.amount);effect(w,p.x,p.y,"echo",.35);}else{let e=w.enemies.find(e=>e.id===echo.id&&!e.dead);if(e){hit(w,e,echo.amount,false);effect(w,e.x,e.y,"echo",.35);}}}}w.echoes=w.echoes.filter(e=>e.wait>0);
  w.effects=w.effects.filter(e=>(e.life-=dt)>0);
 }
 function serialize(w){return JSON.stringify({...w,pending:null,effects:[],echoes:[],enemies:w.enemies.map(e=>({...e,queued:null,wind:0}))});}
 function restore(str){try{let w=JSON.parse(str);if(w.version!==1||!w.p||!Array.isArray(w.enemies)||w.enemies.length!==7||w.relays?.length!==2||w.p.genome.genes?.length!==7||!Number.isFinite(w.p.hp)||!Number.isFinite(w.p.x)||!Number.isFinite(w.p.y))return null;if(genetics.migrate){for(let entity of [w.p,...w.enemies,...(w.drops||[])])entity.genome=genetics.migrate(entity.genome);}return w;}catch{return null;}}
 return {create,step,stats,hit,interact,decide,strike,castDNA,skillFor,describeSkill,serialize,restore,dist,obstacles,MAX_X,MAX_Y,coreNames};
}
if(typeof module==='object'&&module.exports)module.exports=makeEngine;else globalThis.makeDNAEngine=makeEngine;
