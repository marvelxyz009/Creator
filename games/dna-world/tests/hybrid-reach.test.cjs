const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,...['skill','matter','world','ecology','memory'].map(x=>require('../src/'+x+'-dna.js')())),create=require('../src/gpu-scene.js');
let serial=1;const constants={};const gl=new Proxy({}, {get(o,k){if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=serial++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:serial++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
for(const frame of [0,2])for(const label of ['straight','attack','turn','pivot']){
 const w=E.create(73201,frame,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});w.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,1,1),.35);s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 let prev,clamps=0,stance=0,slip=0,peak=0,err=0,flags=0,by={},ymin=Infinity,ymax=-Infinity;
 for(let i=0;i<120;i++){E.step(w,label==='turn'?{x:i<40?1:-1,y:i<80?0:1}:label==='pivot'?(i<30?{x:1}:i<60?{}:{x:-1,y:.3}):{x:1,attack:label==='attack'&&(i===45||i===75)},1/60);if(label==='pivot'&&i===45)w.p.dir=2.7;s.render(w,w.clock,E,w.clock);let f=s.emitterDiagnostics().find(x=>x.id===-1).feet;
 for(let j=0;j<f.length;j++){let q=f[j],p=prev?.[j];if(q.clamped){clamps++;by[q.kind]=(by[q.kind]||0)+1;if(q.stance)stance++;}if(q.stance){ymin=Math.min(ymin,q.p[1]);ymax=Math.max(ymax,q.p[1]);}if(p){peak=Math.max(peak,Math.hypot(...q.p.map((v,k)=>v-p.p[k])));if(q.stance&&p.stance)slip+=Math.hypot(q.p[0]-p.p[0],q.p[2]-p.p[2]);}}
 s.render(w,w.clock+.001,E,w.clock);let rep=s.emitterDiagnostics().find(x=>x.id===-1).feet;err=Math.max(err,...f.map((q,j)=>Math.hypot(...q.p.map((v,k)=>v-rep[j].p[k]))));flags+=f.filter((q,j)=>q.clamped!==rep[j].clamped||q.stance!==rep[j].stance).length;prev=rep;}
 assert.equal(prev.length,4);assert.equal(clamps,0,'hybrid reach '+frame+'/'+label);assert.equal(flags,0,'paused flags');assert(err<1e-5,'paused pose');
 const budget={0:{straight:[.392,1e-6],attack:[.705,3.053],turn:[1.128,7.900],pivot:[.600,7.297]},2:{straight:[.441,1e-6],attack:[.675,3.113],turn:[1.275,10.718],pivot:[.902,9.985]}}[frame][label];
 assert(peak<=budget[0]&&slip<=budget[1],'bounded motion '+frame+'/'+label);if(label!=='attack')assert(ymax-ymin<1e-5,'dry support height');
 console.log(JSON.stringify({frame,label,legs:prev.length,clamps,stance,by,slip,peak,err,flags,ydrift:ymax-ymin}));s.stop();}

 // Grounded biped hybrids: stronger moving contact retention without changing stationary support.
 for(const frame of [3,6,7])for(const label of ['straight','attack','turn','pivot','sprint']){
 const w=E.create(73201,frame,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});w.p.genome=V.combine(V.pure(73201,frame,0),V.pure(73202,1,1),.35);s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 let prev,clamps=0,slip=0,peak=0,err=0,flags=0,ymin=Infinity,ymax=-Infinity;
 for(let i=0;i<120;i++){E.step(w,label==='turn'?{x:i<40?1:-1,y:i<80?0:1}:label==='pivot'?(i<30?{x:1}:i<60?{}:{x:-1,y:.3}):{x:1,sprint:label==='sprint',attack:label==='attack'&&(i===45||i===75)},1/60);if(label==='pivot'&&i===45)w.p.dir=2.7;s.render(w,w.clock,E,w.clock);let f=s.emitterDiagnostics().find(x=>x.id===-1).feet;
 for(let j=0;j<f.length;j++){let q=f[j],p=prev?.[j];if(q.clamped)clamps++;if(q.stance){ymin=Math.min(ymin,q.p[1]);ymax=Math.max(ymax,q.p[1]);}if(p){peak=Math.max(peak,Math.hypot(...q.p.map((v,k)=>v-p.p[k])));if(q.stance&&p.stance)slip+=Math.hypot(q.p[0]-p.p[0],q.p[2]-p.p[2]);}}
 s.render(w,w.clock+.001,E,w.clock);let rep=s.emitterDiagnostics().find(x=>x.id===-1).feet;err=Math.max(err,...f.map((q,j)=>Math.hypot(...q.p.map((v,k)=>v-rep[j].p[k]))));flags+=f.filter((q,j)=>q.clamped!==rep[j].clamped||q.stance!==rep[j].stance).length;prev=rep;}
 assert.equal(prev.length,2);assert.equal(clamps,0,'biped hybrid reach '+frame+'/'+label);assert.equal(flags,0,'biped hybrid paused flags');assert(err<1e-5,'biped hybrid paused pose');
 const budget={3:{straight:[.281,.109],attack:[.281,1.360],turn:[.281,1.125],pivot:[.281,.914],sprint:[.365,1e-6]},6:{straight:[.281,1e-6],attack:[.281,1.075],turn:[.281,.779],pivot:[.281,1.352],sprint:[.331,1e-6]},7:{straight:[.281,1e-6],attack:[.281,.771],turn:[.281,.723],pivot:[.281,.661],sprint:[.425,1e-6]}}[frame][label];
 assert(peak<=budget[0]&&slip<=budget[1],'biped hybrid bounded motion '+frame+'/'+label+' '+slip+' '+peak);if(label!=='attack'&&label!=='sprint')assert(ymax-ymin<1e-5,'biped hybrid dry support height');
 console.log(JSON.stringify({frame,label,legs:prev.length,clamps,slip,peak,err,flags,ydrift:ymax-ymin}));s.stop();}
