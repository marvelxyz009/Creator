const S=require('../src/skill-dna.js')();
const assert=require('node:assert/strict');
let shapes=new Set(),effects=new Set(),signatures=new Set();
for(let i=0;i<1024;i++){let g={genes:Array.from({length:7},(_,j)=>(i*(j*12+7)+j*j*17)%101)},m={claw:i%9/8,fin:i%11/10,cluster:i%5/4,tentacle:i%7/6,branch:i%13/12,shell:i%17/16,elongation:i%19/18};for(let slot of ['Q','R']){let k=S.compile(g,m,slot);assert(S.validate(k));assert.deepEqual(k,S.compile(g,m,slot));shapes.add(k.shape);k.ops.forEach(o=>effects.add(o.kind));signatures.add(k.shape+':'+k.ops.map(o=>o.kind).join(','));}}
assert.equal(shapes.size,5);assert.equal(effects.size,6);console.log({compiled:2048,shapes:[...shapes],effects:[...effects],signatures:signatures.size});
