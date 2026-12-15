/* Native WebGL2 scene. One indexed draw per visible rigged creature. */
function solveLimb(rest,target,bend){
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1));
 let [A,B,C]=rest,L1=len(sub(B,A)),L2=len(sub(C,B)),d0=sub(target,A),d= Math.max(Math.abs(L1-L2)+.0001,Math.min(L1+L2-.0001,len(d0))),dir=len(d0)<1e-6?unit(sub(C,A)):unit(d0),preferred=bend||sub(B,A),side=sub(preferred,mul(dir,dot(preferred,dir)));
 if(len(side)<.001)side=cross(dir,Math.abs(dir[1])<.9?[0,1,0]:[1,0,0]);side=unit(side);
 let along=(L1*L1-L2*L2+d*d)/(2*d),height=Math.sqrt(Math.max(0,L1*L1-along*along)),J=add(A,add(mul(dir,along),mul(side,height))),end=add(A,mul(dir,d));
 return {start:A,joint:J,end,lengths:[L1,L2],clamped:Math.abs(d-len(d0))>.001};
}
function makeSurfaceAtlas(size=128){
 const out=new Uint8Array(size*size*4),clamp=v=>Math.max(0,Math.min(1,v)),tau=Math.PI*2,fract=v=>v-Math.floor(v),smooth=v=>v*v*(3-2*v),mix=(a,b,t)=>a+(b-a)*t;
 function hash(x,y,salt=0){let h=(Math.imul(x+193,374761393)^Math.imul(y+419,668265263)^Math.imul(salt+11,1597334677))>>>0;h=Math.imul(h^(h>>>13),1274126177)>>>0;return ((h^(h>>>16))>>>0)/4294967295;}
 // Periodic value noise: coarse mottling does not jump at tile or lattice boundaries.
 function noise(u,v,cells,salt,rows=cells){let x=u*cells,y=v*rows,i=Math.floor(x),j=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y)),wrapX=k=>((k%cells)+cells)%cells,wrapY=k=>((k%rows)+rows)%rows;return mix(mix(hash(wrapX(i),wrapY(j),salt),hash(wrapX(i+1),wrapY(j),salt),a),mix(hash(wrapX(i),wrapY(j+1),salt),hash(wrapX(i+1),wrapY(j+1),salt),a),b);}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let u=(x+.5)/size,v=(y+.5)/size,macro=noise(u,v,4,1),grain=noise(u,v,32,2),fine=hash(x,y,3),warpedU=u+.025*(noise(u,v,8,4)-.5),warpedV=v+.018*(noise(u,v,8,5)-.5);
  let row=Math.floor(warpedV*16),scute=Infinity;for(let rr=row-1;rr<=row+1;rr++){let sx=fract(warpedU*16+(rr%2)*.5)-.5,sy=warpedV*16-(rr+.5);scute=Math.min(scute,Math.hypot(sx,sy*.84));}let seam=smooth(clamp((scute-.30)/.20));
  let pore=smooth(clamp((.29-noise(u,v,48,12))/.22)),ridge=smooth(clamp((scute-.23)/.08))*(1-smooth(clamp((scute-.32)/.10)));
  let skin=.72-.33*seam+.17*(macro-.5)+.11*(grain-.5)+.045*(fine-.5)+.06*ridge-.09*pore;
  let flow=u*5+v*2+.30*noise(u,v,8,6),lamella=smooth(clamp((Math.sin(tau*(flow*3+.18*noise(u,v,16,13)))-.35)/.65));
  let shell=.62+.23*(macro-.5)+.17*(grain-.5)+.10*Math.sin(tau*flow)-.10*smooth(clamp((.18-grain)/.18))+.035*(fine-.5)-.08*lamella;
  // Directional brushed grain instead of nearly uniform full-width bands. Both axes wrap.
  let brush=noise(u,v,8,9,48),metal=.58+.24*(brush-.5)+.16*(noise(u,v,4,10)-.5)+.12*(macro-.5)+.06*Math.sin(tau*(v*24+.65*noise(u,v,8,7)))+.065*(fine-.5);
  let soil=.56+.30*(macro-.5)+.23*(noise(u,v,16,8)-.5)+.12*(grain-.5)+.06*(fine-.5);
  let i=(y*size+x)*4;out[i]=Math.round(clamp(skin)*255);out[i+1]=Math.round(clamp(shell)*255);out[i+2]=Math.round(clamp(metal)*255);out[i+3]=Math.round(clamp(soil)*255);
 }return out;
}
// Local wake strokes follow the launch heading and inherited traversal mode.
function traversalWake(mode,t,heading){
 t=Math.max(0,Math.min(1,Number.isFinite(t)?t:0));heading=Number.isFinite(heading)?heading:0;
 const d=[Math.cos(heading),Math.sin(heading)],side=[-d[1],d[0]],reach=.32+.72*t,spread=.22+.25*t,strokes=[];
 const point=(back,lateral,height)=>[-d[0]*back+side[0]*lateral,height,-d[1]*back+side[1]*lateral];
 const stroke=(a,b,width)=>strokes.push({a:point(...a),b:point(...b),width});
 if(mode==="wing")for(const s of [-1,1]){stroke([.10,s*.12,.28],[reach,s*spread*1.7,.18],.14);stroke([.26,s*.08,.10],[reach*.90,s*spread,.065],.07);}
 else if(mode==="axial")for(let i=0;i<4;i++){let q=i/4,k=(i+1)/4;stroke([reach*q,Math.sin(q*Math.PI*2)*spread,.10],[reach*k,Math.sin(k*Math.PI*2)*spread,.065],.11);}
 else if(mode==="root"||mode==="tendril")for(const s of [-1,1]){let bend=mode==="root"?.10:.22;stroke([.10,s*.12,.065],[reach*.55,s*(spread+bend),.09],.10);stroke([reach*.55,s*(spread+bend),.09],[reach,s*spread*.65,.065],.065);}
 else if(mode==="mass")for(const s of [-1,1]){stroke([.12,s*.18,.08],[reach,s*spread,.07],.18);stroke([.30,s*.28,.06],[reach*.75,s*spread*1.5,.06],.09);}
 else if(mode==="stride")for(const s of [-1,1]){stroke([.08,s*.18,.09],[reach,s*.25,.06],.11);stroke([.30,s*.28,.12],[reach*.78,s*.32,.07],.06);}
 else for(const s of [-1,1]){stroke([.05,s*.08,.16],[reach*.6,s*spread,.28],.11);stroke([reach*.6,s*spread,.28],[reach,s*.10,.08],.075);}
 return strokes;
}
// A contact pose is reached at the simulation release boundary, never by advancing game time.
function choreographyT(kind,phase,t){
 let cl=(v,a,b)=>Math.max(a,Math.min(b,v)),peak={blade:.50,pike:.50,bow:.50,bite:.50,wing:.48,tail:.49,grasp:.47,arc:.49,beam:.46,focus:.46,chain:.45,radial:.44,self:.40,natural:.48}[kind]??.46;
 // The short pike windup needs time for the long two-handed thrust; keep the release keyframe exact.
 if(phase==="windup"){let u=cl(t/.36,0,1),prep=kind==="pike"?.45:.76;return u<=prep?.36*u/prep:.36+(peak-.36)*(u-prep)/(1-prep);}
 if(phase==="release")return peak+(1-peak)*cl((t-.36)/.64,0,1);
 return 1;
}
function boundedContactDirection(current,desired,limit=.20){
 const norm=v=>{let n=Math.hypot(...v);return Number.isFinite(n)&&n>1e-8?v.map(x=>x/n):null;},a=norm(current),b=norm(desired);
 if(!a||!b)return a||[1,0,0];
 const cap=Number.isFinite(limit)?Math.max(0,Math.min(Math.PI,limit)):0;
 if(cap===0)return a;
 const dot=Math.max(-1,Math.min(1,a.reduce((n,v,i)=>n+v*b[i],0))),angle=Math.acos(dot);
 if(angle<=cap)return b;
 // Project onto the turn plane; avoid cancellation of the two slerp terms near pi.
 let tangent=norm(b.map((v,i)=>v-dot*a[i]));
 if(!tangent){let k=0;for(let i=1;i<3;i++)if(Math.abs(a[i])<Math.abs(a[k]))k=i;tangent=norm(a.map((v,i)=>Number(i===k)-a[k]*v));}
 if(!tangent)return a;
 return norm(a.map((v,i)=>v*Math.cos(cap)+tangent[i]*Math.sin(cap)))||a;
}
function sampleAction(actor,weaponId=null,choreography=false){
 const zero=[0,0,0,0,0,0,0,0,0,0],cl=(v,a,b)=>Math.max(a,Math.min(b,v)),curves={
 blade:[[-.07,-.07,-.23,.08,-.17,.23,-.95,.38,.3,0],[.17,.03,.19,-.10,.23,.09,.78,-.12,1,0],[.08,-.015,.11,-.04,.12,.05,1.03,-.06,.5,0]],
 pike:[[-.07,-.035,-.07,.045,-.18,.07,-.06,.04,.24,0],[.19,.015,.03,-.085,.31,.02,.04,-.02,.68,0],[.09,-.01,.02,-.03,.16,.02,.02,0,.3,0]],
 bow:[[-.035,-.025,-.07,.02,-.05,.15,0,.08,.28,1],[.045,.03,.025,-.04,.10,.11,0,.025,.64,0],[.02,0,.02,-.01,.04,.06,0,0,.25,0]],
 focus:[[-.02,-.045,.02,.03,-.02,.26,-.08,.40,.4,0],[.04,.10,.08,-.07,.20,.30,.10,.55,1,0],[.03,.05,.03,-.03,.13,.16,.04,.28,.55,0]],
 arc:[[-.065,-.055,-.18,.08,-.12,.16,-.72,.24,.38,0],[.14,.04,.18,-.10,.22,.14,.68,.03,1,0],[.055,.01,.09,-.03,.08,.06,.92,0,.5,0]],
 beam:[[-.06,-.025,0,.055,-.1,.11,0,.10,.35,0],[.12,.025,0,-.065,.28,.15,0,.04,.90,0],[.06,.01,0,-.03,.12,.07,0,.02,.45,0]],
 radial:[[-.02,-.10,0,.05,-.08,.18,0,.23,.40,0],[.025,.15,.04,-.05,.14,.27,.15,.33,1,0],[0,.055,0,0,.06,.11,.05,.16,.56,0]],
 chain:[[-.02,-.04,-.10,.035,-.06,.18,-.20,.15,.40,0],[.085,.065,.10,-.05,.21,.19,.22,.14,1,0],[.04,.02,-.05,-.02,.10,.08,-.12,.06,.6,0]],
 self:[[0,-.06,0,.035,-.08,.12,0,.24,.35,0],[0,.09,0,-.025,.02,.29,0,.50,.86,0],[0,.04,0,0,.015,.12,0,.24,.42,0]],
 bite:[[-.12,-.10,-.06,.11,-.05,.02,0,0,.25,0],[.34,.07,.02,-.20,.07,.02,0,0,1,0],[.14,-.04,0,.055,.04,0,0,0,.30,0]],
 wing:[[-.045,-.10,-.05,.04,-.08,.08,0,0,.15,0],[.11,.20,.06,-.14,.16,.16,0,0,1,0],[.06,.06,.03,-.04,.05,.10,0,0,.45,0]],
 tail:[[-.02,-.025,-.34,.05,-.02,.04,0,0,.35,0],[.12,.035,.42,-.08,.10,.03,0,0,1,0],[.05,.02,.17,.02,.04,0,0,0,.45,0]],
 grasp:[[-.06,-.06,-.06,.07,-.12,.10,0,0,.18,0],[.10,.085,.05,-.09,.23,.25,0,0,1,0],[-.10,.005,.025,.04,-.15,.10,0,0,.55,0]],
 natural:[[-.08,-.075,-.10,.08,-.08,.04,-.12,.08,.32,0],[.17,.045,.06,-.10,.18,.09,.12,-.03,1,0],[.06,.015,.04,-.035,.07,.035,.06,0,.45,0]]
 };let q=actor.weaponQueue||actor.castQueue||actor.bioPlan||actor.queued,kind=q?.style||q?.k?.shape||actor.motionStyle||weaponId||"natural",phase="idle",t=1;
 if(q){phase="windup";t=.36*cl(1-q.wait/Math.max(.001,q.total||q.wait),0,1);}else if(actor.wind>0){kind="natural";phase="windup";t=.36*cl(1-actor.wind/(actor.boss?.64:.40),0,1);}else if(actor.castAnim>0){phase="release";t=.36+.64*cl(1-actor.castAnim/(actor.motionDuration||.36),0,1);}
 let visualT=choreography?choreographyT(kind,phase,t):t,frames=[zero,...(curves[kind]||curves.natural),zero],times=[0,.36,.50,.68,1],i=0;while(i<3&&visualT>times[i+1])i++;let f=cl((visualT-times[i])/(times[i+1]-times[i]),0,1);f=f*f*(3-2*f);let v=frames[i].map((x,j)=>x+(frames[i+1][j]-x)*f);
 let combo=q?.combo??actor.motionCombo??0;if(kind==="blade"||kind==="pike"){if(combo===1){v[2]*=-1;v[6]*=-1;v[4]*=.91;v[7]*=-.6;}else if(combo===2){v[0]*=1.18;v[3]*=1.28;v[5]+=.18*v[8];v[7]+=.32*v[8];}}else if(kind==="bow"){if(combo===1){v[9]*=.68;v[4]*=.85;v[5]*=.8;}else if(combo===2){v[9]*=1.28;v[4]*=1.20;v[3]*=1.2;v[8]*=1.18;}}else if(kind==="focus"){if(combo===1){v[2]*=-1.45;v[5]*=.9;v[8]*=.90;}else if(combo===2){v[1]*=1.4;v[5]*=1.26;v[7]*=1.18;v[8]*=1.22;}}return {kind,phase,t,visualT,choreography,combo,lunge:v[0],lift:v[1],yaw:v[2],pitch:v[3],reach:v[4],raise:v[5],weaponYaw:v[6],weaponPitch:v[7],flare:v[8],draw:v[9]};
}
// v0.30C1: distal joint flex follows the proximal motion with phase lag.
// The three angles are local to the appendage hinge, in radians.
// Idle and active swimming share phase: motionTime accumulates only during resolved movement.
// Ground gait uses accumulated movement; hover has a continuous idle component.
// Terrain bounds include negative elevations (basin plants) and all raised geometry.
// Position-seeded visual forms do not consume the region's placement RNG.
function terrainForm(seed,x,z){
 let h=(seed>>>0)^Math.imul(Math.round(x*1024),0x9e3779b1)^Math.imul(Math.round(z*1024),0x85ebca6b);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);h=(h^(h>>>16))>>>0;
 const r=()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296;};
 return {turn:r()*Math.PI*2,aspect:.64+r()*.36,height:.84+r()*.32,lean:.08+r()*.27,spread:.80+r()*.20,twist:(r()-.5)*.9};
}
// Biome-specific ground inlays. All vertices stay inside the original stratum;
// no collision, water depth, navigation or simulation changes.
function terrainGroundMotifs(id,x,z,rx,rz,cs,sn){
 const items=[],point=([u,v])=>[x+u*rx*cs-v*rz*sn,z+u*rx*sn+v*rz*cs];
 const add=(poly,color,weight)=>{
  let vertices=poly.map(point),area=vertices.reduce((a,p,i)=>{let q=vertices[(i+1)%vertices.length];return a+p[0]*q[1]-q[0]*p[1]},0);
  if(area>0)vertices.reverse(); // clockwise in XZ gives upward-facing normal
  items.push({vertices,color,weight});
 };
 if(id==="lumen"){
  add([[-.48,-.023],[.48,-.023],[.48,.023],[-.48,.023]],"#729a59",.43);
  for(let i=0;i<3;i++)for(let sign of [-1,1]){
   const u=-.35+i*.24,v=sign;
   add([[u,.024*v],[u-.025,.12*v],[u+.12,.32*v],[u+.17,.13*v],[u+.09,.024*v]],i===1?"#8aab65":"#587d52",.42);
  }
 }else if(id==="glasswater"){
  for(let i=0;i<3;i++){
   const u=-.31+i*.30,v=i%2===0?1:-1;
   const a=[u-.10,-.28*v],b=[u+.08,-.06*v],c=[u+.03,.28*v],d=[u-.04,.02*v];
   add([a,b,d],"#96b9c5",.46);add([b,c,d],"#344e70",.46);
  }
 }else{
  for(let j=-1;j<=1;j++){
   let xs=[-.42,-.14,.14,.42],line=xs.map(u=>[u,j*.21+.17*u*u]);
   for(let i=1;i<line.length;i++){let a=line[i-1],b=line[i];
    add([[a[0],a[1]-.025],[b[0],b[1]-.025],[b[0],b[1]+.025],[a[0],a[1]+.025]],j===0?"#c0a170":"#ad8356",.47);
   }
  }
 }
 return items;
}
// Shared low-profile ground strata: deterministic, region-specific and strictly cosmetic.
function terrainGroundPatches(reg){
 const colors=reg.id==="lumen"?["#3d6950","#526a3e","#244f43"]:reg.id==="glasswater"?["#506c7a","#44566d","#608c9c"]:["#80644b","#6c4c38","#a2845b"],patches=[];
 for(let row=0;row<7;row++)for(let col=0;col<10;col++){
  const f=terrainForm(reg.seed^0x6d3a921b,col,row),x=72+col*144+Math.cos(f.turn)*12,z=68+row*130+Math.sin(f.turn)*10;
  const rx=36+f.aspect*15,rz=reg.id==="stilldunes"?13+f.spread*9:reg.id==="glasswater"?20+f.aspect*13:28+f.spread*12;
  if(reg.water&&Math.hypot(x-reg.water.x,z-reg.water.y)<reg.water.radius+rx+8)continue;
  if((reg.obstacles||[]).some(o=>Math.hypot(x-o.x,z-o.y)<o.r+rx+5))continue;
  if([reg.spawn,...(reg.relays||[]),reg.sanctuary].some(q=>q&&Math.hypot(x-q.x,z-q.y)<rx+38))continue;
  const angle=reg.id==="stilldunes"?.28+f.twist*.32:f.turn,cs=Math.cos(angle),sn=Math.sin(angle),outer=[];
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,k=.82+.18*Math.sin(i*2.399+f.turn),px=Math.cos(a)*rx*k,pz=Math.sin(a)*rz*k;outer.push([x+px*cs-pz*sn,z+px*sn+pz*cs]);}
  patches.push({x,z,outer,inner:outer.map(p=>[x+(p[0]-x)*.55,z+(p[1]-z)*.55]),color:colors[(col+row*2+Math.floor(f.turn*3))%3],motifs:terrainGroundMotifs(reg.id,x,z,rx,rz,cs,sn)});
 }
 return patches;
}
// Curved alien foliage: shared tapered surface with a raised centre vein.
// The caller supplies the old branch/plant endpoints, so no new collision or RNG.
function terrainFrondGeometry(base,tip,width,camber){
 const d=tip.map((v,i)=>v-base[i]),len=Math.hypot(...d),h=Math.hypot(d[0],d[2]);
 if(!Number.isFinite(len)||len<1e-5||!Number.isFinite(width)||width<=0)throw Error("Invalid terrain frond");
 const side=h>1e-5?[-d[2]/h,0,d[0]/h]:[1,0,0],w=Math.min(width,len*.42),rise=Math.max(0,Math.min(camber,len*.15)),points=[base.slice()];
 for(const [t,span] of [[.28,.74],[.65,1]]){
  const center=base.map((v,i)=>v+d[i]*t);center[1]+=Math.sin(Math.PI*t)*rise;
  for(const s of [1,0,-1])points.push(center.map((v,i)=>v+side[i]*w*span*s-(i===1&&s!==0?rise*.65*span:0)));
 }
 points.push(tip.slice());
 return {points,faces:[[0,1,2],[0,2,3],[1,4,5],[1,5,2],[2,5,6],[2,6,3],[4,7,5],[5,7,6]]};
}
// Five leaves emerge along the actual distal branch, rather than all sharing one root.
// Retain five RNG draws and forty triangles per branch so unrelated seeded scenery is unchanged.
function terrainCanopyFronds(base,tip,angle,R,form,rng){
 const leaves=[],width=Math.max(.14,Math.min(.25,R*.18))*form.spread;
 for(let k=0;k<5;k++){
  const t=[.16,.32,.53,.73,.92][k],side=k%2===0?1:-1,a=angle+(k===4?form.twist*.25:side*(.91+.16*(k%2)));
  const root=base.map((v,i)=>v+(tip[i]-v)*t),length=(k===4?.45:.38+.035*(k%3))*form.spread,raise=.16+rng()*.20;
  const end=[root[0]+Math.cos(a)*length,root[1]+raise+(k===4?.12:0),root[2]+Math.sin(a)*length];
  leaves.push({mesh:terrainFrondGeometry(root,end,width*(k===4?.72:1),.055+.015*k),accent:k===4});
 }
 return leaves;
}
// Seeded aquatic plant colonies: broad low leaves in Lumen, narrow upright fronds in Glasswater.
// Keep 28 clumps / 84 fronds, no shared terrain RNG, no collision or depth changes.
function terrainBasinFlora(reg,basin,depth){
 if(!basin||!(basin.radius>0))return [];
 const glass=reg.id==="glasswater",U=28,clumps=[];
 for(let i=0;i<28;i++){
  const f=terrainForm(reg.seed^0x68db45ac,i,1),a=i*2.399963+(f.turn-Math.PI)*.12,rad=basin.radius*(.33+.51*((i*11)%28+f.aspect)/28),x=basin.x+Math.cos(a)*rad,z=basin.y+Math.sin(a)*rad,water=depth(x,z)/U;
  if(!Number.isFinite(water)||water<.10)continue;
  const base=[x/U,-water-.035,z/U],fronds=[];
  for(let j=0;j<3;j++){
   const q=terrainForm(reg.seed^0x56ab932e,i,j+1),angle=f.turn+j*2.094+q.twist*.42,reach=(glass?.20:.33)*q.spread*(.80+.4*f.aspect),height=Math.min(water*.72,(glass?.52:.36)*q.height*(.76+.35*j)),tip=[base[0]+Math.cos(angle)*reach,base[1]+height,base[2]+Math.sin(angle)*reach];
   const mesh=terrainFrondGeometry(base,tip,(glass?.070:.145)*q.aspect,(glass?.045:.065)*q.height);
   // On steep basin slopes, lift the leaf surface above the analytic bed, not just its root.
   for(let k=1;k<mesh.points.length;k++){const v=mesh.points[k],floor=-depth(v[0]*U,v[2]*U)/U-.055;v[1]=Math.max(v[1],floor+.035);}
   fronds.push({mesh,accent:j===2&&q.aspect>.82});
  }
  clumps.push({base,fronds});
 }
 return clumps;
}
// Low mineral debris uses coherent patches, with subdued scattered fragments between them.
function terrainDebrisStyle(seed,x,z,size){
 const phase=terrainForm(seed,0,0),form=terrainForm(seed,x,z);
 const density=.5+.25*Math.sin(x*.59+phase.turn)+.25*Math.sin(z*.73+phase.twist*3);
 const radius=size*(.44+.56*density)*(.9+.1*form.height);
 return {radius,height:radius*(.19+.18*form.aspect),tint:.15+.65*density};
}
function terrainTrunkPoint(base,mid,top,t){
 t=Math.max(0,Math.min(1,t));let a=t<=.62?base:mid,b=t<=.62?mid:top,u=t<=.62?t/.62:(t-.62)/.38;
 return a.map((v,i)=>v+(b[i]-v)*u);
}
// Articulated cover boulders keep the old 21 RNG draws so later scenery stays seeded.
function terrainRockGeometry(x,y,z,r,h,rng,form){
 const n=7,base=Array.from({length:n},()=>.82+rng()*.32),top=Array.from({length:n},()=>[.82+rng()*.32,rng()]),points=[],faces=[],c=Math.cos(form.turn),sn=Math.sin(form.turn);
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n+form.twist*j*.13,rr=r*(j===0?.78*base[i]:j===1?base[i]:.52*top[i][0]),level=j===0?0:j===1?.38+.16*top[i][1]:1+.16*top[i][1],shift=j===0?0:r*form.twist*.12*j;
  let xx=Math.cos(a)*rr+shift,zz=Math.sin(a)*rr*form.aspect;
  points.push([x+xx*c-zz*sn,y+h*level,z+xx*sn+zz*c]);
 }
 const cap=points.slice(2*n).reduce((a,p)=>a.map((v,k)=>v+p[k]/n),[0,0,0]);points.push(cap);
 // Separate triangle normals give natural small facets instead of one planar wall per side.
 for(let j=0;j<2;j++)for(let i=0;i<n;i++){
  const k=j*n+i,m=j*n+(i+1)%n;
  if((i+j)%2)faces.push([k,k+n,m],[m,k+n,m+n]);else faces.push([k,k+n,m+n],[k,m+n,m]);
 }
 for(let i=0;i<n;i++)faces.push([3*n,2*n+(i+1)%n,2*n+i]);
 return {points,faces};
}
// A clustered low cover foundation, with a biome-specific silhouette.
 // The original 146 placement RNG draws are retained for each obstacle.
function terrainCoverBaseGeometry(id,x,z,R,rng,form){
 const profile=id==="lumen"?[.76,.25,.28,.20,.14]:id==="glasswater"?[.73,.34,.31,.24,.26]:[.79,.28,.33,.25,.17];
 const [radius,height,spread,width,rise]=profile,parts=[];
 parts.push(terrainRockGeometry(x,0,z,R*radius,R*height*form.height,rng,form));
 for(let j=0;j<5;j++){
  const a=j*2.399+rng()*.6+form.turn,rr=R*(spread+rng()*.16),rad=R*(width+rng()*.11),h=R*(rise+rng()*.15);
  const local={...form,turn:a+form.twist,aspect:Math.min(1,form.aspect+.08),twist:form.twist*.65};
  parts.push(terrainRockGeometry(x+Math.cos(a)*rr,0,z+Math.sin(a)*rr,rad,h*form.height,rng,local));
 }
 return parts;
}
// Sedimentary outcrops grow from the floor, not from a floating second tier.
function terrainDuneCrownGeometry(x,z,R,rng,form){
 const parts=[];
 for(let j=0;j<4;j++){
  const a=form.turn+j*2.4,offset=R*[.16,.32,.39,.31][j],rad=R*[.38,.32,.28,.30][j];
  const h=R*Math.min(1.12,([.91,.74,.58,.47][j]+rng()*.20)*form.height);
  const local={...form,turn:a+form.twist*.5,aspect:.74+.22*form.aspect,twist:form.twist*.6};
  parts.push(terrainRockGeometry(x+Math.cos(a)*offset,0,z+Math.sin(a)*offset,rad,h,rng,local));
 }
 return parts;
}
function terrainPartBounds(part){
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],v=part.vertices;
 for(let i=0;i<v.length;i+=6)for(let a=0;a<3;a++){min[a]=Math.min(min[a],v[i+a]);max[a]=Math.max(max[a],v[i+a]);}
 return {min,max};
}
function terrainChunkBounds(parts){
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const p of parts){let b=terrainPartBounds(p);for(let a=0;a<3;a++){min[a]=Math.min(min[a],b.min[a]);max[a]=Math.max(max[a],b.max[a]);}}
 if(!min.every(Number.isFinite)||!max.every(Number.isFinite))return {center:[0,0,0],radius:0};
 return {center:min.map((v,a)=>(v+max[a])*.5),radius:Math.hypot(...min.map((v,a)=>(max[a]-v)*.5))};
}
function locomotionPhase(actor,time,rate,hover=false){
 const elapsed=Number.isFinite(time)?time:0,motion=Math.max(0,Number.isFinite(actor.motionTime)?actor.motionTime:0);
 return rate*(hover?.76*elapsed+.24*motion:motion);
}
function appendagePhase(actor,time,flight=false){
 const elapsed=Number.isFinite(time)?time:0,motion=Math.max(0,Number.isFinite(actor.motionTime)?actor.motionTime:0);
 return flight?elapsed*12:elapsed*2.4+motion*3.6;
}
function swimStrokePhase(actor,time){
 return (Number.isFinite(time)?time:0)*3.8+Math.max(0,Number.isFinite(actor.motionTime)?actor.motionTime:0)*3.6;
}
// At takeoff/landing, blend angles rather than interpolating accumulated phase.
function airPoseWeight(altitude){
 const t=Math.max(0,Math.min(1,(Number.isFinite(altitude)?altitude:0)/24));
 return t*t*(3-2*t);
}
// Blend the flap envelope in simulation time; a pause must not consume the transition.
function flightFlapWeight(previous,target,dt){
 const goal=target?1:0;
 if(!Number.isFinite(previous)||!Number.isFinite(dt)||dt<0||dt>.20)return goal;
 const p=Math.max(0,Math.min(1,previous)),step=dt*(target?5:4);
 return goal>p?Math.min(goal,p+step):Math.max(goal,p-step);
}
// Upright unarmed arms counter-swing against the planted same-side foot.
// Limit the distance-driven excursion: the foot clock can advance rapidly at high speed.
function armGaitOffset(phase,groundPhase,side,gait,wet=0){
 const legacy=[Math.sin(phase+Math.PI)*.16*gait,.06*Math.abs(Math.sin(phase))*gait];
 if(!Number.isFinite(groundPhase))return legacy;
 const p=groundPhase+(side===1?0:Math.PI),dry=1-Math.max(0,Math.min(1,wet));
 return [legacy[0]*(1-dry)-.028*Math.cos(p)*gait*dry,legacy[1]*(1-dry)+.008*Math.abs(Math.sin(p))*gait*dry];
}
// Free-arm counterweight during actual one-handed weapon choreography.
// The grip arm and both two-handed weapons stay on their existing paths.
function freeArmAttackOffset(groundPhase,wet,side,legs,weapon,act,defense){
 if(side===1||legs!==2||!Number.isFinite(groundPhase)||defense!==0||(weapon!=="blade"&&weapon!=="focus")||act?.kind!==weapon||(act.phase!=="windup"&&act.phase!=="release"))return null;
 const c=(v,a,b)=>Math.max(a,Math.min(b,v)),dry=1-c(wet,0,1),flare=c(act.flare||0,0,1);
 return [c(-.22*(act.lunge||0),-.05,.05)*dry,.08*flare*dry,-.06*flare*dry];
}
function freeArmGaitOffset(phase,groundPhase,side,gait,wet,legs,weapon,action,defense){
 if(side===1||legs!==2||!Number.isFinite(groundPhase)||(weapon!=="blade"&&weapon!=="focus")||action!=="idle"||defense!==0)return null;
 return armGaitOffset(phase,groundPhase,side,gait,wet);
}
function softJointAngles(kind,actor,time,side=1,index=0,action=null,gait=0,flapBlend=null,wetBlend=null,tailLocalTime=null){
 const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(x,d=0)=>Number.isFinite(x)?x:d;
 let wing=kind.startsWith("wing"),tail=kind==="tail",fin=kind.startsWith("fin"),tentacle=kind.startsWith("tentacle");
 if(!wing&&!tail&&!fin&&!tentacle)return [0,0,0];
 let h=cl(finite(actor.injury?.[tail||fin?"axial":"appendages"],100)/100,0,1),dead=!!actor.dead;
 let flight=finite(actor.altitude)>0&&!dead,swim=!!actor.waterborne&&!dead,flap=flight&&!!actor.flightActive;
 let flapWeight=flight?cl(finite(flapBlend,Number(flap)),0,1):0,wet=dead?0:cl(finite(wetBlend,Number(swim)),0,1),air=flight?airPoseWeight(actor.altitude)*(1-wet):0,offset=-.85+finite(index)*.43;
 let cycle=appendagePhase(actor,tail&&Number.isFinite(tailLocalTime)?tailLocalTime:time,false)+offset,wetCycle=swimStrokePhase(actor,time)+offset,flyCycle=appendagePhase(actor,time,true)+offset;
 let dryDrive=.24+.76*cl(finite(gait),0,1),drive=dead?0:dryDrive+(1-dryDrive)*(wet+flapWeight*air);
 let t=cl(finite(action?.t,1),0,1),wind=action?.phase==="windup",release=action?.phase==="release";
 // Anticipation ends at commitment; a short snap starts at release then relaxes.
 let envelope=dead?0:wind?cl(t/.36,0,1):release?Math.pow(1-cl((t-.36)/.64,0,1),2):0;
 let attack=action?.kind,mastery=actor.castQueue?.k?.id||actor.queued?.k?.id||actor.masteryMotion;
 let matched=wing?(attack==="wing"||mastery==="gale"):tail?(attack==="tail"||mastery==="coil"||mastery==="torpedo"):tentacle?(attack==="grasp"||attack==="chain"||mastery==="snare"):false;
 let r=cl((t-.36)/.64,0,1),ease=x=>{x=cl(x,0,1);return x*x*(3-2*x);},snap=r<.22?-.45+1.05*ease(r/.22):.60*(1-ease((r-.22)/.78));
 let accent=matched&&!dead?(wind?-.45*envelope:release?snap:0):0,weak=1-h,health=.18+.82*h;
 let fall=dead?cl(finite(actor.deathAge)/.72,0,1):0,lag=Math.sin(cycle)*(1-air-wet)+Math.sin(wetCycle)*wet+Math.sin(flyCycle)*air,lag2=Math.cos(cycle-.62)*(1-air-wet)+Math.cos(wetCycle-.62)*wet+Math.cos(flyCycle-.62)*air;
 // A dead appendage must be time-invariant, including signed-zero components.
 if(dead){if(wing)return [-side*(.38*weak+.50*fall),0,-.12*weak];if(fin)return [-side*(.20*weak+.26*fall),0,0];if(tail)return [0,0,-.26*weak-.35*fall];return [0,0,-.28*weak-.42*fall];}
 if(wing)return [side*((.17+(.10+.36*flapWeight-.17)*air)*lag*drive*health+accent*health-.38*weak-.50*fall),side*.11*lag2*drive*health,.08*lag*health*drive-.12*weak];
 if(fin)return [side*(.23*lag*drive*health-.20*weak-.26*fall),side*.10*lag2*drive*health,.07*lag*drive*health];
 if(tail)return [0,(.26+.22*wet)*lag*drive*health+accent*health,.10*lag2*drive*health-.26*weak-.35*fall];
 return [.12*lag2*drive*health,(.25*lag*drive+accent)*health,.18*lag2*drive*health-.28*weak-.42*fall];
}
// Local Euler offsets in radians, derived from existing actor state, never game time wall clock.
function spineAngles(kind,actor,time,action,gait=0,mode="ground",impact=null,wetBlend=null,groundPhase=null){
 const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),f=(v,d=0)=>Number.isFinite(v)?v:d,smooth=v=>{v=cl(v,0,1);return v*v*(3-2*v);};
 let dead=!!actor.dead,ax=.20+.80*cl(f(actor.injury?.axial,100)/100,0,1),head=.15+.85*cl(f(actor.injury?.head,100)/100,0,1),walk=dead?0:cl(f(gait),0,1),swim=!!actor.waterborne&&!dead,wet=dead?0:cl(f(wetBlend,Number(swim)),0,1),stroke=f(time)*4.2,wetStroke=swimStrokePhase(actor,time),t=cl(f(action?.t,1),0,1),wind=action?.phase==="windup",release=action?.phase==="release",r=cl((t-.36)/.64,0,1),mastery=actor.castQueue?.k?.id||actor.queued?.k?.id||actor.masteryMotion,organ=actor.castQueue?.k?.organ||actor.queued?.k?.organ;
 let bite=!dead&&(action?.kind==="bite"||mastery==="rend"||organ==="head"&&action?.kind==="natural");
 // Charge and release meet at the same open angle; snap closed within the first fifth of recovery.
 let charge=dead?0:wind?smooth(t/.36):release?1-smooth(r/.22):0,follow=dead?0:release?Math.sin(Math.PI*smooth(r)):0,aim=dead?0:aimPitch(actor),motion=dead?0:.02+.10*walk,fall=dead?smooth(f(actor.deathAge)/.72):0;
 // The dry head and neck counter-sway follow the same distance cycle as the feet.
 let headStroke=Number.isFinite(groundPhase)?groundPhase:stroke;
 let flinch=dead?0:Math.sin(Math.PI*cl(f(actor.hit)/.18,0,1))*(impact?.strength||0),headHit=impact?.part==="head"?flinch:0,tailHit=impact?.part==="axial"?flinch:0;
 const axialWave=offset=>((dead?0:.02*(1-walk)*Math.sin(stroke+offset)+.12*walk*Math.sin(headStroke+offset))*(1-wet)+Math.sin(wetStroke+offset)*.28*wet),sideWave=(offset,trig)=>trig(headStroke+offset)*walk*(1-wet)+trig(wetStroke+offset)*wet;
 if(kind==="Rear")return [0,ax*(axialWave(-.70)+.12*follow*(mastery==="coil"?1:0))+.15*tailHit,.035*ax*sideWave(-.70,Math.cos)];
 if(kind==="Tail")return [0,ax*(axialWave(-1.45)*1.20+.16*follow*(mastery==="coil"||mastery==="torpedo"?1:0))+.26*tailHit,.045*ax*sideWave(-1.45,Math.cos)-.10*fall];
 if(kind==="Neck")return [0,.045*head*(Math.sin(headStroke)*walk*(1-wet)+Math.sin(wetStroke)*wet),head*(.28*aim+(bite?.12*charge-.15*follow:0))-.07*fall-.13*headHit];
 if(kind==="Head")return [0,head*(.03*(Math.sin(headStroke+.6)*(1-wet)+Math.sin(wetStroke+.6)*wet)*walk+.10*f(actor.hitSide)*cl(f(actor.hit)/.18,0,1)),head*(.35*aim+(bite?.16*charge-.11*follow:0))-.14*fall-.24*headHit];
 if(kind==="Jaw"){let mouth=action?.choreography&&bite?(wind?Math.sin(Math.PI*cl(t/.36,0,1))*.94:release?Math.sin(Math.PI*cl(r,0,1))*.14:0):charge;return [0,0,-head*(bite?.53*mouth:.025*(dead?0:1+Math.sin(f(time)*1.8)))-.08*fall+.12*headHit];}
 return [0,0,0];
}
// Confirmed contact points are distinct from the delivery path; blocked/evaded targets never spawn hit sparks.
function confirmedPoints(f){return (f.points||[]).filter(p=>!f.resolved||p.outcome==="hit").map(p=>p.contact?{...p.contact,id:p.id}:p);}
function selectEmitter(meta,shape,weaponId=null,isWeapon=false,organ=null){
 if(!meta)return null;if(organ){if(organ==='head')return meta.head;if(organ==='core')return meta.core;let parts=meta.limbs.filter(x=>x.kind===organ||(organ==='claw'&&x.kind==='palm'));return parts[0]?.p||meta.core;}if(meta.weapon&&(isWeapon||shape==="beam"||shape==="arc"||shape==="chain"))return meta.weapon;
 if(shape==="self"||shape==="radial")return meta.core;
 let hands=meta.limbs.filter(x=>x.kind==="palm"||x.kind==="claw");if(hands.length&&shape!=="self")return hands.at(-1).p;
 let tips=meta.limbs.filter(x=>x.kind==="tentacle"||x.kind==="wing");if(tips.length&&(shape==="chain"||shape==="arc"))return tips[0].p;
 return ["ground","swimmer","winged"].includes(meta.mode)?meta.head:meta.core;
}
function masteryPose(actor){
 const q=actor.castQueue?.kind==="mastery"?actor.castQueue:actor.queued?.kind==="mastery"?actor.queued:null,id=q?.k?.id||actor.masteryMotion||actor.masteryGuard?.id;if(!id||actor.dead)return null;
 let wind=!!q,progress=wind?1-q.wait/Math.max(.001,q.total):actor.castAnim>0?1-actor.castAnim/.58:0,weight=wind?Math.sin(Math.max(0,Math.min(1,progress))*Math.PI*.5):actor.castAnim>0?Math.sin(Math.max(0,Math.min(1,progress))*Math.PI):.52;
 return {id,wind,w:Math.max(0,weight)};
}
function aimPitch(actor){let q=actor.weaponQueue?.aim||actor.castQueue?.aim||actor.queued?.aim||(actor.castAnim>0?actor.castAim:null);if(!q||!Number.isFinite(q.altitude))return 0;return Math.max(-.88,Math.min(.88,Math.atan2(q.altitude-(actor.altitude||0),Math.hypot(q.x-actor.x,q.y-actor.y)||.001)));}
function reactionPose(mode,actor){
 let cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),dodge=actor.dodge>.61?Math.sin(cl((.83-actor.dodge)/.22)*Math.PI):0,hit=actor.hit>0?Math.sin(cl(actor.hit/.18)*Math.PI):0,d=actor.dead?cl((actor.deathAge||0)/.72):0;d=d*d*(3-2*d);
 let ground=mode==='ground',upright=mode==='upright'||mode==='rooted',wing=mode==='winged',swim=mode==='swimmer',soft=mode==='amorphous'||mode==='radial'||mode==='colonial'||mode==='hover';
 return {dodge,hit,death:d,move:-.13*hit*(Number.isFinite(actor.hitForward)?actor.hitForward:1)+.08*dodge,lift:(wing?.23:swim?.08:soft?-.11:-.16)*dodge-.12*hit*cl(actor.hitPitch||0,-1,1),pitch:(upright?-.38:ground?-.18:swim?-.12:-.06)*dodge +(.14+.065*cl(actor.hitStrength||0))*hit-.32*cl(actor.hitPitch||0,-1,1)*hit+(upright?-.35:ground?.12:0)*d,roll:(wing?.47:swim?.32:soft?.15:.15)*dodge+cl(actor.hitSide||0,-1,1)*hit*(.09+.12*cl(actor.hitStrength||0))+(upright?1.35:ground?1.08:wing?.76:swim?.48:soft?.18:.5)*d,sx:1+(soft?.19:.025)*dodge-(soft?.18:.04)*d,sy:1-(soft?.23:ground?.08:.04)*dodge-(soft?.68:swim?.34:.14)*d,sz:1+(soft?.13:0)*dodge+(soft?.12:0)*d,fold:d*.7+dodge*.18,flare:wing?dodge*.35:0};
}
// Camera clearance uses conservative cover cylinders in render units (28 world units/m).
// Find the first intersection with a finite-height cylinder, not just its ground footprint.
function cameraClearance(center,offset,obstacles,U=28,biome="lumen"){
 let length=Math.hypot(...offset);if(length<1e-6)return {fraction:1,blocked:false};let first=1;
 for(let o of obstacles||[]){let x=center[0]-o.x/U,z=center[2]-o.y/U,dx=offset[0],dz=offset[2],R=o.r/U+.16,A=dx*dx+dz*dz,B=2*(x*dx+z*dz),C=x*x+z*z-R*R,lo=0,hi=1;
  if(A<1e-8){if(C>0)continue;}else{let det=B*B-4*A*C;if(det<0)continue;let r=Math.sqrt(det);lo=Math.max(lo,(-B-r)/(2*A));hi=Math.min(hi,(-B+r)/(2*A));}
  let top=(biome==="lumen"?Math.max(o.r/U*1.05,Math.min(3.5,o.r/U*1.65)+.36):biome==="glasswater"?o.r/U*1.65:o.r/U*1.30)+.18,dy=offset[1],y=center[1];
  if(Math.abs(dy)<1e-8){if(y>top||y<-.1)continue;}else{let a=(-.1-y)/dy,b=(top-y)/dy;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
  if(hi>=lo&&lo<=1&&hi>=0)first=Math.min(first,Math.max(0,lo-.20/length));
 }return {fraction:first,blocked:first<.999};
}
function resolveCameraArm(center,az,elevation,distance,obstacles,biome){
 const candidate=(el,yaw=az)=>{let offset=[Math.sin(yaw)*Math.cos(el)*distance,Math.sin(el)*distance,Math.cos(yaw)*Math.cos(el)*distance],hit=cameraClearance(center,offset,obstacles,28,biome);return {el,yaw,offset,distance:distance*hit.fraction,blocked:hit.blocked};};
 let best=candidate(elevation);if(best.distance>=Math.min(4.2,distance*.78))return best;
 for(let lift of [.22,.44,.66,.88]){let q=candidate(Math.min(1.35,elevation+lift));if(q.distance>best.distance+.05)best=q;if(best.distance>=Math.min(4.2,distance*.78))break;}
 // A nearly coincident target can occur in old or debug saves; lift vertically if it improves clearance.
 if(best.distance<Math.min(4.2,distance*.78)){for(let shift of [.38,-.38,.76,-.76,1.15,-1.15,1.57,-1.57]){for(let lift of [.22,.55]){let q=candidate(Math.min(1.30,elevation+lift),az+shift);if(q.distance>best.distance+.05)best=q;if(best.distance>=Math.min(4.2,distance*.78))return best;}}}if(best.distance<.65){let q=candidate(1.48);if(q.distance>best.distance)best=q;}return best;
}
// Keep the lens out of both the creature and the basin floor. If the basin is
// too narrow for the current body, prefer a readable overhead view to clipping.
// Persistent world hints should not visually compete with contact effects.
function markerReadability(distance,span,important=false){
 const near=Math.max(30,span*28*.65),t=Math.max(0,Math.min(1,distance/near)),floor=important?.62:.28;
 return floor+(1-floor)*t*t*(3-2*t);
}
// Fade only decorative world-marker vertices projected over the player silhouette.
// Smoothly recover outside the body rectangle; never touch combat or status FX.
function markerScreenWeight(rect,p){
 if(!rect||!p||![rect.left,rect.right,rect.top,rect.bottom,p.x,p.y].every(Number.isFinite)||rect.right<=rect.left||rect.bottom<=rect.top)return 1;
 const margin=Math.max(12,Math.min(48,Math.min(rect.right-rect.left,rect.bottom-rect.top)*.15));
 const d=Math.hypot(Math.max(0,rect.left-p.x,p.x-rect.right),Math.max(0,rect.top-p.y,p.y-rect.bottom)),t=Math.min(1,d/margin);
 return .45+.55*t*t*(3-2*t);
}
function fadeMarkerVertices(vertices,start,rect,project){
 if(!rect)return;
 for(let i=start;i+6<vertices.length;i+=7){
  const p=project([vertices[i],vertices[i+1],vertices[i+2]]);
  vertices[i+6]*=markerScreenWeight(rect,p);
 }
}
// Split a persistent relay ribbon only near the projected player. Endpoints alone
// cannot fade the middle of a long link. Keep the original straight geometry.
function relayLinkCuts(a,b,rect,project){
 if(!rect||!(rect.right>rect.left&&rect.bottom>rect.top))return [0,1];
 const p=project(a),q=project(b),valid=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y);
 if(!valid(p)||!valid(q))return [0,1];
 const pad=56,step=Math.max(8,Math.min(18,Math.min(rect.right-rect.left,rect.bottom-rect.top)*.12)),cuts=[0];
 const visit=(lo,hi,u,v,depth)=>{
  if(depth>=5||Math.max(u.x,v.x)<rect.left-pad||Math.min(u.x,v.x)>rect.right+pad||Math.max(u.y,v.y)<rect.top-pad||Math.min(u.y,v.y)>rect.bottom+pad||Math.hypot(u.x-v.x,u.y-v.y)<=step){cuts.push(hi);return;}
  const t=(lo+hi)*.5,m=project(a.map((x,i)=>x+(b[i]-x)*t));
  if(!valid(m)){cuts.push(hi);return;}
  visit(lo,t,u,m,depth+1);visit(t,hi,m,v,depth+1);
 };visit(0,1,p,q,0);return cuts;
}
// Each skinned vertex lies in the convex hull of its contributing bone boxes.
// Project those boxes, not the rest-pose envelope, to protect animated limbs.
function boneMarkerBounds(vertices,count){
 const bounds=Array(count).fill(null);
 const include=(id,x,y,z)=>{
  if(id<0||id>=count)return;
  let b=bounds[id];if(!b){bounds[id]={min:[x,y,z],max:[x,y,z]};return;}
  b.min[0]=Math.min(b.min[0],x);b.min[1]=Math.min(b.min[1],y);b.min[2]=Math.min(b.min[2],z);
  b.max[0]=Math.max(b.max[0],x);b.max[1]=Math.max(b.max[1],y);b.max[2]=Math.max(b.max[2],z);
 };
 for(let i=0;i+16<vertices.length;i+=17){
  const x=vertices[i],y=vertices[i+1],z=vertices[i+2],a=Math.round(vertices[i+14]),b=Math.round(vertices[i+15]),w=vertices[i+16];
  if(w<=.0001||w<1)include(a,x,y,z);
  if(w>.0001)include(b,x,y,z);
 }
 return bounds;
}
function projectMarkerBounds(bounds,projectPoint){
 if(!bounds)return null;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(let i=0;i<bounds.length;i++){
  const b=bounds[i];if(!b)continue;
  for(let x of [b.min[0],b.max[0]])for(let y of [b.min[1],b.max[1]])for(let z of [b.min[2],b.max[2]]){
   const p=projectPoint(i,[x,y,z]);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
   left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
  }
 }
 return Number.isFinite(left)&&right>left&&bottom>top?{left,right,top,bottom}:null;
}
function portraitCameraDistance(base,span,aspect,fov){
 // Fit a conservative body envelope into the horizontal viewport, without
 // changing desktop presets or the aim/projection field of view.
 if(!(aspect<1)||!(span>0)||!(aspect>0)||!(fov>0&&fov<Math.PI))return base;
 const t=Math.tan(fov*.5)*Math.max(.35,aspect)*.78;
 const fit=span*.5*Math.hypot(1,t)/t;
 return Math.max(base,Math.min(30,fit));
}
function resolveSwimCamera(center,az,elevation,distance,depthAt,obstacles,biome,portraitMinimum=0){
 const minArm=Math.max(4.8,Math.min(8,distance*.78),portraitMinimum*.78),wanted=Math.max(minArm,distance),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let best=null;
 if(center[1]<-.12)for(let shift of [0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8,2.25,-2.25,2.7,-2.7,Math.PI]){
  for(let reach of [wanted,wanted*.85,minArm]){
   const yaw=az+shift,h=reach*Math.cos(clamp(elevation,.16,.65)),x=center[0]+Math.sin(yaw)*h,z=center[2]+Math.cos(yaw)*h,d=depthAt(x,z);
   if(!Number.isFinite(d)||d<.65)continue;
   const y=clamp(center[1]+reach*Math.sin(clamp(elevation,.16,.65)),-d+.32,-.14),off=[x-center[0],y-center[1],z-center[2]],arm=Math.hypot(...off);
   if(arm<minArm||cameraClearance(center,off,obstacles,28,biome).blocked)continue;
   let clear=true;for(let i=1;i<=8;i++){let t=i/8,px=center[0]+off[0]*t,pz=center[2]+off[2]*t,py=center[1]+off[1]*t;if(py<-depthAt(px,pz)+.18){clear=false;break;}}
   if(!clear)continue;
   const score=arm-Math.abs(shift)*.55;
   if(!best||score>best.score)best={eye:[x,y,z],distance:arm,yaw,score,underwater:true};
  }
 }
 if(best)return best;
 // Above the surface: do not force a too-short underwater camera into the mesh.
 const arm=Math.max(wanted,8),lift=Math.max(.94,elevation),resolved=resolveCameraArm(center,az,lift,arm,obstacles,biome);
 let eye=center.map((v,i)=>v+resolved.offset[i]*resolved.distance/arm);
 // Near a wall the normal arm solver may shorten the arm; keep the lens above
 // the surface without making the view direction exactly vertical.
 if(eye[1]<.75){eye=[center[0]+Math.sin(az)*.8,Math.max(.75,center[1]+arm),center[2]+Math.cos(az)*.8];}
 return {eye,distance:Math.hypot(...eye.map((v,i)=>v-center[i])),yaw:resolved.yaw,underwater:false};
}
function defensePose(actor){let d=actor.defense;if(!d||!(d.left>0))return {weight:Math.max(0,Math.min(1,(actor.braceTime||0)/.24)),kind:actor.braceKind||null};let elapsed=Math.max(0,d.total-d.left),weight=Math.max(0,Math.min(1,elapsed/.10,d.left/.10));return {weight,kind:d.id};}
// Wide multi-legged rigs need more time to reposition their outer feet during an idle turn.
// Ramp back to ordinary heading speed only when a wide six-leg pivot continues into an aligned walk.
function visualHeadingDelta(angle,dt,grounded,legs,exit=0){let delta=Math.atan2(Math.sin(angle),Math.cos(angle)),step=Math.min(.1,dt),v=delta*(1-Math.exp(-step*(grounded?8:16))),cap=Math.sign(v)*Math.min(Math.abs(v),4.5*step);return grounded&&legs>=4?cap:exit>0?v+(cap-v)*(exit/0.16):v;}
function gaitTransition(previous,moving,dt){let target=moving?1:0,rate=moving?11:15;return Math.max(0,Math.min(1,previous+(target-previous)*(1-Math.exp(-Math.max(0,dt)*rate))));}
function solarDirection(climate){if(!climate||!Number.isFinite(climate.hour))return [-.396,.774,.510];let a=(climate.hour-6)*Math.PI/12,v=[-.78*Math.cos(a),.32+.68*Math.max(0,climate.sun||0),.52+.14*Math.sin(a)],d=Math.hypot(...v)||1;return v.map(x=>x/d);}
function blendPoseMatrix(mats,a,b,w=0){let A=mats[a]||mats[0],B=mats[b]||A;if(A===B||w<=0)return A;if(w>=1)return B;let out=new Float32Array(16);for(let i=0;i<16;i++)out[i]=A[i]+(B[i]-A[i])*w;return out;}
// Stance is flat through 58% of a stride; swing uses smoothstep and sinusoidal clearance.
function gaitFoot(phase,stride=.28,lift=.16){
 let u=((phase%1)+1)%1,stance=u<.58,s=stance?u/.58:(u-.58)/.42,smooth=s*s*(3-2*s);
 // Ease only the first/last 15% of swing: zero vertical velocity at contact,
 // unchanged peak clearance and unchanged horizontal stance/stride timing.
 let edge=.15,t=Math.min(s,1-s)/edge,eased=t<1?edge*t*t*(2-t):Math.min(s,1-s);
 return {stance,forward:stance?stride*(1-2*s):stride*(-1+2*smooth),lift:stance?0:lift*Math.sin(Math.PI*eased)};
}
function inversePosePoint(m,p){let x=p[0]-m[12],y=p[1]-m[13],z=p[2]-m[14],a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10],A=e*i-f*h,B=c*h-b*i,C=b*f-c*e,D=f*g-d*i,E=a*i-c*g,F=c*d-a*f,G=d*h-e*g,H=b*g-a*h,I=a*e-b*d,det=a*A+b*D+c*G;if(!Number.isFinite(det)||Math.abs(det)<1e-8)return null;return [(A*x+B*y+C*z)/det,(D*x+E*y+F*z)/det,(G*x+H*y+I*z)/det];}
function plantFoot(cache,key,world,nominal,stance,reset=false,maxDrift=.38){let old=cache.get(key),dx=old?Math.hypot(old.point[0]-nominal[0],old.point[2]-nominal[2]):Infinity;
 if(reset||!stance||!old||!old.stance){old={point:nominal.slice(),stance};cache.set(key,old);}else if(dx>maxDrift){let shift=1-maxDrift/dx;old.point=old.point.map((v,i)=>v+(nominal[i]-v)*shift);}
 let p=inversePosePoint(world,old.point);return p&&p.every(Number.isFinite)?p:null;
}
// Body-mass follow-through is presentation only. Timing boundaries still use the committed simulation action.
function weightPose(mass,balance,act){let heavy=Math.max(0,Math.min(1,(mass-.7)/1.5)),braced=Math.max(0,Math.min(1,balance)),f=Math.max(0,Math.min(1,act.flare||0));return {pitch:(act.pitch||0)*(.88+.22*heavy),lift:(act.lift||0)*(1-.30*heavy),recoil:heavy*f*(1-.45*braced)*.08,reach:(act.reach||0)*(1+.10*heavy)};}
function poseCadence(distance,active,profile){if(active||distance<155)return 0;return profile===0?1/15:distance>300?1/20:1/30;}
// All contact particles share the engine's recorded planar hit point. The
// render socket may refine height only when it is still near that hit in 3D.
function contactEffectPoint(f,anchor,unit=28){
 const q=f.contact,valid=q&&Number.isFinite(q.x)&&Number.isFinite(q.y),p=valid?q:f;
 const altitude=Number.isFinite(p.altitude)?p.altitude:Number.isFinite(f.altitude)?f.altitude:0;
 const base=[p.x/unit,altitude/unit+.86,p.y/unit];
 if(anchor&&anchor.every(Number.isFinite)&&Math.hypot(anchor[0]-base[0],anchor[2]-base[2])<2.5&&Math.abs(anchor[1]-base[1])<=1.25)base[1]=anchor[1]*.65+base[1]*.35;
 return base;
}
// World-space contact streaks: glancing shield sparks stay in the tangent plane,
 // energy stays narrow and straight, physical fragments decelerate and fall.
function contactBurstPaths(f,t,count){
 t=Math.max(0,Math.min(1,Number.isFinite(t)?t:0));count=Math.max(1,Math.min(18,Math.floor(count)||1));
 const heading=Number.isFinite(f.a)?f.a:0,n=f.contact?.normal,unit=v=>{const l=Math.hypot(...v);return l>1e-6&&Number.isFinite(l)?v.map(x=>x/l):null;},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const normal=n&&[n.x,n.y,n.z??0].every(Number.isFinite)?unit([n.x,n.z??0,n.y]):null,d=normal||[-Math.cos(heading),0,-Math.sin(heading)],side=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),up=cross(side,d);
 const energy=f.channel==="energy",blocked=!!f.blocked,strong=f.combo===2,scale=strong?1.25:1,progress=t*(2-t),gravity=blocked||energy?0:(f.contact?.altitude??f.altitude??0)<-1?.10:.24;
 const paths=[];
 for(let i=0;i<count;i++){
  const a=i*2.399963229728653+heading,k=blocked?0:energy?.86:.58+(i%3)*.12,spread=Math.sqrt(1-k*k),dir=d.map((v,j)=>v*k+spread*(side[j]*Math.cos(a)+up[j]*Math.sin(a)));
  const travel=(.04+(.42+(i%5)*.105)*progress)*scale,trail=(energy?.32:.19)*scale*(1-.55*t),point=(r,age)=>dir.map((v,j)=>v*r-(j===1?gravity*age*age:0));
  paths.push({a:point(Math.max(0,travel-trail),Math.max(0,t-.18)),b:point(travel,t),width:(energy?.036:blocked?.045:.066)*(1-.75*t)*scale+.009});
 }
 return paths;
}
function createGPUScene(canvas,V,opts={}){
 const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,powerPreference:"high-performance",preserveDrawingBuffer:false});
 if(!gl)return null;
 const U=28,BONES=48,PI=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
 const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),mm=(a,b)=>{let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)c[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3];return c;};
 const T=(x=0,y=0,z=0)=>{let m=I();m[12]=x;m[13]=y;m[14]=z;return m;},S=(x=1,y=x,z=x)=>{let m=I();m[0]=x;m[5]=y;m[10]=z;return m;};
 function rx(t){let m=I(),c=Math.cos(t),s=Math.sin(t);m[5]=m[10]=c;m[6]=s;m[9]=-s;return m;}function ry(t){let m=I(),c=Math.cos(t),s=Math.sin(t);m[0]=m[10]=c;m[2]=-s;m[8]=s;return m;}function rz(t){let m=I(),c=Math.cos(t),s=Math.sin(t);m[0]=m[5]=c;m[1]=s;m[4]=-s;return m;}
 function transform(m,p,w=1){let [x,y,z]=p;return [m[0]*x+m[4]*y+m[8]*z+m[12]*w,m[1]*x+m[5]*y+m[9]*z+m[13]*w,m[2]*x+m[6]*y+m[10]*z+m[14]*w,m[3]*x+m[7]*y+m[11]*z+m[15]*w];}
 function view(e,c){let z=unit(sub(e,c)),x=unit(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
 function perspective(f,a,n,z){let t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]);}
 function rgb(hex){return [1,3,5].map(i=>Math.pow(parseInt(hex.slice(i,i+2),16)/255,2.2));}
 const mat=(hex,rough=.6,metal=0,emit=0)=>({c:rgb(hex),rough,metal,emit:rgb(hex),glow:emit});
 function prog(v,f){let p=gl.createProgram();for(let [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
 const main=prog(`#version 300 es
 precision highp float;
 layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;layout(location=2) in vec3 aColor;layout(location=3) in vec3 aEmit;layout(location=4) in vec2 aMat;layout(location=5) in vec3 aBone;
 uniform mat4 uVP,uModel,uBones[48],uLightVP;uniform float uRigged;out vec3 p,n,c,e,l;out vec2 m;out vec4 vLight;
 vec3 normalFrom(mat4 b,vec3 a){vec3 x=b[0].xyz,y=b[1].xyz,z=b[2].xyz;return normalize(cross(y,z)*a.x+cross(z,x)*a.y+cross(x,y)*a.z);}
 void main(){mat4 b=uModel;if(uRigged>.5){mat4 rig=uBones[int(aBone.x+.5)];if(aBone.z>.0001)rig=rig*(1.-aBone.z)+uBones[int(aBone.y+.5)]*aBone.z;b=uModel*rig;}vec4 q=b*vec4(aPos,1.);p=q.xyz;n=normalFrom(b,aNormal);c=aColor;e=aEmit;m=aMat;l=aPos;vLight=uLightVP*q;gl_Position=uVP*q;}`,
 `#version 300 es
 precision highp float;in vec3 p,n,c,e,l;in vec2 m;in vec4 vLight;uniform vec3 uEye,uFog,uClimate,uSun;uniform float uGround,uFlash,uShadowOn,uShadowTexel,uFogDensity;uniform sampler2D uShadowMap,uSurface;uniform vec4 uFXLights[2];uniform vec3 uFXColors[2];out vec4 outColor;
 vec3 tone(vec3 x){x=max(x,vec3(0.));return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),vec3(.4545));}
 float shadow(vec3 N,vec3 L){if(uShadowOn<.5)return 1.;vec3 q=vLight.xyz/vLight.w*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z<0.||q.z>1.)return 1.;float bias=max(.0010,.0030*(1.-max(dot(N,L),0.))),s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(q.z-bias,texture(uShadowMap,q.xy+vec2(float(i),float(j))*uShadowTexel).r);return .43+.57*s/9.;}
 void main(){vec3 baseN=normalize(n),V=normalize(uEye-p),L=normalize(uSun);vec2 uv=vec2(l.x+l.y*.23,l.z+l.y*.57)*(uGround>.5?.48:1.7);vec4 tex=texture(uSurface,uv);float surface=uGround>.5?tex.a:m.y>.50?tex.b:m.y>.17?tex.g:tex.r;
 // Screen derivative height gradient: a single existing texture sample, no extra map or render pass.
 vec3 dp1=dFdx(p),dp2=dFdy(p),r1=cross(dp2,baseN),r2=cross(baseN,dp1);float det=dot(dp1,r1);vec3 grad=(dFdx(surface)*r1+dFdy(surface)*r2)*sign(det)/max(abs(det),.0001);float relief=(uGround>.5?.012:m.y>.5?.018:.030)/(1.+length(uEye-p)*.06);vec3 perturb=grad*relief;perturb/=max(1.,length(perturb)/.36);vec3 N=normalize(baseN-perturb);
 float nd=max(0.,dot(N,L)),fill=max(0.,dot(N,normalize(vec3(.8,.38,-.65)))),rim=pow(1.-max(0.,dot(baseN,V)),3.);float grain=.69+surface*.52;vec3 al=c*grain;float localRough=clamp(m.x+(surface-.5)*.26,.15,.95);if(uGround>.5)al*=.93+.12*tex.g;
 float visibility=shadow(baseN,L);float spec=pow(max(0.,dot(N,normalize(L+V))),mix(105.,12.,localRough))*mix(.62,1.22,1.-localRough)*smoothstep(0.,.20,nd);vec3 diffuse=al*(1.-.28*m.y);vec3 col=(diffuse*(.31+nd*1.00*visibility+fill*.36)+mix(vec3(.045),al,m.y*.72)*spec*visibility+vec3(.18,.30,.33)*rim*.29)*uClimate+e+vec3(uFlash*.16);
 for(int i=0;i<2;i++){vec3 d=uFXLights[i].xyz-p;float radius=uFXLights[i].w;if(radius>.01){float distance=length(d),atten=max(0.,1.-distance/radius);col+=uFXColors[i]*atten*atten*(.26+.74*max(0.,dot(N,d/max(distance,.001))))*(.35+al*.8);}}float fog=1.-exp(-length(uEye-p)*uFogDensity);outColor=vec4(tone(mix(col,uFog,clamp(fog,0.,.63))),1.);}`);
 const fast=prog(`#version 300 es
 precision highp float;
 layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;layout(location=2) in vec3 aColor;layout(location=3) in vec3 aEmit;layout(location=4) in vec2 aMat;layout(location=5) in vec3 aBone;
 uniform mat4 uVP,uModel,uBones[48];uniform vec3 uEye,uFog,uClimate,uSun;uniform float uRigged,uGround,uFlash,uFogDensity;out vec3 lit,em;out vec2 uv;out float channel,fog;
 void main(){mat4 b=uModel;if(uRigged>.5){mat4 r=uBones[int(aBone.x+.5)];if(aBone.z>.0001)r=r*(1.-aBone.z)+uBones[int(aBone.y+.5)]*aBone.z;b=uModel*r;}vec4 q=b*vec4(aPos,1.);vec3 x=b[0].xyz,y=b[1].xyz,z=b[2].xyz,N=normalize(cross(y,z)*aNormal.x+cross(z,x)*aNormal.y+cross(x,y)*aNormal.z),V=normalize(uEye-q.xyz),L=normalize(uSun);float d=max(dot(N,L),0.),fill=max(0.,dot(N,vec3(.73,.35,-.59))),rim=1.-max(0.,dot(N,V));float spec=max(0.,dot(N,normalize(L+V))),rough=clamp(aMat.x,.15,.95),gloss=1.-rough;spec*=spec;spec*=spec;spec*=spec;float narrow=spec*spec;narrow*=narrow;spec=mix(spec,narrow,gloss)*mix(.42,1.05,gloss)*smoothstep(0.,.20,d);vec3 diffuse=aColor*(1.-.28*aMat.y);lit=(diffuse*(.48+d*.94+fill*.24)+mix(vec3(.045),aColor,aMat.y*.72)*spec+vec3(.10,.19,.20)*rim*rim*.45)*uClimate;em=aEmit+vec3(uFlash*.12);uv=vec2(aPos.x+aPos.y*.23,aPos.z+aPos.y*.57)*(uGround>.5?.48:1.7);channel=uGround>.5?3.:aMat.y>.50?2.:aMat.y>.17?1.:0.;fog=clamp(length(uEye-q.xyz)*uFogDensity,0.,.55);gl_Position=uVP*q;}`,`#version 300 es
 precision highp float;in vec3 lit,em;in vec2 uv;in float channel,fog;uniform sampler2D uSurface;uniform vec3 uFog;out vec4 outColor;void main(){vec4 t=texture(uSurface,uv);float s=channel>2.5?t.a:channel>1.5?t.b:channel>.5?t.g:t.r;vec3 x=max(vec3(0.),mix(lit*(.74+s*.46)+em,uFog,fog));outColor=vec4(sqrt(clamp(x/(x+vec3(.55)),0.,1.)),1.);}`);
 const fxprog=prog(`#version 300 es
 precision highp float;layout(location=0) in vec3 aPos;layout(location=1) in vec4 aColor;uniform mat4 uVP;out vec4 c;void main(){c=aColor;gl_Position=uVP*vec4(aPos,1.);}`,`#version 300 es
 precision highp float;in vec4 c;out vec4 outColor;void main(){outColor=c;}`);
 const shadowProg=prog(`#version 300 es
 precision highp float;layout(location=0) in vec3 aPos;layout(location=5) in vec3 aBone;uniform mat4 uModel,uBones[48],uLightVP;uniform float uRigged;void main(){mat4 b=uModel;if(uRigged>.5){mat4 r=uBones[int(aBone.x+.5)];if(aBone.z>.0001)r=r*(1.-aBone.z)+uBones[int(aBone.y+.5)]*aBone.z;b=uModel*r;}gl_Position=uLightVP*b*vec4(aPos,1.);}`,`#version 300 es
 precision mediump float;void main(){}`);
 const fullVert=`#version 300 es
 precision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
 const blurProg=prog(fullVert,`#version 300 es
 precision highp float;in vec2 uv;uniform sampler2D uSource;uniform vec2 uStep;uniform int uExtract;out vec4 outColor;void main(){vec3 c=vec3(0.);if(uExtract==1){vec3 v=texture(uSource,uv).rgb;float lum=max(v.r,max(v.g,v.b));c=v*smoothstep(.79,1.0,lum)*.57;}else{c=texture(uSource,uv).rgb*.227027;c+=(texture(uSource,uv+uStep*1.384615).rgb+texture(uSource,uv-uStep*1.384615).rgb)*.316216;c+=(texture(uSource,uv+uStep*3.230769).rgb+texture(uSource,uv-uStep*3.230769).rgb)*.070270;}outColor=vec4(c,1.);}`);
 const compositeProg=prog(fullVert,`#version 300 es
 precision highp float;in vec2 uv;uniform sampler2D uScene,uBloom;uniform float uBloomStrength;out vec4 outColor;void main(){vec3 c=texture(uScene,uv).rgb,b=texture(uBloom,uv).rgb;vec2 q=uv-.5;float vig=1.-.16*smoothstep(.15,.68,length(q));c=(c+b*uBloomStrength*(1.-c*.35))*vig;outColor=vec4(clamp(c,0.,1.),1.);}`);
 const loc=(p,k)=>gl.getUniformLocation(p,k),u=Object.fromEntries(["uVP","uModel","uBones[0]","uEye","uFog","uClimate","uSun","uFogDensity","uGround","uFlash","uLightVP","uShadowOn","uShadowMap","uShadowTexel","uFXLights[0]","uFXColors[0]","uRigged","uSurface"].map(k=>[k,loc(main,k)])),fxVP=loc(fxprog,"uVP"),fu=Object.fromEntries(["uModel","uBones[0]","uVP","uEye","uFog","uClimate","uSun","uFogDensity","uGround","uFlash","uRigged","uSurface"].map(k=>[k,loc(fast,k)])),su=Object.fromEntries(["uModel","uBones[0]","uLightVP","uRigged"].map(k=>[k,loc(shadowProg,k)])),bu=Object.fromEntries(["uSource","uStep","uExtract"].map(k=>[k,loc(blurProg,k)])),cu=Object.fromEntries(["uScene","uBloom","uBloomStrength"].map(k=>[k,loc(compositeProg,k)]));
 const surfaceTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,surfaceTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,makeSurfaceAtlas());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);
 const bones=new Float32Array(BONES*16),identity=I();function identityBones(){for(let i=0;i<BONES;i++)bones.set(identity,i*16);}
  function upload(parts){let a=parts?.v&&parts?.idx?parts:V.packGPU(parts),vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,a.v,gl.STATIC_DRAW);let sizes=[3,3,3,3,2,3],offset=0;for(let i=0;i<6;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sizes[i],gl.FLOAT,false,68,offset*4);offset+=sizes[i];}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a.idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return {vao,vb,ib,count:a.idx.length,bytes:a.v.byteLength+a.idx.byteLength};}
 function dispose(o){if(!o)return;gl.deleteVertexArray(o.vao);gl.deleteBuffer(o.vb);gl.deleteBuffer(o.ib);}
 function mesh(parts,points,faces,material){let v=[],j=[];for(let f of faces){let a=points[f[0]],b=points[f[1]],c=points[f[2]],n=unit(cross(sub(b,a),sub(c,a))),start=v.length/6;for(let i of f)v.push(...points[i],...n);for(let i=1;i<f.length-1;i++)j.push(start,start+i,start+i+1);}parts.push({vertices:new Float32Array(v),indices:new Uint32Array(j),mat:material,group:0});}
 function rod(parts,a,b,r0,r1,material,sides=7){let dir=unit(sub(b,a)),x=unit(cross(Math.abs(dir[1])>.9?[0,0,1]:[0,1,0],dir)),z=cross(dir,x),pts=[],faces=[];for(let [p,r] of [[a,r0],[b,r1]])for(let i=0;i<sides;i++){let t=i*2*PI/sides;pts.push(add(p,add(mul(x,Math.cos(t)*r),mul(z,Math.sin(t)*r))));}for(let i=0;i<sides;i++){let j=(i+1)%sides;faces.push([i,j,j+sides,i+sides]);}faces.push(Array.from({length:sides},(_,i)=>sides-1-i),Array.from({length:sides},(_,i)=>sides+i));mesh(parts,pts,faces,material);}
 function prism(parts,outline,thick,material){let pts=[...outline.map(q=>[q[0],-thick,q[1]]),...outline.map(q=>[q[0],thick,q[1]])],n=outline.length,faces=[Array.from({length:n},(_,i)=>i),[n,...Array.from({length:n-1},(_,i)=>2*n-1-i)]];for(let i=0;i<n;i++)faces.push([i,i+n,(i+1)%n+n,(i+1)%n]);mesh(parts,pts,faces,material);}
 const profiles=[{name:"Performance",scale:.75,shadow:0,bloom:0},{name:"Balanced",scale:1,shadow:768,bloom:.25},{name:"High",scale:1,shadow:1024,bloom:.5}];let manualProfile=opts.adaptive===false,slowWindows=0,shadowStamp=-1,shadowRenders=0,frameSamples=[],submitMs=0,gpuMs=null,gpuQuery=null,gpuTimer=gl.getExtension?.("EXT_disjoint_timer_query_webgl2")||null,vfxVerts=0,culledActors=0,terrainDrawn=0,playerSize=2.5,playerSpan=4;
 let profile=opts.post===false?0:1,postFailed=false,shadowFailed=false,postTargets=null,shadowTarget=null,fullVAO=gl.createVertexArray(),dummyShadow=null,lightVP=I(),shadowPass=false,shake=0,feedbackSeen=new WeakSet(),reducedMotion=false;function cycleQuality(){manualProfile=true;profile=(profile+1)%profiles.length;quality=profiles[profile].scale;return profiles[profile].name;}function setQualityProfile(n){manualProfile=true;profile=cl(Math.floor(n),0,2);quality=profiles[profile].scale;return profiles[profile].name;}
function gem(parts,x,y,z,r,h,material,sides=6,tilt=.14){let pts=[],faces=[];for(let [height,rr] of [[y,r*.75],[y+h*.25,r],[y+h*.70,r*.78]])for(let i=0;i<sides;i++){let a=i*2*PI/sides;pts.push([x+Math.cos(a)*rr+tilt*(height-y),height,z+Math.sin(a)*rr]);}pts.push([x+tilt*h,y+h,z]);for(let j=0;j<2;j++)for(let i=0;i<sides;i++){let n=(i+1)%sides,k=j*sides;faces.push([k+i,k+i+sides,k+n+sides,k+n]);}for(let i=0;i<sides;i++)faces.push([2*sides+i,3*sides,2*sides+(i+1)%sides]);faces.push(Array.from({length:sides},(_,i)=>i));mesh(parts,pts,faces,material);}
 function rock(parts,x,y,z,r,h,material,rng,form=null){if(form){const q=terrainRockGeometry(x,y,z,r,h,rng,form);mesh(parts,q.points,q.faces,material);return;}let pts=[],faces=[],n=7;for(let j=0;j<2;j++)for(let i=0;i<n;i++){let a=i*PI*2/n,rr=r*(j?.63:1)*(.82+rng()*.32),xx=Math.cos(a)*rr,zz=Math.sin(a)*rr;pts.push([x+xx,y+j*h+(j?rng()*.16*h:0),z+zz]);}for(let i=0;i<n;i++)faces.push([i,i+n,(i+1)%n+n,(i+1)%n]);faces.push(Array.from({length:n},(_,i)=>i+n).reverse());mesh(parts,pts,faces,material);}
 function leaf(parts,a,b,width,material){let d=sub(b,a),side=unit(cross(d,[0,1,0]));if(Math.hypot(...side)<.001)side=[1,0,0];let mid=add(mul(add(a,b),.5),[0,.07,0]),left=add(mid,mul(side,width)),right=add(mid,mul(side,-width));mesh(parts,[a,left,b,right,mid],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],material);}
 let worldRef=null,shadowCoverRevision=-1,regionKey=null,land=null,landChunks=[],weaponKey=null,weaponMesh=null,weaponTip=1.4,bowRig=null,draws=0,tris=0,builds=0,buildMs=0,quality=1.0,frameCount=0,avgMs=16.7,lastTime=0,lastResize=0,viewport={w:1,h:1};
 let contactAnchors=new WeakMap(),resolvedContactAnchors=new WeakMap();const actorSockets=new Map(),effectSockets=new WeakMap(),effectTargets=new WeakMap(),projectileSockets=new WeakMap();const models=new Map(),weak=new WeakMap(),headingCache=new WeakMap(),lodCache=new WeakMap(),gaitCache=new WeakMap(),footCache=new WeakMap(),idlePoseCache=new WeakMap(),pending=new Map(),visibleKeys=new Set(),weaponTrail=[];let meshWorker=null,workerBusy=null,readyMesh=null,workerURL=null;
 try{if(opts.workerFactory)meshWorker=opts.workerFactory();}catch(e){meshWorker=null;}let focus=null,cameraArm=null,cameraOccluded=false,cameraLift=0,cameraYawShift=0,sunDir=solarDirection(null),az=.86,el=.54,dist=10.5,mode=1,eye=[0,8,10],center=[0,1,0],vp=I(),right=[1,0,0],forward=[0,0,-1],up=[0,1,0],fov=46*PI/180,aspect=1,stopped=false,lost=false;
 const presets=[{name:"Close",distance:7.3,elevation:.33},{name:"Action",distance:10.5,elevation:.54},{name:"Tactical",distance:20.5,elevation:1.05}];
 function setCameraPreset(n){mode=cl(Math.round(n),0,2);dist=presets[mode].distance;el=presets[mode].elevation;return presets[mode].name;}function changeCamera(){return setCameraPreset((mode+1)%3);}
 function orbit(dx,dy){az-=dx*.006;el=cl(el+dy*.005,.22,1.30);}
 function zoom(delta){dist=cl(dist*Math.exp(delta*.001),5.3,30);}
 function camera(w,dt,E){let aim=[w.p.x/U,(w.reviewStudio?cl(playerSize*.49,.65,2.2):cl(playerSize*.42,.68,1.75))+(w.p.altitude||0)/U,w.p.y/U];focus=focus?focus.map((v,i)=>mix(v,aim[i],1-Math.exp(-dt*12))):aim.slice();if(Math.hypot(...sub(focus,aim))>2.6)focus=aim.slice();let obs=w.reviewStudio?[]:E.regionObstacles(w);if(obs.some(o=>Math.hypot(focus[0]-o.x/U,focus[2]-o.y/U)<o.r/U+.18))focus=aim.slice();center=focus;let deep=(w.p.altitude||0)<-45,cameraDistance=w.reviewStudio?Math.max(dist,viewHeight*.95+1.8):deep?Math.min(dist,2.8):portraitCameraDistance(dist,playerSpan,aspect,fov),resolved=resolveCameraArm(center,az,el,cameraDistance,obs,w.region.id);let yawTarget=resolved.yaw-az;if(Math.abs(yawTarget)<.01&&Math.abs(cameraYawShift)>.01){let shift=cameraYawShift*Math.exp(-dt*7),off=[Math.sin(az+shift)*Math.cos(resolved.el)*cameraDistance,Math.sin(resolved.el)*cameraDistance,Math.cos(az+shift)*Math.cos(resolved.el)*cameraDistance],hit=cameraClearance(center,off,obs,28,w.region.id);if(cameraDistance*hit.fraction>=Math.min(resolved.distance,4.2)){resolved.offset=off;resolved.distance=Math.min(resolved.distance,cameraDistance*hit.fraction);yawTarget=shift;}}cameraYawShift=yawTarget;cameraOccluded=resolved.blocked||resolved.el>el+.01||Math.abs(cameraYawShift)>.01;cameraLift=resolved.el-el;let desired=Math.max(.55,resolved.distance);cameraArm=cameraArm===null||desired<cameraArm?desired:mix(cameraArm,desired,1-Math.exp(-dt*5));eye=add(center,mul(unit(resolved.offset),cameraArm));if(!reducedMotion&&!cameraOccluded&&shake>.0001){let t=lastTime*54;eye=add(eye,[Math.sin(t)*shake,Math.cos(t*1.21)*shake*.55,Math.sin(t*.81)*shake]);}if(deep&&E.waterDepth){const swimBase=Math.max(6.4,Math.min(12,playerSpan*1.55)),swimDistance=w.reviewStudio?swimBase:portraitCameraDistance(swimBase,playerSpan,aspect,fov),swim=resolveSwimCamera(center,az,el,swimDistance,(x,z)=>E.waterDepth(w,x*U,z*U)/U,obs,w.region.id,swimDistance>swimBase?swimDistance:0);eye=swim.eye;cameraArm=swim.distance;cameraOccluded=!swim.underwater;cameraYawShift=swim.yaw-az;}forward=unit(sub(center,eye));right=unit(cross(forward,[0,1,0]));up=cross(right,forward);vp=mm(perspective(fov,aspect,.12,105),view(eye,center));}
 function project(p){let q=transform(vp,p);if(q[3]<=.1)return null;let x=q[0]/q[3],y=q[1]/q[3];return {x:(x*.5+.5)*viewport.w,y:(.5-y*.5)*viewport.h,visible:Math.abs(x)<1.12&&Math.abs(y)<1.12};}
 function aim(x,y){let u=(x/viewport.w*2-1)*Math.tan(fov/2)*aspect,v=(1-y/viewport.h*2)*Math.tan(fov/2),d=add(forward,add(mul(right,u),mul(up,v)));let plane=Math.min(0,worldRef?.p?.altitude||0)/U;if(plane<0)plane+=.5;if(Math.abs(d[1])<.001)return null;let t=(plane-eye[1])/d[1];if(t<=0)return null;let p=add(eye,mul(d,t));return {x:cl(p[0]*U,0,1440),y:cl(p[2]*U,0,920)};}
 function combatAim(x,y){let w=worldRef;if(!w)return aim(x,y);let best=null;for(let e of w.enemies){if(e.dead||e===w.p||w.ecology?.companionId===e.id)continue;let m=actorSockets.get(e.id);if(!m)continue;let q=project(m.core),head=project(m.head);if(!q?.visible)continue;let radius=cl(head?Math.hypot(head.x-q.x,head.y-q.y)+16:24,20,65),score=Math.hypot(x-q.x,y-q.y)/radius,depth=Math.hypot(...sub(m.core,eye));if(score<=1&&(!best||score<best.score-.12||Math.abs(score-best.score)<=.12&&depth<best.depth))best={actor:e,score,depth};}if(best){let e=best.actor;return {x:e.x,y:e.y,...((e.altitude||w.p.altitude)?{altitude:e.altitude||0}:{}),targetId:e.id};}let p=aim(x,y);return p&&(w.p.altitude?{...p,altitude:Math.min(0,w.p.altitude)}:p);}
 function moveVector(x,y){let a=unit([right[0],0,right[2]]),b=unit([forward[0],0,forward[2]]);return {x:x*a[0]-y*b[0],y:x*a[2]-y*b[2]};}
 let gpuSizeDirty=true,gpuSizeObserver=null;
 function invalidateSize(){gpuSizeDirty=true;}
 if(typeof globalThis.ResizeObserver==="function"){try{gpuSizeObserver=new globalThis.ResizeObserver(invalidateSize);gpuSizeObserver.observe(canvas);}catch{gpuSizeObserver?.disconnect?.();gpuSizeObserver=null;}}
 function resize(){if(gpuSizeDirty||!gpuSizeObserver){let r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);viewport={w,h};aspect=w/h;gpuSizeDirty=false;}let d=Math.min(globalThis.devicePixelRatio||1,profile===0?1:1.5)*quality,px=Math.max(1,Math.round(viewport.w*d)),py=Math.max(1,Math.round(viewport.h*d));if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}gl.viewport(0,0,px,py);}
function framebufferOK(){let status=gl.checkFramebufferStatus(gl.FRAMEBUFFER);return status===gl.FRAMEBUFFER_COMPLETE;}
 function tex2D(w,h,internal,format,type,filter){let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,format,type,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
 function target(w,h,depth=false){let tex=tex2D(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR),fbo=gl.createFramebuffer(),rb=null;gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(depth){rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);}let ok=framebufferOK();gl.bindFramebuffer(gl.FRAMEBUFFER,null);let t={w,h,tex,fbo,rb};if(!ok){dropTarget(t);throw Error("Scene framebuffer incomplete");}return t;}
 function dropTarget(t){if(!t)return;gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fbo);if(t.rb)gl.deleteRenderbuffer(t.rb);}
 function freePost(){if(postTargets){dropTarget(postTargets.scene);dropTarget(postTargets.a);dropTarget(postTargets.b);postTargets=null;}}
 function ensurePost(){let f=profiles[profile].bloom;if(!f||postFailed){freePost();return false;}let w=canvas.width,h=canvas.height;if(postTargets?.scene.w===w&&postTargets?.scene.h===h&&postTargets.f===f)return true;freePost();let targets={f};try{targets.scene=target(w,h,true);let bw=Math.max(2,Math.floor(w*f)),bh=Math.max(2,Math.floor(h*f));targets.a=target(bw,bh);targets.b=target(bw,bh);postTargets=targets;return true;}catch(e){dropTarget(targets.scene);dropTarget(targets.a);dropTarget(targets.b);postFailed=true;return false;}}
 function freeShadow(){shadowStamp=-1;if(shadowTarget){gl.deleteTexture(shadowTarget.tex);gl.deleteFramebuffer(shadowTarget.fbo);shadowTarget=null;}}
 function ensureShadow(){let size=profiles[profile].shadow;if(!size||shadowFailed){freeShadow();return false;}if(shadowTarget?.size===size)return true;freeShadow();let tex=tex2D(size,size,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST),fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);let ok=framebufferOK();gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){gl.deleteTexture(tex);gl.deleteFramebuffer(fbo);shadowFailed=true;return false;}shadowTarget={size,tex,fbo};return true;}
 function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);}
 function lightMatrix(direction){let size=shadowTarget?.size||768,radius=Math.max(9,dist*.84),snap=radius*2/size,c=[Math.round(center[0]/snap)*snap,0,Math.round(center[2]/snap)*snap],e=add(c,mul(unit(direction),28));return mm(ortho(-radius,radius,-radius,radius,.1,60),view(e,c));}
 function finishPost(){let {scene,a,b}=postTargets;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);gl.bindVertexArray(fullVAO);gl.useProgram(blurProg);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(bu.uSource,0);let pass=(src,dst,extract,x,y)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst.fbo);gl.viewport(0,0,dst.w,dst.h);gl.bindTexture(gl.TEXTURE_2D,src.tex);gl.uniform1i(bu.uExtract,extract);gl.uniform2f(bu.uStep,x,y);gl.drawArrays(gl.TRIANGLES,0,3);draws++;tris++;};pass(scene,a,1,0,0);pass(a,b,0,1/a.w,0);pass(b,a,0,0,1/a.h);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(compositeProg);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.tex);gl.uniform1i(cu.uScene,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,a.tex);gl.uniform1i(cu.uBloom,1);gl.uniform1f(cu.uBloomStrength,profile===2?.49:.35);gl.drawArrays(gl.TRIANGLES,0,3);draws++;tris++;gl.activeTexture(gl.TEXTURE0);gl.depthMask(true);}
 function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;}}
 function terrain(w,E){let source=!!E.sourceFieldStatus?.(w),key=(source?"source:":"")+w.region.id+":"+w.region.seed+":"+!!w.region.legacy+":"+!!w.reviewStudio+":"+w.region.obstacles.map(o=>[o.x,o.y,o.r].join(":")).join(";");if(regionKey===key)return;regionKey=key;focus=null;cameraArm=null;shadowStamp=-1;weaponTrail.length=0;dispose(land);for(let c of landChunks)dispose(c.gpu);landChunks=[];let parts=[],th=w.region.theme,r=random(w.region.seed),ground=mat(th.ground,.9),stone=mat(th.stone,.65,.12),edge=mat(th.edge,.8),accent=mat(th.accent,.3,.1,.3);
 if(w.reviewStudio){let x=w.p.x/U,z=w.p.y/U,basalt=mat("#142b32",.72,.15),rim=mat("#668e85",.38,.65,.045),top=mat("#30494b",.88,.08);mesh(parts,[[x-45,-.48,z-45],[x-45,-.48,z+45],[x+45,-.48,z+45],[x+45,-.48,z-45]],[[0,1,2,3]],basalt);rod(parts,[x,-.47,z],[x,-.20,z],3.3,3.1,basalt,40);rod(parts,[x,-.20,z],[x,-.13,z],3.10,3.08,rim,40);rod(parts,[x,-.13,z],[x,-.01,z],3.08,3.03,top,40);for(let i=0;i<24;i++){let a=i*PI/12,xx=x+Math.cos(a)*2.88,zz=z+Math.sin(a)*2.88;rod(parts,[xx,-.01,zz],[xx,.006,zz],.026,.026,i%6===0?accent:rim,4);}land=upload(parts);return;}
 if(source){
  // Source is an isolated experiment, not a desert expedition. All stations and cover follow actual engine coordinates.
  const deck=mat("#223b43",.78,.12),rail=mat("#537a80",.48,.30,.025),socket=mat("#314e55",.65,.24),floor=mat("#142830",.88);
  const quad=(x0,z0,x1,z1,y,m)=>mesh(parts,[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]],[[0,1,2,3]],m);
  quad(-36,-36,1440/U+36,920/U+36,-.055,floor);
  // Match the 2D floor panel grid in engine coordinates. Keep seams below the main deck.
  const panelColors=["#192e35","#1a3037","#1b3239"].map(c=>mat(c,.87,.12));
  for(let z=0,iz=0;z<920;z+=112,iz++)for(let x=0,ix=0;x<1440;x+=112,ix++)quad((x+1)/U,(z+1)/U,(Math.min(1440,x+112)-1)/U,(Math.min(920,z+112)-1)/U,-.049,panelColors[(ix*7+iz*11)%3]);
  const z=w.region.spawn.y/U,x0=w.region.spawn.x/U-1.1,x1=w.region.sanctuary.x/U+1.8;
  quad(x0,z-2.8,x1,z+2.8,-.044,deck);
  for(let side of [-1,1]){quad(x0,z+side*2.54-.045,x1,z+side*2.54+.045,-.031,rail);
   for(let x=x0+.65;x<x1;x+=1.1)quad(x,z+side*2.32-.06,x+.36,z+side*2.32+.06,-.030,rail);}
  for(const n of w.matter.nodes){let x=n.x/U,zz=n.y/U,c=mat(n.material.color,.48,.25,.09);
   // Flush inlays and a central material specimen; no decorative collision surface.
   rod(parts,[x,-.043,zz],[x,-.018,zz],1.38,1.38,socket,12);
   rod(parts,[x,-.018,zz],[x,-.007,zz],1.18,1.18,rail,12);
   rod(parts,[x,-.007,zz],[x,.006,zz],1.07,1.07,deck,12);
   rod(parts,[x,0,zz],[x,.20,zz],.53,.39,socket,8);
   gem(parts,x,.20,zz,.30,.87,c,6);
   for(let i=0;i<6;i++){let a=i*PI/3,xx=x+Math.cos(a)*.87,yy=zz+Math.sin(a)*.87;
    rod(parts,[xx,.009,yy],[xx,.034,yy],.055,.055,c,4);}
  }
  for(const o of w.region.obstacles){let cover=[],x=o.x/U,zz=o.y/U,R=o.r/U,form=terrainForm(w.region.seed,x,zz);
   rock(cover,x,0,zz,R*.92,R*.60,stone,r,form);
   rod(cover,[x,0,zz],[x,.12,zz],R*.97,R*.91,socket,8);
   landChunks.push({cover:o,gpu:upload(cover),...terrainChunkBounds(cover)});
  }
  land=upload(parts);return;
 }
 let basin=E.waterBasin?.(w);
 if(!basin)mesh(parts,[[-36,-.055,-36],[-36,-.055,920/U+36],[1440/U+36,-.055,920/U+36],[1440/U+36,-.055,-36]],[[0,1,2,3]],ground);
 else {
  // Remove the original flat ground inside the basin. The same analytic profile drives simulation and mesh.
  let x=basin.x/U,z=basin.y/U,R=basin.radius/U,x0=-36,z0=-36,x1=1440/U+36,z1=920/U+36,angles=Array.from({length:64},(_,i)=>i*PI/32);
  for(let [xx,zz] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1]])angles.push((Math.atan2(zz-z,xx-x)+PI*2)%(PI*2));angles.sort((a,b)=>a-b);
  let points=[],faces=[],N=angles.length;for(let a of angles){let dx=Math.cos(a),dz=Math.sin(a),reach=Math.min(Math.abs(dx)<1e-8?Infinity:((dx>0?x1:x0)-x)/dx,Math.abs(dz)<1e-8?Infinity:((dz>0?z1:z0)-z)/dz);points.push([x+dx*R,-.055,z+dz*R],[x+dx*reach,-.055,z+dz*reach]);}
  for(let i=0;i<N;i++){let j=(i+1)%N;faces.push([2*i,2*j,2*j+1,2*i+1]);}mesh(parts,points,faces,ground);
  let radii=[basin.plateau,.55,.70,.85,1],bed=[],bedFaces=[],bedMat=mat(w.region.id==="glasswater"?"#1f4b60":"#254b45",.83,.06);for(let frac of radii)for(let a of angles){let xx=x+Math.cos(a)*R*frac,zz=z+Math.sin(a)*R*frac;bed.push([xx,-E.waterDepth(w,xx*U,zz*U)/U-.055,zz]);}
  bedFaces.push(Array.from({length:N},(_,i)=>N-1-i));for(let k=1;k<radii.length;k++)for(let i=0;i<N;i++){let j=(i+1)%N,prev=(k-1)*N,next=k*N;bedFaces.push([prev+i,prev+j,next+j,next+i]);}mesh(parts,bed,bedFaces,bedMat);
  let plant=mat(w.region.id==="glasswater"?"#4a8094":"#426a52",.62,.1),glimmer=mat("#82c9be",.42,.1,.09),rim=mat(w.region.id==="glasswater"?"#536e87":"#4b7867",.78);
  for(const colony of terrainBasinFlora(w.region,basin,(xx,zz)=>E.waterDepth(w,xx,zz)))for(const frond of colony.fronds)mesh(parts,frond.mesh.points,frond.mesh.faces,frond.accent?glimmer:plant);
  for(let i=0;i<28;i++){let a=i*PI*2/28,xx=x+Math.cos(a)*(R+.08),zz=z+Math.sin(a)*(R+.08);rock(parts,xx,-.05,zz,.11+.09*(i%4),.07+.035*(i%3),rim,r);}
 }
 // Thin natural strata sit above ground and below the expedition path; they never enter the basin or alter navigation.
 for(const p of terrainGroundPatches(w.region)){
  for(const [ring,y,weight] of [[p.outer,-.050,.15],[p.inner,-.046,.27]]){
   const tint=mat(p.color,.9),m={...ground,c:ground.c.map((v,k)=>mix(v,tint.c[k],weight))};
   const points=[[p.x/U,y,p.z/U],...ring.map(q=>[q[0]/U,y,q[1]/U])],faces=ring.map((_,i)=>[0,1+(i+1)%ring.length,1+i]);mesh(parts,points,faces,m);
  }
  for(const motif of p.motifs){const tint=mat(motif.color,.9),m={...ground,c:ground.c.map((v,k)=>mix(v,tint.c[k],motif.weight))};
   mesh(parts,motif.vertices.map(q=>[q[0]/U,-.041,q[1]/U]),[motif.vertices.map((_,i)=>i)],m);}
 }
 // Broad curved walkable paths in geometry, subdued so terrain does not compete with combat.
 // Curved, feathered earth route: no luminous rectangular strips.
 let pts=[w.region.spawn,...w.relays,w.region.sanctuary].map(q=>[q.x/U,q.y/U]),pathTint=mat(th.path,.94),edgePath={...ground,c:ground.c.map((v,i)=>mix(v,pathTint.c[i],.075))},midPath={...ground,c:ground.c.map((v,i)=>mix(v,pathTint.c[i],.18))},innerPath={...ground,c:ground.c.map((v,i)=>mix(v,pathTint.c[i],.29))},route=[];
 const cat=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
 for(let i=0;i<pts.length-1;i++){let q0=pts[Math.max(0,i-1)],q1=pts[i],q2=pts[i+1],q3=pts[Math.min(pts.length-1,i+2)],steps=Math.max(5,Math.ceil(Math.hypot(q2[0]-q1[0],q2[1]-q1[1])*2));for(let j=0;j<steps;j++){let t=j/steps;route.push([cat(q0[0],q1[0],q2[0],q3[0],t),cat(q0[1],q1[1],q2[1],q3[1],t)]);}}route.push(pts.at(-1));
 let strips=[[],[],[]];for(let i=0;i<route.length;i++){let prev=route[Math.max(0,i-1)],next=route[Math.min(route.length-1,i+1)],q=route[i],d=unit([next[0]-prev[0],0,next[1]-prev[1]]),n=[-d[2],0,d[0]],endFade=Math.min(1,(i+1)/5,(route.length-i)/5),width=(.76+.19*Math.sin(i*.37)+.07*Math.cos(i*.91))*endFade;for(let j=0;j<3;j++){let radius=width*[1.45,1,.62][j],y=-.033+j*.007;strips[j].push([[q[0]+n[0]*radius,y,q[1]+n[2]*radius],[q[0]-n[0]*radius,y,q[1]-n[2]*radius]]);}}
 for(let j=0;j<3;j++)for(let i=1;i<route.length;i++){let q=[strips[j][i-1][1],strips[j][i-1][0],strips[j][i][0],strips[j][i][1]];if(!basin||q.every(v=>Math.hypot(v[0]*U-basin.x,v[2]*U-basin.y)>basin.radius+5))mesh(parts,q,[[0,1,2,3]],[edgePath,midPath,innerPath][j]);}
 const moss=mat(w.region.id==="lumen"?"#557a4c":w.region.id==="glasswater"?"#527e91":"#9d8058",.87),shade=mat(w.region.id==="lumen"?"#273f34":th.edge,.94),pale=mat(th.path,.75),isForest=w.region.id==="lumen",isGlass=w.region.id==="glasswater";
 for(let o of w.region.obstacles){let startPart=parts.length,x=o.x/U,z=o.y/U,R=o.r/U,form=terrainForm(w.region.seed,x,z);
  for(const [j,q] of terrainCoverBaseGeometry(w.region.id,x,z,R,r,form).entries())mesh(parts,q.points,q.faces,j>0&&j%2===0?shade:stone);
  if(isForest){let h=Math.min(3.5,R*1.65*form.height),lean=Math.min(R*.35,form.lean),dx=Math.cos(form.turn)*lean,dz=Math.sin(form.turn)*lean,base=[x,.18,z],mid=[x-dx*.45,h*.62,z-dz*.45],top=[x+dx,h,z+dz];rod(parts,base,mid,R*.22,R*.15,shade,8);rod(parts,mid,top,R*.15,.035,stone,7);for(let j=0;j<6;j++){let a=form.turn+j*2.399+form.twist*j/5,dx=Math.cos(a),dz=Math.sin(a),a0=terrainTrunkPoint(base,mid,top,.36+j*.07),b0=[a0[0]+dx*R*.54*form.spread,h*(.62+j*.035),a0[2]+dz*R*.54*form.spread],c0=[a0[0]+dx*R*.82*form.spread,h*(.73+j*.025),a0[2]+dz*R*.82*form.spread];rod(parts,a0,b0,R*.075,.045,stone,5);rod(parts,b0,c0,.045,.012,shade,5);for(const leaf of terrainCanopyFronds(b0,c0,a,R,form,r))mesh(parts,leaf.mesh.points,leaf.mesh.faces,leaf.accent?accent:moss);}for(let j=0;j<5;j++){let a=j*1.256;rod(parts,[x,0,z],[x+Math.cos(a)*R*.85,.04,z+Math.sin(a)*R*.85],R*.11,.022,shade,6);}}
  else if(isGlass){for(let j=0;j<5;j++){let a=form.turn+j*2.4,rr=R*.48;gem(parts,x+Math.cos(a)*rr,.12,z+Math.sin(a)*rr,R*(.19+r()*.12),R*(.65+r()*.8)*form.height,j===0?accent:stone,5,(r()-.5)*.25);}}
  else{for(const [j,q] of terrainDuneCrownGeometry(x,z,R,r,form).entries())mesh(parts,q.points,q.faces,j%2?moss:stone);}
  let coverParts=parts.splice(startPart);landChunks.push({cover:o,gpu:upload(coverParts),...terrainChunkBounds(coverParts)});
 }
 // Low flora and mineral debris: visual variation without changing navigation.
 for(let i=0;i<260;i++){let x=1+r()*49,z=1+r()*31;if(basin&&Math.hypot(x*U-basin.x,z*U-basin.y)<basin.radius+12||w.region.obstacles.some(o=>Math.hypot(o.x/U-x,o.y/U-z)<o.r/U+.3)||w.matter.nodes.some(n=>Math.hypot(n.x/U-x,n.y/U-z)<1.25)||[w.region.spawn,...w.relays,w.region.sanctuary].some(n=>Math.hypot(n.x/U-x,n.y/U-z)<1.9))continue;let size=.10+r()*.28;
 if(isForest){for(let j=0;j<4;j++){let a=r()*2*PI,tip=[x+Math.cos(a)*size,size*(1.6+r()),z+Math.sin(a)*size];const material=j===0&&i%8===0?accent:moss;if(size>.23&&j<2){const q=terrainFrondGeometry([x,.015,z],tip,size*.34,size*.20);mesh(parts,q.points,q.faces,material);}else leaf(parts,[x,.015,z],tip,size*.24,material);}}
 else if(isGlass){if(i%3===0)gem(parts,x,0,z,size*.65,size*2.7,i%9===0?accent:stone,5);else rock(parts,x,0,z,size,.09,pale,r);}
 else{const d=terrainDebrisStyle(w.region.seed,x,z,size),fragment={...moss,c:ground.c.map((v,k)=>mix(v,moss.c[k],d.tint))};rock(parts,x,0,z,d.radius,d.height,fragment,r);if(i%6===0)leaf(parts,[x,.02,z],[x+.16,.22,z+.1],.07,shade);}
 }
 for(let n of w.matter.nodes){let x=n.x/U,z=n.y/U,c=mat(n.material.color,.28,.3,.22),t=n.material.traits;rod(parts,[x,0,z],[x,.25,z],.66,.49,edge,9);if(t.growth>.74&&t.conductivity<.7){for(let j=0;j<6;j++){let a=j*PI/3;rod(parts,[x,0,z],[x+Math.cos(a)*.55,.64,z+Math.sin(a)*.55],.15,.035,stone,5);}}for(let j=0;j<4;j++){let a=j*2.4,px=x+Math.cos(a)*.24,pz=z+Math.sin(a)*.24,h=.65+r()*.65;gem(parts,px,.14,pz,.17+j*.025,h,c,5,(r()-.5)*.20);}}
 for(let node of [...w.relays,w.region.sanctuary]){let x=node.x/U,z=node.y/U;rod(parts,[x,0,z],[x,.24,z],.9,.65,stone,12);for(let i=0;i<4;i++){let a=i*PI/2,px=x+Math.cos(a)*.53,pz=z+Math.sin(a)*.53;rod(parts,[px,.2,pz],[px,.9,pz],.13,.025,accent,5);}gem(parts,x,.25,z,.28,1.1,accent,6);if(node===w.region.sanctuary){for(let i=0;i<6;i++){let a=i*PI/3,xx=x+Math.cos(a)*1.12,zz=z+Math.sin(a)*1.12;rod(parts,[xx,.02,zz],[xx,.20,zz],.30,.24,shade,6);rod(parts,[xx,.2,zz],[xx,1.35+(i%2)*.22,zz],.16,.10,stone,6);gem(parts,xx,1.35+(i%2)*.22,zz,.15,.35,accent,5);}}}
 // Non-navigable distant silhouettes: raised relief outside the logical map only.
 let scenic=0;for(let side=0;side<4;side++)for(let j=0;j<4;j++){let horizon=[],a=(j+.5)/4,x=side===0?-3.8:side===1?1440/U+3.8:a*1440/U,z=side===2?-3.8:side===3?920/U+3.8:a*920/U,rad=2.3+r()*.75,h=1.4+r()*2.8;
  rock(horizon,x,-.07,z,rad,h,shade,r);for(let k=0;k<3;k++){let ang=k*2.399+r(),xx=x+Math.cos(ang)*rad*.5,zz=z+Math.sin(ang)*rad*.5;if(isGlass)gem(horizon,xx,h*.15,zz,.42+r()*.45,h*(.68+r()*.45),k===0?accent:stone,5,(r()-.5)*.32);else if(isForest){let top=[xx+.15,h+1.0+r(),zz+.1];rod(horizon,[xx,h*.23,zz],top,.26,.04,stone,6);for(let a0=0;a0<4;a0++){let t=a0*PI*.5;leaf(horizon,[xx,h+.25,zz],[top[0]+Math.cos(t)*.85,top[1],top[2]+Math.sin(t)*.85],.32,moss);}}else rock(horizon,xx,.1,zz,rad*.54,h*(.45+r()*.4),k%2?moss:stone,r);}
  landChunks.push({scenery:true,gpu:upload(horizon),...terrainChunkBounds(horizon)});scenic++;
 }
 // Low stonework at public landmarks; no obstacle is invented in a walkable area.
 for(let q of E.expeditionPoints?.(w)||[]){if(q.kind==="cache")continue;let x=q.x/U,z=q.y/U,c=q.kind==="shelter"?moss:pale;rod(parts,[x,-.045,z],[x,.085,z],1.16,1.12,shade,12);rod(parts,[x,.085,z],[x,.115,z],1.10,1.08,c,12);
  for(let i=0;i<(q.kind==="vista"?5:8);i++){let a=i*PI*2/(q.kind==="vista"?5:8),xx=x+Math.cos(a)*.89,zz=z+Math.sin(a)*.89;rod(parts,[xx,.11,zz],[xx,.20,zz],.19,.14,stone,5);if(i%2===0)gem(parts,xx,.20,zz,.055,.16,accent,4);}
 }
 const cell=14,grid=new Map(),globalParts=[];for(let part of parts){let {min,max}=terrainPartBounds(part);if(max[0]-min[0]>cell*.8||max[2]-min[2]>cell*.8){globalParts.push(part);continue;}let x=(min[0]+max[0])*.5,z=(min[2]+max[2])*.5,key=Math.floor(x/cell)+":"+Math.floor(z/cell),bucket=grid.get(key)||[];bucket.push(part);grid.set(key,bucket);}
 land=upload(globalParts);for(let b of grid.values())landChunks.push({gpu:upload(b),...terrainChunkBounds(b)});
 }
 function sphereVisible(p,r){let d=sub(p,eye),z=dot(d,forward),x=Math.abs(dot(d,right)),y=Math.abs(dot(d,up)),v=Math.max(.1,z)*Math.tan(fov*.5);return z+r>.1&&z-r<105&&x<v*aspect+r*1.35&&y<v+r*1.35;}
 function actorLOD(e,w,d){if(e.dead&&e!==w.p)return .48;if(e===w.p){return profile===0&&mode!==0&&dist>=9?.72:1;}if(e.boss&&d<220)return profile===0?.72:1;let old=lodCache.get(e),cut=profile===0?125:180,near=old===.72?d<cut+24:d<cut-12,level=near?.72:d>cut+145?.34:.48;if(profile===0&&d>cut)level=d>cut+90?.34:.48;lodCache.set(e,level);return level;}
 function frameMetrics(){let sorted=frameSamples.slice().sort((a,b)=>a-b),at=q=>Math.round((sorted[Math.min(sorted.length-1,Math.floor(q*(sorted.length-1)))]||0)*10)/10;return {p50Ms:at(.5),p95Ms:at(.95),sampleCount:sorted.length};}
 function startTimer(){if(!gpuTimer)return false;try{if(gpuQuery){if(gl.getQueryParameter(gpuQuery,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(gpuTimer.GPU_DISJOINT_EXT))gpuMs=gl.getQueryParameter(gpuQuery,gl.QUERY_RESULT)/1e6;gl.deleteQuery(gpuQuery);gpuQuery=null;}else return false;}gpuQuery=gl.createQuery();gl.beginQuery(gpuTimer.TIME_ELAPSED_EXT,gpuQuery);return true;}catch(e){if(gpuQuery)gl.deleteQuery(gpuQuery);gpuTimer=null;gpuQuery=null;return false;}}
 function modelKey(g){let k=weak.get(g);if(k===undefined){k=JSON.stringify(V.compact(g));weak.set(g,k);}return k;}
 function model(g,priority,detail){let k=modelKey(g)+'/'+detail;visibleKeys.add(k);let cached=models.get(k);if(cached){cached.last=frameCount;return cached;}if(workerBusy?.key!==k&&readyMesh?.key!==k&&(!pending.has(k)||priority<pending.get(k).priority))pending.set(k,{g,priority,detail});return null;}
 function storeMesh(key,data,ms){if(data.groups.length>BONES)throw Error("Anatomy exceeds bone budget");let packed=data.packed||V.packGPU(data.parts),gpu=upload(packed),markerBounds=boneMarkerBounds(packed.v,data.groups.length);models.set(key,{gpu,markerBounds,groups:data.groups,index:Object.fromEntries(data.groups.map((k,i)=>[k,i])),rig:data.rig,legCount:Object.keys(data.rig).filter(g=>/leg/i.test(g)&&data.rig[g].joints).length,spine:data.spine,factors:data.factors,hover:data.hover,mode:data.mode,genes:data.genes,socket:data.socket,frameId:data.frameId,bounds:data.bounds,emitters:data.emitters,last:frameCount});builds++;buildMs=ms;
 while(models.size>28){let old=[...models].filter(([k])=>!visibleKeys.has(k)).sort((a,b)=>a[1].last-b[1].last)[0];if(!old)break;dispose(old[1].gpu);models.delete(old[0]);}
 }
 function workerFail(){if(workerBusy&&visibleKeys.has(workerBusy.key))pending.set(workerBusy.key,workerBusy.item);workerBusy=null;readyMesh=null;if(meshWorker)meshWorker.terminate();meshWorker=null;}
 if(meshWorker){meshWorker.onmessage=e=>{if(stopped)return;let task=workerBusy;workerBusy=null;if(!task||e.data?.key!==task.key||e.data.error){if(task)pending.set(task.key,task.item);workerFail();return;}readyMesh=e.data;};meshWorker.onerror=()=>{if(!stopped)workerFail();};}
 function buildOne(){if(readyMesh){let r=readyMesh;readyMesh=null;if(visibleKeys.has(r.key)&&!models.has(r.key))storeMesh(r.key,r.data,r.ms);}
 if(!pending.size||workerBusy)return;let [key,item]=[...pending].sort((a,b)=>a[1].priority-b[1].priority)[0];pending.delete(key);if(models.has(key))return;if(meshWorker){workerBusy={key,item};try{meshWorker.postMessage({key,g:item.g,detail:item.detail});return;}catch(e){workerFail();return;}}
 let t=performance.now(),data=V.meshData(item.g,item.detail);storeMesh(key,data,performance.now()-t);
 }
 function alignRotation(a,b){let u=unit(a),v=unit(b),c=cl(dot(u,v),-1,1),axis=cross(u,v),s=Math.hypot(...axis);if(s<1e-6){if(c>0)return I();axis=unit(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0]));s=0;c=-1;}else axis=mul(axis,1/s);let [x,y,z]=axis,k=1-c;return new Float32Array([c+x*x*k,y*x*k+z*s,z*x*k-y*s,0,x*y*k-z*s,c+y*y*k,z*y*k+x*s,0,x*z*k+y*s,y*z*k-x*s,c+z*z*k,0,0,0,0,1]);}
 function limbMatrix(restA,restB,newA,newB){return mm(T(...newA),mm(alignRotation(sub(restB,restA),sub(newB,newA)),T(...mul(restA,-1))));}
function pose(data,actor,time,weaponId=null,gaitBlend=null,ctx=null){
 let react=reactionPose(data.mode,actor),walk=!!actor.moving&&!actor.dead&&react.dodge<.1,gait=actor.dead||react.dodge>=.1?0:gaitBlend??Number(walk),act=sampleAction(actor,weaponId,true),swing=actor.dead?0:act.flare+react.flare,t=appendagePhase(actor,time)/6,drive=actor.traversalActive&&!actor.dead?actor.traverseMode:null,flight=actor.altitude>0&&!actor.dead,flap=flight&&actor.flightActive,flapWeight=flight?cl(ctx?.flapBlend??Number(!!flap),0,1):0,swim=actor.waterborne&&!actor.dead,wet=actor.dead?0:cl(ctx?.wetBlend??Number(!!swim),0,1),air=flight?airPoseWeight(actor.altitude)*(1-wet):0,stroke=swimStrokePhase(actor,time),cycle=locomotionPhase(actor,time,3.1+data.genes[2]*.023,data.hover),settling=1-react.death,bob=(data.hover?Math.sin(time*2.2)*.09:mix(Math.sin(time*1.5)*.012,Math.sin(cycle*2)*.025,gait))*settling,hit=(actor.hit||0)/.18,recoil=hit>0?Math.sin(cl(hit,0,1)*PI)*.10:0;
 let weighted=weightPose(ctx?.mass??1.2,ctx?.balance??.5,act);act={...act,pitch:weighted.pitch,lift:weighted.lift,reach:weighted.reach};let mastery=masteryPose(actor),aimElevation=aimPitch(actor),dp=defensePose(actor),dw=dp.weight,dk=dp.kind,bodyMove=act.lunge-recoil-weighted.recoil-.06*dw,bodyLift=bob+act.lift-(dk==="root"||dk==="carapace"?.13:.05)*dw,bodyYaw=act.yaw,bodyPitch=act.pitch+.12*dw,bodyRoll=0,scale=data.factors.slice(),limbHealth=cl((actor.injury?.appendages??100)/100,0,1),axialHealth=cl((actor.injury?.axial??100)/100,0,1);bodyRoll+=Math.sin(cycle)*.075*(1-limbHealth)*gait;bodyLift-=.035*(1-limbHealth)*gait;
 bodyPitch+=aimElevation*mix(.15,.43,air+wet);if(actor.maneuver){let m=actor.maneuver;bodyPitch+=cl(m.dir.z*.60,-.6,.6);bodyLift+=m.phase==="windup"?-.12:.06;bodyRoll+=.07*Math.sin(time*10);}if(wet>0){bodyPitch+=cl((actor.verticalSpeed||0)*-.004,-.32,.32)*wet;bodyRoll+=(.075*Math.sin(stroke)+(ctx?.turnBank||0))*wet;bodyYaw+=.07*Math.sin(stroke)*wet;bodyLift*=mix(1,.4,wet);}if(flight){bodyPitch+=mix(.13,-.16,flapWeight)*air;bodyRoll+=Math.sin(time*3)*.045*air;if(data.mode==="winged"){/* Couple body follow-through to the same beat as the proximal wings. Fade under committed actions and blend into glide. */let beat=appendagePhase(actor,time,true),action=cl(Math.abs(act.lunge)*4+Math.abs(act.lift)*4+Math.abs(act.pitch)*3+act.flare+dw,0,1),follow=.60*air*flapWeight*(.25+.75*limbHealth)*(1-action);bodyLift+=follow*(.055*Math.sin(beat-.70)-bob)*mix(1,.4,wet);bodyPitch-=.025*follow*Math.cos(beat-.40);}}if(drive==="mass"){bodyPitch+=.13;bodyLift-=.045;}else if(drive==="wing"){bodyPitch-=.12;bodyLift+=.09;}else if(drive==="axial"){bodyYaw+=Math.sin(cycle)*.12;bodyPitch-=.045;}else if(drive==="root"){bodyLift-=.065;scale[2]*=1.05;}else if(drive==="tendril"){bodyMove+=.08*Math.sin(cycle);bodyPitch+=.07;}else if(drive==="flux"){scale[0]*=1.10+.04*Math.sin(cycle);scale[1]*=.92;}else if(drive==="stride"){bodyPitch+=.10;bodyLift+=.035*Math.sin(cycle*2);}
 // Grounded natural attacks load the legs before commitment and absorb the recoil after contact.
 // The pulse is zero at the actual release keyframe, preserving contact and emitter alignment.
 if(!weaponId&&!actor.dead&&!flight&&!swim&&wet<=1e-6&&!drive&&!actor.maneuver&&!mastery&&!dw&&!react.hit&&!react.dodge&&gait<.05&&data.legCount>=2&&["ground","upright","rooted"].includes(data.mode)&&["natural","bite","tail","grasp"].includes(act.kind)){
  let u=act.phase==="windup"?cl(act.t/.36,0,1):act.phase==="release"?cl((act.t-.56)/.44,0,1):0;
  let pulse=Math.sin(PI*u)**2*(1-gait/.05)*(.45+.55*limbHealth),heavy=cl(((ctx?.mass??1.2)-.7)/1.5,0,1),load=pulse*(.65+.35*heavy);
  bodyLift-=load*(act.phase==="windup"?.075:.045);bodyMove-=load*(act.phase==="windup"?.045:.025);
 }
 // Grounded weapon anticipation and recovery: keep grip/contact keyframes untouched.
 // Different delivery forms load the stance differently; do not move the aiming pose in flight or water.
 if(weaponId&&act.kind===weaponId&&!actor.dead&&!flight&&!swim&&wet<=1e-6&&!drive&&!actor.maneuver&&!mastery&&!dw&&!react.hit&&!react.dodge&&gait<.05&&data.legCount>=2&&["ground","upright","rooted"].includes(data.mode)){
  const profile=weaponId==="blade"?[.055,.035,.035,.022]:weaponId==="pike"?[.0325,.0275,.020,.015]:weaponId==="bow"?[.026,.016,.018,.010]:weaponId==="focus"?[.035,.020,.026,.015]:null;
  if(profile){let wind=act.phase==="windup",u=wind?cl(act.t/.36,0,1):act.phase==="release"?cl((act.t-.56)/.44,0,1):0,heavy=cl(((ctx?.mass??1.2)-.7)/1.5,0,1),load=Math.sin(PI*u)**2*(1-gait/.05)*(.45+.55*limbHealth)*(.65+.35*heavy),i=wind?0:2;
   bodyLift-=profile[i]*load;bodyMove-=profile[i+1]*load;
  }
 }
 if(mastery){let m=mastery.w,id=mastery.id,wind=mastery.wind;if(id==="rend"){bodyMove+=(wind?-.16:.24)*m;bodyPitch+=(wind?-.14:.26)*m;}else if(id==="coil"){bodyYaw+=Math.sin(time*12)*.30*m;bodyRoll+=.15*m;}else if(id==="bastion"){bodyLift-=.15*m;scale[1]*=1-.10*m;scale[2]*=1+.07*m;}else if(id==="sever"){bodyYaw+=(wind?-.36:.48)*m;bodyPitch+=.14*m;}else if(id==="gale"){bodyLift+=.13*m;bodyPitch-=.18*m;}else if(id==="torpedo"){bodyPitch+=aimElevation*.30;bodyMove+=(wind?-.10:.19)*m;scale[0]*=1+.10*m;}else if(id==="grove"){bodyLift-=.12*m;scale[2]*=1+.12*m;}else if(id==="fracture"){bodyPitch+=.22*m;bodyLift-=.16*m;bodyMove+=.10*m;}else if(id==="veil"){bodyRoll+=Math.sin(time*7)*.11*m;scale[0]*=1-.07*m;}else if(id==="snare"){bodyMove+=(wind?-.08:.13)*m;bodyLift+=.06*m;}else if(id==="recoil"){scale[1]*=1-(wind||actor.masteryGuard?.id==="recoil"?.23:-.10)*m;scale[2]*=1+.16*m;}else if(id==="chorus"){bodyLift+=.07*Math.sin(time*12)*m;scale[0]*=1+.045*m;}}if(data.mode==="swimmer"){
 // Wet axial motion uses the same travelling wave as the rear and tail bones.
 // Cross-fade the dry yaw instead of stacking two unrelated oscillators.
 let action=cl(Math.abs(act.lunge)*4+Math.abs(act.pitch)*3+act.flare+dw,0,1),propulsion=mix(.35,1,gait)*(.25+.75*axialHealth)*(1-.65*action);
 bodyYaw+=Math.sin(cycle)*mix(.045,.16,gait)*settling*(1-wet)+act.yaw*.55;
 if(wet>0){bodyYaw+=wet*(.15*propulsion*Math.sin(stroke+.35)-.07*Math.sin(stroke));bodyRoll+=wet*(.035*propulsion*Math.cos(stroke+.35)-.075*Math.sin(stroke));}
 bodyPitch+=-.045*swing;}
 if(data.mode==="winged"){bodyLift+=.085*swing;bodyRoll+=.055*Math.sin(cycle)*gait;bodyPitch+=-.10*swing;}
 if(data.mode==="amorphous"){scale[0]*=1+Math.sin(cycle)*.035*gait+act.lunge*.34;scale[1]*=1-Math.sin(cycle)*.045*gait+act.lift*.3;}
 if(data.mode==="radial"||data.mode==="colonial")bodyYaw*=.48;
 if(dk==="axial"){bodyYaw+=.23*dw;bodyRoll+=.10*dw;}if(dk==="flux"){scale[0]*=1+.09*dw;scale[1]*=1-.11*dw;scale[2]*=1+.08*dw;}if(dk==="carapace")scale[1]*=1-.06*dw;bodyMove+=react.move;bodyLift+=react.lift;bodyPitch+=react.pitch;bodyRoll+=react.roll;scale[0]*=react.sx;scale[1]*=react.sy;scale[2]*=react.sz;let root=mm(T(bodyMove,bodyLift,0),mm(ry(bodyYaw),mm(rx(bodyRoll),mm(rz(bodyPitch),S(...scale)))));if(react.death>0&&data.bounds){let mn=data.bounds.min,mx=data.bounds.max,lowest=Infinity;for(let x of [mn[0],mx[0]])for(let y of [mn[1],mx[1]])for(let z of [mn[2],mx[2]]){let q=transform(root,[x/data.factors[0],y/data.factors[1],z/data.factors[2]]);lowest=Math.min(lowest,q[1]);}root=mm(T(0,(-lowest+.025)*react.death,0),root);}
 let mats=data.groups.map(()=>root),grip=null,footContacts=[];
 const pivotRotate=(parent,p,q)=>mm(parent,mm(T(...p),mm(rx(q[0]),mm(ry(q[1]),mm(rz(q[2]),T(...mul(p,-1)))))));
 let groundPhase=ctx?.groundSpine&&!actor.dead&&!flight&&!swim&&!drive&&!actor.maneuver&&Number.isFinite(ctx?.motion?.travel)?Math.max(0,ctx.motion.travel)/(ctx.stride||28)*2*PI:null;
 if(data.spine){for(let b of data.spine.bones)mats[b.group]=pivotRotate(mats[b.parent]||root,b.pivot,spineAngles(b.kind,actor,time,act,gait,data.mode,ctx?.impact,wet,groundPhase));let j=data.spine.jaw;if(j)mats[j.group]=pivotRotate(mats[j.parent]||root,j.pivot,spineAngles("Jaw",actor,time,act,gait,data.mode,ctx?.impact,wet));}
 const parentFor=r=>{let b=r.spineBind;return b?blendPoseMatrix(mats,b[0],b[1],b[2]):root;};
 let ordered=data.ordered||(data.ordered=[...data.groups.entries()].filter(([i,k])=>data.rig[k]).sort((a,b)=>Number(b[1]==="arm1")-Number(a[1]==="arm1"))),exitWeight=ctx?.exitWeight||0;
 // Carry residual swing lift only if an unaffected support tripod is available in the new gait.
 if(exitWeight>0&&ctx.exitLift?.size){let support=0;for(let [,g] of ordered){let r=data.rig[g];if(!/leg/i.test(g)||!r.joints||ctx.exitLift.has(g))continue;let phase=Number.isFinite(ctx?.motion?.travel)?Math.max(0,ctx.motion.travel)/(ctx.stride||28)+(r.side===1?0:.5)+(r.gait||0)*.5:(cycle+(r.side===1?0:PI)+(r.gait||0)*PI)/(2*PI);if(gaitFoot(phase,0,0).stance)support++;}if(support<3)exitWeight=0;}for(let [i,g] of ordered){let r=data.rig[g];if(!r)continue;let limbFlinch=ctx?.impact?.part==="appendages"&&(ctx.impact.side==="center"||ctx.impact.side===(r.side===1?"right":"left"))?Math.sin(PI*cl((actor.hit||0)/.18,0,1))*ctx.impact.strength:0;let a=0,b=0,x=0,ph=(r.side===1?0:PI)+(r.front?0:PI)+(r.idx||0)*.9,base=mm(parentFor(r),T(...r.pivot));
 if(r.joints){let rest=r.joints,target=rest[2].slice(),phase=cycle+(r.side===1?0:PI);
 if(/leg/i.test(g)){phase+=(r.gait||0)*PI;let span=g.startsWith("aLeg")?.24:.25,phase01=Number.isFinite(ctx?.motion?.travel)?Math.max(0,ctx.motion.travel)/(ctx.stride||28)+(r.side===1?0:.5)+(r.gait||0)*.5:phase/(2*PI),foot=gaitFoot(phase01,span*(.62+.38*limbHealth)*gait,.15*(.5+.5*limbHealth)*gait);if(ctx?.pivot>0){let step=gaitFoot(ctx.pivot+(r.side===1?0:.5)+(r.gait||0)*.5,0,.12);foot={...step,forward:0,phase:((ctx.pivot+(r.side===1?0:.5)+(r.gait||0)*.5)%1+1)%1};}let strength=(.28+.72*gait)*(.25+.75*limbHealth),ground=1-air-wet;target[0]+=(foot.forward-bodyMove*.66/Math.max(.7,scale[0]))*ground-.13*air+Math.cos(stroke+ph)*.25*strength*wet;target[1]+=(foot.lift-bodyLift/Math.max(.7,scale[1]))*ground+.22*air+(.12+(.05+.10*Math.sin(stroke+ph))*strength)*wet;target[2]+=(r.side||1)*(-.045*air+.07*strength*wet);if(dw>0){target[2]+=(r.side||1)*.07*dw;target[0]+=(r.front?.06:-.04)*dw;}if(act.phase!=="idle"&&r.front)target[0]+=.07*swing;if(react.fold){target[0]-=.12*react.fold;target[1]+=.28*react.fold;}target[0]-=.10*limbFlinch;target[1]+=.15*limbFlinch;if(ctx?.feet&&!swim&&wet<=1e-6&&!flight&&!actor.dead&&limbFlinch<.02&&react.dodge<.1&&(gait>.05||ctx.pivot>0)&&act.phase==="idle"){let world=mm(ctx.world,base),nominal=transform(world,target).slice(0,3),planted;if((ctx.pivot>0||ctx.regularSwing)&&!foot.stance){let old=ctx.feet.get(g),start=old?.stance?old.point:old?.start||nominal,phase=cl((((ctx.pivot>0?foot.phase:phase01)%1+1)%1-.58)/.42,0,1),u=ctx.pivot>0?phase:Math.min(1,phase*2),w=u*u*(3-2*u),delta=Math.hypot(start[0]-nominal[0],start[2]-nominal[2]),weight=(1-w)*Math.min(1,.08/Math.max(.001,delta)),point=[mix(nominal[0],start[0],weight),nominal[1],mix(nominal[2],start[2],weight)];ctx.feet.set(g,{point,stance:false,start});planted=inversePosePoint(world,point);if(planted)target=planted;}else planted=plantFoot(ctx.feet,g,world,nominal,foot.stance,ctx.reset,data.legCount===4&&ctx.contactHistory?(actor.moving&&ctx.pivot===0?.85:ctx.pivot>0?.46:.38):data.legCount===2&&ctx.contactHistory&&actor.genome?.lineage?.morph&&actor.moving&&ctx.pivot===0?0.5:.38);if(planted&&foot.stance){let origin=rest[0],l1=Math.hypot(...sub(rest[1],origin)),l2=Math.hypot(...sub(rest[2],rest[1])),lo=Math.abs(l1-l2)+.0001,hi=l1+l2-.0001,d=Math.hypot(...sub(planted,origin)),nom=Math.hypot(...sub(target,origin));if((d<lo||d>hi)&&nom>=lo&&nom<=hi){let delta=sub(target,planted),v=sub(planted,origin),radius=d>hi?hi:lo,A=dot(delta,delta),B=2*dot(v,delta),C=dot(v,v)-radius*radius,disc=Math.max(0,B*B-4*A*C),t=(-B+(d>hi?-1:1)*Math.sqrt(disc))/(2*A);if(Number.isFinite(t)&&t>=0&&t<=1){planted=add(planted,mul(delta,t));ctx.feet.get(g).point=transform(world,planted).slice(0,3);}}target=planted;}}else ctx?.feet?.delete(g);let exitLifted=false,oldY=ctx?.exitLift?.get(g);if(Number.isFinite(oldY)&&exitWeight>0){let world=mm(ctx.world,base),point=transform(world,target).slice(0,3),dy=Math.max(0,oldY-point[1])*exitWeight;if(dy>.001){point[1]+=dy;let next=inversePosePoint(world,point),l1=Math.hypot(...sub(rest[1],rest[0])),l2=Math.hypot(...sub(rest[2],rest[1])),d=next?Math.hypot(...sub(next,rest[0])):Infinity;if(d>=Math.abs(l1-l2)+.0001&&d<=l1+l2-.0001){target=next;exitLifted=true;}}}
 // Grounded biped / Vesper support: retain the last solved world contact, not the unconstrained IK request.
 // Limit horizontal catch-up using the remaining 3D step budget; never keep a raised foot as a planted anchor.
 let history=ctx?.contactHistory,historyWorld=history&&mm(ctx.world,base),dryHistory=history&&!flight&&!swim&&wet<=1e-6&&!actor.dead&&react.dodge<.1; if(dryHistory){let prior=history.get(g),nominal=transform(historyWorld,target).slice(0,3);if(prior&&!ctx.reset){let step=ctx.poseDt,delta=sub(nominal,prior.point),d=Math.hypot(...delta),cap=(foot.stance&&!prior.stance?actor.traversalActive?Math.max(.135,(ctx.motion?.speed||0)*0.001):.135:foot.stance&&prior.stance&&(act.phase!=="idle"||actor.castAnim>0||actor.attack>0||actor.weaponQueue)?(data.legCount===4?.02:0.05):actor.traversalActive?Math.min(.45,Math.max(.28,(ctx.motion?.speed||0)*0.0014)):data.legCount===4&&ctx.pivot>0?.23:.28)*(step*60);if(step===0||d>cap){let planar=Math.hypot(delta[0],delta[2]),horizontal=Math.sqrt(Math.max(0,cap*cap-delta[1]*delta[1])),weight=Math.min(1,horizontal/Math.max(.0001,planar)),point=step===0?prior.point:[prior.point[0]+delta[0]*weight,nominal[1],prior.point[2]+delta[2]*weight],q=inversePosePoint(historyWorld,point);if(q)target=q;}}}else history?.delete(g);
 // Keep a planted foot on its world-height plane if history catch-up exceeds reach.
 if(dryHistory&&data.legCount===4&&foot.stance&&ctx.poseDt>0){let origin=rest[0],l1=Math.hypot(...sub(rest[1],origin)),l2=Math.hypot(...sub(rest[2],rest[1])),hi=l1+l2-.0002,v=sub(target,origin),n=unit([historyWorld[1],historyWorld[5],historyWorld[9]]),height=dot(v,n),horizontal=sub(v,mul(n,height)),r=Math.hypot(...horizontal);if(Math.hypot(...v)>hi&&Math.abs(height)<hi&&r>1e-8){let limit=Math.sqrt(Math.max(0,hi*hi-height*height));target=add(origin,add(mul(n,height),mul(horizontal,limit/r)));}}
 let q=solveLimb(rest,target,sub(rest[1],rest[0]));if(dryHistory){let point=transform(historyWorld,q.end).slice(0,3);history.set(g,{point,stance:foot.stance});let plant=ctx.feet?.get(g);if(plant?.stance)plant.point=point.slice();}mats[i]=mm(base,limbMatrix(rest[0],rest[1],q.start,q.joint));mats[data.index?.[g+"$lower"]??data.groups.indexOf(g+"$lower")]=mm(base,limbMatrix(rest[1],rest[2],q.joint,q.end));if(ctx?.world){let p=transform(mm(ctx.world,base),q.end).slice(0,3);footContacts.push({kind:g,stance:!flight&&!swim&&wet<=1e-6&&!actor.dead&&foot.stance&&!exitLifted&&(gait>.05||ctx?.pivot>0),p,clamped:q.clamped});}continue;}
 if(g.startsWith("arm")){if(weaponId){let right=r.side===1,draw=weaponId==="bow",two=draw||weaponId==="pike";target[0]+=right?.17+act.reach:two?.20:-.06;target[1]+=right?.14+act.raise:two?.24:.07;target[2]+=right?-.06:two?.13:-.02;if(two&&right){target[0]+=draw?.14:-.16;target[1]+=.11;target[2]-=.24;}if(right)target[1]+=Math.sin(aimElevation)*.44;
 // With a one-handed weapon, the free arm can counterbalance dry locomotion.
 // Never move the weapon hand or disturb two-handed and committed action poses.
 let free=freeArmGaitOffset(phase,groundPhase,r.side,gait,wet,data.legCount,weaponId,act.phase,dw);if(free){target[0]+=free[0];target[1]+=free[1];}let counter=freeArmAttackOffset(groundPhase,wet,r.side,data.legCount,weaponId,act,dw);if(counter){target[0]+=counter[0];target[1]+=counter[1];target[2]+=counter[2];}
 if(two&&!right&&grip){let span=draw?-.36-.24*act.draw:.38+.12*swing,desired=add(grip,[span*Math.cos(aimElevation),.015+span*Math.sin(aimElevation),draw?-.025:-.04]);target=sub(desired,r.pivot);}}else{let armSwing=armGaitOffset(phase,data.legCount===2?groundPhase:null,r.side,gait,wet);target[0]+=armSwing[0]+act.reach*.8*(1-gait);target[1]+=armSwing[1]+act.raise*.8*(1-gait);}
 if(dw>0&&dk==="limb"){target[0]+=.09*dw;target[1]+=.16*dw;}target[0]-=.16*limbFlinch;target[1]+=.11*limbFlinch;let q=solveLimb(rest,target,sub(rest[1],rest[0]));mats[i]=mm(base,limbMatrix(rest[0],rest[1],q.start,q.joint));mats[data.index?.[g+"$lower"]??data.groups.indexOf(g+"$lower")]=mm(base,limbMatrix(rest[1],rest[2],q.joint,q.end));if(r.side===1)grip=add(r.pivot,q.end);continue;}}
 if(gait>.001||data.hover){let w=(data.hover?1:gait)*settling;if(g.startsWith("wing"))x=(r.side||1)*(.20+mix(.30,.46,gait)*Math.sin(cycle)*settling);else if(g.startsWith("tentacle")){a=.13*Math.sin(cycle+(r.idx||0)*.84)*w;b=.14*Math.cos(cycle+(r.idx||0)*.84)*w;}else a=Math.sin(cycle+ph)*(g.startsWith("arm")?.25:r.claw||r.hover?.09:.21)*w;}
 if(g.startsWith("wing")&&flight){x=mix(x,(r.side||1)*mix(.18,.25+.85*Math.sin(time*12+(r.idx||0)*.15),flapWeight),air);a+=mix(.08,Math.sin(time*12-.7)*.14,flapWeight)*air;}if(g.startsWith("wing")&&drive==="wing")x+=(r.side||1)*(.18+.16*Math.sin(cycle));if(g.startsWith("tentacle")&&drive==="tendril"){a+=.19*Math.sin(cycle+(r.idx||0));b+=.17*Math.cos(cycle+(r.idx||0));}if(g.startsWith("wing"))x+=(r.side||1)*(.26*swing-.85*react.death-(dk==="wing"?.68*dw:0));if(g.startsWith("tentacle")&&dk==="tendril"){a+=.24*dw;b+=(r.side||1)*.30*dw;}if(r.claw&&dk==="limb"){a-=.27*dw;b-=.15*(r.side||1)*dw;}
 if(mastery){let m=mastery.w;if(mastery.id==="gale"&&g.startsWith("wing")){x+=(r.side||1)*(mastery.wind?.70:-.48)*m;a+=.23*m;}if(mastery.id==="snare"&&g.startsWith("tentacle")){a+=(mastery.wind?-.30:.60)*m;b+=.20*Math.sin((r.idx||0)*2)*m;}if(mastery.id==="veil"&&g.startsWith("tentacle"))a+=.21*Math.sin(time*6+(r.idx||0))*m;if(mastery.id==="coil"&&g==="tail")b+=Math.sin(time*10)*.62*m;if(mastery.id==="torpedo"&&g==="tail")b+=Math.sin(time*16)*.48*m;}if(g.startsWith("tentacle")){a+=.18*swing-.27*react.death;b+=.18*Math.sin((r.idx||0)*1.7+act.t*PI)*swing;}
 if(r.claw){a-=.35*swing;b-=.35*(r.side||1)*swing;}else if(g.startsWith("arm")){a-=act.reach*1.5;b+=(r.side||1)*act.yaw;}
 if(g==="tail"){let dry=Number.isFinite(groundPhase),p=Math.max(0,Number.isFinite(actor.motionTime)?actor.motionTime:0),tailT=Number.isFinite(ctx?.tailLocalTime)?appendagePhase(actor,ctx.tailLocalTime)/6:t,tailIdlePitch=mix(Math.sin(t*2),Math.sin(tailT*2),1-air-wet),tailIdleYaw=mix(Math.sin(t*1.6),Math.sin(tailT*1.6),1-air-wet),tailPitch=dry?mix(tailIdlePitch*.045,Math.sin(p*2)*.045,gait):tailIdlePitch*.045,tailYaw=dry?mix(tailIdleYaw*.12,Math.sin(p*1.6)*.25,gait):tailIdleYaw*mix(.12,.25,gait);a=tailPitch*settling+.09*swing-.16*react.death+(dk==="axial"?.16*dw:0);b=(tailYaw*settling-act.yaw*.8+(act.kind==="tail"?.65*swing:0))*(.55+.45*axialHealth);b+=Math.sin(stroke-.6)*.36*axialHealth*wet;}if(g.startsWith("tentacle")){a+=.21*Math.sin(stroke+(r.idx||0))*wet;b+=.16*Math.cos(stroke+(r.idx||0))*wet;}if(g.startsWith("wing"))x=mix(x,(r.side||1)*.18,wet);if(g.startsWith("wing")||g.startsWith("tentacle")){let q=.55+.45*limbHealth;a*=q;b*=q;x*=q;}if(g.startsWith("fin")){let drive=mix(gait*.5,1,wet),finHealth=.18+.82*axialHealth;x+=(r.side||1)*(.12+.26*Math.sin(stroke+ph)*drive)*finHealth;b+=(r.side||1)*.12*Math.cos(stroke+ph)*drive*finHealth;a-=.12*(1-axialHealth);}if(g.startsWith("wing")||g.startsWith("tentacle")||r.claw){a-=.24*limbFlinch;b+=(r.side||1)*.17*limbFlinch;}if(g==="tail"&&ctx?.impact?.part==="axial")b+=.28*Math.sin(PI*cl((actor.hit||0)/.18,0,1))*ctx.impact.strength;mats[i]=mm(base,mm(rx(x),mm(ry(b),rz(a))));if(r.softJoints&&r.joints){let lower=data.index?.[g+"$lower"]??data.groups.indexOf(g+"$lower");if(lower>=0){let pivot=r.joints[1],q=softJointAngles(g,actor,time,r.side||1,r.idx||0,act,gait,flapWeight,wet,ctx?.tailLocalTime),bend=mm(rx(q[0]),mm(ry(q[1]),rz(q[2])));mats[lower]=mm(mats[i],mm(T(...pivot),mm(bend,T(...mul(pivot,-1)))));}}}
 mats.footContacts=footContacts;return mats;}
 function makeWeapon(w,E,mount){let a=w.p.weapons[w.p.equipped],spec=E.weaponFor(w),key=JSON.stringify([a.id,a.material.seed,a.reforges,a.material.traits,spec.range,mount]);if(weaponKey===key)return;weaponKey=key;weaponTrail.length=0;dispose(weaponMesh);let parts=[],t=a.material.traits,c=mat(a.material.color,.26,.65,.05),grip=mat("#3c4649",.72,.12),light=mat(a.material.color,.20,.2,.75),trim=mat("#c2a77c",.3,.7);
 rod(parts,[-.42,0,0],[.26,0,0],.09,.085,grip,8);rod(parts,[-.43,0,0],[-.31,0,0],.12,.10,trim,8);let L=1.15+cl(spec.range/240,0,1)*.38,B=.11+t.density*.12;weaponTip=a.id==='blade'?L+.34:a.id==='pike'?L+.86:a.id==='focus'?L+.49:0;
 if(a.id==="blade"){rod(parts,[.20,0,-.28],[.20,0,.28],.075,.075,trim,6);prism(parts,[[.23,-B],[L*.77,-B*1.2],[L+.34,0],[L*.77,B*1.3],[.23,B]],.045,c);prism(parts,[[.28,-.025],[L+.25,0],[.28,.025]],.055,light);}
 else if(a.id==="pike"){rod(parts,[.22,0,0],[L+.25,0,0],.072,.05,grip);prism(parts,[[L+.86,0],[L-.1,.20],[L+.1,0],[L-.1,-.20]],.06,c);rod(parts,[L,0,0],[L+.67,0,0],.025,.008,light,5);}
 else if(a.id==="bow"){for(let side of [-1,1]){let a0=[0,0,0],a1=[-.12,0,side*.56],a2=[-.40,0,side*1.02],a3=[-.68,0,side*1.17];rod(parts,a0,a1,.095,.075,c);rod(parts,a1,a2,.075,.048,c);rod(parts,a2,a3,.048,.018,trim);}}
 else{rod(parts,[.2,0,0],[L,0,0],.105,.08,c);for(let i=0;i<4;i++){let a=i*PI/2;rod(parts,[L-.15,0,0],[L+.35,Math.cos(a)*.25,Math.sin(a)*.25],.065,.018,trim,5);}rod(parts,[L-.02,0,0],[L+.49,0,0],.20,.004,light,6);}
 // Material-bound grip ribs and distinct fittings. These are cached with the weapon mesh, not animated geometry.
 const band=(x,width,r0,r1,m=trim)=>rod(parts,[x-width*.5,0,0],[x+width*.5,0,0],r0,r1,m,6);
 const rib=mat(a.material.color,.62,.22),fitting=mat(a.material.color,.36,.58,.02);
 for(let i=0;i<4;i++)band(-.265+i*.095,.024,.094,.094,i%2?rib:grip);
 band(.155,.052,.106,.106);band(.205,.042,.114,.094,fitting);
 if(a.id==="blade"){
  for(const side of [-1,1])rod(parts,[.20,0,side*.09],[.12,0,side*.27],.079,.046,fitting,6);
  band(.27,.052,.119,.103,fitting);
 }else if(a.id==="pike"){
  for(let i=0;i<3;i++)band(.39+i*(L-.48)/3,.035,.079,.076,rib);
  band(L-.16,.11,.108,.083,fitting);
 }else if(a.id==="bow"){
  for(const side of [-1,1]){rod(parts,[-.065,.055,side*.32],[-.145,.045,side*.59],.045,.026,fitting,6);rod(parts,[-.25,.039,side*.76],[-.40,.025,side*1.02],.038,.019,trim,6);}
 }else{
  band(L-.28,.09,.148,.127,fitting);band(L-.07,.075,.144,.168);
  for(let i=0;i<4;i++){let q=i*PI/2;rod(parts,[L-.10,Math.cos(q)*.16,Math.sin(q)*.16],[L+.15,Math.cos(q)*.19,Math.sin(q)*.19],.028,.019,rib,5);}
 }
 // A visible grip collar; the same connection geometry is used for a biological harness.
 rod(parts,[-.11,-.13,0],[-.11,.05,0],.16,.10,trim,7);if(mount==="harness"){for(let z of [-.17,.17]){rod(parts,[-.43,-.17,z],[.19,-.09,z],.115,.085,grip,7);rod(parts,[-.24,-.24,z],[-.11,-.03,0],.085,.065,trim,6);}rod(parts,[-.35,-.19,-.28],[-.35,-.19,.28],.10,.10,grip,7);rod(parts,[-.26,-.12,-.18],[-.26,-.12,-.48],.10,.06,grip,6);}weaponMesh=upload(parts);}
 function draw(gpu,model,ground=0,flash=0,rigCount=0){let uniforms=shadowPass?su:profile===0?fu:u;gl.uniformMatrix4fv(uniforms.uModel,false,model);gl.uniform1f(uniforms.uRigged,rigCount?1:0);if(rigCount)gl.uniformMatrix4fv(uniforms["uBones[0]"],false,bones.subarray(0,rigCount*16));if(!shadowPass){gl.uniform1f(uniforms.uGround,ground);gl.uniform1f(uniforms.uFlash,flash);}if(rigCount){gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);}else gl.disable(gl.CULL_FACE);gl.bindVertexArray(gpu.vao);gl.drawElements(gl.TRIANGLES,gpu.count,gl.UNSIGNED_INT,0);draws++;tris+=gpu.count/3;}
 // Batched translucent telegraphs, contact shadows, additive ribbons and sparks.
 let opaqueFX=[],addFX=[],fxStaging=new Float32Array(7*24016),fxVAO=gl.createVertexArray(),fxBuf=gl.createBuffer();gl.bindVertexArray(fxVAO);gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);gl.bufferData(gl.ARRAY_BUFFER,fxStaging.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);gl.bindVertexArray(null);
 function tint(hex,a){return [...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),cl(a,0,1)];}
 function tri(arr,a,b,c,color){if(arr.length+21>7*24000){fxDropped++;return;}arr.push(...a,...color,...b,...color,...c,...color);}
 function quad(arr,a,b,c,d,color){tri(arr,a,b,c,color);tri(arr,a,c,d,color);}
 function ribbon(arr,a,b,width,c){let d=sub(b,a),n=unit(cross(d,unit(sub(eye,a))));if(Math.hypot(...n)<.001)n=[0,1,0];n=mul(n,width*.5);quad(arr,add(a,n),sub(a,n),sub(b,n),add(b,n),c);}
 function arc(arr,x,z,r,width,start,end,y,c,segments=40){for(let j=0;j<segments;j++){let a=mix(start,end,j/segments),b=mix(start,end,(j+1)/segments),p=(t,d)=>[x+Math.cos(t)*d,y,z+Math.sin(t)*d];quad(arr,p(a,Math.max(0,r-width)),p(a,r),p(b,r),p(b,Math.max(0,r-width)),c);}}
 function disk(arr,x,z,r,y,c){arc(arr,x,z,r,r,0,PI*2,y,c,24);}
 function spark(arr,x,y,z,t,c,count=12,seed=0,power=1){count=Math.max(3,Math.floor(count*(profile===0?.55:1)));for(let i=0;i<count;i++){let a=i*2.399+seed,r=(.18+(i%5)*.14)*power*t,h=Math.sin(PI*t)*(.25+(i%4)*.2)*power,q=[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r],tail=[x+Math.cos(a)*Math.max(0,r-.18*power),y+h+.06,z+Math.sin(a)*Math.max(0,r-.18*power)];ribbon(arr,tail,q,.055*(1-t)+.014,c);}}
 function setFXLights(w){let lp=new Float32Array(8),lc=new Float32Array(6);if(profile!==0){let active=w.effects.filter(f=>["dnaCast","organCast","guardianRelease","castWindup","impact","matterReaction"].includes(f.kind)&&Math.hypot(f.x-w.p.x,f.y-w.p.y)<260).map(f=>({f,power:(f.kind==="castWindup"?.45:f.kind==="impact"?.7:1)*(f.kind==="castWindup"?1-f.life/f.max:f.life/f.max)})).sort((a,b)=>b.power-a.power).slice(0,2);active.forEach(({f,power},i)=>{const p=f.kind==="impact"?contactVisual(f):[f.x/U,(f.altitude||0)/U+.75,f.y/U];lp.set([...p,2.0+(f.r||25)/U*.35],i*4);lc.set(rgb(f.signature?.color||f.color||(f.kind==="impact"?"#ffd6a0":"#ace7cc")).map(c=>c*power*1.6),i*3);});}gl.uniform4fv(u["uFXLights[0]"],lp);gl.uniform3fv(u["uFXColors[0]"],lc);}
 function triColors(arr,a,b,c,ca,cb,cc){if(arr.length+21>7*24000){fxDropped++;return;}arr.push(...a,...ca,...b,...cb,...c,...cc);}
 function softRibbon(arr,a,b,widthA,widthB,c){let dir=sub(b,a),n=unit(cross(dir,unit(sub(eye,a))));if(Math.hypot(...n)<.001)n=[0,1,0];let ca=mul(n,widthA*.5),cb=mul(n,widthB*.5),l=add(a,ca),r=sub(a,ca),l2=add(b,cb),r2=sub(b,cb),zero=[c[0],c[1],c[2],0];triColors(arr,l,a,b,zero,c,c);triColors(arr,l,b,l2,zero,c,zero);triColors(arr,a,r,r2,c,zero,zero);triColors(arr,a,r2,b,c,zero,c);}
 function crescent(arr,x,z,r,width,a0,a1,y,c,t){let n=profile===0?20:38,prev=null;for(let i=0;i<=n;i++){let f=i/n,a=mix(a0,a1,f),w=width*Math.pow(Math.max(0,Math.sin(PI*f)),.7),q=[x+Math.cos(a)*r,y+.12*Math.sin(PI*f),z+Math.sin(a)*r],inner=[x+Math.cos(a)*Math.max(.01,r-w),q[1]-.05,z+Math.sin(a)*Math.max(.01,r-w)];if(prev){let zero=[...c.slice(0,3),0];triColors(arr,prev.q,prev.inner,inner,c,zero,zero);triColors(arr,prev.q,inner,q,c,zero,c);}prev={q,inner};}}
 function polygonRing(arr,x,z,r,y,sides,angle,width,c){let prev=null;for(let i=0;i<=sides;i++){let a=angle+i*2*PI/sides,q=[x+Math.cos(a)*r,y,z+Math.sin(a)*r];if(prev)ribbon(arr,prev,q,width,c);prev=q;}}
 // Core-specific geometry is orthogonal to cast delivery. Reuses the batched ribbon renderer.
 function coreGlyph(f,t,x,z,r,a,wind=false){let sig=f.signature;if(!sig)return;let beginA=addFX.length,beginO=opaqueFX.length;let fade=wind?.35+.6*t:Math.pow(1-t,.8),s=cl(sig.power||1,.7,1.4),col=tint(sig.color,fade*.65),accent=tint(sig.accent,fade*.80),secondary=tint(sig.secondaryColor,fade*.38),n=profile===0?6:12,seed=(sig.seed%997)*.0063,rr=(wind?.52:.68+t*.55)*s,yy=wind?.72:.48+t*.23;
 if(sig.glyph==="plasma"){let prev=null;for(let i=0;i<=n*2;i++){let v=i/(n*2),angle=seed+v*PI*4-t*9,q=[x+Math.cos(angle)*rr*(1-v*.65),.18+v*1.65,z+Math.sin(angle)*rr*(1-v*.65)];if(prev)softRibbon(addFX,prev,q,.12,.07,i%3===0?accent:col);prev=q;}for(let i=0;i<n;i++){let ang=seed+i*2.399,rad=rr*(.35+t);softRibbon(addFX,[x,.75,z],[x+Math.cos(ang)*rad,yy+(i%3)*.12,z+Math.sin(ang)*rad],.09,.015,secondary);}}
 else if(sig.glyph==="shards"){for(let i=0;i<n;i++){let ang=seed+a+i*2*PI/n,rad=rr*(.6+i%3*.15),p=[x+Math.cos(ang)*rad,yy+(i%4)*.11,z+Math.sin(ang)*rad],tip=[p[0]+Math.cos(ang)*.28*s,p[1]+.33*s,p[2]+Math.sin(ang)*.28*s],v=[p[0]-Math.sin(ang)*.08,p[1]-.12,p[2]+Math.cos(ang)*.08];triColors(addFX,p,tip,v,col,accent,[...col.slice(0,3),0]);ribbon(addFX,p,tip,.025,accent);}}
 else if(sig.glyph==="clock"){polygonRing(addFX,x,z,rr*1.18,.08,12,seed-t*1.6,.035,col);for(let i=0;i<12;i++){let ang=seed+i*PI/6-t*1.6,p=[x+Math.cos(ang)*rr*.90,.09,z+Math.sin(ang)*rr*.90],q=[x+Math.cos(ang)*rr*1.18,.09,z+Math.sin(ang)*rr*1.18];ribbon(addFX,p,q,i%3===0?.055:.023,accent);}for(let i=0;i<2;i++){let ang=seed+t*(i?-.8:5),r0=rr*(i?.53:.84);softRibbon(addFX,[x,.10,z],[x+Math.cos(ang)*r0,.10,z+Math.sin(ang)*r0],.075,.025,secondary);}}
 else if(sig.glyph==="lattice"){let sides=6,angle=seed+t*.35;polygonRing(addFX,x,z,rr,.12,sides,angle,.045,accent);polygonRing(addFX,x,z,rr*.84,1.27,sides,angle,.035,col);for(let i=0;i<sides;i++){let an=angle+i*PI/3,p=[x+Math.cos(an)*rr,.12,z+Math.sin(an)*rr],q=[x+Math.cos(an)*rr*.84,1.27,z+Math.sin(an)*rr*.84],b=angle+(i+1)*PI/3,r=[x+Math.cos(b)*rr,.12,z+Math.sin(b)*rr];ribbon(addFX,p,q,.035,accent);triColors(opaqueFX,p,q,r,[...col.slice(0,3),.025],[...col.slice(0,3),.08],[...col.slice(0,3),.025]);}}
 else if(sig.glyph==="tendril"){for(let i=0;i<Math.max(4,n/2);i++){let an=seed+i*PI*2/Math.max(4,n/2),p=[x,.06,z];for(let j=1;j<=5;j++){let v=j/5,angle=an+Math.sin(v*4+t*5)*.23,q=[x+Math.cos(angle)*rr*v,.07+Math.sin(v*PI)*.42,z+Math.sin(angle)*rr*v];softRibbon(addFX,p,q,.09*(1-v)+.015,.055*(1-v)+.012,col);if(j===3){let tip=[q[0]+Math.cos(angle+.8)*.22,q[1]+.25,q[2]+Math.sin(angle+.8)*.22];triColors(addFX,q,tip,[q[0]+.08,q[1]+.11,q[2]-.06],col,accent,[...col.slice(0,3),0]);}p=q;}}}
 else if(sig.glyph==="weave"){let pts=[];for(let i=0;i<Math.max(4,n/2);i++){let an=seed+i*PI*2/Math.max(4,n/2)+t*1.3;pts.push([x+Math.cos(an)*rr,yy+Math.sin(an*2)*.16,z+Math.sin(an)*rr]);}for(let i=0;i<pts.length;i++){let p=pts[i],q=pts[(i+2)%pts.length];softRibbon(addFX,p,q,.10,.065,col);softRibbon(addFX,[x,.66,z],p,.055,.03,secondary);disk(addFX,p[0],p[2],.065,p[1],accent);}}
 else if(sig.glyph==="echo"){for(let i=0;i<3;i++){let k=i/3,rad=rr*(.8+k*.54),alpha=fade*(.36-k*.15);crescent(addFX,x,z,rad,.18,a-1.4+k*.22,a+1.4+k*.22,yy+k*.19,tint(sig.color,alpha),t);polygonRing(addFX,x,z,rad*.72,.08+k*.02,8,seed+k*.35,.02,tint(sig.secondaryColor,alpha));}}
 // A narrow secondary-Core accent. The main effect stays recognizable at low quality.
 if(sig.secondary!==sig.primary)arc(addFX,x,z,rr*.62,.025,seed+t*2,seed+t*2+PI*.72,.12,secondary,12);let h=(f.altitude||0)/U;if(h){for(let i=beginA+1;i<addFX.length;i+=7)addFX[i]+=h;for(let i=beginO+1;i<opaqueFX.length;i+=7)opaqueFX[i]+=h;}
 }
function spatialEnd(f,start,range){let q=f.spatialAim;if(!q)return null;if(f.spatialEnd){let end=f.spatialEnd;return [end.x/U,(end.altitude||0)/U+.86,end.y/U];}let v=unit([q.x/U-f.x/U,((q.altitude||0)-(f.altitude||0))/U,q.y/U-f.y/U]);let b=add(start,mul(v,range));return [b[0],Math.max(-5.5,Math.min(6.4,b[1])),b[2]];}
 function spatialBasis(f){let q=f.spatialAim,h=(f.altitude||0)/U,origin=[f.x/U,h+.86,f.y/U],d=q?unit([(q.x-f.x)/U,((q.altitude||0)-(f.altitude||0))/U,(q.y-f.y)/U]):[Math.cos(f.a||0),0,Math.sin(f.a||0)];if(Math.hypot(...d)<.001)d=[1,0,0];let side=unit(cross(d,[0,1,0]));if(Math.hypot(...side)<.001)side=[1,0,0];return {origin,d,side,up:unit(cross(side,d))};}
 function orientedCrescent(f,r,width,a0,a1,col,lift=0){let {origin,d,side,up}=spatialBasis(f),n=profile===0?12:24,prev=null;for(let i=0;i<=n;i++){let t=i/n,ang=mix(a0,a1,t),v=add(mul(d,Math.cos(ang)),mul(side,Math.sin(ang))),outer=add(add(origin,mul(v,r)),mul(up,lift)),inner=add(add(origin,mul(v,Math.max(0,r-width))),mul(up,lift));if(prev){let zero=[...col.slice(0,3),0];triColors(addFX,prev.outer,prev.inner,inner,col,zero,zero);triColors(addFX,prev.outer,inner,outer,col,zero,col);}prev={outer,inner};}}
 function spatialPulse(f,r,col,t){let h=(f.altitude||0)/U+.65;for(let i=0;i<3;i++){let rr=r*(.9+i*.035),prev=null;for(let j=0;j<=24;j++){let a=j*PI/12,px=f.x/U,py=h,pz=f.y/U,q=i===0?[px+rr*Math.cos(a),py,pz+rr*Math.sin(a)]:i===1?[px+rr*Math.cos(a),py+rr*Math.sin(a),pz]:[px,py+rr*Math.cos(a),pz+rr*Math.sin(a)];if(prev)ribbon(addFX,prev,q,.055*(1-t)+.018,col);prev=q;}}}
 function partAnchor(meta,part,side){if(!meta)return null;if(part==="head")return meta.head;if(part==="axial")return meta.limbs.find(s=>s.kind==="tail")?.p||meta.core;if(part==="appendages"){let list=meta.limbs.filter(s=>s.kind!=="tail");if(list.length){if(side==="left"||side==="right"){let h=meta.head,c=meta.core,dx=h[0]-c[0],dz=h[2]-c[2],sg=side==="left"?-1:1;return list.slice().sort((a,b)=>sg*((b.p[2]-c[2])*dx-(b.p[0]-c[0])*dz-(a.p[2]-c[2])*dx+(a.p[0]-c[0])*dz))[0].p;}return list[0].p;}}return meta.core;}
 // Freeze the confirmed contact presentation for the lifetime of the event. Live sockets may move after impact.
 function contactVisual(f){const anchor=()=>contactEffectPoint(f,partAnchor(actorSockets.get(f.targetId),f.part,f.side),U);if(!f.kind)return anchor();let p=contactAnchors.get(f);if(!p){p=anchor();contactAnchors.set(f,p);}return p;}
// Organ/mastery releases contain resolved hit/miss records, not live target tracking.
 function resolvedContactVisuals(f){let points=resolvedContactAnchors.get(f);if(!points){points=confirmedPoints(f).map(q=>contactEffectPoint({contact:q},partAnchor(actorSockets.get(q.id),q.part,q.side),U));resolvedContactAnchors.set(f,points);}return points;}
// Resolve release destinations once, from the recorded contact. A nearby pose may refine height only.
function deliveryTargets(f){if(effectTargets.has(f))return effectTargets.get(f);let points=(f.points||[]).map(p=>{let m=actorSockets.get(p.id),o=[p.x/U,(p.altitude||0)/U,p.y/U],near=m?.origin?.every(Number.isFinite)&&Math.hypot(...sub(m.origin,o))<=1.6,anchor=near?partAnchor(m,p.contact?.part||p.part,p.contact?.side||p.side):null;return contactEffectPoint(p,anchor,U);});effectTargets.set(f,points);return points;}
function effectOrigin(f,live=false){if(f.ground)return [f.x/U,.12,f.y/U];let prev=effectSockets.get(f);if(prev&&!live)return prev;let meta=actorSockets.get(f.sourceId),origin=[f.x/U,(f.altitude||0)/U,f.y/U];if(meta&&((f.weaponId&&meta.weaponId!==f.weaponId)||((!live||f.weaponId)&&(!meta.origin||!meta.origin.every(Number.isFinite)||Math.hypot(...sub(meta.origin,origin))>1.6))))meta=null;let p=selectEmitter(meta,f.shape,meta?.weaponId,!!f.weapon||f.kind==="weaponWindup"||f.kind==="bowRelease",f.organ);if(!p)p=[f.x/U,.92+(f.altitude||0)/U,f.y/U];let bounded=p.every(Number.isFinite)&&Math.hypot(p[0]-f.x/U,p[2]-f.y/U)<5?p:[f.x/U,.92+(f.altitude||0)/U,f.y/U];if(!live)effectSockets.set(f,bounded.slice());return bounded;}
 function emitterFlash(p,t,col,hot,size=.30){let fade=1-t;for(let i=0;i<6;i++){let a=i*PI/3+t*2,q=[p[0]+Math.cos(a)*size*(.5+t),p[1]+Math.sin(a)*size*.7,p[2]+Math.sin(a)*size];softRibbon(addFX,p,q,.09*fade+.015,.014,hot);}disk(addFX,p[0],p[2],size*(.3+.5*fade),p[1],col);}
function organEffect(f,t,x,z,r,a,col,hot){let fade=1-t,p=effectOrigin(f),targets=f.resolved?resolvedContactVisuals(f):confirmedPoints(f).map(q=>actorSockets.get(q.id)?.core||[q.x/U,.75+(q.altitude||0)/U,q.y/U]),basis=spatialBasis(f),forward=basis.d,side=basis.side,count=profile===0?5:9;if(t<.35)emitterFlash(p,t/.35,col,hot,.25);
 if(f.organId==="bite"){let q=targets[0]||add(p,mul(forward,r*.6));for(let s of [-1,1]){let base=add(q,mul(side,s*(.56*(1-t)+.13))),tip=add(base,mul(forward,-.42));softRibbon(addFX,base,tip,.17*fade,.02,hot);crescent(addFX,q[0],q[2],.55+.28*(1-t),.18,a+s*.7-.5,a+s*.7+.5,q[1]+.10*s,col,t);}if(targets.length)spark(addFX,q[0],q[1],q[2],t,col,count,3,.8);}
 else if(f.organId==="claw"){if(f.spatialAim){for(let i=0;i<3;i++)orientedCrescent(f,r*(.90+i*.045),.22*fade+.035,-f.halfAngle,-f.halfAngle+2*f.halfAngle*Math.min(1,t*4),i===1?hot:col,(i-1)*.17);return;}for(let i=0;i<3;i++){let h=(f.altitude||0)/U,y=h+cl(p[1]-h+(i-1)*.16,.32,2.1),rad=r*(.90+i*.045),s=a-f.halfAngle,e=a+f.halfAngle;let end=s+(e-s)*Math.min(1,t*4);crescent(addFX,x,z,rad,.35*fade+.045,s,Math.max(s+.03,end),y,col,t);crescent(addFX,x,z,rad-.06,.09,s,Math.max(s+.03,end),y+.04,hot,t);}}
 else if(f.organId==="tail"||f.organId==="wing"){for(let i=0;i<4;i++){let q=cl(t*1.8-i*.14,0,1),dist=r*q;if(!q)continue;let h=(f.altitude||0)/U,y=f.organId==="wing"?Math.max(.35,(p[1]-h)*.55)*(1-q)+.13:.13+.22*Math.sin(q*Math.PI),w=(f.organId==="wing"?1.5:.7)*(q+.25),v=add([x,y+(f.altitude||0)/U,z],mul(forward,dist));softRibbon(addFX,add(v,mul(side,-w)),add(v,mul(side,w)),.24*fade+.03,.10,col);arc(addFX,v[0],v[2],w,.06,a-1.45,a+1.45,v[1],hot,20);}for(let i=0;i<count;i++){let q=(i+.5)/count,d=r*Math.min(1,t*1.7)*q,s=Math.sin(i*2.4),v=add(add([x,.25+q*.35+(f.altitude||0)/U,z],mul(forward,d)),mul(side,s*(.7+q*.7)));ribbon(addFX,sub(v,mul(forward,.4*fade)),v,.035,col);}}
 else if(f.organId==="root"){for(let i=0;i<8;i++){let angle=i*Math.PI/4,root=[x,.06,z],end=[x+Math.cos(angle)*r*Math.min(1,t*3),.06,z+Math.sin(angle)*r*Math.min(1,t*3)],mid=add(mixVec(root,end,.52),[Math.sin(angle)*.24,.36*fade,Math.cos(angle)*.24]);softRibbon(addFX,root,mid,.14,.095,col);softRibbon(addFX,mid,end,.095,.018,hot);}for(let q of targets)polygonRing(addFX,q[0],q[2],.55,.08,5,t,.055,col);}
 else if(f.organId==="tentacle"||f.organId==="colony"){let list=targets.length?targets:[add(p,mul(forward,r*.7))];for(let [i,q] of list.entries()){let prev=p;for(let j=1;j<=10;j++){let k=j/10,point=mixVec(p,q,k);point[1]+=.65*Math.sin(k*Math.PI)*fade;point[0]+=Math.sin(k*8+t*9+i)*.08;point[2]+=Math.cos(k*8+t*9+i)*.08;softRibbon(addFX,prev,point,f.organId==="tentacle"?.19:.075,.07,col);prev=point;}if(targets.length)polygonRing(addFX,q[0],q[2],.43+.12*fade,q[1],6,i+t,.045,hot);}}
 else {let ring=r*Math.min(1,t*2.5),h=(f.altitude||0)/U;if(f.spatialAim){spatialPulse(f,ring,col,t);return;}polygonRing(addFX,x,z,ring,.15+h, f.organId==="shell"?6:12,t*.6,.12*fade+.025,col);arc(addFX,x,z,ring,.045,0,PI*2,.18+h,hot);for(let i=0;i<count;i++){let a=i*2.4,q=[x+Math.cos(a)*ring*.8,.15+h+Math.sin(t*Math.PI)*.68,z+Math.sin(a)*ring*.8];ribbon(addFX,add(q,[0,-.14,0]),q,.05,hot);}}
}
function mixVec(a,b,t){return a.map((x,i)=>mix(x,b[i],t));}
function drawBioField(f,time){let x=f.x/U,z=f.y/U,r=f.r/U,col=tint(f.color||"#c0d0a0",cl(f.life/.35,0,1)*.52),a=time*.8;disk(opaqueFX,x,z,r,.046,[...col.slice(0,3),.10]);arc(addFX,x,z,r,.055,0,PI*2,.058,col,32);for(let j=0;j<(profile===0?7:12);j++){let ang=j*2.399+a,rr=r*(.36+.52*((j*7)%11)/10),q=[x+Math.cos(ang)*rr,.07,z+Math.sin(ang)*rr];if(f.kind==="rootCage"){let v=[q[0]+Math.sin(ang)*.28,.55+.22*Math.sin(time*3+j),q[2]+Math.cos(ang)*.28];softRibbon(addFX,q,v,.13,.025,col);softRibbon(addFX,v,[x+Math.cos(ang)*r*.76,.10,z+Math.sin(ang)*r*.76],.07,.02,col);}else if(f.kind==="prismRecall"){let h=.30+.42*(.5+.5*Math.sin(time*6+j));polygonRing(addFX,q[0],q[2],.24,h,4,-a,.04,col);ribbon(addFX,q,[q[0],h,q[2]],.055,col);}else if(f.kind==="gravityWell"){let v=[x+Math.cos(ang-.65)*rr*.68,.10,z+Math.sin(ang-.65)*rr*.68];softRibbon(addFX,q,v,.13,.05,col);}else if(f.kind==="entangle"){let v=[q[0]+Math.sin(ang)*.22,.28,q[2]+Math.cos(ang)*.22];softRibbon(addFX,q,v,.095,.018,col);}else if(f.kind==="wake"){ribbon(addFX,q,add(q,[Math.cos(ang)*.45,.07,Math.sin(ang)*.45]),.042,col);}else if(f.kind==="debris"||f.kind==="rupture"){let tip=add(q,[.05,f.kind==="rupture"?.19:.13,.04]);triColors(opaqueFX,q,tip,add(q,[.15,.01,-.11]),col,col,[...col.slice(0,3),.04]);}else{let y=.13+.22*(.5+.5*Math.sin(time*3+j));ribbon(addFX,q,[q[0],y,q[2]],.04,col);}}}
// Each mastery has a readable preparation, delivery and contact motif.
// All endpoint coordinates come from simulation, never a fabricated target.
function masteryFX(f,t,w){
 let fade=1-t,id=f.masteryId,origin=effectOrigin(f,f.kind==="masteryWindup"),col=tint(f.color||"#a7e7cb",.78*fade+.06),hot=tint("#f4f6e6",.78*fade),h=(f.altitude||0)/U,x=f.x/U,z=f.y/U,r=(f.r||30)/U,wind=f.kind==="masteryWindup",range=(f.visualRange??f.r??30)/U,points=f.resolved?resolvedContactVisuals(f):confirmedPoints(f).map(p=>[p.x/U,(p.altitude||0)/U+.76,p.y/U]),end=spatialEnd(f,origin,range)||add(origin,[Math.cos(f.a||0)*range,0,Math.sin(f.a||0)*range]),target=points[0]||end,count=profile===0?6:12;
 if(f.kind==="masteryGrove"){let life=f.life/f.max,rr=r*(.75+.25*Math.min(1,t*12));polygonRing(addFX,x,z,rr,.08,8,t*.2,.045,col);arc(addFX,x,z,rr,.11,0,PI*2,.06,tint(f.color,.32));for(let i=0;i<count;i++){let a=i*PI*2/count,rad=rr*(.5+.37*(i%3)/2),q=[x+Math.cos(a)*rad,.10,z+Math.sin(a)*rad],p=[x,.08,z],mid=mixVec(p,q,.55);mid[1]+=.28*Math.sin(Math.PI*Math.min(1,t*4));softRibbon(addFX,p,mid,.09,.07,tint(f.color,.35+.25*life));softRibbon(addFX,mid,q,.07,.035,col);let height=.23+.24*(.5+.5*Math.sin(w.clock*3+i));ribbon(addFX,q,add(q,[Math.cos(a)*.10,height,Math.sin(a)*.10]),.055,col);}return;}
 if(f.kind==="masteryLink"){let q=[f.tx/U,(f.targetAltitude||0)/U+.76,f.ty/U],n=profile===0?7:13,prev=origin;for(let j=1;j<=n;j++){let k=j/n,p=mixVec(origin,q,k);p[1]+=Math.sin(k*PI)*.22+Math.sin(k*8+t*8)*.10*Math.sin(k*PI);softRibbon(addFX,prev,p,id==="coil"?.12:.20,.05,col);prev=p;}polygonRing(addFX,q[0],q[2],.48,q[1],6,t,.045,hot);return;}
 if(f.kind==="masteryBreak"){polygonRing(addFX,x,z,.42+t*.40,h+.75,6,t*3,.035,col);spark(addFX,x,h+.75,z,t,col,count,2,.65);return;}if(f.kind==="masteryGuardContact"){let q=[x,h+.65,z];polygonRing(addFX,x,z,.75+t*.85,q[1],id==="bastion"?6:10,t*1.2,.095*fade+.02,col);spark(addFX,x,q[1],z,t,hot,count,1,.85);return;}
 if(wind){let power=.35+.65*t;if(f.enemy){let warning=[1,.38,.16,.55+.25*t];if(f.shape==="arc")orientedCrescent(f,r,.11,-f.halfAngle,f.halfAngle,warning);else if(f.shape==="beam"||f.shape==="chain")softRibbon(addFX,origin,end,.17,.08,warning);else polygonRing(addFX,x,z,.90,h+.12,6,t,.055,warning);}emitterFlash(origin,t,col,hot,.18+.20*t);if(f.shape==="arc")orientedCrescent(f,r,.075,-f.halfAngle,f.halfAngle,col);else if(f.shape==="beam"||f.shape==="chain"){softRibbon(addFX,origin,end,.075+.075*t,.025,col);arc(addFX,end[0],end[2],.30,.035,0,PI*2,end[1],col,16);}else polygonRing(addFX,x,z,.48+power*.55,h+.10,id==="bastion"?6:id==="grove"?8:10,t,.035,col);return;}
 if(f.kind==="masteryBurst"&&id==="bastion"){for(let q of points){softRibbon(addFX,origin,q,.30*fade+.06,.10,col);spark(addFX,q[0],q[1],q[2],t,hot,count,1,1);}return;}
 if(id==="rend"){for(let sign of [-1,1]){let b=spatialBasis(f),q=add(target,mul(b.side,sign*(.65*(1-t)+.08))),tip=add(q,mul(b.d,-.45));softRibbon(addFX,q,tip,.22*fade+.03,.035,col);softRibbon(addFX,tip,target,.08,.025,hot);}if(points.length)spark(addFX,target[0],target[1],target[2],t,col,count,2,.75);}
 else if(id==="coil"||id==="snare"){let base=spatialBasis(f),n=profile===0?10:18;for(let branch=0;branch<(id==="snare"?3:2);branch++){let prev=origin;for(let j=1;j<=n;j++){let v=j/n,q=mixVec(origin,target,v),ang=v*PI*(id==="coil"?6:3)+branch*PI*2/3+t*9,rad=.20*Math.sin(v*PI);q=add(q,add(mul(base.side,Math.cos(ang)*rad),mul(base.up,Math.sin(ang)*rad)));softRibbon(addFX,prev,q,id==="coil"?.13:.18,.035,col);prev=q;}}if(points.length)spark(addFX,target[0],target[1],target[2],t,hot,count,3,.6);}
 else if(id==="sever"){let half=f.halfAngle||.62,progress=Math.min(1,t*4);for(let i=0;i<3;i++)orientedCrescent(f,r*(.88+i*.055),.13*fade+.035,-half,-half+2*half*progress,i===1?hot:col,(i-1)*.16);for(let q of points)spark(addFX,q[0],q[1]-.22,q[2],t,col,count,4,.6);}
 else if(id==="gale"){let half=f.halfAngle||.88;for(let j=0;j<3;j++){let rr=r*Math.min(1,.22+t*1.55-j*.12);if(rr>.05)orientedCrescent(f,rr,.24*fade+.06,-half,half,col,(j-1)*.25);}for(let q of points)spark(addFX,q[0],q[1],q[2],t,hot,count,1,.8);}
 else if(id==="torpedo"){let v=spatialBasis(f);softRibbon(addFX,origin,end,.48*fade+.05,.13,col);softRibbon(addFX,origin,end,.11,.065,hot);for(let i=1;i<5;i++){let q=mixVec(origin,end,i/5),prev=null,rr=.22+.20*t;for(let j=0;j<=12;j++){let a=j*PI/6,p=add(q,add(mul(v.side,Math.cos(a)*rr),mul(v.up,Math.sin(a)*rr)));if(prev)ribbon(addFX,prev,p,.035,col);prev=p;}}}
 else if(id==="fracture"){let prev=[x,.12,z],v=spatialBasis(f);for(let i=1;i<=10;i++){let q=mixVec([x,.12,z],[end[0],.12,end[2]],i/10);q=add(q,mul(v.side,Math.sin(i*2.4)*.17*Math.sin(i*PI/10)));softRibbon(addFX,prev,q,.20*fade+.02,.035,col);if(i%2===0)spark(addFX,q[0],.20,q[2],t,hot,profile===0?3:5,i,.50);prev=q;}}
 else if(id==="chorus"){let ps=[origin,...points];for(let i=1;i<ps.length;i++){let p=ps[i-1],q=ps[i];softRibbon(addFX,p,q,.22*fade+.04,.07,col);softRibbon(addFX,p,q,.055,.035,hot);polygonRing(addFX,q[0],q[2],.35+.2*t,q[1],6,t*2+i,.055,col);}}
 else if(id==="recoil"&&f.kind==="masteryBurst"){spatialPulse(f,r*Math.min(1,t*3),col,t);for(let q of points)spark(addFX,q[0],q[1],q[2],t,col,count,4,.8);}
 else if(id==="bastion"||id==="veil"||id==="recoil"){let n=id==="bastion"?6:10,rr=(id==="recoil"?.85-.35*t:.72+.16*t);for(let i=0;i<3;i++)polygonRing(addFX,x,z,rr*(1-i*.12),h+.20+i*.44,n,t*(id==="veil"?1.3:.25),.06,col);}
}
function effects(w,time,actors,E){opaqueFX.length=0;addFX.length=0;let basin=E.waterBasin?.(w);if(basin&&sphereVisible([basin.x/U,0,basin.y/U],basin.radius/U+1)){let x=basin.x/U,z=basin.y/U,r=basin.radius/U,under=eye[1]<-.02;disk(opaqueFX,x,z,r,.012,under?[.16,.40,.48,.25]:[.16,.48,.61,.33]);arc(addFX,x,z,r,.038,0,PI*2,.021,[.42,.80,.88,.32],48);for(let i=0;i<4;i++){let f=((time*.19+i*.24)%1),rr=r*(.18+.78*f),start=i*2.4+time*.16;arc(addFX,x,z,rr,.024,start,start+1.7,.025,[.36,.77,.85,.14*(1-f)],18);}if(under){for(let i=0;i<18;i++){let a=i*2.399,timeY=(time*.20+i*.13)%1,rr=r*.76*((i*7)%17)/17,xx=x+Math.cos(a)*rr,zz=z+Math.sin(a)*rr,d=E.waterDepth(w,xx*U,zz*U)/U,yy=-d*(1-timeY);disk(addFX,xx,zz,.018+.018*(i%3),yy,[.54,.90,.95,.22]);}}}if(bowRig){let q=bowRig,col=tint(q.color,.88);ribbon(opaqueFX,q.top,q.nock,.018,[.74,.80,.72,.88]);ribbon(opaqueFX,q.nock,q.bottom,.018,[.74,.80,.72,.88]);if(q.loaded){ribbon(addFX,q.nock,q.arrow,.045,col);ribbon(addFX,sub(q.arrow,mul(unit(sub(q.arrow,q.nock)),.26)),q.arrow,.075,[1,.96,.80,.8]);}}while(weaponTrail.length&&time-weaponTrail[0].time>.20)weaponTrail.shift();for(let i=1;i<weaponTrail.length;i++){let a=weaponTrail[i-1],b=weaponTrail[i],fade=cl(1-(time-a.time)/.20,0,1);ribbon(addFX,a.p,b.p,.14*fade+.02,tint(b.color,fade*.8));ribbon(addFX,a.p,b.p,.035,[.97,1,.88,fade*.6]);}for(let a of actors){let x=a.x/U,z=a.y/U,r=a.boss?.95:.56,h=(a.altitude||0)/U,shadowFade=1/(1+Math.max(0,h)*.22),floor=a.waterborne?-E.waterDepth(w,a.x,a.y)/U:0;disk(opaqueFX,x,z,r*(1.45+Math.max(0,h)*.12),floor+.028,[.015,.025,.025,.21*shadowFade]);disk(opaqueFX,x,z,r,floor+.035,[.015,.02,.025,.27*shadowFade]);if(a.waterborne&&!a.dead){let yy=Math.min(0,h+.55);if(h<-.15&&a.moving){for(let i=0;i<4;i++){let f=(time*1.8+i*.25)%1,ang=(a.dir||0)+PI,px=x+Math.cos(ang)*(.16+f*.8),pz=z+Math.sin(ang)*(.16+f*.8);disk(addFX,px,pz,.025+.035*f,yy+f*.38,[.54,.89,.96,.35*(1-f)]);}}else if(h>=-.15){arc(addFX,x,z,.7+.2*Math.sin(time*4),.035,0,PI*2,.025,[.51,.88,.94,.34],20);}}if(h>.01){let c=[.54,.84,.93,.18];ribbon(addFX,[x,.06,z],[x,h+.08,z],.025,c);arc(addFX,x,z,.54,.025,0,PI*2,.065,[.52,.85,.92,.50],20);}if(a===w.p&&!a.dead&&!w.reviewStudio)arc(addFX,x,z,.87,.035,0,PI*2,Math.min(0,h)+.045,[.48,.94,.75,.7]);if(a.defense&&a.defense.left>0){let d=a.defense,c=tint(d.color,.56),start=d.dir-d.half,end=d.dir+d.half,rr=d.id==="wing"?1.25:1.0;arc(addFX,x,z,rr,.06,start,end,.08+h,c,24);arc(addFX,x,z,rr,.07,start,end,.92+h,c,24);let n=profile===0?4:8;for(let i=0;i<=n;i++){let q=start+(end-start)*i/n,px=x+Math.cos(q)*rr,pz=z+Math.sin(q)*rr;ribbon(addFX,[px,.08+h,pz],[px,.94+h,pz],.025,c);}}if(a.masteryGuard){let g=a.masteryGuard,h=(a.altitude||0)/U,weight=cl(g.left/g.total,0,1),rr=g.id==="recoil"?.72-.15*(g.stored/30):.84,c=tint(g.color,.30+.28*weight);polygonRing(addFX,x,z,rr,h+.30,g.id==="bastion"?6:10,time*.5,.045,c);polygonRing(addFX,x,z,rr*.82,h+1.12,g.id==="bastion"?6:10,time*.5,.035,c);}if(a.shield>0){polygonRing(addFX,x,z,1.00,.14+h,6,.2,.035,[.47,.75,1,.55]);polygonRing(addFX,x,z,.78,1.18+h,6,.2,.025,[.47,.75,1,.35]);for(let i=0;i<6;i++){let an=.2+i*PI/3;ribbon(addFX,[x+Math.cos(an),.14+h,z+Math.sin(an)],[x+Math.cos(an)*.78,1.18+h,z+Math.sin(an)*.78],.025,[.47,.75,1,.28]);}}if(w.research?.rare?.id===a.id&&!a.dead){let sockets=actorSockets.get(a.id),p=sockets?.core||[x,1.2,z];polygonRing(addFX,p[0],p[2],.54,p[1]+.4,4,time*.7,.04,[.93,.79,.50,.78]);}if(a.injury&&!a.dead){let worst=Object.entries(a.injury).filter(q=>q[1]<65).sort((u,v)=>u[1]-v[1])[0],sockets=actorSockets.get(a===w.p?-1:a.id);if(worst&&sockets){let k=worst[0],point=k==="head"?sockets.head:k==="axial"?sockets.limbs.find(q=>q.kind==="tail")?.p:k==="appendages"?sockets.limbs.find(q=>["wing","claw","tentacle","root","palm"].includes(q.kind))?.p:sockets.core;point=point||sockets.core;let col=worst[1]<15?[1,.32,.15,.85]:[.95,.65,.33,.65];polygonRing(addFX,point[0],point[2],.28,point[1]+.16,6,time*.8,.035,col);}}if(a.stagger>0&&!a.dead)polygonRing(addFX,x,z,.48,h+1.5,5,time*2,.035,[.95,.8,.4,.65]);if(w.ecology?.companionId!=null&&w.ecology.companionId===a.id&&!a.dead){arc(addFX,x,z,.78,.04,0,PI*2,h+.07,[.57,.98,.71,.75],24);polygonRing(addFX,x,z,.60,h+1.32,6,time*.65,.025,[.57,.98,.71,.38]);}if(a.eco?.parents?.length&&a.eco.age<18&&!a.dead){arc(addFX,x,z,.47,.035,0,PI*2,h+.065,[.55,.90,.62,.45],16);}if(a.eco?.intent?.kind==="packHunt"&&!a.dead){arc(addFX,x,z,.65,.05,time*.9,time*.9+PI*.7,h+.07,[.94,.71,.38,.62],12);}if(a.slowTime>0&&!a.dead){polygonRing(addFX,x,z,.64,h+.07,10,-time*.7,.035,[.58,.68,1,.48]);}}
 // Canonical Source state drives high-contrast station indicators and lattice progress, never simulated from visuals.
 const source=E.sourceFieldStatus?.(w);
 if(source){for(let i=0;i<w.matter.nodes.length;i++){const node=w.matter.nodes[i],x=node.x/U,z=node.y/U,active=source.status==="active"&&i===source.phase,done=i<source.phase||source.status==="resolved";
  if(sphereVisible([x,.15,z],2.2)){let c=active?[1,.88,.53,.92]:done?[.44,.86,.74,.68]:[.37,.52,.58,.30];
   arc(addFX,x,z,1.29,active?.065:.035,0,PI*2,.052,c,24);
   if(active)for(let j=0;j<4;j++){let a=j*PI/2;arc(addFX,x,z,1.48,.075,a+.18,a+.76,.064,c,8);}
  }
  if(i>0){const prev=w.matter.nodes[i-1],p=[prev.x/U,.037,prev.y/U],q=[x,.037,z];if(sphereVisible(mixVec(p,q,.5),Math.hypot(q[0]-p[0],q[2]-p[2])*.5+1))ribbon(addFX,p,q,.045,done?[.44,.86,.74,.48]:[.29,.43,.46,.20]);}
 }}
 // Gameplay fields retain full contrast and precede decorative hints.
 for(let n of w.matter.nodes)if(n.field>0)arc(addFX,n.x/U,n.y/U,(n.fieldKind==="stasis"?105:90)/U,.08,0,PI*2,.05,tint(n.material.color,.35));
 for(let f of (w.bioFields||[]))if(sphereVisible([f.x/U,.1,f.y/U],f.r/U+1))drawBioField(f,time);
 // Critical warnings and actual contacts are emitted before ambient effects when the particle budget is crowded.
 const priority=f=>f.kind.endsWith("Warning")||f.kind==="castWindup"||f.kind==="weaponWindup"||f.kind==="masteryWindup"||f.kind==="dnaWarning"?0:f.kind==="weaponContact"||f.kind==="impact"||f.kind==="hurt"||f.kind==="partWound"||f.kind==="partBreak"||f.kind==="weaknessExploit"?1:2;
 let orderedEffects=w.effects.length>20?w.effects.slice().sort((a,b)=>priority(a)-priority(b)):w.effects;
 for(let f of orderedEffects){if(f.kind==="bioField"||f.kind==="defenseReady")continue;let radius=(f.r||35)/U+2;let endVisible=!!f.spatialAim&&sphereVisible([f.spatialAim.x/U,(f.spatialAim.altitude||0)/U+.8,f.spatialAim.y/U],2)||!!f.airAim&&sphereVisible([f.airAim.x/U,(f.airAim.altitude||0)/U+.8,f.airAim.y/U],2)||f.points?.some(q=>sphereVisible([q.x/U,.9+(q.altitude||0)/U,q.y/U],1.5))||Number.isFinite(f.tx)&&sphereVisible([f.tx/U,.9+(f.targetAltitude||0)/U,f.ty/U],1.5);let target=f.kind==="echoMark"?f.targetId===-1?w.p:w.enemies.find(e=>e.id===f.targetId&&!e.dead):null;if(f.kind==="echoMark"&&(!target||target.dead))continue;if(!endVisible&&!sphereVisible([(target?.x??f.x)/U,.9+(target?.altitude??f.altitude??0)/U,(target?.y??f.y)/U],radius))continue;let t=cl(1-f.life/f.max,0,1),fade=1-t,x=(target?.x??f.x)/U,z=(target?.y??f.y)/U,r=(f.r||35)/U,a=f.a||0,col=tint(f.signature?.color||f.color||"#b4f0d2",fade*.83),hot=tint(f.signature?.accent||"#f5ffe8",fade*.83),warn=f.kind==="guardianWarning"||f.kind==="dnaWarning"||f.kind==="warning"||f.kind==="castWindup"||f.kind==="weaponWindup";
 if(f.kind.startsWith("mastery")){masteryFX(f,t,w);continue;}if(warn){let warningHeight=f.ground?0:(f.altitude||0)/U;if(f.spatialAim){let start=effectOrigin(f,true),end=spatialEnd(f,start,r),c=tint(f.color||"#e5b89a",.45+.2*t);if(f.shape==="radial"||f.shape==="self"){spatialPulse(f,f.shape==="self"?.9:r,c,.25);}else if(f.shape==="arc"){orientedCrescent(f,r,.14,-(f.halfAngle||.9),f.halfAngle||.9,c);}else{softRibbon(addFX,start,end,.18,.07,c);arc(addFX,end[0],end[2],.48,.045,0,PI*2,end[1],c,20);}emitterFlash(start,t,col,hot,.18);continue;}if(f.airAim){let a0=effectOrigin(f,true),b=[f.airAim.x/U,(f.airAim.altitude||0)/U+.75,f.airAim.y/U],c=[1,.35,.18,.36+.32*t];softRibbon(addFX,a0,b,.16,.09,c);arc(addFX,b[0],b[2],.70,.055,0,PI*2,b[1],c,20);ribbon(addFX,[b[0],.08,b[2]],b,.025,c);}if(["rootCage","prismRecall","gravityWell"].includes(f.pattern)&&f.shape==="radial"){let n=f.pattern==="rootCage"?8:f.pattern==="prismRecall"?4:12;polygonRing(addFX,x,z,r*.83,.10+warningHeight,n,t*1.4,.075,tint(f.color,.35+t*.45));}if(f.signature)coreGlyph(f,t,x,z,r,a,true);if(f.sourceId!==undefined){let p=effectOrigin(f,true);emitterFlash(p,1-t,tint(f.color||"#b4f0d2",.30+t*.50),tint(f.signature?.accent||"#f5ffe8",.30+t*.55),.12+.22*t);}if(f.kind==="castWindup"||f.kind==="weaponWindup"){let power=1-t;for(let i=0;i<(profile===0?6:13);i++){let ang=i*2.399+t*2.4,rr=.22+power*(.45+i%4*.13),yy=.5+warningHeight+(i%5)*.17;let p=[x+Math.cos(ang)*rr,yy,z+Math.sin(ang)*rr];ribbon(addFX,add(p,[Math.sin(ang)*.18,.08,-Math.cos(ang)*.18]),p,.045,tint(f.color||"#a2e8cb",.35+t*.55));}arc(addFX,x,z,.45+power*.5,.035,0,PI*2,.12+warningHeight,[.55,.92,.76,.55]);}let c=f.kind==="castWindup"||f.kind==="weaponWindup"?tint(f.signature?.color||f.color||"#96d9c2",.45):[1,.32,.14,.66],shape=f.shape||"radial";if(shape==="self"){polygonRing(addFX,x,z,.92,.08+warningHeight,6,a,.055,c);continue;}if(shape==="beam"){let dx=Math.cos(a),dz=Math.sin(a),h=(f.width||24)/U*.5,A=[x-dz*h,.055+warningHeight,z+dx*h],B=[x+dz*h,.055+warningHeight,z-dx*h],C=[B[0]+dx*r,.055+warningHeight,B[2]+dz*r],D=[A[0]+dx*r,.055+warningHeight,A[2]+dz*r];quad(opaqueFX,A,B,C,D,[...c.slice(0,3),.12]);ribbon(addFX,A,D,.055,c);ribbon(addFX,B,C,.055,c);}else{let half=shape==="arc"?f.halfAngle||1:shape==="chain"?1.15:PI;arc(opaqueFX,x,z,r,r,a-half,a+half,.055+warningHeight,[...c.slice(0,3),.13]);arc(addFX,x,z,r,.075,a-half,a+half,.07+warningHeight,c);}continue;}
 if(["phenomenon","researchScan","rareMutation"].includes(f.kind)){let h=!f.ground&&Number.isFinite(f.altitude)?f.altitude/U:0,ring=Math.max(.25,r*(.25+.75*t));for(let j=0;j<2;j++)polygonRing(addFX,x,z,ring*(1-j*.22),h+.15+j*.32,f.kind==="researchScan"?8:6,t*(j?-.9:.9),.07*fade+.01,col);spark(addFX,x,h+.45,z,t,col,profile===0?6:13,2,Math.min(2,ring));continue;}if(f.kind==="airward"){let a0=effectOrigin(f),b=[f.airAim.x/U,(f.airAim.altitude||0)/U+.75,f.airAim.y/U],target=f.points?.length?actorSockets.get(-1)?.core:null;if(target)b=target;softRibbon(addFX,a0,b,.32*fade+.06,.13,hot);softRibbon(addFX,a0,b,.65*fade+.06,.30,col);spark(addFX,b[0],b[1],b[2],t,col,10,2);continue;}if(f.kind==="maneuverWindup"||f.kind==="maneuverDrive"){let start=effectOrigin(f,f.kind==="maneuverWindup"),end=spatialEnd(f,start,r),wind=f.kind==="maneuverWindup";if(end){softRibbon(addFX,start,end,wind?.11:.48*fade+.05,wind?.05:.12,col);softRibbon(addFX,start,end,.055,.035,hot);for(let j=1;j<=5;j++){let q=start.map((v,i)=>mix(v,end[i],j/6));polygonRing(addFX,q[0],q[2],.18+.08*j,q[1],5,t*3,.025,col);}}continue;}if(f.kind==="maneuverImpact"){let yy=(f.altitude||0)/U+.3;arc(addFX,x,z,.35+t*1.12,.10*fade+.015,0,PI*2,yy,col,24);spark(addFX,x,yy+.18,z,t,hot,profile===0?7:15,2,.9);continue;}if(f.kind==="takeoff"||f.kind==="landing"){let rr=.38+t*1.35;arc(addFX,x,z,rr,.08*fade+.02,0,PI*2,.08,col,22);for(let j=0;j<6;j++){let a0=j*PI/3+t*.4;softRibbon(addFX,[x+Math.cos(a0)*rr,.10,z+Math.sin(a0)*rr],[x+Math.cos(a0)*(rr+.35),.25+.15*fade,z+Math.sin(a0)*(rr+.35)],.15,.04,col);}continue;}if(f.kind==="defenseContact"){let count=profile===0?7:14,rr=.65+t*.90,h=(f.altitude||0)/U;arc(addFX,x,z,rr,.11*fade+.02,a-f.halfAngle,a+f.halfAngle,.55+h,col,24);polygonRing(addFX,x,z,.42+t*.55,.12+h,f.defenseId==="root"?6:f.defenseId==="flux"?10:4,time*.6,.055*fade+.01,col);spark(addFX,x,.65+h,z,t,col,count,a,.9);continue;}if(f.kind==="weaponContact"){let [x,yy,z]=contactVisual(f),strong=f.combo===2,cc=f.blocked?[.52,.82,1,fade]:f.channel==="energy"?[.60,.86,1,fade]:[1,.75,.42,fade];for(const q of contactBurstPaths(f,t,profile===0?(strong?4:3):(strong?18:10))){const p=[x,yy,z];ribbon(addFX,add(p,q.a),add(p,q.b),q.width,[cc[0],cc[1],cc[2],cc[3]*.72]);}if(t<.4){let flash=1-t/.4;disk(addFX,x,z,(strong?.25:.16)*(1+flash),yy,[1,.94,.76,flash*.62]);}arc(addFX,x,z,(strong?.24:.13)+t*(strong?.72:.42),.055*fade+.012,a-1.05,a+1.05,yy-.18,cc,18);if(strong&&profile!==0)polygonRing(addFX,x,z,.3+t*.55,yy-.12,6,a+t*.8,.055*fade+.01,cc);if(t<.55&&!f.blocked){let normal=f.contact?.normal,dir=normal?unit([normal.x,normal.z||0,normal.y]):[Math.cos(a),.18,Math.sin(a)],start=[x,yy,z],n=profile===0?3:7;for(let j=0;j<n;j++){let k=j-(n-1)/2,len=(.28+t*.8)*(strong?1.4:1),tip=add(start,[dir[0]*len-Math.sin(a)*k*.055,dir[1]*len+.09*Math.abs(k),dir[2]*len+Math.cos(a)*k*.055]);ribbon(addFX,start,tip,.025+.035*fade,cc);}}continue;}if(f.kind==="partBreak"||f.kind==="weaknessExploit"){let p=contactVisual(f),c=tint(f.color||"#f1c68b",fade*.88),rr=.18+t*.42;polygonRing(addFX,p[0],p[2],rr,p[1],6,t*2,.045*fade+.01,c);spark(addFX,p[0],p[1],p[2],t,c,profile===0?4:9,4,.72);continue;}if(f.kind==="partWound"){let s=actorSockets.get(f.targetId),precise=Number.isFinite(f.contact?.x)&&Number.isFinite(f.contact?.y),p=precise?contactVisual(f):partAnchor(s,f.part,f.side)||[x,.6+(f.altitude||0)/U,z];spark(addFX,p[0],p[1],p[2],t,col,8,3,.65);if(profile!==0&&t<.6)arc(addFX,p[0],p[2],.12+t*.34,.035,0,PI*2,p[1],col,14);continue;}if(f.kind==="coverBreak"||f.kind==="coverChip"){let full=f.kind==="coverBreak",n=full?(profile===0?9:20):5;for(let j=0;j<n;j++){let ang=j*2.399+f.x*.013,travel=r*(.25+t*(full?1.3:.3)),h=Math.max(.04,(full?1.8:.7)*4*t*(1-t)),px=x+Math.cos(ang)*travel,pz=z+Math.sin(ang)*travel,sz=(full?.16:.09)*(1-t*.65);triColors(opaqueFX,[px-sz,h,pz],[px+sz*.5,h+sz*1.5,pz+sz*.3],[px+sz,h,pz-sz],tint(f.color,fade),tint(f.accent,fade),tint(f.color,fade));}arc(addFX,x,z,r*(.75+t*.8),.10*fade+.02,0,PI*2,.06,tint(f.accent,fade*.5),24);spark(addFX,x,.35,z,t,col,full?12:5,f.x*.1,Math.min(2,r));continue;}if(f.kind==="stagger"){arc(addFX,x,z,.72,.05,0,PI*2,1.5+(f.altitude||0)/U,tint(f.color,fade*.65),18);continue;}if(f.kind==="hazardBreak"){for(let j=0;j<2;j++)polygonRing(addFX,x,z,r*(.7+.6*t-j*.12),.10+j*.22,8,t*2,.09*fade+.02,col);spark(addFX,x,.25,z,t,col,profile===0?8:15,2,Math.min(2,r));continue;}if(f.kind==="organCast"){organEffect(f,t,x,z,r,a,col,hot);continue;}if(f.kind==="guardianPhase"){for(let j=0;j<3;j++)arc(addFX,x,z,r*(.22+.78*t)*(1-j*.19),.12*fade+.025,0,PI*2,.12+j*.2,tint(f.color,fade*.65));spark(addFX,x,.4,z,t,col,18,3,2);continue;}if(f.kind==="death"){spark(addFX,x,.4+(f.altitude||0)/U,z,t,col,12,3,1.2);continue;}if(f.kind==="dnaCast"||f.kind==="guardianRelease"||f.kind==="slash"){let shape=f.shape||"arc",origin=effectOrigin(f);coreGlyph(f,t,x,z,r,a);if(t<.42)emitterFlash(origin,t/.42,col,hot,.30);if(f.spatialAim&&shape==="arc"){let half=f.halfAngle||1,progress=Math.min(1,t*4),reverse=f.combo===1,from=reverse?half-2*half*progress:-half,to=reverse?half:-half+2*half*progress;orientedCrescent(f,r,.48*fade+.06,from,to,col,.12*Math.sin(PI*t));orientedCrescent(f,Math.max(.04,r-.08),.12,from,to,hot,.08);continue;}if(f.spatialAim&&shape==="radial"){spatialPulse(f,r*Math.min(1,t*2.6),col,t);continue;}if(f.weaponId==='pike'){let start=origin,reach=(f.visualRange??f.r)/U,end=spatialEnd(f,start,reach)||[x+Math.cos(a)*reach,origin[1],z+Math.sin(a)*reach],width=f.combo===2?.24:f.combo===1?.19:.15;softRibbon(addFX,start,end,width*fade+.03,.08*fade+.01,col);softRibbon(addFX,start,end,.045*fade+.018,.025,hot);if(profile!==0&&f.combo===2)for(let side of [-1,1]){let b=[end[0]-Math.sin(a)*side*.10,end[1]+.11,end[2]+Math.cos(a)*side*.10];ribbon(addFX,start,b,.035*fade,hot);}for(let j=0;j<3;j++){let t0=.43+j*.18,q=start.map((v,i)=>mix(v,end[i],t0));spark(addFX,q[0],q[1],q[2],t,col,f.combo===2?6:4,j,.65);}continue;}if(shape==="beam"){let target=deliveryTargets(f)[0],endpointHeight=target?cl(target[1],-5.5,8):origin[1],b=spatialEnd(f,origin,(f.visualRange??f.r)/U)||[x+Math.cos(a)*r,endpointHeight,z+Math.sin(a)*r];softRibbon(addFX,origin,b,.62*fade+.08,.36*fade+.025,col);softRibbon(addFX,origin,b,.20*fade+.03,.13*fade+.015,hot);if(profile!==0){let prev=origin;for(let j=1;j<=18;j++){let v=j/18,h=Math.sin(v*PI)*.22*fade,ang=v*PI*7-t*14,q=[mix(origin[0],b[0],v)-Math.sin(a)*Math.cos(ang)*h,mix(origin[1],b[1],v)+Math.sin(ang)*h,mix(origin[2],b[2],v)+Math.cos(a)*Math.cos(ang)*h];ribbon(addFX,prev,q,.045,col);prev=q;}}for(let j=0;j<3;j++)spark(addFX,mix(origin[0],b[0],(j+1)/3),mix(origin[1],b[1],(j+1)/3),mix(origin[2],b[2],(j+1)/3),t,col,6,j,1.3);}
 else if(shape==="chain"){let ps=[origin,...deliveryTargets(f)];for(let j=1;j<ps.length;j++){let a0=ps[j-1],b=ps[j],prev=a0;for(let k=1;k<=6;k++){let q=a0.map((v,i)=>mix(v,b[i],k/6));q[1]+=k===6?0:Math.sin(k*4+t*16)*.25;ribbon(addFX,prev,q,.15*fade,col);ribbon(addFX,prev,q,.055,hot);prev=q;}spark(addFX,b[0],b[1],b[2],t,col,8,j);}}
 else {let h=f.ground?0:(f.altitude||0)/U,half=shape==="arc"?f.halfAngle||1:PI,rr=shape==="self"?1.15:shape==="arc"?r*(.95+.05*t):r*(.25+.75*Math.min(1,t*2.4)),start=a-half,end=a+half;if(shape==="arc"){let sweep=f.combo===1?end-mix(0,end-start,Math.min(1,t*4)):start+mix(0,end-start,Math.min(1,t*4)),cut=f.combo===1?Math.max(start,sweep):Math.min(end,sweep),from=f.combo===1?cut:start,to=f.combo===1?end:cut,y=h+cl((origin[1]-h)*.72,.44,1.55);if(to-from<.05)to=from+.05;crescent(addFX,x,z,rr,(f.combo===2?.67:.52)*fade+.09,from,to,y+Math.sin(PI*t)*(f.combo===2?.28:.18),col,t);if(f.weaponId==="blade"&&f.combo===2&&profile!==0)crescent(addFX,x,z,Math.max(.1,rr-.20),.22*fade+.04,from,to,y+.24,hot,t);crescent(addFX,x,z,Math.max(.1,rr-.08),.16*fade+.035,from,to,y+.07,hot,t);}else for(let j=0;j<(profile===0?2:3);j++){let d=j*.07,alpha=fade*(.25+j*.13);arc(addFX,x,z,Math.max(.01,rr-d),(.26-j*.055)*fade+.025,start+j*.04,end-j*.04,h+.12+j*.11,tint(f.signature?.color||f.color||"#b4f0d2",alpha));}arc(addFX,x,z,rr-.05,.065,start,end,h+.37+Math.sin(PI*t)*.32,hot);arc(addFX,x,z,rr*.86,.06,start,end,h+.09,col);spark(addFX,x,h+.4,z,t,col,18,a,Math.min(3,rr));}}
 else if(f.kind==="matterLink"||f.kind==="link"||f.kind==="ecoGift"||f.kind==="ecoHunt"||f.kind==="ecoPack"||f.kind==="ecoCare"){let h=(f.altitude||0)/U,th=(f.targetAltitude||0)/U,b=[(f.tx??f.x)/U,.7+th,(f.ty??f.y)/U];ribbon(addFX,[x,.7+h,z],b,.11*fade,col);ribbon(addFX,[x,.72+h,z],b,.028,hot);}
 else if(f.kind==="echoMark"){let rr=.43+.16*(1-t),h=(target?.altitude||0)/U;polygonRing(addFX,x,z,rr,h+.08,8,t*2,.045,col);polygonRing(addFX,x,z,rr*.67,h+1.14,4,-t*2,.026,hot);}else if(f.kind==="pushTrace"){let h=(f.altitude||0)/U,endHeight=(f.targetAltitude??f.altitude??0)/U,q=[f.tx/U,endHeight+.42,f.ty/U];softRibbon(addFX,[x,h+.42,z],q,.45*fade,.08,col);spark(addFX,q[0],endHeight+.15,q[2],t,col,10,2);}else if(f.kind==="bowRelease"){let p=effectOrigin(f);emitterFlash(p,t,col,hot,f.combo===2?.34:f.combo===1?.17:.22);if(f.combo===2)polygonRing(addFX,p[0],p[2],.22+t*.45,p[1],6,a,.045*fade+.01,col);}else if(f.kind==="impact"){let [x,yy,z]=contactVisual(f);let cc=f.channel==="energy"?[.5,.8,1,fade]:[1,.72,.36,fade];if(!f.precise)spark(addFX,x,yy,z,t,cc,profile===0?9:19,f.x*.1,1.2);arc(addFX,x,z,.12+t*.68,.065*fade+.015,0,PI*2,yy-.2,cc,24);if(t<.28&&!f.precise){let a=1-t/.28;disk(addFX,x,z,.22+a*.12,yy,[1,.88,.65,a*.75]);for(let j=0;j<6;j++){let ang=j*PI/3;ribbon(addFX,[x,yy,z],[x+Math.cos(ang)*.35*a,yy+.16*a,z+Math.sin(ang)*.35*a],.045,[1,.91,.64,a]);}}}
 else if(["waterEnter","waterExit","waterDive","waterSurface","waterImpact"].includes(f.kind)){let hh=(f.altitude||0)/U,c=tint(f.color||"#8cd4e4",fade*.72),rr=.35+t*.92;arc(addFX,x,z,rr,.06*fade+.01,0,PI*2,hh+.025,c,22);for(let j=0;j<7;j++){let ang=j*2.399,px=x+Math.cos(ang)*rr*.65,pz=z+Math.sin(ang)*rr*.65;disk(addFX,px,pz,.035+t*.025,hh+.08+.32*4*t*(1-t),c);}}
 else if(f.kind==="traversalBurst"){let c=tint(f.color||"#a3e6d8",fade*.55),a=Number.isFinite(f.a)?f.a:0,h=(f.altitude||0)/U;arc(addFX,x,z,.38+t*.92,.06*fade,a+1.65,a+4.62,h+.09,c,14);for(const q of traversalWake(f.mode,t,a)){let p=[x+q.a[0],h+q.a[1],z+q.a[2]],end=[x+q.b[0],h+q.b[1],z+q.b[2]];softRibbon(addFX,p,end,q.width*fade+.015,.015,c);}spark(addFX,x-Math.cos(a)*.22,h+.08,z-Math.sin(a)*.22,t,c,6,1);}
 else if(f.kind==="dash"){/* The event stores the launch direction and altitude, not the actor’s later pose. */let heading=Number.isFinite(f.a)?f.a:0,h=(Number.isFinite(f.altitude)?f.altitude:0)/U,trail=.65+.35*t;ribbon(addFX,[x,h+.38,z],[x-Math.cos(heading)*trail,h+.9,z-Math.sin(heading)*trail],.42*fade,[.55,.82,.78,fade*.25]);spark(addFX,x,h+.1,z,t,[.6,.8,.7,fade*.45],7,heading+2);}else if(f.kind==="heal"||f.kind==="slow"||f.kind==="echo"){let c=f.kind==="heal"?[.47,.95,.40,fade*.7]:f.kind==="slow"?[.55,.66,1,fade*.7]:[.82,.55,1,fade*.65];let h=(Number.isFinite(f.altitude)?f.altitude:0)/U;arc(addFX,x,z,.75+t*.55,.07,0,PI*2,h+.1,c);spark(addFX,x,h+.35,z,t,c,10,1);}else if(f.kind==="matterReaction"||f.kind==="mutation"||f.kind==="pulse"||f.kind==="factionSupport"||f.kind==="ward"||f.kind==="enemyhit"){let h=!f.ground&&Number.isFinite(f.altitude)?f.altitude/U:0;arc(addFX,x,z,r*(.22+.78*t),.13*fade+.03,0,PI*2,h+.08,col);arc(addFX,x,z,r*(.12+.63*t),.035,0,PI*2,h+.35+t*.25,hot);spark(addFX,x,h+.3,z,t,col,14,2,Math.min(2,r));}
 }
 for(let shot of w.projectiles){let d=unit([shot.vx,shot.vz||0,shot.vy]),logical=[shot.x/U,.86+(shot.altitude||0)/U,shot.y/U],start=projectileSockets.get(shot);if(!projectileSockets.has(shot)){let m=actorSockets.get(shot.sourceId??-1),launch=sub([logical[0],logical[1]-.86,logical[2]],mul(d,(shot.travel||0)/U));start=m?.weaponId===shot.spec.id&&m.weapon?.every(Number.isFinite)&&m.origin&&Math.hypot(...sub(m.origin,launch))<=1.6?m.weapon.slice():null;projectileSockets.set(shot,start);}let blend=cl((shot.travel||0)/Math.max(18,shot.spec.range*.14),0,1),p=start?start.map((v,i)=>mix(v,logical[i],blend)):logical,tail=sub(p,mul(d,.58)),side=Math.hypot(d[0],d[2])>.001?unit([-d[2],0,d[0]]):[1,0,0];softRibbon(addFX,sub(p,mul(d,shot.spec.stage===2?1.65:shot.spec.stage===1?.85:1.2)),p,shot.spec.stage===2?.11:.07,.12,tint(shot.spec.color,.57));ribbon(opaqueFX,tail,p,.035,[.82,.75,.53,.95]);triColors(addFX,p,add(sub(p,mul(d,.18)),mul(side,.09)),sub(sub(p,mul(d,.18)),mul(side,.09)),[1,.96,.78,1],[.75,.85,.78,.85],[.75,.85,.78,.85]);for(let sign of [-1,1])tri(opaqueFX,tail,add(tail,mul(side,sign*.10)),add(tail,mul(d,.19)),[.75,.67,.48,.9]);}
 // World hints come last, so nearby combat warnings and projectiles do not
 // lose vertex budget to decoration. Keep a visible floor at interaction range.
 const opaqueFrom=opaqueFX.length,addFrom=addFX.length;
 // Persistent links are informational; actual damage propagation FX above remain bright.
 for(let r of w.relays)if(r.active)for(let e of w.enemies)if(!e.dead&&!e.boss&&e.group===r.id){
  const a=[r.x/U,.6,r.y/U],b=[e.x/U,.65+(e.altitude||0)/U,e.y/U],cuts=relayLinkCuts(a,b,playerBodyRect,project),c=[.34,.85,.57,.23];
  if(cuts.length===2){ribbon(addFX,a,b,.024,c);continue;}
  let n=unit(cross(sub(b,a),unit(sub(eye,a))));if(Math.hypot(...n)<.001)n=[0,1,0];n=mul(n,.012);
  let p=a;for(let i=1;i<cuts.length;i++){const q=mixVec(a,b,cuts[i]);quad(addFX,add(p,n),sub(p,n),sub(q,n),add(q,n),c);p=q;}
 }
 const readability=(q,important=false)=>markerReadability(Math.hypot(q.x-w.p.x,q.y-w.p.y,(q.altitude||0)-(w.p.altitude||0)),playerSpan,important);
 for(let r of w.relays)if(!r.active&&sphereVisible([r.x/U,.1,r.y/U],1.4))arc(opaqueFX,r.x/U,r.y/U,.82,.045,0,PI*2,.07,[.29,.38,.36,.55*readability(r)]);
 for(let r of w.relays)if(r.active&&sphereVisible([r.x/U,.1,r.y/U],1.6)){const alpha=.55*readability(r,true);for(let i=0;i<4;i++){let angle=i*PI/2;arc(addFX,r.x/U,r.y/U,1.05,.055,angle+.14,angle+PI/2-.14,.10,[.75,.85,.45,alpha],10);}}
 for(let d of w.drops)if(Math.hypot(d.x-w.p.x,d.y-w.p.y)<Math.max(dist,cameraArm||0)*U*1.4&&sphereVisible([d.x/U,.4,d.y/U],1.3)){let x=d.x/U,z=d.y/U;arc(addFX,x,z,.32,.09,0,PI*2,.08,[.4,1,.7,.6*readability(d,true)]);ribbon(addFX,[x,.1,z],[x,.8+.15*Math.sin(time*3),z],.065,[.5,1,.75,.55*readability(d,true)]);}
 for(let q of E.expeditionPoints?.(w)||[]){if(!sphereVisible([q.x/U,.6,q.y/U],3.4))continue;let x=q.x/U,z=q.y/U,c=tint(q.claimed?"#849b8b":q.kind==="cache"?"#f3d18b":q.kind==="shelter"?"#a9dbac":"#bcd5f1",.62*readability(q,q.kind==="cache"&&!q.claimed)),n=q.kind==="vista"?3:q.kind==="shelter"?6:4;polygonRing(addFX,x,z,1.18,.08,n,time*.15,.055,c);if(q.kind==="shelter")disk(opaqueFX,x,z,q.radius/U,.042,[...c.slice(0,3),.08]);for(let i=0;i<n;i++){let a=i*PI*2/n,x1=x+Math.cos(a)*.9,z1=z+Math.sin(a)*.9,h=q.kind==="vista"?.95:q.kind==="shelter"?.55:.40;ribbon(addFX,[x1,.08,z1],[x1,h,z1],.04,c);polygonRing(addFX,x1,z1,.12,h,4,time*.3,.03,c);}if(q.kind==="cache"&&!q.claimed)polygonRing(addFX,x,z,.4,.75,4,time*.8,.075,c);}
 for(let q of E.surveyPoints?.(w)||[]){if(q.choice||!q.discovered||!sphereVisible([q.x/U,q.altitude/U+.15,q.y/U],2.5))continue;let x=q.x/U,z=q.y/U,y=q.altitude/U+.12,c=tint(q.observed?"#a7e1b1":q.medium==="air"?"#d2c4fa":q.medium==="water"?"#91d5f1":"#e9ce91",.56*readability(q,true));polygonRing(addFX,x,z,.72,y,4,time*.45,.045,c);arc(addFX,x,z,.95,.035,0,PI*2,y+.04,c,20);for(let i=0;i<3;i++){let a=time*.6+i*PI*2/3,px=x+Math.cos(a)*.56,pz=z+Math.sin(a)*.56;ribbon(addFX,[px,y,pz],[px,y+.24,pz],.035,c);}}
 let beacon=E.researchBeacon?.(w);if(beacon&&sphereVisible([beacon.x/U,.5,beacon.y/U],3.6)){let x=beacon.x/U,z=beacon.y/U,c=tint(beacon.color,.66*readability(beacon,true));for(let i=0;i<3;i++)polygonRing(addFX,x,z,1.15+i*.29,.14+i*.35,6,time*(i%2?-.6:.5)+i*.3,.045,c);disk(opaqueFX,x,z,1.8,.045,tint(beacon.color,.07));for(let i=0;i<(profile===0?5:10);i++){let a=i*2.399+time*.55,r=.8+i%4*.21,y=.25+(i%5)*.17+.10*Math.sin(time*4+i);let q=[x+Math.cos(a)*r,y,z+Math.sin(a)*r];ribbon(addFX,q,[q[0],q[1]+.27,q[2]],.035,c);}}
 fadeMarkerVertices(opaqueFX,opaqueFrom,playerBodyRect,project);fadeMarkerVertices(addFX,addFrom,playerBodyRect,project);
 }
 function drawFX(arr,additive){if(!arr.length)return;gl.useProgram(fxprog);gl.uniformMatrix4fv(fxVP,false,vp);gl.bindVertexArray(fxVAO);gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);fxStaging.set(arr,0);gl.bufferSubData(gl.ARRAY_BUFFER,0,fxStaging,0,arr.length);gl.blendFunc(gl.SRC_ALPHA,additive?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,arr.length/7);draws++;tris+=arr.length/21;}
 let viewHeight=0,poseBudget=true,poseBuilds=0,poseReuses=0,footPlants=0,poseMs=0,fxDropped=0;const projected=[];let playerBodyRect=null;function render(w,time,E,visualTime=w?.clock??time){if(lost||stopped||!w)return false;if(worldRef!==w){worldRef=w;contactAnchors=new WeakMap();resolvedContactAnchors=new WeakMap();focus=null;cameraArm=null;cameraYawShift=0;playerSize=2.5;playerSpan=4;viewHeight=0;weaponTrail.length=0;shake=0;shadowStamp=-1;}let started=performance.now(),rawDt=lastTime?cl(time-lastTime,.001,1):1/60,dt=Math.min(rawDt,.1);lastTime=time;avgMs=mix(avgMs,rawDt*1000,.035);frameSamples.push(rawDt*1000);if(frameSamples.length>120)frameSamples.shift();frameCount++;if(frameCount%60===0&&opts.adaptive!==false){if(avgMs>27){quality=Math.max(.55,quality-.10);slowWindows++;}else{slowWindows=0;if(avgMs<18)quality=Math.min(profiles[profile].scale,quality+.05);}if(!manualProfile&&profile===1&&slowWindows>=2&&avgMs>35){profile=0;quality=Math.min(quality,.75);shadowStamp=-1;}}resize();terrain(w,E);for(let f of w.effects)if(!feedbackSeen.has(f)){feedbackSeen.add(f);if(f.kind==="impact"&&Math.hypot(f.x-w.p.x,f.y-w.p.y)<180||f.kind==="hurt")shake=Math.min(.11,shake+(f.kind==="hurt"?.075:.035));}shake*=Math.exp(-dt*18);camera(w,dt,E);draws=tris=0;poseBuilds=poseReuses=footPlants=poseMs=fxDropped=0;visibleKeys.clear();projected.length=0;playerBodyRect=null;let allActors=[w.p,...w.enemies.filter(e=>!e.dead),...(w.remains||[]).filter(e=>e.deathAge<1.25),...(w.memory?.npcs||[])],list=allActors.filter(e=>e===w.p||(Math.hypot(e.x-w.p.x,e.y-w.p.y)<Math.max(dist,cameraArm||0)*U*1.7&&sphereVisible([e.x/U,1.4+(e.altitude||0)/U,e.y/U],e.boss?4.5:2.8))).sort((a,b)=>Math.hypot(a.x-w.p.x,a.y-w.p.y)-Math.hypot(b.x-w.p.x,b.y-w.p.y));
 culledActors=allActors.length-list.length;let modelsNow=list.map(e=>{let distance=Math.hypot(e.x-w.p.x,e.y-w.p.y),detail=actorLOD(e,w,distance);let m=model(e.genome,e===w.p?-1:distance,detail);return {e,m,detail};});for(let [k] of pending)if(!visibleKeys.has(k))pending.delete(k);buildOne();
 if(shadowCoverRevision!==(w.coverRevision||0)){shadowCoverRevision=w.coverRevision||0;shadowStamp=-1;}
 actorSockets.clear();bowRig=null;if(w.reviewHideWeapon)weaponTrail.length=0;const usePost=ensurePost(),useShadow=ensureShadow(),commands=[],doShadow=useShadow&&(shadowStamp<0||profile===2||frameCount-shadowStamp>=2),timerActive=startTimer();let climate=E.climateFor?.(w),desiredSun=solarDirection(climate);if(doShadow){sunDir=desiredSun;lightVP=lightMatrix(sunDir);}if(!useShadow){sunDir=desiredSun;lightVP=I();}let activeTerrain=landChunks.filter(c=>!c.cover||E.coverInfo(w,c.cover).hp>0),visibleTerrain=activeTerrain.filter(c=>sphereVisible(c.center,c.radius+.5));terrainDrawn=visibleTerrain.length+1;
 for(let {e,m:initial,detail} of modelsNow){let k=modelKey(e.genome),m=initial||models.get(k+'/'+detail)||models.get(k+'/0.48')||models.get(k+'/0.72')||models.get(k+'/0.34')||models.get(k+'/1'),player=e===w.p,boss=e.boss,scale=player?1.10:boss?1.45:e.faction?.92:e.id>=1000?.70*(e.eco?.parents?.length&&e.eco.age<18?.62+.38*cl(e.eco.age/18,0,1):1):.86;let desired=Number.isFinite(e.dir)?e.dir:0,previousHeading=headingCache.get(e),headingDt=previousHeading?.world===w&&previousHeading.genomeKey===k&&Math.hypot(e.x-previousHeading.x,e.y-previousHeading.y)<=45&&Math.abs((e.altitude||0)-(previousHeading.altitude||0))<=45?(w.reviewStudio?dt:visualTime-previousHeading.time):Infinity,oldHeading=previousHeading?.heading??desired,headingExit=!w.reviewStudio&&m?.legCount>=6&&e.moving&&!e.waterborne&&!(e.altitude>0)&&(E.waterDepth?.(w,e.x,e.y)??0)<=1&&!e.dead&&!e.castAnim&&!e.castQueue&&!e.weaponQueue&&!e.queued&&!e.bioPlan&&!e.hit&&!e.defense&&!e.masteryGuard&&!e.maneuver&&Math.hypot(e.x-w.p.x,e.y-w.p.y)<155&&previousHeading?.genomeKey===k&&Number.isFinite(headingDt)&&headingDt>=0&&headingDt<=.20&&Number.isFinite(previousHeading?.desired)&&Math.abs(Math.atan2(Math.sin(desired-previousHeading.desired),Math.cos(desired-previousHeading.desired)))<=.45?(footCache.get(e)?.pivot>0?0.16:Math.max(0,(previousHeading?.exit||0)-headingDt)):0,heading=!Number.isFinite(headingDt)||headingDt<0||headingDt>.20||e.castAnim>0||e.castQueue||e.weaponQueue||e.bioPlan||e.queued||e.dead?desired:oldHeading+visualHeadingDelta(desired-oldHeading,headingDt,!w.reviewStudio&&!e.moving&&!e.waterborne&&!(e.altitude>0)&&(E.waterDepth?.(w,e.x,e.y)??0)<=1&&!e.hit&&!e.defense&&!e.masteryGuard&&!e.maneuver&&Math.hypot(e.x-w.p.x,e.y-w.p.y)<155&&m&&(m.legCount>0),m?.legCount,headingExit);/* Limit visual-only yaw during amphibious turns, including the residual wet blend on shore. Keep combat and Studio heading immediate. */if(!w.reviewStudio&&m?.legCount>0&&previousHeading?.genomeKey===k&&Number.isFinite(headingDt)&&headingDt>0&&headingDt<=.20&&!e.castAnim&&!e.castQueue&&!e.weaponQueue&&!e.bioPlan&&!e.queued&&!e.dead&&!e.hit&&!e.defense&&!e.masteryGuard&&!e.maneuver&&(e.waterborne||(E.waterDepth?.(w,e.x,e.y)??0)>1||(footCache.get(e)?.wet||0)>.001)){let delta=Math.atan2(Math.sin(heading-oldHeading),Math.cos(heading-oldHeading));heading=oldHeading+cl(delta,-6*headingDt,6*headingDt);}let turnBank=0;if(!w.reviewStudio&&m?.legCount>0&&Number.isFinite(headingDt)&&headingDt>=0&&headingDt<=.20){let prev=previousHeading?.turnBank||0,ordinary=e.waterborne&&e.altitude<-3&&!e.dead&&!e.castAnim&&!e.castQueue&&!e.weaponQueue&&!e.bioPlan&&!e.queued&&!e.hit&&!e.defense&&!e.masteryGuard&&!e.maneuver,rate=headingDt>0?Math.atan2(Math.sin(heading-oldHeading),Math.cos(heading-oldHeading))/headingDt:0,target=ordinary?cl(rate/6,-1,1)*.06*cl((-e.altitude-3)/9,0,1):0;turnBank=headingDt===0?prev:prev+(target-prev)*(1-Math.exp(-headingDt*9));}headingCache.set(e,{world:w,time:visualTime,heading,desired,genomeKey:k,exit:headingExit,x:e.x,y:e.y,altitude:e.altitude||0,turnBank});let actor=mm(T(e.x/U,(e.altitude||0)/U,e.y/U),mm(ry(-heading),S(scale)));
 if(m){if(player&&m.bounds){playerSize=Math.max(.7,m.bounds.max[1]*scale);playerSpan=Math.max(...m.bounds.max.map((v,i)=>v-m.bounds.min[i]))*scale;}let weaponId=player&&!w.reviewHideWeapon?w.p.weapons[w.p.equipped].id:null,move=E.motionState?.(w,e),body=E.bodyFor?.(e.genome)||{mass:1.2,balance:.5},distance=Math.hypot(e.x-w.p.x,e.y-w.p.y);
 let cached=idlePoseCache.get(e),feet=footCache.get(e);if(!feet){feet={map:new Map(),time:visualTime,x:e.x,y:e.y,world:w};footCache.set(e,feet);}
 let genomeChanged=feet.genomeKey!==undefined&&feet.genomeKey!==k,reset=genomeChanged||feet.world!==w||visualTime<feet.time||visualTime-feet.time>.20||Math.hypot(e.x-feet.x,e.y-feet.y)>45||Math.abs((e.altitude||0)-(feet.altitude??0))>45;let footLock=!w.reviewStudio&&distance<155;if(player&&(reset||feet.genomeKey!==k||Math.abs((e.altitude||0)-(feet.altitude??0))>45))weaponTrail.length=0;feet.altitude=e.altitude||0;if(reset||!footLock||feet.genomeKey!==k){feet.map.clear();feet.contactHistory?.clear();feet.pivot=0;feet.exitLift=null;}/* Tail phase is actor-local; preserve through LOD/culling, reset on a new world/genome or rewind. */ if(feet.world!==w||feet.genomeKey!==k||visualTime<feet.time||!Number.isFinite(feet.tailEpoch))feet.tailEpoch=visualTime;feet.genomeKey=k;let gaitTarget=!!e.moving&&!e.dead,gaitDt=Math.max(0,Math.min(.1,visualTime-feet.time)),gait=w.reviewStudio?Number(!!e.moving):reset?Number(gaitTarget&&!(player&&genomeChanged&&move?.speed>0&&e.vx===0&&e.vy===0)):gaitTransition(gaitCache.get(e)||0,gaitTarget,gaitDt);gaitCache.set(e,gait);let pivotAllowed=footLock&&!reset&&!e.moving&&gait<.05&&!e.dead&&!e.waterborne&&!(e.altitude>0)&&(E.waterDepth?.(w,e.x,e.y)??0)<=1&&!e.hit&&!e.castAnim&&!e.castQueue&&!e.weaponQueue&&!e.queued&&!e.bioPlan&&!e.defense&&!e.masteryGuard&&!e.maneuver&&(m.legCount>0);if(headingExit>0&&feet.pivot>0&&e.moving)feet.exitLift=new Map([...feet.map].filter(([,v])=>!v.stance).map(([g,v])=>[g,v.point[1]]));else if(headingExit<=0)feet.exitLift=null;if(!pivotAllowed)feet.pivot=0;else if(gaitDt>0){let turn=Math.abs(Math.atan2(Math.sin(desired-oldHeading),Math.cos(desired-oldHeading)));if(feet.pivot>0||turn>.45){let next=(feet.pivot||0)+gaitDt*2.2;feet.pivot=next>=1?(turn>.08?next%1:0):next;}}let active=player||e.boss||w.reviewStudio||e.moving||gait>.02||feet.pivot>0||e.dead||e.hit>0||e.castAnim>0||e.castQueue||e.weaponQueue||e.queued||e.bioPlan||e.defense||e.masteryGuard||e.maneuver||e.flightActive||e.waterborne,cadence=poseBudget?poseCadence(distance,active,profile):0;let flapTarget=e.altitude>0&&!e.waterborne&&!e.dead&&!!e.flightActive;feet.flap=flightFlapWeight(reset?undefined:feet.flap,flapTarget,visualTime-feet.time);if(e.dead||e.altitude<=0||e.waterborne)feet.flap=0;feet.wet=flightFlapWeight(reset?undefined:feet.wet,!!e.waterborne&&!e.dead,visualTime-feet.time);if(e.dead)feet.wet=0;/* Ordinary swing release is separate from pivot exit: repay one full stride of aligned travel after a turn before enabling the short release blend. */let turnError=Math.abs(Math.atan2(Math.sin(desired-oldHeading),Math.cos(desired-oldHeading))),ordinary=footLock&&!reset&&m.legCount===6&&e.moving&&feet.pivot===0&&headingExit===0&&feet.wet<=1e-6&&!e.waterborne&&!(e.altitude>0)&&(E.waterDepth?.(w,e.x,e.y)??0)<=1&&!e.hit&&!e.castAnim&&!e.castQueue&&!e.weaponQueue&&!e.queued&&!e.bioPlan&&!e.defense&&!e.masteryGuard&&!e.maneuver&&turnError<.08;if(reset||!footLock)feet.pivotDebt=0;if(feet.pivot>0||headingExit>0||turnError>.45)feet.pivotDebt=35;else if(ordinary&&gaitDt>0)feet.pivotDebt=Math.max(0,(feet.pivotDebt||0)-Math.hypot(e.x-feet.x,e.y-feet.y));let regularSwing=ordinary&&!feet.pivotDebt;feet.world=w;feet.time=visualTime;feet.x=e.x;feet.y=e.y;
 let transforms,packedPose;if(cadence&&cached?.mesh===m&&cached.world===w&&visualTime>=cached.time&&visualTime-cached.time<cadence&&cached.heading===heading&&cached.x===e.x&&cached.y===e.y&&cached.altitude===e.altitude&&cached.flap===feet.flap&&cached.wet===feet.wet){transforms=cached.transforms;packedPose=cached.packed;poseReuses++;}else{let startPose=performance.now();transforms=pose(m,e,visualTime,weaponId,gait,{world:actor,motion:move,tailLocalTime:!w.reviewStudio&&m.legCount>0?visualTime-feet.tailEpoch:null,groundSpine:!w.reviewStudio&&m.legCount>0&&(E.waterDepth?.(w,e.x,e.y)??0)<=1,flapBlend:feet.flap,wetBlend:feet.wet,turnBank,mass:body.mass,balance:body.balance,impact:E.lastImpact?.(e),stride:cl(23+body.mass*5,24,35),feet:footLock?feet.map:null,pivot:feet.pivot||0,regularSwing,contactHistory:footLock&&(m.legCount===2||(m.legCount===4&&m.rig.legF1&&m.rig.legH1))?(feet.contactHistory??=new Map()):null,poseDt:gaitDt,exitLift:feet.exitLift,exitWeight:Math.max(0,(headingExit-.11)/.05),reset});packedPose=new Float32Array(m.groups.length*16);transforms.forEach((matrix,i)=>packedPose.set(matrix,i*16));poseBuilds++;poseMs+=performance.now()-startPose;if(cadence)idlePoseCache.set(e,{mesh:m,world:w,time:visualTime,heading,x:e.x,y:e.y,altitude:e.altitude,flap:feet.flap,wet:feet.wet,transforms,packed:packedPose});else idlePoseCache.delete(e);}
 footPlants+=transforms.footContacts?.filter(q=>q.stance).length||0;
 if(player&&!w.reviewStudio&&m.markerBounds){const matrices=m.markerBounds.map((b,i)=>b?mm(actor,transforms[i]):null);playerBodyRect=projectMarkerBounds(m.markerBounds,(i,p)=>project(transform(matrices[i],p)));}
 let point=s=>transform(mm(actor,blendPoseMatrix(transforms,s.group,s.group2,s.weight)),s.point).slice(0,3),meta=m.emitters?{mode:m.mode,turnBank,origin:[e.x/U,(e.altitude||0)/U,e.y/U],head:point(m.emitters.head),core:point(m.emitters.core),jaw:m.emitters.jaw?point(m.emitters.jaw):null,limbs:m.emitters.limbs.map(s=>({kind:s.kind,p:point(s)})),feet:transforms.footContacts||[],weapon:null}:null;if(meta&&!e.dead)actorSockets.set(player?-1:e.id,meta);commands.push({gpu:m.gpu,model:actor,bones:packedPose,rigCount:m.groups.length,flash:e.hit>0?.7:0});if(player&&!w.reviewHideWeapon){makeWeapon(w,E,m.socket.kind);let s=m.socket,anchor=mm(actor,mm(blendPoseMatrix(transforms,s.group,s.group2,s.weight),T(...s.point))),weaponId=w.p.weapons[w.p.equipped].id,act=sampleAction(e,weaponId,true),wm=mm(anchor,mm(ry(s.kind==="grip"?act.weaponYaw:.12+act.weaponYaw*.36),mm(rz((s.kind==="harness"?-.09:.08)+act.weaponPitch+aimPitch(e)*(s.kind==="harness"?.72:.32)),mm(rx(weaponId==="bow"?PI/2:0),S(.88)))));let bowNock=null;if(s.kind==="grip"&&["pike","bow"].includes(weaponId)&&m.rig["arm-1"]?.joints){let leftIndex=m.groups.indexOf("arm-1$lower"),r0=transform(transforms[s.group],s.point).slice(0,3),l0=transform(transforms[leftIndex],m.rig["arm-1"].joints[2]).slice(0,3),delta=weaponId==="bow"?sub(r0,l0):sub(l0,r0),span=Math.hypot(...delta);if(span>.06){if(weaponId==="bow")bowNock=transform(actor,l0).slice(0,3);let stretch=weaponId==="bow"?cl(span/(.72+.18*act.draw),.40,1.3):.88;wm=mm(actor,mm(T(...r0),mm(alignRotation([1,0,0],delta),mm(rx(weaponId==="bow"?PI/2:0),S(stretch,.88,.88)))));}}let strike=E.strikeFeedback?.(w,e);if(weaponId==="blade"&&strike?.weaponId==="blade"&&strike.point&&act.phase==="release"){let origin=transform(wm,[0,0,0]).slice(0,3),tip=transform(wm,[weaponTip,0,0]).slice(0,3),p=strike.point,desired=[p.x/U,(p.altitude||0)/U+.86,p.y/U],dir=unit(sub(tip,origin)),goal=boundedContactDirection(dir,sub(desired,origin),.20*cl(1-(w.clock-strike.time)/.16,0,1));wm=mm(T(...origin),mm(alignRotation(dir,goal),mm(T(...mul(origin,-1)),wm)));}commands.push({gpu:weaponMesh,model:wm,bones:null,rigCount:0,flash:0});if(meta){meta.weapon=transform(wm,[weaponId==='bow'?1.02:weaponTip,0,0]).slice(0,3);meta.weaponId=weaponId;}if(weaponId==="bow"){let top=transform(wm,[-.68,0,1.17]).slice(0,3),bottom=transform(wm,[-.68,0,-1.17]).slice(0,3),nock=act.phase==="windup"&&act.kind==="bow"&&bowNock?bowNock:transform(wm,[-.68-.22*act.draw,0,0]).slice(0,3),arrow=transform(wm,[1.02,0,0]).slice(0,3);bowRig={top,bottom,nock,arrow,loaded:act.phase==="windup"&&act.kind==="bow",color:w.p.weapons[w.p.equipped].material.color};}if(weaponId!=="bow"&&act.kind===weaponId&&act.phase==="release"&&act.flare>.15){let tip=transform(wm,[weaponTip,0,0]).slice(0,3);if(weaponTrail.at(-1)?.time!==visualTime)weaponTrail.push({p:tip,time:visualTime,color:w.p.weapons[w.p.equipped].material.color});if(weaponTrail.length>10)weaponTrail.shift();}}}
 if(player&&!playerBodyRect&&m?.bounds&&!w.reviewStudio){let pts=[];for(let x of [m.bounds.min[0],m.bounds.max[0]])for(let y of [m.bounds.min[1],m.bounds.max[1]])for(let z of [m.bounds.min[2],m.bounds.max[2]]){let p=project(transform(actor,[x,y,z]));if(p)pts.push(p);}if(pts.length===8)playerBodyRect={left:Math.min(...pts.map(p=>p.x)),right:Math.max(...pts.map(p=>p.x)),top:Math.min(...pts.map(p=>p.y)),bottom:Math.max(...pts.map(p=>p.y))};}
 if(player&&m?.bounds&&w.reviewStudio){let extent=m.bounds.max.map((v,i)=>v-m.bounds.min[i]);viewHeight=Math.max(extent[1],extent[0]/Math.max(aspect,.65),extent[2]/Math.max(aspect,.65))*scale;}let q=project([e.x/U,((m?.bounds?.max[1]||2.45)+.23)*scale+(e.altitude||0)/U,e.y/U]);if(q?.visible&&!e.dead)projected.push({actor:e,x:q.x,y:q.y,player,loading:!m});}

 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
 if(doShadow){shadowStamp=frameCount;shadowRenders++;shadowPass=true;gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget.fbo);gl.viewport(0,0,shadowTarget.size,shadowTarget.size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(shadowProg);gl.uniformMatrix4fv(su.uLightVP,false,lightVP);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.2,1.4);identityBones();draw(land,identity);for(let c of activeTerrain)if(!c.scenery&&Math.hypot(c.center[0]-center[0],c.center[2]-center[2])<Math.max(9,Math.max(dist,cameraArm||0)*.84)*1.65+c.radius)draw(c.gpu,identity);for(let c of commands){if(c.bones)bones.set(c.bones);draw(c.gpu,c.model,0,0,c.rigCount);}gl.disable(gl.POLYGON_OFFSET_FILL);shadowPass=false;}
 gl.bindFramebuffer(gl.FRAMEBUFFER,usePost?postTargets.scene.fbo:null);gl.viewport(0,0,canvas.width,canvas.height);let under=eye[1]<-.05&&E.waterDepth?.(w,eye[0]*U,eye[2]*U)>0,light=under?[.52,.77,.90]:(climate?.light||[1,1,1]),fog=rgb(under?"#14394a":w.region.theme.edge).map((v,i)=>v*light[i]+(climate?.haze||0)*[.055,.065,.08][i]);gl.clearColor(...fog.map(v=>Math.pow(v,.4545)),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);let mainUniforms=profile===0?fu:u;gl.useProgram(profile===0?fast:main);gl.uniformMatrix4fv(mainUniforms.uVP,false,vp);gl.uniform3fv(mainUniforms.uEye,eye);gl.uniform3fv(mainUniforms.uFog,fog);gl.uniform3fv(mainUniforms.uClimate,light);gl.uniform3fv(mainUniforms.uSun,sunDir);gl.uniform1f(mainUniforms.uFogDensity,under?.085:.012+(climate?.haze||0)*.030);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,surfaceTex);gl.uniform1i(mainUniforms.uSurface,3);if(profile!==0){gl.uniformMatrix4fv(u.uLightVP,false,lightVP);gl.uniform1f(u.uShadowOn,useShadow?1:0);gl.uniform1f(u.uShadowTexel,useShadow?1/shadowTarget.size:1);setFXLights(w);gl.activeTexture(gl.TEXTURE2);if(!useShadow&&!dummyShadow)dummyShadow=tex2D(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.NEAREST);gl.bindTexture(gl.TEXTURE_2D,useShadow?shadowTarget.tex:dummyShadow);gl.uniform1i(u.uShadowMap,2);}gl.activeTexture(gl.TEXTURE0);identityBones();draw(land,identity,1);for(let c of visibleTerrain)draw(c.gpu,identity,1,c.cover?(1-E.coverInfo(w,c.cover).ratio)*.20:0);for(let c of commands){if(c.bones)bones.set(c.bones);draw(c.gpu,c.model,0,c.flash,c.rigCount);}gl.disable(gl.CULL_FACE);
 effects(w,visualTime,list,E);vfxVerts=(opaqueFX.length+addFX.length)/7;gl.enable(gl.BLEND);gl.depthMask(false);drawFX(opaqueFX,false);drawFX(addFX,true);gl.depthMask(true);gl.disable(gl.BLEND);if(usePost)finishPost();if(timerActive)gl.endQuery(gpuTimer.TIME_ELAPSED_EXT);gl.bindVertexArray(null);submitMs=performance.now()-started;return true;}
 const contextLost=e=>{e.preventDefault();lost=true;};
 const contextRestored=()=>{lost=true;};
 canvas.addEventListener("webglcontextlost",contextLost);
 canvas.addEventListener("webglcontextrestored",contextRestored);
 return {render,aim,combatAim,moveVector,orbit,zoom,changeCamera,project,setCameraPreset,invalidateSize,emitterDiagnostics:()=>[...actorSockets.entries()].map(([id,m])=>({id,mode:m.mode,turnBank:m.turnBank||0,head:m.head.slice(),core:m.core.slice(),jaw:m.jaw?.slice()||null,feet:(m.feet||[]).map(q=>({kind:q.kind,p:q.p.slice(),stance:q.stance,clamped:q.clamped})),limbs:m.limbs.map(s=>({kind:s.kind,p:s.p.slice()})),weapon:m.weapon?.slice()||null})),labels:()=>projected,bodyRect:()=>playerBodyRect,checkGL:()=>gl.getError(),mode:()=>presets[mode].name,available:()=>!lost&&!stopped,stats:()=>({draws,triangles:Math.round(tris),models:models.size,pending:pending.size+(workerBusy?1:0),worker:!!meshWorker,packedWorker:!!meshWorker,builds,lastBuildMs:Math.round(buildMs*10)/10,gpuMeshMB:Math.round([...models.values()].reduce((s,m)=>s+m.gpu.bytes,0)/104857.6)/10,quality:Math.round(quality*100),profile:profiles[profile].name,shader:profile===0?'vertex-lit':'surface-lit',bloom:!!postTargets,shadows:!!shadowTarget,frameMs:Math.round(avgMs*10)/10,...frameMetrics(),submitMs:Math.round(submitMs*10)/10,gpuMs:gpuMs===null?null:Math.round(gpuMs*10)/10,culledActors,poseBuilds,poseReuses,poseMs:Math.round(poseMs*100)/100,footPlants,fxDropped,poseBudget,terrainPresentation:regionKey?.startsWith("source:")?"source":"region",terrainChunks:landChunks.length,terrainDrawn,shadowRenders,vfxVerts,cameraOccluded,cameraDistance:Math.round((cameraArm||dist)*100)/100,cameraLift:Math.round(cameraLift*100)/100,cameraYawShift:Math.round(cameraYawShift*100)/100,sunDirection:sunDir.slice(),sceneryChunks:landChunks.filter(c=>c.scenery).length,autoQuality:!manualProfile}),cycleQuality,setQualityProfile,setPoseBudget:v=>{poseBudget=!!v;},setReducedMotion:v=>{reducedMotion=!!v;},setQuality:n=>{quality=cl(n,.55,1);},stop:()=>{if(stopped)return;stopped=true;
 gpuSizeObserver?.disconnect?.();gpuSizeObserver=null;
 canvas.removeEventListener?.("webglcontextlost",contextLost);canvas.removeEventListener?.("webglcontextrestored",contextRestored);
 if(meshWorker){meshWorker.onmessage=null;meshWorker.onerror=null;meshWorker.terminate();meshWorker=null;}
 workerBusy=null;readyMesh=null;pending.clear();visibleKeys.clear();actorSockets.clear();projected.length=0;playerBodyRect=null;weaponTrail.length=0;opaqueFX.length=0;addFX.length=0;worldRef=null;bowRig=null;
 for(let o of models.values())dispose(o.gpu);models.clear();dispose(land);land=null;for(let c of landChunks)dispose(c.gpu);landChunks=[];dispose(weaponMesh);weaponMesh=null;if(gpuQuery)gl.deleteQuery(gpuQuery);gpuQuery=null;freePost();freeShadow();if(dummyShadow)gl.deleteTexture(dummyShadow);dummyShadow=null;gl.deleteVertexArray(fullVAO);gl.deleteVertexArray(fxVAO);gl.deleteBuffer(fxBuf);gl.deleteTexture(surfaceTex);for(let p of [main,fast,fxprog,shadowProg,blurProg,compositeProg])gl.deleteProgram(p);}};
}
createGPUScene.contactBurstPaths=contactBurstPaths;createGPUScene.contactEffectPoint=contactEffectPoint;createGPUScene.relayLinkCuts=relayLinkCuts;createGPUScene.markerReadability=markerReadability;createGPUScene.markerScreenWeight=markerScreenWeight;createGPUScene.fadeMarkerVertices=fadeMarkerVertices;createGPUScene.boneMarkerBounds=boneMarkerBounds;createGPUScene.projectMarkerBounds=projectMarkerBounds;createGPUScene.portraitCameraDistance=portraitCameraDistance;createGPUScene.resolveSwimCamera=resolveSwimCamera;createGPUScene.cameraClearance=cameraClearance;createGPUScene.resolveCameraArm=resolveCameraArm;createGPUScene.solarDirection=solarDirection;createGPUScene.gaitTransition=gaitTransition;createGPUScene.defensePose=defensePose;createGPUScene.solveLimb=solveLimb;createGPUScene.makeSurfaceAtlas=makeSurfaceAtlas;createGPUScene.traversalWake=traversalWake;createGPUScene.sampleAction=sampleAction;createGPUScene.reactionPose=reactionPose;createGPUScene.aimPitch=aimPitch;createGPUScene.masteryPose=masteryPose;createGPUScene.softJointAngles=softJointAngles;createGPUScene.armGaitOffset=armGaitOffset;createGPUScene.freeArmGaitOffset=freeArmGaitOffset;createGPUScene.freeArmAttackOffset=freeArmAttackOffset;createGPUScene.airPoseWeight=airPoseWeight;createGPUScene.flightFlapWeight=flightFlapWeight;createGPUScene.swimStrokePhase=swimStrokePhase;createGPUScene.locomotionPhase=locomotionPhase;createGPUScene.terrainChunkBounds=terrainChunkBounds;createGPUScene.terrainForm=terrainForm;createGPUScene.terrainGroundPatches=terrainGroundPatches;createGPUScene.terrainDebrisStyle=terrainDebrisStyle;createGPUScene.terrainFrondGeometry=terrainFrondGeometry;createGPUScene.terrainCanopyFronds=terrainCanopyFronds;createGPUScene.terrainBasinFlora=terrainBasinFlora;createGPUScene.terrainRockGeometry=terrainRockGeometry;createGPUScene.terrainCoverBaseGeometry=terrainCoverBaseGeometry;createGPUScene.terrainDuneCrownGeometry=terrainDuneCrownGeometry;createGPUScene.terrainTrunkPoint=terrainTrunkPoint;createGPUScene.appendagePhase=appendagePhase;createGPUScene.spineAngles=spineAngles;createGPUScene.confirmedPoints=confirmedPoints;createGPUScene.choreographyT=choreographyT;createGPUScene.boundedContactDirection=boundedContactDirection;createGPUScene.gaitFoot=gaitFoot;createGPUScene.inversePosePoint=inversePosePoint;createGPUScene.plantFoot=plantFoot;createGPUScene.weightPose=weightPose;createGPUScene.poseCadence=poseCadence;createGPUScene.blendPoseMatrix=blendPoseMatrix;createGPUScene.selectEmitter=selectEmitter;
if(typeof module==='object'&&module.exports)module.exports=createGPUScene;else globalThis.createDNAGPUScene=createGPUScene;
