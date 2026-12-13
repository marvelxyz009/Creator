const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const E=require(process.env.DNA_ENGINE_SOURCE||'../src/engine.js')(scope.DNAVisual,...['skill','matter','world','ecology','memory'].map(x=>require('../src/'+x+'-dna.js')()));
let count=0;
for(const h of [-35,0,35]){
 const w=E.create(73201,0,'adaptive','stilldunes'),e=w.enemies.find(a=>!a.boss);e.altitude=h;e.hp=100;e.shield=40;e.shieldTime=5;w.relays.forEach(r=>r.active=false);
 E.hit(w,e,20,false);let f=w.effects.find(f=>f.kind==='ward');assert(f);assert.equal(f.altitude||0,h);assert.equal(e.hp,100);assert(e.shield<40&&e.shield>0);count++;
 e.shield=0;e.hp=1;E.hit(w,e,20,false);f=w.effects.find(f=>f.kind==='death');assert(f);assert.equal(f.altitude||0,h);assert.equal(e.hp,0);assert(e.dead);assert.equal(w.remains.find(r=>r.id===e.id).altitude,h);count++;
}
for(const h of [-35,0,35]){
 const w=E.create(73201,0,'adaptive','glasswater'),b=E.waterBasin(w);w.p.x=b.x;w.p.y=b.y;w.p.altitude=h;w.p.hp=1;w.p.shield=0;w.p.invuln=0;
 w.echoes=[{id:-1,player:true,wait:.001,amount:100}];E.step(w,{dive:h<0},1/60);
 const f=w.effects.find(f=>f.kind==='death');assert(f);assert.equal(f.altitude||0,w.p.altitude||0);assert.equal(w.status,'defeat');assert.equal(w.p.hp,0);count++;
}
console.log('Ward absorption and death altitude',count,'checks passed');
