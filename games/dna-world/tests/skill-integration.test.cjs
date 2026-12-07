const fs=require('node:fs'),path=require('node:path');const scope={};const doc={createElement:()=>({getContext:()=>({})})};new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
function integratedTests(V,S,makeEngine){
 const E=makeEngine(V,S);let n=0;const ok=(t,m)=>{if(!t)throw Error(m);n++};
 let w=E.create(42,0),p=w.p;
 p.genome.genes=[95,70,85,30,20,20,10];let q=E.skillFor(p.genome,"Q");ok(q.shape==="beam","high energy/time beam");
 let a=w.enemies[0],b=w.enemies[1];w.relays[0].active=false;p.x=100;p.y=100;a.x=220;a.y=100;b.x=220;b.y=180;
 ok(E.castDNA(w,"Q",300,100),"cast beam");ok(a.hp<62&&b.hp===62,"beam spatial targeting");ok(p.energy===100-q.cost&&p.pulse===q.cooldown,"energy and cooldown");ok(!E.castDNA(w,"Q",300,100),"cooldown stops repeat");
 p.genome={...p.genome,genes:[20,20,25,100,50,10,10]};let r=E.skillFor(p.genome,"R");ok(r.shape==="self","stability ward");p.reserve=0;p.energy=100;p.hp=40;ok(E.castDNA(w,"R",300,100)&&p.shield>0,"ward applied");
 const before=p.hp;w.enemies[0].x=p.x+20;w.enemies[0].y=p.y;w.enemies[0].wind=.01;E.step(w,{},.02);ok(p.hp>=before-13&&p.shield<40,"shield mitigation");
 let x=E.create(55,2);x.p.genome={...x.p.genome,genes:[80,70,60,20,20,20,100]};x.p.x=100;x.p.y=100;x.relays[0].active=false;x.enemies[0].x=155;x.enemies[0].y=100;x.enemies[0].hp=200;x.enemies[0].maxHp=200;x.enemies.slice(1).forEach((a,i)=>{a.x=800+i*60;a.y=700});ok(E.castDNA(x,"Q",280,100),"echo cast");ok(x.echoes.length>0,"echo scheduled");let h=x.enemies[0].hp;for(let i=0;i<70;i++)E.step(x,{},1/60);ok(x.enemies[0].hp<h&&x.echoes.length===0,"echo resolved without recursion");
 let z=E.create(10,0);let e=z.enemies[0];z.p.x=e.x-70;z.p.y=e.y;e.skillCD=0;e.cd=9;e.wind=0;E.step(z,{},.02);ok(!!e.queued,"enemy DNA telegraphed");ok(z.effects.some(f=>f.kind==="dnaWarning"),"warning recorded");for(let i=0;i<65;i++)E.step(z,{},1/60);ok(!e.queued&&e.skillCD>0,"enemy cast completed");
 let saved=E.restore(E.serialize(z));ok(saved&&saved.p.genome.frameId===z.p.genome.frameId&&saved.enemies.every(a=>!a.queued),"save clears transient casts");
 let a0=V.pure(7,0,0),b0=V.pure(9,8,2),child=V.combine(a0,b0,.58);ok(JSON.stringify(E.skillFor(a0,"Q"))!==JSON.stringify(E.skillFor(child,"Q")),"genome changes skill");
 let stress=E.create(99,5);for(let i=0;i<5000&&stress.status==="playing";i++){E.step(stress,{x:Math.sin(i*.08),y:Math.cos(i*.07),attack:i%10===0,pulse:i%40===0,reserve:i%70===0,dodge:i%110===0},1/60);}ok(Number.isFinite(stress.p.hp)&&stress.p.energy>=0&&stress.p.energy<=100&&stress.effects.length<=160&&stress.echoes.length<=16,"bounded stress");
 return n;
}
console.log(integratedTests(scope.DNAVisual,require('../src/skill-dna.js')(),require('../src/engine.js'))+' integration assertions passed');
