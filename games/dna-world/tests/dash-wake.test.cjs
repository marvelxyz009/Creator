// Capture production additive ribbon vertices from an actual E.step dodge event.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={},doc={createElement:()=>({getContext:()=>({})})};
new Function('document','performance','globalThis',fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'))(doc,performance,scope);
const V=scope.DNAVisual,E=require('../src/engine.js')(V,require('../src/skill-dna.js')(),require('../src/matter-dna.js')(),require('../src/world-dna.js')(),require('../src/ecology-dna.js')(),require('../src/memory-dna.js')()),create=require(process.env.DNA_GPU_SOURCE||'../src/gpu-scene.js');
let numbers=1;const constants={},uploads=[];const gl=new Proxy({}, {get(o,k){if(k==='bufferSubData')return(_,offset,data,start,length)=>{if(data instanceof Float32Array&&Number.isInteger(length)&&length%7===0)uploads.push(Array.from(data.subarray(start,start+length)));};if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k==='getUniformLocation')return(_,name)=>name;if(k==='getShaderInfoLog'||k==='getProgramInfoLog')return()=>'';if(String(k).match(/^[A-Z0-9_]+$/)){if(!constants[k])constants[k]=numbers++;return constants[k];}if(String(k).startsWith('create'))return()=>({id:numbers++});return()=>{};}});
const canvas={width:0,height:0,getContext:()=>gl,getBoundingClientRect:()=>({width:960,height:640}),addEventListener(){}};
const close=(a,b,eps=2e-5)=>Math.abs(a-b)<eps;
const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])/2);
function wake(){for(const data of uploads){for(let i=0;i+42<=data.length;i+=7){if([0,1,2,3,4,5].every(j=>close(data[i+j*7+3],.55)&&close(data[i+j*7+4],.82)&&close(data[i+j*7+5],.78))){const v=j=>data.slice(i+j*7,i+j*7+3);return [midpoint(v(0),v(1)),midpoint(v(2),v(5))];}}}assert.fail('dash ribbon not submitted');}
let count=0;
for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){
 const w=E.create(73201,0,'adaptive','stilldunes'),s=create(canvas,V,{adaptive:false});s.setQualityProfile(0);w.enemies=[];w.reviewHideWeapon=true;
 E.step(w,{x:dx,y:dy,dodge:true},1/60);const f=w.effects.find(f=>f.kind==='dash'&&f.sourceId===-1);assert(f,'actual dodge emits dash');const n=Math.hypot(dx,dy);assert(close(Math.cos(f.a),dx/n)&&close(Math.sin(f.a),dy/n),'engine heading');
 for(const altitude of [0,-14])for(const age of [.15,.65]){
  w.effects=[{...f,altitude,life:f.max*(1-age)}];uploads.length=0;s.render(w,w.clock,E,w.clock);const [a,b]=wake(),x=b[0]-a[0],z=b[2]-a[2];
  assert(close(a[0],f.x/28)&&close(a[2],f.y/28),'wake stays at launch point');assert(close(a[1],altitude/28+.38)&&close(b[1],altitude/28+.9),'altitude preserved');assert(close(x*dx/n+z*dy/n,-(.65+.35*age))&&close(x*dy/n-z*dx/n,0),'wake trails opposite committed dodge');count++;
 }
 s.stop();
}
console.log('Directional dash wake',count,'render traces passed (actual dodge heading; controlled altitude/age)');
