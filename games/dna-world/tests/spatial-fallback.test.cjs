// Execute the actual fallback canvas effect loop, recording geometry without a DOM.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../src/journey.js'),'utf8');
const start=source.indexOf('for(let original of w.effects)'),end=source.indexOf('\n ctx.restore();let climate=',start);
assert(start>=0&&end>start);const draw=new Function('w','ctx','line','circle',source.slice(start,end));
const ctx={save(){},restore(){}};let lines=[],circles=[],count=0;
for(const kind of ['ecoCare','ecoHunt','ecoPack','ecoGift','link','matterLink','pushTrace'])for(const [altitude,targetAltitude] of [[-28,42],[0,0]]){
 const f={kind,x:100,y:200,tx:140,ty:240,altitude,targetAltitude,r:30,color:'#aabbcc',life:.5,max:1};const before=JSON.stringify(f);lines=[];circles=[];
 draw({effects:[f]},ctx,(_,p)=>lines.push(p),(_,x,y)=>circles.push([x,y]));assert.equal(JSON.stringify(f),before,'event remains immutable');
 const h=kind==='link'?20:0,a=[100,200-altitude*.65-h],b=[140,240-targetAltitude*.65-h];assert(lines.some(p=>JSON.stringify(p)===JSON.stringify([a,b])||JSON.stringify(p)===JSON.stringify([b,a])),kind+' projected endpoints');count++;
}
for(const altitude of [-28,42]){circles=[];draw({effects:[{kind:'phenomenon',x:100,y:200,altitude,ground:true,r:30,color:'#aabbcc',life:.5,max:1}]},ctx,()=>{},(_,x,y)=>circles.push([x,y]));assert(circles.every(p=>p[1]===200));count++;}
console.log('Spatial fallback',count,'cases passed');
