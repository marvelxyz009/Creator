const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const R=require('../src/spatial-review.js')(scope.DNAVisual,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')(),require('../src/engine.js'));
let n=0,ok=(x,m)=>{if(!x)throw Error(m);n++};
for(let q of R.trials){
 let a=R.seek(q.id,q.duration),b=R.seek(q.id,q.duration),s=R.summary(a);
 ok(JSON.stringify(s)===JSON.stringify(R.summary(b)),"deterministic replay "+q.id);
 ok(s.time>=q.duration-.02&&Number.isFinite(s.playerHeight)&&Number.isFinite(s.targetHeight),"finite complete trial "+q.id);
 if(q.id==="wrong-height")ok(s.damage===0&&s.firstHit===null,"wrong elevation control");
 else if(q.ai)ok(s.received>0&&s.targetHeight>0&&s.fuel<100,"live aerial AI");
 else ok(s.damage>0&&s.firstHit>0,"real combat contact "+q.id);
 let early=R.summary(R.seek(q.id,0));ok(early.damage===0&&early.received===0,"reset clean "+q.id);
}
const names=["visual-genesis.js","skill-dna.js","matter-dna.js","world-dna.js","ecology-dna.js","memory-dna.js","audio-dna.js","engine.js","gpu-scene.js","spatial-review.js","spatial-lab.js"];
let html=fs.readFileSync(path.join(__dirname,"../prototypes/spatial-lab-v029.html"),"utf8"),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
ok(scripts.length===names.length,"all studio modules");
for(let i=0;i<names.length;i++)ok(scripts[i][1].trim()===fs.readFileSync(path.join(__dirname,"../src",names[i]),"utf8").trim(),"synchronized "+names[i]);
console.log(n+" spatial studio assertions passed");
