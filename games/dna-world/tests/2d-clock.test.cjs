// Actual production 2D render functions with an instrumented canvas, not a pixel test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/journey.js'),'utf8'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),EC=require('../src/ecology-dna.js')(),MEM=require('../src/memory-dna.js')(),E=require('../src/engine.js')(V,S,M,W,EC,MEM);
const excerpt=(start,end)=>{const i=source.indexOf(start),j=source.indexOf(end,i+start.length);assert(i>=0&&j>i);return source.slice(i,j);};
const code=excerpt('function createSourceTerrain(field)','// The CSS-sized canvas')+excerpt('function sprite(e,scale,now,player=false)','function castField(')+excerpt('function renderSourceField(now)','function bindLegacy(')+excerpt('function render(now)','function combatAim(');
const noop=()=>{},world=E.create(73201,1),field=E.create(73202,1);world.enemies=[];world.memory.npcs=[];world.relays=[];world.drops=[];world.effects=[];world.projectiles=[];field.effects=[];field.projectiles=[];
const trace={poses:[],material:[],rotate:[],gpu:[]},ctx=new Proxy({rotate:a=>trace.rotate.push(a),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const v={...V,request:(g,dir,pose)=>{trace.poses.push(pose);return {width:240,height:196};}};
let sourceTerrainBuilds=0;
const env={document:{createElement:()=>{sourceTerrainBuilds++;return {getContext:()=>({fillRect:noop})};}},w:world,sourceField:field,ctx,E:{...E,sourceFieldStatus:()=>({phase:0,status:'active'})},V:v,EC,MEM,W:1000,H:620,cam:{x:0,y:0},GPU:{project:()=>null,render:(w,t)=>{trace.gpu.push(t);return env.gpuResult;}},gpuOn:()=>env.gpu,createTerrain:()=>({}),camera:noop,size:noop,circle:noop,line:noop,glow:noop,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),draw3DLabels:noop,drawSocialCues:noop,materialFX:noop,castField:noop,materialNode:(n,t)=>trace.material.push(t),roleColor:{},updateView:noop};
const render=new Function('env',`let {document,w,sourceField,ctx,E,V,EC,MEM,W,H,cam,GPU,gpuOn,createTerrain,camera,size,circle,line,glow,clamp,draw3DLabels,drawSocialCues,materialFX,castField,materialNode,roleColor,updateView}=env;let mode='playing',terrain=null,sourceTerrain=null,rendererFailure='',use3D=true;${code};return (t,m)=>{mode=m;render(t);};`)(env);
function sample(t,mode){for(const a of Object.values(trace))a.length=0;render(t,mode);return JSON.parse(JSON.stringify(trace));}
let checked=0;
for(const [m,w] of [['playing',world],['source-field',field]]){
 w.clock=5;w.p.moving=false;w.p.castAnim=0;let a=sample(100,m),b=sample(100.49,m);
 assert(a.poses.length>0&&a.material.length>0);assert.deepEqual(a,b,'paused 2D draws use simulation clock');checked++;
 assert(a.material.every(t=>t===5));assert(a.poses.includes(V.motionPose(w.p.genome,5,false,0)));checked++;
 w.clock=5.22;const c=sample(101,m);assert(c.material.every(t=>t===5.22));assert.notDeepEqual(c,a);checked++;
 w.p.moving=true;w.p.motionTime=1.2;const d=sample(102,m);assert(d.poses.includes(V.motionPose(w.p.genome,1.2,true,0)));checked++;
 env.gpu=true;env.gpuResult=true;const gpu=sample(105,m);assert.deepEqual(gpu.gpu,[105]);assert.equal(gpu.poses.length,0);checked++;
 env.gpuResult=false;const fallback=sample(106,m);assert.deepEqual(fallback.gpu,[106]);assert(fallback.material.every(t=>t===w.clock));assert.deepEqual(fallback.poses,d.poses);checked++;env.gpu=false;
}
assert.equal(sourceTerrainBuilds,1,'paused draws reuse the Source deck');field.coverRevision=(field.coverRevision||0)+1;sample(107,'source-field');assert.equal(sourceTerrainBuilds,2,'cover changes rebuild the Source deck');checked+=2;
console.log('2D simulation clock renderer',{checked});
