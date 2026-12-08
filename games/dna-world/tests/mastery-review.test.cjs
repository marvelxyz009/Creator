const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const R=require('../src/mastery-review.js')(scope.DNAVisual,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')(),require('../src/engine.js')),G=require('../src/gpu-scene.js');
let n=0,ok=(x,m)=>{if(!x)throw Error(m);n++},rows={};
for(let q of R.cases){let a=R.seek(q.id,q.duration),s=R.summary(a),b=R.summary(R.seek(q.id,q.duration));ok(JSON.stringify(s)===JSON.stringify(b),"deterministic "+q.id);ok(s.time>=q.duration-.02&&Number.isFinite(s.energy)&&Number.isFinite(s.damage),"complete "+q.id);rows[q.id]=s;let begin=R.create(q.id);ok(R.summary(begin).damage===0&&R.summary(begin).received===0,"clean replay "+q.id);R.advance(begin);ok(G.masteryPose(begin.w.p)?.id===begin.pId,"mastery-specific preparation "+q.id);let at=R.seek(q.id,begin.k.wind+.10);ok(G.masteryPose(at.w.p)?.id===begin.pId,"mastery-specific release "+q.id);}
ok(rows.rend.healed>0&&rows["rend-control"].healed===0,"conditional rend");
ok(rows.coil.damage>rows["coil-break"].damage,"breakable coil");
ok(rows.bastion.damage>0&&rows.bastion.received>0,"retort");
ok(rows.sever.partIntegrity<75,"appendage damage");
ok(rows.gale.damage>0&&rows.gale.targetX>130,"airborne gale");
ok(rows.torpedo.damage>40&&rows.torpedo.oxygen>60,"underwater bonus");
ok(rows.grove.healed>0&&rows.grove.selfIntegrity>50,"restorative sanctuary");
ok(rows.fracture.coverDamage>0&&rows.fracture.damage===0,"cover blocks shock");
ok(rows.veil.received>0&&rows.veil.damage===0,"veil is not a counter");
ok(rows.snare.targetX<115,"tether pulls");
ok(rows.recoil.damage>0&&rows["recoil-control"].damage===0,"conditional recoil");
ok(rows.chorus.damage>40,"multi-target cascade");
let names=["visual-genesis.js","skill-dna.js","matter-dna.js","world-dna.js","ecology-dna.js","memory-dna.js","audio-dna.js","engine.js","gpu-scene.js","mastery-review.js","mastery-lab.js"],html=fs.readFileSync(path.join(__dirname,"../prototypes/mastery-lab-v030.html"),"utf8"),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];ok(scripts.length===names.length,"studio module count");for(let i=0;i<names.length;i++)ok(scripts[i][1].trim()===fs.readFileSync(path.join(__dirname,"../src",names[i]),"utf8").trim(),"synchronized "+names[i]);
console.log(n+" mastery studio assertions passed");
