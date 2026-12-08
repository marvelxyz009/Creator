(function(){
"use strict";
const $=id=>document.getElementById(id),V=DNAVisual,S=DNASkills,R=createDNAVFXReview(V,S,DNAMatter,DNAWorld,makeDNAEngine),canvas=$("scene");let G;
try{G=createDNAGPUScene(canvas,V,{adaptive:false});if(!G)throw Error("WebGL2 unavailable");}catch(e){$("status").textContent="Unable to start GPU review: "+e.message;$("play").disabled=true;return;}
G.setReducedMotion(true);
let state=null,playing=false,prev=0,acc=0,drag=null;
for(let f of V.frames){let o=document.createElement("option");o.value=f.index;o.textContent=f.name+" · "+f.locomotion;$("frame").append(o);}$("frame").value="3";
function config(){return {frame:Number($("frame").value),seed:Number($("seed").value),weapon:Number($("weapon").value),selection:$("ability").value,core:$("core").value,region:$("region").value};}
function refresh(){let s=state,t=s.frame/R.fps,k=s.ability;$("timeline").value=String(t);$("time").textContent=t.toFixed(2)+" / "+R.duration.toFixed(2)+" s";$("name").textContent=s.config.selection==="basic"?R.E.weaponFor(s.w).name:k.name;$("detail").textContent=s.config.selection==="basic"?"Weapon delivery · "+s.shape:s.slot+" · "+S.describe(k);$("signature").textContent=s.config.selection==="basic"?"Material expression":s.signature.primary+" / "+s.signature.secondary+" · "+s.signature.glyph+(s.config.core!=="auto"&&R.shapes.includes(s.config.selection)&&s.shape!==s.config.selection?" · compatible "+s.shape+" instead of "+s.config.selection:"");$("damage").textContent=Math.round(s.totalDamage)+" damage · "+(s.hitTime===null?"no impact yet":"first impact "+s.hitTime.toFixed(2)+" s");$("phase").textContent=t<s.wind?"Windup":t<s.wind+.25?"Release / impact":t<1.12?"Recovery":"Fade / after-effect";$("play").textContent=playing?"Pause":"Play";let x=G.stats();$("status").textContent=x.profile+" · "+x.draws+" draws · "+Math.round(x.triangles/1000)+"k triangles · "+x.p50Ms+" / "+x.p95Ms+" ms (p50/p95) · "+(x.pending?"preparing mesh":"mesh cache ready");}
function reset(play=false,time=0){try{state=R.seek(config(),time);playing=play;acc=0;refresh();}catch(e){$("status").textContent=e.message;playing=false;}}
for(let id of ["frame","seed","weapon","ability","core","region"])$(id).addEventListener("change",()=>reset(false,0));
$("play").onclick=()=>{if(!state||state.frame/R.fps>=R.duration)reset(true);else playing=!playing;refresh();};
$("restart").onclick=()=>reset(true,0);$("timeline").oninput=()=>reset(false,Number($("timeline").value));
$("wind").onclick=()=>reset(false,Math.max(.025,state.wind*.5));$("release").onclick=()=>reset(false,state.wind+.04);$("impact").onclick=()=>reset(false,state.wind+(state.shape==="projectile"?.23:.15));$("fade").onclick=()=>reset(false,1.18);
$("camera").onclick=()=>{$("camera").textContent=G.changeCamera();};$("quality").onchange=()=>G.setQualityProfile(Number($("quality").value));
$("sound").onclick=async()=>{$("sound").textContent=await DNAAudio.toggle()?"Sound on":"Sound off";};
canvas.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener("pointermove",e=>{if(drag){G.orbit(e.clientX-drag.x,e.clientY-drag.y);drag={x:e.clientX,y:e.clientY};}});canvas.addEventListener("pointerup",()=>drag=null);canvas.addEventListener("pointercancel",()=>drag=null);canvas.addEventListener("wheel",e=>{e.preventDefault();G.zoom(e.deltaY);},{passive:false});canvas.addEventListener("contextmenu",e=>e.preventDefault());
function draw(ts){let dt=prev?Math.min(.08,(ts-prev)/1000):0;prev=ts;if(state&&playing){acc+=dt*Number($("speed").value);while(acc>=1/R.fps){if(!R.step(state)){playing=false;break;}acc-=1/R.fps;}DNAAudio.process(state.w.effects);}
if(state){try{if(!G.render(state.w,ts/1000,R.E,state.frame/R.fps))throw Error("WebGL context unavailable");refresh();}catch(e){$("status").textContent=e.message;playing=false;return;}}requestAnimationFrame(draw);}
window.dnaVFXReview={state:()=>state,renderer:G,review:R};reset();requestAnimationFrame(draw);
})();
