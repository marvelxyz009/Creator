const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const visual=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8');
const source=fs.readFileSync(process.env.DNA_GPU_SOURCE||path.join(__dirname,'../src/gpu-scene.js'),'utf8');
const scope={};new Function('document','performance','globalThis',visual)({createElement:()=>({getContext:()=>({})})},performance,scope);const V=scope.DNAVisual;
// Use production pose and all its math, without initializing unrelated shaders or a GL context.
function load(s){const marker=' function view(e,c){';assert.equal(s.split(marker).length,2);const m={exports:{}};new Function('module',s.replace(marker,' return {pose};\n'+marker))(m);return m.exports({getContext:()=>({})},V).pose;}
const pose=load(source),reference=process.env.DNA_GPU_REFERENCE?load(fs.readFileSync(process.env.DNA_GPU_REFERENCE,'utf8')):null;
const times=[0,.17,.49,1.4,7.3,18.7,91.2],maxDiff=(a,b)=>Math.max(...a.map((m,i)=>Math.max(...m.map((v,j)=>Math.abs(v-b[i][j])))));
let fixtures=0,settled=0,alive=0,oldMoving=0,maxOld=0,maxNew=0,transition=0;
for(let f=0;f<12;f++)for(const seed of [42,73201])for(const hybrid of [false,true]){
 let g=V.pure(seed,f,0);if(hybrid)g=V.combine(g,V.pure(91821,(f+3)%12,1),.25);
 let d=V.meshData(g,.72);d.legCount=Object.keys(d.rig).filter(k=>/leg/i.test(k)&&d.rig[k].joints).length;d.index=Object.fromEntries(d.groups.map((k,i)=>[k,i]));fixtures++;
 const a={genome:g,dead:true,deathAge:.72,moving:false,altitude:0,motionTime:2};
 for(const altitude of [-12,0,56]){a.altitude=altitude;a.waterborne=altitude<0;for(const age of [.72,1.2]){a.deathAge=age;const first=pose(d,a,times[0]);for(const t of times.slice(1)){const m=pose(d,a,t),delta=maxDiff(m,first);assert.ok(m.every(q=>q.every(Number.isFinite)));assert.ok(delta<1e-6,`settled corpse changed: ${f}/${seed}/${hybrid} ${altitude}/${age}/${t}: ${delta}`);maxNew=Math.max(maxNew,delta);settled++;if(reference){const old=maxDiff(reference(d,a,t),reference(d,a,0));maxOld=Math.max(maxOld,old);oldMoving+=Number(old>1e-6);}}}
 // The final few frames of settling must approach the same stable matrix smoothly.
 a.deathAge=.72;const final=pose(d,a,3.1);for(const age of [.719,.7199,.71999]){a.deathAge=age;const delta=maxDiff(pose(d,a,3.1),final);assert.ok(delta<.001,`discontinuous settle ${delta}`);transition++;}}
 if(reference){for(const altitude of [-12,0,56])for(const moving of [false,true])for(const t of times){const live={...a,dead:false,deathAge:0,altitude,waterborne:altitude<0,moving,flightActive:altitude>0};assert.equal(maxDiff(pose(d,live,t),reference(d,live,t)),0,'live pose changed');alive++;}}
}
if(reference)assert.ok(oldMoving>0&&maxOld>.1,'fixture did not reproduce original defect');
console.log('GPU corpse settling',{fixtures,settled,transition,alive,oldMoving,maxOld,maxNew});
