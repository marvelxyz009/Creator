const fs=require('node:fs'),path=require('node:path');const scope={};const doc={createElement:()=>({getContext:()=>({})})};new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
function testWorld(V,S,M,W,mk){
 let n=0;const ok=(x,msg)=>{if(!x)throw Error(msg);n++};let E=mk(V,S,M,W);
 let w=E.create(42,0);ok(w.region.id==="lumen"&&w.matter.nodes.length===10,"region init");ok(w.p.x===w.region.spawn.x&&w.relays[0].x===w.region.relays[0].x,"dynamic positions");
 function solve(w){let p=w.p;w.enemies.forEach((e,i)=>{if(!e.boss){e.x=1350;e.y=80+i*40;}});for(let rule of w.region.required){let node=w.matter.nodes.find(n=>n.material.family===W.familyForRule[rule]);p.x=node.x-40;p.y=node.y;E.switchWeapon(w,W.ruleAction[rule]);for(let i=0;i<8&&!w.matter.evidence[rule]?.confirmed;i++){p.attack=0;E.strike(w,node.x,node.y);M.tick(w.matter,Math.max(.5,node.cooldown+.1));}ok(w.matter.evidence[rule]?.confirmed,"actual weapon verifies "+rule);}for(let r of w.relays){p.x=r.x;p.y=r.y;p.energy=100;ok(E.interact(w)&&!r.active,"sever relay");}ok(E.knowledgeReady(w),"restoration unlocked");p.x=w.region.sanctuary.x;p.y=w.region.sanctuary.y;ok(E.interact(w)&&w.status==="victory"&&w.outcome==="restored"&&!w.enemies[6].dead,"guardian spared");}
 w.p.x=w.region.sanctuary.x;w.p.y=w.region.sanctuary.y;ok(!E.interact(w)&&w.status==="playing","cannot bypass");
 solve(w);let oldGenome=JSON.stringify(w.p.genome),oldWeapons=JSON.stringify(w.p.weapons),history=w.history.length;let w2=E.advance(w);ok(w2.region.id==="glasswater"&&w2.history.length===history,"next region");ok(JSON.stringify(w2.p.genome)===oldGenome&&JSON.stringify(w2.p.weapons)===oldWeapons&&w2.discoveries.includes("growth"),"carry genome weapons knowledge");ok(Object.keys(w2.matter.evidence).length===0,"local evidence reset");solve(w2);let w3=E.advance(w2);ok(w3.region.id==="stilldunes","third region");solve(w3);ok(E.advance(w3)===null&&w3.history.length===3,"campaign ends");
 let conquered=E.create(55,0,"adaptive","glasswater");for(let r of conquered.relays){conquered.p.x=r.x;conquered.p.y=r.y;conquered.p.energy=100;E.interact(conquered);}E.hit(conquered,conquered.enemies[6],9999);ok(conquered.outcome==="conquered"&&conquered.history[0].route==="conquered","combat route");
 let save=E.restore(E.serialize(w3));ok(save&&save.region.id==="stilldunes"&&save.history.length===3,"save campaign");let prior=mk(V,S,M,null).create(17,0);prior.matter.nodes[0].sampled=true;let migrated=E.restore(JSON.stringify(prior));ok(migrated&&migrated.region.legacy&&migrated.matter.nodes[0].sampled&&migrated.matter.nodes.length>8,"legacy migration");
 let chain=E.create(43,0);let c=chain.matter.nodes[0],d=chain.matter.nodes[1];c.material=M.material(5,"converter");d.material=M.material(6,"lattice");c.x=300;c.y=300;d.x=410;d.y=300;chain.p.x=260;chain.p.y=300;E.switchWeapon(chain,1);chain.p.attack=0;E.strike(chain,300,300);ok(chain.matter.evidence.conversion?.count===1&&chain.matter.evidence.conductance?.count===1,"conversion triggers neighboring law");ok(chain.effects.some(f=>f.kind==="matterLink"),"transfer event");
 let st=E.create(11,0);let node=st.matter.nodes[0];node.material=M.material(8,"inertia");st.p.x=node.x-40;st.p.y=node.y;E.switchWeapon(st,1);st.p.attack=0;E.strike(st,node.x,node.y);ok(node.fieldKind==="drag","drag field");E.step(st,{},1/60);ok(st.p.slow>0,"drag affects movement");
 // DW-15: verified experiments, not birth stats, fill the seven-principle journal.
 let journey=E.create(42,0);
 ok(E.coreStudy(journey).count===0&&E.coreStudy(journey).cores.every(c=>!c.known),'birth DNA not knowledge');
 function verifyRule(state,id){let p=state.p,node=state.matter.nodes.find(n=>n.material.family===W.familyForRule[id]);ok(!!node,'local material '+id);
  let q=[{x:node.x-40,y:node.y},{x:node.x+40,y:node.y},{x:node.x,y:node.y-40},{x:node.x,y:node.y+40}].find(a=>E.clearShot(state,a,node));ok(!!q,'accessible stimulus '+id);p.x=q.x;p.y=q.y;p.energy=100;E.switchWeapon(state,W.ruleAction[id]);for(let i=0;i<8&&!state.matter.evidence[id]?.confirmed;i++){p.attack=0;E.strike(state,node.x,node.y);M.tick(state.matter,Math.max(.5,node.cooldown+.1));}ok(state.discoveries.includes(id),'actual confirmed '+id);}
 function finishCoreRegion(state){for(let r of state.relays)if(r.active){state.p.x=r.x;state.p.y=r.y;state.p.energy=100;ok(E.interact(state),'core route relay');}state.p.x=state.region.sanctuary.x;state.p.y=state.region.sanctuary.y;ok(E.interact(state)&&state.status==='victory','core route restored');}
 // Actual observed and compared linked damage.
 let target=journey.enemies[0];E.hit(journey,target,10);ok(!E.coreStudy(journey).cores.find(c=>c.name==='Relation').known,'single observed link insufficient');journey.p.x=journey.relays[0].x;journey.p.y=journey.relays[0].y;journey.p.energy=100;ok(E.interact(journey),'sever link for comparison');E.hit(journey,target,3);ok(E.coreStudy(journey).cores.find(c=>c.name==='Relation').known,'relation verified');
 function quiet(state){state.enemies.forEach((e,i)=>{e.x=1350;e.y=70+i*35;});}
 quiet(journey);
 let lattice=journey.matter.nodes.find(n=>n.material.family==='lattice');journey.p.x=lattice.x-40;journey.p.y=lattice.y;E.switchWeapon(journey,3);journey.p.attack=0;E.strike(journey,lattice.x,lattice.y);ok(!E.coreStudy(journey).cores.find(c=>c.name==='Energy').known,'single observed law insufficient');M.tick(journey.matter,3);
 for(let id of ['conductance','growth','catalysis'])verifyRule(journey,id);
 ok(E.coreStudy(journey).count===3,'three distinct core principles, no double count');finishCoreRegion(journey);journey=E.advance(journey);quiet(journey);
 ok(E.coreStudy(journey).count===3&&Object.keys(journey.matter.evidence).length===0,'knowledge carries, local evidence does not');
 for(let id of ['imprint','capacitor','stasis'])verifyRule(journey,id);
 ok(E.coreStudy(journey).count===5,'memory and time discovered');finishCoreRegion(journey);journey=E.advance(journey);quiet(journey);
 for(let id of ['fracture','inertia'])verifyRule(journey,id);
 ok(E.coreStudy(journey).complete&&E.coreStudy(journey).count===7,'all seven principles from actual experiments');
 let beforeCore=JSON.stringify(E.coreStudy(journey));let savedCore=E.restore(E.serialize(journey));ok(savedCore&&JSON.stringify(E.coreStudy(savedCore))===beforeCore,'core knowledge survives save');
 finishCoreRegion(journey);ok(E.campaignLegacy(journey).closed&&E.coreStudy(journey).complete,'seven principles and original victory coexist');
 let priorCore=E.create(42,0);ok(!E.coreStudy(priorCore).complete,'new life independent');
 ok(E.sourceStatus(priorCore).status==='locked'&&!E.beginSource(priorCore),'source locked on new life');
 let source=E.restore(E.serialize(journey)),before=JSON.stringify(source.history),genome=JSON.stringify(source.p.genome),energy=source.p.energy,inventory=JSON.stringify(source.matter.inventory);
 ok(E.sourceStatus(source).status==='ready'&&E.beginSource(source),'source unlocked after real seven-core journey');
 ok(!E.beginSource(source)&&!E.sourceAction(source,'invalid'),'active source cannot reset or accept invalid actions');
 for(let a of ['1','1','3','3','3','3','3'])ok(E.sourceAction(source,a),'actual chamber stimulus '+a);
 let status=E.sourceStatus(source);ok(status.status==='resolved'&&status.phase===5&&status.results.includes('conductance'),'source real coupled reaction');
 ok(JSON.stringify(source.history)===before&&JSON.stringify(source.p.genome)===genome&&source.p.energy===energy&&JSON.stringify(source.matter.inventory)===inventory,'source isolates campaign state and resources');
 ok(!E.sourceAction(source,'wait')&&!E.beginSource(source)&&!E.restartSource(source),'resolved chamber irreversible');
 let restoredSource=E.restore(E.serialize(source));ok(restoredSource&&JSON.stringify(E.sourceStatus(restoredSource))===JSON.stringify(status),'source save/replay deterministic');
 let corrupted=JSON.parse(E.serialize(source));corrupted.sourceTrace.push('wait');ok(!E.restore(JSON.stringify(corrupted)),'reject post-completion actions');
 let invalid=JSON.parse(E.serialize(priorCore));invalid.sourceTrace=[];ok(!E.restore(JSON.stringify(invalid)),'reject source without actual journey');
 let overload=E.restore(E.serialize(journey));ok(E.beginSource(overload),'new chamber for failure control');for(let i=0;i<10;i++)ok(E.sourceAction(overload,'wait'),'wait advances pressure');
 ok(E.sourceStatus(overload).status==='failed'&&!E.sourceAction(overload,'1'),'overload terminal');ok(E.beginSource(overload)&&E.sourceStatus(overload).reserve===42,'failed attempt reset');
 for(let a of ['1','1','3','3'])ok(E.sourceAction(overload,a),'reach charge stage');ok(E.sourceStatus(overload).current.stored>0,'actual stored capacitor charge');
 let middle=E.restore(E.serialize(overload));ok(middle&&JSON.stringify(E.sourceStatus(middle))===JSON.stringify(E.sourceStatus(overload)),'partial chamber save');
 for(let i=0;i<8;i++)ok(E.sourceAction(middle,'wait'),'charge decay turn');ok(E.sourceStatus(middle).current.stored===0,'charge actually decays');ok(E.sourceAction(middle,'3')&&E.sourceStatus(middle).phase===2,'expired charge requires new accumulation');



// Balance v2 retains the original replay budget until explicit restart.
let old=JSON.parse(E.serialize(source));delete old.sourceVersion;let v1=E.restore(JSON.stringify(old));ok(v1&&E.sourceStatus(v1).capacity===34&&E.sourceStatus(v1).status==='resolved'&&E.sourceStatus(v1).reserve===3,'legacy completed replay retains old budget');
let oldActive=JSON.parse(E.serialize(journey));oldActive.sourceTrace=['1','1','3','3'];let activeV1=E.restore(JSON.stringify(oldActive));ok(activeV1&&E.sourceStatus(activeV1).reserve===18&&E.sourceStatus(activeV1).capacity===34,'legacy active trace preserved');
ok(E.restartSource(activeV1)&&E.sourceStatus(activeV1).reserve===42&&E.sourceStatus(activeV1).turns===0,'explicit restart upgrades legacy budget');
let malformed=JSON.parse(E.serialize(activeV1));malformed.sourceVersion=3;ok(!E.restore(JSON.stringify(malformed)),'unknown budget version rejected');
let invalidVersion=JSON.parse(E.serialize(priorCore));invalidVersion.sourceVersion=2;ok(!E.restore(JSON.stringify(invalidVersion)),'version without trace rejected');
ok(!E.restartSource(priorCore)&&!E.restartSource(journey),'locked or ready cannot restart');
for(let f=0;f<12;f++){
 let trial=E.restore(E.serialize(journey));trial.seed=73201+f;trial.p.genome=V.pure(trial.seed,f,0);
 ok(E.beginSource(trial),'morphology chamber '+f);
 ok(E.sourceAction(trial,'3')&&E.sourceStatus(trial).phase===0,'wrong high-cost opening '+f);
 for(let a of ['1','1','3','3','3','3','3'])ok(E.sourceAction(trial,a),'morphology solution '+f+' '+a);
 ok(E.sourceStatus(trial).status==='resolved'&&E.sourceStatus(trial).reserve===6,'recoverable mistake '+f);
}

// C2A: physical movement, committed delivery and canonical trace, not proximity-only interaction.
let expedition=E.restore(E.serialize(journey)),original=JSON.parse(E.serialize(expedition));
let field=E.createSourceField(expedition);ok(field&&E.sourceFieldStatus(field).status==='active','physical field starts after seven cores');
ok(!E.createSourceField(expedition),'single field writer');ok(!E.createSourceField(priorCore),'locked physical field');
const tick=(input={},n=1)=>{for(let i=0;i<n;i++)E.sourceFieldStep(field,input,1/60);};
const state=()=>E.sourceFieldStatus(field);
const strikeField=(weapon,point)=>{tick({weapon},60);tick({attack:true,ax:point.x,ay:point.y});tick({},100);};
let initial=state().position.x;strikeField(1,state().target);ok(state().turns===0,'out of range swing cannot change proof');
tick({x:1},15);ok(state().position.x>initial,'actual inherited locomotion');
function approach(q){for(let i=0;i<600;i++){let dx=q.x-32-field.p.x,dy=q.y-field.p.y;if(Math.hypot(dx,dy)<3){tick({},22);return;}tick({x:dx,y:dy});}throw Error('field approach timed out');}
approach(state().target);
strikeField(1,{x:field.p.x-80,y:field.p.y});ok(state().turns===0,'wrong aim cannot affect active material');
field.p.x=220;field.p.y=280;field.p.vx=field.p.vy=0;
let obstacle=E.regionObstacles(field)[0],priorCover=E.coverInfo(field,obstacle).hp;strikeField(2,state().target);ok(state().turns===0&&E.coverInfo(field,obstacle).hp<priorCover,'cover physically intercepts in-range projectile');
field.p.x=160;field.p.y=440;field.p.vx=field.p.vy=0;
for(let a of [1,1,3,3,3,3,3]){
 let target=state().target;approach(target);let previous=state().turns;strikeField(a,target);
 ok(state().turns===previous+1,'real committed contact '+previous);
}
ok(state().status==='resolved'&&E.sourceStatus(expedition).status==='resolved','physical field resolves canonical network');let ended=state().turns;tick({attack:true},90);ok(state().turns===ended&&field.effects.length===0,'terminal field cannot mutate and effects expire');
ok(state().results.includes('conductance'),'coupled transmission survives field');
ok(JSON.stringify(expedition.history)===JSON.stringify(original.history)&&JSON.stringify(expedition.p)===JSON.stringify(original.p)&&JSON.stringify(expedition.matter)===JSON.stringify(original.matter),'physical field isolates campaign');
let savedField=E.restore(E.serialize(expedition));ok(savedField&&E.sourceStatus(savedField).status==='resolved','physical field trace persists');
ok(E.closeSourceField(field)&&!E.sourceFieldStep(field,{attack:true})&&!E.createSourceField(expedition),'closed or resolved field cannot be rewritten');

 // DW-16 A: solver-validated independently seeded challenges; no campaign advancement.
 let signatures=new Set();for(let i=0;i<12;i++){
  let a=E.createInfinity(73201+i,1+i,i,'adaptive'),b=E.createInfinity(73201+i,1+i,i,'adaptive');ok(a&&b,'validated Infinity start '+i);
  ok(JSON.stringify(a.region)===JSON.stringify(b.region)&&JSON.stringify(a.p.genome)===JSON.stringify(b.p.genome),'seed replay '+i);
  ok(W.validate(a.region)&&W.solveMaterial(M,a.region,a.p.genome).length===2,'generated objectives solvable '+i);
  signatures.add(a.region.id+':'+a.region.required.join(','));
  let saved=E.restore(E.serialize(a));ok(saved&&JSON.stringify(saved.infinity)===JSON.stringify(a.infinity)&&JSON.stringify(saved.region.required)===JSON.stringify(a.region.required),'Infinity save '+i);
  let tamper=JSON.parse(E.serialize(a));tamper.infinity.stage++;ok(!E.restore(JSON.stringify(tamper)),'stage tamper rejected '+i);
  ok(!E.advance(a)&&!E.nextInfinity(a)&&!E.nextInfinity(a,true),'no early advance '+i);
 }ok(signatures.size>=4,'multiple generated rule combinations');
 let challenge=E.createInfinity(41,1,0,'adaptive');solve(challenge);ok(challenge.status==='victory'&&challenge.history.length===1,'actual generated restoration route');
 let restoredChallenge=E.restore(E.serialize(challenge));ok(restoredChallenge&&restoredChallenge.status==='victory','completed Infinity save');
 let nextChallenge=E.nextInfinity(restoredChallenge),retryChallenge=E.nextInfinity(restoredChallenge,true);
 ok(nextChallenge?.infinity.stage===2&&nextChallenge.seed!==challenge.seed&&nextChallenge.history.length===0&&nextChallenge.discoveries.length===0,'next stage fresh');
 ok(retryChallenge?.infinity.stage===1&&retryChallenge.seed===challenge.seed&&JSON.stringify(retryChallenge.region.required)===JSON.stringify(challenge.region.required),'retry exact challenge');
 ok(!E.advance(challenge)&&!E.campaignLegacy(challenge).closed&&!E.sourceStatus(challenge).available,'no campaign advancement');
 ok(!E.createInfinity(-1,1,0)&&!E.createInfinity(1,0,0)&&!E.createInfinity(1,1,999)&&!E.createInfinity(1,1,0,'bad'),'strict replay descriptor');

 return n;
}
console.log(testWorld(scope.DNAVisual,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/engine.js'))+' world integration checks passed');

 // DW-16 A2: full ecology/memory stage matrix, independent of renderer.
 function infinityMatrix(V,S,M,W,EC,MEM,mk){
  const E=mk(V,S,M,W,EC,MEM),signatures=new Set();let cases=0;
  for(const base of [0,1,73201,0xffffffff])for(const stage of [1,2,127,0xffffffff])for(const family of [0,1,4,11])for(const origin of ["adaptive","hunter","guardian"]){
   const label=[base,stage,family,origin].join("/");
   const w=E.createInfinity(base,stage,family,origin);
   if(!w||!W.validate(w.region)||W.solveMaterial(M,w.region,w.p.genome).length!==2||!w.ecology||!w.memory)throw Error("Infinity generated stage "+label);
   const expected=(base+Math.imul(stage-1,0x9e3779b9))>>>0;
   if(w.seed!==expected||w.region.required.length!==2||new Set(w.region.required).size!==2)throw Error("Infinity seed/objectives "+label);
   const before=JSON.stringify(w.region.required);
   for(let k=0;k<2;k++)E.step(w,{},1/60);
   const restored=E.restore(E.serialize(w));
   if(!restored||JSON.stringify(restored.infinity)!==JSON.stringify(w.infinity)||JSON.stringify(restored.region.required)!==before||restored.seed!==expected||!restored.ecology||!restored.memory||restored.clock!==w.clock)throw Error("Infinity full save "+label);
   if(E.advance(restored)||E.nextInfinity(restored)||E.nextInfinity(restored,true))throw Error("Infinity early advance "+label);
   signatures.add(w.region.id+":"+w.region.required.slice().sort().join(","));
   cases++;
  }
  if(cases!==192||signatures.size<4)throw Error("Incomplete Infinity coverage");
  return {cases,signatures:signatures.size};
 }
 console.log(JSON.stringify(infinityMatrix(scope.DNAVisual,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')(),require('../src/engine.js')))+" Infinity matrix passed");
