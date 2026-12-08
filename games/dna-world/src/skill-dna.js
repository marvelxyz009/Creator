/* Shared Skill DNA grammar. Deterministic, budgeted, no per-species ability recipes. */
function makeOrganCompiler(coreNames){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=v=>Math.round(v*100)/100;
 const organs=[
 {id:"bite",name:"Predatory Bite",shape:"arc",organ:"head",base:68,width:30,angle:.62,cost:16,cd:4.0,wind:.21,channel:"impact",color:"#e5ae82",status:"wound",desc:"Close-range bite; wounds the target with two delayed ticks."},
 {id:"claw",name:"Rending Limb",shape:"arc",organ:"claw",base:91,width:36,angle:.96,cost:18,cd:4.5,wind:.23,channel:"impact",color:"#e8cb8b",status:"push",desc:"Sweep an extended limb across several targets, pushing light bodies."},
 {id:"tail",name:"Axial Surge",shape:"beam",organ:"tail",base:145,width:44,angle:.48,cost:20,cd:4.7,wind:.30,channel:"impact",color:"#79cfed",status:"push",field:"wake",desc:"A forward wave from the axial body; leaves a slowing wake."},
 {id:"wing",name:"Wing Tempest",shape:"arc",organ:"wing",base:146,width:58,angle:1.04,cost:20,cd:5.2,wind:.34,channel:"impact",color:"#b4e5ee",status:"push",field:"wake",desc:"Wide wing gust that displaces light bodies and leaves a wind field."},
 {id:"root",name:"Root Constriction",shape:"radial",organ:"root",base:103,width:50,angle:3.14,cost:22,cd:5.8,wind:.36,channel:"impact",color:"#a5df84",status:"slow",field:"entangle",desc:"Living roots slow nearby enemies and leave a temporary restraining field."},
 {id:"tentacle",name:"Tendril Grasp",shape:"chain",organ:"tentacle",base:125,width:40,angle:1.15,cost:20,cd:5.4,wind:.30,channel:"impact",color:"#c2a0ec",status:"pull",desc:"Tendrils reach multiple nearby organisms and draw light bodies toward the caster."},
 {id:"shell",name:"Carapace Resonance",shape:"radial",organ:"core",base:90,width:40,angle:3.14,cost:19,cd:5.8,wind:.30,channel:"impact",color:"#dfbe82",status:"ward",field:"debris",desc:"Release a crushing shell pulse, gain a short ward, and create a debris field."},
 {id:"colony",name:"Collective Pulse",shape:"chain",organ:"core",base:139,width:42,angle:1.15,cost:21,cd:5.6,wind:.28,channel:"energy",color:"#e1a1d2",status:"echo",desc:"Linked organisms send a pulse that repeats a fraction of its damage."},
 {id:"core",name:"Vital Flux",shape:"radial",organ:"core",base:83,width:36,angle:3.14,cost:18,cd:5.4,wind:.24,channel:"energy",color:"#9ae8b6",status:"heal",field:"bloom",desc:"Core pulse restores some vitality and leaves a small restorative field."}
 ];
 function compile(g,m={}){
  let [e,f,t,s,u,r,me]=g.genes.map(v=>clamp(Number(v)||0,0,100)/100),trait=k=>clamp(Number(m[k])||0,0,1);
  let score={bite:trait("jaw")>=.48?trait("jaw")*1.12+f*.08:0,claw:trait("claw")>=.45?trait("claw")*1.10+f*.08:0,tail:trait("tail")>=.55?trait("tail")*.57+trait("fin")*.42+trait("bend")*.18:0,wing:trait("wing")>=.45?trait("wing")*1.36:0,root:trait("branch")>=.45?trait("branch")*1.40:0,tentacle:trait("tentacle")>=.45?trait("tentacle")*1.28+trait("spread")*.07:0,shell:trait("shell")>=.55?trait("shell")*.83+trait("mineral")*.39+s*.05:0,colony:trait("cluster")>=.45?trait("cluster")*1.40:0,core:.40+e*.08+u*.08};
  const ranked=Object.keys(score).sort((a,b)=>score[b]-score[a]),primary=ranked[0];
  function build(id){const d=organs.find(a=>a.id===id);
  let damage=round(17+e*11+f*6+(id==="bite"?5:id==="shell"?1:0)),range=round(d.base*(.90+.20*f)),cost=round(d.cost+e*3),cooldown=round(d.cd-t*.58),maxTargets=id==="bite"?1:d.shape==="chain"?3:d.shape==="beam"?3:4;
  return {version:1,...d,damage,range,cost,cooldown,maxTargets,halfAngle:d.angle,width:d.width,jump:round(75+r*35),strength:round(.30+.35*u),provenance:coreNames.map((name,i)=>({name,weight:Math.round(g.genes[i])})).sort((a,b)=>b.weight-a.weight).slice(0,3)};}
  const k=build(primary),secondary=ranked.find(id=>id!==primary&&id!=="core"&&score[id]>=.48&&score[id]>=score[primary]*.55);
  if(g.lineage?.generation>0&&secondary){k.linked=build(secondary);k.cost=round(Math.min(26,k.cost+3));k.cooldown=round(Math.min(7,k.cooldown+.45));k.desc+=" Linked: "+k.linked.name+" (35% power; no additional field).";}
  return k;
 }
 function validate(k){return !!(k&&organs.some(d=>d.id===k.id&&d.organ===k.organ&&d.shape===k.shape)&&Number.isFinite(k.damage)&&k.damage>=15&&k.damage<=42&&Number.isFinite(k.range)&&k.range>40&&k.range<=180&&k.cost>=16&&k.cost<=26&&k.cooldown>=3&&k.cooldown<=7&&k.wind>=.20&&k.wind<=.40&&Number.isInteger(k.maxTargets)&&k.maxTargets>0&&k.maxTargets<=4&&(!k.linked||(k.linked!==k&&!k.linked.linked&&k.linked.id!==k.id&&validate(k.linked))));}
 return {compile,validate,organs};
}
// Creature mastery: functional morphology prototypes, never a frame-ID dispatch.
// Distances use only expressed anatomy. Hybrid traits can cross the same decision boundaries.
function makeMasteryCompiler(){
 const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),round=v=>Math.round(v*100)/100;
 const keys=["legs","fin","shell","tail","jaw","claw","spread","elongation","crest","bend","wing","tentacle","branch","cluster","mineral"];
 const weights=[1.2,1.3,1.1,.85,1.2,1.15,.75,1.05,.65,.85,1.8,1.6,1.8,1.8,1.7];
 const rows=[
 ["rend","Ravenous Rend","arc","head","bite",76,38, .54,1,25,22,5.8,.30,"#e9a27c","any","A precise bite exploits a weakened target; restores vitality only from a successful weakened-target strike.",[4,.08,.39,.78,.86,.20,.25,.38,.67,.12,0,0,0,0,0]],
 ["coil","Serpent Coil","beam","axial","tail",116,32,.55,1,17,24,6.3,.34,"#73d9db","any","Lock one target in a two-pulse constriction. Escape its range or line of sight to break the coil.",[0,.93,.25,.94,.50,.10,.46,.96,.87,.90,0,0,0,0,0]],
 ["bastion","Carapace Retort","self","core","shell",82,0,3.14,1,18,24,7,.36,"#e5c78c","any","Brace for the next direct strike; reduce its damage and counter an attacker in close range.",[6,.13,.96,.16,.18,.95,.91,.18,.49,.24,0,0,0,0,0]],
 ["sever","Tendon Sever","arc","appendages","claw",91,26,.62,1,22,22,6,.32,"#e9e3b3","any","An anatomically precise strike damages the target's appendages, weakening movement and organ use.",[2,.08,.54,.12,.22,.56,.43,.32,.60,.25,.04,.06,.02,.03,.15]],
 ["gale","Gale Vector","arc","appendages","wing",137,54,.88,3,20,26,6.2,.38,"#b4e7ff","any","A broad wing-driven shock displaces enemies. Airborne delivery increases the impulse.",[2,.48,.38,.56,.72,.44,.44,.46,.64,.22,.97,.02,.03,.01,.08]],
 ["torpedo","Pressure Lance","beam","axial","tail",166,36,.45,2,26,27,6.5,.36,"#69c9f2","any","Pierce up to two targets; submerged delivery gains range and slows prey while recovering a little oxygen.",[0,.96,.45,.96,.63,.14,.54,.72,.48,.65,.07,.12,.01,.02,.14]],
 ["grove","Root Sanctuary","self","appendages","root",76,0,3.14,1,0,26,8.2,.45,"#a8e18f","ground","Plant a stationary restorative grove; recover vitality and anatomy inside it while nearby enemies are slowed.",[4,.13,.48,.24,.15,.36,.76,.26,.82,.52,.10,.18,.96,.12,.12]],
 ["fracture","Faultline Break","beam","core","shell",156,48,.5,2,30,29,7,.48,"#e4af76","ground","Ground shock fractures cover and strikes enemies along the line; heavy mineral bodies channel the impact.",[2,.05,.96,.10,.15,.70,.83,.24,.42,.08,.01,.03,.08,.08,.98]],
 ["veil","Refraction Shroud","self","core","core",0,0,3.14,1,0,22,6.8,.22,"#c5b1ff","any","A brief refractive membrane absorbs most of one direct hit and restores energy on contact; no damage immunity.",[0,.35,.25,.66,.05,.05,.30,.48,.82,.76,.32,.67,.02,.08,.34]],
 ["snare","Tendril Anchor","chain","appendages","tentacle",134,40,1.15,1,19,25,6.5,.38,"#d2a5ee","any","Anchor one target with three timed pulls. Distance, cover and organ injury can break the tether.",[0,.50,.55,.10,.17,.22,.87,.15,.48,.83,.04,.98,.08,.03,.11]],
 ["recoil","Elastic Rebound","self","core","core",92,0,3.14,3,0,25,7,.28,"#a0eed4","any","Compress to absorb part of incoming damage for a short interval, then release a bounded radial counterburst.",[0,.12,.15,.41,.08,.04,.94,.15,.12,.92,.02,.34,.10,.18,.09]],
 ["chorus","Harmonic Cascade","chain","core","core",154,38,1.15,3,23,27,6.8,.37,"#f0aed9","any","Chain a resonant strike across up to three organisms; multi-target contact leaves a timed echo on each survivor.",[0,.31,.62,.14,.08,.15,.72,.24,.64,.42,.09,.23,.12,.98,.58]]
 ];
 const profiles=Object.freeze(rows.map(([id,name,shape,part,organ,range,width,halfAngle,maxTargets,damage,cost,cooldown,wind,color,habitat,desc,prototype])=>Object.freeze({id,name,shape,part,organ,range,width,halfAngle,maxTargets,damage,cost,cooldown,wind,color,habitat,desc,prototype:Object.freeze(prototype)})));
 function expression(m={},p){let d=0,total=0;for(let i=0;i<keys.length;i++){let v=keys[i]==="legs"?cl((Number(m[keys[i]])||0)/6):cl(Number(m[keys[i]])||0),q=keys[i]==="legs"?p.prototype[i]/6:p.prototype[i];d+=weights[i]*(v-q)**2;total+=weights[i];}return 1-Math.sqrt(d/total);}
 function compile(g,m={}){let ranked=profiles.map(p=>({p,affinity:expression(m,p)})).sort((a,b)=>b.affinity-a.affinity||a.p.id.localeCompare(b.p.id)),best=ranked[0],next=ranked[1],p=best.p,[e,f,t,s,u,r,me]=g.genes.map(v=>cl((Number(v)||0)/100)),blend=g.lineage?.generation>0&&best.affinity-next.affinity<.12?next.p.id:null,eff=cl((best.affinity-.58)/.42,0,1);let {prototype,...base}=p;
  // Close secondary expression improves efficiency, never grants a second full technique.
  let affinity=round(best.affinity),secondary=blend?Object.freeze({id:blend,name:next.p.name,affinity:round(next.affinity),costReduction:2}):null;
  return Object.freeze({...base,version:1,affinity,secondary,damage:p.damage?round(p.damage*(.88+.22*e+.10*eff)):0,range:round(p.range*(.93+.12*f)),cost:round(p.cost+(1-eff)*2-(secondary?2:0)),cooldown:round(p.cooldown-.40*t),wind:round(p.wind*(1.04-.08*t)),jump:round(78+24*r),power:round(.85+.2*eff)});
 }
 function validate(k){let p=profiles.find(q=>q.id===k?.id);return !!(p&&k.version===1&&k.shape===p.shape&&k.part===p.part&&k.organ===p.organ&&k.habitat===p.habitat&&Number.isFinite(k.affinity)&&k.affinity>=0&&k.affinity<=1&&k.range>=0&&k.range<=180&&k.damage>=0&&k.damage<=42&&k.cost>=18&&k.cost<=32&&k.cooldown>=5&&k.cooldown<=9&&k.wind>=.20&&k.wind<=.52&&Number.isInteger(k.maxTargets)&&k.maxTargets===p.maxTargets&&k.power>=.85&&k.power<=1.05&&(!k.secondary||profiles.some(q=>q.id===k.secondary.id&&q.id!==k.id)&&k.secondary.costReduction===2));}
 return {profiles,compile,validate,expression};
}
function makeSkillDNA(){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),round=x=>Math.round(x*100)/100;
 const coreNames=["Energy","Form","Time","Stability","Mutation","Relation","Memory"];
 const organDNA=makeOrganCompiler(coreNames);
 const shapeNames={arc:"Crescent",beam:"Lance",radial:"Nova",chain:"Weave",self:"Aegis"};
 const names={damage:"Rend",shield:"Ward",slow:"Still",echo:"Echo",heal:"Bloom",push:"Surge"};
 const opBudget={damage:3,shield:2,slow:2,echo:2,heal:2,push:1};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function compile(g,m={},slot="Q"){
  let v=coreNames.map((_,i)=>clamp(Number(g.genes?.[i])||0,0,100)/100);
  let [e,f,t,s,u,r,me]=v;let trait=k=>clamp(Number(m[k])||0,0,1);
  let scores=slot==="R"?{arc:f*.45+trait("claw")*.22,beam:e*.36+t*.28+trait("fin")*.16,radial:u*.50+trait("tentacle")*.23,chain:r*.60+trait("cluster")*.24,self:s*.78+trait("shell")*.25}:{arc:f*.62+trait("claw")*.24,beam:e*.48+t*.24+trait("fin")*.19+trait("elongation")*.09,radial:u*.47+e*.21+trait("tentacle")*.18,chain:r*.67+trait("cluster")*.23,self:-1};
  let shape=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])[0];
  let budget=slot==="Q"?6:7;
  let ops=shape==="self"?[]:[{kind:"damage",value:round((slot==="Q"?20:26)+e*(slot==="Q"?25:31))}];let used=ops.length?3:0;
  let candidates=[{kind:"shield",score:s*.8+trait("shell")*.13,value:round(12+s*22),duration:round(2+s*2)},{kind:"slow",score:t*.86,value:round(.22+t*.25),duration:round(1.4+t*1.6)},{kind:"echo",score:me*.91,value:round(.23+me*.23),delay:round(.85-t*.32)},{kind:"heal",score:u*.67+trait("branch")*.16,value:round(6+u*12)},{kind:"push",score:f*.65+e*.15,value:round(25+f*32)}];
  if(slot==="R"){for(let c of candidates)if(c.kind==="shield"||c.kind==="heal")c.score+=.18;}
  if(shape==="self"){candidates.sort((a,b)=>b.score-a.score);candidates=candidates.filter(c=>c.kind==="shield"||c.kind==="heal");}
  else candidates.sort((a,b)=>b.score-a.score);
  for(let c of candidates){if(ops.length>=3||used+opBudget[c.kind]>budget||c.score<.33)continue;let {score,...op}=c;ops.push(op);used+=opBudget[c.kind];}
  if(!ops.length){ops.push({kind:"shield",value:14,duration:2});used=2;}
  let range=round(shape==="arc"?85+f*48:shape==="beam"?165+f*100:shape==="radial"?88+f*56:shape==="chain"?136+r*72:0);
  let maxTargets=shape==="chain"?Math.min(4,2+Math.floor(r*3)):shape==="self"?0:shape==="beam"?3:4;
  let main=ops.find(o=>o.kind!=="damage")||ops[0];
  let cost=round(14+used*2.4+e*6+(slot==="R"?5:0));
  return {version:1,slot,name:shapeNames[shape]+" "+names[main.kind],shape,range,halfAngle:round(.66+f*.37),width:round(23+f*19),jump:round(86+r*50),maxTargets,cost,cooldown:round((slot==="Q"?3.7:6.1)-t*(slot==="Q"?1.1:1.45)+used*.1),budget,used,ops,provenance:coreNames.map((name,i)=>({name,weight:Math.round(v[i]*100)})).sort((a,b)=>b.weight-a.weight).slice(0,3)};
 }
 // Visual expressions use the same immutable genome and actual compiled operators.
 const coreVisual={
  Energy:{color:"#63e9ff",accent:"#d7fbff",glyph:"plasma"},
  Form:{color:"#ffc781",accent:"#fff1ce",glyph:"shards"},
  Time:{color:"#a8c6ff",accent:"#e9f1ff",glyph:"clock"},
  Stability:{color:"#e8ca78",accent:"#fff1c4",glyph:"lattice"},
  Mutation:{color:"#83e6a1",accent:"#d6ffd4",glyph:"tendril"},
  Relation:{color:"#ed9fc8",accent:"#ffe2f0",glyph:"weave"},
  Memory:{color:"#ad91f4",accent:"#eee0ff",glyph:"echo"}
 };
 function visualSignature(k,g,colors={}){
  let primary=coreVisual[k.provenance?.[0]?.name]?k.provenance[0].name:coreNames[0],secondary=coreVisual[k.provenance?.[1]?.name]?k.provenance[1].name:primary,a=coreVisual[primary],b=coreVisual[secondary],hex=c=>/^#[0-9a-f]{6}$/i.test(c||"")?c:a.color,blend=(x,y,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(x.slice(i,i+2),16)*(1-t)+parseInt(y.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
  let seed=(Math.imul(g.seed>>>0,1664525)^Math.imul(k.slot==="R"?2:1,1013904223)^Math.imul(g.genes.reduce((s,v,i)=>s+v*(i+1),0),2654435761))>>>0;
  return {version:1,primary,secondary,glyph:a.glyph,color:blend(a.color,hex(colors.glow),.28),accent:a.accent,secondaryColor:blend(b.color,hex(colors.accent),.16),seed,power:round(.7+(k.provenance?.[0]?.weight||50)*.006),operators:k.ops.map(o=>o.kind)};
 }
 function validate(k){return !!(k&&["arc","beam","radial","chain","self"].includes(k.shape)&&k.used<=k.budget&&k.ops?.length>0&&k.ops.length<=3&&k.ops.every(o=>Object.hasOwn(opBudget,o.kind)&&Number.isFinite(o.value)&&o.value>=0)&&k.ops.reduce((s,o)=>s+opBudget[o.kind],0)===k.used&&Number.isFinite(k.range)&&k.range>=0&&k.range<=300&&k.maxTargets>=0&&k.maxTargets<=4&&k.cost>0&&k.cost<=70&&k.cooldown>0);}
 function targets(k,origin,aim,entities){
  if(k.shape==="self")return [];
  let a=Math.atan2(aim.y-origin.y,aim.x-origin.x),ux=Math.cos(a),uy=Math.sin(a);
  let live=entities.filter(x=>!x.dead&&x.hp>0).slice().sort((x,y)=>dist(x,origin)-dist(y,origin)||x.id-y.id);
  if(k.shape==="chain"){let first=live.filter(x=>dist(x,origin)<=k.range&&Math.abs(wrap(Math.atan2(x.y-origin.y,x.x-origin.x)-a))<=1.15).sort((x,y)=>dist(x,aim)-dist(y,aim)||x.id-y.id)[0];if(!first)return [];let selected=[first];while(selected.length<k.maxTargets){let prev=selected[selected.length-1],next=live.filter(x=>!selected.includes(x)&&dist(prev,x)<=k.jump).sort((x,y)=>dist(x,prev)-dist(y,prev)||x.id-y.id)[0];if(!next)break;selected.push(next);}return selected;}
  return live.filter(x=>{let dx=x.x-origin.x,dy=x.y-origin.y,d=Math.hypot(dx,dy);if(k.shape==="radial")return d<=k.range;if(k.shape==="beam"){let along=dx*ux+dy*uy;return along>=0&&along<=k.range&&Math.abs(dx*uy-dy*ux)<=k.width*.5;}return d<=k.range&&Math.abs(wrap(Math.atan2(dy,dx)-a))<=k.halfAngle;}).slice(0,k.maxTargets);
 }
 // Each operator receives a bounded context. Follow-up echo does not re-enter this dispatcher.
 const handlers={
  damage:(op,c)=>c.selected.forEach((target,i)=>c.damage(target,op.value*(c.skill.shape==="chain"?Math.pow(.78,i):1))),
  shield:(op,c)=>c.shield(op.value,op.duration),
  slow:(op,c)=>c.selected.forEach(t=>c.slow(t,op.value,op.duration)),
  echo:(op,c)=>{let d=c.skill.ops.find(x=>x.kind==="damage");if(d)c.selected.forEach((t,i)=>c.echo(t,d.value*op.value*(c.skill.shape==="chain"?Math.pow(.78,i):1),op.delay));},
  heal:(op,c)=>c.heal(op.value),
  push:(op,c)=>c.selected.forEach(t=>c.push(t,op.value))
 };
 function execute(skill,context){if(!validate(skill))throw Error("Invalid skill budget");for(let op of skill.ops)handlers[op.kind](op,{...context,skill});}
 function describe(k){return k.ops.map(o=>o.kind==="damage"?Math.round(o.value)+" damage"+(k.shape==="chain"?" (−22% each jump)":""):o.kind==="shield"?Math.round(o.value)+" shield / "+o.duration+"s":o.kind==="slow"?Math.round(o.value*100)+"% slow / "+o.duration+"s":o.kind==="echo"?Math.round(o.value*100)+"% delayed damage":o.kind==="heal"?Math.round(o.value)+" vitality restored":Math.round(o.value)+" knockback").join(" · ");}
 return {compile,validate,targets,execute,describe,visualSignature,coreVisual,coreNames,opBudget,organDNA,masteryDNA:makeMasteryCompiler()};
}
if(typeof module==="object"&&module.exports)module.exports=makeSkillDNA;else globalThis.DNASkills=makeSkillDNA();
