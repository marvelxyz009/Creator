(function(global){'use strict';const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),soft=true,gl=null,$=()=>null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,pi=Math.PI,rad=a=>a*pi/180;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>mul(a,1/(len(a)||1));
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mm(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function translate(x,y,z){let a=I();a[12]=x;a[13]=y;a[14]=z;return a}
function rx(t){let a=I(),c=Math.cos(t),s=Math.sin(t);a[5]=c;a[6]=s;a[9]=-s;a[10]=c;return a}function ry(t){let a=I(),c=Math.cos(t),s=Math.sin(t);a[0]=c;a[2]=-s;a[8]=s;a[10]=c;return a}function rz(t){let a=I(),c=Math.cos(t),s=Math.sin(t);a[0]=c;a[1]=s;a[4]=-s;a[5]=c;return a}function scale(x,y,z){let a=I();a[0]=x;a[5]=y;a[10]=z;return a}
function perspective(f,a,n,fz){let t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fz+n)/(n-fz),-1,0,0,2*fz*n/(n-fz),0])}function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1])}function look(e,c,u=[0,1,0]){let z=norm(sub(e,c)),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}
function color(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>Math.pow(v,2.2))}
function prng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function shader(kind,src){let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}function program(v,f){let p=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,v),fs=shader(gl.FRAGMENT_SHADER,f);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const vertex=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;uniform mat4 uModel,uVP,uLight;out vec3 vWorld,vNormal,vLocal;out vec4 vShadow;void main(){vec4 p=uModel*vec4(aPos,1.);vWorld=p.xyz;vNormal=normalize(transpose(inverse(mat3(uModel)))*aNormal);vLocal=aPos;vShadow=uLight*p;gl_Position=uVP*p;}`;
const fragment=`#version 300 es
precision highp float;in vec3 vWorld,vNormal,vLocal;in vec4 vShadow;out vec4 frag;uniform vec3 uColor,uEye,uEmit;uniform float uRough,uMetal,uGlow,uPattern,uFloor,uTime;uniform sampler2D uShadow;const vec3 key=normalize(vec3(4.,7.,4.));
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float shad(vec3 n){vec3 q=vShadow.xyz/vShadow.w*.5+.5;if(q.z>1.||q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float bias=max(.00065,.002*(1.-max(dot(n,key),0.)));float s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float d=texture(uShadow,q.xy+vec2(x,y)/1024.*1.5).r;s+=step(q.z-bias,d);}return .40+.60*s/9.;}
vec3 tone(vec3 x){x=max(x,vec3(0.));x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
void main(){vec3 N=normalize(vNormal),V=normalize(uEye-vWorld);float shadow=shad(N);if(uFloor>.5){float r=length(vWorld.xz);float fade=exp(-r*r*.10);vec3 base=mix(vec3(.008,.018,.023),vec3(.034,.065,.061),fade);float line=1.-smoothstep(.012,.034,abs(fract(r/.85+.5)-.5)*.85);float grid=1.-smoothstep(.012,.032,min(abs(fract(vWorld.x/.5+.5)-.5),abs(fract(vWorld.z/.5+.5)-.5))*.5);base+=vec3(.018,.042,.037)*line*exp(-r*.35)+vec3(.005,.011,.011)*grid*fade;float contact=shadow;frag=vec4(tone(base*contact),1.);return;}
float NoL=max(dot(N,key),0.);vec3 fill=normalize(vec3(-5.,3.,-4.));vec3 rim=normalize(vec3(-3.,2.,5.));float NoV=max(dot(N,V),0.);float f=pow(1.-NoV,3.);float n=noise(vLocal*17.)*.55+noise(vLocal*53.)*.45;float veins=sin(vLocal.x*9.+vLocal.y*7.+noise(vLocal*6.)*3.);float grain=1.+(n-.5)*(.20+uPattern*.21)+veins*.05*uPattern;vec3 al=uColor*grain;float halfSpec=pow(max(dot(N,normalize(key+V)),0.),mix(95.,10.,uRough));float s2=pow(max(dot(N,normalize(fill+V)),0.),mix(100.,15.,uRough));vec3 F0=mix(vec3(.052),al,uMetal*.74);vec3 c=al*(.13+vec3(.99,.91,.79)*NoL*1.08*shadow+vec3(.28,.53,.65)*max(dot(N,fill),0.)*.75)*(1.-.16*f)+F0*(halfSpec*1.9*shadow+s2*.6)+vec3(.15,.39,.32)*max(dot(N,rim),0.)*f*.57; c+=uEmit*uGlow*(1.0+.12*sin(uTime*2.7+vLocal.x*2.));c+=uEmit*uGlow*f*.16;frag=vec4(tone(c),1.);}`;
let depthP,mainP,U,D,depthTex,fb; if(!soft){depthP=program(`#version 300 es
layout(location=0) in vec3 aPos;uniform mat4 uModel,uLight;void main(){gl_Position=uLight*uModel*vec4(aPos,1.);}`,`#version 300 es
precision mediump float;void main(){}`);mainP=program(vertex,fragment);
const uniforms=(p,names)=>Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]));U=uniforms(mainP,['uModel','uVP','uLight','uColor','uEye','uEmit','uRough','uMetal','uGlow','uPattern','uFloor','uTime','uShadow']),D=uniforms(depthP,['uModel','uLight']);
depthTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,depthTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1024,1024,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depthTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
const palettes=[{name:'Nacre / Verdigris',skin:'#3a5552',shell:'#c7c0a7',dark:'#162b30',edge:'#b5a27c',glow:'#54e6be',accent:'#b2f4d8'},{name:'Obsidian / Ember',skin:'#312c39',shell:'#685c70',dark:'#171523',edge:'#b49c80',glow:'#ff8055',accent:'#ffcf8b'},{name:'Jade / Aurum',skin:'#224238',shell:'#76a991',dark:'#152c29',edge:'#d6b57f',glow:'#f8d88c',accent:'#f6f4ba'},{name:'Lapis / Moon',skin:'#253750',shell:'#a8bdd7',dark:'#171e36',edge:'#667fa5',glow:'#72c5ff',accent:'#d4edff'},{name:'Rose / Mycelia',skin:'#4c333f',shell:'#d1a7b2',dark:'#271d2b',edge:'#98737b',glow:'#ff97ba',accent:'#ffe1cd'},{name:'Ash / Spectral',skin:'#28373e',shell:'#b7c4c9',dark:'#1a252d',edge:'#768b99',glow:'#bc9cfd',accent:'#efe0ff'}];
let fusion=null,lineage=null,bodyPath=null,anatomy=null,previewing=false;let family=0,palette=0,seed=73201,genes=[58,56,45,66,34,47,56],motion='idle',auto=false,az=0.89,el=.29,dist=6.8,scene=[],triangles=0,dirty=true,root=I(),rig={},rng=prng(seed),batch=null,phaseTime=performance.now(),lastFrame=performance.now();const names=['Energy','Form','Time','Stability','Mutation','Relation','Memory'];const labels=['Lõi phát sáng','Tỷ lệ cơ thể','Hình thái động','Giáp và kết cấu','Sừng / vây phân nhánh','Liên kết / gân sáng','Vân bề mặt'];
function blendHex(a,b,t){let v=[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)));return '#'+v.map(n=>n.toString(16).padStart(2,'0')).join('')}
const traitKeys=['legs','fin','shell','tail','jaw','claw','spread','elongation','crest','bend'];
const archetypes=[
 {legs:4,fin:.08,shell:.39,tail:.78,jaw:.86,claw:.20,spread:.25,elongation:.38,crest:.67,bend:.12},
 {legs:0,fin:.93,shell:.25,tail:.94,jaw:.50,claw:.10,spread:.46,elongation:.96,crest:.87,bend:.90},
 {legs:6,fin:.13,shell:.96,tail:.16,jaw:.18,claw:.95,spread:.91,elongation:.18,crest:.49,bend:.24}
];

// Stable frame IDs are the persistence contract. Numeric indices are only a legacy adapter.
const frameIds=['vesper','nacre','aegis','aural','zephyr','abyssal','mycel','lithos','veil','cephal','flux','chorus'];
const frameNames=['Vesper','Nacre','Aegis','Aural','Zephyr','Abyssal','Mycel','Lithos','Veil','Cephal','Flux','Chorus'];
const extraKeys=['wing','tentacle','branch','cluster','mineral'];
// A curated body spine and locomotion vocabulary, not recipes for parent pairs.
// Values: legs, fin, shell, tail, jaw, claw, spread, elongation, crest, bend; then expression traits.
const profiles=[
 ['upright', [2,.08,.54,.12,.22,.56,.43,.32,.60,.25], [.04,.06,.02,.03,.15], [[-.04,1.02,0,.10,.13],[0,1.25,0,.31,.22],[0,1.55,0,.25,.20],[.01,1.94,0,.39,.30],[.09,2.22,0,.31,.23],[.16,2.35,0,.13,.14],[.19,2.55,0,.23,.22],[.25,2.77,0,.18,.16],[.29,2.87,0,.01,.01]]],
 ['winged', [2,.48,.38,.56,.72,.44,.44,.46,.64,.22], [.97,.02,.03,.01,.08], [[-1.25,1.18,0,.02,.02],[-.93,1.31,0,.20,.19],[-.48,1.45,0,.38,.36],[.04,1.62,0,.46,.40],[.45,1.82,0,.35,.36],[.76,2.12,0,.19,.21],[1.04,2.24,0,.24,.23],[1.35,2.15,0,.10,.095],[1.54,2.12,0,.01,.01]]],
 ['swimmer', [0,.96,.45,.96,.63,.14,.54,.72,.48,.65], [.07,.12,.01,.02,.14], [[-1.68,1.10,-.18,.02,.025],[-1.26,1.29,-.08,.16,.18],[-.86,1.39,0,.25,.28],[-.36,1.55,0,.43,.48],[.24,1.60,0,.52,.52],[.81,1.56,0,.42,.38],[1.27,1.52,0,.22,.20],[1.66,1.51,0,.01,.02]]],
 ['rooted', [4,.13,.48,.24,.15,.36,.76,.26,.82,.52], [.10,.18,.96,.12,.12], [[-.28,.40,0,.17,.18],[-.17,.68,0,.35,.28],[-.09,1.08,0,.28,.26],[0,1.52,0,.38,.33],[.08,1.98,0,.29,.26],[.17,2.27,0,.38,.28],[.18,2.49,0,.13,.12],[.18,2.61,0,.01,.01]]],
 ['upright', [2,.05,.96,.10,.15,.70,.83,.24,.42,.08], [.01,.03,.08,.08,.98], [[-.07,.88,0,.12,.15],[-.04,1.21,0,.41,.33],[0,1.47,0,.36,.29],[.03,1.84,0,.60,.39],[.09,2.19,0,.51,.34],[.15,2.43,0,.21,.18],[.19,2.68,0,.29,.23],[.22,2.88,0,.01,.01]]],
 ['hover', [0,.35,.25,.66,.05,.05,.30,.48,.82,.76], [.32,.67,.02,.08,.34], [[-.66,.57,0,.01,.01],[-.49,.83,0,.15,.18],[-.32,1.18,0,.27,.29],[-.13,1.66,0,.47,.42],[.09,2.04,0,.41,.38],[.24,2.31,0,.23,.23],[.35,2.52,0,.02,.02]]],
 ['radial', [0,.50,.55,.10,.17,.22,.87,.15,.48,.83], [.04,.98,.08,.03,.11], [[-.38,.90,0,.02,.02],[-.31,1.17,0,.35,.25],[-.24,1.48,0,.56,.41],[-.08,1.82,0,.63,.48],[.13,2.13,0,.46,.38],[.37,2.30,0,.21,.20],[.45,2.41,0,.01,.01]]],
 ['amorphous', [0,.12,.15,.41,.08,.04,.94,.15,.12,.92], [.02,.34,.10,.18,.09], [[-1.10,.54,0,.01,.01],[-.82,.57,0,.46,.42],[-.36,.65,0,.78,.65],[.22,.74,0,.81,.73],[.69,.70,0,.54,.59],[1.04,.56,0,.14,.18],[1.18,.55,0,.01,.01]]],
 ['colonial', [0,.31,.62,.14,.08,.15,.72,.24,.64,.42], [.09,.23,.12,.98,.58], [[-.64,1.19,0,.01,.01],[-.44,1.39,0,.21,.24],[-.08,1.65,0,.47,.45],[.25,1.85,0,.38,.34],[.55,2.03,0,.17,.19],[.66,2.16,0,.01,.01]]]
];
const frameIndex=id=>frameIds.indexOf(id);
const frameInfo=frameIds.map((id,i)=>({id,name:frameNames[i],index:i,locomotion:i<3?['ground','swimmer','ground'][i]:profiles[i-3][0],anchors:i<3?['spine','hip','dorsal','head','tail']:['spine','core','dorsal','head','appendages']}));
for(let i=0;i<3;i++)extraKeys.forEach(k=>archetypes[i][k]=0);
for(const [,values,extra] of profiles)archetypes.push(Object.fromEntries([...traitKeys,...extraKeys].map((k,i)=>[k,[...values,...extra][i]])));
traitKeys.push(...extraKeys);
function frameOf(g){let i=frameIndex(g.frameId);if(i>=0)return i;return Number.isInteger(g.family)&&g.family>=0&&g.family<frameIds.length?g.family:0;}
function ancestryOf(g){let raw=g.lineage?.ancestry,values=frameIds.map((id,i)=>Number(Array.isArray(raw)?raw[i]:raw?.[id])||0),sum=values.reduce((a,b)=>a+Math.max(0,b),0);return sum>0?values.map(v=>Math.max(0,v)/sum):frameIds.map((_,i)=>+(i===frameOf(g)));}
function migrated(g){let f=frameOf(g),l=g.lineage?clone(g.lineage):null;let out={schemaVersion:2,frameId:frameIds[f],family:f,seed:g.seed>>>0,palette:clamp(Math.round(g.palette||0),0,palettes.length-1),genes:g.genes.map(v=>clamp(Number(v)||0,0,100))};if(l){l.ancestry=Object.fromEntries(frameIds.map((k,i)=>[k,ancestryOf(g)[i]]));l.morph={...archetypes[f],...l.morph};out.lineage=l;}return out;}
// Primitives are the existing swept surfaces, fitted plates, and material system.
function limb(g,p,points,r,claw=0){rig[g]={pivot:p,side:p[2]<0?-1:1,front:p[0]>.0,idx:Object.keys(rig).length%4,...((g.startsWith('arm')||g.startsWith('leg'))?{joints:[points[0],points[2],points[3]]}: {})};// Ease the pure Mycel thigh sweep into the knee without moving any rig joints.
const skinPath=family===6&&!isHybrid()&&g.startsWith('leg')?points.map((q,i)=>i===1?add(mul(q,.60),mul(add(points[0],mul(sub(points[2],points[0]),.45)),.40)):q):points;
// Distinct pure-frame upper limbs: preserve shoulder and hand attachment radii and all joints.
const armProfile=g.startsWith('arm')&&!isHybrid()&&({3:{rad:[1,.84,.79,1,1],depth:[1,.88,.86,1,1],guard:[.77,.83]},6:{rad:[1,1.09,1.12,1,1],depth:[1,.92,1.15,1,1],guard:[1.05,.92]},7:{rad:[1,1.20,1.26,1,1],depth:[1,1.17,1.24,1,1],guard:[1.28,1.23]}})[family];
// Distinguish load-bearing thighs and knees without changing planted ankle/toe radii or joint positions.
const legProfile=g.startsWith('leg')&&!isHybrid()&&({3:{rad:[1,.82,.88,1,1],depth:[1,.86,.90,1,1],guard:[.82,.86]},6:{rad:[1,1.09,1.05,1,1],depth:[1,1.02,1.08,1,1],guard:[.65,.70]},7:{rad:[1,1.10,1.10,1,1],depth:[1,1.10,1.10,1,1],guard:[1.18,1.17]}})[family];
const limbProfile=armProfile||legProfile;
tube(skinPath.map((q,i)=>P(...q,r*[.78,1,.76,.47,.17][Math.min(i,4)]*(family===6&&!isHybrid()&&g.startsWith("leg")&&i>0&&i<4?0.85:1)*(limbProfile?.rad?.[i]??1),r*[.84,1,.80,.52,.20][Math.min(i,4)]*(family===6&&!isHybrid()&&g.startsWith("leg")&&i>0&&i<4?0.85:1)*(limbProfile?.depth?.[i]??1))),'skin',g,{sides:18,seg:30});plate(points[0],points[1],points[2],points[3],r*.91*(limbProfile?.guard?.[0]??1),r*.52*(limbProfile?.guard?.[1]??1),'shell',g,[1,0,0]);line([points[1],points[2],points[3]].map(q=>add(q,[.03,.02,(p[2]<0?-1:1)*r*.75])),.013,'light',g);if(claw>.2)for(let j=-1;j<=1;j++){let q=add(points[3],[0,0,j*.055]);horn([q,add(q,[.13+claw*.08,-.02,0]),add(q,[.22+claw*.16,-.08,j*.026])],.035,g);}}
// Three upright families now use surface-attached facial structures. Keep the
// generic inherited face on mixed bodies until its morphology has been reviewed.
function fittedFace(m){
 const style=!isHybrid()&&({3:'aural',6:'mycel',7:'lithos'})[family];
 if(style&&torsoSurface){
  const surf=torsoSurface;
  for(const s of [-1,1]){
   const side=[0,0,s],eyeDirection=[.88,0,s],angle=t=>sideSurfaceAngle(surf,t,side),at=(t,off=0,bias=0)=>sampleTorsoSurface(surf,t,angle(t)+bias,off);
   const cfg=style==='aural'?{lo:.73,hi:.855,width:.66,height:.055,eye:.876,span:.048}:style==='mycel'?{lo:.705,hi:.835,width:.90,height:.085,eye:.858,span:.048}:{lo:.69,hi:.85,width:1.0,height:.115,eye:.878,span:.042};
   const brow=[at(cfg.lo,-.025),at(cfg.lo+(cfg.hi-cfg.lo)*.32,.014),at(cfg.lo+(cfg.hi-cfg.lo)*.70,.023),at(cfg.hi,-.018)];
   const width=cfg.width*.12,height=cfg.height*.82;
   tube(brow.map((q,i)=>P(...q,[.004,width*.78,width,.003][i],[.004,height*.80,height,.003][i])),'shell','body',{sides:style==='lithos'?8:16,seg:24,ridge:style==='lithos'?.16:.05,ref:[1,0,0]});
   // Eye lens clipped to the actual head triangles, beyond the brow plate.
   const eyeHalf=style==='lithos'?.27:.37;
   dorsalInlay(surf,{direction:eyeDirection,start:cfg.eye-cfg.span*.69,end:cfg.eye+cfg.span*.69,half:eyeHalf*1.35,lens:true,offset:.005,material:'dark'});
   dorsalInlay(surf,{direction:eyeDirection,start:cfg.eye-cfg.span*.43,end:cfg.eye+cfg.span*.43,half:eyeHalf,lens:true,offset:.009,material:'eye'});
   const a=at(style==='mycel'?.80:.83,-.028),b=style==='aural'?add(a,[-.035,.15,s*.07]):style==='mycel'?add(a,[-.025,.10,s*.16]):add(a,[-.035,.10,s*.08]);
   const c=style==='aural'?add(a,[-.15,.31+m.crest*.12,s*.15]):style==='mycel'?add(a,[-.09,.18,s*(.27+m.branch*.09)]):add(a,[-.08,.15,s*.13]);
   const d=style==='aural'?add(a,[-.28,.47+m.crest*.14,s*.20]):style==='mycel'?add(a,[-.19,.27,s*(.36+m.branch*.11)]):add(a,[-.14,.21,s*.15]);
   const r=style==='aural'?[.050,.046,.022,.002]:style==='mycel'?[.072,.115,.080,.002]:[.095,.11,.077,.002];
   tube([a,b,c,d].map((q,i)=>P(...q,r[i],r[i]*(style==='mycel'?.43:.78))),'shell','body',{sides:style==='lithos'?8:14,seg:18,ridge:style==='lithos'?.14:.04,ref:[0,0,1]});
  }
  const front=t=>sideSurfaceAngle(surf,t,[1,0,0]),face=(t,off)=>sampleTorsoSurface(surf,t,front(t),off);
  const cap=style==='aural'?{lo:.805,hi:.965,w:.077,h:.038}:style==='mycel'?{lo:.77,hi:.95,w:.10,h:.047}:{lo:.77,hi:.95,w:.146,h:.086};
  const capPts=[face(cap.lo,-.022),face(mix(cap.lo,cap.hi,.36),.018),face(mix(cap.lo,cap.hi,.70),.025),face(cap.hi,-.012)];
  tube(capPts.map((q,i)=>P(...q,[.003,cap.w*.82,cap.w,.003][i],[.003,cap.h,cap.h*.82,.003][i])),'shell','body',{seg:20,sides:style==='lithos'?8:16,ridge:style==='lithos'?.13:.04,ref:[0,0,1]});
  return;
 }
 let p=sample(bodyPath,.81),x=p[0],y=p[1],z=p[2];for(let s of [-1,1]){let a=[x-.12,y+.04,z+s*p[3]*.62],b=[x+.07,y+p[4]*.71,z+s*p[3]*.8],c=[x+.17,y+.02,z+s*p[3]*.94],d=[x+.17,y-p[4]*.55,z+s*p[3]*.50];const cheek=plate(a,b,c,d,.10,.07,'shell','body',[1,0,0],true),direction=[0,0,s],eyeHalf=family===4?.29:family===5?.46:family===8?.24:.34;dorsalInlay(cheek.surface,{direction,start:.40,end:.70,half:eyeHalf*1.50,lens:true,offset:.003,stableWinding:true,material:'dark'});dorsalInlay(cheek.surface,{direction,start:.47,end:.64,half:eyeHalf,lens:true,offset:.007,stableWinding:true,material:'eye'});if(m.crest>.45)horn([b,add(b,[-.13,.20,s*.06]),add(b,[-.29,.35+m.crest*.18,s*.12])],.061);}
}
function extraOrgans(m,mode){let p=sample(bodyPath,mode==='upright'||mode==='rooted'?.61:.55);let x=p[0],y=p[1],z=p[2],b=p[3];
 if(m.wing>.28){for(let s of [-1,1]){let span=.50+m.wing*.95,a=[x,y+.1,z+s*b*.65],g='wing'+s;rig[g]={pivot:a,side:s,front:true,hover:true};let q=[[0,0,0],[-.13,.35,s*span*.40],[-.58,.47,s*span*.80],[-1.04,.20,s*span]];rig[g].softJoints=[q[0],q[1],q[3]];tube(q.map((v,i)=>P(...v,[.10,.09,.045,.003][i])),'skin',g);for(let k=0;k<4;k++){let t=k/3,base=sample(q,.18+t*.64),tip=add(base,[-.54-.33*(1-t),-.22+.12*t,s*(.10+.12*t)]);if(family===4&&!isHybrid()){
 // Zephyr primaries form a flattened fan: thin dorsally, broad across the wing plane.
 // Leave the articulated leading spar and all rest joints untouched.
 tip=add(base,[-(.67+.26*t),-.12+.09*t,s*(.13+.24*t)]);
 const chord=sub(tip,base),b=add(base,mul(chord,.31)),c=add(base,mul(chord,.67));
 const width=(.14+m.wing*.065)*(1-.22*t);
 plate(base,b,c,tip,.026-.006*t,width,'shell',g,[0,1,0]);
 line([base,add(b,[0,.025,0]),tip],.010,'edge',g);
 }else{plate(base,add(base,[-.13,.01,0]),add(tip,[.18,.08,0]),tip,.12+m.wing*.08,.034,'shell',g,[0,1,0]);line([base,add(base,[-.22,.02,s*.035]),tip],.010,'edge',g);}}line(q,.013,'light',g);}}
 if(m.tentacle>.28){let n=clamp(2+Math.round(m.tentacle*5),3,7),base=sample(bodyPath,mode==='radial'?.24:.30);for(let i=0;i<n;i++){let a=i*2*pi/n+.23,s=Math.sin(a),c=Math.cos(a),L=.43+m.tentacle*.76,rootP=[base[0]+c*base[3]*.55,base[1]-.08,base[2]+s*base[3]*.68];let qs=[rootP,add(rootP,[c*.23,-.15,s*.23]),add(rootP,[c*L*.57,-.34,s*L*.57]),add(rootP,[c*L*.90,-.32,s*L*.90]),add(rootP,[c*L,-.13,s*L])];let g='tentacle'+i;rig[g]={pivot:rootP,idx:i,side:s<0?-1:1,hover:true};let local=qs.map(q=>sub(q,rootP));rig[g].softJoints=[local[0],local[2],local[4]];// Distinct pure tentacle cross-sections; retain root, centreline and soft joints.
 const tentacleProfile=!isHybrid()&&({8:[[.13,.12,.09,.043,.003],[.13,.073,.055,.025,.003]],9:[[.13,.145,.115,.050,.003],[.13,.145,.115,.050,.003]],10:[[.13,.105,.070,.032,.003],[.13,.125,.090,.045,.003]]})[family];
 tube(local.map((q,j)=>P(...q,tentacleProfile?.[0]?.[j]??[.13,.12,.09,.043,.003][j],tentacleProfile?.[1]?.[j]??[.13,.12,.09,.043,.003][j])),'skin',g,{seg:28,sides:16});line(local.map(q=>add(q,[0,.035,0])),.012,'light',g);}}
 if(m.branch>.32){let n=2+Math.round(m.branch*3);for(let i=0;i<n;i++){let s=i%2?1:-1,p=sample(bodyPath,.48+i*.055),a=[p[0],p[1]+p[4]*.42,p[2]+s*p[3]*.60],q=add(a,[-.12,.33,s*.20]),r=add(q,[-.16,.38+m.branch*.32,s*.25]);horn([a,q,r],.088);for(let j=0;j<2;j++){let v=add(q,[-.14*j,.15*j,s*.12*j]),u=add(v,[-.16,.12,s*.22]);if(family>=3&&!isHybrid()){const chord=sub(u,v);plate(v,add(v,mul(chord,.33)),add(v,mul(chord,.67)),u,.08,.026,'shell');}else plate(v,add(v,[-.15,.06,s*.08]),add(u,[-.04,.04,s*.08]),u,.10,.034,'shell');}oval(r[0],r[1],r[2],.065,.065,.065,'light');}}
 if(m.mineral>.38){let n=2+Math.round(m.mineral*4);for(let i=0;i<n;i++){let p=sample(bodyPath,.35+i*.48/n),s=i%2?1:-1,a=[p[0],p[1]+p[4]*.54,p[2]+s*p[3]*.44],b=add(a,[-.08,.17,s*.07]),c=add(b,[-.08,.14+m.mineral*.17,s*.09]);tube([P(...a,.10),P(...b,.14,.12),P(...c,.11,.09),P(...add(c,[-.08,.19,s*.05]),.002)],'shell','body',{sides:5,seg:9,ridge:.03});line([a,add(b,[.04,0,s*.10]),c],.011,'light');}}
 if(m.cluster>.30){let n=2+Math.round(m.cluster*4);for(let i=0;i<n;i++){let a=i*2*pi/n+.35,r=.43+m.cluster*.53,center=[x+Math.cos(a)*r,y+.12*Math.cos(a*2),z+Math.sin(a)*r],base=[x,y,z];tube([P(...base,.04),P(...add(base,mul(sub(center,base),.65)),.035),P(...center,.045)],'dark','body',{seg:12,sides:9});let q=add(center,[Math.cos(a)*.08,.12,Math.sin(a)*.08]),tip=add(center,[Math.cos(a)*.13,.30,Math.sin(a)*.13]);if(family===11&&!isHybrid()){
 // Chorus polyps share a rooted hub and open into a radially oriented crown.
 const radial=[Math.cos(a),0,Math.sin(a)],foot=add(add(center,mul(radial,-.11)),[0,-.16,0]),crown=add(add(center,mul(radial,.23)),[0,.36,0]);
 const pod=tube([P(...foot,.003),P(...center,.15,.14),P(...q,.205,.17),P(...crown,.003)],'shell','body',{seg:15,sides:10,ridge:.09,captureSurface:true});
 const eyePos=sampleTorsoSurface(pod.surface,.63,sideSurfaceAngle(pod.surface,.63,radial),.012);
 oval(...eyePos,.075,.074,.075,'light');
 }else{tube([P(...add(center,[0,-.13,0]),.003),P(...center,.13,.15),P(...q,.15,.13),P(...tip,.003)],'shell','body',{seg:15,sides:10,ridge:.09});oval(center[0]+.055,center[1]+.04,center[2],.082,.10,.08,'light');}line([base,add(center,[0,-.06,0]),q],.013,'light');}}
}
function buildExtended(){const mode=profiles[family-3][0],m=expression(),data=profiles[family-3][3];let f=(genes[1]-50)*.002,st=genes[3]*.001;// Pure upright torso silhouettes: distinguish the waist, trunk and shoulder mass.
 // Keep the axial centreline and facial control points intact. Attachments sample the
 // modified surface, so armor, organ roots and limb pivots follow the actual body.
 const silhouette=!isHybrid()&&({3:[[1,1],[.90,.92],[.70,.80],[1.10,.92],[1.06,.94]],6:[[1.14,1.13],[1.22,1.15],[1.16,1.14],[.84,.93],[.87,.94]],7:[[1,1],[.96,1.02],[.88,1.03],[1.20,1.15],[1.13,1.10]]})[family];
 bodyPath=data.map((p,i)=>[p[0]*(1+f),p[1],p[2],p[3]*(1+st)*(silhouette?.[i]?.[0]??1),p[4]*(1+st)*(silhouette?.[i]?.[1]??1)]);anatomy={hip:[.19,.57],dorsal:[.20,.72],head:[.72,.95],tailPivot:sample(bodyPath,.12).slice(0,3),tailIncluded:false};tube(bodyPath,'skin','body',{sides:30,seg:65,ridge:mode==='amorphous'?.02:.08});
 let isUpright=mode==='upright'||mode==='rooted';if(isUpright){let p=sample(bodyPath,.24);if(family===6&&silhouette){/* A broader root trunk must not widen the planted-leg rest stance. */p[3]=sample(data,.24)[3]*(1+st);}for(let s of [-1,1]){let pivot=[p[0],p[1],s*p[3]*.78],y=p[1],wide=.16+m.spread*.20;limb('leg'+s,pivot,[[0,.03,0],[-.10,-y*.25,s*wide],[-.18,-y*.60,s*wide*.85],[.14,-y+.10,s*wide],[.27,-y+.05,s*wide]],.17+m.shell*.055,m.claw);let q=sample(bodyPath,.61),a=[q[0],q[1],s*q[3]*.80],L=.57+m.claw*.31;limb('arm'+s,a,[[0,.02,0],[.04,-.16,s*.27],[.21,-.43,s*.38],[.26,-L,s*.31],[.38,-L-.08,s*.30]],.15+m.shell*.04,m.claw);}
 if(m.legs>=4.7){let p=sample(bodyPath,.22);for(let s of [-1,1])limb('root'+s,[p[0]-.10,p[1],s*p[3]*.52],[[0,0,0],[-.20,-.17,s*.13],[-.38,-p[1]*.66,s*.36],[-.60,-p[1]+.10,s*.42],[-.70,-p[1]+.03,s*.44]],.13,m.claw);}
 }else if(mode==='winged'){let p=sample(bodyPath,.42);for(let s of [-1,1])limb('talon'+s,[p[0],p[1]-.12,s*p[3]*.60],[[0,0,0],[-.09,-.24,s*.15],[-.12,-.49,s*.22],[.13,-.67,s*.25],[.28,-.72,s*.25]],.11,m.claw);}
 else if(mode!=='amorphous'&&mode!=='colonial'&&m.legs>=2.6)growLimbs(m);
 if(mode==='swimmer'||m.fin>.33){let n=mode==='swimmer'?3:1;for(let i=0;i<n;i++)for(let s of [-1,1])organFin(.62-i*.14,s,m,i);}
 if(mode==='swimmer'){for(let s of [-1,1]){let p=sample(bodyPath,.08),a=p.slice(0,3);membrane(a,add(a,[-.18,.08,s*.23]),add(a,[-.40,.25,s*.42]),add(a,[-.64,.42,s*.62]),.16,.045);}}else if(!isUpright&&m.tail>.42&&mode!=='radial')growTail(m);
 // The same materials and plates cover the whole organism. Keep exposed soft body around the armor.
 if(mode!=='amorphous'||m.shell>.45)growCarapace(m);if(mode!=='radial'&&mode!=='amorphous'&&mode!=='colonial')fittedFace(m);
 let core=sample(bodyPath,.60);if(mode!=='amorphous'){let q=[core[0]+.14,core[1]+.04,core[2]];oval(q[0],q[1],q[2],.19,.16,.18,'edge');oval(q[0]+.045,q[1]+.025,q[2],.12,.10,.11,'light');}
 if(mode==='amorphous'){for(let s of [-1,1]){let p=sample(bodyPath,.66);const direction=[.24,.35,s];dorsalInlay(torsoSurface,{direction,start:.64,end:.73,half:.20,lens:true,offset:.003,stableWinding:true,material:'dark'});dorsalInlay(torsoSurface,{direction,start:.66,end:.71,half:.10,lens:true,offset:.007,stableWinding:true,material:'eye'});for(let k=0;k<3;k++){let q=sample(bodyPath,.25+k*.13),a=[q[0]-.19,q[1]+q[4]*.18,s*q[3]*.86],b=[q[0]-.07,q[1]+q[4]*.44,s*q[3]*.92],c=[q[0]+.10,q[1]+q[4]*.59,s*q[3]*.78],d=[q[0]+.20,q[1]+q[4]*.64,s*q[3]*.48];line([a,b,c,d],.014+genes[0]*.00012,'light');plate(a,b,c,d,.045+m.shell*.10,.023,'edge');}}let p=sample(bodyPath,.54);oval(p[0],p[1]+p[4]*.70,0,.19,.09,.18,'edge');oval(p[0]+.025,p[1]+p[4]*.78,0,.12,.06,.12,'light');}
 extraOrgans(m,mode);
}

// Explicit inherited or acclimated morph data must drive geometry even at generation zero.
const isHybrid=()=>!!lineage&&!!lineage.morph;
function genomeMorph(v){if(v.lineage)return {...archetypes[frameOf(v)],...v.lineage.morph};let r=prng((v.seed^0x4d4f5250)>>>0),m={...archetypes[frameOf(v)]};for(let k of traitKeys)if(k!=='legs'&&(frameOf(v)>=3||!extraKeys.includes(k)))m[k]=clamp(m[k]+(r()-.5)*.13,0,1);return m}
function genomeColors(v){return v.lineage?.colors||palettes[v.palette]}
function activePalette(){return lineage?.colors||palettes[palette]}
function expression(){let m=isHybrid()?{...archetypes[family],...lineage.morph}:genomeMorph({family,seed});m.fin=clamp(m.fin+(genes[4]-50)*.002,0,1);m.shell=clamp(m.shell+(genes[3]-50)*.003,0,1);m.crest=clamp(m.crest+(genes[4]-50)*.002,0,1);return m}
function legPairs(m=expression()){if(m.legs<1.20)return 0;if(m.legs<2.6&&m.bend>.68&&m.fin>.35)return 1;if(m.legs<2.0&&m.fin>.48)return 1;return m.legs>=5?3:2}
function hovering(){return family>=3?!['upright','rooted','amorphous'].includes(profiles[family-3][0]):isHybrid()?legPairs()<=1:family===1}

function materials(){let p=activePalette(),m=expression(),mineral=clamp(m.mineral||0,0,1),stability=genes[3]/100;return {skin:{c:color(p.skin),rough:clamp(.72-.18*mineral-.09*stability,.44,.78),metal:.08,pattern:.65+genes[6]*.009},shell:{c:color(p.shell),rough:clamp(.52-.25*mineral-.07*stability,.20,.60),metal:.22+.23*mineral,pattern:.65+genes[6]*.012},dark:{c:color(p.dark),rough:.56-.14*mineral,metal:.28,pattern:.5},edge:{c:color(p.edge),rough:.35-.12*mineral,metal:.65,pattern:.4},light:{c:color(p.glow),rough:.22,metal:.05,emit:color(p.glow),glow:.72+genes[0]*.019,pattern:0},eye:{c:color(p.accent),rough:.18,metal:0,emit:color(p.accent),glow:1.8+genes[0]*.024,pattern:0}}}
let mat=materials();
function mesh(verts,indices,material,group='body',floor=false){if(soft){let o={vertices:new Float32Array(verts),indices:new Uint32Array(indices),count:indices.length,mat:material,group,floor};if(!floor){scene.push(o);triangles+=indices.length/3}return o;}let vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);gl.bindVertexArray(null);let o={vao,vbo,ibo,count:indices.length,mat:material,group,floor};if(!floor){scene.push(o);triangles+=indices.length/3}return o}
function clearScene(){if(!soft)for(let o of scene){gl.deleteVertexArray(o.vao);gl.deleteBuffer(o.vbo);gl.deleteBuffer(o.ibo)}scene=[];triangles=0;rig={};}
function cat(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
function sample(P,t){let x=clamp(t,0,1)*(P.length-1),i=Math.min(P.length-2,Math.floor(x)),f=x-i;return P[i].map((v,k)=>cat(P[Math.max(0,i-1)][k],v,P[i+1][k],P[Math.min(P.length-1,i+2)][k],f))}
// Continuous swept surfaces, smooth vertex normals, controlled cross-section ridge.
let meshLOD=1,torsoSurface=null;
// Stabilize ring correspondence when a curved organ crosses its reference axis.
function sweepBasis(tangent,ref,prevA=null,prevT=null){
 if(len(tangent)<.5)tangent=prevT||[1,0,0];
 let projected=sub(ref,mul(tangent,dot(ref,tangent))),strength=len(projected),transport=prevA?sub(prevA,mul(tangent,dot(prevA,tangent))):null,a=strength>.0001?norm(projected):null;
 if(transport&&len(transport)>.01){transport=norm(transport);if(a&&dot(a,transport)<0)a=mul(a,-1);if(strength<.24){let w=clamp(strength/.24,0,1);a=norm(add(mul(transport,1-w),mul(a||transport,w)));}}
 if(!a||len(a)<.5){let fallback=Math.abs(tangent[1])<.8?[0,1,0]:[1,0,0];a=norm(cross(tangent,fallback));}
 return {a,b:norm(cross(tangent,a)),tangent};
}
function tube(P,M='skin',group='body',opts={}){let seg=opts.seg||Math.min(64,Math.max(14,(P.length-1)*8)),sides=opts.sides||20;if(soft){seg=Math.max(8,Math.round(seg*.72));sides=Math.max(8,Math.round(sides*.82));}if(meshLOD<1){seg=Math.max(5,Math.round(seg*meshLOD));sides=Math.max(5,Math.round(sides*Math.sqrt(meshLOD)));}let ref=opts.ref||[0,0,1],ridge=opts.ridge||0,verts=[],ind=[],points=[],prevA=null,prevT=null;for(let j=0;j<=seg;j++){let t=j/seg,p=sample(P,t),tangent=norm(sub(sample(P,Math.min(1,t+.002)).slice(0,3),sample(P,Math.max(0,t-.002)).slice(0,3)));let frame=sweepBasis(tangent,ref,prevA,prevT),a=frame.a,b=frame.b;prevA=a;prevT=frame.tangent;let r1=Math.max(.001,p[3]),r2=Math.max(.001,p[4]);for(let k=0;k<sides;k++){let th=k/sides*2*pi,r=1+ridge*Math.cos(3*th)*Math.sin(pi*t);let q=add(p.slice(0,3),add(mul(a,Math.cos(th)*r1*r),mul(b,Math.sin(th)*r2*r)));points.push(q)}}for(let j=0;j<=seg;j++)for(let k=0;k<sides;k++){let i=j*sides+k,du=sub(points[j*sides+(k+1)%sides],points[j*sides+(k+sides-1)%sides]),dv=sub(points[Math.min(seg,j+1)*sides+k],points[Math.max(0,j-1)*sides+k]),n=norm(cross(du,dv));verts.push(...points[i],...n);if(j<seg){let a=i,b=j*sides+(k+1)%sides,c=(j+1)*sides+k,d=(j+1)*sides+(k+1)%sides;ind.push(a,b,c,b,d,c)}}let result=mesh(verts,ind,typeof M==='string'?mat[M]:M,group);if(P===bodyPath&&M==='skin'&&group==='body')torsoSurface={vertices:result.vertices,seg,sides};if(opts.captureSurface)result.surface={vertices:result.vertices,seg,sides};return result}
const P=(x,y,z,a,b=a)=>[x,y,z,a,b];function line(points,r,M='light',group='body'){return tube(points.map((p,i)=>P(...p,r*(i===0||i===points.length-1?.18:1))),M,group,{sides:8,seg:Math.max(10,points.length*5)})}
function oval(x,y,z,rx0,ry0,rz0,M='shell',group='body'){return tube([P(x-rx0,y,z,.001),P(x-rx0*.72,y,z,rz0*.69,ry0*.69),P(x,y,z,rz0,ry0),P(x+rx0*.72,y,z,rz0*.69,ry0*.69),P(x+rx0,y,z,.001)],M,group,{sides:24,seg:20})}
// A shaped, tapered carapace leaf, not a scaled sphere.
function plate(a,b,c,d,w,h,M='shell',g='body',ref=[0,0,1],captureSurface=false){return tube([P(...a,.003),P(...b,w*.78,h*.75),P(...c,w,h),P(...d,.002)],M,g,{ridge:.13,sides:20,seg:26,ref,captureSurface})}
function horn(points,r,g='body'){let last=points.length-1;let ps=points.map((p,i)=>P(...p,Math.max(.002,r*Math.pow(1-i/last,.8)),Math.max(.002,r*Math.pow(1-i/last,.9)*.78)));tube(ps,'shell',g,{sides:16,ridge:.10});if(points.length>=3){line(points.slice(0,-1).map((p,i)=>[p[0],p[1]+r*.22,p[2]+r*.50]),r*.11,'edge',g)}}
function membrane(a,b,c,d,w,h,g='body'){plate(a,b,c,d,w,h,'shell',g,[0,1,0]);line([a,b,c,d],.014,'edge',g)}
function eye(x,y,z,s=1,g='body'){oval(x,y,z,.115*s,.063*s,.034*s,'dark',g);oval(x+.017*s,y+.004*s,z+(z>=0?.033:-.033)*s,.082*s,.024*s,.017*s,'eye',g)}
// Closed dorsal scutes follow the actual torso triangles, not an estimated oval.
// The tapered margins remain embedded in the skin; a raised median keel gives
// the plate a different silhouette from a tubular limb or a rounded organ.
function dorsalAngle(surface,t){
 const {vertices,seg,sides}=surface,r=clamp(t,0,1)*seg,k=Math.min(seg-1,Math.floor(r)),v=r-k;let x=0,y=0;
 for(let j=0;j<sides;j++){let a=2*pi*j/sides,h=mix(vertices[(k*sides+j)*6+1],vertices[((k+1)*sides+j)*6+1],v);x+=h*Math.cos(a);y+=h*Math.sin(a);}
 return Math.hypot(x,y)>1e-7?Math.atan2(y,x):-pi/2;
}
function dorsalScute(surface,t0,t1,width,height,keel=.58,direction=null){
 const rows=meshLOD<.4?3:Math.max(5,Math.round(12*meshLOD)),cols=meshLOD<.4?4:Math.max(4,Math.round(8*Math.sqrt(meshLOD))),stride=cols+1,count=(rows+1)*stride,points=[],vertices=[],indices=[];
 for(let layer=0;layer<2;layer++)for(let i=0;i<=rows;i++){let u=i/rows,t=mix(t0,t1,u),shape=direction?.65+.35*Math.sin(pi*u):.38+.62*Math.sin(pi*u),top=direction?sideSurfaceAngle(surface,t,direction):dorsalAngle(surface,t);for(let j=0;j<=cols;j++){let v=2*j/cols-1,a=top+width*v*shape,edge=Math.sin(pi*u)*(1-v*v),ridge=(1-keel)+keel*(1-Math.abs(v));let lift=layer===0?-.004+height*edge*ridge:-.010;points.push(sampleTorsoSurface(surface,t,a,lift));}}
 for(let layer=0;layer<2;layer++)for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){let base=layer*count,k=base+i*stride+j,du=sub(points[base+i*stride+Math.min(cols,j+1)],points[base+i*stride+Math.max(0,j-1)]),dv=sub(points[base+Math.min(rows,i+1)*stride+j],points[base+Math.max(0,i-1)*stride+j]),n=norm(cross(du,dv));if(layer)n=mul(n,-1);vertices.push(...points[k],...n);if(i<rows&&j<cols){let a=k,b=k+1,c=k+stride,d=c+1;if(layer)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);}}
 // Close the four margins with opposite winding to their adjacent surface.
 const bridge=(a,b)=>indices.push(b,a,a+count,b,a+count,b+count);
 for(let j=0;j<cols;j++){bridge(j,j+1);bridge(rows*stride+j+1,rows*stride+j);}
 for(let i=0;i<rows;i++){bridge((i+1)*stride,i*stride);bridge(i*stride+cols,(i+1)*stride+cols);}
 const scute=mesh(vertices,indices,mat.shell,'body');if(direction)scute.grid={rows,cols};return scute;
}
// Vesper's dorsal inlay follows the actual plate triangles, including at low LOD.
// Clip each triangle in ring coordinates rather than interpolating a floating tube.
function sideSurfaceAngle(surface,t,direction){
 const {vertices,seg,sides}=surface,r=clamp(t,0,1)*seg,k=Math.min(seg-1,Math.floor(r)),v=r-k;let x=0,y=0;
 for(let j=0;j<sides;j++){let a=2*pi*j/sides,p=(k*sides+j)*6,q=((k+1)*sides+j)*6,h=0;for(let axis=0;axis<3;axis++)h+=mix(vertices[p+axis],vertices[q+axis],v)*direction[axis];x+=h*Math.cos(a);y+=h*Math.sin(a);}
 return Math.hypot(x,y)>1e-7?Math.atan2(y,x):dorsalAngle(surface,t);
}
function dorsalInlay(surface,options={}){
 const {vertices,seg,sides}=surface,start=options.start??.20,end=options.end??.80,first=Math.max(1,Math.min(seg-2,options.lens?Math.floor(seg*start):Math.round(seg*start))),last=Math.max(first+1,Math.min(seg-1,options.lens?Math.ceil(seg*end):Math.round(seg*end)));
 const angle=options.direction?sideSurfaceAngle(surface,(start+end)*.5,options.direction)+(options.bias||0):dorsalAngle(surface,.5),center=((angle/(2*pi))%1+1)%1*sides,half=(options.half??.11)*sides/(2*pi),out=[],idx=[];
 function clip(poly,bound,greater){const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=greater?a.u>=bound:a.u<=bound,ib=greater?b.u>=bound:b.u<=bound;if(ia)result.push(a);if(ia!==ib){let t=(bound-a.u)/(b.u-a.u);result.push({u:bound,t:mix(a.t,b.t,t),v:a.v.map((x,k)=>mix(x,b.v[k],t))});}}return result;}
 function point(row,side,u){const k=(row*sides+((side%sides)+sides)%sides)*6;return {u,t:row/seg,v:Array.from(vertices.subarray(k,k+6))};}
 // Clip a tapered eye lens in the same triangle parameter space; no floating oval.
 function lensClip(poly,sx,sy){const result=[],distance=p=>1-sx*(p.t-(start+end)*.5)/((end-start)*.5)-sy*.68*(p.u-center)/half;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);if(da>=0)result.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);result.push({u:mix(a.u,b.u,t),t:mix(a.t,b.t,t),v:a.v.map((x,k)=>mix(x,b.v[k],t))});}}return result;}
 function emit(tri){let poly=clip(clip(tri,center-half,true),center+half,false);if(options.lens)for(let sx of [-1,1])for(let sy of [-1,1])poly=lensClip(poly,sx,sy);if(poly.length<3)return;const a=poly[0];for(let i=1;i+1<poly.length;i++){const b=poly[i],c=poly[i+1];if(len(cross(sub(b.v.slice(0,3),a.v.slice(0,3)),sub(c.v.slice(0,3),a.v.slice(0,3))))<1e-10)continue;const vertices=[a,b,c].map(p=>{const n=norm(p.v.slice(3,6)),q=add(p.v.slice(0,3),mul(n,options.offset??.002));return options.stableWinding?{q:q.map(Math.fround),n:n.map(Math.fround)}:{q,n};});const face=cross(sub(vertices[1].q,vertices[0].q),sub(vertices[2].q,vertices[0].q));if(len(face)<1e-10)continue;if(dot(face,add(add(vertices[0].n,vertices[1].n),vertices[2].n))<0)[vertices[1],vertices[2]]=[vertices[2],vertices[1]];for(const {q,n} of vertices){idx.push(out.length/6);out.push(...q,...n);}}}
 for(let j=first;j<last;j++)for(let k=Math.floor(center-half);k<Math.ceil(center+half);k++){const a=point(j,k,k),b=point(j,k+1,k+1),c=point(j+1,k,k),d=point(j+1,k+1,k+1);emit([a,b,c]);emit([b,d,c]);}
 if(options.group)return mesh(out,idx,mat[options.material||'edge'],options.group);return mesh(out,idx,mat[options.material||'edge'],'body');
}
// Only the pure Vesper head horns use this fitted outward seam; all other horns retain their authored geometry.
function vesperHeadHorn(points,r,side,pure){if(!pure)return horn(points,r);const last=points.length-1,ps=points.map((p,i)=>P(...p,Math.max(.002,r*Math.pow(1-i/last,.8)),Math.max(.002,r*Math.pow(1-i/last,.9)*.78)));const base=tube(ps,'shell','body',{sides:16,ridge:.10,captureSurface:true});return dorsalInlay(base.surface,{direction:[0,.5,side],start:.12,end:.62,half:.105});}
// Dark muzzle cap conforms to the terminal skin rings and closes the open tip.
function vesperNose(surface){
 const {vertices,seg,sides}=surface,first=Math.max(1,Math.round(seg*.91)),rows=seg-first,verts=[],idx=[];
 for(let j=first;j<=seg;j++)for(let k=0;k<sides;k++){const i=(j*sides+k)*6,n=Array.from(vertices.subarray(i+3,i+6)),p=add(Array.from(vertices.subarray(i,i+3)),mul(n,.003));verts.push(...p,...n);}
 for(let j=0;j<rows;j++)for(let k=0;k<sides;k++){let a=j*sides+k,b=j*sides+(k+1)%sides,c=a+sides,d=b+sides;idx.push(a,b,c,b,d,c);}
 const rim=rows*sides,cap=(rows+1)*sides,center=[0,0,0],tangent=norm(sub(sample(bodyPath,1).slice(0,3),sample(bodyPath,.995).slice(0,3)));
 for(let k=0;k<sides;k++){const p=verts.slice((rim+k)*6,(rim+k)*6+3);verts.push(...p,...tangent);for(let a=0;a<3;a++)center[a]+=p[a]/sides;}
 const tip=verts.length/6;verts.push(...center,...tangent);
 for(let k=0;k<sides;k++){const a=cap+k,b=cap+(k+1)%sides,p=verts.slice(a*6,a*6+3),q=verts.slice(b*6,b*6+3);if(dot(cross(sub(p,center),sub(q,center)),tangent)>0)idx.push(tip,a,b);else idx.push(tip,b,a);}
 return mesh(verts,idx,mat.dark,'body');
}
function buildVesper(){let f=(genes[1]-50)/100,st=genes[3]/100,mu=genes[4]/100,re=genes[5]/100,me=genes[6]/100;let h=.04+f*.19,w=.9+st*.18;
// Continuous torso, neck and head silhouette.
bodyPath=[P(-1.28,1.18+h,0,.02),P(-1.01,1.25+h,0,.23*w,.28),P(-.61,1.35+h,0,.34*w,.32),P(-.13,1.34+h,0,.32*w,.29),P(.36,1.45+h,0,.43*w,.39),P(.72,1.60+h,0,.34*w,.40),P(.99,1.86+h,0,.22,.26),P(1.29,1.96+h,0,.25,.25),P(1.58,1.89+h,0,.19,.17),P(1.92,1.80+h,0,.13,.12),P(2.02,1.80+h,0,.025)];anatomy={hip:[.12,.48],dorsal:[.13,.59],head:[.64,.98],tailPivot:[-1.10,1.27+h,0],tailIncluded:false};tube(bodyPath,'skin','body',{sides:32,seg:78,ridge:.045});
// Overlapping fitted dorsal armour, rib-shaped underside and central crown.
for(let j=0;j<(isHybrid()?0:5);j++){let x=-.95+j*.31,y=1.52+h+.05*j,ww=(.25+.035*j)*w;let dorsal=plate([x-.28,y-.02,0],[x-.08,y+.065+st*.03,0],[x+.11,y+.08+st*.03,0],[x+.31,y+.015,0],ww,.08+st*.035,'shell','body',[0,0,1],true);dorsalInlay(dorsal.surface)}
for(let s of [-1,1]){const pure=!isHybrid(),ribSurfaces=[];for(let j=0;j<3;j++){let x=-.65+j*.38,z=s*(.30+.033*j)*w,rib=plate([x-.22,1.46+h,z*.82],[x,1.40+h,z],[x+.07,1.22+h,z*1.07],[x-.11,1.06+h,z*.68],.095+st*.03,.085,'shell','body',[1,0,0],true);ribSurfaces.push(rib.surface);if(re>.30)dorsalInlay(rib.surface,{direction:[0,0,s],bias:s*.24,half:.065+re*.025,material:'light'});}
const shoulder=pure?plate([.20,1.70+h,s*.25],[.40,1.64+h,s*.37],[.53,1.42+h,s*.44],[.57,1.14+h,s*.36],.16+st*.035,.085,'shell','body',[1,0,0],true):plate([.23,1.53+h,s*.26],[.48,1.69+h,s*.35],[.69,1.48+h,s*.42],[.48,1.16+h,s*.38],.22+st*.05,.10,'shell','body',[1,0,0],true);dorsalInlay(shoulder.surface,{direction:[0,0,s],bias:s*.30,half:.085,material:'light'});
plate([.79,1.61+h,s*.12],[1.05,1.82+h,s*.22],[1.20,1.99+h,s*.22],[1.39,2.08+h,s*.12],.12,.085,'shell','body',[0,0,1]);
// Fine seam accent and a second smaller organic ridge on the shoulder plate.
dorsalInlay(shoulder.surface,{direction:[0,0,s],bias:-s*.30,half:.055});
if(me>.33){for(let k=0;k<2;k++){dorsalInlay(ribSurfaces[k],{direction:[0,0,s],bias:-s*.26,half:.055});}}
// facial cheek blade / brow / jawline.
const cheek=plate([1.04,1.96+h,s*.17],[1.27,2.05+h,s*.25],[1.51,1.95+h,s*.23],[1.78,1.86+h,s*.15],.075,.10,'shell','body',[0,0,1],pure);if(pure){const direction=[0,.12,s];dorsalInlay(cheek.surface,{direction,start:.42,end:.82,half:.56,lens:true,material:'dark'});dorsalInlay(cheek.surface,{direction,start:.49,end:.75,half:.27,lens:true,material:'eye',offset:.005});}else eye(1.49,1.99+h,s*.294,.88);dorsalInlay(torsoSurface,{direction:[0,-.95,s],start:.74,end:.89,half:.075});
vesperHeadHorn([[1.19,2.10+h,s*.16],[1.07,2.30+h,s*.25],[.76,2.46+h+mu*.22,s*(.32+mu*.17)],[.44-mu*.19,2.50+h+mu*.25,s*(.41+mu*.17)]],.115,s,pure);if(mu>.45)vesperHeadHorn([[.95,2.33+h,s*.28],[.98,2.49+h,s*.40],[.85,2.64+h,s*.48]],.058,s,pure);vesperHeadHorn([[1.07,1.91+h,s*.24],[.88,2.02+h,s*.39],[.69,2.12+h,s*.47]],.068,s,pure);
}
const pureCrown=!isHybrid(),crown=plate([1.03,2.02+h,0],[1.26,2.18+h,0],[1.52,2.08+h,0],[1.86,1.92+h,0],.18,.095,'shell','body',[0,0,1],pureCrown);for(let side of [-1,1]){if(pureCrown)dorsalInlay(crown.surface,{direction:[0,1,0],bias:side*.48,half:.065});else line([[1.20,2.19+h,side*.08],[1.47,2.12+h,side*.13],[1.68,2.01+h,side*.09]],.009,'edge');}if(pureCrown)vesperNose(torsoSurface);else oval(1.955,1.81+h,0,.10,.085,.125,'dark');if(pureCrown)dorsalInlay(crown.surface,{direction:[0,1,0],half:.095,material:'light'});else line([[1.23,2.197+h,0],[1.48,2.14+h,0],[1.70,1.99+h,0]],.014,'light');
// Legs: a continuous muscle profile with fitted upper and lower plates, feet and toes.
if(!isHybrid())for(let front of [false,true])for(let s of [-1,1]){let x=front?.57:-.79,z=s*(front?.34:.29)*w,y=1.31+h,g='leg'+(front?'F':'H')+s;rig[g]={pivot:[x,y,z],side:s,front};let bend=front?-.34*.55:.34*.55;rig[g].joints=[[0,.02,0],[front?-.34:.34,-.51,s*.09],[.08,-y+.12,s*.10]];rig[g].gait=front?1:0;
tube([P(0,.20,0,.07),P(-.02,.02,s*.03,.205,.235),P(bend,-.28,s*.055,.16,.155),P(front?-.34:.34,-.51,s*.09,.102*0.85,.12*0.85),P(front?-.34*.48:.34*.48,-.82,s*.10,.067*0.85,.083*0.85),P(.08,-y+.12,s*.10,.080*0.55,.10*0.55),P(.22+0.1,-y+.075,s*.10,.04,.035)],'skin',g,{sides:24,seg:42});
plate([-.11,.14,s*.045],[.01,-.04,s*.13],[bend-.015,-.28,s*.13],[front?-.34:.34,-.48,s*.10],.16+st*.04,.095,'shell',g,[1,0,0]);plate([front?-.34:.34,-.49,s*.11],[front?-.34*.78:.34*.78,-.63,s*.145],[front?-.34*.33:.34*.33,-.91,s*.13],[.075,-y+.17,s*.10],.07+st*.022,.055,'shell',g,[1,0,0]);line([[bend,-.25,s*.18],[front?-.34:.34,-.49,s*.18],[front?-.34*.43:.34*.43,-.85,s*.145]],.012,'light',g);
for(let k=-1;k<=1;k++){let zz=s*.10+k*.068;plate([.04,-y+.14,zz],[.14,-y+.10,zz],[.22,-y+.065,zz],[.28,-y+.025,zz],.037,.04,'dark',g);horn([[.18,-y+.08,zz],[.25,-y+.055,zz],[.32,-y+.025,zz]],.032,g)} }
// Tapered tail with matching plates and a light blade tip.
if(!isHybrid()){rig.tail={pivot:[-1.10,1.27+h,0]};let tl=1.02+f*.40+mu*.23;rig.tail.softJoints=[[.10,0,0],[-.65,-.17,.12],[-tl-.44,.32,.50]];tube([P(.10,0,0,.15),P(-.27,-.04,.06,.13),P(-.65,-.17,.12,.10),P(-tl,-.05,.26,.068),P(-tl-.31,.20,.43,.040),P(-tl-.44,.32,.50,.003)],'skin','tail',{seg:48});for(let i=0;i<4;i++){let x=-.2-i*.25;plate([x+.13,.10-i*.02,.04+i*.045],[x,.11-i*.02,.06+i*.045],[x-.08,.06-i*.025,.08+i*.04],[x-.21,-.04-i*.01,.10+i*.045],.095-i*.014,.045,'shell','tail')}
plate([-tl+.10,-.04,.26],[-tl-.10,.16,.37],[-tl-.28,.31,.49],[-tl-.46,.44,.58],.10+mu*.08,.037,'shell','tail');line([[-tl,-.01,.27],[-tl-.12,.13,.38],[-tl-.40,.36,.54]],.012,'light','tail');}
if(re>.52){for(let s of [-1,1]){dorsalInlay(torsoSurface,{direction:[0,.8,s],start:.22,end:.42,half:.055,material:'light'})}}
}
function buildNacre(){let f=(genes[1]-50)/100,st=genes[3]/100,mu=genes[4]/100,re=genes[5]/100;let Pts=[P(-2.38-f*.4,.58,-.67,.002),P(-2.05,.58,-.77,.055,.07),P(-1.62,.73,-.56,.13,.13),P(-1.15,1.00,-.21,.22,.23),P(-.68,1.28,.13,.28,.27),P(-.15,1.57,.27,.32,.31),P(.35,1.70,.15,.29,.32),P(.68,1.98,.03,.23,.27),P(1.10,2.10,0,.30,.29),P(1.46,2.04,0,.23,.22),P(1.80,1.95,0,.11,.105),P(1.95,1.95,0,.015)];bodyPath=Pts;anatomy={hip:[.37,.63],dorsal:[.18,.64],head:[.73,.98],tailPivot:null,tailIncluded:true};tube(Pts,'skin','body',{sides:32,seg:96,ridge:.06});
for(let i=1;i<(isHybrid()?1:10);i++){dorsalScute(torsoSurface,Math.max(.10,(i-.45)/12),(i+.95)/12,.72+st*.18,.065+st*.045,.38);}
for(let s of [-1,1]){for(let i=3;i<=8;i++){let p=sample(Pts,i/11),x=p[0],y=p[1],z=p[2]+s*p[3]*.92;if(!isHybrid()){const gill=plate([x-.20,y+.09,z*.94],[x-.14,y+.01,z+s*.045],[x-.14,y-.10,z+s*.035],[x-.24,y-.23,z],p[3]*.28,.045,'shell','body',[1,0,0],true);dorsalInlay(gill.surface,{direction:[0,0,s],start:.22,end:.76,half:.12,material:'light'});}else{const gill=plate([x-.24,y+.06,z*.94],[x-.01,y+.03,z+s*.045],[x+.05,y-.11,z+s*.035],[x-.20,y-.21,z],p[3]*.28,.06,'shell','body',[1,0,0],true);dorsalInlay(gill.surface,{direction:[0,0,s],start:.22,end:.76,half:.12,material:'light'});}}
// Three swept fin leaves on either flank; span responds to Mutation/Form.
for(let i=0;i<(isHybrid()?0:3);i++){let x=.43-i*.36,y=1.71-i*.12,z=s*(.33+i*.035),span=(.69-i*.12)*(1+mu*.45+f*.2);let group='fin'+i+'_'+s,pivot=[x+.20,y,z],a=[0,0,0],b=[-.30,.18,s*span*.48],c=[-.68,.13,s*span*.80],d=[-1,.06,s*span];rig[group]={pivot,side:s,idx:i,front:true,hover:true,softJoints:[a,b,d]};membrane(a,b,c,d,.19-i*.032,.026,group);line([[-.07,0,0],[-.29,.20,s*span*.42],[-.86,.11,s*span*.87]],.015,'light',group);}
const cheek=plate([.68,2.05,s*.15],[1.02,2.23,s*.22],[1.35,2.12,s*.24],[1.65,2.01,s*.13],.12,.095,'shell','body',[0,0,1],true);const direction=[0,.15,s];dorsalInlay(cheek.surface,{direction,start:.39,end:.84,half:.58,lens:true,offset:.003,material:'dark'});dorsalInlay(cheek.surface,{direction,start:.47,end:.76,half:.32,lens:true,offset:.007,material:'eye'});horn([[.98,2.29,s*.17],[.74,2.52,s*.30],[.34,2.62+mu*.20,s*.43],[.05,2.56+mu*.25,s*.54]],.12);if(mu>.42)horn([[.72,2.51,s*.31],[.69,2.71,s*.47],[.43,2.83,s*.58]],.055);if(torsoSurface){dorsalInlay(torsoSurface,{direction:[0,-.35,s],start:.82,end:.96,half:.075});if(re>.42)dorsalInlay(torsoSurface,{direction:[0,-.28,s],start:.48,end:.76,half:.085,material:'light'});}}
const crown=plate([.69,2.14,0],[1.04,2.36,0],[1.34,2.28,0],[1.81,2.06,0],.20,.095,'shell','body',[0,0,1],true);dorsalInlay(crown.surface,{direction:[0,1,0],start:.24,end:.88,half:.115,material:'light'});
for(let i=0;i<3;i++){let p=sample(Pts,.12+i*.10);horn([[p[0],p[1]+p[4],p[2]],[p[0]-.19,p[1]+.25+mu*.13,p[2]-.04],[p[0]-.45,p[1]+.39+mu*.12,p[2]-.10]],.055+i*.012)}
// Tail fan echoes the crown, but not a duplicated head.
if(!isHybrid())for(let s of [-1,1])membrane([-1.95,.61,-.73],[-2.15,.75,-.73+s*.25],[-2.40,.86,-.74+s*.46],[-2.62,.89,-.74+s*.62],.10,.025);
}
function buildAegis(){let f=(genes[1]-50)/100,st=genes[3]/100,mu=genes[4]/100,re=genes[5]/100;let w=.96+f*.25,hy=1.02+f*.10;
bodyPath=[P(-1.48,hy,.0,.004),P(-1.17,hy+.06,0,.43*w,.34),P(-.55,hy+.12,0,.65*w,.42),P(.0,hy+.06,0,.57*w,.39),P(.55,hy+.03,0,.39*w,.31),P(.95,hy+.09,0,.29,.24),P(1.34,hy+.11,0,.22,.17),P(1.58,hy+.09,0,.03)];anatomy={hip:[.22,.63],dorsal:[.13,.69],head:[.72,.98],tailPivot:[-1.23,hy+.06,0],tailIncluded:false};tube(bodyPath,'skin','body',{seg:64,sides:32,ridge:.07});
// Twin organic elytra: continuous curved forms, central seam.
for(let s of [-1,1]){if(!isHybrid()){const elytron=plate([-1.50,hy+.09,s*.10],[-.96,hy+.37,s*.32*w],[-.30,hy+.46+st*.10,s*.33*w],[.45,hy+.18,s*.30*w],.35*w,.20+st*.09,'shell','body',[0,0,1],true);plate([-1.24,hy+.20,s*.42*w],[-.77,hy+.24,s*.58*w],[-.28,hy+.23,s*.58*w],[.32,hy+.04,s*.46*w],.18,.13,'shell');dorsalInlay(elytron.surface,{direction:[0,.55,s],start:.15,end:.86,half:.105,material:'edge'});dorsalInlay(elytron.surface,{direction:[0,1,-s*.35],start:.12,end:.91,half:.085,material:'light'});}
plate([.03,hy+.28,s*.19],[.40,hy+.46,s*.23],[.72,hy+.29,s*.28],[.97,hy+.23,s*.18],.23,.11,'shell');const cheek=plate([.79,hy+.20,s*.13],[1.06,hy+.33,s*.24],[1.33,hy+.25,s*.24],[1.51,hy+.17,s*.10],.12,.085,'shell','body',[0,0,1],true);const direction=[.10,.16,s];dorsalInlay(cheek.surface,{direction,start:.35,end:.84,half:.72,lens:true,offset:.003,material:'dark'});dorsalInlay(cheek.surface,{direction,start:.43,end:.77,half:.46,lens:true,offset:.007,material:'eye'});horn([[1.28,hy+.11,s*.17],[1.50,hy+.03,s*.26],[1.73,hy+.16,s*.19],[1.84,hy+.29,s*.11]],.087);
// Antennae, fine sensory filaments and curved scythe forelimbs.
horn([[.94,hy+.33,s*.13],[1.02,hy+.65,s*.26],[1.34,hy+.85+mu*.18,s*.45],[1.75,hy+.98+mu*.20,s*.59]],.065);if(re>.35)line([[.92,hy+.35,s*.20],[1.09,hy+.67,s*.28],[1.35,hy+.85,s*.46],[1.70,hy+.99,s*.59]],.012,'light');
if(!isHybrid()){let g='claw'+s;rig[g]={pivot:[.70,hy+.01,s*.30],side:s,claw:true};tube([P(0,0,0,.10),P(.10,-.08,s*.30,.14,.13),P(.37,-.04,s*.54,.11,.09),P(.62,.11,s*.56,.08,.09),P(.86,.19,s*.41,.04)],'skin',g);plate([.08,-.08,s*.22],[.26,.01,s*.48],[.48,.14,s*.58],[.66,.18,s*.56],.14,.09,'shell',g,[0,1,0]);membrane([.48,.08,s*.55],[.83,.18,s*.64],[1.14,.31,s*.44],[1.22+mu*.14,.36,s*.08],.19+mu*.055,.036,g);line([[.63,.18,s*.60],[.88,.26,s*.53],[1.19,.37,s*.13]],.014,'light',g);
for(let i=0;i<3;i++){let x=.30-i*.53,y=hy-.08,z=s*(.43+.055*i)*w,g='aLeg'+i+'_'+s;rig[g]={pivot:[x,y,z],side:s,front:i<1,idx:i};let dx=(i===0?.34:i===1?-.02:-.40);rig[g].joints=[[0,.04,0],[dx,-.36,s*.76],[dx+.09,-y+.07,s*.82]];rig[g].gait=i%2;tube([P(0,.04,0,.11),P(dx*.4,.12,s*.31,.13,.14),P(dx*.77,-.02,s*.61,.10,.11),P(dx,-.36,s*.76,.074,.065),P(dx+.09,-y+.07,s*.82,.048,.065),P(dx+.19,-y+.022,s*.84,.008)],'skin',g,{seg:34,sides:18});plate([0,.07,0],[dx*.4,.19,s*.33],[dx*.71,.06,s*.58],[dx,-.24,s*.72],.115+st*.025,.065,'shell',g,[1,0,0]);plate([dx,-.26,s*.73],[dx+.03,-.43,s*.78],[dx+.07,-y+.19,s*.82],[dx+.19,-y+.025,s*.84],.063,.047,'shell',g,[1,0,0]);line([[dx*.38,.22,s*.33],[dx*.76,.12,s*.60],[dx,-.23,s*.75]],.012,'light',g)}
}
if(mu>.36)for(let i=0;i<2;i++){let x=-.83+i*.5;horn([[x,hy+.48,s*.32],[x-.18,hy+.72,s*.48],[x-.39,hy+.83+mu*.21,s*.62]],.08+st*.04)}
}
plate([.46,hy+.27,0],[.76,hy+.43,0],[1.02,hy+.37,0],[1.45,hy+.24,0],.15,.085,'shell');oval(.73,hy+.44,0,.12,.07,.12,'edge');oval(.74,hy+.49,0,.075,.038,.073,'light');
}
// Universal organs. No condition on parent identity or pair. The frame exposes a measured spine.
function surface(t,s=0,top=0){let p=sample(bodyPath,clamp(t,.02,.98));return [p[0],p[1]+p[4]*top,p[2]+s*p[3]]}
function organFin(t,s,m,rank){let p=sample(bodyPath,t),k=m.fin,span=(.31+k*.75)*(.72+p[3]*.70)*(1-rank*.10),sweep=.33+k*.65;let a=[p[0]+.13,p[1]+p[4]*.36,p[2]+s*p[3]*.65],b=[p[0]-.12,p[1]+p[4]*.68+.14,p[2]+s*(p[3]+span*.29)],c=[p[0]-sweep*.66,p[1]+p[4]*.43+.16,p[2]+s*(p[3]+span*.70)],d=[p[0]-sweep,p[1]+p[4]*.20+.11,p[2]+s*(p[3]+span)];
 let pivot=a.slice(),group='fin'+rank+'_'+s;rig[group]={pivot,side:s,idx:rank,front:true,hover:true};[a,b,c,d]=[a,b,c,d].map(q=>sub(q,pivot));rig[group].softJoints=[a,b,d];if(family<3&&isHybrid()){const root=add(a,[-.025,-p[4]*.16,-s*p[3]*.38]),shoulder=add(mul(a,.42),mul(b,.58)),w=.15+.13*k,h=.045+.024*m.shell;const fin=tube([P(...root,Math.min(p[3]*.42,w*.52),h),P(...a,w*.85,h*1.12),P(...shoulder,w,h),P(...b,w*.90,h*.83),P(...c,w*.59,h*.48),P(...d,.002,.002)],'shell',group,{ref:[1,0,0],sides:20,seg:32,captureSurface:true});dorsalInlay(fin.surface,{direction:[0,1,0],start:.18,end:.82,half:.16+.08*k,material:'light',group});}else{tube([P(...a,.11,.10),P(...b,.078,.055),P(...c,.031,.024),P(...d,.002)],'skin',group,{sides:16,seg:24});if(family===5&&!isHybrid()){
 // Abyssal uses broad, low-profile pectoral flippers and smaller rear stabilizers.
 // The existing fin spar and soft joints still drive propulsion and contact.
 const root=add(a,[-.04,-p[4]*.16,-s*p[3]*.38]),chord=sub(d,root);
 const shoulder=add(root,mul(chord,.31)),outer=add(root,mul(chord,.67));
 const width=(.22+.12*k)*[1,.79,.61][rank],height=.033+.012*m.shell;
 plate(root,shoulder,outer,d,height,width,'shell',group,[0,1,0]);
 line([root,add(shoulder,[0,height*.72,0]),add(outer,[0,height*.85,0]),d],.010+.006*k,'light',group);
 }else{plate(a,b,c,d,.09+.10*k,.035+.02*m.shell,'shell',group,[0,1,0]);line([add(a,[0,.035,0]),add(b,[0,.055,0]),add(c,[0,.036,0]),d],.010+.006*k,'light',group);}}}
// Clip the marking against the actual upper scute triangles. It shares the body skinning and has no floating tube.
function scuteSeam(scute,center,half,material){
 const {rows,cols}=scute.grid,v=scute.vertices,stride=cols+1,verts=[],idx=[];
 const clip=(poly,bound,greater)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=greater?a.u>=bound:a.u<=bound,ib=greater?b.u>=bound:b.u<=bound;if(ia)out.push(a);if(ia!==ib){let t=(bound-a.u)/(b.u-a.u);out.push({u:bound,p:a.p.map((x,k)=>mix(x,b.p[k],t))});}}return out;};
 function emit(ids){let poly=ids.map(i=>({u:(i%stride)/cols,p:Array.from(v.subarray(i*6,i*6+6))}));poly=clip(clip(poly,center-half,true),center+half,false);for(let j=1;j+1<poly.length;j++){const tri=[poly[0],poly[j],poly[j+1]].map(({p})=>{const n=norm(p.slice(3,6));return {p:add(p.slice(0,3),mul(n,.002)),n};});const face=cross(sub(tri[1].p,tri[0].p),sub(tri[2].p,tri[0].p));if(len(face)<1e-10)continue;if(dot(face,add(add(tri[0].n,tri[1].n),tri[2].n))<0)[tri[1],tri[2]]=[tri[2],tri[1]];for(let {p,n} of tri){idx.push(verts.length/6);verts.push(...p,...n);}}}
 const first=Math.max(1,Math.floor(rows*.18)),last=Math.min(rows,Math.max(first+1,Math.ceil(rows*.82)));for(let i=first;i<last;i++)for(let j=0;j<cols;j++){let a=i*stride+j,b=a+1,c=a+stride,d=c+1;emit([a,b,c]);emit([b,d,c]);}return mesh(verts,idx,mat[material],'body');
}
function growCarapace(m){let [lo,hi]=anatomy.dorsal,n=Math.round(mix(6,3,m.shell));for(let i=0;i<n;i++){let t=mix(lo,hi,(i+.5)/n),dt=(hi-lo)/n*.78;let p=sample(bodyPath,t),k=m.shell;for(let s of [-1,1]){if(family<3&&isHybrid()&&torsoSurface){let span=(hi-lo)/n*(family===1?.53:family===0?.48:.50);const scute=dorsalScute(torsoSurface,t-span,t+span,family===2?.54+k*.28:.48+k*.24,family===2?.045+k*.085:.035+k*.075,.42,[0,family===2?1:.75,s]);scuteSeam(scute,.5,.045,'edge');if(genes[5]>42)scuteSeam(scute,.5+s*.16,.030,'light');continue;}if((family===3||family===7)&&!isHybrid()&&torsoSurface&&i<n-2){let span=(hi-lo)/n*.43;const scute=dorsalScute(torsoSurface,t-span,t+span,.52+k*.22,.055+k*.075,.42,[.75,0,s]);scuteSeam(scute,.5,.045,'edge');if(genes[5]>42)scuteSeam(scute,.5+s*.16,.030,'light');continue;}let a=surface(t-dt,s*.17,.62),b=surface(t-dt*.42,s*(.42+k*.28),.95+k*.26),c=surface(t+dt*.34,s*(.48+k*.34),.98+k*.25),d=surface(t+dt,s*.31,.63);let width=p[3]*(.50+k*.37),height=.065+k*.12;plate(a,b,c,d,width,height,'shell');line([add(a,[0,.025,0]),add(b,[0,height*.65,0]),add(c,[0,height*.64,0]),add(d,[0,.025,0])],.010,'edge');if(genes[5]>42)line([surface(t-dt*.55,s*.65,.88),add(b,[0,height*.74,s*width*.17]),add(c,[0,height*.66,s*width*.13])],.010,'light');}}}
function growLimbs(m){let count=legPairs(m);if(!count)return;let [lo,hi]=anatomy.hip;for(let j=0;j<count;j++)for(let s of [-1,1]){let t=count===1?hi:mix(lo,hi,j/(count-1)),p=sample(bodyPath,t),x=p[0],y=p[1]-p[4]*.13,z=p[2]+s*p[3]*.72,front=j===count-1,g='geneLeg'+j+'_'+s;let broad=.25+m.spread*.58,thick=clamp(.095+p[3]*.20,.13,.23),swing=front?.22:-.24;let pts=[[0,.07,0],[swing*.20,-y*.16,s*broad*.38],[swing*.72,-y*.38,s*broad*.80],[swing*.65,-y*.70,s*broad],[swing+.12,-y+.085,s*broad*1.10],[swing+.23,-y+.055,s*broad*1.10]];const groundedHybrid=count>1&&(family===0||family===2)&&isHybrid();if(groundedHybrid){pts[2][0]=swing*2;pts[1]=add(pts[0],mul(sub(pts[2],pts[0]),.48));pts[3]=add(pts[2],mul(sub(pts[4],pts[2]),.53));pts[5][0]=pts[4][0]+.28;}if(count===1){pts=[[0,.05,0],[.06,-.13,s*broad*.54],[.19,-.33,s*broad*.88],[.05,-.55,s*broad],[-.04,-.63,s*broad*.94],[.12,-.67,s*broad*.83]];thick*=.82;}rig[g]={pivot:[x,y,z],side:s,front,idx:j,hover:count===1,...(count>1?{joints:[pts[0],pts[2],pts[4]],gait:j%2}:{})};const limbPath=pts.map((q,i)=>P(...q,thick*(groundedHybrid?[.72,.84,.57,.52,.22,.10][i]*.85:[.72,1,.82,.52,.52,.20][i]),thick*(groundedHybrid?[.80,.88,.60,.57,.25,.11][i]*.85:[.80,1,.88,.57,.60,.21][i])));if((family<3||family===5||family===8)&&isHybrid()){const root=[0,p[4]*.13,-s*p[3]*.43];if(groundedHybrid||family===1||family===5){const delta=sub(pts[2],root);for(let i=0;i<2;i++)limbPath[i].splice(0,3,...add(root,mul(delta,i===0?.28:.64)));}if(family===1||family===5){const taper=count===1?[.85,.80,.72,.56,.38,.55]:[.85,.85,.80,.70,.50,.75];for(let i=0;i<limbPath.length;i++){limbPath[i][3]*=taper[i];limbPath[i][4]*=taper[i];}if(count===1){limbPath[3].splice(0,3,...add(mul(pts[3],.65),mul(add(pts[2],mul(sub(pts[4],pts[2]),.5)),.35)));limbPath[4].splice(0,3,...add(mul(pts[4],.65),mul(add(pts[3],mul(sub(pts[5],pts[3]),.5)),.35)));}}limbPath.unshift(P(...root,Math.min(thick*.58,p[3]*.37),Math.min(thick*.68,p[4]*.43)));}tube(limbPath,'skin',g,{sides:24,seg:40});let outer=(q,r,up=0)=>add(q,[0,up,s*r]);plate(outer(pts[0],.035),outer(pts[1],thick*.59,.025),outer(pts[2],thick*.72),outer(pts[3],thick*.38),thick*(.76+m.shell*.23),thick*.48,'shell',g,[1,0,0]);plate(outer(pts[2],thick*.17),outer(pts[3],thick*.42),outer(pts[4],thick*.40),pts[5],thick*.48,thick*.32,'shell',g,[1,0,0]);line([outer(pts[1],thick*.99),outer(pts[2],thick*.90),outer(pts[3],thick*.59)],.013,'light',g);
 let toe=pts[4],claw=front?m.claw:0;for(let k=-1;k<=1;k++){let a=add(toe,[.02,-.015,k*.065]),b=add(a,[.12+claw*.13,-.035,0]),c=add(a,[.22+claw*.34,-.065,k*.027]);horn([a,b,c],.037+claw*.025,g)}if(claw>.43){let a=pts[2],b=outer(add(pts[3],[.23,.03,0]),thick*.60),c=outer(add(pts[4],[.40+claw*.18,.21,0]),thick*.48),d=add(pts[4],[.54+claw*.20,.43,0]);plate(a,b,c,d,.11+claw*.09,.05,'shell',g,[0,1,0]);line([b,c,d],.012,'edge',g)}}}
function growTail(m){let L=.24+m.tail*1.27+m.elongation*.19,group='tail',path;if(anatomy.tailIncluded){let p=sample(bodyPath,.09);let tip=sample(bodyPath,.02);group='body';let t0=tip.slice(0,3),t1=p.slice(0,3);let back=norm(sub(t0,t1));let q=add(t0,mul(back,.12+m.tail*.15));path=[P(...t1,Math.max(.038,p[3]*.8)),P(...t0,.034),P(...q,.002)];tube(path,'skin','body',{seg:16,sides:16});if(m.fin>.34)for(let side of [-1,1]){let a=add(t0,[.12,0,0]),b=add(t0,[-.05,.13,side*.16]),c=add(q,[-.16,.20,side*(.18+m.fin*.28)]),d=add(q,[-.39,.22,side*(.24+m.fin*.40)]);membrane(a,b,c,d,.10,.035);}return;}
 let p=anatomy.tailPivot;if(L<.45)return;rig.tail={pivot:p};let curl=.11+m.bend*.48;path=[P(.10,0,0,.14),P(-L*.22,-.055,.02,.15,.13),P(-L*.49,-.12,curl*.24,.115,.10),P(-L*.75,-.02,curl*.62,.078,.066),P(-L*.94,.18,curl,.034,.028),P(-L-.16,.32,curl+.06,.002)];if(family===2&&isHybrid()){const a=path[2],mid=add(path[1].slice(0,3),mul(sub(path[3].slice(0,3),path[1].slice(0,3)),.5));a.splice(0,3,...add(mul(a.slice(0,3),.45),mul(mid,.55)));a[3]*=.86;a[4]*=.86;}rig.tail.softJoints=[path[0],path[2],path[5]].map(q=>q.slice(0,3));tube(path,'skin',group,{seg:48,sides:24});for(let j=0;j<Math.round(2+m.shell*3);j++){let t=.15+j*.13,a=sample(path,t-.08),b=sample(path,t),c=sample(path,t+.07),d=sample(path,t+.15),top=(v,k)=>[v[0],v[1]+v[4]*k,v[2]];const points=[top(a,.60),top(b,1.08),top(c,1.2),top(d,.55)],span=len(sub(points[3],points[0])),w=Math.max(.022,b[3]*.83);plate(...points,family===2&&isHybrid()?Math.min(w,span*.42):w,family===2&&isHybrid()?Math.min(.05,span*.19):.05,'shell',group)}let tip=sample(path,.88);if(m.fin>.30){for(let side of [-1,1]){let a=[tip[0]+.15,tip[1]-.03,tip[2]],b=[tip[0]-.04,tip[1]+.08,tip[2]+side*.14],c=[tip[0]-.20,tip[1]+.17,tip[2]+side*(.16+m.fin*.21)],d=[tip[0]-.42,tip[1]+.28,tip[2]+side*(.21+m.fin*.34)];membrane(a,b,c,d,.09,.029,group);line([a,b,c,d],.009,'light',group)}}else{let a=[tip[0]+.12,tip[1]-.025,tip[2]],b=[tip[0]-.05,tip[1]+.10,tip[2]],c=[tip[0]-.18,tip[1]+.17,tip[2]+.04],d=[tip[0]-.39,tip[1]+.25,tip[2]+.07];plate(a,b,c,d,.08,.039,'shell',group)}}
function growCrown(m){if(m.crest<.55)return;let [lo,hi]=anatomy.head,t=mix(lo,hi,.28),p=sample(bodyPath,t);for(let side of [-1,1]){let a=[p[0],p[1]+p[4]*.72,p[2]+side*p[3]*.67],b=add(a,[-.09,.12,side*.11]),c=add(a,[-.24,.20+m.crest*.16,side*.18]),d=add(a,[-.37,.23+m.crest*.17,side*.24]);horn([a,b,c,d],.038+m.crest*.023)}}
function compileOrgans(){if(!isHybrid())return;let m=expression();growCarapace(m);if(m.fin>.25){let n=Math.min(3,Math.ceil(m.fin*3)),[lo,hi]=anatomy.dorsal;for(let j=0;j<n;j++){let t=mix(hi-.035,lo+.07,j/Math.max(1,n-1));for(let side of [-1,1])organFin(t,side,m,j)}}growLimbs(m);growTail(m);growCrown(m);}
// Apply a common allometry transform to EVERY mesh and its joint anchors. The entire
// organism changes proportions coherently, including plates, eyes, organs and their pivots.
function shapeTransform(){if(!isHybrid())return [1,1,1];let m=expression(),a=archetypes[family];return [clamp(1+(m.elongation-a.elongation)*.48+(m.jaw-a.jaw)*.09,.79,1.36),clamp(1+(m.legs-a.legs)*.034-(m.bend-a.bend)*.14,.77,1.26),clamp(1+(m.spread-a.spread)*.44+(m.shell-a.shell)*.12,.77,1.33)];}

function build(){clearScene();rng=prng(seed);mat=materials();bodyPath=null;anatomy=null;torsoSurface=null;if(family<3){[buildVesper,buildNacre,buildAegis][family]();compileOrgans();if(isHybrid())extraOrgans(expression(),'ground');}else buildExtended(); // deterministic micro-details: bounded ornamental growths, not arbitrary limbs
if(!previewing){$('meshInfo').textContent=`${Math.round(triangles/1000)}K TRI · ${scene.length} MESH`;updateUI();}dirty=false;}
let floor=mesh([-20,-.005,-20,0,1,0,20,-.005,-20,0,1,0,20,-.005,20,0,1,0,-20,-.005,20,0,1,0],[0,2,1,0,3,2],{c:[0,0,0],rough:1,metal:0},'floor',true);
// Arc burst geometry, rendered only for strike and pulse with a separate emissive material.
let effects=[];function makeArc(){let V=[],J=[];for(let i=0;i<=96;i++){let t=i/96,a=-.80+t*3.65,rr=2.05;let w=.07*Math.sin(pi*t)+.012;for(let s of [-1,1])V.push(Math.cos(a)*(rr+s*w),.28+Math.sin(pi*t)*.39,Math.sin(a)*(rr+s*w),0,1,0);if(i<96)J.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}let o=mesh(V,J,{c:[.1,.6,.5],emit:[.2,1,.65],glow:2,rough:.4,metal:0},'fx',true);effects.push(o)}makeArc();
let lightVP=mm(ortho(-4.8,4.8,-4.8,4.8,.1,19),look([4.5,7,4.5],[0,1,0]));
function modelFor(g,t){if(g==='floor')return I();let v=rig[g],m=root;if(v){let a=0,b=0,x=0,lift=0,cycle=t*(2.8+genes[2]*.023),ph=(v.side===1?0:pi)+(v.front?0:pi)+(v.idx||0)*.9;if(motion==='walk'){if(g.startsWith('wing')){x=v.side*(.20+.46*Math.sin(cycle));b=v.side*.09*Math.cos(cycle);}else if(g.startsWith('tentacle')){a=.13*Math.sin(cycle+(v.idx||0)*.84);b=.14*Math.cos(cycle+(v.idx||0)*.84);x=.10*Math.sin(cycle+(v.idx||0)*.63);}else if(g.startsWith('arm')){a=.26*Math.sin(cycle+ph+pi);}else if(g.startsWith('talon')){a=.12+.10*Math.sin(cycle+ph);}else{a=Math.sin(cycle+ph)*.22;if(v.claw||v.hover)a*=.4;}}else if(motion==='strike'){let q=(t%2.4)/2.4,hit=Math.exp(-Math.pow((q-.45)/.13,2));a=(v.front||v.claw?-.42:.12)*hit;b=v.claw?-.25*v.side*hit:0;if(g.startsWith('wing'))x=v.side*.34*hit;if(g.startsWith('tentacle')){a=.22*hit;b=.19*Math.sin((v.idx||0)*1.7)*hit;}}else if(!g.startsWith('tentacle')){a=Math.sin(t*1.8+(v.front?.3:1)+(v.side||0))*.008}if(g==='tail'){a=Math.sin(t*2)*.045;b=Math.sin(t*1.6)*(motion==='walk'?.25:.12)}m=mm(m,mm(translate(...add(v.pivot,[0,lift,0])),mm(rx(x),mm(ry(b),rz(a)))))}return m}
// Articulated ground gait for the CPU sprite renderer. Use the same two-bone
// rest-space weighting and stance/swing shape as the real-time GPU rig.
function softGroundLeg(g,t){
 const r=rig[g],mode=frameInfo[family].locomotion;
 if(motion!=='walk'||!r?.joints||r.hover||hovering()||!['ground','upright','rooted'].includes(mode)||!/leg/i.test(g))return null;
 const [A,B,C]=r.joints,l1=len(sub(B,A)),l2=len(sub(C,B));if(l1<.001||l2<.001)return null;
 const phase=((t*(2.8+genes[2]*.023)/(2*pi)+(r.side===1?0:.5)+(r.gait||0)*.5)%1+1)%1;
 const stance=phase<.58,u=stance?phase/.58:(phase-.58)/.42,smooth=u*u*(3-2*u),edge=.15,v=Math.min(u,1-u)/edge,ease=v<1?edge*v*v*(2-v):Math.min(u,1-u);
 const stride=Math.min(g.startsWith('aLeg')?.24:.22,(l1+l2)*.22),lift=stance?0:Math.min(.16,(l1+l2)*.15)*Math.sin(pi*ease),forward=stride*(stance?1-2*u:-1+2*smooth);
 const target=[C[0]+forward,C[1]+lift-root[13]/Math.max(.001,root[5]),C[2]],hi=l1+l2-.0001,lo=Math.abs(l1-l2)+.0001;
 // Preserve requested foot height while restricting forward reach when possible.
 const dy=target[1]-A[1],dz=target[2]-A[2],maxX=Math.sqrt(Math.max(0,hi*hi-dy*dy-dz*dz));target[0]=A[0]+clamp(target[0]-A[0],-maxX,maxX);
 const delta=sub(target,A),d=clamp(len(delta),lo,hi),dir=len(delta)<1e-6?norm(sub(C,A)):norm(delta),preferred=sub(B,A);let side=sub(preferred,mul(dir,dot(preferred,dir)));if(len(side)<.001)side=cross(dir,Math.abs(dir[1])<.9?[0,1,0]:[1,0,0]);side=norm(side);
 const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along)),J=add(A,add(mul(dir,along),mul(side,height))),E=add(A,mul(dir,d));
 function align(a,b){let u=norm(a),v=norm(b),c=clamp(dot(u,v),-1,1),axis=cross(u,v),s=len(axis);if(s<1e-6){if(c>0)return I();axis=norm(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0]));s=0;c=-1;}else axis=mul(axis,1/s);let [x,y,z]=axis,k=1-c;return new Float32Array([c+x*x*k,y*x*k+z*s,z*x*k-y*s,0,x*y*k-z*s,c+y*y*k,z*y*k+x*s,0,x*z*k+y*s,y*z*k-x*s,c+z*z*k,0,0,0,0,1]);}
 const base=mm(root,translate(...r.pivot)),bone=(a,b,c,d)=>mm(base,mm(translate(...c),mm(align(sub(b,a),sub(d,c)),translate(...mul(a,-1)))));
 return {upper:bone(A,B,A,J),lower:bone(B,C,J,E),stance,phase,lift,rest:C,foot:E};
}
function softLegWeights(o){if(o.softLegWeights)return o.softLegWeights;const joint=rig[o.group].joints,axis=norm(sub(joint[2],joint[0])),b=joint[1],v=o.vertices,weights=new Float32Array(v.length/6);for(let i=0,k=0;i<weights.length;i++,k+=6){const w=clamp(.5+((v[k]-b[0])*axis[0]+(v[k+1]-b[1])*axis[1]+(v[k+2]-b[2])*axis[2])/.18,0,1);weights[i]=w*w*(3-2*w);}return o.softLegWeights=weights;}
function softSkinTransform(a,b,w,x,y,z,h=1){if(!b||w<=0)return transform(a,x,y,z,h);if(w>=1)return transform(b,x,y,z,h);const p=transform(a,x,y,z,h),q=transform(b,x,y,z,h);return [mix(p[0],q[0],w),mix(p[1],q[1],w),mix(p[2],q[2],w),mix(p[3],q[3],w)];}
function draw(o,m,dep,t){gl.bindVertexArray(o.vao);if(dep){gl.uniformMatrix4fv(D.uModel,false,m)}else{gl.uniformMatrix4fv(U.uModel,false,m);let p=o.mat;gl.uniform3fv(U.uColor,p.c);gl.uniform3fv(U.uEmit,p.emit||[0,0,0]);gl.uniform1f(U.uRough,p.rough??.5);gl.uniform1f(U.uMetal,p.metal||0);gl.uniform1f(U.uGlow,(p.glow||0)*(motion==='pulse'?(1.2+Math.sin(t*4)*.45):1));gl.uniform1f(U.uPattern,p.pattern||0);gl.uniform1f(U.uFloor,o===floor?1:0)}gl.drawElements(gl.TRIANGLES,o.count,gl.UNSIGNED_INT,0)}
function render(t=0,thumb=false){if(soft){renderSoft(t,thumb);return}let w=canvas.width,h=canvas.height;if(w<2||h<2)return;let time=thumb?0:t;let q=(time%2.4)/2.4,hit=motion==='strike'&&!thumb?Math.exp(-Math.pow((q-.45)/.12,2)):0,bob=thumb?0:hovering()?Math.sin(time*1.9)*.09:motion==='walk'?Math.sin(time*(5.6+genes[2]*.046))*.025:Math.sin(time*1.9)*.015;root=mm(translate(hit*.21,bob,0),mm(rz(hit*-.07),family===1?scale(1.10+(genes[1]-50)*.0015,.94,1):I()));if(isHybrid())root=mm(root,scale(...shapeTransform()));let a=thumb?.48:az,e=thumb?.30:el,d=thumb?(family===1?7.7:family===2?7:7.05)+(isHybrid()?.85:0):dist,center=[-.05,family===1?1.27:1.18,0];let eye=add(center,[Math.sin(a)*Math.cos(e)*d,Math.sin(e)*d,Math.cos(a)*Math.cos(e)*d]);let vp=mm(perspective(rad(36),w/h,.1,60),look(eye,center));gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depthP);gl.uniformMatrix4fv(D.uLight,false,lightVP);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.4,2.0);for(let o of scene)draw(o,modelFor(o.group,time),true,time);gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(.035,.062,.078,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(mainP);gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniformMatrix4fv(U.uLight,false,lightVP);gl.uniform3fv(U.uEye,eye);gl.uniform1f(U.uTime,time);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depthTex);gl.uniform1i(U.uShadow,0);draw(floor,I(),false,time);for(let o of scene)draw(o,modelFor(o.group,time),false,time);if(hit>.20&&!thumb&&!previewing){effects[0].mat={c:color(activePalette().glow),emit:color(activePalette().glow),glow:hit*2.7,rough:.4,metal:0};draw(effects[0],mm(translate(.5,0,0),scale(.8+hit*.4,1,.8+hit*.4)),false,time)}gl.bindVertexArray(null)}

// CPU fallback: real indexed triangle rasterization, depth buffer, per-vertex lighting.
// No WebGL or external dependencies. Reduced resolution for interactive review.
let bufCanvas=document.createElement('canvas'),bufCtx=bufCanvas.getContext('2d'),softLast=0,rasterOrigin=[120,150];
function transform(m,x,y,z,w=1){return [m[0]*x+m[4]*y+m[8]*z+m[12]*w,m[1]*x+m[5]*y+m[9]*z+m[13]*w,m[2]*x+m[6]*y+m[10]*z+m[14]*w,m[3]*x+m[7]*y+m[11]*z+m[15]*w]}
function renderSoft(t=0,thumb=false){const W=canvas.width,H=canvas.height;if(W<2||H<2)return;const w=Math.min(Math.round(W*1.15),1150),h=Math.round(H*w/W);if(bufCanvas.width!==w||bufCanvas.height!==h){bufCanvas.width=w;bufCanvas.height=h;}let time=thumb?0:t,q=(time%2.4)/2.4,hit=motion==='strike'&&!thumb?Math.exp(-Math.pow((q-.45)/.12,2)):0,bob=thumb?0:hovering()?Math.sin(time*1.9)*.09:motion==='walk'?Math.sin(time*(5.6+genes[2]*.046))*.025:Math.sin(time*1.9)*.015;root=mm(translate(hit*.21,bob,0),mm(rz(hit*-.07),family===1?scale(1.10+(genes[1]-50)*.0015,.94,1):I()));if(motion==='walk'&&!thumb){let c=time*(2.8+genes[2]*.023),mode=frameInfo[family].locomotion;if(mode==='swimmer')root=mm(root,ry(Math.sin(c)*.14));else if(mode==='amorphous')root=mm(root,scale(1+.055*Math.sin(c),1-.075*Math.sin(c),1+.025*Math.sin(c)));else if(mode==='hover'||mode==='radial'||mode==='colonial'||mode==='winged')root=mm(root,rz(Math.sin(c)*.035));}if(isHybrid())root=mm(root,scale(...shapeTransform()));let a=thumb?.48:az,e=thumb?.30:el,d=thumb?(family===1?7.7:family===2?7:7.05)+(isHybrid()?.85:0):dist,center=[-.05,family===1?1.27:1.18,0];let eye=add(center,[Math.sin(a)*Math.cos(e)*d,Math.sin(e)*d,Math.cos(a)*Math.cos(e)*d]);let vp=mm(perspective(rad(36),w/h,.1,60),look(eye,center));function project(p){let v=transform(vp,...p);return [(v[0]/v[3]*.5+.5)*W,(-v[1]/v[3]*.5+.5)*H,v[2]/v[3]]}rasterOrigin=project([0,0,0]);
// Stage background and projected platform grid, then CPU z-buffer foreground.
ctx.clearRect(0,0,W,H);
let img=bufCtx.createImageData(w,h),data=img.data,depth=new Float32Array(w*h);depth.fill(1e9);let light=norm([4,7,4]),fill=norm([-5,3,-4]),rim=norm([-3,2,5]);function tone(x){x=Math.max(0,x);return Math.min(255,Math.round(255*Math.pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1),1/2.2)))}
const pigmentGenome=snapshot(),profile=pigmentProfile(pigmentGenome),shadeAxis=pigmentAxis(pigmentGenome),pigmentPhase=(seed%997)*.0063,pigmentStrength=.45+genes[6]*.005;
let all=scene.slice();if(hit>.20&&!thumb){effects[0].mat={c:color(activePalette().glow),emit:color(activePalette().glow),glow:hit*2.7,rough:.4,metal:0};all.push(effects[0]);}
const legPoses=new Map();
for(let o of all){if(!legPoses.has(o.group))legPoses.set(o.group,softGroundLeg(o.group,time));const leg=legPoses.get(o.group),weights=leg?softLegWeights(o):null,lower=leg?.lower,lowerMVP=lower?mm(vp,lower):null;let m=leg?leg.upper:o===effects[0]?mm(translate(.5,0,0),scale(.8+hit*.4,1,.8+hit*.4)):modelFor(o.group,time),mvp=mm(vp,m),v=o.vertices,inds=o.indices,p=o.mat,n=v.length/6,proj=new Float32Array(n*6),em=p.emit||[0,0,0],glow=(p.glow||0)*(motion==='pulse'?(1.2+Math.sin(time*4)*.45):1);const shell=p===mat.shell,pigmented=shell||p===mat.skin,origin=rig[o.group]?.pivot||[0,0,0],accent=shell?mat.edge.c:mat.dark.c;
// Mesh and materials are immutable for one built genome. Cache only rest-space
// albedo (not lighting or pose), on the current scene; never cache the transient FX.
let albedo=o!==effects[0]?o.softAlbedo:null;
if(!albedo){albedo=new Float64Array(n*3);for(let i=0;i<n;i++){let k=i*6,x=v[k],y=v[k+1],z=v[k+2],grain=1+(Math.sin(x*16+y*21+z*9+Math.sin(y*16)*.5)*.050+Math.sin(x*37+y*52+z*27)*.024)*(p.pattern||0),band=pigmented?pigmentBand(x+origin[0],y+origin[1],z+origin[2],pigmentPhase,profile):0,amount=pigmented?pigmentStrength*(shell?.10+.24*band:.06+.16*band):0,tint=pigmented?(1-(shell?.16:.09)*pigmentStrength*band)*countershadeTone(v[k+3],v[k+4],shadeAxis,shell,pigmentStrength):1;for(let j=0;j<3;j++){let base=(p.c[j]+(accent[j]-p.c[j])*amount)*tint;albedo[i*3+j]=(pigmented?clamp(base,0,1):base)*grain;}}if(o!==effects[0])o.softAlbedo=albedo;}

for(let i=0;i<n;i++){let k=i*6,x=v[k],y=v[k+1],z=v[k+2],weight=weights?weights[i]:0,wm=weight>=1?lower:m,pm=weight>=1?lowerMVP:mvp,blend=weight>0&&weight<1,wp=blend?softSkinTransform(m,lower,weight,x,y,z):transform(wm,x,y,z),c=blend?softSkinTransform(mvp,lowerMVP,weight,x,y,z):transform(pm,x,y,z),nn=norm((blend?softSkinTransform(m,lower,weight,v[k+3],v[k+4],v[k+5],0):transform(wm,v[k+3],v[k+4],v[k+5],0)).slice(0,3)),view=norm(sub(eye,wp.slice(0,3))),nl=Math.max(0,dot(nn,light)),nf=Math.max(0,dot(nn,fill)),f=Math.pow(1-Math.max(0,dot(nn,view)),3),half=norm(add(light,view)),spec=Math.pow(Math.max(0,dot(nn,half)),mix(95,10,p.rough??.5));proj[k]=(c[0]/c[3]*.5+.5)*w;proj[k+1]=(-c[1]/c[3]*.5+.5)*h;proj[k+2]=c[2]/c[3];for(let j=0;j<3;j++){let al=albedo[i*3+j],specColor=mix(.052,al,(p.metal||0)*.74);proj[k+3+j]=tone(al*(.13+[.99,.91,.79][j]*nl*1.08+[.28,.53,.65][j]*nf*.75)*(1-.16*f)+specColor*spec*1.7+[.15,.39,.32][j]*Math.max(dot(nn,rim),0)*f*.50+em[j]*glow);}}
for(let i=0;i<inds.length;i+=3){let ia=inds[i]*6,ib=inds[i+1]*6,ic=inds[i+2]*6,ax=proj[ia],ay=proj[ia+1],bx=proj[ib],by=proj[ib+1],cx=proj[ic],cy=proj[ic+1],den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(den>=-.0001)continue;let minx=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxx=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx))),miny=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxy=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));if(minx>maxx||miny>maxy)continue;let inv=1/den,za=proj[ia+2],zb=proj[ib+2],zc=proj[ic+2];for(let yy=miny;yy<=maxy;yy++)for(let xx=minx;xx<=maxx;xx++){let u=((by-cy)*(xx+.5-cx)+(cx-bx)*(yy+.5-cy))*inv;if(u<0||u>1)continue;let v0=((cy-ay)*(xx+.5-cx)+(ax-cx)*(yy+.5-cy))*inv;if(v0<0||u+v0>1)continue;let s=1-u-v0,z=u*za+v0*zb+s*zc,k=yy*w+xx;if(z>=depth[k])continue;depth[k]=z;let n4=k*4;data[n4]=u*proj[ia+3]+v0*proj[ib+3]+s*proj[ic+3];data[n4+1]=u*proj[ia+4]+v0*proj[ib+4]+s*proj[ic+4];data[n4+2]=u*proj[ia+5]+v0*proj[ib+5]+s*proj[ic+5];data[n4+3]=255;}}}
bufCtx.putImageData(img,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(bufCanvas,0,0,W,H);
}
function genomeFor(s,f=null,p=null){let r=prng(s);let family=f==null?Math.floor(r()*frameIds.length):typeof f==='string'?frameIndex(f):f;if(!Number.isInteger(family)||family<0||family>=frameIds.length)throw Error('Unknown frame');return {schemaVersion:2,frameId:frameIds[family],seed:s>>>0,family,palette:p??Math.floor(r()*6),genes:Array.from({length:7},()=>Math.round(22+r()*68))}}
function clone(v){return JSON.parse(JSON.stringify(v))}
function snapshot(){return {seed,family,palette,genes:[...genes],...(lineage?{lineage:clone(lineage)}:{}),...(fusion?{fusion:clone(fusion)}:{})}}
function assign(v){v=migrated(v);seed=v.seed;family=v.family;palette=v.palette;genes=[...v.genes];lineage=v.lineage?clone(v.lineage):null;fusion=v.fusion?clone(v.fusion):null}
function compact(v){return migrated(v)}
function compose(a,b,base,weight,materialMode){let hash=(Math.imul(a.seed,31)^Math.imul(b.seed,16777619)^Math.round(weight*100)^0x45d9f3b)>>>0,r=prng(hash);let gen=a.genes.map((v,i)=>Math.round(mix(v,b.genes[i],weight)));let ma=genomeMorph(a),mb=genomeMorph(b),m={};for(let k of traitKeys){let d=mix(ma[k],mb[k],weight),variation=(r()-.5)*Math.abs(ma[k]-mb[k])*.26;m[k]=+clamp(d+variation,0,k==='legs'?6:1).toFixed(4)}let aa=ancestryOf(a),bb=ancestryOf(b),ancestry=aa.map((v,i)=>mix(v,bb[i],weight));let scores=ancestry.map((v,i)=>v+(r()-.5)*.06);let frame=scores.indexOf(Math.max(...scores));let ca=genomeColors(a),cb=genomeColors(b),colors={name:'Unified inherited material'};for(let k of ['skin','shell','dark','edge','glow','accent'])colors[k]=materialMode==='base'?ca[k]:materialMode==='donor'?cb[k]:blendHex(ca[k],cb[k],weight);let generation=Math.max(a.lineage?.generation||0,b.lineage?.generation||0)+1;return {schemaVersion:2,frameId:frameIds[frame],seed:hash,family:frame,palette:weight>.5?b.palette:a.palette,genes:gen,lineage:{generation,morph:m,ancestry:Object.fromEntries(frameIds.map((k,i)=>[k,ancestry[i]])),colors},fusion:{a:compact(a),b:compact(b),base:'auto',weight,materialMode}}}
previewing=true;
const cache=new Map(),queue=[],pending=new Set();let last=null;
function motionPose(g,time,moving=false,cast=0,simulationTime=null,actor=null){
 // The cached strike frames represent anticipation, contact and recovery, not fixed seconds left.
 // A committed queue must never display the contact pose before simulation releases the attack.
 if(actor?.dead)return 0;
 if(actor){if(actor.weaponQueue||actor.castQueue||actor.bioPlan||actor.queued||actor.wind>0)return 7;if(cast>0){const duration=Number.isFinite(actor.motionDuration)&&actor.motionDuration>0?actor.motionDuration:.36,progress=clamp(1-cast/duration,0,1);return progress<.40?8:9;}}
 else if(cast>0)return cast>.24?7:cast>.12?8:9;let mode=frameInfo[frameOf(g)].locomotion,continuous=['winged','swimmer','hover','radial','colonial'].includes(mode);if(!moving&&!continuous)return 0;let phase=continuous&&Number.isFinite(simulationTime)?simulationTime:time,step=Math.floor(Math.max(0,phase)*(5.2+(g.genes?.[2]||50)*.042));return 1+step%6;}
function id(g){return JSON.stringify(compact(g))}
function key(g,dir,pose,res=240){return id(g)+'/'+dir+'/'+pose+'/'+res}
// Prioritize the player's current strike and prewarm contact while anticipation is visible.
// The existing 36-job cap and one-bake pump stay unchanged; ordinary requests retain FIFO order.
function enqueueSprite(g,dir,pose,k,priority){
 if(cache.has(k))return;
 let job;
 if(pending.has(k)){if(priority<=0)return;const i=queue.findIndex(q=>q.k===k);if(i<0||queue[i].priority>=priority)return;job=queue.splice(i,1)[0];job.priority=priority;}
 else{if(queue.length>=36){if(priority<=queue[queue.length-1].priority)return;pending.delete(queue.pop().k);}job={g:compact(g),dir,pose,k,priority};pending.add(k);}
 const at=priority>0?queue.findIndex(q=>q.priority<priority):-1;if(at<0)queue.push(job);else queue.splice(at,0,job);
}
function request(g,dir=0,pose=0,priority=0){dir=((dir%4)+4)%4;priority=Number.isFinite(priority)?clamp(Math.floor(priority),0,3):0;const k=key(g,dir,pose),v=cache.get(k);if(v){cache.delete(k);cache.set(k,v);}else enqueueSprite(g,dir,pose,k,priority);if(pose===7&&priority>0)enqueueSprite(g,dir,8,key(g,dir,8),priority);if(v)return v;if(pose>=1&&pose<=6){for(let n of [1,2,3]){for(let sign of [-1,1]){let near=1+((pose-1+sign*n+6)%6),v=cache.get(key(g,dir,near));if(v)return v;}}}return cache.get(key(g,dir,0))||cache.get(key(g,0,0))||null;}
function bake(g,dir=0,pose=0,res=240){res=res===720?720:240;const k=key(g,dir,pose,res);if(cache.has(k))return cache.get(k);let gid=id(g);if(gid!==last){assign(g);previewing=true;build();last=gid;}canvas.width=res;canvas.height=Math.round(res*196/240);az=dir*Math.PI/2+.22;el=.61;dist=(family===1?9.4:family>=3?9.7:8.1)+(isHybrid()?.9:0);motion=pose>=7?'strike':pose?'walk':'idle';let phase=pose>=7?[.68,1.08,1.50][pose-7]||0:pose?(pose-1)*2*pi/6/(2.8+genes[2]*.023):0;renderSoft(phase,false);const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;out.getContext('2d').drawImage(canvas,0,0);const pixels=out.getContext('2d').getImageData(0,0,out.width,out.height).data;let x0=out.width,y0=out.height,x1=-1,y1=-1;for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){if(pixels[(y*out.width+x)*4+3]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}if(x1<0)throw Error('Empty creature raster');const crop=document.createElement('canvas');crop.width=x1-x0+1;crop.height=y1-y0+1;crop.getContext('2d').drawImage(out,x0,y0,crop.width,crop.height,0,0,crop.width,crop.height);crop.anchorX=rasterOrigin[0]-x0;crop.anchorY=rasterOrigin[1]-y0;if(res===240)cache.set(k,crop);if(cache.size>160)cache.delete(cache.keys().next().value);return crop;}
function pump(){if(!queue.length)return;let q=queue.shift();pending.delete(q.k);try{bake(q.g,q.dir,q.pose)}catch(e){console.error('Genesis sprite bake',e)}}
// Expose the original procedural meshes and anatomical attachment points without CPU rasterization.
// Inherited flank markings follow the real swept skin instead of detached ornamental tubes.
function surfaceDetail(){
 if(!torsoSurface)return;
 const m=expression(),[lo,hi]=anatomy.dorsal,mode=frameInfo[family].locomotion;
 if(hi-lo<.08)return;
 const n=genes[3]>65?4:3,metal=family===7||family===2||m.shell>.73,upright=mode==='upright'||mode==='rooted';
 // Low-contrast inherited skin markings should read as pigment, not holes.
 mat.flank={...mat.skin,c:mat.skin.c.map((v,i)=>mix(v,mat.dark.c[i],.32))};
 for(let j=0;j<n;j++){
  const t=mix(lo+.035,hi-.035,(j+.5)/n),p=sample(bodyPath,t);
  if(p[3]<.12||p[4]<.12)continue;
  const d=Math.min(.045,(hi-lo)/n*.29);
  for(const side of [-1,1]){
   const direction=upright?[.34,0,side]:[0,.34,side];
   dorsalInlay(torsoSurface,{direction,start:t-d,end:t+d,half:metal?.10:.115,lens:true,material:metal?'edge':'flank'});
   if(genes[5]>57&&j%2===0){
    dorsalInlay(torsoSurface,{direction,start:t-d*.72,end:t+d*.72,half:.045,lens:true,material:'light',offset:.005});
   }
  }
 }
}
// Sample the actual triangulated torso, including transported ring orientation and LOD.
// Use the same diagonal as tube(): (a,b,c), (b,d,c).
function sampleTorsoSurface(surface,t,angle,offset=0){
 const {vertices,seg,sides}=surface;
 const r=clamp(t,0,1)*seg,j=Math.min(seg-1,Math.floor(r)),v=r-j;
 const turn=((angle/(2*pi))%1+1)%1*sides,k=Math.min(sides-1,Math.floor(turn)),u=turn-k,next=(k+1)%sides;
 const a=(j*sides+k)*6,b=(j*sides+next)*6,c=((j+1)*sides+k)*6,d=((j+1)*sides+next)*6;
 const ids=u+v<=1?[a,b,c]:[b,d,c],weights=u+v<=1?[1-u-v,u,v]:[1-v,u+v-1,1-u];
 const p=[0,0,0],n=[0,0,0];
 for(let i=0;i<3;i++)for(let axis=0;axis<3;axis++){p[axis]+=vertices[ids[i]+axis]*weights[i];n[axis]+=vertices[ids[i]+axis+3]*weights[i];}
 return add(p,mul(norm(n),offset));
}
function fittedDetail(){
 if(!torsoSurface)return;
 let m=expression(),mode=frameInfo[family].locomotion,lo=anatomy.dorsal[0],hi=anatomy.dorsal[1];
 // Use the swept torso's own cross-section basis, rather than an axis-aligned guess.
 function skinPoint(t,a,off=0){return sampleTorsoSurface(torsoSurface,t,a,off);}
 function rib(t,a,w,depth,material){let pts=[];for(let i=0;i<5;i++){let f=i/4,q=skinPoint(t+w*(f-.5),a+(f-.5)*.54,depth*Math.sin(pi*f)+.005);pts.push(P(...q,.003+Math.sin(pi*f)*(.014+m.shell*.013)));}tube(pts,material,'body',{seg:8,sides:6});}
 let n=3+Math.round(m.shell*3),angles=mode==='upright'||mode==='rooted'?[.36,pi-.36]:[.27,pi-.27];for(let i=0;i<n;i++){let t=mix(lo+.018,hi-.018,(i+.5)/n),w=Math.min(.085,(hi-lo)/n*.8);if(sample(bodyPath,t)[3]<.14)continue;for(let a of angles){rib(t,a,w,.012,'dark');if(m.shell>.30)rib(t,a+(a<pi/2?.21:-.21),w*.74,.019,'edge');}}
 if(m.jaw>.38&&mode!=='upright'&&mode!=='rooted'&&mode!=='radial'&&mode!=='amorphous'&&mode!=='colonial'){let a=anatomy.head[0],b=anatomy.head[1];for(let s of [-1,1]){let ang=s===1?-.25:pi+.25,pts=[];for(let i=0;i<5;i++){let t=mix(a+.025,b-.045,i/4),q=skinPoint(t,ang-.10*Math.sin(pi*i/4),.013);pts.push(P(...q,.005+Math.sin(pi*i/4)*.008));}tube(pts,'dark','body',{seg:10,sides:6});}}
 // Close-view dorsal detail follows the existing swept body, no new attachment groups.
 if(meshLOD>=.95){for(let j=0;j<4;j++){let t=mix(lo+.025,hi-.025,(j+.5)/4),w=Math.min(.047,(hi-lo)/8);if(sample(bodyPath,t)[3]<.15)continue;for(let angle of [.78,pi-.78])rib(t,angle,w,.010,m.mineral>.48?"edge":genes[5]>62?"light":"dark");}}
 // Articulated joint collars follow the exact upper/lower skin groups.
 for(let [key,r] of Object.entries(rig)){if(!r.joints)continue;let [a,b,c]=r.joints,axis=norm(sub(c,a)),side=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),up=norm(cross(axis,side)),skin=scene.filter(o=>o.group===key&&o.mat===mat.skin).sort((x,y)=>y.vertices.length-x.vertices.length)[0];if(!skin)continue;let radii=[];for(let i=0;i<skin.vertices.length;i+=6){let d=sub([skin.vertices[i],skin.vertices[i+1],skin.vertices[i+2]],b),along=dot(d,axis);if(Math.abs(along)<.045)radii.push(len(sub(d,mul(axis,along))));}if(radii.length<5)continue;radii.sort((x,y)=>x-y);let radius=clamp(radii[Math.floor(radii.length*.62)]*.96,.045,.29);
 if(m.shell>.35){let pts=[];for(let i=0;i<=8;i++){let t=i/8*2*pi,q=add(b,add(mul(side,Math.cos(t)*radius),mul(up,Math.sin(t)*radius)));pts.push(P(...q,.009+m.shell*.004));}tube(pts,'dark',key,{seg:16,sides:6});}
 }
}
function gpuMaterial(m){let k=Object.keys(mat).find(k=>mat[k]===m);if(!k)return m;let tone=k==='shell'?.74:k==='edge'?.84:k==='skin'?1.02:1;return {...m,c:m.c.map(v=>v*tone),rough:k==='shell'?Math.min(.78,m.rough+.14):k==='edge'?Math.min(.70,m.rough+.10):m.rough,glow:m.glow===undefined?undefined:Math.min(m.glow,k==='eye'?1.25:.95)};}
function emissionSockets(groups,mode){
 let mid=sample(bodyPath,.59),h=sample(bodyPath,mode==='upright'||mode==='rooted'?.74:.94),core={group:0,point:[mid[0]+(mode==='upright'||mode==='rooted'?mid[3]*.72:.08),mid[1]+mid[4]*.48,mid[2]],kind:'core'},head={group:0,point:[h[0]+.045,h[1],h[2]],kind:'head'},limbs=[];
 for(let [key,r] of Object.entries(rig)){let group=groups.indexOf(key),p=null;if(r.softJoints&&r.joints&&!key.startsWith('fin')){group=groups.indexOf(key+'$lower');p=r.joints[2];}else if((key.startsWith('arm')||mode==='rooted'&&/leg/i.test(key))&&r.joints){group=groups.indexOf(key+'$lower');p=r.joints[2];}else if(key.startsWith('tentacle')||r.claw||key.startsWith('wing')||key==='tail'||(mode==='rooted'&&/leg/i.test(key))){let o=scene.filter(o=>o.group===key).sort((a,b)=>b.vertices.length-a.vertices.length)[0];if(o){let best=-1;for(let i=0;i<o.vertices.length;i+=6){let q=[o.vertices[i],o.vertices[i+1],o.vertices[i+2]],d=len(q);if(d>best){best=d;p=q;}}}}if(p&&group>=0)limbs.push({group,point:p,kind:key.startsWith('arm')?'palm':key.startsWith('wing')?'wing':key==='tail'?'tail':mode==='rooted'&&/leg/i.test(key)?'root':r.claw?'claw':'tentacle'});}
 if(!limbs.some(x=>x.kind==='tail')&&expression().tail>.50){limbs.unshift({group:0,point:sample(bodyPath,.045).slice(0,3),kind:'tail'});}if(!limbs.some(x=>x.kind==='root')&&expression().branch>.32){let q=sample(bodyPath,.48),b=expression().branch;limbs.push({group:0,point:[q[0]-.28,q[1]+q[4]*.42+.71+b*.32,q[2]-q[3]*.60-.45],kind:'root'});}return {core,head,limbs:limbs.slice(0,12)};
}
// GPU-only living skeleton: shared coordinates in the rest body, two weights per vertex.
// Transitions follow the longitudinal body axis. The frame's existing geometry is not cut.
function spineWeights(spine,p){
 if(!spine)return [0,0,0];
 let x=p[spine.axis],group=spine.start;
 for(let t of spine.transitions){if(x<t.at-t.width)return [group,group,0];if(x<=t.at+t.width){let w=clamp((x-t.at+t.width)/(2*t.width),0,1);return [group,t.to,w*w*(3-2*w)];}group=t.to;}
 return [group,group,0];
}
function compileSpine(groups,mode,m){
 if(!['ground','winged','swimmer','upright','rooted','hover'].includes(mode))return null;
 const upright=['upright','rooted','hover'].includes(mode),axis=upright?1:0,spine={axis,start:0,transitions:[],bones:[],jaw:null};
 const addBone=(kind,t,parent)=>{if(groups.length>=48)return 0;let pivot=sample(bodyPath,t).slice(0,3),group=groups.length;groups.push('spine'+kind);spine.bones.push({kind,group,parent,pivot});return group;};
 const boundary=(t,to,width)=>{if(to)spine.transitions.push({at:sample(bodyPath,t)[axis],to,width});};
 // Only the continuous swimmer bodies need rear joints. A separate tail already has its own rig.
 if(mode==='swimmer'&&groups.length<=44){let rear=addBone('Rear',.46,0),tail=addBone('Tail',.25,rear);spine.start=tail;boundary(.25,rear,.14);spine.transitions.push({at:sample(bodyPath,.46)[axis],to:0,width:.16});}
 let neck=0,head=0;
 if(!upright&&mode!=='ground'||!upright&&m.jaw>=.38){neck=addBone('Neck',.62,0);boundary(.62,neck,.13);}
 if(groups.length<48){let at=upright?.74:.78;head=addBone('Head',at,neck||0);boundary(at,head,upright?.10:.12);}
 if(!head&&!neck&&!spine.bones.length)return null;
 // A jaw is an actual lower hinged organ, not a facial expression texture. Avoid assigning mouths to plant, radial or armored low-jaw forms.
 if(!upright&&m.jaw>=.38&&head&&groups.length<48){
  let a=sample(bodyPath,.79),b=sample(bodyPath,.85),c=sample(bodyPath,.92),d=sample(bodyPath,.985),at=q=>[q[0],q[1]-q[4]*.76-.025,q[2]],A=at(a),B=at(b),C=at(c),D=at(d),group=groups.length,key='spineJaw';
  groups.push(key);spine.jaw={group,parent:head,pivot:A};
  tube([P(...A,.035,.028),P(...B,Math.max(.035,b[3]*.65),.057),P(...C,Math.max(.027,c[3]*.60),.047),P(...D,.005,.005)],'skin',key,{sides:18,seg:22});
  plate(A,add(B,[0,-.028,0]),add(C,[0,-.021,0]),D,Math.max(.045,b[3]*.50),.032,'shell',key,[0,1,0]);
  for(let side of [-1,1])for(let t of [.855,.90,.94]){let p=sample(bodyPath,t),q=at(p);q[2]+=side*p[3]*.49;horn([q,add(q,[.025,.05,0]),add(q,[.04,.085+.035*m.jaw,0])],.023,key);}
 }
 spine.transitions.sort((a,b)=>a.at-b.at);
 for(let i=0;i<spine.transitions.length;i++){let t=spine.transitions[i],prev=spine.transitions[i-1],next=spine.transitions[i+1];if(prev)t.width=Math.min(t.width,(t.at-prev.at)*.44);if(next)t.width=Math.min(t.width,(next.at-t.at)*.44);t.width=Math.max(.001,t.width);}
 return spine;
}
function bindSpine(spine,s){if(!spine||s.group!==0)return s;let [group,group2,weight]=spineWeights(spine,s.point);return {...s,group,group2,weight};}
function meshData(g,detail=1){
 assign(g);previewing=true;motion='idle';root=I();meshLOD=detail;try{build();if(detail>=.72){surfaceDetail();fittedDetail();}}finally{meshLOD=1;}last=null;
 const groups=['body',...Object.keys(rig).filter(k=>k!=='body')];for(let g of Object.keys(rig))if(rig[g].joints)groups.push(g+'$lower');
 const mode=frameInfo[family].locomotion,m=expression();let spine;meshLOD=detail;try{spine=compileSpine(groups,mode,m);}finally{meshLOD=1;}
 for(let key of Object.keys(rig)){let r=rig[key];if(r.softJoints&&!r.joints&&groups.length<48){r.joints=r.softJoints;groups.push(key+'$lower');}if(spine)r.spineBind=spineWeights(spine,r.pivot);}
 const profile=pigmentProfile(g),shadeAxis=pigmentAxis(g);
 const parts=scene.map(o=>({vertices:o.vertices,indices:o.indices,group:Math.max(0,groups.indexOf(o.group)),mat:gpuMaterial(o.mat),...((o.mat===mat.skin||o.mat===mat.shell)?{pigment:{kind:o.mat===mat.shell?'shell':'skin',origin:rig[o.group]?.pivot||[0,0,0],accent:o.mat===mat.shell?mat.edge.c:mat.dark.c,phase:(seed%997)*.0063,profile,shadeAxis,strength:.45+genes[6]*.005}}:{}),...(o.group==='body'&&spine?{spine}:{}),...(rig[o.group]?.joints?{group2:groups.indexOf(o.group+'$lower'),joints:rig[o.group].joints}:{})}));
 const bodyScale=family===1?[1.10+(genes[1]-50)*.0015,.94,1]:[1,1,1],shape=shapeTransform(),factors=bodyScale.map((x,i)=>x*shape[i]);
 let socket;if(rig.arm1){socket={group:groups.indexOf('arm1$lower'),point:[...rig.arm1.joints[2]],kind:'grip'};}else{let q=sample(bodyPath,.43);socket={group:0,point:[q[0],q[1]+q[4]*.46,q[2]+q[3]*.98],kind:'harness'};}
 const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(let o of scene){let p=rig[o.group]?.pivot||[0,0,0];for(let i=0;i<o.vertices.length;i+=6)for(let j=0;j<3;j++){let v=(o.vertices[i+j]+p[j])*factors[j];bounds.min[j]=Math.min(bounds.min[j],v);bounds.max[j]=Math.max(bounds.max[j],v);}}
 let emitters=emissionSockets(groups,mode);emitters={head:bindSpine(spine,emitters.head),core:bindSpine(spine,emitters.core),limbs:emitters.limbs.map(s=>bindSpine(spine,s)),...(spine?.jaw?{jaw:{group:spine.jaw.group,point:sample(bodyPath,.94).slice(0,3).map((x,i)=>i===1?x-.12:x),kind:'jaw'}}:{})};
 return {parts,groups,rig:clone(rig),spine,factors,mode,hover:hovering(),socket:bindSpine(spine,socket),emitters,bounds,triangles,genes:[...genes],frameId:frameIds[family]};
}

// Low-frequency inherited pigmentation in rest coordinates. The local rig pivot
// keeps markings continuous across adjacent meshes. Baked once per generated mesh;
// smooth periodic polynomials avoid per-vertex allocations and trigonometry.
// Family-specific rest-space pigment direction and curvature, inherited through ancestry.
const pigmentProfiles=[
 [.82,.16,.22,.12],[.24,.65,.62,.19],[1.12,.19,.48,.06],
 [.29,.91,.16,.14],[.56,.19,.95,.16],[.38,.58,.78,.23],
 [.18,.76,.43,.24],[.35,1.25,.25,.045],[.24,.61,.89,.30],
 [.71,.33,.72,.25],[.47,.53,.53,.32],[.88,.78,.32,.18]
];
function pigmentProfile(g){
 const a=ancestryOf(g),p=[0,0,0,0];
 for(let i=0;i<a.length;i++)for(let j=0;j<4;j++)p[j]+=a[i]*pigmentProfiles[i][j];
 return p;
}
// Anatomical countershading is baked in rest space, never driven by the light or pose.
// Horizontal bodies darken along the back; upright/rooted bodies darken posteriorly.
// A missing axis preserves the legacy pigment contract for unrelated pack callers.
function pigmentAxis(g){const mode=frameInfo[frameOf(g)].locomotion;return ['upright','rooted','hover'].includes(mode)?[-1,0]:[0,1];}
function countershadeTone(nx,ny,axis,shell,strength){if(!axis)return 1;let d=clamp(.5+.5*(nx*axis[0]+ny*axis[1]),0,1);d=d*d*(3-2*d);return 1+strength*(shell?.10-.34*d:.24-.44*d);}
function pigmentBand(x,y,z,phase,profile){
 if(profile)z=Math.abs(z);
 let f=z*.49-x*.22;f-=Math.floor(f);let t=f<.5?f*2:(1-f)*2;
 f=profile?x*profile[0]+y*profile[1]+z*profile[2]+phase*.159+profile[3]*t*t*(3-2*t):x*.54+y*.25+z*.35+phase*.159+.09*t*t*(3-2*t);
 f-=Math.floor(f);t=f<.5?f*2:(1-f)*2;return t*t*(3-2*t);
}
function packGPU(parts){
 const nv=parts.reduce((s,p)=>s+p.vertices.length/6,0),ni=parts.reduce((s,p)=>s+p.indices.length,0),v=new Float32Array(nv*17),idx=new Uint32Array(ni);let offset=0,j=0;
 for(let p of parts){const m=p.mat,c=m.c,em=m.emit||[0,0,0],glow=m.glow||0,joint=p.joints,raw=p.vertices,g1=p.group||0,g2=p.group2??g1,pig=p.pigment,origin=pig?.origin,accent=pig?.accent,shell=pig?.kind==='shell',strength=pig?.strength;let ax=0,ay=0,az=0,bx=0,by=0,bz=0;if(joint){ax=joint[2][0]-joint[0][0];ay=joint[2][1]-joint[0][1];az=joint[2][2]-joint[0][2];let d=Math.hypot(ax,ay,az)||1;ax/=d;ay/=d;az/=d;[bx,by,bz]=joint[1];}
 for(let k=0;k<raw.length;k+=6){let z=(offset+k/6)*17;v[z]=raw[k];v[z+1]=raw[k+1];v[z+2]=raw[k+2];v[z+3]=raw[k+3];v[z+4]=raw[k+4];v[z+5]=raw[k+5];if(pig){let band=pigmentBand(raw[k]+origin[0],raw[k+1]+origin[1],raw[k+2]+origin[2],pig.phase,pig.profile),amount=strength*(shell?.10+.24*band:.06+.16*band),tone=(1-(shell?.16:.09)*strength*band)*countershadeTone(raw[k+3],raw[k+4],pig.shadeAxis,shell,strength);v[z+6]=pig.shadeAxis?clamp((c[0]+(accent[0]-c[0])*amount)*tone,0,1):(c[0]+(accent[0]-c[0])*amount)*tone;v[z+7]=pig.shadeAxis?clamp((c[1]+(accent[1]-c[1])*amount)*tone,0,1):(c[1]+(accent[1]-c[1])*amount)*tone;v[z+8]=pig.shadeAxis?clamp((c[2]+(accent[2]-c[2])*amount)*tone,0,1):(c[2]+(accent[2]-c[2])*amount)*tone;}else{v[z+6]=c[0];v[z+7]=c[1];v[z+8]=c[2];}v[z+9]=em[0]*glow;v[z+10]=em[1]*glow;v[z+11]=em[2]*glow;v[z+12]=m.rough??.5;v[z+13]=m.metal||0;if(p.spine){let [a,b,w]=spineWeights(p.spine,[raw[k],raw[k+1],raw[k+2]]);v[z+14]=a;v[z+15]=b;v[z+16]=w;}else{v[z+14]=g1;v[z+15]=g2;let weight=joint?Math.max(0,Math.min(1,.5+((raw[k]-bx)*ax+(raw[k+1]-by)*ay+(raw[k+2]-bz)*az)/.18)):0;v[z+16]=weight*weight*(3-2*weight);}}
 for(let n of p.indices)idx[j++]=offset+n;offset+=raw.length/6;
 }return {v,idx};
}
global.DNAVisual={meshData,sweepBasis,sampleTorsoSurface,packGPU,spineWeights,pure:genomeFor,combine:(a,b,w=.35)=>compact(compose(a,b,'auto',w,'blend')),compact,request,bake,pump,morph:genomeMorph,colors:genomeColors,frames:frameInfo,migrate:migrated,motionPose,diagnose(g){assign(g);previewing=true;motion='idle';root=I();build();last=null;return {triangles,meshes:scene.length,finite:scene.every(o=>o.vertices.every(Number.isFinite)),bounds:scene.reduce((b,o)=>{for(let i=0;i<o.vertices.length;i+=6){let v=transform(modelFor(o.group,0),o.vertices[i],o.vertices[i+1],o.vertices[i+2]);for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],v[k]);b.max[k]=Math.max(b.max[k],v[k]);}}return b},{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]})};}};})(globalThis);
