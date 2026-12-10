
const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),C=require('../src/ecology-dna.js')(),N=require('../src/memory-dna.js')(),E=require('../src/engine.js')(V,S,M,W,C,N);
let count=0;const ok=(x,m)=>{if(!x)throw Error(m);count++;};
function quiet(w){w.enemies.forEach((a,i)=>{a.x=1350;a.y=70+i*35;a.cd=a.skillCD=a.organCD=a.masteryCD=99;});return w;}
function place(w,q){w.p.x=q.x;w.p.y=q.y;w.p.altitude=0;w.p.energy=100;for(let i=0;i<70;i++)E.step(w,{},1/60);}
function circuit(w,specialty){quiet(w);let land=W.surveySites(w.region).find(q=>q.medium==='land'),lm=W.landmarks(w.region),start=lm.find(q=>q.kind==='shelter'),finish=lm.find(q=>q.kind==='vista');ok(!E.progressWorldRoute(w),'remote start denied');place(w,start);ok(E.progressWorldRoute(w),'start at shelter');ok(!E.progressWorldRoute(w),'no remote middle');place(w,land);ok(!E.progressWorldRoute(w),'must observe habitat');ok(E.observeSurvey(w,land.id),'real survey');if(specialty==='steward'){w.ecology.patches.find(p=>p.id===land.patchId).amount=30;ok(E.resolveSurvey(w,land.id,'restore'),'restore site');}ok(E.progressWorldRoute(w),'record habitat');ok(!E.progressWorldRoute(w,'naturalist'),'no remote finish');place(w,finish);ok(!E.progressWorldRoute(w,'bad'),'invalid specialty');if(specialty!=='steward')ok(!E.progressWorldRoute(w,'steward'),'steward requires restoration');ok(!E.progressWorldRoute(w,'symbiont'),'symbiont needs companion');ok(E.progressWorldRoute(w,specialty),'finish with evidence');ok(!E.progressWorldRoute(w,specialty),'one-time completion');}
let w=quiet(E.create(73201,0,'adaptive','lumen'));circuit(w,'steward');ok(E.routeRank(w,'steward')===1,'earned steward rank');ok(E.restore(E.serialize(w))?.worldRoute.regions.lumen.finish.specialty==='steward','route persistence');let n=w.memory.npcs.find(n=>n.faction==='verdant');place(w,n);let rep=w.memory.reputation.verdant;ok(E.reportWorldRoute(w)&&w.memory.reputation.verdant===Math.min(100,rep+6),'verified faction report');ok(!E.reportWorldRoute(w),'report cannot repeat');ok(E.restore(E.serialize(w))?.worldRoute.regions.lumen.report.faction==='verdant','report saved');
let raw=JSON.parse(E.serialize(w));delete raw.worldRoute;ok(E.restore(JSON.stringify(raw))?.worldRoute.version===1,'legacy save');raw=JSON.parse(E.serialize(w));raw.worldRoute.regions.lumen.finish.evidence.restored=0;ok(!E.restore(JSON.stringify(raw)),'reject impossible evidence');raw=JSON.parse(E.serialize(w));raw.worldRoute.regions.future=raw.worldRoute.regions.lumen;ok(!E.restore(JSON.stringify(raw)),'reject foreign region');
function victory(w){for(let r of w.relays)r.active=false;for(let k of w.region.required)w.matter.evidence[k]={confirmed:true,count:2,observed:true};w.p.x=w.region.sanctuary.x;w.p.y=w.region.sanctuary.y;w.p.altitude=0;ok(E.interact(w)&&w.outcome==='restored','original victory');}
victory(w);let nw=E.advance(w);ok(nw&&E.routeRank(nw,'steward')===1,'rank carries');ok(E.restore(E.serialize(nw))?.worldRoute.regions.lumen.report,'carried report valid');circuit(nw,'naturalist');ok(E.scanCost(nw)===7,'naturalist scan discount');victory(nw);let last=E.advance(nw);ok(E.scanCost(last)===7,'rank persists across maps');victory(last);let c=E.worldChronicle(last);ok(c.closed&&c.restored===3&&c.outcome==='All sanctuaries restored','campaign closure');ok(c.regions[0].restored===1&&c.regions[0].reported&&c.regions[1].specialty==='naturalist','chronicle evidence');ok(E.restore(E.serialize(last))&&E.worldChronicle(E.restore(E.serialize(last))).closed,'closed save');
 // Real specialization effects, isolated from wildlife consumption.
 let steward=quiet(E.create(73201,0,'adaptive','lumen'));circuit(steward,'steward');let control=E.restore(E.serialize(steward));control.worldRoute={version:1,regions:{}};
 for(let state of [steward,control]){for(let e of state.enemies){if(!e.boss)e.dead=true;}state.ecology.accumulator=0;state.ecology.disturbance=8;for(let p of state.ecology.patches)p.amount=30;state.p.x=65;state.p.y=65;}
 for(let i=0;i<32;i++){E.step(steward,{},1/60);E.step(control,{},1/60);}let da=steward.ecology.patches[0].amount-30,db=control.ecology.patches[0].amount-30;ok(db>0&&Math.abs(da/db-1.06)<.001,'real nutrient regeneration +6%');
 let natural=quiet(E.create(73201,0,'adaptive','lumen'));circuit(natural,'naturalist');let specimen=C.living(natural).find(e=>!E.inWater(natural,e)&&!E.airborne(e)&&!E.submerged(e));ok(!!specimen,'dry specimen fixture');natural.p.x=specimen.x;natural.p.y=specimen.y;natural.p.energy=8;ok(E.scanSpecimen(natural)&&natural.p.energy===1,'actual scan costs seven energy');
 // Set adult age in fixture, then earn the bond through actual exchange actions.
 let sym=quiet(E.create(73201,0,'adaptive','lumen')),lm=W.landmarks(sym.region),land=W.surveySites(sym.region).find(q=>q.medium==='land');
 place(sym,lm.find(q=>q.kind==='shelter'));ok(E.progressWorldRoute(sym),'symbiont start');place(sym,land);ok(E.observeSurvey(sym,land.id)&&E.progressWorldRoute(sym),'symbiont middle');place(sym,lm.find(q=>q.kind==='vista'));
 let ally=C.living(sym).find(e=>!C.living(sym).some(c=>C.juvenile(c)&&c.eco.parents.includes(e.id)));ok(!!ally,'companion fixture');
 ally.x=sym.p.x;ally.y=sym.p.y;ally.altitude=0;ally.eco.age=24;ally.eco.trust=.1;ally.eco.giftCD=0;sym.p.energy=100;
 ok(C.feed(sym,ally),'first real exchange');for(let i=0;i<120;i++)E.step(sym,{},1/60);ally.x=sym.p.x;ally.y=sym.p.y;ally.altitude=0;
 ok(C.feed(sym,ally),'second real exchange');ok(E.bondCompanion(sym,ally.id),'real bond');ok(E.progressWorldRoute(sym,'symbiont'),'specialty earned');ok(E.routeRank(sym,'symbiont')===1,'symbiont rank');
 ally.x=sym.p.x;ally.y=sym.p.y;ally.eco.reserve=60;sym.p.hp=20;sym.p.energy=20;sym.p.shield=0;ok(E.companionSupport(sym)&&ally.eco.reserve===46,'real support cost fourteen reserves');ok(E.restore(E.serialize(sym))?.worldRoute.regions.lumen.finish.specialty==='symbiont','symbiont saved');
 function conquer(state){for(let r of state.relays)r.active=false;let boss=state.enemies.find(e=>e.boss);boss.defense=null;boss.braceFactor=1;boss.shield=0;E.hit(state,boss,1000000,false,'impact');ok(state.status==='victory'&&state.outcome==='conquered','guardian defeat');}
 let mixed=E.create(73201,0,'adaptive','lumen');victory(mixed);mixed=E.advance(mixed);conquer(mixed);mixed=E.advance(mixed);victory(mixed);ok(E.worldChronicle(mixed).closed&&E.worldChronicle(mixed).outcome==='A mixed legacy','mixed campaign');
 let conquest=E.create(73201,0,'adaptive','lumen');conquer(conquest);conquest=E.advance(conquest);conquer(conquest);conquest=E.advance(conquest);conquer(conquest);ok(E.worldChronicle(conquest).closed&&E.worldChronicle(conquest).outcome==='All guardians defeated','conquest campaign');


 // DW-15 final reflections preserve regional outcomes and are one-time, evidence-gated choices.
 ok(E.campaignLegacy(w).closed===false&&!E.chooseLegacy(w,'restoration'),'early legacy unavailable');
 let peaceful=E.campaignLegacy(last);
 ok(peaceful.closed&&peaceful.choices.find(q=>q.id==='restoration').eligible,'peaceful legacy earned');
 ok(!peaceful.choices.find(q=>q.id==='symbiosis').eligible,'no unearned symbiosis');
 ok(!E.chooseLegacy(last,'symbiosis')&&!E.chooseLegacy(last,'unknown'),'invalid choices denied');
 let historyBefore=JSON.stringify(last.history),hpBefore=last.p.hp,energyBefore=last.p.energy;
 ok(E.chooseLegacy(last,'restoration'),'commit restoration');
 ok(!E.chooseLegacy(last,'transformation')&&!E.chooseLegacy(last,'restoration'),'cannot revise ending');
 ok(JSON.stringify(last.history)===historyBefore&&last.p.hp===hpBefore&&last.p.energy===energyBefore,'reflection preserves actual state');
 let reloaded=E.restore(E.serialize(last));ok(reloaded&&E.campaignLegacy(reloaded).selected==='restoration','choice persisted');
 let bad=JSON.parse(E.serialize(last));bad.legacyChoice='symbiosis';ok(!E.restore(JSON.stringify(bad)),'reject unsupported saved ending');
 bad=JSON.parse(E.serialize(last));delete bad.legacyChoice;ok(E.campaignLegacy(E.restore(JSON.stringify(bad))).selected===null,'legacy save remains unselected');
 ok(E.chooseLegacy(conquest,'transformation')&&!E.campaignLegacy(conquest).choices.find(q=>q.id==='restoration').eligible,'conquest transformation');
 ok(E.campaignLegacy(mixed).choices.filter(q=>q.eligible).map(q=>q.id).join(',')==='restoration,transformation','mixed paths permit actual choice');
 ok(E.chooseLegacy(mixed,'transformation')&&E.campaignLegacy(mixed).selected==='transformation','mixed choice persists');
 let partial=E.create(73201,0,'adaptive','stilldunes');victory(partial);ok(!E.campaignLegacy(partial).closed&&!E.chooseLegacy(partial,'restoration'),'partial expedition not full ending');
 // Controlled regional completion snapshots, after genuine feeding and bonding in the first region.
 let social=sym;victory(social);ok(social.history[0].ecology.symbioses>=2&&social.history[0].companion,'first region earned companion and gifts');
 social=E.advance(social);let recipient=C.living(social).find(a=>!a.dead&&!C.juvenile(a));ok(!!recipient,'second region recipient');
 recipient.x=social.p.x;recipient.y=social.p.y;recipient.altitude=0;recipient.eco.giftCD=0;recipient.eco.reserve=45;social.p.energy=100;
 ok(C.feed(social,recipient),'actual second region exchange');victory(social);social=E.advance(social);victory(social);
 ok(E.campaignLegacy(social).choices.find(q=>q.id==='symbiosis').eligible,'cross-region evidence earns symbiosis');
 ok(E.chooseLegacy(social,'symbiosis')&&E.campaignLegacy(E.restore(E.serialize(social))).selected==='symbiosis','symbiosis save roundtrip');

console.log({assertions:count,stage:'living-world-B-D + final legacy'});
