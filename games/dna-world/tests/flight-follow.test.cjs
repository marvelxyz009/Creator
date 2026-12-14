const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const visual=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8'),source=fs.readFileSync(process.env.DNA_GPU_SOURCE||path.join(__dirname,'../src/gpu-scene.js'),'utf8');
const marker=' function view(e,c){',follow='follow=.60*air*flapWeight';assert.ok(source.includes(follow));
const scope={};new Function('document','performance','globalThis',visual)({createElement:()=>({getContext:()=>({})})},performance,scope);const V=scope.DNAVisual;
function load(s){assert.equal(s.split(marker).length,2);const m={exports:{}};new Function('module',s.replace(marker,' return {pose,transform};\n'+marker))(m);return m.exports({getContext:()=>({})},V);}
const Q=load(source),R=load(process.env.DNA_GPU_REFERENCE?fs.readFileSync(process.env.DNA_GPU_REFERENCE,'utf8'):source.replace(follow,'follow=0*air*flapWeight'));
const diff=(a,b)=>Math.max(...a.map((m,i)=>Math.max(...m.map((v,j)=>Math.abs(v-b[i][j]))))),tol=2e-7,close=(a,b)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
let fixtures=0,flight=0,unchanged=0,blend=0,combat=0,phaseFit=0,wingChecks=0,maxLift=0,maxStep=0;
for(let f=0;f<12;f++)for(const seed of [42,73201])for(const hybrid of [false,true]){
 let g=V.pure(seed,f,0);if(hybrid)g=V.combine(g,V.pure(91821,(f+3)%12,1),.25);
 let d=V.meshData(g,.72);d.legCount=Object.keys(d.rig).filter(k=>/leg/i.test(k)&&d.rig[k].joints).length;d.index=Object.fromEntries(d.groups.map((k,i)=>[k,i]));fixtures++;
 let a={genome:g,altitude:56,waterborne:false,flightActive:true,moving:false,motionTime:3};
 for(const altitude of [-12,0,12,56])for(const flapBlend of [0,.25,1])for(const health of [0,100]){
  a={...a,altitude,waterborne:altitude<0,injury:{appendages:health}};const ctx={flapBlend};let previous=null;
  for(let i=0;i<24;i++){const t=i*Math.PI/144,now=Q.pose(d,a,t,null,0,ctx),old=R.pose(d,a,t,null,0,ctx),eligible=d.mode==='winged'&&altitude>0&&flapBlend>0;
   assert.ok(now.every(q=>q.every(Number.isFinite)));
   if(!eligible){assert.equal(diff(now,old),0,'nonflapping pose changed');unchanged++;continue;}
   const air=altitude===12?.5:1,weight=.60*air*flapBlend*(.25+.75*health/100),bob=d.hover?Math.sin(t*2.2)*.09:Math.sin(t*1.5)*.012,expected=weight*(.055*Math.sin(t*12-.70)-bob),delta=now[0][13]-old[0][13];close(delta,expected);maxLift=Math.max(maxLift,Math.abs(delta));
   if(previous!==null){const step=Math.abs(delta-previous);assert.ok(step<.015,'unbounded frame step');maxStep=Math.max(maxStep,step);}previous=delta;flight++;phaseFit++;
   // All wings retain their existing root attachment; their real articulated matrices remain finite.
   for(const [name,r] of Object.entries(d.rig)){if(!name.startsWith('wing'))continue;const i=d.index[name],p=Q.transform(now[i],[0,0,0]);const parent=r.spineBind;let m=now[0];if(parent){const [x,y,w]=parent;m=now[x].map((v,j)=>v*(1-w)+now[y][j]*w);}const anchor=Q.transform(m,r.pivot);assert.ok(Math.hypot(...p.slice(0,3).map((x,j)=>x-anchor[j]))<1e-5,'wing anchor drift');wingChecks++;}
  }
 }
 if(d.mode!=='winged')continue;
 a={...a,altitude:56,waterborne:false,injury:{appendages:100},flightActive:true};
 for(const t of [0,.21,1.7,18.3])for(const w of [0,.1,.5,.9,1]){const p=Q.pose(d,a,t,null,0,{flapBlend:w}),q=Q.pose(d,{...a,flightActive:false},t,null,0,{flapBlend:w});assert.equal(diff(p,q),0,'paused flap flag changed pose');blend++;}
 for(const t of [0,.21,1.7,18.3]){const active={...a,castAnim:.2,motionDuration:.36,motionStyle:'wing'};const p=Q.pose(d,active,t,null,0,{flapBlend:1}),q=R.pose(d,active,t,null,0,{flapBlend:1});assert.ok(Math.abs(p[0][13]-q[0][13])<.04,'committed action follow-through excessive');combat++;}
}
assert.ok(flight>0&&unchanged>0&&maxLift>.02&&wingChecks>0);console.log('GPU wing-beat body follow-through',{fixtures,flight,unchanged,blend,combat,phaseFit,wingChecks,maxLift,maxStep});
