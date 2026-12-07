// Run: node tests/biodiversity.test.cjs
const fs=require('node:fs'),path=require('node:path');
const scope={};const doc={createElement:()=>({getContext:()=>({})})};
const src=fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8');new Function('document','performance','globalThis',src)(doc,performance,scope);
function checks(V,makeEngine){
 let assertions=0,builds=0,highest=0;function ok(x,m){if(!x)throw Error(m);assertions++;}
 ok(V.frames.length===12,"all frames");ok(new Set(V.frames.map(f=>f.id)).size===12,"unique keys");
 for(let f of V.frames){let g=V.pure(73201,f.id,f.index%6);ok(g.frameId===f.id&&Object.keys(V.morph(g)).length===15,"seed and traits");ok(V.diagnose(g).finite,"valid pure mesh");}
 for(let i=0;i<12;i++)for(let j=0;j<12;j++){let a=V.pure(22+i,i,i%6),b=V.pure(34+j,j,j%6),g=V.combine(a,b,.43);ok(Object.values(V.morph(g)).every(Number.isFinite),"cross traits");ok(Math.abs(Object.values(g.lineage.ancestry).reduce((a,b)=>a+b,0)-1)<1e-8,"normalized ancestry");}
 for(let i=0;i<100;i++){let a=V.pure(731*i+22,i%12,i%6),b=V.pure(139*i+503,(i*7+3)%12,(i+2)%6),g=V.combine(a,b,.26+(i%9)*.055),q=V.diagnose(g);ok(q.finite&&q.triangles>0,"hybrid mesh "+i);highest=Math.max(highest,q.triangles);builds++;}
 let g=V.pure(1,0,0);for(let i=0;i<20;i++)g=V.combine(g,V.pure(55+i,(i+1)%12,i%6),.4);ok(g.lineage.generation===20&&JSON.stringify(g).length<1500,"bounded lineage");ok(V.diagnose(g).finite,"late generation geometry");
 const E=makeEngine(V),w=E.create(42,"chorus");ok(w.p.genome.frameId==="chorus","new player frame");ok(new Set(w.enemies.slice(0,6).map(x=>x.genome.frameId)).size===6,"distinct enemy frames");const legacy=E.create(1,0);delete legacy.p.genome.frameId;delete legacy.p.genome.schemaVersion;ok(E.restore(E.serialize(legacy)).p.genome.frameId==="vesper","legacy save migration");return {assertions,builds,highest};
}
console.log(checks(scope.DNAVisual,require('../src/engine.js')));
