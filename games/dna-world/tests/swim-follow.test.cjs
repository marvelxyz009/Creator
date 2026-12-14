const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const visual=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8'),source=fs.readFileSync(process.env.DNA_GPU_SOURCE||path.join(__dirname,'../src/gpu-scene.js'),'utf8');
const marker=' function view(e,c){',start='if(data.mode==="swimmer"){\n // Wet axial motion',end='bodyPitch+=-.045*swing;}';assert.ok(source.includes(start));
const scope={};new Function('document','performance','globalThis',visual)({createElement:()=>({getContext:()=>({})})},performance,scope);const V=scope.DNAVisual;
function load(s){assert.equal(s.split(marker).length,2);const m={exports:{}};new Function('module',s.replace(marker,' return {pose,transform};\n'+marker))(m);return m.exports({getContext:()=>({})},V);}
const i=source.indexOf(start),j=source.indexOf(end,i)+end.length,legacy='if(data.mode==="swimmer"){bodyYaw+=Math.sin(cycle)*mix(.045,.16,gait)*settling+act.yaw*.55;bodyPitch+=-.045*swing;}';
const Q=load(source),R=load(process.env.DNA_GPU_REFERENCE?fs.readFileSync(process.env.DNA_GPU_REFERENCE,'utf8'):source.slice(0,i)+legacy+source.slice(j));
const diff=(a,b)=>Math.max(...a.map((m,i)=>Math.max(...m.map((v,j)=>Math.abs(v-b[i][j])))));
const close=(a,b,t=2e-6)=>assert.ok(Math.abs(a-b)<t, `${a} != ${b}`);
const yaw=m=>Math.atan2(m[8],m[10]); // first isolate yaw with the third column: Rx roll mixes Y, not X/Z before Ry.
let fixtures=0,wetCases=0,unchanged=0,anchors=0,phaseChecks=0,blendChecks=0,actionChecks=0,maxDelta=0;
for(let f=0;f<12;f++)for(const seed of [42,73201])for(const hybrid of [false,true]){
 let g=V.pure(seed,f,0);if(hybrid)g=V.combine(g,V.pure(91821,(f+3)%12,1),.25);
 let d=V.meshData(g,.72);d.legCount=Object.keys(d.rig).filter(k=>/leg/i.test(k)&&d.rig[k].joints).length;d.index=Object.fromEntries(d.groups.map((k,i)=>[k,i]));fixtures++;
 for(const wet of [0,.25,1])for(const health of [0,100])for(const gait of [0,1]){
 let a={genome:g,altitude:wet?-20:0,waterborne:wet>0,moving:gait>0,motionTime:3,injury:{axial:health}};
 for(let k=0;k<16;k++){const t=k*2*Math.PI/(3.8*16),ctx={wetBlend:wet},p=Q.pose(d,a,t,null,gait,ctx),q=R.pose(d,a,t,null,gait,ctx);assert.ok(p.every(m=>m.every(Number.isFinite)));
 if(d.mode!=='swimmer'||wet===0){assert.equal(diff(p,q),0,'dry or unrelated mode changed');unchanged++;continue;}
 wetCases++;maxDelta=Math.max(maxDelta,diff(p,q));const stroke=t*3.8+3*3.6,cycle=(d.hover?.76*t+.24*3:3)*(3.1+d.genes[2]*.023),expected=wet*(.15*(.35+.65*gait)*(.25+.75*health/100)*Math.sin(stroke+.35)-.07*Math.sin(stroke)-Math.sin(cycle)*(.045+.115*gait));
 // Ry*Rx*Rz gives the third column with x/z ratio tan(yaw), for all roll/pitch values here.
 close(yaw(p[0])-yaw(q[0]),expected);phaseChecks++;
 for(const [name,r] of Object.entries(d.rig)){if(!name.startsWith('fin')&&name!=='tail')continue;let m=p[0];if(r.spineBind){const [x,y,w]=r.spineBind;m=p[x].map((v,j)=>v*(1-w)+p[y][j]*w);}let point=Q.transform(p[d.index[name]],[0,0,0]),anchor=Q.transform(m,r.pivot);assert.ok(Math.hypot(...point.slice(0,3).map((x,j)=>x-anchor[j]))<1e-5);anchors++;}
 }
 }
 if(d.mode!=='swimmer')continue;
 let a={genome:g,altitude:-20,waterborne:true,moving:true,motionTime:3,injury:{axial:100}};
 for(const t of [0,.2,1,3]){let prev=null;for(let k=0;k<=20;k++){const w=k/20,p=Q.pose(d,a,t,null,1,{wetBlend:w});if(prev)assert.ok(diff(p,prev)<.25,'blend discontinuity');prev=p;blendChecks++;}
 const dead={...a,dead:true,deathAge:1.2};assert.equal(diff(Q.pose(d,dead,t,null,1,{wetBlend:1}),R.pose(d,dead,t,null,1,{wetBlend:1})),0);
 const active={...a,castAnim:.2,motionDuration:.36,motionStyle:'tail'};const p=Q.pose(d,active,t,null,1,{wetBlend:1}),q=R.pose(d,active,t,null,1,{wetBlend:1});assert.ok(p.every(m=>m.every(Number.isFinite)));assert.ok(Math.abs(yaw(p[0])-yaw(q[0]))<.4);actionChecks++;
 }
}
assert.ok(wetCases&&unchanged&&anchors&&maxDelta>.02);console.log('GPU swimming body follow-through',{fixtures,wetCases,unchanged,anchors,phaseChecks,blendChecks,actionChecks,maxDelta});
