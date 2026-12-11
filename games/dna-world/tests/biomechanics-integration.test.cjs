const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,S=require('../src/skill-dna.js')(),M=require('../src/matter-dna.js')(),W=require('../src/world-dna.js')(),E=require('../src/engine.js')(V,S,M,W,null,null),G=require('../src/gpu-scene.js');
let assertions=0;const ok=(x,m)=>{if(!x)throw Error(m);assertions++;},near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
let w=E.create(73201,0,'adaptive','stilldunes');w.p.x=600;w.p.y=450;w.region={...w.region,obstacles:[]};for(let e of w.enemies)e.dead=true;for(let r of w.relays)r.active=false;
let start={x:w.p.x,y:w.p.y},sum=0,prev={...start};
for(let i=0;i<120;i++){E.step(w,{x:i<60?1:0,y:i<60?0:1},1/60);sum+=Math.hypot(w.p.x-prev.x,w.p.y-prev.y);prev={x:w.p.x,y:w.p.y};let q=E.motionState(w,w.p);ok(near(q.travel,sum,1e-5)&&q.speed>=0&&q.speed<=700,'resolved path '+i);}
let save=E.restore(E.serialize(w));ok(save&&E.motionState(save,save.p).travel===0,'transient telemetry not persisted');
for(let i=0;i<12;i++){let a={x:100,y:100,altitude:25,dir:i*.23,genome:V.pure(101+i,i,i%6)},vol=E.anatomicalVolumes(a);ok(vol[0].part==='core'&&vol.length<=5,'zone bounds');
for(let j=0;j<72;j++){let ang=j*Math.PI/36,src={x:100+80*Math.cos(ang),y:100+80*Math.sin(ang),altitude:25+20*Math.sin(ang)},p=E.anatomicalContact(src,a);ok([p.x,p.y,p.altitude,p.normal.x,p.normal.y,p.normal.z].every(Number.isFinite)&&Math.hypot(p.x-a.x,p.y-a.y,p.altitude-a.altitude)<22,'bounded contact');ok(vol.some(z=>z.part===p.part),'expressed anatomy only');}}
let target=w.enemies[0];Object.assign(target,{dead:false,hp:100,maxHp:100,x:w.p.x+50,y:w.p.y,dir:Math.PI,genome:V.pure(73201,0,0),wind:100,cd:100,skillCD:100,injury:{}});
ok(E.queueWeapon(w,target.x,target.y,0),'committed attack');
let impact;for(let i=0;i<30&&!impact;i++){E.step(w,{},1/60);impact=w.effects.find(f=>f.kind==='weaponContact');}
ok(impact&&impact.part==='head'&&impact.contact.part==='head'&&target.hp<100,'actual anatomical weapon hit');ok(E.integrity(target,'head')<100&&E.integrity(target,'axial')===100,'target part damaged');ok(E.lastImpact(target)?.part==='head','reaction follows resolved part');
let pose={hit:.09,injury:{}},neutral=G.spineAngles('Head',pose,0,null,0,'ground'),flinch=G.spineAngles('Head',pose,0,null,0,'ground',{part:'head',strength:1});ok(flinch[2]<neutral[2]-.2,'local head flinch');
for(let i=0;i<300;i++){let phase=i/100,q=G.gaitFoot(phase);ok(Number.isFinite(q.forward)&&q.lift>=0&&Math.abs(q.forward)<=.281,'foot path');if(q.stance)ok(q.lift===0,'stance flat');}
ok(near(G.gaitFoot(.58-1e-7).forward,G.gaitFoot(.58+1e-7).forward,1e-5),'stance-swing continuity');
let feet=new Map(),m=(x,z)=>Float32Array.from([0,0,-1,0,0,1,0,0,1,0,0,0,x,0,z,1]);
let a=G.plantFoot(feet,'foot',m(2,3),[3,0,4],true),b=G.plantFoot(feet,'foot',m(2.1,3),[3.1,0,4],true);ok(near(a[0],-1)&&near(a[2],1)&&near(b[2],.9),'world foot lock through translation and rotation');G.plantFoot(feet,'foot',m(2.1,3),[4,0,4],true);ok(near(feet.get('foot').point[0],3.62),'reach limit slides only excess drift');
G.plantFoot(feet,'foot',m(2.1,3),[4,0,4],true,true);ok(near(feet.get('foot').point[0],4),'explicit reset rebases anchor');
for(const angle of [0,.4,1.1,2.8,-2.1])for(const radius of [.1,.38,.381,.7,2]){
 const cache=new Map(),start=[3,0,4],end=[3+Math.cos(angle)*radius,.12,4+Math.sin(angle)*radius];
 G.plantFoot(cache,'f',m(2,3),start,true);G.plantFoot(cache,'f',m(2,3),end,true);
 const p=cache.get('f').point,expected=Math.max(0,radius-.38);
 ok(near(Math.hypot(p[0]-start[0],p[2]-start[2]),expected),'minimum planar correction');
 ok(Math.hypot(p[0]-end[0],p[2]-end[2])<=.38+1e-9,'bounded anchor drift');
 G.plantFoot(cache,'f',m(2,3),end,true);ok(cache.get('f').point.every((v,i)=>near(v,p[i])),'stationary correction idempotent');
 G.plantFoot(cache,'f',m(2,3),end,false);ok(cache.get('f').point.every((v,i)=>near(v,end[i])),'swing releases anchor');
}
for(let d of [20,160,220,400])for(let profile=0;profile<3;profile++){ok(G.poseCadence(d,true,profile)===0,'active actors full-rate');ok(G.poseCadence(d,false,profile)>=0&&G.poseCadence(d,false,profile)<=1/15,'bounded idle rate');}
let light=G.weightPose(.7,.5,{pitch:.2,lift:.2,flare:1,reach:.2}),heavy=G.weightPose(2.2,.5,{pitch:.2,lift:.2,flare:1,reach:.2});ok(heavy.lift<light.lift&&heavy.recoil>light.recoil&&heavy.reach>light.reach,'weighted follow-through');
console.log({assertions,contacts:864,travel:Math.round(sum),part:impact.part,footSamples:300});


 // Protect soft takeoff and touchdown without sacrificing mid-swing clearance.
 {
  let samples=0;
  for(const stride of [.08,.28,.52])for(const lift of [.05,.16,.3])for(let i=0;i<=2000;i++){
   const phase=i/1000,u=((phase%1)+1)%1,stance=u<.58,s=stance?u/.58:(u-.58)/.42,smooth=s*s*(3-2*s),prior=stance?0:lift*Math.sin(Math.PI*s),q=G.gaitFoot(phase,stride,lift);
   ok(q.stance===stance&&q.forward===(stance?stride*(1-2*s):stride*(-1+2*smooth)),'stance timing and horizontal stride preserved');
   ok(q.lift>=0&&q.lift<=lift+1e-12&&q.lift<=prior+1e-12,'bounded eased clearance');
   if(stance||s>=.15&&s<=.85)ok(Math.abs(q.lift-prior)<1e-12,'stance and middle clearance preserved');
   samples++;
  }
  for(const edge of [.58,1])for(const h of [1e-4,1e-5,1e-6]){
   const x=edge===.58?edge+h:edge-h;
   ok(G.gaitFoot(x).lift/h<.012,'near-zero vertical contact velocity');
  }
  ok(Math.abs(G.gaitFoot(.79).lift-.16)<1e-12,'peak foot clearance unchanged');
  console.log('Eased swing contact',{samples});
 }
