const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const visual=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8'),source=fs.readFileSync(process.env.DNA_GPU_SOURCE||path.join(__dirname,'../src/gpu-scene.js'),'utf8');
const start=' // Grounded weapon anticipation and recovery:',end=' if(mastery){let m=mastery.w,id=mastery.id,wind=mastery.wind;';let i=source.indexOf(start),j=source.indexOf(end,i);assert.ok(i>=0&&j>i);
const scope={};new Function('document','performance','globalThis',visual)({createElement:()=>({getContext:()=>({})})},performance,scope);const V=scope.DNAVisual;
function load(s){let m={exports:{}};new Function('module',s.replace(' function view(e,c){',' return {pose,transform};\n function view(e,c){'))(m);return m.exports({getContext:()=>({})},V);}
const Q=load(source),R=load(process.env.DNA_GPU_REFERENCE?fs.readFileSync(process.env.DNA_GPU_REFERENCE,'utf8'):source.slice(0,i)+source.slice(j));
const diff=(p,q)=>Math.max(...p.map((m,i)=>Math.max(...m.map((v,j)=>Math.abs(v-q[i][j])))));let fixtures=0,checked=0,unchanged=0,changed=0,footDelta=0,footCount=0,excluded=0;
const profiles={blade:[.055,.035,.035,.022],pike:[.0325,.0275,.020,.015],bow:[.026,.016,.018,.010],focus:[.035,.020,.026,.015]};
for(let f=0;f<12;f++)for(const seed of [42,73201])for(const hybrid of [false,true]){
 let g=V.pure(seed,f,0);if(hybrid)g=V.combine(g,V.pure(91821,(f+3)%12,1),.25);let d=V.meshData(g,.72);d.legCount=Object.keys(d.rig).filter(k=>/leg/i.test(k)&&d.rig[k].joints).length;d.index=Object.fromEntries(d.groups.map((k,i)=>[k,i]));fixtures++;
 for(const [weapon,profile] of Object.entries(profiles))for(const phase of ['windup','release'])for(let k=0;k<=10;k++){
  let x=k/10,a={genome:g,altitude:0,moving:false,motionTime:3,...(phase==='windup'?{weaponQueue:{style:weapon,wait:1-x,total:1}}:{castAnim:1-x,motionDuration:1,motionStyle:weapon})},p=Q.pose(d,a,1,weapon,0,{mass:1.2}),q=R.pose(d,a,1,weapon,0,{mass:1.2}),v=diff(p,q);checked++;assert.ok(p.every(m=>m.every(Number.isFinite)));
  let eligible=d.legCount>=2&&['ground','upright','rooted'].includes(d.mode),u=phase==='windup'?x:Math.max(0,Math.min(1,(.36+.64*x-.56)/.44)),load=Math.sin(Math.PI*u)**2*(.65+.35/3),n=phase==='windup'?0:2;
  if(!eligible||load<1e-10){assert.equal(v,0);unchanged++;continue;}
  changed++;assert.ok(v>0&&v<.25);assert.ok(Math.abs(p[0][13]-q[0][13]+load*profile[n])<2e-6);assert.ok(Math.abs(p[0][12]-q[0][12]+load*profile[n+1])<2e-6);
  for(const [name,r] of Object.entries(d.rig)){if(!/leg/i.test(name)||!r.joints)continue;let id=d.index[name+'$lower'],pp=Q.transform(p[id],r.joints[2]),qq=R.transform(q[id],r.joints[2]),z=Math.hypot(...pp.slice(0,3).map((v,i)=>v-qq[i]));assert.ok(z<.025);footDelta=Math.max(footDelta,z);footCount++;}
 }
 const a={genome:g,altitude:0,moving:false,motionTime:3,weaponQueue:{style:'blade',wait:.5,total:1}};
 for(const [actor,weapon,gait,ctx] of [[{...a,altitude:24},'blade',0,{}],[{...a,waterborne:true},'blade',0,{wetBlend:1}],[{...a,moving:true},'blade',1,{}],[{...a,dead:true,deathAge:1},'blade',0,{}],[{...a,hit:.09},'blade',0,{}],[a,'pike',0,{}],[a,null,0,{}]]){assert.equal(diff(Q.pose(d,actor,1,weapon,gait,ctx),R.pose(d,actor,1,weapon,gait,ctx)),0);excluded++;}
}
assert.ok(changed&&unchanged&&footCount);console.log('Weapon stance transfer',{fixtures,checked,unchanged,changed,excluded,footDelta,footCount});
