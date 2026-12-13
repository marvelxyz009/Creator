const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,...['skill','matter','world','ecology','memory'].map(x=>require('../src/'+x+'-dna.js')()));
const src=fs.readFileSync(process.env.DNA_JOURNEY_SOURCE||path.join(__dirname,'../src/journey.js'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);};
const calls=[],rings=[],circle=(_,x,y,r)=>rings.push([x,y,r]),line=(_,pts)=>calls.push(pts),ctx=new Proxy({}, {get:(o,k)=>o[k]||(()=>{})});
const cast=new Function('ctx','line','circle',cut('function castField(fx,t){','function materialNode')+';return castField;')(ctx,line,circle);
const loop=new Function('w','ctx','circle','line','castField',cut('for(let original of w.effects){','\n ctx.restore();let climate='));
const at=q=>[q.x,q.y-(q.altitude||0)*.65],eq=(a,b)=>assert(a.every((v,i)=>Math.abs(v-b[i])<1e-8),String(a)+" != "+String(b));
const w=E.create(73201,11,'adaptive','stilldunes'),[a,b,c]=w.enemies;w.enemies=[a,b,c];w.p.x=150;w.p.y=150;w.p.altitude=20;
for(const [e,x,y,h] of [[a,210,150,30],[b,260,160,55],[c,300,180,0]]){e.x=x;e.y=y;e.altitude=h;e.hp=e.maxHp=100;e.group=-1;}w.relays.forEach(r=>r.active=false);
assert.equal(E.equippedSkill(w,'Q').shape,'chain');assert(E.castDNA(w,'Q',210,150,30));const event=w.effects.find(f=>f.kind==='dnaCast');assert(event.resolved&&event.spatialAim&&event.points.length===3&&event.points.every(p=>p.outcome==='hit'&&p.contact));assert([a,b,c].every(e=>e.hp<100));
function verify(f,n){calls.length=rings.length=0;const before=JSON.stringify(f);loop({effects:[f]},ctx,circle,line,cast);assert.equal(calls.length,n);assert.equal(JSON.stringify(f),before);}
verify(event,3);let expected=[at(event),...event.points.map(p=>at(p.contact))];calls.forEach((p,i)=>{eq(p[0],expected[i]);eq(p.at(-1),expected[i+1]);});
let count=1;
for(const kind of ['dnaCast','organCast','masteryCast']){
 const f={...event,kind,points:event.points.map((p,i)=>({...p,outcome:i===1?'blocked':'hit'}))};verify(f,2);eq(calls[0].at(-1),at(f.points[0].contact));eq(calls[1][0],at(f.points[0].contact));eq(calls[1].at(-1),at(f.points[2].contact));count++;
 verify({...f,points:f.points.map(p=>({...p,outcome:'blocked'}))},0);assert.equal(rings.length,1);eq(rings[0].slice(0,2),at(f));count++;
}
for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]]){
 const w=E.create(73201,0,'adaptive','stilldunes');w.enemies=[];const start=[w.p.x,w.p.y];E.step(w,{x,y,dodge:true},1/60);const f=w.effects.find(f=>f.kind==='dash');assert(f&&w.p.dodge>0);assert((w.p.x-start[0])*x+(w.p.y-start[1])*y>0);assert(Math.abs(Math.cos(f.a)-x)<1e-8&&Math.abs(Math.sin(f.a)-y)<1e-8);verify(f,2);const [p,q]=calls[0];assert((p[0]-q[0])*x+(p[1]-q[1]-14)*y>0);count++;
}
console.log('Fallback actual chain, confirmed contacts and actual dash',count,'checks passed');
