/* Deterministic local ecology: traits, resource competition, predation, reproduction and adaptation. */
function makeEcologyDNA(){
 const cap=14,interval=.5,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const round=v=>Math.round(v*1000)/1000;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const roles=["grazer","hunter","symbiont"];
 const labels={grazer:"Grazer",hunter:"Hunter",symbiont:"Symbiont",warden:"Linked warden"};
 function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
 function roleOf(g){let [e,f,t,s,m,r,me]=g.genes;let scores=[s*.47+m*.35+t*.18,e*.48+f*.32+t*.20,r*.58+me*.28+m*.14];return roles[scores.indexOf(Math.max(...scores))];}
 function profile(g,role=roleOf(g)){let [e,f,t,s,m,r,me]=g.genes.map(x=>clamp(x,0,100)/100);return {role,pace:44+t*39+(role==="hunter"?13:0),metabolism:.50+e*.32+f*.12,feeding:3.5+m*3.6,aggression:clamp(.20+e*.6-r*.23,0,1),social:r,adaptability:m,attack:6+e*7,maxHp:44+s*28};}
 // Habitat acclimation trades reserve and a secondary trait for local efficiency.
 function habitatProfile(g,region){let [e,f,t,s,m,r,me]=g.genes.map(x=>clamp(x,0,100)/100),fitness=region==="glasswater"?.60*me+.40*s:region==="stilldunes"?.65*s+.35*f:.55*m+.45*s;return {fitness,metabolism:.90+.15*(1-fitness),gain:region==="glasswater"?6:region==="stilldunes"?3:4,cost:region==="lumen"?0:2};}
 function habitatAdapt(w,e,genetics){let a=e.eco;if(!a||a.role==="warden"||e.dead)return false;let stages=a.habitatStages||0,profile=habitatProfile(e.genome,w.region.id);if(stages>=3||a.age<18||a.reserve<62||a.reserve>84||profile.fitness>=.78)return false;a.habitatExposure=Math.min(20,(a.habitatExposure||0)+interval);if(a.habitatExposure<20)return false;let g=clone(e.genome),i=profile.gain,j=profile.cost,old=g.genes[i];g.genes[i]=Math.min(100,old+4+Math.round((g.genes[4]||0)/50));g.genes[i===3?1:3]=Math.min(100,g.genes[i===3?1:3]+2);if(g.genes[i]===old)return false;g.genes[j]=Math.max(0,g.genes[j]-2);g=acclimateMorph(w,e,g,genetics);e.genome=genetics.compact?genetics.compact(g):g;a.reserve=Math.max(0,a.reserve-8);a.habitatExposure=0;a.habitatStages=stages+1;w.ecology.habitatAdaptations=(w.ecology.habitatAdaptations||0)+1;event(w.ecology,labels[a.role]+" acclimated to "+w.region.name+"; local efficiency rose at an energy cost.");return true;}
 // Local society: persistent family and home, transient coordinated intentions.
 const socialCounters=["packAssists","careTransfers","migrations","resourceConflicts","defenses","communityTransfers","territorialDisplays","communityPlayerTransfers"];
 const juvenile=e=>!!(e?.eco?.parents?.length&&e.eco.age<18);
 const metric=(s,k)=>{s[k]=(s[k]||0)+1;};
 function patchNode(w,id){return w.matter.nodes.find(n=>n.id===id);}
 function territory(w,e){let a=e.eco,patch=w.ecology.patches.find(p=>p.id===a.homePatch),node=patch&&patchNode(w,patch.id);return node?{id:patch.id,x:node.x,y:node.y,amount:patch.amount,capacity:patch.capacity}:null;}
 function kin(a,b){let x=a.eco,y=b.eco;return !!(x.parents?.includes(b.id)||y.parents?.includes(a.id)||x.parents?.some(id=>y.parents?.includes(id)));}
 function parentsOf(w,e){return (e.eco.parents||[]).map(id=>w.enemies.find(a=>a.id===id&&!a.dead&&a.eco?.role!=="warden")).filter(Boolean);}
 function guarded(w,e){return juvenile(e)&&parentsOf(w,e).some(a=>distance(a,e)<88&&a.eco.reserve>35);}
 function bestPatch(w,e,exclude=null,eligible=null){let s=w.ecology,fa=living(w);return s.patches.map(p=>({p,node:patchNode(w,p.id)})).filter(q=>q.node&&q.p.id!==exclude&&q.p.amount>8&&(!eligible||eligible(q))).sort((a,b)=>score(a)-score(b)||a.p.id-b.p.id)[0]||null;
  function score(q){let crowd=fa.filter(t=>t!==e&&t.eco.homePatch===q.p.id).length;return foodMemoryScore(w,e,q)+signalFoodScore(w,e,q)+routineFoodScore(w,e,q)+distance(e,q.node)-q.p.amount*(activeCrisis(w,"scarcity")?2.2:1.15)+crowd*(activeCrisis(w,"scarcity")?48:34)-(q.p.id===e.eco.homePatch?48:0);}
 }
 // The companion is a single existing wild actor; it still uses the finite ecosystem.
 function companion(w){let id=w.ecology?.companionId;return id==null?null:w.enemies.find(e=>e.id===id&&!e.dead&&e.eco?.role!=="warden")||null;}
 function bondable(w,e){return !!(w.ecology&&e&&!e.dead&&e.eco&&e.eco.role!=="warden"&&e.eco.age>=18&&e.eco.trust>=.76&&e.eco.hostile<=0&&distance(w.p,e)<=90&&Math.abs((w.p.altitude||0)-(e.altitude||0))<=24&&!companion(w)&&!living(w).some(c=>juvenile(c)&&c.eco.parents.includes(e.id)));}
 function bond(w,e){if(!bondable(w,e))return false;let s=w.ecology;s.companionId=e.id;s.companionMode="follow";e.eco.migrationTarget=null;e.eco.intent={kind:"companionFollow",target:-1,x:w.p.x,y:w.p.y};event(s,"A trusted "+labels[e.eco.role].toLowerCase()+" joined your expedition.");return true;}
 function commandCompanion(w,mode){let e=companion(w);if(!e||!["follow","stay","release"].includes(mode)||mode==="release"&&distance(w.p,e)>110)return false;let s=w.ecology;if(mode==="release"){s.companionId=null;s.companionMode="follow";e.eco.intent={kind:"wander",x:e.x,y:e.y};event(s,"Your companion returned to the local community.");}else{s.companionMode=mode;e.eco.intent=mode==="stay"?{kind:"companionStay",x:e.x,y:e.y}:{kind:"companionFollow",target:-1,x:w.p.x,y:w.p.y};}return true;}
 function spendSupport(w,cost=16){let e=companion(w),s=w.ecology;if(!e||distance(w.p,e)>90||e.eco.reserve<40||(s.supportCD||0)>0)return null;e.eco.reserve-=clamp(cost,10,16);s.supportCD=12;event(s,"Your companion shared its reserves to support you.");return e;}
 function companionState(w){let e=companion(w);return e?{id:e.id,role:e.eco.role,mode:w.ecology.companionMode||"follow",reserve:e.eco.reserve,cooldown:w.ecology.supportCD||0,range:distance(w.p,e),trust:e.eco.trust,hp:e.hp,maxHp:e.maxHp}:null;}
 // Habitat policy follows actual position, not just the original birth habitat. Displaced amphibious residents can join terrestrial behavior.
 function waterResident(w,e){let b=w.region.water;return !!(b&&e.eco?.waterHome===b.id&&distance(e,b)<b.radius+32);}
 function updateHomes(w,fa){for(let e of fa){let a=e.eco;a.moveCD=Math.max(0,(a.moveCD||0)-interval);if(companion(w)===e||waterResident(w,e)){if(waterResident(w,e))a.migrationTarget=null;continue;}if(!territory(w,e)){let q=bestPatch(w,e);if(q)a.homePatch=q.p.id;}if(a.migrationTarget!=null){let n=patchNode(w,a.migrationTarget),q=w.ecology.patches.find(p=>p.id===a.migrationTarget);if(!n||!q||q.amount<3){a.migrationTarget=null;a.moveCD=4;}else if(distance(e,n)<42){a.homePatch=q.id;a.migrationTarget=null;a.moveCD=18;metric(w.ecology,"migrations");event(w.ecology,labels[a.role]+" settled beside a new nutrient patch.");}continue;}
  if(a.moveCD>0||a.reserve>86||juvenile(e))continue;let home=territory(w,e);if(!home)continue;let crowd=fa.filter(t=>t!==e&&t.eco.homePatch===home.id&&distance(t,home)<95).length,low=home.amount<home.capacity*(activeCrisis(w,"scarcity")?.30:.19);
  if(!low&&!(crowd>=2&&home.amount<home.capacity*.52))continue;let alt=bestPatch(w,e,home.id);if(!alt||alt.p.amount<Math.max(home.amount+14,18))continue;a.migrationTarget=alt.p.id;a.moveCD=8;if(crowd>=2){metric(w.ecology,"resourceConflicts");event(w.ecology,labels[a.role]+" left an overcrowded feeding territory.");}
 }}
 function choosePrey(w,e,fa){let candidates=fa.filter(t=>t!==e&&t.eco.role!=="hunter"&&waterResident(w,t)===waterResident(w,e)&&!kin(e,t)&&(!guarded(w,t)||e.eco.reserve<22)),adult=candidates.filter(t=>!juvenile(t)),pool=adult.length?adult:candidates,counts=Object.fromEntries(roles.map(r=>[r,fa.filter(t=>t.eco.role===r).length]));
  // A scarce prey guild is less attractive, rather than artificially immortal.
  const score=t=>distance(e,t)+(counts[t.eco.role]<=2?145:0)+(juvenile(t)?110:0)+(t.hp/t.maxHp)*22;
  return pool.sort((a,b)=>score(a)-score(b)||a.id-b.id)[0]||null;
 }
 function planPacks(w,fa){let map=new Map(),hunters=fa.filter(e=>e.eco.role==="hunter"&&!waterResident(w,e)&&companion(w)!==e&&!juvenile(e)&&e.eco.reserve<64&&e.eco.reserve>20&&e.eco.hostile<=0&&e.eco.migrationTarget==null&&!careFor(w,e,fa)&&profile(e.genome,e.eco.role).social>=.38).sort((a,b)=>a.id-b.id),preyCount=fa.filter(e=>e.eco.role!=="hunter"&&!waterResident(w,e)&&!juvenile(e)).length;if(preyCount<4||foodWebStatus(w).dry.stressed)return map;
  for(let leader of hunters){if(map.has(leader.id))continue;let mate=hunters.filter(a=>a!==leader&&!map.has(a.id)&&distance(a,leader)<220).sort((a,b)=>distance(a,leader)-distance(b,leader)||a.id-b.id)[0];if(!mate)continue;let target=choosePrey(w,leader,fa);if(!target||juvenile(target)||distance(target,leader)>320||distance(target,mate)>360)continue;
   let dx=target.x-(leader.x+mate.x)*.5,dy=target.y-(leader.y+mate.y)*.5;if(Math.hypot(dx,dy)<.001){dx=mate.x-leader.x;dy=mate.y-leader.y;if(Math.hypot(dx,dy)<.001)dx=1;}let d=Math.hypot(dx,dy);let side={x:-dy/d,y:dx/d};
   for(let [i,a] of [leader,mate].entries()){let sign=i?1:-1;map.set(a.id,{kind:"packHunt",target:target.id,partner:i?leader.id:mate.id,leader:leader.id,x:clamp(target.x+side.x*sign*26,48,1392),y:clamp(target.y+side.y*sign*26,48,872)});}
  }return map;
 }
 function careFor(w,e,fa){let a=e.eco;if(juvenile(e)||a.reserve<58)return null;let child=fa.filter(t=>juvenile(t)&&t.eco.parents.includes(e.id)&&(t.eco.reserve<55||fa.some(h=>h.eco.role==="hunter"&&h.eco.reserve<72&&!kin(h,t)&&distance(h,t)<110))&&distance(e,t)<190).sort((a,b)=>distance(e,a)-distance(e,b)||a.id-b.id)[0];if(!child)return null;return {kind:"care",target:child.id,x:child.x,y:child.y};}
 function society(w){let fa=living(w),packs=new Set(fa.filter(e=>e.eco.intent?.kind==="packHunt"&&fa.some(a=>a.id===e.eco.intent.partner&&a.eco.intent?.kind==="packHunt"&&a.eco.intent.target===e.eco.intent.target&&a.eco.intent.partner===e.id)&&fa.some(a=>a.id===e.eco.intent.target)).map(e=>e.eco.intent.leader)),homes=new Set(fa.map(e=>e.eco.homePatch).filter(Number.isInteger));return {juveniles:fa.filter(juvenile).length,packs:packs.size,territories:homes.size,migrating:fa.filter(e=>e.eco.migrationTarget!=null).length};}
 function validSocial(w){let s=w.ecology,ids=new Set(s.patches.map(p=>p.id));return (s.companionId==null||Number.isInteger(s.companionId)&&!!companion(w))&&["follow","stay"].includes(s.companionMode??"follow")&&Number.isFinite(s.supportCD??0)&&(s.supportCD??0)>=0&&(s.supportCD??0)<=12&&socialCounters.every(k=>Number.isInteger(s[k]??0)&&(s[k]??0)>=0)&&(s.communityPlayerAidAt===undefined?(s.communityPlayerTransfers||0)===0:Number.isInteger(s.communityPlayerAidAt)&&s.communityPlayerAidAt>=0&&s.communityPlayerAidAt<=s.ticks&&(s.communityPlayerTransfers||0)>0)&&w.enemies.every(e=>e.boss||(!e.eco?false:(e.eco.homePatch==null||ids.has(e.eco.homePatch))&&(e.eco.migrationTarget==null||ids.has(e.eco.migrationTarget))&&(e.eco.travelOrigin===undefined||typeof e.eco.travelOrigin==="string"&&/^(lumen|glasswater|stilldunes):[0-9]+$/.test(e.eco.travelOrigin))&&Number.isFinite(e.eco.moveCD??0)&&(e.eco.moveCD??0)>=0&&(e.eco.moveCD??0)<=18&&(e.eco.parents===undefined||Array.isArray(e.eco.parents)&&e.eco.parents.length<=2&&new Set(e.eco.parents).size===e.eco.parents.length&&e.eco.parents.every(id=>Number.isInteger(id)&&id>=1000&&id<e.id))));}
 function meta(g,role,age=0){return {role,age,reserve:65,trust:0,donated:false,hostile:0,birthCD:12,feedCD:0,adaptCD:12,habitatStages:0,habitatExposure:0,homePatch:null,migrationTarget:null,moveCD:0,parents:[],pressure:{impact:0,energy:0},resistance:{impact:0,energy:0},intent:{kind:"wander",x:0,y:0},generation:g.lineage?.generation||0};}
 function actor(g,id,x,y,role){let p=profile(g,role);return {id,x,y,hp:p.maxHp,maxHp:p.maxHp,genome:g,group:-1,boss:false,dead:false,cd:0,wind:0,hit:0,dir:0,shield:0,shieldTime:0,slow:0,slowTime:0,moving:false,motionTime:0,castAnim:0,skillCD:8,queued:null,eco:{...meta(g,role,10),intent:{kind:"wander",x,y}}};}
 function safe(w,x,y,min=33){if(x<48||x>1392||y<48||y>872)return false;let q={x,y};return w.region.obstacles.every(o=>w.coverHP?.[[o.x,o.y,o.r].join(":")]===0||distance(q,o)>o.r+24)&&distance(q,w.region.sanctuary)>110&&w.relays.every(r=>distance(q,r)>35)&&w.enemies.every(e=>e.dead||distance(q,e)>min)&&distance(q,w.p)>65;}
 function spawnPoint(w,s,near=null,accept=null){for(let i=0;i<90;i++){let a=random(s)*Math.PI*2,r=near?35+random(s)*85:0;let x=near?near.x+Math.cos(a)*r:230+random(s)*960,y=near?near.y+Math.sin(a)*r:105+random(s)*710;if(safe(w,x,y)&&(!accept||accept({x,y})))return {x,y};}return null;}
 function create(w,genetics){
  let state={version:1,companionId:null,companionMode:"follow",supportCD:0,rng:(w.region.seed^0x7a42ce1b)>>>0,accumulator:0,ticks:0,nextId:1000,disturbance:8,patches:w.matter.nodes.map(n=>({id:n.id,amount:round(46+n.material.traits.growth*34),capacity:round(65+n.material.traits.growth*45),regen:round(.28+n.material.traits.growth*.66)})),births:0,naturalDeaths:0,playerDeaths:0,hunts:0,adaptations:0,habitatAdaptations:0,packAssists:0,careTransfers:0,migrations:0,resourceConflicts:0,defenses:0,symbioses:0,harvests:0,reactions:0,events:[]};
  w.ecology=state;for(let e of w.enemies)if(!e.boss)e.eco=meta(e.genome,"warden",20);
  // Deterministically select varied genomes, not species-specific diet assignments.
  for(let i=0;i<8;i++){let desired=["grazer","grazer","hunter","symbiont","grazer","hunter","symbiont","grazer"][i],g=null;for(let k=0;k<64;k++){let seed=(random(state)*4294967296)>>>0,frame=Math.floor(random(state)*(genetics.frames?.length||3));g=genetics.pure(seed,frame,Math.floor(random(state)*6));if(roleOf(g)===desired)break;}let pos=spawnPoint(w,state);if(pos&&g){let e=actor(g,state.nextId++,pos.x,pos.y,roleOf(g));e.eco.reserve=round(55+random(state)*27);w.enemies.push(e);}}
  const basin=w.region.water;if(basin&&genetics.frames&&genetics.morph){
   state.waterNutrients=72;let residents=[];
   for(let [i,role] of ["grazer","hunter"].entries()){let replacementRole=role==="hunter"?"symbiont":role,e=w.enemies.filter(a=>a.id>=1000&&a.eco.role===replacementRole&&!residents.includes(a)).at(-1);if(!e)continue;let g=null;for(let j=0;j<128;j++){let candidate=genetics.pure((basin.x*7919+basin.y*104729+w.region.seed+j*97+i*199)>>>0,j%2?5:1,(i+j)%6);if(roleOf(candidate)===role){g=candidate;break;}}if(!g)continue;
    let f=profile(g,role),dir=(i?0:Math.PI)+.3;e.genome=g;e.eco.role=role;e.maxHp=e.hp=f.maxHp;e.x=basin.x+Math.cos(dir)*basin.radius*.29;e.y=basin.y+Math.sin(dir)*basin.radius*.29;e.eco.waterHome=basin.id;e.eco.intent={kind:"waterForage",x:basin.x,y:basin.y};e.eco.reserve=i?62:76;residents.push(e);
   }
  }
  event(state,"A living community has settled among the material fields.");initDynamics(w);initSpecies(w,true,genetics);return state;
 }

 // v0.33A-B: a bounded, deterministic record of local population changes and sustained crises.
 // No random quest enemies, global difficulty scaling or fabricated ecological rewards.
 const crisisKinds=["disturbance","decline","scarcity","basinScarcity"];
 const crisisLabels={disturbance:"Habitat disturbance",decline:"Population decline",scarcity:"Dry nutrient shortage",basinScarcity:"Basin nutrient shortage"};
 const historySize=24,episodeSize=12,sampleTicks=10;

 // v0.33D: habitat-specific food-web pressure from real animals and two prior readings.
 function mediaCounts(w,fa=living(w)){let m={dry:{hunters:0,prey:0},water:{hunters:0,prey:0}};for(let e of fa)m[waterResident(w,e)?"water":"dry"][e.eco.role==="hunter"?"hunters":"prey"]++;return m;}
 const predatorHeavy=g=>!!g&&g.hunters>=2&&g.hunters>=g.prey;
 function foodWebStatus(w){let m=mediaCounts(w),h=w.ecology?.dynamics?.history||[],recent=h.slice(-2);for(let k of ["dry","water"])m[k].stressed=predatorHeavy(m[k])&&recent.length===2&&recent.every(a=>predatorHeavy(a.media?.[k]));return m;}
 function refreshDynamicsBaseline(w){let d=w.ecology?.dynamics;if(d&&w.ecology.ticks===0&&d.history.length===1)d.history[0]=populationReading(w);}
 function recoveryEpisode(w,id){let e=w.ecology?.dynamics?.episodes.find(e=>e.id===id);return e?clone(e):null;}

 function populationReading(w){let s=w.ecology,fa=living(w),capacity=s.patches.reduce((v,p)=>v+p.capacity,0),food=s.patches.reduce((v,p)=>v+p.amount,0),guilds={};
 for(let role of roles){let group=fa.filter(e=>e.eco.role===role),count=group.length,mean=f=>count?Math.round(group.reduce((v,e)=>v+f(e),0)/count*10)/10:0;guilds[role]={count,generation:Math.max(0,...group.map(e=>e.genome.lineage?.generation||0)),genes:Array.from({length:7},(_,i)=>mean(e=>e.genome.genes[i])),impact:mean(e=>100*resistance(e,"impact")),energy:mean(e=>100*resistance(e,"energy"))};}
 return {tick:s.ticks,population:fa.length,resources:Math.round(100*food/Math.max(1,capacity)),water:w.region.water?Math.round(s.waterNutrients??72):null,disturbance:Math.round(s.disturbance),births:s.births,naturalDeaths:s.naturalDeaths,playerDeaths:s.playerDeaths,adaptations:s.adaptations,habitatAdaptations:s.habitatAdaptations||0,migrations:s.migrations||0,guilds,media:mediaCounts(w,fa)};}
 function initDynamics(w){let s=w.ecology;if(!s||s.dynamics!==undefined)return;let a=populationReading(w);s.dynamics={version:1,history:[a],active:null,pending:null,streak:0,clearStreak:0,episodes:[],started:0,resolved:0,immigrants:Object.fromEntries(roles.map(r=>[r,0])),lastArrival:null};}
 function crisisCandidate(a){return a.disturbance>=45?"disturbance":a.population<=3?"decline":a.resources<=35?"scarcity":a.water!==null&&a.water<=28?"basinScarcity":null;}
 function crisisRecovered(kind,a){return kind==="disturbance"?a.disturbance<=30:kind==="decline"?a.population>=5:kind==="scarcity"?a.resources>=50:kind==="basinScarcity"?a.water!==null&&a.water>=45:false;}
 function activeCrisis(w,kind){return w.ecology?.dynamics?.active?.kind===kind;}
 function immigrant(w,genetics,a){let s=w.ecology,d=s.dynamics;if(!activeCrisis(w,"decline")||a.population>4||a.resources<55||a.disturbance>25||living(w).length>=cap||d.lastArrival!==null&&s.ticks-d.lastArrival<60)return false;
 let role=["grazer","symbiont","hunter"].find(r=>a.guilds[r].count<2&&d.immigrants[r]<2&&(r!=="hunter"||a.guilds.grazer.count+a.guilds.symbiont.count>=4));if(!role)return false;
 let sources=s.patches.filter(p=>p.amount>=Math.max(45,p.capacity*.7)).map(p=>({p,node:patchNode(w,p.id)})).filter(q=>q.node&&(!w.region.water||distance(q.node,w.region.water)>w.region.water.radius+75)).sort((a,b)=>b.p.amount/b.p.capacity-a.p.amount/a.p.capacity||a.p.id-b.p.id);
 for(let q of sources){let pos=null;for(let i=0;i<18;i++){let angle=(i*2.399963+((w.region.seed+s.ticks)%360)*Math.PI/180),r=40+Math.floor(i/6)*22,x=q.node.x+Math.cos(angle)*r,y=q.node.y+Math.sin(angle)*r;if(safe(w,x,y)&&(!w.region.water||distance({x,y},w.region.water)>w.region.water.radius+35)){pos={x,y};break;}}if(!pos)continue;
 let g=null;for(let i=0;i<64;i++){let candidate=genetics.pure((random(s)*4294967296)>>>0,Math.floor(random(s)*(genetics.frames?.length||3)),Math.floor(random(s)*6));if(roleOf(candidate)===role){g=candidate;break;}}if(!g)return false;
 let e=actor(g,s.nextId++,pos.x,pos.y,role);e.eco.age=18;e.eco.reserve=48;e.eco.birthCD=32;e.eco.homePatch=q.p.id;e.eco.arrivalTick=s.ticks;q.p.amount-=24;w.enemies.push(e);registerIndividual(w,e,"immigrant",null,genetics);d.immigrants[role]++;d.lastArrival=s.ticks;event(s,"A "+labels[role].toLowerCase()+" immigrated into the recovering habitat; 24 local nutrients provisioned its arrival.");return true;}return false;}
 function tickDynamics(w,genetics){initDynamics(w);let s=w.ecology,d=s.dynamics;if(s.ticks-d.history.at(-1).tick<sampleTicks)return;let a=populationReading(w);
 if(d.active){d.clearStreak=crisisRecovered(d.active.kind,a)?d.clearStreak+1:0;if(d.clearStreak>=2){let old=d.active;d.episodes.push({...old,end:a.tick,outcome:a});if(d.episodes.length>episodeSize)d.episodes.shift();d.resolved++;d.active=null;d.clearStreak=0;d.pending=null;d.streak=0;event(s,crisisLabels[old.kind]+" eased after sustained recovery.");}}
 else{let candidate=crisisCandidate(a);if(candidate&&candidate===d.pending)d.streak++;else{d.pending=candidate;d.streak=candidate?1:0;}if(d.streak>=2){d.started++;d.active={id:d.started,kind:candidate,start:a.tick,baseline:a};d.pending=null;d.streak=0;event(s,crisisLabels[candidate]+" confirmed by two habitat readings.");}}
 // Finite ecological recovery, never a recurring farm; consumes real local reserves.
 if(immigrant(w,genetics,a))a=populationReading(w);
 d.history.push(a);if(d.history.length>historySize)d.history.shift();}
 function dynamicsStatus(w){let d=w.ecology?.dynamics;if(!d)return null;let latest=d.history.at(-1),first=d.history[0];return {latest:clone(latest),trend:{population:latest.population-first.population,resources:latest.resources-first.resources,disturbance:latest.disturbance-first.disturbance,seconds:(latest.tick-first.tick)*interval},active:d.active?{kind:d.active.kind,label:crisisLabels[d.active.kind],seconds:(latest.tick-d.active.start)*interval}:null,pending:d.pending?crisisLabels[d.pending]:null,started:d.started,resolved:d.resolved,immigrants:{...d.immigrants},episodes:d.episodes.slice(-3).map(e=>({kind:e.kind,label:crisisLabels[e.kind],seconds:(e.end-e.start)*interval,delta:e.outcome.population-e.baseline.population})),history:d.history.map(a=>({tick:a.tick,population:a.population,resources:a.resources,disturbance:a.disturbance,water:a.water}))};}
 function validDynamics(w){let s=w.ecology,d=s.dynamics;if(d===undefined)return true;
 let num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b,int=(v,a,b)=>Number.isInteger(v)&&num(v,a,b),tick=v=>int(v,0,s.ticks),counter=v=>int(v,0,Number.MAX_SAFE_INTEGER);
 let reading=a=>!!(a&&tick(a.tick)&&int(a.population,0,cap)&&int(a.resources,0,100)&&int(a.disturbance,0,100)&&(w.region.water?int(a.water,0,100):a.water===null)&&["births","naturalDeaths","playerDeaths","adaptations","habitatAdaptations","migrations"].every(k=>counter(a[k])&&a[k]<=(s[k]||0))&&a.guilds&&Object.keys(a.guilds).length===3&&roles.every(r=>{let g=a.guilds[r];return !!(g&&int(g.count,0,cap)&&counter(g.generation)&&Array.isArray(g.genes)&&g.genes.length===7&&g.genes.every(v=>num(v,0,100))&&num(g.impact,0,20)&&num(g.energy,0,20));})&&roles.reduce((n,r)=>n+a.guilds[r].count,0)===a.population&&(a.media===undefined||a.media&&["dry","water"].every(k=>a.media[k]&&int(a.media[k].hunters,0,cap)&&int(a.media[k].prey,0,cap))&&a.media.dry.hunters+a.media.water.hunters===a.guilds.hunter.count&&a.media.dry.prey+a.media.water.prey===a.population-a.guilds.hunter.count));
 let episode=e=>!!(e&&int(e.id,1,d.started)&&crisisKinds.includes(e.kind)&&tick(e.start)&&reading(e.baseline)&&e.baseline.tick===e.start&&crisisCandidate(e.baseline)===e.kind);
 if(!d||d.version!==1||!Array.isArray(d.history)||!d.history.length||d.history.length>historySize||!d.history.every((a,i)=>reading(a)&&(!i||a.tick-d.history[i-1].tick===sampleTicks))||s.ticks-d.history.at(-1).tick>=sampleTicks||!counter(d.started)||!counter(d.resolved)||d.started!==d.resolved+(d.active?1:0)||!int(d.streak,0,1)||!int(d.clearStreak,0,1)||!(d.pending===null||crisisKinds.includes(d.pending))||!!d.pending!==!!d.streak||(!d.active&&d.clearStreak!==0)||d.active&&(d.pending!==null||!episode(d.active)||d.active.id!==d.started)||!Array.isArray(d.episodes)||d.episodes.length!==Math.min(episodeSize,d.resolved)||!d.episodes.every((e,i)=>episode(e)&&tick(e.end)&&e.end>=e.start+sampleTicks*2&&reading(e.outcome)&&e.outcome.tick===e.end&&crisisRecovered(e.kind,e.outcome)&&e.id===d.resolved-d.episodes.length+i+1&&(!i||e.start>=d.episodes[i-1].end))||!d.immigrants||Object.keys(d.immigrants).length!==3||!roles.every(r=>int(d.immigrants[r],0,2))||!(d.lastArrival===null||tick(d.lastArrival))||((d.lastArrival===null)!==roles.every(r=>d.immigrants[r]===0)))return false;
 return w.enemies.every(e=>e.eco?.arrivalTick===undefined||tick(e.eco.arrivalTick));}


 // v0.34A: bounded observed pedigree. Identity survives transfer; records are not cloned individuals.
 const pedigreeCap=96,individualPattern=/^(lumen|glasswater|stilldunes):[1-9][0-9]{3,11}$/;
 const individualKey=(w,e)=>e.eco?.travelOrigin||w.region.id+":"+e.id;
 const individualName=k=>({lumen:"LUM",glasswater:"GLS",stilldunes:"DUN"}[k.split(":")[0]]||"UNK")+"-"+k.split(":")[1];
 const recordable=e=>!!(e&&e.id>=1000&&e.eco&&roles.includes(e.eco.role));
 function individualRecord(w,k){return w.ecology?.species?.records.find(r=>r.key===k)||null;}
 function initSpecies(w,founders=false,V=null){let s=w.ecology;if(!s||s.species!==undefined)return;s.species={version:1,records:[],pruned:0};for(let e of living(w))registerIndividual(w,e,founders?"founder":"legacy",null,V);}
 function pruneSpecies(w,extra=[]){let s=w.ecology.species,keep=new Set(living(w).map(e=>individualKey(w,e)));for(let e of living(w)){let r=individualRecord(w,individualKey(w,e));for(let k of r?.parents||[])keep.add(k);}for(let q of w.research?.specimens||[])if(q.individual)keep.add(q.individual);for(let k of extra)keep.add(k);
 while(s.records.length>pedigreeCap){let i=s.records.findIndex(r=>!keep.has(r.key));if(i<0)break;s.records.splice(i,1);s.pruned++;}}
 function registerIndividual(w,e,kind="legacy",parents=null,V=null){if(!recordable(e))return null;let s=w.ecology;if(s.species===undefined)initSpecies(w,false,V);let key=individualKey(w,e),r=individualRecord(w,key);
 if(r)return r;let origin=key.split(":")[0],knownParents=parents||((e.eco.parents||[]).map(id=>{let a=w.enemies.find(x=>x.id===id);return a&&recordable(a)?individualKey(w,a):w.region.id+":"+id;}));
 r={key,origin,region:w.region.id,kind,firstAt:w.clock,lastAt:w.clock,parents:[...new Set(knownParents)].sort(),generation:e.genome.lineage?.generation||0,family:e.genome.family,genes:e.genome.genes.slice(),role:e.eco.role,state:e.dead?"lastSeen":"present",cause:null};let m=morphVector(e.genome,V);if(m)r.morph=clone(m);s.species.records.push(r);pruneSpecies(w,[key]);return r;}
 function syncSpecies(w,V=null){initSpecies(w,false,V);for(let e of living(w))if(!individualRecord(w,individualKey(w,e)))registerIndividual(w,e,"legacy",null,V);}
 function observeDeath(w,e,cause){if(!recordable(e))return;let r=registerIndividual(w,e);r.state="dead";r.lastAt=w.clock;r.cause=cause==="player"?"player":cause==="hunt"?"hunt":cause==="scarcity"?"scarcity":"natural";}
 function carrySpecies(old,next){syncSpecies(old);initSpecies(next);let prior=clone(old.ecology.species),local=next.ecology.species.records;for(let r of prior.records)if(r.region===old.region.id&&r.state==="present"){r.state="lastSeen";r.lastAt=old.clock;}
 for(let r of local){r.firstAt=r.lastAt=next.clock;}next.ecology.species={version:1,records:[...prior.records,...local],pruned:prior.pruned};pruneSpecies(next,(old.research?.specimens||[]).map(q=>q.individual).filter(Boolean));}
 function speciesSummary(w){let s=w.ecology?.species;if(!s)return null;let live=new Set(living(w).map(e=>individualKey(w,e))),local=s.records.filter(r=>r.region===w.region.id);return {records:s.records.length,local:local.length,knownBorn:s.records.filter(r=>r.origin===w.region.id&&r.kind==="birth").length,knownDeaths:local.filter(r=>r.state==="dead").length,pruned:s.pruned,live:live.size,options:s.records.slice().sort((a,b)=>Number(live.has(b.key))-Number(live.has(a.key))||b.firstAt-a.firstAt||a.key.localeCompare(b.key)).map(r=>({key:r.key,name:individualName(r.key),role:r.role,generation:r.generation,state:live.has(r.key)?"present":r.state==="dead"?"dead":"lastSeen"}))};}
 function speciesDetail(w,key,V=null){let r=individualRecord(w,key);if(!r)return null;let e=living(w).find(a=>individualKey(w,a)===key);const node=k=>{let a=individualRecord(w,k);return {key:k,name:individualName(k),known:!!a,role:a?.role||null,generation:a?.generation??null};};return {...clone(r),name:individualName(key),state:e?"present":r.state==="dead"?"dead":"lastSeen",current:e?{role:e.eco.role,generation:e.genome.lineage?.generation||0,genes:e.genome.genes.slice(),family:e.genome.family,morph:morphVector(e.genome,V),niche:nicheProfile(w,e,V),learning:learningStatus(w,e),signals:signalStatus(w,e),routine:routineStatus(w,e),communityRelation:relationEvidence(w,e)}:null,lineName:r.morphLine?morphLineName(r.morphLine):null,parents:r.parents.map(k=>({...node(k),parents:(individualRecord(w,k)?.parents||[]).map(node)})),children:w.ecology.species.records.filter(a=>a.parents.includes(key)).map(a=>node(a.key))};}
 function relatedPedigree(w,a,b){let ka=individualKey(w,a),kb=individualKey(w,b),anc=k=>{let p=individualRecord(w,k)?.parents||[];return [...p,...p.flatMap(x=>individualRecord(w,x)?.parents||[])];};return anc(ka).includes(kb)||anc(kb).includes(ka);}
 function validSpecies(w){let s=w.ecology,d=s.species;if(d===undefined)return true;let int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max,num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max,time=v=>num(v,0,w.clock+1e-6),regions=["lumen","glasswater","stilldunes"];
 if(!d||d.version!==1||!int(d.pruned,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(d.records)||d.records.length>pedigreeCap||new Set(d.records.map(r=>r.key)).size!==d.records.length)return false;
 let by=new Map(d.records.map(r=>[r.key,r]));
 return d.records.every(r=>r&&typeof r.key==="string"&&individualPattern.test(r.key)&&r.origin===r.key.split(":")[0]&&regions.includes(r.region)&&["founder","birth","immigrant","legacy"].includes(r.kind)&&time(r.firstAt)&&time(r.lastAt)&&r.lastAt>=r.firstAt&&int(r.generation,0,Number.MAX_SAFE_INTEGER)&&int(r.family,0,11)&&roles.includes(r.role)&&Array.isArray(r.genes)&&r.genes.length===7&&r.genes.every(v=>num(v,0,100))&&Array.isArray(r.parents)&&r.parents.length<=2&&new Set(r.parents).size===r.parents.length&&r.parents.every(k=>typeof k==="string"&&individualPattern.test(k)&&k!==r.key&&(!by.has(k)||(by.get(k).firstAt<=r.firstAt&&by.get(k).generation<r.generation)))&&(r.kind!=="birth"||r.parents.length===2&&r.generation>=1)&&validMorphRecord(r,by,time,int,num)&&(["present","lastSeen"].includes(r.state)&&r.cause===null||r.state==="dead"&&["player","hunt","scarcity","natural"].includes(r.cause))&&(r.origin!==w.region.id||Number(r.key.split(":")[1])<s.nextId));}
 // v0.34B: personal experience. Only actual contact, witnessed mortality, gifts and consumed food teach.

 // Local, first-hand communication. Received cues never become a new broadcast.
 const signalTTL={alarm:60,food:80},signalRange=105;
 function activeCue(w,e,kind){let q=e.eco?.signals?.[kind];return q&&w.ecology.ticks-q.tick<=signalTTL[kind]?q:null;}
 function signalStatus(w,e){let alarm=activeCue(w,e,"alarm"),food=activeCue(w,e,"food");return {alarm:alarm?{...alarm}:null,food:food?{...food}:null};}
 // Repeated independent local food reports establish a learned feeding routine.
 // One bounded regional record per actor; no genetic inheritance or rebroadcast.
 function routineStatus(w,e){let r=e.eco?.routine;return r&&w.ecology.ticks-r.tick<=(r.count>=3?360:120)?{...r,established:r.count>=3}:null;}
 function learnRoutine(w,e,source,patch,method=null){let a=e.eco,prior=routineStatus(w,e),tick=w.ecology.ticks;
  if(prior&&tick-prior.tick<8)return;
  if(prior&&prior.patch!==patch.id&&prior.established)return;
  a.routine={version:1,patch:patch.id,source:individualKey(w,source),count:prior?.patch===patch.id?Math.min(6,prior.count+1):1,tick,...(method?{method}:{})};
 }
 function routineFoodScore(w,e,q){let r=routineStatus(w,e);return r?.established&&r.patch===q.p.id&&q.p.amount>=Math.max(12,q.p.capacity*.18)?-18:0;}
 function validRoutines(w){let ids=new Set(w.ecology.patches.map(p=>p.id));return w.enemies.every(e=>{let r=e.eco?.routine;return r===undefined||!!(recordable(e)&&r&&r.version===1&&(r.method===undefined||["parent","peer"].includes(r.method))&&ids.has(r.patch)&&typeof r.source==="string"&&individualPattern.test(r.source)&&r.source!==individualKey(w,e)&&Number.isInteger(r.count)&&r.count>=1&&r.count<=6&&Number.isInteger(r.tick)&&r.tick>=0&&r.tick<=w.ecology.ticks);});}
 function canReceiveSignal(w,receiver,source){return receiver!==source&&receiver.eco.role===source.eco.role&&waterResident(w,receiver)===waterResident(w,source)&&distance(receiver,source)<=signalRange&&Math.abs((receiver.altitude||0)-(source.altitude||0))<=24;}
 function receiveSignal(w,receiver,source,kind,point,method=null){
  let s=receiver.eco.signals||(receiver.eco.signals={version:1,alarm:null,food:null}),prior=s[kind],key=individualKey(w,source);
  if(prior&&prior.source===key&&w.ecology.ticks-prior.tick<8)return;
  if(kind==="food")learnRoutine(w,receiver,source,point,method);
  s[kind]=kind==="alarm"?{source:key,tick:w.ecology.ticks,x:Math.round(clamp(point.x,0,1440)),y:Math.round(clamp(point.y,0,920))}:{source:key,tick:w.ecology.ticks,patch:point.id};
 }
 function emitSignal(w,source,kind,point){
  if(!recordable(source)||source.dead||kind!=="alarm")return;
  for(let receiver of living(w))if(canReceiveSignal(w,receiver,source))receiveSignal(w,receiver,source,kind,point);
 }
 // Food observations are collected over one ecology tick. Publish at most one
 // per receiver, from real intake; strongest evidence, nearest source, stable ID.
 // No mid-tick information advantage or last-writer-wins routine/cue mismatch.
 // B2: an observed demonstration is still one actual intake report, never a relay.
 // A non-hunter juvenile can learn from its adult parent across role differences,
 // only at close range, in the same medium and with an unobstructed observation.
 // A peer demonstrating an already established routine is recorded as such.
 function demonstration(w,receiver,r,canSee){
  let source=r.source;
  if(receiver===source||!canSee||distance(receiver,source)>60||Math.abs((receiver.altitude||0)-(source.altitude||0))>24||waterResident(w,receiver)!==waterResident(w,source)||!canSee(receiver,source))return null;
  if(juvenile(receiver)&&receiver.eco.parents.includes(source.id)&&source.eco.age>=18&&receiver.eco.role!=="hunter"&&source.eco.role!=="hunter")return "parent";
  if(receiver.eco.role===source.eco.role&&r.demonstrated)return "peer";
  return null;
 }
 function deliverFoodReports(w,reports,canSee){
  if(!reports.length)return;
  let valid=reports.filter(r=>!r.source.dead&&recordable(r.source)&&r.patch.amount>=Math.max(12,r.patch.capacity*.18));
  for(let receiver of living(w)){
   let best=valid.map(r=>({...r,method:demonstration(w,receiver,r,canSee)})).filter(r=>canReceiveSignal(w,receiver,r.source)||r.method==="parent").sort((a,b)=>b.amount-a.amount||Number(b.method==="parent")-Number(a.method==="parent")||distance(receiver,a.source)-distance(receiver,b.source)||a.source.id-b.source.id)[0];
   if(best)receiveSignal(w,receiver,best.source,"food",best.patch,best.method);
  }
 }
 function decaySignals(w,e){let s=e.eco.signals;if(!s)return;for(let k of ["alarm","food"])if(!activeCue(w,e,k))s[k]=null;if(!s.alarm&&!s.food)delete e.eco.signals;}
 function signalFoodScore(w,e,q){let alarm=activeCue(w,e,"alarm"),food=activeCue(w,e,"food");return (alarm&&distance(alarm,q.node)<105?24:0)-(food?.patch===q.p.id&&q.p.amount>=Math.max(12,q.p.capacity*.18)?16:0);}
 // An alarm identifies a reported location, not an omniscient attacker coordinate.
 function observedAlarmThreat(w,e,canSee){let p=w.p;if(!canSee||distance(e,p)>105||Math.abs((e.altitude||0)-(p.altitude||0))>24)return null;let b=w.region.water;if(waterResident(w,e)&&(!b||distance(p,b)>=b.radius*.84||p.altitude>0))return null;return canSee(e,p)?p:null;}
 function signalAvoid(w,e,canSee){let q=activeCue(w,e,"alarm");if(!q||e.eco.role==="hunter"||e.eco.reserve<25||distance(q,e)>=90)return null;
  let threat=observedAlarmThreat(w,e,canSee)||q,dx=e.x-threat.x,dy=e.y-threat.y,n=Math.hypot(dx,dy);if(n<1){dx=Math.cos(e.id);dy=Math.sin(e.id);}
  let b=waterResident(w,e)?w.region.water:null,angle=Math.atan2(dy,dx),candidates=[0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2].map(turn=>{let p={x:clamp(e.x+Math.cos(angle+turn)*105,48,1392),y:clamp(e.y+Math.sin(angle+turn)*105,48,872)};if(b){let r=distance(p,b),max=b.radius*.75;if(r>max){p.x=b.x+(p.x-b.x)*max/r;p.y=b.y+(p.y-b.y)*max/r;}}return p;}).filter(p=>distance(p,threat)>distance(e,threat)+4&&(p.x-e.x)*(e.x-threat.x)+(p.y-e.y)*(e.y-threat.y)>=-1e-6).sort((a,b)=>distance(b,threat)-distance(a,threat)||distance(b,q)-distance(a,q));
  // If clipping leaves no safe initial direction, stop rather than steer into the threat.
  return {kind:"flee",...(candidates[0]||{x:e.x,y:e.y}),socialAlarm:true};
 }
 function validSignals(w){let ticks=w.ecology.ticks,patches=new Set(w.ecology.patches.map(p=>p.id)),num=(v,max)=>Number.isFinite(v)&&v>=0&&v<=max;return w.enemies.every(e=>{let s=e.eco?.signals;if(s===undefined)return true;if(!recordable(e)||!s||s.version!==1)return false;return ["alarm","food"].every(k=>{let q=s[k];return q===null||!!(q&&typeof q.source==="string"&&/^(lumen|glasswater|stilldunes):[0-9]+$/.test(q.source)&&q.source!==individualKey(w,e)&&Number.isInteger(q.tick)&&num(q.tick,ticks)&&(k==="alarm"?num(q.x,1440)&&num(q.y,920):patches.has(q.patch)));});});}
 // D1: regional, witnessed player-community reputation, distinct from firsthand learning.
 // Only actual benefit or actual damage to a member, seen by another member, counts.
 function relationCommunity(w,e,allowJuvenile=false){
  if(!recordable(e)||e.dead||e.eco.role==="hunter"||(!allowJuvenile&&juvenile(e))||waterResident(w,e)||companion(w)===e||e.eco.migrationTarget!=null)return null;
  let home=territory(w,e),r=routineStatus(w,e);
  return home&&r?.established&&r.patch===home.id&&distance(e,home)<=100?{patch:home.id,role:e.eco.role}:null;
 }
 // D2b: juveniles may retain personally observed parent-directed events after learning the local routine.
 // Their evidence is visible in the dossier, but only adult membership activates it.
 function relationEvidence(w,e){
  let group=relationCommunity(w,e,true),r=e.eco?.communityRelation;
  return group&&r&&r.patch===group.patch&&r.role===group.role?{...r,active:!juvenile(e)}:null;
 }
 function relationStatus(w,e){
  let r=relationEvidence(w,e);if(!r?.active)return null;
  const {active,...evidence}=r;return evidence;
 }
 function observeCommunityAction(w,subject,kind,amount,canSee){
  if(!canSee||amount<(kind==="gift"?3:8)||Math.abs((w.p.altitude||0))>24)return;
  let group=relationCommunity(w,subject);if(!group)return;
  let close=(a,b)=>distance(a,b)<=105&&Math.abs((a.altitude||0)-(b.altitude||0))<=24&&canSee(a,b);
  for(let witness of living(w)){
   if(witness===subject)continue;
   let young=juvenile(witness),g=relationCommunity(w,witness,young);
   if(!g||g.patch!==group.patch||g.role!==group.role||young&&!witness.eco.parents.includes(subject.id)||!close(witness,subject)||!close(witness,w.p))continue;
   let a=witness.eco,prior=a.communityRelation,r=prior&&prior.patch===g.patch&&prior.role===g.role?{...prior}:{version:1,...group,score:0,gifts:0,harms:0,lastGift:null,lastHarm:null};
   let key=kind==="gift"?"lastGift":"lastHarm",count=kind==="gift"?"gifts":"harms",tick=w.ecology.ticks;
   if(r[key]!==null&&tick-r[key]<8)continue;
   r[key]=tick;r[count]=Math.min(1000000,r[count]+1);r.score=clamp(r.score+(kind==="gift"?8:-15),-100,100);
   if(young){r.juvenileGifts=r.juvenileGifts||0;r.juvenileHarms=r.juvenileHarms||0;let k=kind==="gift"?"juvenileGifts":"juvenileHarms";r[k]=Math.min(r[count],r[k]+1);}
   a.communityRelation=r;
  }
 }
 function relationGroups(w){
  let map=new Map();
  for(let e of living(w)){let r=relationStatus(w,e);if(!r)continue;let k=r.patch+":"+r.role,g=map.get(k)||{patch:r.patch,role:r.role,witnesses:0,total:0};g.witnesses++;g.total+=r.score;map.set(k,g);}
  return [...map.values()].sort((a,b)=>a.patch-b.patch||a.role.localeCompare(b.role)).map(g=>({patch:g.patch,role:g.role,witnesses:g.witnesses,score:Math.round(g.total/g.witnesses)}));
 }
 function relationCaution(w,e,canSee){
  let r=relationStatus(w,e),p=w.p,d=distance(e,p);
  if(!r||r.score>-20||!canSee||d>=90||Math.abs((e.altitude||0)-(p.altitude||0))>24||!canSee(e,p))return null;
  let dx=e.x-p.x,dy=e.y-p.y;if(d<.01){dx=Math.cos(e.id);dy=Math.sin(e.id);d=1;}
  return {kind:"flee",x:clamp(e.x+dx/d*100,48,1392),y:clamp(e.y+dy/d*100,48,872),communityCaution:true};
 }
 // D2a: earned goodwill funds finite voluntary local energy aid, not personal trust.
 function offerCommunityPlayerAid(w,fa,hooks){
  let s=w.ecology,p=w.p,canSee=hooks.observeThreat;
  if(!canSee||w.status!=="playing"||w.pending||p.dead||p.energy>40||Math.abs(p.altitude||0)>1||p.waterborne||p.flightActive||p.attack>0||p.castQueue||p.weaponQueue||p.hit>0||p.dodge>0||s.communityPlayerAidAt!==undefined&&s.ticks-s.communityPlayerAidAt<16)return;
  let candidates=fa.map(e=>({e,r:relationStatus(w,e)})).filter(({e,r})=>{
   let a=e.eco;
   return r&&r.score>=24&&r.gifts>=3&&(r.lastHarm===null||s.ticks-r.lastHarm>=24)&&a.reserve>=85&&a.feedCD<=0&&a.hostile<=0&&a.intent?.kind==="wander"&&!activeCue(w,e,"alarm")&&distance(e,p)<=54&&Math.abs((e.altitude||0)-(p.altitude||0))<=12&&canSee(e,p);
  }).sort((a,b)=>b.r.score-a.r.score||b.e.eco.reserve-a.e.eco.reserve||distance(a.e,p)-distance(b.e,p)||a.e.id-b.e.id);
  let donor=candidates[0]?.e;if(!donor)return;
  let a=donor.eco,amount=3;
  a.reserve-=amount;p.energy+=amount;a.feedCD=4;s.communityPlayerAidAt=s.ticks;
  a.intent={kind:"wander",x:donor.x,y:donor.y,communityPlayerAid:true};
  donor.dir=Math.atan2(p.y-donor.y,p.x-donor.x);donor.castAnim=.55;donor.motionDuration=.55;
  hooks.effect(donor.x,donor.y,"ecoCare",.55,{tx:p.x,ty:p.y,altitude:donor.altitude||0,targetAltitude:p.altitude||0,color:"#a8d8a6"});
  metric(s,"communityPlayerTransfers");if(s.communityPlayerTransfers%4===1)event(s,"A community witness voluntarily shared finite energy with you.");
 }
 function validRelations(w){
  let ids=new Set(w.ecology.patches.map(p=>p.id)),integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  return w.enemies.every(e=>{let r=e.eco?.communityRelation;if(r===undefined)return true;
   return !!(recordable(e)&&r&&r.version===1&&ids.has(r.patch)&&["grazer","symbiont"].includes(r.role)&&r.role===e.eco.role&&integer(r.score,-100,100)&&integer(r.gifts,0,1000000)&&integer(r.harms,0,1000000)&&r.gifts+r.harms>0&&((r.juvenileGifts===undefined&&r.juvenileHarms===undefined)||(e.eco.parents.length>0&&integer(r.juvenileGifts,0,r.gifts)&&integer(r.juvenileHarms,0,r.harms)&&r.juvenileGifts+r.juvenileHarms>0))&&(r.gifts===0?r.lastGift===null:integer(r.lastGift,0,w.ecology.ticks))&&(r.harms===0?r.lastHarm===null:integer(r.lastHarm,0,w.ecology.ticks)));
  });
 }
 function learningOf(w,e){let a=e.eco;if(!a.learning)a.learning={version:1,fear:0,danger:null,food:null,gifts:0,hits:0};return a.learning;}
 function learningStatus(w,e){let l=e.eco.learning;return l?{fear:Math.round(l.fear),danger:l.danger?{...l.danger}:null,food:l.food?{...l.food,available:Math.round(w.ecology.patches.find(p=>p.id===l.food.patch)?.amount||0)}:null,gifts:l.gifts,hits:l.hits}:{fear:0,danger:null,food:null,gifts:0,hits:0};}
 function learnThreat(w,e,point,amount,hit=false){if(!recordable(e)||!(amount>0))return;let l=learningOf(w,e);l.fear=clamp(l.fear+amount,0,100);l.danger={x:Math.round(clamp(point.x,0,1440)),y:Math.round(clamp(point.y,0,920)),strength:clamp((l.danger&&distance(l.danger,point)<95?l.danger.strength:0)+amount,0,100),tick:w.ecology.ticks};if(hit)l.hits=Math.min(1000000,l.hits+1);}
 function learnFood(w,e,patch,amount){if(!recordable(e)||!(amount>.05))return;let l=learningOf(w,e),f=l.food;if(f?.patch===patch.id){f.confidence=clamp(f.confidence+amount*3,0,100);f.tick=w.ecology.ticks;}else if(!f||f.confidence<30||patch.amount>Math.max(8,(w.ecology.patches.find(p=>p.id===f.patch)?.amount||0)+8)){l.food={patch:patch.id,confidence:clamp(12+amount*3,0,100),tick:w.ecology.ticks};}}
 function decayLearning(w,e){let l=e.eco.learning;if(!l)return;l.fear=Math.max(0,l.fear-.30);if(l.danger){l.danger.strength=Math.max(0,l.danger.strength-.45);if(l.danger.strength<=0||w.ecology.ticks-l.danger.tick>240)l.danger=null;}if(l.food){l.food.confidence=Math.max(0,l.food.confidence-.12);if(l.food.confidence<=0||w.ecology.ticks-l.food.tick>300)l.food=null;}}
 function foodMemoryScore(w,e,q){let l=e.eco.learning;if(!l)return 0;let f=l.food,d=l.danger,bonus=f?.patch===q.p.id&&q.p.amount>=Math.max(12,q.p.capacity*.18)?Math.min(38,f.confidence*.38):0,penalty=d&&distance(d,q.node)<125?d.strength*.8:0;return penalty-bonus;}
 function learnedFlee(w,e){let l=e.eco.learning,water=waterResident(w,e),b=w.region.water,p=w.p;if(!l||l.fear<(e.eco.role==="hunter"?65:35)||distance(e,p)>145||Math.abs((e.altitude||0)-(p.altitude||0))>45||e.eco.reserve<15||water&&distance(p,b)>b.radius*.84)return null;let dx=e.x-p.x,dy=e.y-p.y,n=Math.hypot(dx,dy);if(n<.01){dx=Math.cos(e.id);dy=Math.sin(e.id);n=1;}let q={x:clamp(e.x+dx/n*130,48,1392),y:clamp(e.y+dy/n*130,48,872)};if(water){let r=distance(q,b),max=b.radius*.75;if(r>max){q.x=b.x+(q.x-b.x)*max/r;q.y=b.y+(q.y-b.y)*max/r;}}return {kind:"flee",...q};}
 function validLearning(w){let s=w.ecology,ids=new Set(s.patches.map(p=>p.id)),num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max,int=(v,min,max)=>Number.isInteger(v)&&num(v,min,max),tick=v=>int(v,0,s.ticks);return w.enemies.every(e=>{let l=e.eco?.learning;if(l===undefined)return true;return !!(l&&l.version===1&&num(l.fear,0,100)&&int(l.gifts,0,1000000)&&int(l.hits,0,1000000)&&(l.danger===null||l.danger&&num(l.danger.x,0,1440)&&num(l.danger.y,0,920)&&num(l.danger.strength,0,100)&&tick(l.danger.tick))&&(l.food===null||l.food&&ids.has(l.food.patch)&&num(l.food.confidence,0,100)&&tick(l.food.tick)));});}


 // v0.34C-D: actual inherited morphology, resource trade-offs, documented morph lineages.
 const morphKeys=["fin","shell","tail","jaw","claw","spread","elongation","crest","bend","wing","tentacle","branch","cluster","mineral"];
 const morphCache=new WeakMap(),nicheCache=new WeakMap();
 function morphVector(g,V){if(!g)return null;let cached=morphCache.get(g);if(cached)return cached;let m=V?.morph?.(g)||g.lineage?.morph;if(!m)return null;let out=Object.fromEntries(morphKeys.map(k=>[k,Math.round(clamp(Number(m[k])||0,0,1)*10000)/10000]));Object.freeze(out);morphCache.set(g,out);return out;}
 const nicheNames={stream:"Current-tail",armor:"Stoneplate",root:"Rootweave",wing:"Skyfin",pursuit:"Fangstride",radial:"Manyreach"};
 function morphType(m){if(!m)return null;let s={stream:.50*m.fin+.30*m.tail+.20*m.bend,armor:.67*m.shell+.33*m.mineral,root:.62*m.branch+.25*m.cluster+.13*m.spread,wing:.78*m.wing+.22*m.fin,pursuit:.52*m.jaw+.34*m.claw+.14*m.tail,radial:.73*m.tentacle+.16*m.bend+.11*m.spread},rank=Object.keys(s).sort((a,b)=>s[b]-s[a]||a.localeCompare(b));return s[rank[0]]>=.45?{id:rank[0],name:nicheNames[rank[0]],score:Math.round(s[rank[0]]*1000)/1000}:null;}
 function morphDistance(a,b){return !a||!b?Infinity:morphKeys.reduce((n,k)=>n+Math.abs(a[k]-b[k]),0)/morphKeys.length;}
 function sharedMorph(a,b){let x=morphType(a),y=morphType(b);return x&&y&&x.id===y.id&&Math.abs(x.score-y.score)<=.20&&morphDistance(a,b)<=.20?x.id:null;}
 function warmMorphs(w,V){for(let e of living(w))morphVector(e.genome,V);}
 function nicheProfile(w,e,V){let m=morphVector(e.genome,V);if(!m)return {kind:"unknown",metabolism:1,feeding:1,pace:1,signature:null};let kind=waterResident(w,e)?"water":w.region.id==="lumen"?"root":w.region.id==="glasswater"?"crystal":"dune",cache=nicheCache.get(e.genome);if(cache?.[kind])return cache[kind];if(!cache)nicheCache.set(e.genome,cache={});let load=.65*m.shell+.35*m.mineral,prop=.65*m.fin+.35*m.tail;let match=kind==="water"?prop:kind==="root"?.58*m.branch+.42*m.claw:kind==="crystal"?.60*m.mineral+.40*m.shell:load;
 // Costs and benefits use the morphology itself. No new combat multipliers or hidden rewards.
 let metabolism=clamp(1.035-.075*match+.035*load,.94,1.08),feeding=clamp(.96+.10*match,.96,1.06),pace=kind==="water"?clamp(1+.09*(prop-load),.92,1.09):clamp(1-.075*load+.035*m.claw,.925,1.035);let signature=morphType(m);if(signature)Object.freeze(signature);return cache[kind]=Object.freeze({kind,metabolism,feeding,pace,signature});}
 const morphPlans={water:{fin:.085,tail:.04,shell:-.045,mineral:-.025},root:{branch:.08,claw:.045,fin:-.045,tail:-.02},crystal:{mineral:.075,crest:.045,fin:-.04,tail:-.025},dune:{shell:.085,mineral:.04,fin:-.045,tail:-.025}};
 function acclimateMorph(w,e,g,V){if(!V?.morph||!V?.colors||!V?.compact)return g;let before=morphVector(e.genome,V),kind=nicheProfile(w,e,V).kind,plan=morphPlans[kind];if(!before||!plan)return g;let full={...V.morph(e.genome)},delta={};for(let [k,v] of Object.entries(plan)){let a=clamp(Number(full[k])||0,0,1),b=Math.round(clamp(a+v,0,1)*10000)/10000;if(Math.abs(b-a)>1e-6){full[k]=b;delta[k]=Math.round((b-a)*10000)/10000;}}
 if(!Object.keys(delta).length)return g;
 // Same individual and generation; only heritable morph data changes. Pure genomes gain explicit ancestry, not a fictitious parent.
 g.lineage={...(g.lineage||{generation:0,ancestry:{[g.frameId]:1}}),generation:g.lineage?.generation||0,morph:full,colors:{...V.colors(e.genome)}};let out=V.compact(g);let r=registerIndividual(w,e,"legacy",null,V);if(r){r.acclimation={kind,at:w.clock,changes:(r.acclimation?.changes||0)+1,delta};}return out;}
 function recordInheritance(w,child,a,b,V){let r=registerIndividual(w,child,"birth",[individualKey(w,a),individualKey(w,b)],V),m=r?.morph;if(!r||!m)return;
 let candidates=[a,b].map(parent=>{let key=individualKey(w,parent),pr=individualRecord(w,key),pm=morphVector(parent.genome,V),type=sharedMorph(pm,m);if(!type)return null;let previous=pr?.morphLine,continued=previous&&previous.type===type&&sharedMorph(pr.morph,pm)===type;return {anchor:continued?previous.anchor:key,source:key,type,depth:continued?previous.depth+1:1,parentMorph:pm};}).filter(Boolean).sort((a,b)=>b.depth-a.depth||a.source.localeCompare(b.source));
 if(candidates.length)r.morphLine=clone(candidates[0]);}
 function morphLineName(line){return (nicheNames[line.type]||"Morph")+" "+individualName(line.anchor);}
 function lineageCatalog(w){let d=w.ecology?.species;if(!d)return null;let live=new Set(living(w).map(e=>individualKey(w,e))),groups=new Map();for(let r of d.records){let l=r.morphLine;if(!l)continue;let key=l.anchor+"/"+l.type,g=groups.get(key);if(!g){g={key,name:morphLineName(l),type:l.type,anchor:l.anchor,depth:0,members:0,living:0,examples:[]};groups.set(key,g);}g.depth=Math.max(g.depth,l.depth);g.members++;if(live.has(r.key))g.living++;if(g.examples.length<3||l.depth>g.examples[0]?.depth){g.examples.push({key:r.key,name:individualName(r.key),depth:l.depth});g.examples.sort((a,b)=>b.depth-a.depth||a.key.localeCompare(b.key));g.examples=g.examples.slice(0,3);}}
 let all=[...groups.values()].sort((a,b)=>b.depth-a.depth||b.living-a.living||a.key.localeCompare(b.key)).map(g=>({...g,confirmed:g.depth>=2}));return {confirmed:all.filter(g=>g.confirmed).length,candidates:all.filter(g=>!g.confirmed).length,groups:all};}
 function validMorphRecord(r,by,time,int,num){let vector=m=>!!(m&&typeof m==="object"&&!Array.isArray(m)&&Object.keys(m).length===morphKeys.length&&morphKeys.every(k=>num(m[k],0,1)));
 if(r.morph!==undefined&&!vector(r.morph))return false;let a=r.acclimation;if(a!==undefined&&(!a||!Object.hasOwn(morphPlans,a.kind)||!time(a.at)||a.at<r.firstAt||!int(a.changes,1,9)||!a.delta||!Object.keys(a.delta).length||!Object.entries(a.delta).every(([k,v])=>Object.hasOwn(morphPlans[a.kind],k)&&num(v,-.09,.09)&&Math.abs(v)>0&&Math.sign(v)===Math.sign(morphPlans[a.kind][k])&&Math.abs(v)<=Math.abs(morphPlans[a.kind][k])+.0002)))return false;
 let l=r.morphLine;if(l===undefined)return true;if(!l||r.kind!=="birth"||!r.morph||!Object.hasOwn(nicheNames,l.type)||typeof l.anchor!=="string"||!individualPattern.test(l.anchor)||typeof l.source!=="string"||!r.parents.includes(l.source)||l.anchor===r.key||!int(l.depth,1,r.generation)||!vector(l.parentMorph)||sharedMorph(l.parentMorph,r.morph)!==l.type||l.depth===1&&l.anchor!==l.source||l.depth>1&&l.anchor===l.source)return false;
 let parent=by.get(l.source);return l.depth===1||!parent||!!(parent.morphLine&&parent.morphLine.anchor===l.anchor&&parent.morphLine.type===l.type&&parent.morphLine.depth===l.depth-1&&sharedMorph(parent.morph,l.parentMorph)===l.type);}

 function event(s,message){s.events.unshift({tick:s.ticks,message});if(s.events.length>10)s.events.length=10;}
 function living(w){return w.enemies.filter(e=>!e.dead&&e.eco&&e.eco.role!=="warden");}
 function localPatch(w,e,radius=Infinity){let s=w.ecology;return s.patches.map(p=>({p,node:w.matter.nodes.find(n=>n.id===p.id)})).filter(x=>x.node&&distance(x.node,e)<=radius).sort((a,b)=>distance(a.node,e)-distance(b.node,e)||a.p.id-b.p.id)[0]||null;}
 function summary(w){let s=w.ecology;if(!s)return null;let fauna=living(w),counts=Object.fromEntries(roles.map(r=>[r,fauna.filter(e=>e.eco.role===r).length]));let capacity=s.patches.reduce((a,b)=>a+b.capacity,0),food=s.patches.reduce((a,b)=>a+b.amount,0);return {population:fauna.length,counts,resources:Math.round(100*food/Math.max(1,capacity)),disturbance:Math.round(s.disturbance),births:s.births,naturalDeaths:s.naturalDeaths,playerDeaths:s.playerDeaths,hunts:s.hunts,adaptations:s.adaptations,habitatAdaptations:s.habitatAdaptations||0,...society(w),alarmReceivers:fauna.filter(e=>activeCue(w,e,'alarm')).length,foodReceivers:fauna.filter(e=>activeCue(w,e,'food')).length,communityRelations:relationGroups(w),communityCautious:fauna.filter(e=>e.eco.intent?.communityCaution&&relationStatus(w,e)).length,communitySharers:fauna.filter(e=>e.eco.intent?.kind==="share"&&e.eco.intent.communityAid).length,territoryDisplayers:fauna.filter(e=>e.eco.intent?.kind==="wander"&&Number.isInteger(e.eco.intent.territoryDisplay)).length,territoryYielders:fauna.filter(e=>e.eco.intent?.kind==="forage"&&Number.isInteger(e.eco.intent.territoryYield)).length,routineLearners:fauna.filter(e=>routineStatus(w,e)?.established).length,routineResters:fauna.filter(e=>e.eco.intent?.socialRest&&fauna.some(b=>b.id===e.eco.intent.partner&&b.eco.intent?.socialRest&&b.eco.intent.partner===e.id)).length,...Object.fromEntries(socialCounters.map(k=>[k,s[k]||0])),symbioses:s.symbioses,harvests:s.harvests,reactions:s.reactions,...(s.dynamics?{evolution:{ticks:s.ticks,started:s.dynamics.started,resolved:s.dynamics.resolved,active:s.dynamics.active?.kind||null,immigrants:Object.values(s.dynamics.immigrants).reduce((n,v)=>n+v,0)}}:{}),...(s.species?{species:{recorded:s.species.records.length,localBorn:s.species.records.filter(r=>r.origin===w.region.id&&r.kind==="birth").length,pruned:s.species.pruned,confirmedLines:lineageCatalog(w).confirmed}}:{})};}
 function death(w,e,cause="player"){let s=w.ecology;if(!s||!e.eco)return;observeDeath(w,e,cause);if(s.companionId===e.id){s.companionId=null;s.companionMode="follow";event(s,"Your companion was lost to the ecosystem.");}if(cause==="player"){s.playerDeaths++;s.disturbance=clamp(s.disturbance+4,0,100);for(let other of living(w))if(other!==e&&distance(other,e)<180){other.eco.hostile=Math.max(other.eco.hostile,other.eco.role==="hunter"?8:3);other.eco.trust=Math.max(0,other.eco.trust-.15);learnThreat(w,other,e,16);}event(s,labels[e.eco.role]+" killed by your actions.");}else{s.naturalDeaths++;event(s,labels[e.eco.role]+(cause==="hunt"?" became prey.":" succumbed to scarcity."));let p=localPatch(w,e,180)?.p;if(p)p.amount=Math.min(p.capacity,p.amount+5);}}
 function onHit(w,e,damage,channel,canSee=null){if(!w.ecology||!e.eco||damage<=0)return;observeCommunityAction(w,e,"harm",damage,canSee);let k=channel==="energy"?"energy":"impact",a=e.eco;a.pressure[k]=Math.min(100,a.pressure[k]+damage);a.hostile=Math.max(a.hostile,a.role==="hunter"?8:4);a.trust=Math.max(0,a.trust-.20);learnThreat(w,e,e,clamp(damage*.8,5,40),true);if(damage>=8)emitSignal(w,e,'alarm',e);w.ecology.disturbance=clamp(w.ecology.disturbance+damage*.018,0,100);}
 function resistance(e,channel){return clamp(e.eco?.resistance?.[channel==="energy"?"energy":"impact"]||0,0,.20);}
 function harvest(w,node){let s=w.ecology;if(!s)return;let p=s.patches.find(x=>x.id===node.id);if(p)p.amount=Math.max(0,p.amount-18);s.harvests++;s.disturbance=clamp(s.disturbance+2.5,0,100);event(s,"Sampling depleted a local nutrient patch.");}
 function react(w,node,result){let s=w.ecology;if(!s||result.partial)return;let p=s.patches.find(x=>x.id===node.id);if(!p)return;s.reactions++;if(["growth","catalysis"].includes(result.kind)){p.amount=Math.min(p.capacity,p.amount+16);s.disturbance=Math.max(0,s.disturbance-1.8);}else if(result.damage){p.amount=Math.max(0,p.amount-7);s.disturbance=clamp(s.disturbance+2.4,0,100);}else if(result.kind==="insulation")s.disturbance=Math.max(0,s.disturbance-.8);}
 function adapt(w,e,genetics){let a=e.eco,s=w.ecology;if(a.adaptCD>0||e.dead)return false;let k=a.pressure.energy>a.pressure.impact?"energy":"impact";if(a.pressure[k]<24||a.resistance[k]>=.199)return false;let old=e.genome,g=clone(old),inc=2+Math.round(profile(g,a.role).adaptability*3);g.genes[3]=Math.min(100,g.genes[3]+inc);g.genes[k==="energy"?5:1]=Math.min(100,g.genes[k==="energy"?5:1]+2);g.genes[2]=Math.max(0,g.genes[2]-2);e.genome=genetics.compact?genetics.compact(g):g;a.resistance[k]=Math.min(.20,round(a.resistance[k]+.05));a.pressure[k]=0;a.adaptCD=18;s.adaptations++;event(s,labels[a.role]+" adapted to repeated "+k+" exposure; resistance rose, speed fell.");return true;}
 // Shared, established feeding traditions can produce a local night gathering.
 // Pair from a pre-action snapshot; no remote rendezvous, new resource or relay.
 function planRoutineRest(w,fa,climate,canSee){
  let plan=new Map();if(!climate?.night||!canSee)return plan;
  const eligible=e=>{let a=e.eco,r=routineStatus(w,e);return a.role!=="hunter"&&!juvenile(e)&&!waterResident(w,e)&&companion(w)!==e&&a.reserve>=74&&a.hostile<=0&&a.migrationTarget==null&&r?.established&&!activeCue(w,e,"alarm")&&!learnedFlee(w,e)&&!careFor(w,e,fa)&&!fa.some(h=>h.eco.role==="hunter"&&h.eco.reserve<78&&distance(e,h)<125);};
  const dryPoint=p=>p.x>=48&&p.x<=1392&&p.y>=48&&p.y<=872&&(!w.region.water||distance(p,w.region.water)>w.region.water.radius+24)&&w.region.obstacles.every(o=>w.coverHP?.[[o.x,o.y,o.r].join(":")]===0||distance(p,o)>o.r+24);
  let pool=fa.filter(eligible).sort((a,b)=>a.id-b.id),byId=new Map(pool.map(e=>[e.id,e])),occupied=[];
  const available=p=>dryPoint(p)&&occupied.every(q=>distance(p,q)>=48-1e-6);
  const gathering=e=>{let r=routineStatus(w,e),patch=w.ecology.patches.find(p=>p.id===r.patch),node=patchNode(w,r.patch);return node&&patch&&patch.amount>=Math.max(12,patch.capacity*.18)&&distance(e,node)<=100?{r,node}:null;};
  const compatible=(a,b,g)=>b&&a!==b&&!plan.has(b.id)&&b.eco.role===a.eco.role&&routineStatus(w,b).patch===g.r.patch&&distance(b,g.node)<=100&&distance(a,b)<=100&&Math.abs((a.altitude||0)-(b.altitude||0))<=24&&canSee(a,b)&&canSee(b,a);
  const place=(a,b,p,q)=>{if(!available(p)||!available(q)||distance(p,q)<48-1e-6)return false;occupied.push(p,q);plan.set(a.id,{kind:"nightRest",socialRest:true,partner:b.id,x:p.x,y:p.y});plan.set(b.id,{kind:"nightRest",socialRest:true,partner:a.id,x:q.x,y:q.y});return true;};
  // Retain mutual partners and safe slots first; reserve against every other pair.
  for(let a of pool){let i=a.eco.intent,b=byId.get(i?.partner),j=b?.eco.intent,g=gathering(a);if(plan.has(a.id)||!g||!i?.socialRest||!j?.socialRest||j.partner!==a.id||!compatible(a,b,g))continue;
   let r1=distance(i,g.node),r2=distance(j,g.node),validRadius=r=>[36,72].some(v=>Math.abs(r-v)<1e-5);
   if(validRadius(r1)&&Math.abs(r1-r2)<1e-5&&Math.abs(distance(i,j)-2*r1)<1e-5)place(a,b,i,j);
  }
  for(let a of pool){if(plan.has(a.id))continue;let g=gathering(a);if(!g)continue;
   let candidates=pool.filter(b=>compatible(a,b,g)).sort((u,v)=>distance(a,u)-distance(a,v)||u.id-v.id);
   for(let b of candidates){let placed=false;for(let radius of [36,72]){for(let k=0;k<4;k++){let angle=((a.id+b.id+k)%8)*Math.PI/4,dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius,p={x:g.node.x-dx,y:g.node.y-dy},q={x:g.node.x+dx,y:g.node.y+dy};if(distance(a,p)+distance(b,q)>distance(a,q)+distance(b,p))[p,q]=[q,p];if(place(a,b,p,q)){placed=true;break;}}if(placed)break;}if(placed)break;}
  }return plan;
 }
 // A local learned community can exert soft territorial pressure, never a food lock.
 function planTerritoryClaims(w,fa,canSee){
  let groups=new Map(),claims=new Map();if(!canSee)return claims;
  for(let e of fa){let a=e.eco,r=routineStatus(w,e),home=territory(w,e);
   if(a.role==="hunter"||juvenile(e)||waterResident(w,e)||companion(w)===e||a.reserve<45||a.hostile>0||a.migrationTarget!=null||activeCue(w,e,"alarm")||!r?.established||!home||r.patch!==home.id||distance(e,home)>100)continue;
   let key=home.id+":"+a.role;if(!groups.has(key))groups.set(key,{patch:home.id,role:a.role,members:[]});groups.get(key).members.push(e);
  }
  for(let g of groups.values()){
   let members=g.members.filter(a=>g.members.some(b=>a!==b&&distance(a,b)<=100&&Math.abs((a.altitude||0)-(b.altitude||0))<=24&&canSee(a,b)&&canSee(b,a)));
   if(members.length<2)continue;if(!claims.has(g.patch))claims.set(g.patch,[]);claims.get(g.patch).push({...g,members});
  }return claims;
 }
 function observedTerritory(w,e,q,claims,canSee){
  if(!q||!claims||!canSee||q.p.amount>=q.p.capacity*.45||distance(e,q.node)>110)return false;
  let groups=claims.get(q.p.id)||[],r=routineStatus(w,e);
  if(groups.some(g=>g.role===e.eco.role&&r?.established&&r.patch===g.patch))return false;
  return groups.some(g=>g.members.filter(b=>!b.dead&&distance(e,b)<=105&&Math.abs((e.altitude||0)-(b.altitude||0))<=24&&canSee(e,b)).length>=2);
 }
 function territorialForage(w,e,q,claims,canSee){
  if(e.eco.role==="hunter"||juvenile(e)||waterResident(w,e)||e.eco.reserve<40||!q)return q;
  // As the visitor approaches its alternative, that patch can become the natural best.
  // Keep the observed yield provenance while the original claim and alternative are still valid.
  let previous=e.eco.intent;
  if(previous?.kind==="forage"&&previous.target===q.p.id&&Number.isInteger(previous.territoryYield)&&previous.territoryYield!==q.p.id){
   let p=w.ecology.patches.find(p=>p.id===previous.territoryYield),node=p&&patchNode(w,p.id);
   if(node&&observedTerritory(w,e,{p,node},claims,canSee)&&q.p.amount>=Math.max(12,q.p.capacity*.18,p.amount*.65)&&distance(e,q.node)<=distance(e,node)+110&&!observedTerritory(w,e,q,claims,canSee))return {...q,yielded:p.id};
  }
  if(!observedTerritory(w,e,q,claims,canSee))return q;
  // Filter alternatives before ranking; retain a viable earlier destination while pressure persists.
  let viable=alt=>alt.p.amount>=Math.max(12,alt.p.capacity*.18,q.p.amount*.65)&&distance(e,alt.node)<=distance(e,q.node)+110&&!observedTerritory(w,e,alt,claims,canSee);
  let prior=e.eco.intent,patch=prior?.kind==="forage"&&prior.territoryYield===q.p.id&&w.ecology.patches.find(p=>p.id===prior.target&&p.id!==q.p.id),node=patch&&patchNode(w,patch.id);
  let alt=node&&viable({p:patch,node})?{p:patch,node}:bestPatch(w,e,q.p.id,viable);
  return alt?{...alt,yielded:q.p.id}:q;
 }
 // Community aid is a local finite reserve transfer, not an extra food source.
 function communityReady(w,e){
  let a=e.eco,r=routineStatus(w,e),home=territory(w,e);
  return !e.dead&&a.role!=="hunter"&&!juvenile(e)&&!waterResident(w,e)&&companion(w)!==e&&a.hostile<=0&&a.migrationTarget==null&&!activeCue(w,e,"alarm")&&r?.established&&home&&r.patch===home.id&&distance(e,home)<=100;
 }
 function communityPair(w,a,b,canSee){
  return !!(canSee&&a!==b&&communityReady(w,a)&&communityReady(w,b)&&a.eco.role===b.eco.role&&a.eco.homePatch===b.eco.homePatch&&distance(a,b)<44&&Math.abs((a.altitude||0)-(b.altitude||0))<=24&&canSee(a,b)&&canSee(b,a));
 }
 function planCommunityAid(w,fa,canSee){
  let plan=new Map(),reserved=new Set();
  if(!canSee)return plan;
  for(let a of fa.filter(e=>communityReady(w,e)&&e.eco.reserve>=78&&e.eco.feedCD<=interval).sort((a,b)=>b.eco.reserve-a.eco.reserve||a.id-b.id)){
   let b=fa.filter(e=>e.eco.reserve<42&&!reserved.has(e.id)&&communityPair(w,a,e,canSee)).sort((b,c)=>b.eco.reserve-c.eco.reserve||distance(a,b)-distance(a,c)||b.id-c.id)[0];
   if(b){reserved.add(b.id);plan.set(a.id,b.id);}
  }return plan;
 }
 // A resident may signal a boundary to an already-yielding rival with a learned home elsewhere.
 // No chase, damage, hostility, forced movement, or denial of food. Recheck after all ordinary actions.
 function performTerritorialDisplays(w,fa,claims,hooks){
  let seen=hooks.observeThreat;if(!seen)return;let used=new Set();
  for(let v of fa){
   let i=v.eco.intent,r=routineStatus(w,v),p=w.ecology.patches.find(p=>p.id===i?.territoryYield),node=p&&patchNode(w,p.id);
   if(v.dead||i?.kind!=="forage"||!node||!communityReady(w,v)||v.eco.reserve<40||r.patch===p.id||!observedTerritory(w,v,{p,node},claims,seen))continue;
   let alt=w.ecology.patches.find(q=>q.id===i.target),an=alt&&patchNode(w,alt.id);
   if(!an||alt.amount<Math.max(12,alt.capacity*.18,p.amount*.65)||observedTerritory(w,v,{p:alt,node:an},claims,seen))continue;
   let residents=(claims.get(p.id)||[]).flatMap(g=>g.members).filter(a=>!used.has(a.id)&&communityReady(w,a)&&a.eco.reserve>=71&&a.eco.feedCD<=0&&a.eco.intent?.kind==="wander"&&distance(a,v)<=64&&Math.abs((a.altitude||0)-(v.altitude||0))<=24&&seen(a,v)&&seen(v,a)&&!learnedFlee(w,a));
   residents.sort((a,b)=>distance(a,v)-distance(b,v)||a.id-b.id);
   let a=residents[0];if(!a)continue;
   used.add(a.id);a.eco.reserve-=1;a.eco.feedCD=2;
   a.eco.intent={kind:"wander",x:a.x,y:a.y,territoryDisplay:v.id};a.dir=Math.atan2(v.y-a.y,v.x-a.x);a.castAnim=.42;a.motionDuration=.42;
   hooks.effect(a.x,a.y,"factionSupport",.42,{r:32,color:"#e9b878"});
   metric(w.ecology,"territorialDisplays");if(w.ecology.territorialDisplays%4===1)event(w.ecology,"A resident displayed a boundary to a rival without attacking.");
  }
 }
 function choose(w,e,pack=null,climate=null,canSee=null,socialRest=null,claims=null,aid=null){let s=w.ecology,a=e.eco,p=profile(e.genome,a.role),fauna=living(w),near=distance(e,w.p),others=fauna.filter(t=>t!==e),predators=others.filter(t=>t.eco.role==="hunter"&&t.eco.reserve<78).sort((a,b)=>distance(a,e)-distance(b,e)||a.id-b.id);
  if(companion(w)===e){if(s.companionMode==="stay")return {kind:"companionStay",x:e.x,y:e.y};if(a.reserve<24){let q=bestPatch(w,e);if(q&&distance(q.node,w.p)<180)return {kind:"forage",target:q.p.id,x:q.node.x,y:q.node.y};}return {kind:"companionFollow",target:-1,x:w.p.x,y:w.p.y};}
  let learned=learnedFlee(w,e);if(learned)return learned;let warned=signalAvoid(w,e,canSee);if(warned)return warned;
  let basin=w.region.water;if(waterResident(w,e)){
   let inside=q=>distance(q,basin)<basin.radius*.84;
   if(a.role==="hunter"&&a.hostile>0&&near<165&&inside(w.p)&&!(w.p.altitude>0))return {kind:"challenge",x:w.p.x,y:w.p.y,target:-1};
   let predator=predators.find(inside);if(a.role!=="hunter"&&predator&&distance(e,predator)<54){let dx=e.x-predator.x,dy=e.y-predator.y,n=Math.hypot(dx,dy)||1,xx=e.x+dx/n*48,yy=e.y+dy/n*48,rr=Math.hypot(xx-basin.x,yy-basin.y),max=basin.radius*.75;if(rr>max){xx=basin.x+(xx-basin.x)*max/rr;yy=basin.y+(yy-basin.y)*max/rr;}return {kind:"flee",x:xx,y:yy};}
   if(a.role==="hunter"&&a.reserve<(foodWebStatus(w).water.stressed?20:activeCrisis(w,"basinScarcity")?35:60)){let prey=others.filter(t=>inside(t)&&t.eco.role!=="hunter"&&!kin(e,t)).sort((u,v)=>distance(e,u)-distance(e,v)||u.id-v.id)[0];if(prey)return {kind:"hunt",target:prey.id,x:prey.x,y:prey.y};}
   if(a.reserve<86)return {kind:"waterForage",x:basin.x+Math.cos(e.id)*basin.radius*.27,y:basin.y+Math.sin(e.id)*basin.radius*.27};
   let angle=e.id*2.399+s.ticks*.055;return {kind:"wander",x:basin.x+Math.cos(angle)*basin.radius*.66,y:basin.y+Math.sin(angle)*basin.radius*.66};
  }
  if(a.role!=="hunter"&&(a.hostile>0&&near<155||predators[0]&&distance(predators[0],e)<125)){let threat=a.hostile>0&&near<155?w.p:predators[0],dx=e.x-threat.x,dy=e.y-threat.y,d=Math.hypot(dx,dy)||1;return {kind:"flee",x:clamp(e.x+dx/d*145,48,1392),y:clamp(e.y+dy/d*145,48,872)};}
  if(a.role==="hunter"&&a.hostile>0&&near<145)return {kind:"challenge",x:w.p.x,y:w.p.y,target:-1};
  if(juvenile(e)){let parent=parentsOf(w,e).sort((a,b)=>distance(a,e)-distance(b,e)||a.id-b.id)[0];if(parent&&a.reserve>=30&&distance(e,parent)>48)return {kind:"follow",target:parent.id,x:parent.x,y:parent.y};}
  let care=careFor(w,e,fauna);if(care)return care;
  if(a.migrationTarget!=null&&a.reserve>16){let n=patchNode(w,a.migrationTarget);if(n)return {kind:"migrate",target:n.id,x:n.x,y:n.y};}
  if(pack&&!juvenile(e))return pack;
  let recipient=aid!=null&&others.find(t=>t.id===aid);if(recipient&&a.reserve>=70&&a.feedCD<=0&&recipient.eco.reserve<42&&communityPair(w,e,recipient,canSee))return {kind:"share",communityAid:true,target:recipient.id,x:recipient.x,y:recipient.y};
  if(climate?.night&&a.role!=="hunter"&&!juvenile(e)&&a.reserve>=70&&a.hostile<=0){if(socialRest)return socialRest;let home=territory(w,e);if(home)return {kind:"nightRest",x:home.x,y:home.y};}
  if(a.age>=18&&a.reserve>=75&&a.birthCD<=0&&fauna.length<cap){let mate=others.filter(t=>t.eco.role===a.role&&waterResident(w,t)===waterResident(w,e)&&companion(w)!==t&&!kin(e,t)&&t.eco.age>=18&&t.eco.reserve>=75&&t.eco.birthCD<=0&&!t.eco.migrationTarget&&distance(e,t)<260).sort((x,y)=>distance(e,x)-distance(e,y)||x.id-y.id)[0];if(mate)return {kind:"mate",target:mate.id,x:mate.x,y:mate.y};}
  let scarcity=fauna.filter(t=>t.eco.role!=="hunter").length<=3,webStress=foodWebStatus(w).dry.stressed;if(a.role==="hunter"&&!juvenile(e)&&a.reserve<(webStress||activeCrisis(w,"decline")?20:scarcity?30:64)){let prey=choosePrey(w,e,fauna);if(prey)return {kind:"hunt",x:prey.x,y:prey.y,target:prey.id};}
  if(a.role==="symbiont"&&a.reserve>47){let partner=others.filter(t=>t.eco.role!=="hunter"&&t.eco.reserve<55&&distance(t,e)<175&&waterResident(w,t)===waterResident(w,e)).sort((a,b)=>a.eco.reserve-b.eco.reserve||a.id-b.id)[0];if(partner)return {kind:"share",x:partner.x,y:partner.y,target:partner.id};}
  if(a.role!=="hunter"&&a.reserve<88||a.role==="hunter"&&(a.reserve<(webStress||scarcity?80:58)||juvenile(e)&&a.reserve<70)){let patch=territorialForage(w,e,bestPatch(w,e),claims,canSee);if(patch)return {kind:"forage",x:patch.node.x,y:patch.node.y,target:patch.p.id,...(patch.yielded!==undefined?{territoryYield:patch.yielded}:{})};}
  let cautious=relationCaution(w,e,canSee);if(cautious)return cautious;
  if(a.intent?.kind==="wander"&&distance(e,a.intent)>22)return a.intent;let angle=random(s)*Math.PI*2,home=territory(w,e),origin=home&&distance(e,home)>170?home:e;return {kind:"wander",x:clamp(origin.x+Math.cos(angle)*80,48,1392),y:clamp(origin.y+Math.sin(angle)*80,48,872)};
 }
 function birth(w,a,b,genetics){let s=w.ecology,water=waterResident(w,a),basin=w.region.water;if(a===b||a.dead||b.dead||a.eco.role==="warden"||b.eco.role==="warden"||companion(w)===a||companion(w)===b||water!==waterResident(w,b)||living(w).length>=cap||a.eco.role==="hunter"&&foodWebStatus(w)[water?"water":"dry"].stressed||a.eco.birthCD>0||b.eco.birthCD>0||a.eco.reserve<75||b.eco.reserve<75||a.eco.age<18||b.eco.age<18||a.eco.role!==b.eco.role||kin(a,b)||relatedPedigree(w,a,b)||distance(a,b)>105||s.disturbance>(activeCrisis(w,"disturbance")?60:75))return null;let pos=spawnPoint(w,s,a,q=>!basin|| (water?distance(q,basin)<basin.radius*.82:distance(q,basin)>basin.radius+24));if(!pos)return null;let g=genetics.combine(a.genome,b.genome,.35+random(s)*.3);g=clone(g);g.seed=(g.seed^((random(s)*4294967296)>>>0))>>>0;let k=Math.floor(random(s)*7);g.genes[k]=clamp(g.genes[k]+Math.round((random(s)-.5)*12),0,100);let child=actor(g,s.nextId++,pos.x,pos.y,roleOf(g));child.eco.age=0;child.eco.parents=[a.id,b.id].sort((x,y)=>x-y);child.eco.homePatch=a.eco.homePatch??b.eco.homePatch??null;child.eco.reserve=36;if(water)child.eco.waterHome=basin.id;child.eco.birthCD=28;child.eco.resistance={impact:round((a.eco.resistance.impact+b.eco.resistance.impact)*.35),energy:round((a.eco.resistance.energy+b.eco.resistance.energy)*.35)};a.eco.reserve-=20;b.eco.reserve-=20;a.eco.birthCD=32;b.eco.birthCD=32;w.enemies.push(child);recordInheritance(w,child,a,b,genetics);s.births++;event(s,"A "+labels[child.eco.role].toLowerCase()+" was born from two living genomes.");return child;}
 function tick(w,dt,genetics,hooks){let s=w.ecology;if(!s)return;initDynamics(w);s.accumulator+=dt;if(s.accumulator+1e-9<interval)return;s.accumulator=Math.max(0,s.accumulator-interval);s.ticks++;let climate=hooks.climate?.(w)||null;s.supportCD=Math.max(0,(s.supportCD||0)-interval);s.disturbance=Math.max(0,s.disturbance-.12);if(w.region.water)s.waterNutrients=clamp((Number.isFinite(s.waterNutrients)?s.waterNutrients:72)+.65*interval,0,100);for(let p of s.patches)p.amount=clamp(p.amount+p.regen*interval*(climate?.nutrient??1)*(1-s.disturbance*.006),0,p.capacity);
  // Preserve seven legacy encounter slots; expire dead wild actors. Drops have separate bounded storage.
  w.enemies=w.enemies.filter(e=>e.id<1000||!e.dead);syncSpecies(w,genetics);let fa=living(w).slice().sort((a,b)=>a.id-b.id);updateHomes(w,fa);let packs=planPacks(w,fa),resters=planRoutineRest(w,fa,climate,hooks.observeThreat),claims=planTerritoryClaims(w,fa,hooks.observeThreat),aid=planCommunityAid(w,fa,hooks.observeThreat),foodReports=[];
  for(let e of w.enemies){if(e.dead||!e.eco)continue;let a=e.eco;a.age+=interval;for(let k of ["hostile","birthCD","feedCD","adaptCD","giftCD"])a[k]=Math.max(0,(a[k]||0)-interval);for(let k of ["impact","energy"])a.pressure[k]=Math.max(0,a.pressure[k]-.22);adapt(w,e,genetics);if(a.role==="warden")continue;
   decayLearning(w,e);decaySignals(w,e);if(a.routine&&!routineStatus(w,e))delete a.routine;habitatAdapt(w,e,genetics);let p=profile(e.genome,a.role),niche=nicheProfile(w,e,genetics);a.reserve=Math.max(0,a.reserve-p.metabolism*habitatProfile(e.genome,w.region.id).metabolism*niche.metabolism*interval*(["hunt","packHunt"].includes(a.intent.kind)?1.45:a.intent.kind==="nightRest"?.76:1));if(a.reserve>=78&&a.hostile<=0&&w.clock-(e.lastWoundAt||0)>4&&hooks.repair?.(e,1.2*interval)>0)a.reserve=Math.max(0,a.reserve-.4*interval);if(a.reserve<=0){e.hp=Math.max(0,e.hp-2*interval);if(e.hp<=0){hooks.naturalDeath(e,"scarcity");continue;}}
   a.intent=choose(w,e,packs.get(e.id),climate,hooks.observeThreat,resters.get(e.id),claims,aid.get(e.id));let target=w.enemies.find(t=>t.id===a.intent.target&&!t.dead);
   if(a.intent.kind==="waterForage"){let b=w.region.water;if(b&&distance(e,a.intent)<38&&distance(e,b)<b.radius*.84){let amount=Math.min(s.waterNutrients,p.feeding*niche.feeding*interval*.55,(100-a.reserve)/2);s.waterNutrients-=amount;a.reserve=Math.min(100,a.reserve+amount*2);}}
   else if(a.intent.kind==="forage"){let patch=s.patches.find(p=>p.id===a.intent.target),node=w.matter.nodes.find(n=>n.id===patch?.id);if(patch&&node&&distance(e,node)<42){let amount=Math.min(p.feeding*niche.feeding*interval,patch.amount,(100-a.reserve)/2);patch.amount-=amount;a.reserve=Math.min(100,a.reserve+amount*2);learnFood(w,e,patch,amount);if(amount>=.5)foodReports.push({source:e,patch,amount,demonstrated:!!(routineStatus(w,e)?.established&&a.routine.patch===patch.id)});}}
   else if(a.intent.kind==="share"&&!a.intent.communityAid&&target&&distance(e,target)<44){let amount=Math.min(3*interval,Math.max(0,a.reserve-45),100-target.eco.reserve);a.reserve-=amount;target.eco.reserve+=amount;if(amount>.1&&s.ticks%8===0)event(s,"A symbiont shared nutrients with a nearby organism.");}
   else if(a.intent.kind==="care"&&target&&juvenile(target)&&distance(e,target)<48&&a.feedCD<=0){let amount=Math.min(5,Math.max(0,a.reserve-48),Math.max(0,65-target.eco.reserve));if(amount>.1){a.reserve-=amount;target.eco.reserve=Math.min(100,target.eco.reserve+amount);metric(s,"careTransfers");a.feedCD=1.5;hooks.effect(e.x,e.y,"ecoCare",.55,{tx:target.x,ty:target.y,altitude:e.altitude||0,targetAltitude:target.altitude||0,color:"#a8d8a6"});if(s.careTransfers%4===1)event(s,"A parent shared its reserves with a juvenile.");}}
   else if(["hunt","packHunt"].includes(a.intent.kind)&&target&&distance(e,target)<35&&a.feedCD<=0&&(!hooks.depthContact||hooks.depthContact(e,target))){let partner=a.intent.kind==="packHunt"?w.enemies.find(t=>t.id===a.intent.partner&&!t.dead&&packs.get(t.id)?.target===target.id&&distance(t,target)<62):null,coordinated=!!partner,protectedYoung=guarded(w,target),damage=p.attack*(1-resistance(target,"impact"))*(coordinated?.76:1)*(protectedYoung?.55:1);target.hp=Math.max(0,target.hp-damage);if(target.hp>0)hooks.wound?.(target,damage,{x:e.x,y:e.y,altitude:e.altitude||0,shape:"arc"});target.hit=.22;target.eco.hostile=Math.max(target.eco.hostile,2);a.reserve=Math.min(100,a.reserve+damage*.9);a.feedCD=coordinated?2.2:1.8;e.castAnim=.28;hooks.effect(e.x,e.y,coordinated?"ecoPack":"ecoHunt",.4,{tx:target.x,ty:target.y,altitude:e.altitude||0,targetAltitude:target.altitude||0,color:coordinated?"#efc38d":"#e9a879"});if(coordinated){metric(s,"packAssists");if(s.packAssists%6===1)event(s,"Two hunters coordinated an attack.");}if(protectedYoung)metric(s,"defenses");if(target.hp<=0){s.hunts++;a.reserve=Math.min(100,a.reserve+18);hooks.naturalDeath(target,"hunt");}}
   else if(a.intent.kind==="challenge"&&distance(e,w.p)<40&&a.feedCD<=0&&(!hooks.depthContact||hooks.depthContact(e,w.p))){hooks.hurtPlayer(p.attack*.55,{x:e.x,y:e.y,altitude:e.altitude||0,shape:"arc"});a.feedCD=2.2;e.castAnim=.28;hooks.effect(e.x,e.y,"enemyhit",.35,{r:36});}
  }
  // Apply aid after ordinary actions in the stable pre-tick plan; recheck both actors.
  for(let [id,to] of aid){
   let a=fa.find(e=>e.id===id),b=fa.find(e=>e.id===to);
   if(!a||!b||!a.eco.intent?.communityAid||a.eco.intent.target!==to||a.eco.feedCD>0||!communityPair(w,a,b,hooks.observeThreat)||["flee","challenge","hunt","packHunt","migrate"].includes(b.eco.intent?.kind))continue;
   let amount=Math.min(3,Math.max(0,a.eco.reserve-70),Math.max(0,42-b.eco.reserve));
   if(amount<=.1)continue;
   a.eco.reserve-=amount;b.eco.reserve+=amount;a.eco.feedCD=2;
   hooks.effect(a.x,a.y,"ecoCare",.55,{tx:b.x,ty:b.y,altitude:a.altitude||0,targetAltitude:b.altitude||0,color:"#a8d8a6"});
   metric(s,"communityTransfers");if(s.communityTransfers%4===1)event(s,"A learned community shared finite reserves.");
  }
  performTerritorialDisplays(w,fa,claims,hooks);
  offerCommunityPlayerAid(w,fa,hooks);
  deliverFoodReports(w,foodReports,hooks.observeThreat);
  if(s.ticks%4===0&&living(w).length<cap){for(let a of fa){if(a.dead)continue;let b=fa.find(b=>b.id>a.id&&!b.dead&&b.eco.role===a.eco.role&&waterResident(w,b)===waterResident(w,a)&&!kin(a,b)&&b.eco.birthCD<=0&&b.eco.reserve>=75&&b.eco.age>=18&&distance(a,b)<105);if(b&&birth(w,a,b,genetics))break;}}
  tickDynamics(w,genetics);
 }
 function moveActor(w,e,dt,move,movement=null,canSee=null){let a=e.eco;if(!a||a.role==="warden")return false;let i=a.intent;if(!i||!Number.isFinite(i.x)||!Number.isFinite(i.y)||i.kind==="companionStay")return true;let target=i.target===-1?w.p:w.enemies.find(t=>t.id===i.target&&!t.dead),point=target&&["hunt","challenge","share","follow","care","mate","companionFollow"].includes(i.kind)?target:i,dx=point.x-e.x,dy=point.y-e.y,d=Math.hypot(dx,dy);let stop=i.kind==="waterForage"?25:i.kind==="nightRest"?(i.socialRest?12:48):i.kind==="companionFollow"?52:["forage","migrate"].includes(i.kind)?30:["hunt","challenge","share","care","follow","mate"].includes(i.kind)?29:i.kind==="packHunt"?9:12;if(d>stop){let pace=(i.kind==="companionFollow"?(d>110?220:120):profile(e.genome,a.role).pace*nicheProfile(w,e).pace)*(i.kind==="flee"?1.4:i.kind==="packHunt"?1.04:i.kind==="nightRest"?.72:1)*(1-(e.slow||0))*(.94+.06*a.reserve/100)*(movement?movement(e):1),vx=dx/d,vy=dy/d;let blocker=w.region.obstacles.find(o=>w.coverHP?.[[o.x,o.y,o.r].join(":")]!==0&&distance(o,{x:e.x+vx*36,y:e.y+vy*36})<o.r+22);if(blocker){let ax=e.x-blocker.x,ay=e.y-blocker.y,ad=Math.hypot(ax,ay)||1,tx=-ay/ad,ty=ax/ad,sign=tx*vx+ty*vy>=0?1:-1;vx=tx*sign+ax/ad*.18;vy=ty*sign+ay/ad*.18;let mag=Math.hypot(vx,vy)||1;vx/=mag;vy/=mag;}if(i.communityCaution&&(!relationCaution(w,e,canSee)||vx*(e.x-w.p.x)+vy*(e.y-w.p.y)<-1e-6)){e.moving=false;return true;}if(i.socialAlarm&&activeCue(w,e,"alarm")){let threat=observedAlarmThreat(w,e,canSee)||activeCue(w,e,"alarm");if(vx*(e.x-threat.x)+vy*(e.y-threat.y)<-1e-6){e.moving=false;return true;}}e.dir=Math.atan2(vy,vx);move(w,e,e.x+vx*Math.min(pace*dt,d-stop),e.y+vy*Math.min(pace*dt,d-stop));e.moving=true;e.motionTime=(e.motionTime||0)+dt;}return true;}
 function feed(w,e,canSee=null){let s=w.ecology;if(!s||!e||e.dead||e.eco?.role==="warden"||!e.eco||distance(w.p,e)>90||Math.abs((w.p.altitude||0)-(e.altitude||0))>24||w.p.energy<12)return false;let a=e.eco;if((a.giftCD||0)>0)return false;a.giftCD=1.2;w.p.energy-=12;let before=a.reserve;a.reserve=Math.min(100,a.reserve+18);observeCommunityAction(w,e,"gift",a.reserve-before,canSee);a.trust=Math.min(1,round(a.trust+.38));a.hostile=0;let l=learningOf(w,e);l.gifts=Math.min(1000000,l.gifts+1);l.fear=Math.max(0,l.fear-20);if(l.danger){l.danger.strength=Math.max(0,l.danger.strength-12);if(!l.danger.strength)l.danger=null;}s.symbioses++;s.disturbance=Math.max(0,s.disturbance-1.5);event(s,"Energy offered to a "+labels[a.role].toLowerCase()+". Trust "+Math.round(a.trust*100)+"%.");return true;}
 function nearby(w){return living(w).filter(e=>distance(w.p,e)<90&&Math.abs((w.p.altitude||0)-(e.altitude||0))<=24).sort((a,b)=>distance(w.p,a)-distance(w.p,b)||a.id-b.id)[0]||null;}
 function canTravel(w){let e=companion(w);return !!(e&&w.ecology.companionMode==="follow"&&distance(w.p,e)<=130&&e.eco.reserve>=20);}
 function travel(old,next){let a=companion(old),s=next.ecology;if(!a||!s||!canTravel(old)||living(next).length>=cap)return false;
  let pos=null;for(let i=0;i<32&&!pos;i++){let ang=i*2.399963,rr=76+Math.floor(i/8)*10,x=Math.round(next.p.x+Math.cos(ang)*rr),y=Math.round(next.p.y+Math.sin(ang)*rr);if(safe(next,x,y))pos={x,y};}if(!pos)return false;
  let e=clone(a),priorId=e.id;e.id=s.nextId++;e.x=pos.x;e.y=pos.y;e.cd=e.wind=e.hit=e.castAnim=e.stagger=e.slow=e.slowTime=e.shield=e.shieldTime=0;e.queued=e.bioPlan=e.evadePlan=null;e.moving=false;e.motionTime=0;e.dir=0;e.eco.travelOrigin=a.eco.travelOrigin||old.region.id+":"+priorId;delete e.eco.arrivalTick;delete e.eco.signals;delete e.eco.routine;delete e.eco.communityRelation;if(e.eco.learning){e.eco.learning.danger=null;e.eco.learning.food=null;}delete e.eco.waterHome;e.altitude=0;e.waterborne=false;e.verticalSpeed=0;e.eco.parents=[];e.eco.homePatch=null;e.eco.migrationTarget=null;e.eco.moveCD=0;e.eco.habitatStages=0;e.eco.habitatExposure=0;e.eco.reserve=Math.max(0,e.eco.reserve-8);e.eco.hostile=0;e.eco.intent={kind:"companionFollow",target:-1,x:next.p.x,y:next.p.y};next.enemies.push(e);let record=registerIndividual(next,e);record.region=next.region.id;record.state="present";record.cause=null;record.lastAt=next.clock;s.companionId=e.id;s.companionMode="follow";s.supportCD=old.ecology.supportCD||0;event(s,"Your companion crossed into "+next.region.name+".");return true;
 }
 function carry(old,next){if(!old.ecology||!next.ecology)return;let d=old.ecology.disturbance;next.ecology.disturbance=clamp(8+d*.22+(old.outcome==="conquered"?8:-4),0,45);let mult=old.outcome==="restored"?1.10:.92;for(let p of next.ecology.patches)p.amount=Math.min(p.capacity,p.amount*mult);event(next.ecology,old.outcome==="restored"?"A restored region supports the next habitat.":"Disturbance from the previous region leaves a small regional imprint.");carrySpecies(old,next);}
 function validate(w){let s=w.ecology;return !!(s?.version===1&&Number.isInteger(s.rng)&&s.rng>=0&&s.rng<=4294967295&&Number.isInteger(s.habitatAdaptations??0)&&(s.habitatAdaptations??0)>=0&&Number.isInteger(s.nextId)&&s.nextId>=1000&&Number.isInteger(s.ticks)&&s.ticks>=0&&Number.isFinite(s.accumulator)&&s.accumulator>=0&&s.accumulator<interval+.001&&Number.isFinite(s.disturbance)&&s.disturbance>=0&&s.disturbance<=100&&["births","naturalDeaths","playerDeaths","hunts","adaptations","symbioses","harvests","reactions"].every(k=>Number.isInteger(s[k])&&s[k]>=0)&&Array.isArray(s.events)&&s.events.length<=10&&s.events.every(e=>typeof e.message==="string"&&Number.isFinite(e.tick))&&Array.isArray(s.patches)&&s.patches.length===w.matter.nodes.length&&new Set(s.patches.map(p=>p.id)).size===s.patches.length&&s.patches.every(p=>w.matter.nodes.some(n=>n.id===p.id)&&[p.amount,p.capacity,p.regen].every(Number.isFinite)&&p.capacity>0&&p.amount>=0&&p.amount<=p.capacity+.001&&p.regen>=0)&&w.enemies.length<=7+cap+2&&new Set(w.enemies.map(e=>e.id)).size===w.enemies.length&&w.enemies.every(e=>e.boss||e.eco&&["warden",...roles].includes(e.eco.role)&&["age","reserve","trust","hostile","birthCD","feedCD","adaptCD"].every(k=>Number.isFinite(e.eco[k])&&e.eco[k]>=0)&&e.eco.reserve<=100&&e.eco.trust<=1&&Number.isInteger(e.eco.habitatStages??0)&&(e.eco.habitatStages??0)>=0&&(e.eco.habitatStages??0)<=3&&Number.isFinite(e.eco.habitatExposure??0)&&(e.eco.habitatExposure??0)>=0&&(e.eco.habitatExposure??0)<=20&&["impact","energy"].every(k=>Number.isFinite(e.eco.pressure?.[k])&&e.eco.pressure[k]>=0&&e.eco.pressure[k]<=100&&Number.isFinite(e.eco.resistance?.[k])&&e.eco.resistance[k]>=0&&e.eco.resistance[k]<=.20))&&(s.waterNutrients===undefined||Number.isFinite(s.waterNutrients)&&s.waterNutrients>=0&&s.waterNutrients<=100)&&w.enemies.every(e=>e.eco?.waterHome===undefined||typeof e.eco.waterHome==="string"&&/^(lumen|glasswater):basin$/.test(e.eco.waterHome))&&s.nextId>Math.max(999,...w.enemies.map(e=>e.id))&&validSocial(w)&&validDynamics(w)&&validSpecies(w)&&validLearning(w)&&validSignals(w)&&validRoutines(w)&&validRelations(w));}
 return {cap,roles,labels,initSpecies,individualKey,speciesSummary,speciesDetail,learningStatus,signalStatus,routineStatus,relationStatus,relationEvidence,relationGroups,lineageCatalog,morphType,morphVector,nicheProfile,warmMorphs,initDynamics,dynamicsStatus,populationReading,foodWebStatus,recoveryEpisode,refreshDynamicsBaseline,waterResident,roleOf,profile,habitatProfile,habitatAdapt,territory,society,juvenile,guarded,planPacks,companion,bondable,bond,commandCompanion,spendSupport,companionState,canTravel,travel,create,tick,moveActor,summary,death,onHit,resistance,harvest,react,nearby,feed,carry,validate,birth,living,adapt};
}
if(typeof module==="object"&&module.exports)module.exports=makeEcologyDNA;else globalThis.DNAEcology=makeEcologyDNA();
