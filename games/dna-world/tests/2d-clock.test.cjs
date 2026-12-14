// Actual production 2D render functions with an instrumented canvas, not a pixel test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/journey.js'),'utf8'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),EC=require('../src/ecology-dna.js')(),MEM=require('../src/memory-dna.js')(),E=require('../src/engine.js')(V,S,M,W,EC,MEM);
const excerpt=(start,end)=>{const i=source.indexOf(start),j=source.indexOf(end,i+start.length);assert(i>=0&&j>i);return source.slice(i,j);};
const code=excerpt('function createWorldTerrain(world)','// The physical Source field')+excerpt('function createSourceTerrain(field)','// The CSS-sized canvas')+excerpt('function sprite(e,scale,now,player=false)','function castField(')+excerpt('function renderSourceField(now)','function bindLegacy(')+excerpt('function render(now)','function combatAim(');
const noop=()=>{},world=E.create(73201,1),field=E.create(73202,1);world.enemies=[];world.memory.npcs=[];world.relays=[];world.drops=[];world.effects=[];world.projectiles=[];field.effects=[];field.projectiles=[];
const trace={poses:[],material:[],rotate:[],gpu:[],lines:[],arcs:[]},ctx=new Proxy({rotate:a=>trace.rotate.push(a),arc:(...args)=>{if(args[0]===211)trace.arcs.push(args);},createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const v={...V,request:(g,dir,pose)=>{trace.poses.push(pose);return {width:240,height:196};}};
let sourceTerrainBuilds=0,worldTerrainBuilds=[];
const env={document:{createElement:()=>{sourceTerrainBuilds++;return {getContext:()=>({fillRect:noop})};}},w:world,sourceField:field,ctx,E:{...E,sourceFieldStatus:()=>({phase:0,status:'active'})},V:v,EC,MEM,W:1000,H:620,cam:{x:0,y:0},GPU:{project:()=>null,render:(w,t)=>{trace.gpu.push(t);return env.gpuResult;}},gpuOn:()=>env.gpu,createTerrain:(region,active)=>{worldTerrainBuilds.push({region,active});return {};},camera:noop,size:noop,circle:noop,line:(c,ps,color,width)=>{if(color==='#13c7eb')trace.lines.push({ps,color,width});},glow:noop,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),draw3DLabels:noop,drawSocialCues:noop,materialFX:noop,castField:noop,materialNode:(n,t)=>trace.material.push(t),roleColor:{},updateView:noop};
const scene=require('../src/gpu-scene.js');
const render=new Function('env','globalThis',`let {document,w,sourceField,ctx,E,V,EC,MEM,W,H,cam,GPU,gpuOn,createTerrain,camera,size,circle,line,glow,clamp,draw3DLabels,drawSocialCues,materialFX,castField,materialNode,roleColor,updateView}=env;let mode='playing',terrain=null,sourceTerrain=null,rendererFailure='',use3D=true;${code};return (t,m)=>{mode=m;render(t);};`)(env,{createDNAGPUScene:scene});
function sample(t,mode){for(const a of Object.values(trace))a.length=0;render(t,mode);return JSON.parse(JSON.stringify(trace));}
let checked=0;
for(const [m,w] of [['playing',world],['source-field',field]]){
 w.clock=5;w.p.moving=false;w.p.castAnim=0;let a=sample(100,m),b=sample(100.49,m);
 assert(a.poses.length>0&&a.material.length>0);assert.deepEqual(a,b,'paused 2D draws use simulation clock');checked++;
 assert(a.material.every(t=>t===5));assert(a.poses.includes(V.motionPose(w.p.genome,5,false,0)));checked++;
 w.clock=5.22;const c=sample(101,m);assert(c.material.every(t=>t===5.22));assert.notDeepEqual(c,a);checked++;
 w.p.moving=true;w.p.motionTime=1.2;const d=sample(102,m);const continuous=['winged','swimmer','hover','radial','colonial'].includes(V.frames[w.p.genome.family].locomotion), expected=1+Math.floor((continuous?w.clock:1.2)*(5.2+(w.p.genome.genes?.[2]||50)*.042))%6;assert(d.poses.includes(expected),'moving sprite uses the correct simulation or locomotion clock');checked++;if(continuous){assert.deepEqual(d.poses,c.poses,'continuous sprite does not jump when movement starts');checked++;}
 env.gpu=true;env.gpuResult=true;const gpu=sample(105,m);assert.deepEqual(gpu.gpu,[105]);assert.equal(gpu.poses.length,0);checked++;
 env.gpuResult=false;const fallback=sample(106,m);assert.deepEqual(fallback.gpu,[106]);assert(fallback.material.every(t=>t===w.clock));assert.deepEqual(fallback.poses,d.poses);checked++;env.gpu=false;
}
assert.equal(sourceTerrainBuilds,1,'paused draws reuse the Source deck');field.coverRevision=(field.coverRevision||0)+1;sample(107,'source-field');assert.equal(sourceTerrainBuilds,2,'cover changes rebuild the Source deck');checked+=2;

assert.equal(worldTerrainBuilds.length,1,'paused draws reuse ordinary terrain');
assert.equal(worldTerrainBuilds[0].region,world.region,'seeded region retained');
assert.deepEqual(worldTerrainBuilds[0].active,E.regionObstacles(world),'active cover supplied');
world.coverRevision=(world.coverRevision||0)+1;sample(108,'playing');
assert.equal(worldTerrainBuilds.length,2,'cover revision rebuilds ordinary terrain once');
sample(109,'playing');assert.equal(worldTerrainBuilds.length,2,'ordinary terrain revision stamped');
checked+=5;

// Actual render branch: shared directional wake geometry, 2D altitude projection,
// launch heading rather than live actor facing, fade, pause and no effect mutation.
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
const modes=['wing','axial','stride','root','tendril','mass','flux'],signatures=new Set();
for(const mode of modes)for(const heading of [0,Math.PI/2,-Math.PI/3])for(const altitude of [-12,0,24]){
 const fx={kind:'traversalBurst',x:211,y:189,altitude,mode,a:heading,color:'#13c7eb',life:.18,max:.36};
 world.effects=[fx];world.p.dir=heading+1.7;
 const snapshot=JSON.stringify(fx),a=sample(110,'playing'),b=sample(115,'playing'),wake=scene.traversalWake(mode,.5,heading);
 const lines=a.lines,arc=a.arcs.find(q=>Math.abs(q[0]-fx.x)<1e-8);
 assert.equal(lines.length,4,'four anatomy-specific wake strokes');assert.ok(arc);near(arc[1],fx.y-(altitude+.09*28)*.65);
 for(let i=0;i<4;i++){const q=wake[i],l=lines[i];for(const [k,v] of [[0,q.a],[1,q.b]]){near(l.ps[k][0],fx.x+28*v[0]);near(l.ps[k][1],fx.y-altitude*.65+28*(v[2]-.65*v[1]));}near(l.width,Math.max(1,q.width*14));}
 assert.deepEqual(a,b,'paused effects preserve launch geometry');assert.equal(JSON.stringify(fx),snapshot);checked++;
 if(heading===0&&altitude===0)signatures.add(JSON.stringify(lines));
}
assert.equal(signatures.size,7,'all seven locomotion modes differ');checked++;
world.effects=[];sample(116,'playing');assert.equal(trace.lines.length,0);checked++;

// Guard impact must show the actual guarded sector and remain at the contact event altitude,
// even if the actor turns after blocking. Radial guards retain their full circle.
for(const [defenseId,sides,halfAngle] of [['root',6,.8],['flux',10,Math.PI],['mass',4,1.12]])
 for(const heading of [0,Math.PI/2,-Math.PI/3])for(const altitude of [-12,0,24]){
 const fx={kind:'defenseContact',x:211,y:189,altitude,defenseId,a:heading,halfAngle,color:'#13c7eb',life:.21,max:.42};
 world.effects=[fx];world.p.dir=heading+1.7;const saved=JSON.stringify(fx),a=sample(120,'playing'),b=sample(125,'playing');
 const arc=a.arcs.find(q=>q[0]===fx.x);assert.ok(arc,'directional guard impact arc');
 near(arc[1],fx.y-(altitude+.55*28)*.65);near(arc[2],1.1*28);near(arc[3],heading-halfAngle);near(arc[4],heading+halfAngle);
 assert.equal(a.lines.length,1);const ring=a.lines[0].ps;assert.equal(ring.length,sides+1);assert.deepEqual(ring[0],ring.at(-1));
 for(const q of ring)near(Math.hypot(q[0]-fx.x,q[1]-(fx.y-(altitude+.12*28)*.65)),(.42+.5*.55)*28);
 assert.deepEqual(a,b,'paused guard contact');assert.equal(JSON.stringify(fx),saved);checked++;
}
world.effects=[];sample(126,'playing');assert.equal(trace.arcs.length,0);assert.equal(trace.lines.length,0);checked++;
console.log('2D simulation clock renderer',{checked});
