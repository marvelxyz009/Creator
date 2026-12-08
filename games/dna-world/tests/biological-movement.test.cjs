const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')());
function checkTraversal(V,E){
 let n=0,types=new Set(),hybridModes=new Set(),samples=[],ok=(x,m)=>{if(!x)throw Error(m);n++};
 const world=(frame=0,region="lumen")=>{let w=E.create(73201,frame,"adaptive",region);w.p.x=60;w.p.y=460;return w;};
 const run=(w,input,ticks=48)=>{for(let i=0;i<ticks;i++)E.step(w,input,1/60);return w;};
 for(let f=0;f<12;f++){
  const w=world(f),k=E.traversalFor(w.p.genome),s=E.traversalState(w);types.add(k.mode);
  ok(Number.isFinite(s.speedFactor)&&s.speedFactor>1&&s.cost>=17&&s.cost<=25,"finite profile "+f);
  const x=w.p.x,normal=world(f);run(normal,{x:1});run(w,{x:1,sprint:true});
  ok(w.p.x-x>normal.p.x-x+1,"sustained travel faster "+f+" "+k.mode+" "+w.p.x+" "+normal.p.x);ok(w.p.energy<normal.p.energy&&w.p.traversalActive,"energy and motion "+f);ok(w.p.invuln===0,"not invulnerable "+f);
  const saved=E.restore(E.serialize(w));ok(saved&&!saved.p.traversalActive&&saved.p.traverseMode===null&&saved.p.x===w.p.x,"save clears transient motion");
  run(w,{x:1},1);ok(!w.p.traversalActive,"release shift "+f);
  const injured=world(f);injured.p.injury={[k.part]:0};run(injured,{x:1,sprint:true},1);ok(!injured.p.traversalActive&&!E.traversalState(injured).enabled,"injury disables "+f);
  samples.push({frame:f,mode:k.mode,multiplier:+s.speedFactor.toFixed(2),distance:+(w.p.x-x).toFixed(1)});
 }
 for(let i=0;i<12;i++)for(let j=0;j<12;j++)if(i!==j){
  let g=V.combine(V.pure(131+i,i,0),V.pure(231+j,j,1),.4),a=E.traversalFor(g);hybridModes.add(a.mode);
  ok(a===E.traversalFor(g)&&Number.isFinite(a.speed)&&Number.isFinite(a.cost),"hybrid "+i+"/"+j);
 }
 ok(types.size>=4&&hybridModes.size>=4,"morphological diversity");
 let w=world(0);w.p.energy=0;run(w,{x:1,sprint:true},1);ok(!w.p.traversalActive,"low energy");
 w=world(0);run(w,{x:1,sprint:true,dodge:true},1);ok(!w.p.traversalActive&&w.p.dodge>0,"dodge priority");
 w=world(0);run(w,{x:1,sprint:true,defend:true},1);ok(!w.p.traversalActive,"guard priority");
 w=world(0);run(w,{x:1,sprint:true,attack:true,timedSkills:true},1);ok(!w.p.traversalActive,"attack priority");
 w=world(0);let o=w.region.obstacles[0];w.p.x=o.x-o.r-16-30;w.p.y=o.y;run(w,{x:1,sprint:true},35);ok(Math.hypot(w.p.x-o.x,w.p.y-o.y)>=o.r+15.9,"cannot cross cover");
 w=world(0);w.p.energy=12;run(w,{x:1,sprint:true},120);ok(w.p.energy>=0&&w.p.energy<=100,"bounded energy");
 let a=world(1,"lumen"),b=world(1,"glasswater");ok(E.traversalState(a).terrainFactor!==E.traversalState(b).terrainFactor,"regional affinity");
 return {assertions:n,types:[...types],hybridTypes:[...hybridModes],samples};
}
console.log(checkTraversal(V,E));
