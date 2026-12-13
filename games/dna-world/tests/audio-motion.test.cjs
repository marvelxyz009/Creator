const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(process.env.DNA_AUDIO_SOURCE||path.join(__dirname,'../src/audio-dna.js'),'utf8'),scope={};new Function('globalThis',source)(scope);const A=scope.DNAAudio;let checks=0;
function trace(mode,points){let state,steps=[];for(const [i,p] of points.entries()){let r=A.footstepSample(state,{x:0,y:0,altitude:0,...p},p.mode||mode,p.clock??i/10);state=r.state;steps.push(r.step);}return {state,steps};}
function check(mode,points,expected){assert.deepEqual(trace(mode,points).steps,expected);checks++;}
check('swimmer',[{altitude:-5},{altitude:-25},{altitude:-47},{altitude:-47}],[false,false,true,false]);
check('swimmer',[{altitude:-60},{altitude:-40},{altitude:-18}],[false,false,true]);
check('swimmer',[{waterborne:true},{waterborne:true,x:30,altitude:-20},{waterborne:true,x:36,altitude:-28}],[false,false,true]);
check('swimmer',[{waterborne:true},{waterborne:true,x:42}],[false,true]);
check('winged',[{altitude:10,flightActive:true},{altitude:30,flightActive:true},{altitude:46,flightActive:true}],[false,false,true]);
check('winged',[{altitude:10,flightActive:false},{altitude:60,flightActive:false}],[false,false]);
check('ground',[{},{x:24},{x:25}],[false,false,true]);
check('ground',[{},{x:24},{x:40,altitude:20},{x:50},{x:75}],[false,false,false,false,true]);
check('ground',[{},{x:24},{x:40,waterborne:true,mode:'swimmer'},{x:70,waterborne:true,mode:'swimmer'}],[false,false,false,false]);
check('swimmer',[{altitude:-5},{altitude:-100},{altitude:-110}],[false,false,false]);
check('swimmer',[{altitude:-5},{altitude:-50,dodge:.7},{altitude:-60}],[false,false,false]);
check('swimmer',[{altitude:-5},{altitude:-50,clock:1},{altitude:-60,clock:1.1}],[false,false,false]);
check('swimmer',[{altitude:-5},{altitude:-50,dead:true}],[false,false]);
check('swimmer',[{altitude:-5},{altitude:-50,clock:0},{altitude:-47,clock:.1}],[false,false,true]);
check('swimmer',[{altitude:-5},{altitude:-40},{altitude:-55},{altitude:-85}],[false,false,true,false]);
console.log('Spatial motion audio',checks,'checks passed');
// End-to-end simulation displacement -> real audio controller, native nodes mocked.
const vm=require('node:vm'),html=fs.readFileSync(process.env.DNA_PLAY_SOURCE||path.join(__dirname,'../play.html'),'utf8'),scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const sim={console,performance,document:{createElement:()=>({getContext:()=>({})})}};vm.createContext(sim);
for(const i of [0,1,2,3,4,5,8])vm.runInContext(scripts[i],sim);
const V=sim.DNAVisual,E=sim.makeDNAEngine(V);
async function runLive(){
 for(const [family,region,x,y,input] of [[1,'glasswater',177,177,{dive:true}],[4,'stilldunes',55,55,{lift:true}]]){
  let ctx,voices=0;const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}}),node=()=>({gain:param(),frequency:param(),pan:param(),Q:param(),connect(){},disconnect(){},start(){},stop(){}});
  class AudioContext{constructor(){ctx=this;this.currentTime=0;this.sampleRate=8000;this.destination={}}async resume(){}createGain(){return node()}createOscillator(){voices++;return node()}createBufferSource(){voices++;return node()}createStereoPanner(){return node()}createBiquadFilter(){return node()}createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}}}
  let audio={AudioContext};new Function('globalThis',source)(audio);let S=audio.DNAAudio;assert(await S.toggle());
  let w=E.create(73201,family,'adaptive',region);Object.assign(w.p,{x,y,energy:100});for(let a of w.enemies){a.x=1350;a.y=800;}
  for(let i=0;i<84;i++){E.step(w,input,1/60);ctx.currentTime=w.clock;S.processWorld(w,V);let before=voices;S.processWorld(w,V);assert.equal(voices,before);}
  assert.equal(w.status,'playing');assert(Math.abs(w.p.altitude)>84);assert(Math.hypot(w.p.x-x,w.p.y-y)<.001);assert(voices>=2&&voices<=4,`family ${family}, height ${w.p.altitude}, voices ${voices}`);console.log('Live vertical motion',family,w.p.altitude.toFixed(3),voices,'movement voices');checks++;
 }
 console.log('All',checks,'spatial motion checks passed');
}
runLive().catch(e=>{console.error(e);process.exitCode=1});
