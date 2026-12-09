/* Seeded region templates, reachability validation and knowledge-route objective. */
function makeWorldDNA(){
 const width=1440,height=920,step=28;
 const biomes=[
  {id:"lumen",name:"Lumen Root Basin",subtitle:"Region 01 · Symbiotic field",theme:{ground:"#1a3932",edge:"#0c2424",path:"#9ab184",stone:"#426b57",accent:"#8ce1aa"},required:["growth","catalysis"],families:["lattice","imprint","shale","root","catalyst","converter","root","catalyst","lattice","rebound"],flavor:"Living conduits carry energy through root and crystalline structures. Restore the sanctuary or break the guardian."},
  {id:"glasswater",name:"Glasswater Expanse",subtitle:"Region 02 · Memory field",theme:{ground:"#263842",edge:"#151f38",path:"#91afc9",stone:"#52687d",accent:"#b3c8f7"},required:["imprint","capacitor"],families:["lattice","imprint","shale","root","capacitor","stasis","capacitor","imprint","converter","insulator"],flavor:"The glass remembers energy and impact. Stored charge can awaken neighboring structures."},
  {id:"stilldunes",name:"Still Dunes",subtitle:"Region 03 · Inertial field",theme:{ground:"#42362b",edge:"#211e2b",path:"#c2a782",stone:"#79624e",accent:"#f1c58a"},required:["fracture","inertia"],families:["lattice","imprint","shale","root","inertia","rebound","insulator","inertia","shale","converter"],flavor:"Dense and elastic matter redirects force. Experiment with momentum, drag and brittle structures."}
 ];
 const familyForRule={conductance:"lattice",imprint:"imprint",fracture:"shale",growth:"root",capacitor:"capacitor",rebound:"rebound",inertia:"inertia",insulation:"insulator",catalysis:"catalyst",stasis:"stasis",conversion:"converter"};
 const ruleAction={conductance:3,imprint:1,fracture:1,growth:3,capacitor:3,rebound:1,inertia:1,insulation:3,catalysis:3,stasis:3,conversion:1};
 function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
 function hash(seed,i){return (Math.imul(seed>>>0,1664525)+Math.imul(i+1,1013904223))>>>0;}
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 // One deterministic optional basin, placed away from mandatory content. All depths are world units.
 function waterBasin(reg){
  if(reg.legacy||reg.id==="stilldunes")return null;
  let r=rng(reg.seed^0x57617472),preferred={x:240,y:r()<.5?180:740},reserved=[reg.spawn,reg.guardian,reg.sanctuary,...reg.relays,...reg.enemies,...reg.sites.map(([x,y])=>({x,y}))];
  const route=[reg.spawn,...reg.relays,reg.sanctuary],lineDist=(q,a,b)=>{let dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1)));return d(q,{x:a.x+t*dx,y:a.y+t*dy});};
  for(let radius of (reg.id==="glasswater"?[150,135,120,105,90]:[126,114,102,90])){
   let best=null;for(let y=radius+42;y<=height-radius-42;y+=24)for(let x=radius+42;x<=width-radius-42;x+=24){let q={x,y};if(reserved.some(a=>d(a,q)<radius+86)||reg.obstacles.some(o=>d(o,q)<o.r+radius+30)||route.slice(1).some((b,i)=>lineDist(q,route[i],b)<radius+72))continue;
    let score=d(q,preferred)+x*.08;if(!best||score<best.score)best={x,y,score};
   }if(best)return Object.freeze({id:reg.id+":basin",name:reg.id==="lumen"?"Living Tidal Pool":"Mnemonic Deep",x:best.x,y:best.y,radius,maxDepth:reg.id==="lumen"?112:148,plateau:.40});
  }return null;
 }
 function waterDepth(b,x,y){if(!b)return 0;let t=Math.hypot(x-b.x,y-b.y)/b.radius;return b.maxDepth*Math.max(0,Math.min(1,(1-t)/(1-b.plateau)));}
 function region(seed,id="lumen",legacy=false){
  let index=biomes.findIndex(b=>b.id===id);if(index<0)throw Error("Unknown biome");let b=biomes[index],rs=hash(seed,index),r=rng(rs),flip=legacy?1:r()<.5?-1:1,j=n=>Math.round((r()-.5)*2*n),point=(x,y)=>({x,y:460+(y-460)*flip});
  const spawn={x:150,y:460},guardian=legacy?{x:1270,y:435}:point(1270,430+j(34)),sanctuary={x:1320,y:guardian.y};
  let relays=legacy?[{x:575,y:325},{x:1010,y:600}]:[point(560+j(30),320+j(30)),point(1000+j(30),610+j(30))];
  let enemies=[[520,205],[685,300],[605,450],[900,610],[1090,530],[1080,765]].map(([x,y],i)=>({...legacy?{x,y}:point(x+j(30),y+j(30)),group:i<3?0:1}));
  const reserved=[spawn,guardian,sanctuary,...relays,...enemies],old=[[298,358,"lattice"],[275,555,"imprint"],[470,495,"shale"],[440,610,"root"],[750,560,"lattice"],[753,298,"imprint"],[1155,320,"shale"],[1190,580,"root"]];
  let slots=[[410,202],[690,730],[890,235],[1100,700],[225,655],[825,460],[340,780],[1180,170],[730,150],[925,800],[495,785],[1170,790]];
  let obstacles=(legacy?slots.slice(0,6):slots.slice(0,8+Math.floor(r()*5))).map(([x,y],i)=>legacy?{x,y,r:[55,58,48,52,40,32][i]}:{...point(x+j(25),y+j(25)),r:27+Math.floor(r()*30)}).filter(o=>legacy||reserved.every(q=>d(o,q)>o.r+55));
  let sites=legacy?old.map(s=>s.slice()):[];
  const familyList=legacy?b.families.filter(f=>!["lattice","imprint","shale","root"].includes(f)):b.families;
  // Seeded jitter + greedy placement, guaranteed accessible separation. First cluster provides a transfer partner.
  const anchors=[[320,355],[415,355],[310,550],[460,530],[690,410],[785,410],[985,340],[1080,340],[1160,565],[1230,640],[395,300],[870,560],[1130,225],[635,620],[1030,765],[550,745]];
  for(let f of familyList){let chosen=null;function valid(q){return q.x>=220&&q.x<=1260&&q.y>=105&&q.y<=810&&obstacles.every(o=>d(o,q)>=o.r+48)&&reserved.every(a=>d(a,q)>=64)&&sites.every(a=>d({x:a[0],y:a[1]},q)>=74);}
    for(let attempt=0;attempt<anchors.length*3&&!chosen;attempt++){let i=attempt%anchors.length,[x,y]=anchors[i],q=point(x+j(12+Math.floor(attempt/anchors.length)*7),y+j(12+Math.floor(attempt/anchors.length)*7));if(valid(q))chosen=q;}
    if(!chosen)for(let y=120;y<810&&!chosen;y+=40)for(let x=240;x<1240&&!chosen;x+=40){let q={x,y};if(valid(q))chosen=q;}
    if(!chosen)throw Error("No site slot");sites.push([chosen.x,chosen.y,f]);
  }
  let reg={version:1,id,index,seed:rs,legacy,name:b.name,subtitle:b.subtitle,theme:{...b.theme},required:[...b.required],flavor:b.flavor,spawn,guardian,sanctuary,relays,obstacles,enemies,sites};reg.water=waterBasin(reg);return reg;
 }
 function reachable(reg){let cols=Math.floor(width/step),rows=Math.floor(height/step),key=(x,y)=>y*cols+x,pass=(x,y)=>{let q={x:x*step+step/2,y:y*step+step/2};return q.x>=24&&q.x<=width-24&&q.y>=24&&q.y<=height-24&&reg.obstacles.every(o=>d(o,q)>o.r+18)};let sx=Math.floor(reg.spawn.x/step),sy=Math.floor(reg.spawn.y/step),seen=new Set(),queue=[];if(pass(sx,sy)){seen.add(key(sx,sy));queue.push([sx,sy]);}for(let i=0;i<queue.length;i++){let [x,y]=queue[i];for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,b=y+dy,k=key(a,b);if(a>=0&&a<cols&&b>=0&&b<rows&&!seen.has(k)&&pass(a,b)){seen.add(k);queue.push([a,b]);}}}return point=>queue.some(([x,y])=>d(point,{x:x*step+step/2,y:y*step+step/2})<52);}
 function validate(reg){if(!reg||!biomes.some(b=>b.id===reg.id)||reg.relays?.length!==2||reg.enemies?.length!==6||!Array.isArray(reg.obstacles)||!Array.isArray(reg.sites))return false;let access=reachable(reg);return [reg.spawn,reg.sanctuary,reg.guardian,...reg.relays,...reg.enemies,...reg.sites.map(([x,y])=>({x,y}))].every(access)&&reg.required.every(k=>reg.sites.some(s=>s[2]===familyForRule[k])&&ruleAction[k]!==undefined);}
 // Optional expedition landmarks preserve the canonical map's collision and story geometry.
 const landmarksByRegion={
  lumen:[["Canopy Watch","vista","A canopy of ancient living conduits."],["Root Haven","shelter","A sheltered pocket of regenerative tissue."],["Buried Heart","cache","An old seed of living material."]],
  glasswater:[["Mirror Reach","vista","A quiet overlook of refracting glass."],["Echo Refuge","shelter","A pocket insulated from the resonant fields."],["Lost Mnemonic","cache","A preserved shard of encoded matter."]],
  stilldunes:[["Windcut Crest","vista","An exposed ridge of compacted mineral."],["Anchor Hollow","shelter","A hollow protected from the shifting sands."],["Fossil Vault","cache","An ancient fragment trapped in dense ore."]]
 };
 const expeditionCache=new WeakMap();
 function landmarks(reg){if(!reg||!landmarksByRegion[reg.id])return [];let old=expeditionCache.get(reg);if(old)return old;
  let r=rng(reg.seed^0x7025edca),access=reachable(reg),used=[],reserved=[reg.spawn,reg.sanctuary,reg.guardian,...reg.relays,...reg.enemies,...reg.sites.map(([x,y])=>({x,y}))],north=r()<.5?1:-1;
  let anchors=[[260,460-north*315],[760,460+north*330],[1230,460-north*300]];
  for(let [i,[name,kind,description]] of landmarksByRegion[reg.id].entries()){let [x,y]=anchors[i],q=null;
   function valid(a){return a.x>=80&&a.x<=1360&&a.y>=80&&a.y<=840&&reg.obstacles.every(o=>d(o,a)>o.r+34)&&reserved.every(o=>d(o,a)>76)&&used.every(o=>d(o,a)>180)&&(!reg.water||d(reg.water,a)>reg.water.radius+90)&&access(a);}
   for(let k=0;k<72&&!q;k++){let a=k*2.399963+reg.index*.6,rad=k===0?0:22+Math.floor(k/6)*19,point={x:Math.round(x+Math.cos(a)*rad),y:Math.round(y+Math.sin(a)*rad)};if(valid(point))q=point;}
   if(!q)for(let yy=90;yy<=830&&!q;yy+=35)for(let xx=90;xx<=1350&&!q;xx+=35)if(valid({x:xx,y:yy}))q={x:xx,y:yy};
   if(!q)throw Error("No expedition landmark");used.push(Object.freeze({...q,id:reg.id+":"+kind,name,kind,description,radius:kind==="shelter"?70:65,hidden:kind==="cache"}));
  }let result=Object.freeze(used);expeditionCache.set(reg,result);return result;
 }
 // An in-game day is 144 simulation seconds, starting at 08:00.
 // Optional field stations use actual nutrient sources; no new collision geometry.
 const surveyCache=new WeakMap(),surveyNames={
 lumen:["Root nursery","Canopy pollen current","Living tidal trace"],
 glasswater:["Crystal microhabitat","Refractive spore current","Mnemonic deep trace"],
 stilldunes:["Mineral microhabitat","High dust current","Buried mineral trace"]};
 function surveySites(reg){if(!reg||!surveyNames[reg.id])return [];let saved=surveyCache.get(reg);if(saved)return saved;
 let names=surveyNames[reg.id],nodes=reg.sites.map(([x,y,f],i)=>({x,y,f,id:100+i})).sort((a,b)=>a.x-b.x||a.id-b.id);
 let first=nodes.find(n=>n.f===familyForRule[reg.required[0]])||nodes[0],far=nodes.slice().sort((a,b)=>d(b,first)-d(a,first)||a.id-b.id)[0],mid=nodes.filter(n=>n!==first&&n!==far).sort((a,b)=>Math.abs(a.x-850)-Math.abs(b.x-850)||a.id-b.id)[0]||far;
 const site=(slot,name,medium,p,z,family,patchId)=>Object.freeze({id:reg.id+":survey:"+slot,name,medium,x:p.x,y:p.y,altitude:z,radius:48,family,patchId});
 let rows=[site("land",names[0],"land",first,0,first.f,first.id),site("sky",names[1],"air",far,80,far.f,far.id)];
 if(reg.water)rows.push(site("frontier",names[2],"water",reg.water,-Math.min(72,reg.water.maxDepth-24),reg.id==="lumen"?"root":"imprint",null));
 else rows.push(site("frontier",reg.id==="stilldunes"?names[2]:"Sheltered field trace","land",mid,0,mid.f,mid.id));
 let out=Object.freeze(rows);surveyCache.set(reg,out);return out;
 }
 function climate(reg,clock=0){let total=Math.max(0,Number.isFinite(clock)?clock:0)+48,day=Math.floor(total/144)+1,hour=(total%144)/6,sun=Math.max(0,Math.sin((hour-6)/12*Math.PI)),night=hour<6||hour>=18,phase=hour<6?"Night":hour<8?"Dawn":hour<17?"Day":hour<19?"Dusk":"Night",block=Math.floor(hour/6),signal=hash((reg?.seed||0)^day,block)%100,weather=signal<32?(reg.id==="lumen"?"Spore mist":reg.id==="glasswater"?"Prism haze":"Dust drift"):"Clear",haze=weather==="Clear"?0:.15;
  return {day,hour,phase,night,weather,haze,sun,light:[(.59+.41*sun)*(1-haze*.25),(.68+.32*sun)*(1-haze*.20),.86+.14*sun],nutrient:night?.82:weather==="Spore mist"?1.12:1,activity:night?.86:1};
 }
 function next(id){let i=biomes.findIndex(b=>b.id===id);return biomes[i+1]?.id||null;}
 function canRestore(w){return !!(w.region&&w.relays.every(r=>!r.active)&&w.region.required.every(k=>w.matter.evidence[k]?.confirmed));}
 function solveMaterial(M,reg,genome={genes:[22,22,22,22,22,22,22]}){let w=M.newWorld(reg.seed,reg.sites),weapons=M.starter(reg.seed),confirmed=[];for(let rule of reg.required){let n=w.nodes.find(n=>n.material.family===familyForRule[rule]),signal=M.stimulus(genome,weapons[ruleAction[rule]]);for(let i=0;i<8&&!w.evidence[rule]?.confirmed;i++){M.react(w,n,signal);M.tick(w,Math.max(.5,n.cooldown+.08));}if(w.evidence[rule]?.confirmed)confirmed.push(rule);}return confirmed;}
 return {biomes,region,validate,reachable,landmarks,surveySites,waterDepth,waterBasin,climate,next,canRestore,ruleAction,familyForRule,solveMaterial};
}
if(typeof module==="object"&&module.exports)module.exports=makeWorldDNA;else globalThis.DNAWorld=makeWorldDNA();
