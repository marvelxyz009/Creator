// Counts allocation/deletion API calls on the actual renderer; not a VRAM measurement.
const fs=require("node:fs"),path=require("node:path");
function runLifecycle(sources){
 const glob={}, doc={createElement:()=>({getContext:()=>({})})};let time=0;const perf={now:()=>++time*.01};
 new Function("document","globalThis","performance",sources[0])(doc,glob,perf);
 for(const source of sources.slice(1,10))new Function("globalThis","module","performance",source)(glob,undefined,perf);
 const E=glob.makeDNAEngine(glob.DNAVisual),V=glob.DNAVisual;
 let checks=0;const ok=(value,message)=>{if(!value)throw Error(message);checks++;};
 function fixture(withWorker,failTimer=false){
  const active=new Map(),created={},deleted={},constants={},listeners=new Map();let serial=1,observed=0,disconnected=0,terminated=0,posted=0;
  glob.ResizeObserver=class{observe(){observed++;}disconnect(){disconnected++;}};
  const timer={TIME_ELAPSED_EXT:1200,GPU_DISJOINT_EXT:1201};
  const gl=new Proxy({}, {get(_,k){
   if(k==="getShaderParameter"||k==="getProgramParameter")return()=>true;
   if(k==="getUniformLocation")return(_,name)=>name;
   if(k==="checkFramebufferStatus")return()=>gl.FRAMEBUFFER_COMPLETE;
   if(k==="getError")return()=>0;
   if(k==="getExtension")return n=>n==="EXT_disjoint_timer_query_webgl2"?timer:null;
   if(k==="getQueryParameter")return()=>false;
   if(k==="beginQuery"&&failTimer)return()=>{throw Error("timer unsupported");};
   if(/^[A-Z0-9_]+$/.test(String(k)))return constants[k]??(constants[k]=serial++);
   if(String(k).startsWith("create"))return()=>{const type=k.slice(6),o={type,id:serial++};active.set(o,type);created[type]=(created[type]||0)+1;return o;};
   if(String(k).startsWith("delete"))return o=>{const type=k.slice(6);if(active.get(o)!==type)throw Error("duplicate or wrong disposal "+type);active.delete(o);deleted[type]=(deleted[type]||0)+1;};
   return()=>{};
  }});
  const canvas={width:480,height:320,getContext:()=>gl,getBoundingClientRect:()=>({width:480,height:320,left:0,top:0}),addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:(k,f)=>{if(listeners.get(k)===f)listeners.delete(k);}};
  const worker={postMessage(){posted++;},terminate(){terminated++;}};
  const R=glob.createDNAGPUScene(canvas,V,{adaptive:false,...(withWorker?{workerFactory:()=>worker}:{})});
  ok(R.available()&&observed===1&&listeners.size===2,"renderer initialized");
  let w=E.create(73201,0,"adaptive","stilldunes");
  for(let i=0;i<3;i++)ok(R.render(w,1+i/60,E),"render initial");
  if(!withWorker){ok(R.stats().models>0,"model allocated");R.setQualityProfile(2);ok(R.render(w,2,E),"high profile");R.setQualityProfile(0);ok(R.render(w,3,E),"performance profile");w=E.create(42,1,"adaptive","glasswater");ok(R.render(w,4,E),"new region");}
  else ok(posted>0&&R.stats().pending>0,"worker pending");
  if(failTimer)ok(created.Query===deleted.Query,"failed timer allocation deleted");
  const late=worker.onmessage;R.stop();
  ok(active.size===0,"all GPU objects released: "+JSON.stringify([...active.values()]));
  ok(!R.available()&&R.stats().models===0&&R.stats().pending===0&&!R.stats().worker&&R.stats().terrainChunks===0,"stopped state cleared");
  ok(disconnected===1&&listeners.size===0,"observer and listeners removed");
  ok(R.render(w,5,E)===false,"stopped render rejected");
  if(withWorker){ok(terminated===1&&worker.onmessage===null&&worker.onerror===null,"worker released");late?.({data:{key:"late"}});ok(R.stats().pending===0,"late worker ignored");}
  R.stop();ok(active.size===0&&disconnected===1&&terminated===Number(withWorker),"idempotent stop");
  return {withWorker,failTimer,created,deleted};
 }
 const cases=[fixture(false),fixture(true),fixture(false,true)];return {checks,cases};
}
const root=path.resolve(__dirname,".."),names=["visual-genesis.js","skill-dna.js","matter-dna.js","world-dna.js","ecology-dna.js","memory-dna.js","audio-dna.js","weapon-art.js","engine.js","gpu-scene.js"];
console.log("GPU lifecycle",JSON.stringify(runLifecycle(names.map(f=>fs.readFileSync(path.join(root,"src",f),"utf8")))));
