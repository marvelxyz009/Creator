const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"../src"),scope={};new Function("document","performance","globalThis",fs.readFileSync(path.join(root,"visual-genesis.js"),"utf8"))({createElement:()=>({getContext:()=>({})})},performance,scope);new Function("globalThis",fs.readFileSync(path.join(root,"genome-exchange.js"),"utf8"))(scope);
function testExchange(V,X){
 let n=0;const ok=(x,msg)=>{if(!x)throw Error(msg);n++;},parse=g=>X.parseGenome(JSON.stringify(g),V);
 for(let i=0;i<V.frames.length;i++){let a=V.pure((i*117)>>>0,i,i%6),b=V.pure((0xffffffff-i)>>>0,(i+5)%12,(i+2)%6),g=V.combine(a,b,.35);
  for(let x of [a,b,g]){let copy=parse(x);ok(!!copy,"accepted "+i);ok(copy.frameId===x.frameId&&copy.seed===x.seed&&JSON.stringify(copy.genes)===JSON.stringify(x.genes),"identity "+i);ok(JSON.stringify(V.morph(copy))===JSON.stringify(V.morph(x)),"morph "+i);let mesh=V.diagnose(copy);ok(mesh.finite&&mesh.triangles>0,"mesh "+i);}
 }
 let g=V.combine(V.pure(17,2,3),V.pure(42,4,1),.6);const mutate=fn=>{let x=JSON.parse(JSON.stringify(g));fn(x);return x;};
 for(let bad of [null,{},[],mutate(x=>x.frameId="unknown"),mutate(x=>x.family=99),mutate(x=>x.genes[0]=101),mutate(x=>x.genes[1]="50"),mutate(x=>x.seed=-1),mutate(x=>x.palette=6),mutate(x=>x.lineage.generation=-1),mutate(x=>x.lineage.morph.legs=7),mutate(x=>x.lineage.morph.wing=-.1),mutate(x=>x.lineage.colors.skin="url(evil)"),mutate(x=>x.lineage.ancestry.vesper=1),mutate(x=>delete x.lineage.morph.jaw),mutate(x=>x.history=[]),mutate(x=>x.schemaVersion=999)])ok(parse(bad)===null,"reject invalid input");
 ok(X.parseGenome(" ".repeat(16385),V)===null,"bounded input");ok(X.parseGenome("{bad",V)===null,"invalid JSON");ok(X.parseGenome(JSON.stringify(g).replace(/"schemaVersion":2/,'"schemaVersion":2,"__proto__":{"polluted":true}'),V)===null,"reject extra properties");
 return n;
}
console.log(testExchange(scope.DNAVisual,scope.DNAGenomeExchange)+" genome exchange checks passed");
