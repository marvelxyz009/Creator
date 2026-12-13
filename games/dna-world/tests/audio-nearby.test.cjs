const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(process.env.DNA_AUDIO_SOURCE||path.join(__dirname,'../src/audio-dna.js'),'utf8');
async function fixture(){let ctx,voices=0;const pans=[],param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}}),node=()=>({gain:param(),frequency:param(),pan:param(),Q:param(),connect(){},disconnect(){},start(){},stop(){}});
 class AudioContext{constructor(){ctx=this;this.currentTime=0;this.sampleRate=8000;this.destination={}}async resume(){}createGain(){return node()}createOscillator(){voices++;return node()}createBufferSource(){voices++;return node()}createStereoPanner(){let n=node();pans.push(n.pan);return n;}createBiquadFilter(){return node()}createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}}}
 const scope={AudioContext};new Function('globalThis',source)(scope);const A=scope.DNAAudio;assert(await A.toggle());
 const actor=(id,x,y=0,altitude=0)=>({id,x,y,altitude,genome:{family:0}}),p=actor(-1,0),V={frames:[{locomotion:'ground'}]},w={p,enemies:[],clock:0,status:'playing',region:{id:'stilldunes'}};
 return {w,p,actor,pans,voices:()=>voices,tick(t){w.clock=t;ctx.currentTime=t;A.processWorld(w,V);}};
}
async function main(){let checks=0;
 // A high airborne actor must not displace a genuinely nearby ground walker.
 {let f=await fixture(),a=f.actor(1,1,0,140),b=f.actor(2,20),c=f.actor(3,30);f.w.enemies=[a,b,c];f.tick(0);c.x=60;f.tick(.1);assert.equal(f.voices(),1);assert(Math.abs(f.pans[0].value-60/170)<1e-12);checks++;}
 // Same horizontal position but outside the 3D range cannot occupy a slot.
 {let f=await fixture(),a=f.actor(1,0,0,150),b=f.actor(2,20),c=f.actor(3,30);f.w.enemies=[a,b,c];f.tick(0);c.x=60;f.tick(.1);assert.equal(f.voices(),1);checks++;}
 // Stable ID ties choose the same pair regardless of array order.
 for(let reverse of [false,true]){let f=await fixture(),a=f.actor(1,30),b=f.actor(2,-30),c=f.actor(3,0,30);f.w.enemies=reverse?[c,b,a]:[a,b,c];f.tick(0);a.x=60;c.y=60;b.x=-30;f.tick(.1); // only b remains in the nearest pair; ties at 60 choose a
 assert.equal(f.voices(),1);assert(Math.abs(f.pans[0].value-60/170)<1e-12);checks++;}
 // An actor dropped from the nearest pair must not sound from stale displacement on reentry.
 {let f=await fixture(),a=f.actor(1,20),b=f.actor(2,30),c=f.actor(3,100);f.w.enemies=[a,b,c];f.tick(0);a.x=200;f.tick(.1);a.x=50;b.x=200;c.x=200;f.tick(.2);assert.equal(f.voices(),0);a.x=80;f.tick(.3);assert.equal(f.voices(),1);checks++;}
 // Unchanged clock never emits duplicate voices and dead actors are ignored.
 {let f=await fixture(),a=f.actor(1,5),b=f.actor(2,10),c=f.actor(3,20);a.dead=true;f.w.enemies=[a,b,c];f.tick(0);c.x=50;f.tick(.1);assert.equal(f.voices(),1);c.x=80;f.tick(.1);assert.equal(f.voices(),1);checks++;}
 console.log('Spatial nearby audio',checks,'checks passed');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
