// This test exercises GPU data preparation and GL call flow with a mock, not physical GPU timings.
const fs=require('node:fs'),path=require('node:path'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
function checkGPU(V,E,create){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++};const marker=create.markerReadability;
 for(const span of [2,4,6,9]){let last=0;for(const d of [0,10,25,50,100,200,400]){const value=marker(d,span);ok(value>=last&&value>=.28&&value<=1&&marker(d,span,true)>=value,"ambient marker visibility monotonic");last=value;}ok(marker(0,span,true)===.62&&marker(400,span)===1,"objective minimum contrast and distant restoration");}
 const rect={left:100,right:200,top:50,bottom:150},screen=create.markerScreenWeight;
 ok(screen(rect,{x:150,y:100})===.45&&screen(rect,{x:100,y:50})===.45,"marker fades over player body");
 ok(screen(rect,{x:215,y:100})===1&&screen(rect,{x:500,y:500})===1,"marker recovers outside margin");
 ok(screen(null,{x:150,y:100})===1&&screen(rect,null)===1&&screen({...rect,right:100},{x:150,y:100})===1,"missing or invalid projection leaves marker readable");
 let screenLast=0;for(let d=0;d<=20;d++){const v=screen(rect,{x:200+d,y:100});ok(v>=screenLast&&v>=.45&&v<=1,"continuous screen marker fade");screenLast=v;}
 const vertices=[150,100,1,1,.2,.3,.8,150,100,1,1,.2,.3,.8,215,100,1,1,.2,.3,.8,NaN,100,1,1,.2,.3,.8],original=vertices.slice();
 create.fadeMarkerVertices(vertices,7,rect,([x,y])=>({x,y}));
 ok(vertices.slice(0,7).every((v,i)=>Object.is(v,original[i])),"combat prefix remains unchanged");
 ok(Math.abs(vertices[13]-.36)<1e-10&&vertices[20]===.8&&vertices[27]===.8,"only overlapping decorative vertex alpha changes");
 ok(vertices.every((v,i)=>i%7===6||Object.is(v,original[i])),"marker positions and color unchanged");
 const unprojected=original.slice();create.fadeMarkerVertices(unprojected,7,null,()=>{throw Error("no projection without rect")});
 ok(unprojected.every((v,i)=>Object.is(v,original[i])),"studio/no-body path skips projection");
 // Long relay strips need interior vertices for the existing body fade to work.
 const projectRelay=([x,y])=>({x,y});
 for(const [a,b] of [[[0,100,0],[300,100,0]],[[150,-200,0],[150,400,0]],[[0,0,0],[300,200,0]],[[300,100,0],[0,100,0]]]){
  const cuts=create.relayLinkCuts(a,b,rect,projectRelay);
  ok(cuts[0]===0&&cuts.at(-1)===1&&cuts.length<=33&&cuts.every((t,i)=>i===0||t>cuts[i-1]),"bounded relay cuts");
  ok(cuts.some(t=>screen(rect,projectRelay(a.map((v,i)=>v+(b[i]-v)*t)))===.45),"crossing samples body");
  let v=[];for(const t of cuts){const p=a.map((x,i)=>x+(b[i]-x)*t);v.push(...p,.34,.85,.57,.23);}
  create.fadeMarkerVertices(v,0,rect,projectRelay);
  ok(v.some((x,i)=>i%7===6&&Math.abs(x-.1035)<1e-10),"middle relay alpha fades");
  ok(v[6]===.23&&v.at(-1)===.23,"relay ends retain contrast");
 }
 for(const [a,b,r,p] of [[[0,-20,0],[300,-20,0],rect,projectRelay],[[0,100,0],[300,100,0],null,projectRelay],[[0,100,0],[300,100,0],rect,()=>null],[[0,100,0],[300,100,0],{...rect,right:100},projectRelay]]){
  ok(JSON.stringify(create.relayLinkCuts(a,b,r,p))==="[0,1]","unaffected or invalid projection retains one relay strip");
 }
 for(let i=0;i<1000;i++){let a=[-100+i*.2,-10,0],b=[300-i*.13,250,0],c=create.relayLinkCuts(a,b,rect,projectRelay);ok(c.length>=2&&c.length<=33&&c.every((t,j)=>j===0||t>c[j-1]),"bounded relay subdivision sweep");}
 // Recorded contact coordinates must remain exact in all media.
 const equalContact=(a,b)=>Math.abs(a-b)<1e-10;
 for(const altitude of [-112,-56,-12,0,12,56,112])for(const dx of [-42,-14,0,14,42])for(const dy of [-42,-14,0,14,42]){
  const f={x:280,y:560,altitude,contact:{x:280+dx,y:560+dy,altitude:altitude+14}},base=[(280+dx)/28,(altitude+14)/28+.86,(560+dy)/28],original=JSON.stringify(f),p=create.contactEffectPoint(f,null);
  ok(p.every((v,i)=>equalContact(v,base[i])),"recorded contact point exact");
  const q=create.contactEffectPoint(f,[base[0]+.3,base[1]+.5,base[2]-.2]);
  ok(equalContact(q[0],base[0])&&equalContact(q[2],base[2])&&equalContact(q[1],base[1]+.325),"near socket refines only height");
  for(const anchor of [[base[0],base[1]+2,base[2]],[base[0],base[1]-2,base[2]],[base[0]+3,base[1]+.5,base[2]],[NaN,base[1],base[2]]])ok(create.contactEffectPoint(f,anchor).every((v,i)=>equalContact(v,base[i])),"reject moved or invalid socket");
  ok(JSON.stringify(f)===original,"contact event not mutated");
 }
 for(const f of [{x:28,y:56,altitude:-28},{x:28,y:56,altitude:-28,contact:{x:NaN,y:0}},{x:28,y:56,altitude:-28,contact:{x:28,y:56,altitude:NaN}}])ok(create.contactEffectPoint(f,null).every((v,i)=>equalContact(v,[1,-.14,2][i])),"fallback height and planar");
 // Conservative perspective projection of both bones influencing each actual packed vertex.
 for(let frame=0;frame<12;frame++){
  const d=V.meshData(V.pure(73201+frame,frame,frame%6),.72),packed=V.packGPU(d.parts).v,bounds=create.boneMarkerBounds(packed,d.groups.length);
  const shift=(i,p)=>[p[0]+Math.sin(i)*.8,p[1]+Math.cos(i)*.6,p[2]+(i%3)*.1];
  const perspective=p=>({x:p[0]/(12+p[2]),y:p[1]/(12+p[2])});
  const b=create.projectMarkerBounds(bounds,(i,p)=>perspective(shift(i,p)));
  ok(b&&[b.left,b.right,b.top,b.bottom].every(Number.isFinite),"finite articulated marker bounds");
  let enclosed=true;for(let i=0;i<packed.length;i+=17){
   const p=Array.from(packed.subarray(i,i+3)),a=shift(Math.round(packed[i+14]),p),w=packed[i+16],c=shift(Math.round(packed[i+15]),p);
   const q=perspective(w>.0001?a.map((x,k)=>x*(1-w)+c[k]*w):a);
   if(q.x<b.left-1e-6||q.x>b.right+1e-6||q.y<b.top-1e-6||q.y>b.bottom+1e-6){enclosed=false;break;}
  }
  ok(enclosed,"articulated bounds enclose all weighted mesh vertices for frame "+frame);
 }
 ok(create.projectMarkerBounds([],()=>null)===null&&create.projectMarkerBounds([{min:[0,0,0],max:[1,1,1]}],()=>null)===null,"empty/near-plane bounds fallback");
 // Dry mineral fragments keep the same placement RNG and triangle budget; only size and tint vary.
 for(const seed of [73201,0,1,4294967295]){
  let subdued=0,accent=0;
  for(let x=1;x<50;x+=2)for(let z=1;z<32;z+=2){
   const size=.28,d=create.terrainDebrisStyle(seed,x,z,size);
   ok(JSON.stringify(d)===JSON.stringify(create.terrainDebrisStyle(seed,x,z,size)),"dry debris deterministic");
   ok(d.radius>=size*.43&&d.radius<=size*1.02&&d.height>=d.radius*.30&&d.height<=d.radius*.371&&d.tint>=.149999&&d.tint<=.800001,"bounded dry debris scale and tone");
   subdued+=d.tint<.35;accent+=d.tint>.65;
  }
  ok(subdued>20&&accent>20,"dry debris has quieter and denser patches");
 }
 ok(JSON.stringify(create.terrainDebrisStyle(1,12,9,.28))!==JSON.stringify(create.terrainDebrisStyle(2,12,9,.28)),"dry debris seeded variation");
 // Distinct bounded wake geometry follows the actual launch heading, not the camera.
 {const modes=["wing","axial","stride","root","tendril","mass","flux"];for(const t of [0,.2,.5,.8,1]){const signatures=new Set();for(const mode of modes){const s=create.traversalWake(mode,t,0);ok(s.length===4&&s.every(q=>[...q.a,...q.b,q.width].every(Number.isFinite)&&q.a[0]<=0&&q.b[0]<=0&&q.width>0&&q.width<=.2),"bounded traversal wake");signatures.add(JSON.stringify(s));for(const h of [Math.PI/2,Math.PI,-Math.PI/2]){const r=create.traversalWake(mode,t,h);for(let i=0;i<r.length;i++)for(const k of ["a","b"]){const p=s[i][k],q=r[i][k];ok(Math.abs(q[0]-(Math.cos(h)*p[0]-Math.sin(h)*p[2]))<1e-9&&Math.abs(q[2]-(Math.sin(h)*p[0]+Math.cos(h)*p[2]))<1e-9&&p[1]===q[1],"traversal wake launch rotation");}}}ok(signatures.size===7,"distinct inherited traversal wakes");}}
 const atlas=create.makeSurfaceAtlas;
 // Preserve a readable, bounded skin-pore and shell-lamella relief signal at the uploaded resolution.
 {const a=atlas(128);const variation=c=>{let d=0;for(let y=0;y<128;y++)for(let x=0;x<128;x++){let k=(y*128+x)*4+c;d+=Math.abs(a[k]-a[(y*128+(x+1)%128)*4+c])+Math.abs(a[k]-a[(((y+1)%128)*128+x)*4+c]);}return d/(2*128*128);};const skin=variation(0),shell=variation(1);ok(skin>21&&skin<26,"skin pore and ridge relief");ok(shell>6.5&&shell<9,"shell lamella relief");}
 for(const size of [64,128,256]){let a=atlas(size),b=atlas(size);ok(a instanceof Uint8Array&&a.length===size*size*4,"surface atlas dimensions");ok(a.every((v,i)=>v===b[i]),"surface atlas deterministic");for(let c=0;c<4;c++){let min=255,max=0,total=0,edge=0,inner=0,count=0;for(let y=0;y<size;y++)for(let x=0;x<size;x++){let k=(y*size+x)*4+c,z=a[k];min=Math.min(min,z);max=Math.max(max,z);total+=z;if(x<size-1){inner+=Math.abs(z-a[k+4]);count++;}else edge+=Math.abs(z-a[y*size*4+c]);if(y<size-1){inner+=Math.abs(z-a[k+size*4]);count++;}else edge+=Math.abs(z-a[x*4+c]);}ok(min>0&&max<255&&max-min>70&&total/size**2>125&&total/size**2<180,"surface channel range and exposure");if(c===1||c===3)ok(edge/(2*size)<=inner/count*1.15,"shell and soil tile boundary");}}
 // A reference-parallel bend must not flip the sweep ring by 180 degrees.
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>Math.abs(Math.hypot(...a)-1)<1e-6;let prev=null;
 for(let i=-40;i<=40;i++){let t=i*.01,q=V.sweepBasis([Math.sin(t),0,Math.cos(t)],[0,0,1],prev?.a,prev?.tangent);ok(unit(q.a)&&unit(q.b)&&Math.abs(dot(q.a,q.b))<1e-6&&Math.abs(dot(q.a,q.tangent))<1e-6&&(!prev||dot(prev.a,q.a)>.98),"continuous orthonormal sweep ring");prev=q;}
 for(let [v,ref] of [[[0,1,0],[0,1,0]],[[0,0,0],[1,0,0]],[[0,0,1],[0,0,1]]]){let q=V.sweepBasis(v,ref);ok(unit(q.a)&&unit(q.b)&&Math.abs(dot(q.a,q.tangent))<1e-6,"parallel or zero tangent fallback");}
 // Surface ornaments must follow the actual tessellated skin, including the seam and LOD.
 for(let i=0;i<12;i++)for(let detail of [1,.72]){
  let g=V.pure(73201+i,i,i%6),mesh=V.meshData(g,detail),vertices=mesh.parts[0].vertices;
  let rawSeg=i===0?78:i===1?96:i===2?64:65,rawSides=i<3?32:30;
  let seg=Math.max(8,Math.round(rawSeg*.72)),sides=Math.max(8,Math.round(rawSides*.82));
  if(detail<1){seg=Math.max(5,Math.round(seg*detail));sides=Math.max(5,Math.round(sides*Math.sqrt(detail)));}
  ok(vertices.length===(seg+1)*sides*6,"torso ring layout");
  let surface={vertices,seg,sides},j=Math.floor(seg*.43),k=sides-1,a=(j*sides+k)*6,b=j*sides*6,c=((j+1)*sides+k)*6,d=((j+1)*sides)*6;
  for(let [u,v] of [[0,0],[.25,.25],[.75,.75],[.9,.1]]){
   let ids=u+v<=1?[a,b,c]:[b,d,c],weights=u+v<=1?[1-u-v,u,v]:[1-v,u+v-1,1-u];
   let expected=[0,1,2].map(axis=>ids.reduce((sum,id,index)=>sum+vertices[id+axis]*weights[index],0));
   let t=(j+v)/seg,angle=(k+u)/sides*2*Math.PI,p=V.sampleTorsoSurface(surface,t,angle),raised=V.sampleTorsoSurface(surface,t,angle,.019);
   ok(Math.hypot(...p.map((x,k)=>x-expected[k]))<1e-6,"exact torso triangle interpolation");
   ok(Math.abs(Math.hypot(...raised.map((x,k)=>x-p[k]))-.019)<1e-6,"surface normal offset");
   ok(Math.hypot(...V.sampleTorsoSurface(surface,t,angle-2*Math.PI).map((x,k)=>x-p[k]))<1e-6,"surface seam wrap");
  }
 }
 // Start/stop at arbitrary world ages must not rephase proximal and distal swimming.
 for(let time of [0,1.37,37.19,600.87,10000.25]){
  const a={moving:true,waterborne:true,motionTime:time*.42},b={...a,moving:false},dt=1/60;
  let p=create.swimStrokePhase(a,time);
  ok(p===create.swimStrokePhase(b,time),"swim phase preserved at stop");
  ok(Math.abs(create.swimStrokePhase(b,time+dt)-p-3.8*dt)<1e-8,"idle stroke rate");
  ok(Math.abs(create.swimStrokePhase({...a,motionTime:a.motionTime+dt},time+dt)-p-7.4*dt)<1e-8,"active stroke rate");
  for(let kind of ["wing1","fin0_1","tail","tentacle2"]){
   let x=create.softJointAngles(kind,a,time,1,2,null,1),y=create.softJointAngles(kind,b,time,1,2,null,1);
   ok(x.every((v,i)=>Number.isFinite(v)&&Math.abs(v-y[i])<1e-9),"distal swimming stop continuity");
  }
  for(let kind of ["Rear","Tail","Neck","Head"]){
   let x=create.spineAngles(kind,a,time,null,1,"swimmer"),y=create.spineAngles(kind,b,time,null,1,"swimmer");
   ok(x.every((v,i)=>Number.isFinite(v)&&Math.abs(v-y[i])<1e-9),"spine swimming stop continuity");
  }
 }
 ok(create.swimStrokePhase({motionTime:NaN},NaN)===0,"invalid phase fallback");

 // Locomotion cannot jump phase on start/stop, sprint or flap state changes at late world ages.
 for(const time of [0,1.37,37.19,600.87,10000.25]){
  const a={moving:true,motionTime:time*.42,traversalActive:true,flightActive:true,altitude:40},b={...a,moving:false,traversalActive:false,flightActive:false},dt=1/60,rate=4.2;
  for(const hover of [false,true]){
   const p=create.locomotionPhase(a,time,rate,hover);
   ok(p===create.locomotionPhase(b,time,rate,hover),"locomotion mode phase continuity");
   ok(Math.abs(create.locomotionPhase(b,time+dt,rate,hover)-p-(hover?.76*rate*dt:0))<1e-8,"idle locomotion phase rate");
   ok(Math.abs(create.locomotionPhase({...a,motionTime:a.motionTime+dt},time+dt,rate,hover)-p-rate*dt)<1e-8,"active locomotion phase rate");
  }
  for(const flight of [false,true]){
   const p=create.appendagePhase(a,time,flight);
   ok(p===create.appendagePhase(b,time,flight),"appendage phase preserved at stop");
   ok(Math.abs(create.appendagePhase(b,time+dt,flight)-p-(flight?12:2.4)*dt)<1e-8,"idle appendage rate");
   ok(Math.abs(create.appendagePhase({...a,motionTime:a.motionTime+dt},time+dt,flight)-p-(flight?12:6)*dt)<1e-8,"active appendage rate");
  }
  for(const kind of ["wing1","fin0_1","tail","tentacle2"]){
   const x=create.softJointAngles(kind,{...a,altitude:0},time,1,2,null,.65),y=create.softJointAngles(kind,{...b,altitude:0},time,1,2,null,.65);
   ok(x.every((v,i)=>Number.isFinite(v)&&Math.abs(v-y[i])<1e-9),"dry distal angles preserve phase");
  }
 }
 ok(create.locomotionPhase({motionTime:NaN},NaN,4)===0&&create.appendagePhase({motionTime:NaN},NaN)===0,"invalid locomotion clocks");

 // Culling envelopes must contain every actual vertex, including below-water scenery.
 for(const offset of [-8,-1,0,3]){
  const points=[[-2,offset-4,-3],[4,offset-2,1],[.5,offset+1,6],[-8,offset-.5,1],[2,offset+3,-4]];
  const parts=[points.slice(0,3),points.slice(3)].map(q=>({vertices:new Float32Array(q.flatMap(v=>[...v,0,1,0]))}));
  const b=create.terrainChunkBounds(parts);
  ok(b.center.every(Number.isFinite)&&Number.isFinite(b.radius),"finite three-dimensional terrain bounds");
  ok(Math.abs(b.center[1]-(offset-.5))<1e-6,"terrain center uses both min and max Y");
  for(const p of points)ok(Math.hypot(...p.map((v,i)=>v-b.center[i]))<=b.radius+1e-6,"terrain culling sphere contains every vertex");
 }
 const emptyBounds=create.terrainChunkBounds([]);
 ok(emptyBounds.radius===0&&emptyBounds.center.every(v=>v===0),"empty terrain bounds fallback");
 // Air pose weight is continuous at ground contact; distal angles remain continuous even at late world ages.
 let prevAir=0;
 for(const altitude of [-20,0,.00001,.1,1,3,6,12,18,23,24,48]){
  const w=create.airPoseWeight(altitude);ok(w>=prevAir&&w<=1,"monotonic flight pose blend");prevAir=w;
 }
 ok(create.airPoseWeight(NaN)===0&&create.airPoseWeight(0)===0&&create.airPoseWeight(12)===.5&&create.airPoseWeight(24)===1,"flight blend endpoints");
 for(const time of [0,1.37,37.19,600.87,10000.25])for(const kind of ["wing1","fin0_1","tail","tentacle2"])for(const flightActive of [false,true]){
  const a={altitude:0,motionTime:time*.42,moving:true,flightActive},b={...a,altitude:.00001};
  let x=create.softJointAngles(kind,a,time,1,2,null,.65),y=create.softJointAngles(kind,b,time,1,2,null,.65);
  ok(x.every((v,i)=>Number.isFinite(v)&&Math.abs(v-y[i])<1e-8),"distal takeoff/landing angle continuity");
 }
 // Flap and glide blend over simulation time, including paused and seeked poses.
 const flapWeight=create.flightFlapWeight;
 ok(flapWeight(undefined,true,0)===1&&flapWeight(undefined,false,0)===0,"first pose initializes");
 ok(flapWeight(.4,true,0)===.4&&flapWeight(.4,false,0)===.4,"pause preserves flap weight");
 ok(flapWeight(.4,true,-1)===1&&flapWeight(.4,false,.21)===0,"seek initializes pose");
 for(const rate of [30,60,120]){
  let p=0;for(let i=0;i<rate;i++){let n=flapWeight(p,true,1/rate);ok(n>=p&&n-p<=5/rate+1e-10&&n<=1,"bounded flap onset");p=n;}
  ok(p===1,"full flap");
  for(let i=0;i<rate;i++){let n=flapWeight(p,false,1/rate);ok(n<=p&&p-n<=4/rate+1e-10&&n>=0,"bounded glide onset");p=n;}
  ok(p===0,"full glide");
 }
 for(const time of [1.37,37.19,10000.25])for(const kind of ["wing1","fin0_1","tail","tentacle2"]){
  let a={altitude:60,flightActive:true,motionTime:time*.42},b={...a,flightActive:false};
  for(const weight of [0,.25,.5,.75,1]){
   let x=create.softJointAngles(kind,a,time,1,2,null,.65,weight),y=create.softJointAngles(kind,b,time,1,2,null,.65,weight);
   ok(x.every((v,i)=>Number.isFinite(v)&&Math.abs(v-y[i])<1e-9),"distal flap flag no instantaneous pose jump");
  }
 }
 // Shore entry/exit blends the dry and aquatic angles rather than their phases.
 for(const time of [0,1.37,37.19,600.87,10000.25]){
  const a={altitude:0,waterborne:false,motionTime:time*.42,moving:true},b={...a,waterborne:true};
  for(const kind of ["wing1","fin0_1","tail","tentacle2","Rear","Tail","Neck","Head","Jaw"]){
   let angles=(actor,weight)=>["Rear","Tail","Neck","Head","Jaw"].includes(kind)?create.spineAngles(kind,actor,time,null,.65,"swimmer",null,weight):create.softJointAngles(kind,actor,time,1,2,null,.65,0,weight);
   for(const weight of [0,.25,.5,.75,1]){
    const x=angles(a,weight),y=angles(b,weight);
    ok(x.every((v,i)=>Number.isFinite(v)&&Math.abs(v-y[i])<1e-9),"shore flag does not snap shared blend angles");
   }
   const dry=angles(a,0),wet=angles(b,1);
   ok(dry.every(Number.isFinite)&&wet.every(Number.isFinite),"finite shore endpoints");
  }
 }
 // Seeded cover silhouettes vary without touching placement or simulation.
 const forms=[];
 for(const seed of [0,42,73201,4294967295])for(let i=0;i<12;i++){
  const x=1.25+i*2.1,z=2.25+(i%5)*3.4,f=create.terrainForm(seed,x,z);
  ok(JSON.stringify(f)===JSON.stringify(create.terrainForm(seed,x,z)),"terrain form repeatable");
  ok(f.turn>=0&&f.turn<Math.PI*2&&f.aspect>=.64&&f.aspect<=1&&f.height>=.84&&f.height<=1.16&&f.lean>=.08&&f.lean<=.35&&f.spread>=.8&&f.spread<=1&&Math.abs(f.twist)<=.45,"terrain form bounds");
  forms.push(JSON.stringify(f));
 }
 ok(new Set(forms).size===forms.length,"distinct terrain form samples");
 // Large cover boulders have bounded, outward-facing triangular facets and the legacy RNG footprint.
 for(const seed of [0,42,73201,4294967295])for(let i=0;i<12;i++){
  const x=1.25+i*2.1,z=2.25+(i%5)*3.4,r=1+i*.11,h=.4+i*.09,form=create.terrainForm(seed,x,z);
  const source=()=>{let state=(seed+i+1)>>>0,count=0;return {rng:()=>{count++;state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;},count:()=>count}};
  const a=source(),b=source(),q=create.terrainRockGeometry(x,0,z,r,h,a.rng,form),v=create.terrainRockGeometry(x,0,z,r,h,b.rng,form);
  ok(a.count()===21&&b.count()===21,"cover boulder legacy RNG consumption");
  ok(JSON.stringify(q)===JSON.stringify(v)&&q.points.length===22&&q.faces.length===35,"repeatable three-ring boulder");
  ok(q.points.every(p=>p.every(Number.isFinite)&&p[1]>=0&&p[1]<=1.16*h+1e-9&&Math.hypot(p[0]-x,p[2]-z)<=1.20*r),"bounded boulder silhouette");
  for(let j=0;j<q.faces.length;j++){
   const [a,b,c]=q.faces[j].map(k=>q.points[k]),u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],center=a.map((v,k)=>(v+b[k]+c[k])/3);
   ok(Math.hypot(...n)>1e-8&&(j<28?n[0]*(center[0]-x)+n[2]*(center[2]-z)>0:n[1]>0),"nondegenerate outward boulder facet");
  }
 }
 const base=[1,.18,3],mid=[.9,1.8,2.8],top=[1.3,3,3.3];
 for(const [t,p] of [[0,base],[.31,[.95,.99,2.9]],[.62,mid],[.81,[1.1,2.4,3.05]],[1,top]]){
  const q=create.terrainTrunkPoint(base,mid,top,t);
  ok(Math.hypot(...q.map((v,i)=>v-p[i]))<1e-8,"branch root on actual trunk segment");
 }
 // A frozen death pose is exactly invariant, including IEEE signed zero.
 for(const kind of ["wing1","fin0_1","tail","tentacle2"])for(const side of [-1,1])for(const health of [0,50,100]){
  const actor={moving:true,dead:true,deathAge:1,altitude:30,flightActive:true,injury:{appendages:health,axial:health}};
  const a=create.softJointAngles(kind,actor,3,side,2),b=create.softJointAngles(kind,actor,4,side,2);
  ok(a.every((v,i)=>Object.is(v,b[i])),"frozen distal death pose exactly invariant");
 }
 let totals={high:0,medium:0,low:0,maxGroups:0,grip:0,harness:0};
 for(let i=0;i<12;i++){let g=V.pure(73201+i,i,i%6),h=V.meshData(g,1),m=V.meshData(g,.72),l=V.meshData(g,.48);ok(l.triangles<m.triangles&&m.triangles<h.triangles,"LOD reduction");ok(h.groups.length<=48&&h.parts.every(p=>p.vertices.every(Number.isFinite)&&p.indices.every(n=>n<p.vertices.length/6)),"geometry bounds");ok(h.parts.every(p=>{for(let j=0;j<p.vertices.length;j+=6)if(Math.abs(Math.hypot(p.vertices[j+3],p.vertices[j+4],p.vertices[j+5])-1)>.02)return false;return true;}),"normalized anatomy normals");ok(h.socket.group>=0&&h.socket.group<h.groups.length&&h.socket.point.every(Number.isFinite),"attachment");totals.high+=h.triangles;totals.medium+=m.triangles;totals.low+=l.triangles;totals.maxGroups=Math.max(totals.maxGroups,h.groups.length);totals[h.socket.kind]++;}
 for(let i=0;i<24;i++){let a=V.pure(i*31+1,i%12,i%6),b=V.pure(i*47+7,(i+5)%12,(i+2)%6),g=V.combine(a,b,.44),d=V.meshData(g,.48);ok(d.groups.length<=48&&d.triangles>0&&d.socket.point.every(Number.isFinite)&&d.parts.every(p=>p.vertices.every(Number.isFinite)),"hybrid GPU mesh");}
 let captureOrganAccent=false,organAccent=[];let captureArrow=false,arrowTips=[];let captureTrail=false,trailVertices=0;let captureContact=false,contactLights=null,contactVertices=[];
 let numbers=1,draws=0,uploads=0,shaderCount=0;const constants={};const gl=new Proxy({}, {get(o,k){if(k==="getShaderParameter"||k==="getProgramParameter")return()=>true;if(k==="checkFramebufferStatus")return()=>gl.FRAMEBUFFER_COMPLETE;if(k==="getUniformLocation")return(_,name)=>name;if(k==="getShaderInfoLog"||k==="getProgramInfoLog")return()=>"";if(k==="uniform4fv")return(name,data)=>{if(captureContact&&name==="uFXLights[0]")contactLights=Array.from(data);};if(k==="bufferSubData")return(_,offset,a,start,length)=>{const data=a.subarray(start,start+length);if(!data.every(Number.isFinite))throw Error("nonfinite FX");if(captureOrganAccent)for(let i=0;i+6<data.length;i+=7)if(Math.abs(data[i+3]-0x12/255)<1e-6&&Math.abs(data[i+4]-0x34/255)<1e-6&&Math.abs(data[i+5]-0x56/255)<1e-6)organAccent.push([data[i],data[i+1],data[i+2],data[i+6]]);if(captureArrow)for(let i=0;i+6<data.length;i+=7)if(Math.abs(data[i+3]-1)<1e-6&&Math.abs(data[i+4]-.96)<1e-6&&Math.abs(data[i+5]-.78)<1e-6&&Math.abs(data[i+6]-1)<1e-6)arrowTips.push(Array.from(data.subarray(i,i+3)));if(captureTrail)for(let i=0;i+6<data.length;i+=7)if(Math.abs(data[i+3]-.97)<1e-6&&Math.abs(data[i+4]-1)<1e-6&&Math.abs(data[i+5]-.88)<1e-6)trailVertices++;if(captureContact)for(let i=0;i+6<data.length;i+=7)if(Math.abs(data[i+3]-1)<1e-6&&Math.abs(data[i+4]-.72)<1e-6&&Math.abs(data[i+5]-.36)<1e-6&&Math.abs(data[i+6]-.625)<1e-6)contactVertices.push(Array.from(data.subarray(i,i+3)));};if(k==="bufferData")return(_,a)=>{if(a?.length&&ArrayBuffer.isView(a)){if(a instanceof Float32Array&&!a.every(Number.isFinite))throw Error("nonfinite upload");uploads++}};if(k==="drawElements"||k==="drawArrays")return(...v)=>{draws++;if(!Number.isFinite(k==="drawArrays"?v[2]:v[1]))throw Error("invalid draw count");};if(k==="shaderSource")return()=>shaderCount++;if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}if(String(k).startsWith("create"))return()=>({id:numbers++});return()=>{};}});
 const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
 let workerCalls=0,worker={postMessage(task){workerCalls++;let data=V.meshData(task.g,task.detail);data.packed=V.packGPU(data.parts);delete data.parts;this.onmessage({data:{key:task.key,data,ms:12}});},terminate(){}};
 const G=create(canvas,V,{adaptive:false,workerFactory:()=>worker}),w=E.create(73201,3);
 ok(G&&G.mode()==="Action","default camera");for(let i=0;i<40;i++)G.render(w,i/60+1,E);let first=G.stats();ok(first.models>0&&first.pending===0&&first.worker&&workerCalls===first.builds,"worker upload path");ok(first.draws>0&&shaderCount===12&&first.bloom&&first.shadows,"render passes");ok(first.shadowRenders===20&&first.terrainChunks>0&&first.sceneryChunks===16&&first.terrainDrawn<=first.terrainChunks+1&&first.sampleCount===40,"culling and half-rate shadows");
 const animatedRect=G.bodyRect();ok(animatedRect&&animatedRect.right>animatedRect.left&&animatedRect.bottom>animatedRect.top,"actual renderer articulated body rectangle");
 let a=G.aim(480,320),q=G.project([a.x/28,0,a.y/28]);ok(q&&Math.abs(q.x-480)<1&&Math.abs(q.y-320)<1,"camera ray roundtrip");
 let vec=G.moveVector(1,0);ok(Math.abs(Math.hypot(vec.x,vec.y)-1)<.001,"camera-relative movement");ok(G.changeCamera()==="Tactical"&&G.changeCamera()==="Close"&&G.changeCamera()==="Action","camera modes");G.orbit(60,-12);G.zoom(-100);
 for(let i=0;i<4;i++){E.switchWeapon(w,i);w.p.attack=0;E.strike(w,w.p.x+100,w.p.y);G.render(w,2+i/60,E);}ok(G.stats().draws>0,"four weapon draw paths");G.setQualityProfile(0);G.render(w,2.1,E);ok(!G.stats().bloom&&!G.stats().shadows&&G.stats().shader==="vertex-lit","performance bypass and fast shader");G.setQualityProfile(2);G.render(w,2.2,E);ok(G.stats().bloom&&G.stats().shadows&&G.stats().profile==="High","high pass restore");
 w.p.energy=100;w.p.pulse=0;w.p.reserve=0;w.p.castQueue=null;ok(E.queueDNA(w,"Q",w.p.x+100,w.p.y),"queued Q");ok(!!w.p.castQueue&&w.effects.some(f=>f.kind==="castWindup"),"windup event");ok(!E.switchWeapon(w,1),"weapon locked during cast");let px=w.p.x;E.step(w,{x:1},1/60);ok(w.p.x===px,"cast locks movement");for(let i=0;i<20;i++)E.step(w,{},1/60);ok(!w.p.castQueue&&w.effects.some(f=>f.kind==="dnaCast"),"impact after windup");
 w.p.energy=100;w.p.dodge=0;w.p.reserve=0;ok(E.queueDNA(w,"R",w.p.x+100,w.p.y),"queued R");E.step(w,{dodge:true},1/60);ok(!w.p.castQueue&&w.p.dodge>0&&!w.effects.some(f=>f.kind==="castWindup"),"dodge cancels windup");ok(E.restore(E.serialize(w))?.p.castQueue===null,"transients removed from save");
 w.p.dodge=0;w.p.attack=0;w.p.castQueue=null;w.p.weaponQueue=null;E.switchWeapon(w,0);w.p.attack=0;ok(E.queueWeapon(w,w.p.x+70,w.p.y)&&!!w.p.weaponQueue,"timed weapon queued");ok(!E.switchWeapon(w,1),"weapon lock");ok(!w.effects.some(f=>f.kind==="weaponWindup"&&f.life<0),"valid windup");for(let i=0;i<15;i++)E.step(w,{},1/60);ok(!w.p.weaponQueue&&w.effects.some(f=>f.kind==="dnaCast"&&f.weapon),"timed basic release");w.p.attack=0;ok(E.queueWeapon(w,w.p.x+70,w.p.y),"queue for dodge");E.step(w,{dodge:true},1/60);ok(!w.p.weaponQueue,"cancel basic windup");ok(E.restore(E.serialize(w)).p.weaponQueue===null,"transient weapon save");G.render(w,3,E);let after=G.stats();ok(after.models>0&&after.draws>0&&after.triangles>0,"effect geometry submitted");// Run actual engine organ windup and inspect the articulated jaw in the renderer.
 const biteWorld=E.create(73201,0);biteWorld.reviewStudio=true;biteWorld.reviewHideWeapon=true;biteWorld.enemies=[];biteWorld.p.energy=100;
 for(let i=0;i<8;i++)G.render(biteWorld,4+i/60,E,0);
 let start=G.emitterDiagnostics().find(x=>x.id===-1);ok(start?.jaw?.every(Number.isFinite),"jaw socket present");
 ok(E.queueOrgan(biteWorld,biteWorld.p.x+70,biteWorld.p.y),"real bite queued");
 let qBite=biteWorld.p.castQueue;qBite.wait=qBite.total*.10;
 G.render(biteWorld,5,E,0);let open=G.emitterDiagnostics().find(x=>x.id===-1);
 const distJaw=m=>Math.hypot(...m.jaw.map((v,i)=>v-m.head[i]));ok(open?.jaw?.every(Number.isFinite)&&Math.abs(distJaw(open)-distJaw(start))>.02,"bite changes jaw relative to head");
 E.step(biteWorld,{},Math.max(.02,qBite.wait+.01));ok(!biteWorld.p.castQueue,"real bite release");
 G.render(biteWorld,5.1,E,.1);let released=G.emitterDiagnostics().find(x=>x.id===-1);ok(released?.jaw?.every(Number.isFinite),"release socket finite");
 // Ground stance must not leak into aquatic or airborne leg animation.
 const gaitWorld=E.create(73201,0);gaitWorld.reviewStudio=true;gaitWorld.reviewHideWeapon=true;gaitWorld.enemies=[];
 let contacts={ground:0,swim:0,flight:0},swimY=[],flightY=[];
 for(let [mode,alt,water] of [["ground",0,false],["swim",-12,true],["flight",60,false]]){
  Object.assign(gaitWorld.p,{altitude:alt,waterborne:water,moving:true,flightActive:mode==="flight"});
  for(let i=0;i<36;i++){
   const time=6+i/60+(mode==="ground"?0:mode==="swim"?1:2);
   gaitWorld.p.motionTime=time;G.render(gaitWorld,time,E,time);
   const feet=G.emitterDiagnostics().find(x=>x.id===-1)?.feet;
   ok(feet?.length===4&&feet.every(f=>f.p.every(Number.isFinite)),"actual "+mode+" articulated feet");
   contacts[mode]+=feet.filter(f=>f.stance).length;
   if(mode!=="ground")ok(feet.every(f=>!f.stance),"no terrestrial stance in "+mode);
   if(mode==="swim")swimY.push(feet[0].p[1]-alt/28);
   if(mode==="flight")flightY.push(feet[0].p[1]-alt/28);
  }
 }
 ok(contacts.ground>0&&contacts.swim===0&&contacts.flight===0,"only ground legs report stance");
 ok(Math.max(...swimY)-Math.min(...swimY)>.03,"aquatic paddle is articulated");
 ok(flightY.every(y=>Number.isFinite(y)),"airborne folded legs finite");
 // Actual live renderer at the same simulation time must not snap on flap toggle.
 const flyer=E.create(73201,3);flyer.reviewStudio=true;flyer.reviewHideWeapon=true;flyer.enemies=[];
 Object.assign(flyer.p,{altitude:60,waterborne:false,moving:false,flightActive:true,motionTime:3});
 for(let i=0;i<8;i++)G.render(flyer,9+i/60,E,9+i/60);
 const beforeFlap=G.emitterDiagnostics().find(x=>x.id===-1);
 flyer.p.flightActive=false;G.render(flyer,9.2,E,9+7/60);
 const afterFlap=G.emitterDiagnostics().find(x=>x.id===-1);
 ok(beforeFlap&&afterFlap&&beforeFlap.limbs.length>0,"flap test visible articulated actor");
 ok(JSON.stringify(beforeFlap)===JSON.stringify(afterFlap),"actual paused flap toggle preserves sockets");
 for(let i=1;i<=30;i++)G.render(flyer,9.2+i/60,E,9+7/60+i/60);
 const glide=G.emitterDiagnostics().find(x=>x.id===-1);
 ok(glide&&glide.limbs.every(l=>l.p.every(Number.isFinite))&&JSON.stringify(glide)!==JSON.stringify(afterFlap),"actual glide pose evolves");
 // Surface water entry/exit on the real renderer: immediate contact semantics, continuous sockets.
 const shore=E.create(73201,0);shore.reviewStudio=true;shore.reviewHideWeapon=true;shore.enemies=[];
 Object.assign(shore.p,{altitude:0,waterborne:false,moving:true,motionTime:2});
 for(let i=0;i<8;i++)G.render(shore,11+i/60,E,11+i/60);
 const socketPositions=m=>[m.head,m.core,m.jaw,...m.limbs.map(l=>l.p),...m.feet.map(f=>f.p)];
 const dryPose=G.emitterDiagnostics().find(m=>m.id===-1);shore.p.waterborne=true;G.render(shore,11.2,E,11+7/60);
 const entry=G.emitterDiagnostics().find(m=>m.id===-1);
 ok(JSON.stringify(socketPositions(dryPose))===JSON.stringify(socketPositions(entry)),"paused surface entry preserves actual pose");
 ok(entry.feet.every(f=>!f.stance),"water entry disables stance immediately");
 for(let i=1;i<=30;i++)G.render(shore,11.2+i/60,E,11+7/60+i/60);
 const wetPose=G.emitterDiagnostics().find(m=>m.id===-1);
 ok(wetPose.feet.every(f=>!f.stance)&&JSON.stringify(socketPositions(wetPose))!==JSON.stringify(socketPositions(entry)),"aquatic pose evolves after entry");
 shore.p.waterborne=false;G.render(shore,11.8,E,11+7/60+.5);
 const exit=G.emitterDiagnostics().find(m=>m.id===-1);
 ok(JSON.stringify(socketPositions(wetPose))===JSON.stringify(socketPositions(exit)),"paused surface exit preserves actual pose");
 // Exercise actual foot-lock cache outside Studio: a surface exit must not
 // anchor paddling feet above ground while the wet pose is still blending out.
 const actualShore=E.create(73201,0);actualShore.reviewHideWeapon=true;actualShore.enemies=[];
 Object.assign(actualShore.p,{altitude:0,waterborne:true,moving:true,motionTime:2});
 for(let i=0;i<30;i++)G.render(actualShore,12+i/60,E,12+i/60);
 const beforeExit=G.emitterDiagnostics().find(x=>x.id===-1).feet;
 actualShore.p.waterborne=false;
 let trace=[];
 for(let i=0;i<=24;i++){
  let t=12+29/60+i/60;G.render(actualShore,t,E,t);
  let f=G.emitterDiagnostics().find(x=>x.id===-1).feet;
  ok(f.length===4&&f.every(q=>q.p.every(Number.isFinite)),"actual transition feet finite");
  if(i<15)ok(f.every(q=>!q.stance),"wet blend must not lock airborne paddling feet");
  else ok(f.every(q=>q.stance),"ground stance restored after blend");
  trace.push(f);
 }
 const sameFootPositions=(a,b)=>a.length===b.length&&a.every((f,i)=>Math.hypot(...f.p.map((v,k)=>v-b[i].p[k]))<1e-5);
 ok(sameFootPositions(beforeExit,trace[0]),"paused exit retains foot position");
 ok(trace[15].some((f,i)=>beforeExit[i].p[1]-f.p[1]>.20),"foot settles rather than freezing at wet height");
 ok(sameFootPositions(trace[15],trace[24]),"settled stance locks actual world positions");
 console.log("Surface exit live foot-lock regression",{frames:trace.length,lockedFrom:15});
 // A fixed simulation timestamp must not consume a live gait transition.
 for(const frame of [0,4,7])for(const moving of [true,false]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,frame);
  world.reviewHideWeapon=true;world.enemies=[];
  Object.assign(world.p,{altitude:0,waterborne:false,moving,motionTime:2,dir:0});
  for(let i=0;i<30;i++)scene.render(world,1+i/60,E,1+i/60);
  const sockets=()=>{let m=scene.emitterDiagnostics().find(x=>x.id===-1);return [m.head,m.core,m.jaw,...m.limbs.map(l=>l.p),...m.feet.map(f=>f.p)].filter(Boolean);};
  const initial=sockets(),delta=(a,b)=>Math.max(...a.map((p,i)=>Math.hypot(...p.map((v,k)=>v-b[i][k]))));
  world.p.moving=!moving;
  for(let i=1;i<=30;i++){scene.render(world,1+(29+i)/60,E,1+29/60);ok(delta(initial,sockets())<1e-5,"paused gait retains actual sockets");}
  let resumed=0;
  for(let i=1;i<=30;i++){scene.render(world,1+(59+i)/60,E,1+(29+i)/60);resumed=Math.max(resumed,delta(initial,sockets()));}
  ok(resumed>.01,"gait resumes with simulation time");scene.stop();
 }
 // Ordinary heading smoothing shares the live simulation clock.
 for(const frame of [0,4,7])for(const moving of [true,false]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,frame);
  world.reviewHideWeapon=true;world.enemies=[];
  Object.assign(world.p,{altitude:0,waterborne:false,moving,motionTime:2,dir:0});
  for(let i=0;i<30;i++)scene.render(world,1+i/60,E,1+i/60);
  const sockets=()=>{let m=scene.emitterDiagnostics().find(x=>x.id===-1);return [m.head,m.core,m.jaw,...m.limbs.map(l=>l.p),...m.feet.map(f=>f.p)].filter(Boolean);};
  const initial=sockets(),delta=(a,b)=>Math.max(...a.map((p,i)=>Math.hypot(...p.map((v,k)=>v-b[i][k]))));
  world.p.dir=moving?2.7:-2.7;
  for(let i=1;i<=30;i++){scene.render(world,1+(29+i)/60,E,1+29/60);ok(delta(initial,sockets())<1e-5,"paused heading retains actual sockets");}
  let resumed=0;
  for(let i=1;i<=30;i++){scene.render(world,1+(59+i)/60,E,1+(29+i)/60);resumed=Math.max(resumed,delta(initial,sockets()));}
  ok(resumed>.1,"heading resumes with simulation time");scene.stop();
 }
 // A sharp live turn must not snap a planted foot to its nominal target.
 for(const frame of [0,7])for(const turn of [-2.7,2.7]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,frame);
  world.reviewHideWeapon=true;world.enemies=[];
  Object.assign(world.p,{altitude:0,waterborne:false,moving:true,motionTime:2,dir:0});
  for(let i=0;i<30;i++)scene.render(world,1+i/60,E,1+i/60);
  const feet=()=>scene.emitterDiagnostics().find(x=>x.id===-1).feet;
  let prev=feet(),peak=0;world.p.dir=turn;
  for(let i=1;i<=60;i++){let t=1+(29+i)/60;scene.render(world,t,E,t);let next=feet();
   ok(next.length>0&&next.length===prev.length&&next.every(q=>q.p.every(Number.isFinite)),"turn feet finite");
   peak=Math.max(peak,...next.map((q,j)=>Math.hypot(...q.p.map((v,k)=>v-prev[j].p[k]))));prev=next;
  }
  ok(peak<(frame===0?.48:.36),"bounded live turn foot displacement");scene.stop();
 }
 // The near-foot IK optimization must not resurrect anchors from an earlier visit.
 for(const turn of [-.3,.3]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,0),npc=world.enemies[0];
  world.enemies=[npc];world.reviewHideWeapon=true;
  Object.assign(world.p,{x:600,y:450,altitude:0,dir:0});
  Object.assign(npc,{x:754,y:450,genome:V.pure(73201,0,0),altitude:0,waterborne:false,moving:true,motionTime:2,dir:0});
  const feet=()=>scene.emitterDiagnostics().find(x=>x.id===npc.id)?.feet;
  for(let i=0;i<30;i++)scene.render(world,1+i/60,E,1+i/60);
  ok(feet()?.length===4&&feet().every(f=>f.stance),"near NPC has stance contacts");
  world.p.x=598;npc.dir=turn;
  for(let i=1;i<=30;i++){let t=1+(29+i)/60;scene.render(world,t,E,t);}
  const far=feet();ok(far?.length===4&&far.every(f=>f.p.every(Number.isFinite)),"far NPC remains visible");
  world.p.x=600;const t=1+59/60;scene.render(world,t,E,t);
  const reentry=feet();ok(sameFootPositions(far,reentry),"distance reentry uses current nominal feet, not stale anchors");
  for(let i=1;i<=12;i++){scene.render(world,t+i/60,E,t);ok(sameFootPositions(reentry,feet()),"fresh anchor stable on paused reentry");}
  scene.stop();
 }
 // Accepting a mutation on the same actor must discard anchors of the old anatomy.
 for(const [frame,donor] of [[7,0],[7,7],[0,0],[0,7]]){
  const scene=create(canvas,V,{adaptive:false}),reference=create(canvas,V,{adaptive:false}),world=E.create(73201,frame),refWorld=E.create(73201,donor);
  for(const w of [world,refWorld]){w.reviewHideWeapon=true;w.enemies=[];Object.assign(w.p,{altitude:0,waterborne:false,moving:true,motionTime:2,dir:0});}
  world.p.genome=V.pure(73201,frame,0);
  refWorld.p.genome=V.combine(world.p.genome,V.pure(73202,donor,2),.36);
  for(let i=0;i<180;i++){let t=1+i/60;scene.render(world,t,E,t);reference.render(refWorld,t,E,t);}
  world.pending={id:12345,genome:refWorld.p.genome};
  ok(E.decide(world,true),"accept actual mutation on existing actor");
  refWorld.p.injury={...world.p.injury};
  const t=1+179/60;
  for(let i=0;i<5;i++)scene.render(world,1+(180+i)/60,E,t);
  refWorld.reviewStudio=true;reference.render(refWorld,4.1,E,t);
  const feet=()=>scene.emitterDiagnostics().find(x=>x.id===-1).feet;
  const expected=reference.emitterDiagnostics().find(x=>x.id===-1).feet;
  ok(expected.length>0&&sameFootPositions(feet(),expected),"new morphology uses its own nominal foot anchors");
  const initial=feet();
  world.p.genome=JSON.parse(JSON.stringify(world.p.genome));
  scene.render(world,4.2,E,t);
  ok(sameFootPositions(initial,feet()),"equivalent genome preserves anchors");
  for(let i=0;i<5;i++){scene.render(world,4.3+i/60,E,t);ok(sameFootPositions(initial,feet()),"mutation anchors stable during pause");}
  scene.stop();reference.stop();
 }
 // Unlike the fixed-travel turn fixtures, this exercises actual E.step motion telemetry.
 // Guard all phases, so easing release cannot simply move a worse snap into mid-swing.
 for(const frame of [0,7])for(const curved of [false,true]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,frame);
  world.reviewHideWeapon=true;world.enemies=[];
  Object.assign(world.p,{genome:V.pure(73201,frame,0),altitude:0,waterborne:false,moving:false,motionTime:2,dir:0});
  let prev=null,release=0,land=0,peak=0,peakRelease=0,peakLanding=0,reachClamps=0;
  for(let i=0;i<180;i++){
   const angle=curved?Math.sin(i/24)*.8:0;
   E.step(world,{x:Math.cos(angle),y:Math.sin(angle)},1/60);
   scene.render(world,1+i/60,E,world.clock);
   const f=scene.emitterDiagnostics().find(x=>x.id===-1)?.feet;
   if(f?.length){ok(f.every(q=>q.p.every(Number.isFinite)),"live travel feet finite");reachClamps+=f.filter(q=>q.clamped).length;}
   if(prev&&f?.length===prev.length&&E.motionState(world,world.p).speed>5)for(let j=0;j<f.length;j++){
    const delta=Math.hypot(...f[j].p.map((v,k)=>v-prev[j].p[k]));peak=Math.max(peak,delta);
    if(prev[j].stance&&!f[j].stance){release++;peakRelease=Math.max(peakRelease,delta);}
    if(!prev[j].stance&&f[j].stance){land++;peakLanding=Math.max(peakLanding,delta);}
   }
   prev=f;
  }
  const travel=E.motionState(world,world.p).travel;
  ok(travel>400&&release>20&&land>20,"actual travel and repeated gait transitions");
  ok(peak<.48&&peakRelease<.48&&peakLanding<(frame===0?.30:.22),"bounded full-cycle foot displacement");
  ok(reachClamps<=(frame===0?(curved?123:126):(curved?28:30)),"reachable stance limits avoid unnecessary IK clamps");
  console.log("Live travel gait", {frame,curved,travel,release,land,peak,peakRelease,peakLanding,reachClamps});
  scene.stop();
 }
 // Native engine releases must only emit weapon ribbons for the weapon actually used.
 for(const mode of ["bite","teleport","rewind","hide","altitude","normal"]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,0);
  world.enemies=[];world.p.energy=100;E.switchWeapon(world,0);world.p.attack=0;
  let t=1,peak=0,released=false,checked=false;
  const draw=()=>{trailVertices=0;captureTrail=true;scene.render(world,t,E,world.clock);captureTrail=false;t+=1/60;return trailVertices;};
  for(let i=0;i<6;i++)draw();
  ok(mode==="bite"?E.queueOrgan(world,world.p.x+70,world.p.y):E.queueWeapon(world,world.p.x+70,world.p.y),"actual trail action queued");
  for(let i=0;i<40;i++){E.step(world,{},1/60);const n=draw();peak=Math.max(peak,n);
   if(mode==="bite"&&world.p.motionStyle==="bite"&&world.p.castAnim>0&&!world.p.castQueue)released=true;
   if(mode!=="bite"&&n>=12){
    ok(world.p.motionStyle==="blade","actual blade release emits trail");
    if(mode==="teleport")world.p.x+=112;
    if(mode==="rewind")world.clock-=.1;
    if(mode==="hide")world.reviewHideWeapon=true;
    if(mode==="altitude")world.p.altitude+=112;
    const after=draw();
    ok(mode==="normal"?after===n:after===0,"weapon trail continuity "+mode);
    checked=true;break;
   }
  }
  if(mode==="bite")ok(released&&peak===0,"real bite does not emit held blade trail");
  else ok(checked,"visible actual blade trail before discontinuity "+mode);
  scene.stop();
 }
 // Delayed first render must never launch an already-committed arrow from a different weapon/location.
 for(const mode of ["normal","switch","teleport","altitude","hidden"])for(const spatial of [false,true]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,0);
  world.enemies=[];E.switchWeapon(world,2);world.p.attack=0;let t=1;
  const draw=()=>{arrowTips=[];captureArrow=true;scene.render(world,t,E,world.clock);captureArrow=false;t+=1/60;return arrowTips[0];};
  for(let i=0;i<6;i++)draw();
  ok(E.strike(world,world.p.x+150,world.p.y,false,spatial?60:undefined)&&world.projectiles.length===1,"actual bow projectile launched");
  const shot=world.projectiles[0],logical=()=>[shot.x/28,.86+shot.altitude/28,shot.y/28],dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  if(mode==="switch")ok(E.switchWeapon(world,0),"weapon switch before first projectile render");
  if(mode==="teleport")world.p.x+=224;
  if(mode==="altitude")world.p.altitude=(world.p.altitude||0)+112;
  if(mode==="hidden")world.reviewHideWeapon=true;
  const before=JSON.stringify(shot),tip=draw(),socket=scene.emitterDiagnostics().find(x=>x.id===-1).weapon;
  ok(tip?.every(Number.isFinite),"submitted arrow tip "+mode);
  ok(mode==="normal"?socket&&dist(tip,socket)<1e-5&&dist(tip,logical())>.1:dist(tip,logical())<1e-5,"arrow origin follows committed provenance "+mode);
  ok(JSON.stringify(shot)===before,"render does not mutate projectile");
  if(mode!=="normal"){E.step(world,{},1/60);ok(world.projectiles.includes(shot),"projectile still active after actual step");const next=draw();ok(next&&dist(next,logical())<1e-5,"fallback follows logical path on subsequent frame");}
  scene.stop();
 }
 // The release geometry must be translated to the recorded altitude, even when its source is culled.
 for(const [frame,id] of [[1,"tail"],[4,"wing"],[2,"claw"]]){
  const scene=create(canvas,V,{adaptive:false}),world=E.create(73201,frame);
  world.enemies=[];world.reviewHideWeapon=true;world.p.energy=100;scene.setQualityProfile(1);
  ok(E.queueOrgan(world,world.p.x+70,world.p.y),"actual organ queued "+id);
  for(let i=0;i<40&&!world.effects.some(f=>f.kind==="organCast");i++)E.step(world,{},1/60);
  const event=world.effects.find(f=>f.kind==="organCast");
  ok(event?.organId===id,"actual organ released "+id);
  let baseline=null,t=1;
  for(const alt of [0,-56,56]){
   // Replay the real event at three heights with no source socket, using a unique accent for capture.
   const f={...event,sourceId:undefined,altitude:alt,life:event.max*.5,signature:{...event.signature,color:"#234567",accent:"#123456"},spatialAim:undefined,spatialEnd:undefined};
   world.effects=[f];organAccent=[];captureOrganAccent=true;const before=JSON.stringify(f);
   scene.render(world,t,E,world.clock);t+=1/60;captureOrganAccent=false;
   ok(organAccent.length===(id==="claw"?684:480),"organ accent geometry present "+id);
   if(!baseline)baseline=organAccent;
   ok(organAccent.every((p,i)=>Math.abs(p[0]-baseline[i][0])<1e-5&&Math.abs(p[2]-baseline[i][2])<1e-5&&Math.abs(p[1]-baseline[i][1]-alt/28)<1e-5),"organ accent follows recorded altitude "+id+" "+alt);
   ok(JSON.stringify(f)===before,"organ render leaves recorded event unchanged");
  }
  scene.stop();
 }
 // Defense contacts use the altitude recorded by actual damage mitigation, not the water surface.
 for(const [frame,alt] of [[1,0],[1,-28],[4,-56]]){
  const world=E.create(73201,frame,"adaptive","glasswater"),npc=world.enemies[0],basin=E.waterBasin(world);
  world.enemies=[npc];world.reviewHideWeapon=true;
  Object.assign(world.p,{x:basin.x+25,y:basin.y,altitude:alt,waterborne:true});
  Object.assign(npc,{x:basin.x,y:basin.y,genome:V.pure(73201,frame,0),altitude:alt,waterborne:true,shield:0,defenseCD:0,defense:null,queued:null,evadePlan:null});
  ok(E.guardBegin(world,npc,npc.x+30,npc.y,true),"actual defense begins");
  E.hit(world,npc,20,false,"impact",{x:npc.x+30,y:npc.y,altitude:alt,shape:"arc",sourceId:-1});
  const event=world.effects.find(f=>f.kind==="defenseContact");
  ok(event?.blocked>0&&(event.altitude||0)===alt,"actual defense mitigation records altitude");
  const f={...event,color:"#123456",life:event.max*.5};world.effects=[f];
  const scene=create(canvas,V,{adaptive:false});scene.setQualityProfile(1);
  organAccent=[];captureOrganAccent=true;const before=JSON.stringify(f);
  scene.render(world,1,E,world.clock);captureOrganAccent=false;
  ok(organAccent.length===252,"defense contact arc, polygon and sparks submitted");
  ok(organAccent.slice(0,144).every(p=>Math.abs(p[1]-(.55+alt/28))<1e-5),"defense contact arc follows altitude");
  const heights=organAccent.map(p=>p[1]-alt/28);
  ok(Math.min(...heights)>.05&&Math.min(...heights)<.17&&Math.max(...heights)>1.3&&Math.max(...heights)<1.6,"defense polygon and sparks at local height");
  ok(JSON.stringify(f)===before,"defense rendering does not mutate event");
  scene.stop();
 }
 // Horizontal underwater windup geometry must warn at the recorded combat depth.
 for(const kind of ["organ","bow","wing"])for(const alt of [0,-56]){
  const world=E.create(73201,kind==="wing"?4:1,"adaptive","glasswater"),basin=E.waterBasin(world);
  world.enemies=[];world.reviewHideWeapon=true;
  Object.assign(world.p,{x:basin.x,y:basin.y,altitude:alt,waterborne:true,energy:100});
  if(kind==="bow"){ok(E.switchWeapon(world,2),"bow equipped for warning");world.p.attack=0;}
  ok(kind==="bow"?E.queueWeapon(world,world.p.x+70,world.p.y):E.queueOrgan(world,world.p.x+70,world.p.y),"actual windup queued "+kind);
  const event=world.effects.find(f=>f.kind===(kind==="bow"?"weaponWindup":"castWindup"));
  ok(event&&!event.spatialAim&&(event.altitude||0)===alt,"actual horizontal windup depth");
  const f={...event,color:"#123456",signature:undefined,life:event.max*.5};world.effects=[f];
  const scene=create(canvas,V,{adaptive:false});scene.setQualityProfile(1);
  organAccent=[];captureOrganAccent=true;const before=JSON.stringify(f);
  scene.render(world,1,E,world.clock);captureOrganAccent=false;
  const warning=organAccent.filter(p=>Math.abs(p[3]-.45)<1e-6),charge=organAccent.filter(p=>Math.abs(p[3]-.625)<1e-6);
  ok(warning.length===(f.shape==="beam"?12:240)&&charge.length===78,"windup warning and charge geometry submitted");
  const target=(f.shape==="beam"?.055:.07)+alt/28;
  ok(warning.every(p=>Math.abs(p[1]-target)<(f.shape==="beam"?.06:1e-5)),"windup warning follows depth");
  ok(charge.every(p=>p[1]-alt/28>.43&&p[1]-alt/28<1.33),"windup charge follows depth");
  ok(JSON.stringify(f)===before,"windup render does not mutate event");
  scene.stop();
 }

 // A released DNA cast must not acquire a source socket after the actor has moved away.
 for(const mode of ["normal","vertical","horizontal","no-source","cached"]){
  const world=E.create(73201,0),scene=create(canvas,V,{adaptive:false});world.enemies=[];world.p.energy=100;world.reviewHideWeapon=true;scene.setQualityProfile(1);
  scene.render(world,1,E,0);
  ok(E.castDNA(world,"Q",world.p.x+70,world.p.y),"actual DNA cast");
  const event=world.effects.find(f=>f.kind==="dnaCast");
  ok(event?.shape==="beam"&&!event.weaponId,"biological DNA release");
  const f={...event,color:"#123456",signature:undefined,life:event.max*.9};world.effects=[f];
  if(mode==="vertical")world.p.altitude=(world.p.altitude||0)+112;
  if(mode==="horizontal")world.p.x+=56;
  if(mode==="no-source")f.sourceId=undefined;
  const draw=(t)=>{organAccent=[];captureOrganAccent=true;scene.render(world,t,E,.1);captureOrganAccent=false;return organAccent[0]?.slice(0,3);};
  const before=JSON.stringify(f),p=draw(1.1),base=[f.x/28,.92+(f.altitude||0)/28,f.y/28],meta=scene.emitterDiagnostics().find(m=>m.id===-1);
  const want=mode==="normal"||mode==="cached"?create.selectEmitter(meta,f.shape):base;
  ok(p&&want&&Math.hypot(...p.map((v,i)=>v-want[i]))<1e-5,"DNA emitter provenance "+mode);
  if(mode==="cached"){world.p.x+=56;const q=draw(1.2);ok(q&&Math.hypot(...q.map((v,i)=>v-p[i]))<1e-5,"committed source cached across later movement");}
  ok(JSON.stringify(f)===before,"DNA cast event remains unchanged");scene.stop();
 }

 // Actual planar DNA/self/weapon releases must retain depth for rings, crescents and sparks.
 for(const mode of ["arc","self","blade"]){
  let baseline=null;
  for(const alt of [0,-28,-56]){
   const world=E.create(73201,2,"adaptive","glasswater"),basin=E.waterBasin(world);
   Object.assign(world.p,{x:basin.x,y:basin.y,altitude:alt,waterborne:true,energy:100});world.enemies=[];world.reviewHideWeapon=true;
   const scene=create(canvas,V,{adaptive:false});scene.setQualityProfile(1);
   ok(mode==="blade"?E.strike(world,world.p.x+70,world.p.y):E.castDNA(world,mode==="arc"?"Q":"R",world.p.x+70,world.p.y),"actual planar release "+mode);
   const event=world.effects.find(f=>f.kind==="dnaCast");
   ok(event&&!event.spatialAim&&(event.altitude||0)===alt&&event.shape===(mode==="self"?"self":"arc")&&(mode!=="blade"||event.weaponId==="blade"),"actual cast depth "+mode);
   const f={...event,sourceId:undefined,color:"#123456",signature:undefined,life:event.max*.5};world.effects=[f];
   organAccent=[];captureOrganAccent=true;const before=JSON.stringify(f);scene.render(world,1,E,world.clock);captureOrganAccent=false;
   ok(organAccent.length===(mode==="self"?1068:576),"planar release geometry present");
   if(!baseline)baseline=organAccent;
   ok(organAccent.every((p,i)=>Math.abs(p[0]-baseline[i][0])<.03&&Math.abs(p[2]-baseline[i][2])<.03&&Math.abs(p[1]-baseline[i][1]-alt/28)<.03),"planar release translates to committed depth "+mode+" "+alt);
   ok(JSON.stringify(f)===before,"planar release render does not alter event");scene.stop();
  }
 }

 // Delayed first render of beam/chain releases must not chase a relocated target.
 for(const kind of ["beam","chain"]){
  let baseline=null;
  for(const mode of ["missing","normal","horizontal","vertical","cached"]){
   const world=E.create(73201,kind==="beam"?0:11),npc=world.enemies.find(e=>!e.boss);
   world.enemies=[npc];world.p.energy=100;world.reviewHideWeapon=true;
   Object.assign(npc,{x:world.p.x+65,y:world.p.y,altitude:0,waterborne:false,hp:1000,maxHp:1000,shield:0,invuln:0,defense:null});
   const scene=create(canvas,V,{adaptive:false});scene.setQualityProfile(1);
   for(let i=0;i<5;i++)scene.render(world,1+i/60,E,0);
   ok(E.castDNA(world,"Q",world.p.x+100,world.p.y),"actual DNA delivery "+kind);
   const event=world.effects.find(f=>f.kind==="dnaCast");
   ok(event?.shape===kind&&event.points.length===1&&event.points[0].outcome==="hit"&&event.points[0].contact,"actual recorded target contact");
   const f={...event,color:"#123456",signature:undefined,life:event.max*.5};world.effects=[f];
   if(mode==="missing")world.enemies=[];if(mode==="horizontal")npc.y+=84;if(mode==="vertical")npc.altitude=56;
   const before=JSON.stringify(f),draw=t=>{organAccent=[];captureOrganAccent=true;scene.render(world,t,E,.1);captureOrganAccent=false;return organAccent;};
   const p=draw(1.1);if(!baseline)baseline=p;
   const meta=scene.emitterDiagnostics().find(m=>m.id===npc.id);
   ok(p.length===(kind==="beam"?228:84)&&(mode==="missing"?!meta:!!meta),"delivery geometry and target visibility "+mode);
   const delta=(a,b)=>Math.max(...a.map((q,i)=>Math.hypot(...q.slice(0,3).map((v,k)=>v-b[i][k]))));
   ok(delta(p,baseline)<(mode==="normal"||mode==="cached"?.15:1e-5),"delivery anchored to recorded target "+mode);
   if(mode==="cached"){npc.y+=84;const q=draw(1.2);ok(q.length===p.length&&delta(p,q)<.003,"delivery remains cached across later movement (billboard camera-facing tolerance)");}
   ok(JSON.stringify(f)===before,"delivery does not mutate event");scene.stop();
  }
 }

 // Ordinary stationary turns lift alternating support groups without a walking or combat action.
 for(const frame of [0,7])for(const turn of [-2.7,2.7]){
  const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
  world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
  const draw=(t,v=t)=>{scene.render(world,1+t,E,v);return scene.emitterDiagnostics().find(m=>m.id===-1).feet;};
  for(let i=0;i<10;i++)draw(i/60);
  const initial=draw(10/60),xy=[world.p.x,world.p.y];let previous=initial,peak=0,lift=0,support=0,swings=new Set(),clamps=0;
  world.p.dir=turn;
  for(let i=11;i<=70;i++){
   const f=draw(i/60);peak=Math.max(peak,...f.map((q,j)=>Math.hypot(...q.p.map((v,k)=>v-previous[j].p[k]))));
   lift=Math.max(lift,...f.map((q,j)=>q.p[1]-initial[j].p[1]));
   if(f.some(q=>q.stance)){support++;f.forEach((q,j)=>{if(!q.stance&&q.p[1]-initial[j].p[1]>.04)swings.add(j);});}
   clamps+=f.filter(q=>q.clamped).length;previous=f;
   if(i===18){const held=draw(i/60+.001,i/60);ok(held.every((q,j)=>Math.hypot(...q.p.map((v,k)=>v-f[j].p[k]))<1e-5),"pivot pauses with simulation clock");}
  }
  ok(support>20&&swings.size===initial.length&&lift>.10&&lift<.16,"alternating pivot support and lift");
  ok(peak<(frame===0?.42:.35)&&clamps===0,"bounded stationary pivot foot motion");
  ok(previous.every((q,j)=>Math.abs(q.p[1]-initial[j].p[1])<1e-5)&&world.p.x===xy[0]&&world.p.y===xy[1]&&!world.p.moving,"pivot finishes planted without changing simulation position");
  console.log("Stationary pivot",{frame,turn,peak,lift,support,clamps});scene.stop();
 }


 // Small facing adjustments are not full steps, and the basin surface is not dry ground.
 for(const frame of [0,2,3,6,7])for(const mode of ["small","basin"]){
  const world=E.create(73201,frame,"adaptive",mode==="basin"?"glasswater":"lumen"),scene=create(canvas,V,{adaptive:false});
  world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
  if(mode==="basin"){const b=E.waterBasin(world);Object.assign(world.p,{x:b.x,y:b.y});ok(E.waterDepth(world,b.x,b.y)>1,"actual basin depth");}
  const draw=t=>{scene.render(world,1+t,E,t);return scene.emitterDiagnostics().find(m=>m.id===-1).feet;};
  for(let i=0;i<10;i++)draw(i/60);
  const initial=draw(10/60);world.p.dir=mode==="small"?.25:2.7;
  for(let i=11;i<=40;i++){
   if(mode==="basin"&&i>=18)E.step(world,{dive:true},1/60);
   const f=draw(i/60);
   ok(f.every(q=>!q.stance&&q.p.every(Number.isFinite)),"no ground pivot for minor turn or basin");
   if(mode==="small")ok(f.every((q,j)=>Math.abs(q.p[1]-initial[j].p[1])<1e-5),"minor turn no artificial lift");
  }
  if(mode==="basin")ok(world.p.waterborne&&world.p.altitude<0,"actual dive still works");
  scene.stop();
 }
 // Broader pure and mixed rigs retain support, finish the step, and do not exceed reach.
 for(const frame of [0,2,3,6,7])for(const mate of [null,1,7,11]){
  const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
  if(mate!==null)world.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,mate,1),.35);
  world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
  const draw=t=>{scene.render(world,1+t,E,t);return scene.emitterDiagnostics().find(m=>m.id===-1).feet;};
  for(let i=0;i<10;i++)draw(i/60);
  const initial=draw(10/60);world.p.dir=2.7;let prev=initial,peak=0,lift=0,support=0,clamps=0,swings=new Set();
  for(let i=11;i<=70;i++){
   const f=draw(i/60);ok(f.length===initial.length&&f.every(q=>q.p.every(Number.isFinite)),"mixed pivot finite");
   peak=Math.max(peak,...f.map((q,j)=>Math.hypot(...q.p.map((v,k)=>v-prev[j].p[k]))));
   lift=Math.max(lift,...f.map((q,j)=>q.p[1]-initial[j].p[1]));
   if(f.some(q=>q.stance)){support++;f.forEach((q,j)=>{if(!q.stance&&q.p[1]-initial[j].p[1]>.04)swings.add(j);});}
   clamps+=f.filter(q=>q.clamped).length;prev=f;
  }
  ok(initial.length>=2&&support>20&&swings.size===initial.length&&lift>.08&&lift<.18&&clamps===0,"mixed pivot support and reach");
  ok(peak<.80&&prev.every((q,j)=>Math.abs(q.p[1]-initial[j].p[1])<1e-5),"mixed pivot settles");
  scene.stop();
 }


 // Real engine-driven warden Hold behavior, rather than setting the NPC heading each frame.
 for(const frame of [0,2,3,7]){
  const world=E.create(73201,0,"adaptive","lumen"),npc=world.enemies[0],scene=create(canvas,V,{adaptive:false});
  world.enemies=[npc];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(npc,{genome:V.pure(73201,frame,0),x:world.p.x+40,y:world.p.y+12,dir:0,moving:false,altitude:0,waterborne:false,cd:100,skillCD:100,organCD:100,masteryCD:100});
  const draw=t=>{scene.render(world,1+t,E,t);return scene.emitterDiagnostics().find(m=>m.id===npc.id)?.feet;};
  for(let i=0;i<10;i++)draw(i/60);
  const initial=draw(10/60),xy=[npc.x,npc.y];ok(initial?.length>=2,"warden mesh ready");let prev=initial,peak=0,lift=0,support=0,clamps=0,swings=new Set();
  for(let i=11;i<=80;i++){
   E.step(world,{},1/60);
   const f=draw(10/60+world.clock);
   ok(npc.intent==="Hold"&&!npc.moving&&npc.x===xy[0]&&npc.y===xy[1],"warden actually tracks while holding position");
   ok(f?.length===initial.length&&f.every(q=>q.p.every(Number.isFinite)),"warden foot pose finite");
   peak=Math.max(peak,...f.map((q,j)=>Math.hypot(...q.p.map((v,k)=>v-prev[j].p[k]))));
   lift=Math.max(lift,...f.map((q,j)=>q.p[1]-initial[j].p[1]));
   if(f.some(q=>q.stance)){support++;f.forEach((q,j)=>{if(!q.stance&&q.p[1]-initial[j].p[1]>.04)swings.add(j);});}
   clamps+=f.filter(q=>q.clamped).length;prev=f;
  }
  ok(Math.abs(npc.dir)>2.8&&support>20&&swings.size===initial.length&&lift>.08&&lift<.13&&clamps===0,"actual warden turn support and anatomical reach");
  ok(peak<({0:.24,2:.42,3:.33,7:.34}[frame]),"warden turn peak bounded");
  ok(prev.every((q,j)=>Math.abs(q.p[1]-initial[j].p[1])<1e-5),"warden turn settles");
  console.log("Warden pivot",{frame,peak,lift,support,clamps});scene.stop();
 }


 // A six-leg stationary turn can be interrupted by real player locomotion.
 for(const [turn,x,y] of [[2.7,-1,.4],[-2.7,-1,-.4],[2.7,1,0]])for(const stop of [5,12,21]){
  const world=E.create(73201,2),scene=create(canvas,V,{adaptive:false});
  world.p.genome=V.pure(73201,2,0);world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
  const draw=(t,v=t)=>{scene.render(world,1+t,E,v);return scene.emitterDiagnostics().find(m=>m.id===-1).feet;};
  for(let i=0;i<10;i++)draw(i/60);
  let prev=draw(10/60);ok(prev.length===6,"six-leg rig ready");
  world.p.dir=turn;for(let i=1;i<=stop;i++)prev=draw((10+i)/60);
  const start=[world.p.x,world.p.y];let first=0,peak=0,clamps=0;
  for(let i=1;i<=18;i++){
   E.step(world,{x,y},1/60);let t=(10+stop+i)/60,f=draw(t);
   ok(f.length===6&&f.every(q=>q.p.every(Number.isFinite))&&world.p.moving,"real walk and finite interrupted pivot pose");
   const d=Math.max(...f.map((q,j)=>Math.hypot(...q.p.map((v,k)=>v-prev[j].p[k]))));
   if(i===1){first=d;const held=draw(t+.001,t);ok(held.every((q,j)=>Math.hypot(...q.p.map((v,k)=>v-f[j].p[k]))<1e-5),"pivot exit pauses with visual clock");}
   peak=Math.max(peak,d);clamps+=f.filter(q=>q.clamped).length;prev=f;
  }
  ok(Math.hypot(world.p.x-start[0],world.p.y-start[1])>1&&clamps===0,"real walking distance and anatomical reach after pivot");
  if(x<0)ok(first<.27&&peak<.80,"aligned six-leg turn exit reduces first step snap");
  else{const reference={5:[.1503043226,.5209210884],12:[.4187321723,.5440461549],21:[.6911003171,.6911003171]}[stop];ok(Math.abs(first-reference[0])<1e-5&&Math.abs(peak-reference[1])<1e-5,"reversal preserves responsive prior heading");}
  console.log("Interrupted pivot",{turn,x,stop,first,peak,clamps});scene.stop();
 }


 // Residual swing lift must never remove the supporting tripod during pivot-to-walk.
 for(const [walk,stop] of [[0,5],[0,9],[0,12],[0,17],[0,21],[3,17],[3,21],[7,17],[7,21],[15,17],[31,21]]){
  const world=E.create(73201,2),scene=create(canvas,V,{adaptive:false});world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
  const draw=(t=world.clock)=>{scene.render(world,1+t,E,t);return scene.emitterDiagnostics().find(m=>m.id===-1).feet;};
  draw(0);for(let i=0;i<walk;i++){E.step(world,{x:1},1/60);draw();}
  for(let i=0;i<45;i++){E.step(world,{},1/60);draw();}
  let prev=draw();world.p.dir=2.7;for(let i=1;i<=stop;i++){E.step(world,{},1/60);prev=draw();}
  let vertical=0,clamps=0;
  for(let i=1;i<=18;i++){
   E.step(world,{x:-1,y:.4},1/60);const f=draw();
   ok(f.length===6&&f.filter(q=>q.stance).length>=3&&f.every(q=>q.p.every(Number.isFinite)),"pivot exit retains supporting tripod after actual prior travel");
   vertical=Math.max(vertical,...f.map((q,j)=>Math.abs(q.p[1]-prev[j].p[1])));clamps+=f.filter(q=>q.clamped).length;prev=f;
  }
  ok(clamps===0,"pivot exit lift preserves reach");if(walk===0)ok(vertical<.085,"fresh pivot exit vertical snap bounded");
  console.log("Pivot exit tripod",{walk,stop,vertical,clamps});scene.stop();
 }


 // Actual dry walking: head/neck phase must not depend on the age of the world.
 for(const frame of [0,2])for(const mate of [null,1]){
  const trace=age=>{
   const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
   if(mate!==null)world.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,mate,1),.35);
   world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
   Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
   let heads=[],feet=[];
   for(let i=0;i<90;i++){
    if(i)E.step(world,{x:1,y:i>55?.2:0},1/60);
    scene.render(world,1+age+world.clock,E,age+world.clock);
    const m=scene.emitterDiagnostics().find(m=>m.id===-1);
    ok(m&&m.head.every(Number.isFinite)&&m.feet.every(q=>q.p.every(Number.isFinite)),"dry head and foot pose finite");
    heads.push(m.head);feet.push(m.feet);
   }
   scene.stop();return {heads,feet};
  };
  const a=trace(0),b=trace(100),dist=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]));
  const error=Math.max(...a.heads.slice(-30).map((p,i)=>dist(p,b.heads[i+60])));
  ok(error<1e-5,"dry head counter-sway matches travel phase independently of world age");
  // Idle breathing at startup is intentionally age-dependent; compare settled gait.
  ok(a.feet.slice(-30).every((f,i)=>f.length===b.feet[i+60].length&&f.every((q,j)=>dist(q.p,b.feet[i+60][j].p)<1e-5)),"settled gait foot positions preserved across world ages");
  console.log("Dry head phase",{frame,mate,error});
 }


 // The dry stride phase also survives a real queued weapon action during walking.
 for(const frame of [0,2])for(const mate of [null,1]){
  const trace=age=>{
   const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
   if(mate!==null)world.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,mate,1),.35);
   world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
   Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
   let heads=[],active=[],clamps=0;
   for(let i=0;i<110;i++){
    if(i)E.step(world,{x:1},1/60);
    if(i===65)ok(E.queueWeapon(world,world.p.x+150,world.p.y),"actual weapon windup during walking");
    scene.render(world,1+age+world.clock,E,age+world.clock);
    const m=scene.emitterDiagnostics().find(m=>m.id===-1);
    ok(m&&m.head.every(Number.isFinite)&&m.feet.every(q=>q.p.every(Number.isFinite)),"moving attack head and foot pose finite");
    heads.push(m.head);active.push(!!world.p.weaponQueue||world.p.castAnim>0);clamps+=m.feet.filter(q=>q.clamped).length;
   }
   scene.stop();return {heads,active,clamps};
  };
  const a=trace(0),b=trace(100),distance=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]));
  const error=Math.max(...a.heads.map((p,i)=>a.active[i]?distance(p,b.heads[i]):0));
  ok(a.active.filter(Boolean).length===27&&a.active.every((v,i)=>v===b.active[i]),"actual windup and release timing unchanged");
  ok(error<.0025,"dry moving attack retains stride-driven head phase");
  ok(a.clamps===0&&b.clamps===0,"moving attack preserves parent reach count");
  console.log("Dry moving attack phase",{frame,mate,error,clamps:a.clamps});
 }


 // Dry articulated tail uses active locomotion time, not the age of the world.
 for(const [frame,mate,limits,reach] of [[0,null,[.00001,.147,.092],[0,0]],[0,1,[.00001,.141,.092],[0,0]],[2,1,[.00001,.134,.088],[0,0]]]){
  const trace=age=>{
   const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
   if(mate!==null)world.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,mate,1),.35);
   world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
   Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
   let tails=[],clamps=0;
   for(let i=0;i<140;i++){
    if(i)E.step(world,i<95?{x:1,y:i>55?.2:0}:{},1/60);
    let t=age+world.clock;scene.render(world,1+t,E,t);
    const m=scene.emitterDiagnostics().find(m=>m.id===-1),tail=m?.limbs.find(q=>q.kind==="tail");
    ok(tail&&tail.p.every(Number.isFinite)&&m.feet.every(q=>q.p.every(Number.isFinite)),"actual dry tail and feet finite");
    tails.push(tail.p);clamps+=m.feet.filter(q=>q.clamped).length;
    if(i===80){scene.render(world,1+t+.001,E,t);const hold=scene.emitterDiagnostics().find(m=>m.id===-1).limbs.find(q=>q.kind==="tail").p;ok(Math.hypot(...hold.map((v,k)=>v-tail.p[k]))<1e-6,"tail remains fixed while visual clock pauses");}
   }
   scene.stop();return {tails,clamps};
  };
  const a=trace(0),b=trace(100),distance=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]));
  const peak=t=>Math.max(...t.slice(1,95).map((p,i)=>distance(p,t[i]))),stop=t=>Math.max(...t.slice(95).map((p,i)=>distance(p,t[i+94])));
  const error=Math.max(...a.tails.slice(60,95).map((p,i)=>distance(p,b.tails[i+60])));
  ok(error<limits[0],"dry tail world-age deviation reduced");
  // The same mechanical trace at different world ages must have the same envelope. Keep the previous worst-case bounds.
  ok(Math.max(peak(a.tails),peak(b.tails))<limits[1]&&Math.max(stop(a.tails),stop(b.tails))<limits[2],"paired tail travel and stop envelope bounded");
  ok(Math.abs(peak(a.tails)-peak(b.tails))<.00002&&Math.abs(stop(a.tails)-stop(b.tails))<.00002,"tail transition envelope independent of world age");
  ok(a.clamps===reach[0]&&b.clamps===reach[1],"tail coordination preserves actual leg reach counts");
  console.log("Dry tail active-time",{frame,mate,error,peak:peak(a.tails),stop:stop(a.tails),peak100:peak(b.tails),stop100:stop(b.tails),clamps:[a.clamps,b.clamps]});
 }


 // A real queued weapon attack must retain the new tail pose without changing its timing or leg reach.
 for(const [frame,mate,limits,reach] of [[0,null,[.002,.786],[0,0]],[0,1,[.002,.807],[0,0]],[2,1,[.002,.836],[0,0]]]){
  const trace=age=>{
   const world=E.create(73201,frame),scene=create(canvas,V,{adaptive:false});
   if(mate!==null)world.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,mate,1),.35);
   world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
   Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
   let tails=[],active=[],clamps=0;
   for(let i=0;i<130;i++){
    if(i)E.step(world,{x:1,y:0},1/60);
    if(i===65)ok(E.queueWeapon(world,world.p.x+150,world.p.y),"real walking weapon action");
    let t=age+world.clock;scene.render(world,1+t,E,t);
    const m=scene.emitterDiagnostics().find(m=>m.id===-1),tail=m?.limbs.find(q=>q.kind==="tail");
    ok(tail&&tail.p.every(Number.isFinite)&&m.feet.every(q=>q.p.every(Number.isFinite)),"moving attack tail and feet finite");
    tails.push(tail.p);active.push(!!world.p.weaponQueue||world.p.castAnim>0);clamps+=m.feet.filter(q=>q.clamped).length;
   }
   scene.stop();return {tails,active,clamps};
  };
  const a=trace(0),b=trace(100),distance=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]));
  const peak=t=>Math.max(...t.tails.map((p,i)=>i&&t.active[i]?distance(p,t.tails[i-1]):0));
  const error=Math.max(...a.tails.map((p,i)=>a.active[i]?distance(p,b.tails[i]):0));
  ok(a.active.filter(Boolean).length===27&&a.active.every((v,i)=>v===b.active[i]),"weapon timing retained");
  ok(error<limits[0]&&Math.max(peak(a),peak(b))<limits[1],"moving attack tail age deviation and paired peak bounded");
  ok(Math.abs(peak(a)-peak(b))<.0001,"moving attack tail envelope independent of age");
  ok(a.clamps===reach[0]&&b.clamps===reach[1],"moving attack tail preserves reach");
  console.log("Dry tail attack",{frame,mate,error,peak:peak(a),peak100:peak(b),clamps:[a.clamps,b.clamps]});
 }

 // The actor-local phase changes only the dry component; full water and air retain their existing stroke.
 for(const time of [0,1.37,100])for(const kind of ["tail","wing1","fin1","tentacle1"]){
  const joint=create.softJointAngles,actor={motionTime:1.2,moving:true,waterborne:true,altitude:-28};
  const a=joint(kind,actor,time,1,0,null,1,0,1),b=joint(kind,actor,time,1,0,null,1,0,1,.1);
  ok(a.every((v,i)=>Math.abs(v-b[i])<1e-12),"fully wet stroke unaffected by local dry phase");
  actor.waterborne=false;actor.altitude=56;actor.flightActive=true;
  const c=joint(kind,actor,time,1,0,null,1,1,0),d=joint(kind,actor,time,1,0,null,1,1,0,.1);
  ok(c.every((v,i)=>Math.abs(v-d[i])<1e-12),"fully airborne stroke unaffected by local dry phase");
 }

 // Actual land-water-land motion: verify the new dry phase at the shore without altering locomotion.
 for(const [frame,mate,changes,limits,reach] of [[0,null,[13,235],[.394,.475],[0,0]],[0,1,[13,118,127,232],[.340,.429],[0,0]],[2,1,[14,239],[.365,.408],[0,0]]]){
  const trace=age=>{
   const world=E.create(73201,frame,"adaptive","glasswater"),basin=world.region.water,scene=create(canvas,V,{adaptive:false});
   if(mate!==null)world.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,mate,1),.35);
   world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
   Object.assign(world.p,{x:basin.x+basin.radius+30,y:basin.y,dir:Math.PI,altitude:0,moving:false,waterborne:false});
   let rows=[],clamps=0,headPeak=0,footPeak=0,previous=null;
   for(let i=0;i<240;i++){
    if(i)E.step(world,{x:i<115?-1:1},1/60);
    const t=age+world.clock;scene.render(world,1+t,E,t);
    const m=scene.emitterDiagnostics().find(m=>m.id===-1),tail=m?.limbs.find(q=>q.kind==="tail");
    ok(tail&&tail.p.every(Number.isFinite)&&m.feet.every(q=>q.p.every(Number.isFinite)),"shore tail and feet finite");
    const pose=[m.head,...m.feet.map(q=>q.p)];if(previous){const d=pose.map((p,j)=>Math.hypot(...p.map((v,k)=>v-previous[j][k])));headPeak=Math.max(headPeak,d[0]);footPeak=Math.max(footPeak,...d.slice(1));}previous=pose;rows.push({p:tail.p,wet:world.p.waterborne});clamps+=m.feet.filter(q=>q.clamped).length;
    if(i===5||i===30){scene.render(world,1+t+.001,E,t);const hold=scene.emitterDiagnostics().find(m=>m.id===-1).limbs.find(q=>q.kind==="tail").p;ok(Math.hypot(...hold.map((v,k)=>v-tail.p[k]))<1e-6,"shore tail pause invariant");}
   }
   scene.stop();const distance=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]));
   const actual=rows.flatMap((x,i)=>i&&x.wet!==rows[i-1].wet?[i]:[]);
   return {actual,clamps,headPeak,footPeak,peak:Math.max(...rows.map((x,i)=>i?distance(x.p,rows[i-1].p):0)),end:[world.p.x,world.p.y]};
  };
  const a=trace(0),b=trace(100);
  ok(JSON.stringify(a.actual)===JSON.stringify(changes)&&JSON.stringify(b.actual)===JSON.stringify(changes),"actual shoreline crossing sequence retained");
  ok(a.end.every((v,i)=>v===b.end[i])&&a.clamps===reach[0]&&b.clamps===reach[1],"shore travel and leg reach retained");
  ok(a.peak<limits[0]&&b.peak<limits[1],"shore tail worst frame displacement bounded");
  ok(Math.max(a.headPeak,b.headPeak)<.34&&Math.max(a.footPeak,b.footPeak)<.46,"amphibious reversal whole-body head and leg displacement bounded");
  console.log("Tail shoreline",{frame,mate,a,b});
 }
 // A real accepted mutation and a rewind both reinitialize the actor-local phase.
 {
  const world=E.create(73201,0),scene=create(canvas,V,{adaptive:false});
  world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(world.p,{dir:0,moving:false,altitude:0,waterborne:false});
  const render=(scene,t)=>{scene.render(world,t+1,E,t);const tail=scene.emitterDiagnostics().find(m=>m.id===-1)?.limbs.find(q=>q.kind==="tail");ok(tail&&tail.p.every(Number.isFinite),"tail reset pose finite");return tail.p;};
  const fresh=t=>{const s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);const p=render(s,t);s.stop();return p;};
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  render(scene,100);
  for(let i=0;i<60;i++){E.step(world,{},1/60);render(scene,100+world.clock);}
  const t=100+world.clock;
  world.pending={id:-1,genome:V.combine(world.p.genome,V.pure(73202,1,1),.35)};
  ok(E.decide(world,true),"real accepted tail mutation");
  ok(distance(render(scene,t),fresh(t))<1e-6,"mutation resets tail epoch to fresh render");
  for(let i=0;i<30;i++){E.step(world,{},1/60);render(scene,100+world.clock);}
  const rewind=t+.1,p=render(scene,rewind);
  ok(distance(p,fresh(rewind))<1e-6,"rewind resets tail epoch");
  ok(distance(p,render(scene,rewind))<1e-6,"rewound tail pose stable while paused");
  scene.stop();
 }


 // A visual turn already in progress must not survive a genome change or a discontinuous position reset.
 {
  const bearing=m=>Math.atan2(m.head[2]-m.core[2],m.head[0]-m.core[0]),angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  for(const mode of ["mutation","teleport","rewind","attack","ordinary"]){
   const world=E.create(73201,0,"adaptive","glasswater"),basin=world.region.water,scene=create(canvas,V,{adaptive:false});
   world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
   Object.assign(world.p,{x:basin.x+20,y:basin.y,dir:0,altitude:-12,moving:false,waterborne:true});
   let t=0;scene.render(world,1,E,0);
   for(let i=1;i<80;i++){E.step(world,i<30?{x:1,dive:true}:{x:-1,dive:true},1/60);t=world.clock;scene.render(world,1+t,E,t);if(i>=30&&angle(world.p.dir,0)>.1)break;}
   const pose=scene.emitterDiagnostics().find(m=>m.id===-1),before=angle(bearing(pose),world.p.dir);
   ok(before>2.8,"actual underwater reversal has a pending visual turn");
   if(mode==="mutation"){world.pending={id:-1,genome:V.combine(world.p.genome,V.pure(73202,1,1),.35)};ok(E.decide(world,true),"accepted mutation during visual turn");}
   if(mode==="teleport")world.p.x+=80;
   if(mode==="rewind")t-=.1;
   if(mode==="attack")ok(E.queueWeapon(world,world.p.x-100,world.p.y),"actual attack during visual turn");
   scene.render(world,1+t+.001,E,t);const p=scene.emitterDiagnostics().find(m=>m.id===-1);
   const fresh=create(canvas,V,{adaptive:false});fresh.setQualityProfile(0);fresh.render(world,1+t,E,t);const q=fresh.emitterDiagnostics().find(m=>m.id===-1),error=angle(bearing(p),bearing(q));
   ok(Number.isFinite(error)&&(mode==="ordinary"?error>2.8:error<.025),"heading discontinuity resets but a paused ordinary turn is retained");
   if(mode==="ordinary")ok(angle(bearing(p),bearing(pose))<.00001,"paused heading unchanged without reset");
   console.log("Amphibious heading reset",{mode,error});
   fresh.stop();scene.stop();
  }
 }

 // Bank the submerged legged body in the direction of the actual visual turn, not input yaw.
 for(const [frame,mate] of [[0,null],[0,1],[2,1]]){
  const world=E.create(73201,frame,"adaptive","glasswater"),basin=world.region.water,scene=create(canvas,V,{adaptive:false});
  if(mate!==null)world.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,mate,1),.35);
  world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
  Object.assign(world.p,{x:basin.x,y:basin.y,dir:0,altitude:-12,moving:false,waterborne:true});
  let banks=[];
  for(let i=0;i<190;i++){
   if(i)E.step(world,{x:i<30?1:i<75?-1:i<120?1:i<165?-1:0,y:i>165?.3:0,dive:true},1/60);
   let t=world.clock;scene.render(world,1+t,E,t);
   const m=scene.emitterDiagnostics().find(m=>m.id===-1);
   ok(world.p.waterborne&&Number.isFinite(m.turnBank)&&Math.abs(m.turnBank)<=.06000001,"submerged turn bank finite and bounded");
   ok(m.feet.every(q=>!q.clamped&&q.p.every(Number.isFinite)),"submerged turn bank preserves leg reach");
   if(i)ok(Math.abs(m.turnBank-banks.at(-1))<.017,"continuous submerged bank");
   banks.push(m.turnBank);
   if(i===48){scene.render(world,1+t+.001,E,t);const p=scene.emitterDiagnostics().find(m=>m.id===-1);ok(p.turnBank===m.turnBank&&p.head.every((v,k)=>Math.abs(v-m.head[k])<1e-6),"paused bank stable");}
  }
  ok(banks[0]===0&&Math.min(...banks)<-.04&&Math.max(...banks)>.04,"bank responds to both turn directions");
  const t=world.clock;world.pending={id:-1,genome:V.combine(world.p.genome,V.pure(73203,3,2),.35)};
  ok(E.decide(world,true),"actual mutation during bank");scene.render(world,1+t+.001,E,t);
  ok(scene.emitterDiagnostics().find(m=>m.id===-1).turnBank===0,"mutation clears bank cache");
  scene.stop();
 }

 // Vertical discontinuities reset visual yaw, bank and foot continuity; ordinary depth changes do not.
 {
  const bearing=m=>Math.atan2(m.head[2]-m.core[2],m.head[0]-m.core[0]),angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  for(const delta of [-56,56,2,45,46]){
   const world=E.create(73201,0,"adaptive","glasswater"),basin=world.region.water,scene=create(canvas,V,{adaptive:false});
   world.enemies=[];world.reviewHideWeapon=true;scene.setQualityProfile(0);
   Object.assign(world.p,{x:basin.x,y:basin.y,dir:0,altitude:-12,moving:false,waterborne:true});
   let t=0;scene.render(world,1,E,0);
   for(let i=1;i<80;i++){E.step(world,i<30?{x:1,dive:true}:{x:-1,dive:true},1/60);t=world.clock;scene.render(world,1+t,E,t);if(i>=30&&angle(world.p.dir,0)>.1)break;}
   for(let i=0;i<5;i++){E.step(world,{x:-1,dive:true},1/60);t=world.clock;scene.render(world,1+t,E,t);}
   const before=scene.emitterDiagnostics().find(m=>m.id===-1);
   ok(Math.abs(before.turnBank)>.02,"actual underwater turn with nonzero bank");
   world.p.altitude+=delta;
   scene.render(world,1+t+.001,E,t);const pose=scene.emitterDiagnostics().find(m=>m.id===-1);
   const fresh=create(canvas,V,{adaptive:false});fresh.setQualityProfile(0);fresh.render(world,1+t,E,t);const expected=fresh.emitterDiagnostics().find(m=>m.id===-1),error=angle(bearing(pose),bearing(expected));
   ok(pose.feet.every(q=>q.p.every(Number.isFinite)&&!q.clamped),"depth discontinuity finite leg pose");
   if(Math.abs(delta)>45)ok(pose.turnBank===0&&error<.025,"vertical jump clears heading and bank");
   else ok(pose.turnBank===before.turnBank&&error>2,"small paused depth change retains heading continuity");
   fresh.stop();scene.stop();
  }
 }

 
 // Inspect uploaded blade and pike prism geometry, including concave cap triangulation.
 {
 const pack=V.packGPU, totals={fixtures:0,parts:0,triangles:0,badCaps:0,badSides:0,badArea:0};
 for(const seed of [1,42,73201])for(const family of [0,2])for(const weapon of ["blade","pike"]){
  const world=E.create(seed,family,"adaptive","lumen"),index=world.p.weapons.findIndex(w=>w.id===weapon);
  if(index<0||!E.switchWeapon(world,index)&&world.p.equipped!==index)throw Error("weapon not equipped");
  let seen=0;
  V.packGPU=function(parts){
   if(Array.isArray(parts))for(const part of parts){
    const a=part.vertices;if(!a?.length)continue;
    const h=Math.abs(a[1]),n=weapon==="pike"&&Math.abs(h-.06)<1e-6?4:weapon==="blade"&&Math.abs(h-.045)<1e-6?5:weapon==="blade"&&Math.abs(h-.055)<1e-6?3:0;
    if(!n||a.length/6!==6*n||!Array.from({length:a.length/6},(_,i)=>Math.abs(Math.abs(a[i*6+1])-h)<1e-6).every(Boolean))continue;
    seen++;totals.parts++;
    const get=i=>Array.from(a.subarray(i*6,i*6+6)),outline=Array.from({length:n},(_,i)=>get(i));
    const area=outline.reduce((sum,A,i)=>{let B=outline[(i+1)%n];return sum+A[0]*B[2]-A[2]*B[0]},0)/2;
    let bottom=0,top=0;
    for(let i=0;i<part.indices.length;i+=3){
     const [A,B,C]=Array.from(part.indices.slice(i,i+3),get),u=B.slice(0,3).map((v,k)=>v-A[k]),v=C.slice(0,3).map((v,k)=>v-A[k]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...cross);
     totals.triangles++;
     if(Math.abs(A[1]-B[1])<1e-6&&Math.abs(A[1]-C[1])<1e-6){
      const sign=Math.sign(A[1]);if(sign*cross[1]<=1e-8||[A,B,C].some(q=>sign*q[4]<.99))totals.badCaps++;
      if(sign<0)bottom+=Math.abs(cross[1])*.5;else top+=Math.abs(cross[1])*.5;
     }else{
      const on=(q,p)=>Math.hypot(q[0]-p[0],q[2]-p[2])<1e-6;
      const edge=outline.findIndex((p,k)=>[A,B,C].every(q=>on(q,p)||on(q,outline[(k+1)%n])));
      if(edge<0)throw Error("unknown weapon side");
      const P=outline[edge],Q=outline[(edge+1)%n],out=[Q[2]-P[2],0,P[0]-Q[0]],dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0);
      if(len<=1e-8||dot(cross,out)<=1e-8||[A,B,C].some(q=>dot(q.slice(3),out)<=0))totals.badSides++;
     }
    }
    if(Math.abs(bottom-Math.abs(area))>1e-6||Math.abs(top-Math.abs(area))>1e-6)totals.badArea++;
   }
   return pack.call(V,parts);
  };
  const scene=create(canvas,V,{adaptive:false});
  try{scene.render(world,1,E,0);}finally{scene.stop();V.packGPU=pack;}
  ok(seen===(weapon==="blade"?2:1),"expected weapon prism parts "+weapon);totals.fixtures++;
 }
 ok(totals.parts===18&&totals.triangles===216&&totals.badCaps===0&&totals.badSides===0&&totals.badArea===0,"weapon prism winding and cap coverage "+JSON.stringify(totals));
 console.log("Weapon prism audit",totals);
 }

 // Verify the real cached weapon upload includes all six grip ribs/collars for each weapon, independent of mount.
 {
  const pack=V.packGPU,expected=[[-.265,.024],[-.170,.024],[-.075,.024],[.020,.024],[.155,.052],[.205,.042]];
  for(const seed of [42,73201])for(const family of [0,2])for(const id of ["blade","pike","bow","focus"]){
   const world=E.create(seed,family,"adaptive","lumen"),index=world.p.weapons.findIndex(w=>w.id===id);
   if(index<0||!E.switchWeapon(world,index)&&world.p.equipped!==index)throw Error("weapon not equipped "+id);
   let uploaded=0;
   V.packGPU=function(parts){
    if(Array.isArray(parts)){
     const bounds=p=>{const a=p.vertices;if(!a?.length)return null;let lo=Infinity,hi=-Infinity,r=0;for(let i=0;i<a.length;i+=6){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i]);r=Math.max(r,Math.hypot(a[i+1],a[i+2]));}return [lo,hi,r];};
     const bs=parts.map(bounds);
     if(bs.some(b=>b&&Math.abs(b[0]+.42)<1e-5&&Math.abs(b[1]-.26)<1e-5&&b[2]<.10)){
      uploaded++;
      for(const [center,width] of expected)ok(bs.filter(b=>b&&Math.abs(b[0]-(center-width/2))<1e-5&&Math.abs(b[1]-(center+width/2))<1e-5&&b[2]>.09&&b[2]<.13).length===1,"weapon grip fitting "+id+" "+center);
     }
    }
    return pack.call(V,parts);
   };
   const scene=create(canvas,V,{adaptive:false});
   try{scene.render(world,1,E,0);scene.render(world,1.01,E,0);}finally{scene.stop();V.packGPU=pack;}
   ok(uploaded===1,"weapon detail uses cached upload "+id);
  }
 }

 // Both real terrain render paths must use identical deterministic strata, with upward faces above ground and outside water/cover.
 {
  const pack=V.packGPU,journey=fs.readFileSync(path.join(__dirname,"../src/journey.js"),"utf8"),excerpt=journey.slice(journey.indexOf("function createTerrain(reg,"),journey.indexOf("// The physical Source field"));
  for(const region of ["lumen","glasswater","stilldunes"])for(const seed of [1,42,73201]){
   const world=E.create(seed,0,"adaptive",region),reg=world.region,before=JSON.stringify(reg),patches=create.terrainGroundPatches(reg);
   ok(patches.length>10&&patches.length<=70&&JSON.stringify(patches)===JSON.stringify(create.terrainGroundPatches(reg))&&JSON.stringify(reg)===before,"deterministic nonmutating regional strata");
   let submitted=[],shapes=[],poly=[];
   const ctx=new Proxy({}, {get(o,k){if(k==="createLinearGradient")return()=>({addColorStop(){}});if(k==="beginPath")return()=>{poly=[]};if(k==="moveTo"||k==="lineTo")return(...a)=>poly.push(a);if(k==="fill")return()=>{if(poly.length===9)shapes.push({points:poly.slice(),color:o.fillStyle,alpha:o.globalAlpha})};return o[k]??(()=>{});},set(o,k,v){o[k]=v;return true;}});
   const make=new Function("document","E","rng","circle","line","glow","globalThis",excerpt+"\nreturn createTerrain")({createElement:()=>({getContext:()=>ctx})},E,()=>()=>.5,()=>{},()=>{},()=>{},{createDNAGPUScene:create});make(reg);
   V.packGPU=function(parts){
    if(Array.isArray(parts))for(const p of parts){const a=p.vertices;if(!a?.length||a.length!==162||![-.050,-.046].some(y=>Math.abs(a[1]-y)<1e-6)||!Array.from({length:27},(_,i)=>Math.abs(a[i*6+1]-a[1])<1e-6).every(Boolean))continue;
     const points=[];for(let i=0;i<p.indices.length;i+=3){const [A,B,C]=Array.from(p.indices.slice(i,i+3),k=>Array.from(a.slice(k*6,k*6+6)));const area=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);ok(area>1e-9&&[A,B,C].every(q=>q[4]>.99),"strata upward face");points.push([C[0]*28,C[2]*28]);}
     submitted.push(points);
    }return pack.call(V,parts);
   };
   const scene=create(canvas,V,{adaptive:false});try{scene.render(world,1,E,0);scene.render(world,1.01,E,0);}finally{scene.stop();V.packGPU=pack;}
   ok(shapes.length===patches.length*2&&submitted.length===shapes.length,"shared strata count and GPU cache");
   for(const [i,p] of patches.entries())for(const [k,ring] of [p.outer,p.inner].entries()){
    const a=shapes[i*2+k],match=submitted.findIndex(b=>b.length===9&&b.every((v,j)=>Math.hypot(v[0]-ring[j][0],v[1]-ring[j][1])<.001));
    ok(JSON.stringify(a.points)===JSON.stringify(ring)&&a.color===p.color&&a.alpha===(k===0?.22:.18)&&match>=0,"2D/3D strata correspondence");
    submitted.splice(match,1);
    ok(ring.every(v=>v[0]>0&&v[0]<1440&&v[1]>0&&v[1]<920&&(!reg.water||Math.hypot(v[0]-reg.water.x,v[1]-reg.water.y)>reg.water.radius)&&reg.obstacles.every(o=>Math.hypot(v[0]-o.x,v[1]-o.y)>o.r)),"strata clear of water and cover");
   }
  }
 }
 // Inspect actual terrain mesh submitted to the packing path, not synthetic quads.
 const packRoute=V.packGPU;let routeTriangles=0;
 try{
  for(const region of ["lumen","glasswater","stilldunes"])for(const seed of [1,42,99,73201,8192,2026,65535,999999]){
   let triangles=0;
   V.packGPU=function(parts){
    if(Array.isArray(parts))for(const part of parts){
     const a=part.vertices;
     if(!a?.length||![-.033,-.026,-.019].some(y=>Math.abs(a[1]-y)<1e-6)||!Array.from({length:a.length/6},(_,i)=>Math.abs(a[i*6+1]-a[1])<1e-6).every(Boolean))continue;
     for(let i=0;i<part.indices.length;i+=3){
      const [A,B,C]=Array.from(part.indices.slice(i,i+3),k=>[a[k*6],a[k*6+1],a[k*6+2],a[k*6+4]]);
      const area=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);
      if(!(area>1e-9&&A[3]>.99&&B[3]>.99&&C[3]>.99))throw Error("terrain route upward winding "+region+" "+seed+" area "+area);
      triangles++;
     }
    }
    return packRoute.call(V,parts);
   };
   const scene=create(canvas,V,{adaptive:false});
   try{scene.render(E.create(seed,0,"adaptive",region),1,E,0);}finally{scene.stop();V.packGPU=packRoute;}
   ok(triangles>0,"terrain route emitted "+region+" "+seed);routeTriangles+=triangles;
  }
 }finally{V.packGPU=packRoute;}
 console.log("Terrain route audit",{fixtures:24,triangles:routeTriangles});

 // Exercise all region terrain generators, not just the default Lumen.
 for(const region of ["lumen","glasswater","stilldunes"]){
  const world=E.create(73201,0,"adaptive",region);
  G.render(world,10,E,0);
  const stats=G.stats();
  ok(world.region.id===region&&stats.terrainChunks>0&&stats.sceneryChunks===16&&stats.draws>0,"terrain scene "+region);
 }
 G.stop();ok(!G.available(),"dispose");
 // Capture actual submitted ring vertices and dynamic light uniforms from the renderer.
 for(const alt of [-28,0,56]){
  const testWorld=E.create(73201,0,"adaptive",alt<0?"glasswater":"lumen"),contactScene=create(canvas,V,{adaptive:false});contactScene.setQualityProfile(1);
  for(let i=0;i<4;i++)contactScene.render(testWorld,1+i/60,E,0);
  const f={x:testWorld.p.x,y:testWorld.p.y,altitude:alt,kind:"impact",life:.2,max:.32,r:18,channel:"impact",precise:true,contact:{x:testWorld.p.x+28,y:testWorld.p.y+14,altitude:alt}};
  testWorld.effects=[f];contactLights=null;contactVertices=[];captureContact=true;contactScene.render(testWorld,1.1,E,.1);captureContact=false;
  const expected=[f.contact.x/28,alt/28+.86,f.contact.y/28],near=(a,b)=>Math.abs(a-b)<.02;
  ok(contactLights&&expected.every((v,i)=>near(v,contactLights[i])),"dynamic light anchored to contact in all media");
  ok(contactVertices.length===144,"contact ring geometry count unchanged");
  const center=Array.from({length:3},(_,k)=>(Math.max(...contactVertices.map(v=>v[k]))+Math.min(...contactVertices.map(v=>v[k])))/2);
  ok(near(center[0],expected[0])&&near(center[1],expected[1]-.2)&&near(center[2],expected[2]),"submitted ring centered on contact");
  contactScene.stop();
 }
 return {assertions:n,totals,first,after,draws,uploads};
}
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')());console.log(checkGPU(V,E,require('../src/gpu-scene.js')));


 // The release-contact correction must stay bounded even at an antipodal target.
 {
  const assert=require('node:assert/strict'),turnDirection=require('../src/gpu-scene.js').boundedContactDirection;
  const unit=v=>v.map(x=>x/Math.hypot(...v)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(unit(a),unit(b)))));
  let fixtures=0;
  for(const a of [[1,0,0],[0,1,0],[0,0,1],[1,2,3],[-2,1,-4]])for(const eps of [0,1e-9,1e-7,1e-5,.001,.1,1,2])for(const cap of [0,.02,.2,.8,Math.PI]){
   const b=unit(a.map((x,i)=>-x+(i===0?eps:i===1?eps*.37:0))),u=unit(a),v=turnDirection(a,b,cap),target=angle(u,b);
   assert(v.every(Number.isFinite));assert(Math.abs(Math.hypot(...v)-1)<1e-12);assert(Math.abs(angle(u,v)-Math.min(cap,target))<1e-6);assert(angle(v,b)<=target+1e-7);assert(Math.abs(angle(v,b)-Math.max(0,target-cap))<1e-6);fixtures++;
  }
  assert.equal(fixtures,200);assert.deepEqual(turnDirection([0,0,0],[1,0,0],.2),[1,0,0]);assert.deepEqual(turnDirection([1,0,0],[0,0,0],.2),[1,0,0]);assert.deepEqual(turnDirection([1,0,0],[-1,0,0],0),[1,0,0]);
  console.log('Bounded release contact turn',{fixtures});
 }
