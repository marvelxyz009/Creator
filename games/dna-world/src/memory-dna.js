/* Local witnesses, faction priorities, verified contracts, finite support and persistent memory. */
function makeMemoryDNA(){
 const clone=v=>JSON.parse(JSON.stringify(v)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const factions=[
 {id:"verdant",name:"Verdant Covenant",color:"#a9d99d",motto:"A living world is worth more than its remains.",contract:"Living accord",objective:"Share energy with two different wild organisms.",type:"gift",goal:2,reward:"Replenish local nutrients and recover vitality.",service:"Sanctuary care"},
 {id:"archive",name:"Archive of Echoes",color:"#b5bbef",motto:"A law understood is a power earned.",contract:"Proof of principle",objective:"Confirm both local sanctuary laws.",type:"law",goal:2,reward:"Recover energy and gain a temporary protective ward.",service:"Resonance ward"},
 {id:"meridian",name:"Iron Meridian",color:"#e2bb88",motto:"Matter is potential. Shape it, or leave it to decay.",contract:"Material survey",objective:"Collect samples from two different material structures.",type:"sample",goal:2,reward:"Receive an additional alloy sample and recover energy.",service:"Field supplies"}
 ];
 const weights={
 gift:{verdant:3,archive:1,meridian:0},
 donation:{verdant:6,archive:3,meridian:0},
 law:{verdant:1,archive:6,meridian:2},
 sample:{verdant:-2,archive:1,meridian:4},
 killWild:{verdant:-6,archive:-1,meridian:2},
 killWarden:{verdant:-2,archive:0,meridian:3},
 growth:{verdant:2,archive:1,meridian:0},
 fracture:{verdant:-2,archive:1,meridian:2},
 reforge:{verdant:0,archive:1,meridian:2},
 restored:{verdant:13,archive:9,meridian:-3},
 conquered:{verdant:-12,archive:-3,meridian:12}
 };
 const names={verdant:["Aster","Ilyra","Thalen"],archive:["Orin","Serein","Vey"],meridian:["Brann","Kest","Mara"]};
 const labels={gift:"Energy shared",donation:"Symbiotic DNA accepted",law:"Law confirmed",sample:"Material sampled",killWild:"Wild organism killed",killWarden:"Linked warden killed",growth:"Living field replenished",fracture:"Structure damaged",reforge:"Weapon recombined",restored:"Sanctuary restored",conquered:"Guardian defeated",contract:"Contract fulfilled"};
 function hash(s,i){return (Math.imul(s>>>0,1664525)+Math.imul(i+1,1013904223))>>>0;}
 function blocked(a,b,obstacles){let dx=b.x-a.x,dy=b.y-a.y,dd=dx*dx+dy*dy;if(dd===0)return false;return obstacles.some(o=>{let t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/dd,0,1);return dist(o,{x:a.x+dx*t,y:a.y+dy*t})<o.r+3;});}
 function positions(w){let r=w.region,used=[],reserved=[r.spawn,r.sanctuary,r.guardian,...r.relays,...r.enemies,...r.sites.map(([x,y])=>({x,y}))];for(let i=0;i<3;i++){let seed=hash(r.seed,i),x0=[255,650,1110][i],y0=seed%2?230:690;let chosen=null;let valid=q=>q.x>=90&&q.x<=1300&&q.y>=85&&q.y<=835&&r.obstacles.every(o=>dist(o,q)>o.r+45)&&[...reserved,...used].every(o=>dist(o,q)>66);for(let k=0;k<70;k++){let a=k*2.3999632297,rr=k===0?0:25+Math.floor(k/5)*12,q={x:Math.round(x0+Math.cos(a)*rr),y:Math.round(y0+Math.sin(a)*rr)};if(valid(q)){chosen=q;break;}}if(!chosen)for(let y=100;y<=820&&!chosen;y+=45)for(let x=100;x<=1300&&!chosen;x+=45)if(valid({x,y}))chosen={x,y};if(!chosen)throw Error("No envoy site");used.push(chosen);}return used;}
 function create(w,V,prior=null){let r=w.region,points=positions(w),memory={version:1,region:r.id,nextEvent:prior?.nextEvent||1,ledger:prior?clone(prior.ledger):[],reputation:prior?clone(prior.reputation):Object.fromEntries(factions.map(f=>[f.id,0])),facts:{gift:[],donation:[],law:[],sample:[],killWild:[],killWarden:[],growth:[],fracture:[],reforge:[]},credited:{},counts:{private:0,witnessed:0,public:0,reported:0},contracts:Object.fromEntries(factions.map(f=>[f.id,{accepted:false,claimed:false}])),services:Object.fromEntries(factions.map(f=>[f.id,false])),npcs:[]};
 for(let [i,f] of factions.entries()){let pos=points[i],seed=hash(r.seed,i+12),g=V.pure(seed,[7,3,2][i]%(V.frames?.length||3),[0,4,1][i]);memory.npcs.push({id:r.id+":"+f.id,faction:f.id,name:names[f.id][r.index],x:pos.x,y:pos.y,genome:g,personal:0,memories:[]});}
 // Migration: physical evidence only. No fabricated prior witnesses, gift events or player-attributed kills.
 for(let n of w.matter.nodes)if(n.sampled)memory.facts.sample.push(String(n.id));
 for(let [id,e] of Object.entries(w.matter.evidence))if(e?.confirmed)memory.facts.law.push(id);
 w.memory=memory;return memory;}
 function faction(id){return factions.find(f=>f.id===id);}
 function findNPC(w,id){return w.memory?.npcs.find(n=>n.id===id)||null;}
 function nearby(w){return w.memory?.npcs.filter(n=>dist(n,w.p)<=92&&!blocked(n,w.p,w.region.obstacles)).sort((a,b)=>dist(a,w.p)-dist(b,w.p)||a.id.localeCompare(b.id))[0]||null;}
 function canTalk(w,id){let n=findNPC(w,id);return !!(n&&w.status==="playing"&&!w.pending&&dist(n,w.p)<=92&&!blocked(n,w.p,w.region.obstacles));}
 function addFact(m,type,subject){let a=m.facts[type];if(!a||a.includes(subject)||a.length>=96)return false;a.push(subject);return true;}
 function changeRep(m,id,amount){let before=m.reputation[id];m.reputation[id]=clamp(before+amount,-100,100);return m.reputation[id]-before;}
 function record(w,type,subject,point,options={}){let m=w.memory;if(!m||(!weights[type]&&type!=="contract"))return null;subject=String(subject).slice(0,64);if(!subject)return null;let fresh=addFact(m,type,subject),key=type+":"+subject;
  let isPublic=type==="restored"||type==="conquered";
  if(type==="contract"&&!faction(options.faction))return null;
  // One unique factual record per subject. A previously private event cannot be retrospectively witnessed by repeating it.
  if(Object.hasOwn(m.credited,key)||(!fresh&&!isPublic&&type!=="contract"))return null;
  if(Object.keys(m.credited).length>=256&&!isPublic&&type!=="contract")return null;m.credited[key]=true;
  let witnesses=isPublic?[]:m.npcs.filter(n=>point&&dist(n,point)<=235&&!blocked(n,point,w.region.obstacles));
  let deltas={};if(type==="contract"){let id=options.faction;deltas[id]=changeRep(m,id,12);}else{for(let f of factions){if(!isPublic&&!witnesses.some(n=>n.faction===f.id))continue;let value=weights[type][f.id]||0;if(value)deltas[f.id]=changeRep(m,f.id,value);}}
  let event={id:m.nextEvent++,region:m.region,time:Math.round(w.clock*10)/10,type,subject,label:labels[type],witnesses:witnesses.map(n=>n.id),deltas,source:isPublic?"public":type==="contract"?"reported":witnesses.length?"witnessed":"private"};
  m.counts[event.source]++;m.ledger.unshift(event);if(m.ledger.length>64)m.ledger.length=64;
  for(let n of witnesses){n.personal=clamp(n.personal+(weights[type]?.[n.faction]||0)*2,-30,30);n.memories.unshift({id:event.id,label:event.label,subject:event.subject});if(n.memories.length>6)n.memories.length=6;}
  return event;
 }
 function attitude(w,id){let n=findNPC(w,id);if(!n)return null;let score=clamp(w.memory.reputation[n.faction]+n.personal,-100,100);return {score,label:score>=35?"Allied":score>=12?"Receptive":score<=-25?"Distrustful":score<=-10?"Wary":"Neutral"};}
 function contract(w,id){let f=faction(id),m=w.memory;if(!m||!f)return null;let state=m.contracts[id],count=f.type==="law"?w.region.required.filter(k=>w.matter.evidence[k]?.confirmed).length:m.facts[f.type].length;return {...state,count:Math.min(f.goal,count),goal:f.goal,ready:count>=f.goal};}
 function supportAllowed(w,id){let a=attitude(w,id),n=findNPC(w,id);return !!(a&&a.score>=12&&!w.memory.services[n.faction]);}
 function accept(w,id){if(!canTalk(w,id))return false;let n=findNPC(w,id),s=w.memory.contracts[n.faction];if(s.accepted||s.claimed)return false;s.accepted=true;return true;}
 function claim(w,id){if(!canTalk(w,id))return null;let n=findNPC(w,id),c=contract(w,n.faction);if(!c.accepted||c.claimed||!c.ready)return null;if(n.faction==="meridian"&&w.matter.inventory.length>=12)return null;w.memory.contracts[n.faction].claimed=true;record(w,"contract",n.faction,n,{faction:n.faction});return n.faction;}
 function service(w,id){if(!canTalk(w,id)||!supportAllowed(w,id))return null;let n=findNPC(w,id);if(n.faction==="meridian"&&w.matter.inventory.length>=12)return null;w.memory.services[n.faction]=true;return n.faction;}
 function conversation(w,id){let n=findNPC(w,id);if(!n)return null;let f=faction(n.faction),a=attitude(w,id),c=contract(w,n.faction),last=n.memories[0],recent=w.memory.ledger.find(e=>e.source==="public"&&e.region!==w.region.id),lines=[];
  if(last)lines.push("I witnessed: "+last.label.toLowerCase()+".");else lines.push("I have not personally witnessed your deeds here.");
  if(recent)lines.push("Reports from "+recent.region+": "+recent.label.toLowerCase()+".");
  if(a.score>=12)lines.push("Your actions have earned our trust.");else if(a.score<=-10)lines.push("Your choices conflict with our priorities. You can still demonstrate a different approach.");else lines.push(f.motto);
  return {npc:n,faction:f,attitude:a,contract:c,canSupport:supportAllowed(w,id),lines,inventoryFull:w.matter.inventory.length>=12};
 }
 function carry(old,next,V){return create(next,V,old.memory);}
 function summary(w){let m=w.memory;if(!m)return null;return {reputation:{...m.reputation},contracts:factions.filter(f=>m.contracts[f.id].claimed).map(f=>f.id),witnessed:m.counts.witnessed};}
 function migrate(w){let m=w.memory;if(m&&!m.counts&&Array.isArray(m.ledger)){m.counts={private:0,witnessed:0,public:0,reported:0};for(let e of m.ledger)if(e.region===m.region&&Object.hasOwn(m.counts,e.source))m.counts[e.source]++;}return m;}
 function validate(w){let m=w.memory;if(!m||m.version!==1||m.region!==w.region.id||!Number.isInteger(m.nextEvent)||m.nextEvent<1||!Array.isArray(m.ledger)||m.ledger.length>64||!Array.isArray(m.npcs)||m.npcs.length!==3||new Set(m.npcs.map(n=>n.id)).size!==3||!m.credited||Object.keys(m.credited).length>260||!["private","witnessed","public","reported"].every(k=>Number.isInteger(m.counts?.[k])&&m.counts[k]>=0&&m.counts[k]<=260))return false;
  if(!m.ledger.every(e=>Number.isInteger(e.id)&&e.id>0&&e.id<m.nextEvent&&typeof e.label==="string"&&typeof e.subject==="string"&&typeof e.region==="string"&&["private","witnessed","public","reported"].includes(e.source)&&Array.isArray(e.witnesses)&&e.witnesses.length<=3&&e.deltas&&Object.entries(e.deltas).every(([id,d])=>!!faction(id)&&Number.isFinite(d)&&Math.abs(d)<=30))||new Set(m.ledger.map(e=>e.id)).size!==m.ledger.length)return false;
  return factions.every(f=>Number.isFinite(m.reputation?.[f.id])&&Math.abs(m.reputation[f.id])<=100&&typeof m.contracts?.[f.id]?.accepted==="boolean"&&typeof m.contracts?.[f.id]?.claimed==="boolean"&&(!m.contracts[f.id].claimed||m.contracts[f.id].accepted)&&typeof m.services?.[f.id]==="boolean"&&m.npcs.some(n=>n.id===m.region+":"+f.id&&n.faction===f.id&&typeof n.name==="string"&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&n.x>=90&&n.x<=1300&&n.y>=85&&n.y<=835&&Number.isFinite(n.personal)&&Math.abs(n.personal)<=30&&Array.isArray(n.memories)&&n.memories.length<=6&&n.genome?.genes?.length===7))&&["gift","donation","law","sample","killWild","killWarden","growth","fracture","reforge"].every(k=>Array.isArray(m.facts?.[k])&&m.facts[k].length<=96&&new Set(m.facts[k]).size===m.facts[k].length&&m.facts[k].every(s=>typeof s==="string"));}
 return {factions,faction,positions,create,record,nearby,findNPC,canTalk,attitude,contract,accept,claim,service,conversation,carry,summary,migrate,validate,blocked};
}
if(typeof module==="object"&&module.exports)module.exports=makeMemoryDNA;else globalThis.DNAMemory=makeMemoryDNA();
