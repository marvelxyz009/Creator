const makeEngine=require('../src/engine.js');
function runTests(engine){
 let count=0;const assert=(x,m)=>{if(!x)throw Error(m);count++};
 const w=engine.create(42,0),w2=engine.create(42,0);
 assert(engine.serialize(w)===engine.serialize(w2),"seed deterministic");
 const [a,b,c]=w.enemies;engine.hit(w,a,30);
 assert(Math.abs(a.hp+b.hp+c.hp-(186-30))<.001,"conserve relation damage");
 assert(w.relays[0].observed,"record observed relation");
 w.p.x=w.relays[0].x;w.p.y=w.relays[0].y;assert(engine.interact(w),"sever relay");
 const before=b.hp;engine.hit(w,a,5);assert(before===b.hp,"sever eliminates link");assert(w.discoveries.includes("relation"),"codex confirmation");
 engine.hit(w,w.enemies[3],1);assert(w.relays[1].observed,"second network independent");
 const boss=w.enemies[6];engine.hit(w,boss,100);assert(boss.hp===225,"guardian shield");
 w.p.x=w.relays[1].x;w.p.y=w.relays[1].y;assert(engine.interact(w),"second relay");
 engine.hit(w,boss,100);assert(boss.hp===125,"shield removed");
 engine.hit(w,a,1000);assert(a.dead&&w.drops.some(d=>d.id===a.id),"drop DNA");
 w.p.x=a.x;w.p.y=a.y;assert(engine.interact(w),"mutation offer");let old=JSON.stringify(w.p.genome);assert(engine.decide(w,true),"mutation accepted");assert(old!==JSON.stringify(w.p.genome)&&w.mutations===1,"genome changed");
 assert(engine.restore(engine.serialize(w)).seed===42,"save round trip");assert(engine.restore("invalid")===null,"invalid save rejected");
 engine.hit(w,boss,999);assert(w.status==="victory","win");
 let x=engine.create(1,0);for(let i=0;i<60;i++)engine.step(x,{x:1,y:0},1/60);assert(x.p.x>150,"movement");assert(x.p.energy<=100,"energy bounded");
 let t=engine.create(1,0);for(let i=0;i<3000;i++){engine.step(t,{x:Math.sin(i*.17),y:Math.cos(i*.12),attack:true,pulse:i%30===0,dodge:i%60===0},1/60);if(t.status!=="playing")break;}assert(Number.isFinite(t.p.hp)&&Number.isFinite(t.p.x)&&t.effects.length<=160,"bounded simulation");return count;
}
const genetics={pure:(s,f,p)=>({seed:s,family:f,palette:p,genes:Array.from({length:7},(_,i)=>30+((s>>>0)+i*13)%60)}),combine:(a,b,w)=>({seed:(a.seed^b.seed)>>>0,family:a.family,palette:a.palette,genes:a.genes.map((v,i)=>Math.round(v*(1-w)+b.genes[i]*w)),lineage:{generation:(a.lineage?.generation||0)+1}})};
console.log(runTests(makeEngine(genetics))+' assertions passed');
