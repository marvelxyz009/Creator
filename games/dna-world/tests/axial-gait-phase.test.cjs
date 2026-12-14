const assert=require('node:assert/strict');
const scene=require('../src/gpu-scene.js');
const spine=scene.spineAngles, actor={motionTime:2, injury:{axial:100,head:100}}, action={phase:'idle',t:1};
let n=0;const check=(condition,message)=>{assert.ok(condition,message);n++;};
for(const kind of ['Rear','Tail']){
 for(let i=0;i<32;i++){
  const phase=i*Math.PI/16, a=spine(kind,actor,1,action,1,'ground',null,0,phase), b=spine(kind,actor,10,action,1,'ground',null,0,phase);
  check(a.every((v,k)=>Math.abs(v-b[k])<1e-12),`${kind}: planted-distance cycle changes with elapsed time`);
  const c=spine(kind,actor,1,action,1,'ground',null,0,phase+Math.PI);
  check(Math.abs(a[1]+c[1])<1e-12 && Math.abs(a[2]+c[2])<1e-12,`${kind}: opposite phase`);
  const idle=spine(kind,actor,1,action,0,'ground',null,0,phase),idle2=spine(kind,actor,1,action,0,'ground',null,0,phase+1);
  check(idle.every((v,k)=>v===idle2[k]),`${kind}: idle depends on distance`);
  const wet=spine(kind,{...actor,waterborne:true},1,action,1,'swimmer',null,1,phase),wet2=spine(kind,{...actor,waterborne:true},1,action,1,'swimmer',null,1,phase+1);
  check(wet.every((v,k)=>v===wet2[k]),`${kind}: swim depends on dry distance`);
  const base=spine(kind,actor,1,action,.4,'ground',null,0,null),equivalent=spine(kind,actor,1,action,.4,'ground',null,0,4.2);
  check(base.every((v,k)=>Math.abs(v-equivalent[k])<1e-12),`${kind}: no-phase compatibility`);
  const dead={...actor,dead:true,deathAge:.4};const d=spine(kind,dead,1,action,1,'ground',null,0,phase),e=spine(kind,dead,10,action,1,'ground',null,0,phase+1);
  check(d.every((v,k)=>v===e[k]),`${kind}: death drifts`);
  const hit={...actor,hit:.09};const h=spine(kind,hit,1,action,1,'ground',{part:'axial',strength:1},0,phase);
  check(h[1]>a[1]+.1,`${kind}: impact lost`);
 }
}
console.log(JSON.stringify({checks:n}));
