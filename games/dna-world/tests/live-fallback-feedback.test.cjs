// Capture the actual Canvas fallback effect loop without DOM or browser dependencies.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.env.DNA_JOURNEY_SOURCE||require('node:path').join(__dirname,'../src/journey.js'),'utf8');
const start=source.indexOf('for(let original of w.effects)'),end=source.indexOf('\n ctx.restore();let climate=',start);
assert(start>=0&&end>start);const draw=new Function('w','ctx','line','circle',source.slice(start,end));
let circles=[],arcs=[],depth=0,count=0;const ctx={save(){depth++;},restore(){depth--;},beginPath(){},arc(x,y,...args){arcs.push([x,y,...args]);},stroke(){}};
const near=(x,y)=>Math.abs(x-y)<1e-8;
for(const id of [-1,101]){
 const a={id,x:160,y:220,altitude:0,dead:false,defense:{dir:.4,half:.8,color:'#abcabc',left:1}},w={p:id===-1?a:{id:-1,dead:false},enemies:id===-1?[]:[a],effects:[]};
 for(const h of [-28,42,0]){
  a.x+=5;a.y+=7;a.altitude=h;const f={kind:'echoMark',x:100,y:120,altitude:50,targetId:id,r:26,color:'#ab31e9',life:.5,max:1};w.effects=[f];const saved=JSON.stringify(f);circles=[];draw(w,ctx,()=>{},(_,x,y)=>circles.push([x,y]));assert(circles.length>0&&circles.every(([x,y])=>near(x,a.x)&&near(y,a.y-h*.65)),'echo follows live actor '+id+'/'+h);assert.equal(JSON.stringify(f),saved);assert.equal(depth,0);count++;
  w.effects=[{kind:'defenseReady',sourceId:id,x:100,y:120,altitude:50,life:.5,max:1}];arcs=[];draw(w,ctx,()=>{},()=>{});assert.equal(arcs.length,1);assert(near(arcs[0][0],a.x)&&near(arcs[0][1],a.y-h*.65),'guard follows live actor');assert.equal(depth,0);count++;
 }
 for(const reason of ['dead','missing','expired']){
  a.dead=reason==='dead';a.defense.left=reason==='expired'?0:1;if(reason==='missing'){if(id===-1)w.p=null;else w.enemies=[];}else{if(id===-1)w.p=a;else w.enemies=[a];}
  w.effects=[{kind:'defenseReady',sourceId:id,x:100,y:120,life:.5,max:1}];arcs=[];draw(w,ctx,()=>{},()=>{});assert.equal(arcs.length,0,'guard removed '+reason);assert.equal(depth,0);count++;
  if(reason!=='expired'){w.effects=[{kind:'echoMark',targetId:id,x:100,y:120,life:.5,max:1}];circles=[];draw(w,ctx,()=>{},(_,x,y)=>circles.push([x,y]));assert.equal(circles.length,0,'echo removed '+reason);assert.equal(depth,0);count++;}
 }
}
console.log('Live fallback feedback',count,'checks passed');
