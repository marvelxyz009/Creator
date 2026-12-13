const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(process.env.DNA_AUDIO_SOURCE||path.join(__dirname,'../src/audio-dna.js'),'utf8');
function fixture(){let ctx,voices=0;const resumes=[],targets=[],param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){targets.push(v)}}),node=()=>({gain:param(),frequency:param(),pan:param(),Q:param(),connect(){},disconnect(){},start(){},stop(){}});
 class AudioContext{constructor(){ctx=this;this.currentTime=0;this.sampleRate=8000;this.destination={}}resume(){return new Promise((resolve,reject)=>resumes.push({resolve,reject}))}createGain(){return node()}createOscillator(){voices++;return node()}createBufferSource(){voices++;return node()}createStereoPanner(){return node()}createBiquadFilter(){return node()}createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}}}
 const scope={AudioContext};new Function('globalThis',source)(scope);const A=scope.DNAAudio,p={x:0,y:0,genome:{family:0}},w={p,enemies:[],clock:0,status:'playing',region:{id:'lumen'}},V={frames:[{locomotion:'ground'}]};
 return {A,resumes,targets,w,p,voices:()=>voices,time(t){ctx.currentTime=t;},tick(t,x){ctx.currentTime=t;w.clock=t;p.x=x;A.processWorld(w,V);},async on(){let q=A.toggle();resumes.at(-1).resolve();assert.equal(await q,true);}};
}
async function main(){let n=0;
 {let f=fixture(),a=f.A.toggle(),b=f.A.toggle();assert.equal(f.resumes.length,1);assert.equal(await b,false);f.resumes[0].resolve();assert.equal(await a,false);assert.equal(f.A.isEnabled(),false);assert.equal(f.targets.at(-1),0);n++;}
 {let f=fixture(),a=f.A.toggle();assert.equal(await f.A.toggle(),false);let c=f.A.toggle();f.resumes[1].resolve();assert.equal(await c,true);f.resumes[0].reject(new Error('stale'));assert.equal(await a,true);assert.equal(f.A.isEnabled(),true);assert.equal(f.targets.at(-1),.12);n++;}
 {let f=fixture(),a=f.A.toggle();f.resumes[0].reject(new Error('blocked'));assert.equal(await a,false);assert.equal(f.A.isEnabled(),false);await f.on();n++;}
 {let f=fixture(),fx={kind:'impact',x:0,y:0};f.A.process([fx],f.p);await f.on();f.A.process([fx],f.p);assert.equal(f.voices(),0);f.A.process([{...fx}],f.p);assert.equal(f.voices(),2);n++;}
 {let f=fixture();await f.on();f.tick(0,0);f.tick(.1,20);assert.equal(f.voices(),0);assert.equal(await f.A.toggle(),false);let fx={kind:'impact',x:0,y:0};f.A.process([fx],f.p);f.tick(.2,35);await f.on();f.tick(.3,40);f.A.process([fx],f.p);assert.equal(f.voices(),0);f.tick(.4,70);assert.equal(f.voices(),2);n++;}
 console.log(n+' audio mute/resume lifecycle checks passed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
