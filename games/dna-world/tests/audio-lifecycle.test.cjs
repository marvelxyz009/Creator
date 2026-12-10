// Real synthesis controller against a deterministic Web Audio API mock; not a listening test.
const fs=require("node:fs"),path=require("node:path");
async function runAudio(source){
 let checks=0;const ok=(c,m)=>{if(!c)throw Error(m);checks++};let context,created=[],stops=0,disconnects=0,scans=0;
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 const node=()=>({gain:param(),frequency:param(),pan:param(),Q:param(),connect(){},disconnect(){disconnects++}});
 function voice(){let n={...node(),start(){},stop(){stops++}};created.push(n);return n;}
 class AudioContext{constructor(){context=this;this.currentTime=0;this.sampleRate=8000;this.destination={}}async resume(){}createGain(){return node()}createOscillator(){return voice()}createBufferSource(){return voice()}createStereoPanner(){return node()}createBiquadFilter(){return node()}createBuffer(_,size){let samples=new Float32Array(size);return {getChannelData:()=>samples}}}
 let scope={AudioContext};new Function("globalThis",source)(scope);const A=scope.DNAAudio;
 const p={x:0,y:0,genome:{family:0}},V={frames:[{locomotion:"ground"}]},w={p,clock:0,status:"playing",region:{id:"lumen"},get enemies(){scans++;return []}};
 A.processWorld(w,V);ok(scans===0&&created.length===0,"muted world");
 ok(await A.toggle()&&A.isEnabled(),"enable");
 A.processWorld(w,V);ok(scans===1&&created.length===0,"initial sample");
 for(let i=0;i<60;i++)A.processWorld(w,V);ok(scans===1,"60 repeated render samples skip actor scans");
 context.currentTime=.2;w.clock=.2;p.x=30;A.processWorld(w,V);ok(scans===2&&created.length===2,"movement still synthesizes actual footstep");
 for(let i=0;i<60;i++)A.processWorld(w,V);ok(scans===2&&created.length===2,"same simulation clock does not duplicate footsteps");
 context.currentTime=2;w.clock=2;A.processWorld(w,V);ok(created.length===4,"ambient cues still play");
 const other={...w,clock:w.clock,p:{...p}};A.processWorld(other,V);ok(created.length===4,"world switch resets sampling without stale ambient");
 let fx={kind:"impact",x:p.x,y:p.y,strength:.5};context.currentTime=3;A.process([fx],p);ok(created.length===6,"impact cue");A.process([fx],p);ok(created.length===6,"same effect deduplicated");
 for(let i=0;i<40;i++){context.currentTime+=.1;A.process([{kind:"impact",x:0,y:0}],p);}
 ok(created.length===24&&stops===24,"bounded 24 simultaneous voices");
 for(let voice of created)voice.onended();ok(disconnects>=24*3,"voice nodes cleaned");
 context.currentTime+=.2;A.process([{kind:"impact",x:0,y:0}],p);ok(created.length===26,"voice budget recovers after cleanup");
 // Terminal cues are not suppressed by an earlier generic effect in the same frame.
 let before=created.length;context.currentTime+=1;
 A.process([{kind:"weaponWindup",life:.2},{kind:"death",frame:"veil"}],p);
 ok(created.length===before+4,"death cue survives generic throttle");
 const field={p:{...p},clock:0,status:"playing",region:{id:"stilldunes"},enemies:[]};
 A.processWorld(field,V,{x:1,y:0},{sourceField:true});
 before=created.length;context.currentTime+=.2;field.clock=.2;field.p.x+=30;A.processWorld(field,V,{x:1,y:0},{sourceField:true});
 ok(created.length===before+2,"source field movement synthesizes footsteps");
 before=created.length;context.currentTime+=2;field.clock=2;A.processWorld(field,V,{x:1,y:0},{sourceField:true});
 ok(created.length===before+2,"source field distinct ambient pair");
 ok(!(await A.toggle())&&!A.isEnabled(),"mute");let count=created.length;A.process([{kind:"impact"}],p);ok(created.length===count,"muted effects");
 console.log(checks+" audio lifecycle and sampling checks passed");
}
runAudio(fs.readFileSync(path.join(__dirname,"../src/audio-dna.js"),"utf8")).catch(e=>{console.error(e);process.exitCode=1;});
