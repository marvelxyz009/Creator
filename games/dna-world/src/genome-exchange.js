/* Genome exchange v1: bounded data-only schema; no campaign state. */
(function(global){
"use strict";
function parseGenome(text,V){
 if(typeof text!=="string"||text.length>16384)return null;
 try{
  const g=JSON.parse(text),object=o=>o!==null&&typeof o==="object"&&!Array.isArray(o),keys=(o,required,optional=[])=>object(o)&&required.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k)),num=(v,max)=>Number.isFinite(v)&&v>=0&&v<=max,int=(v,max)=>Number.isInteger(v)&&num(v,max);
  const ids=V.frames.map(f=>f.id),traits=Object.keys(V.morph(V.pure(0,0,0))),colors=["skin","shell","dark","edge","glow","accent"];
  if(!keys(g,["schemaVersion","frameId","family","seed","palette","genes"],["lineage"])||g.schemaVersion!==2||!int(g.family,ids.length-1)||ids[g.family]!==g.frameId||!int(g.seed,0xffffffff)||!int(g.palette,5)||!Array.isArray(g.genes)||g.genes.length!==7||!g.genes.every(v=>num(v,100)))return null;
  const out={schemaVersion:2,frameId:g.frameId,family:g.family,seed:g.seed,palette:g.palette,genes:[...g.genes]};
  if(Object.hasOwn(g,"lineage")){
   const l=g.lineage;
   if(!keys(l,["generation","morph","ancestry","colors"])||!int(l.generation,1000000)||!keys(l.morph,traits)||!traits.every(k=>num(l.morph[k],k==="legs"?6:1))||!keys(l.ancestry,ids)||!ids.every(k=>num(l.ancestry[k],1))||Math.abs(ids.reduce((n,k)=>n+l.ancestry[k],0)-1)>1e-6||!keys(l.colors,colors,["name"])||!colors.every(k=>typeof l.colors[k]==="string"&&/^#[0-9a-fA-F]{6}$/.test(l.colors[k]))||Object.hasOwn(l.colors,"name")&&(typeof l.colors.name!=="string"||l.colors.name.length>100))return null;
   out.lineage={generation:l.generation,morph:Object.fromEntries(traits.map(k=>[k,l.morph[k]])),ancestry:Object.fromEntries(ids.map(k=>[k,l.ancestry[k]])),colors:{name:l.colors.name||"Imported material",...Object.fromEntries(colors.map(k=>[k,l.colors[k]]))}};
  }
  return out;
 }catch{return null;}
}
// Trial worlds are deliberately transient; exact imported genes, no origin bonus.
function createTrial(text,V,E,seed,biome){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!["lumen","glasswater","stilldunes"].includes(biome))return null;
 const genome=parseGenome(text,V);if(!genome)return null;
 try{const w=E.create(seed,genome.family,"adaptive",biome);
 w.p.genome=genome;w.p.hp=E.stats(genome).hp;
 return w;}catch{return null;}
}
global.DNAGenomeExchange={parseGenome,createTrial};
})(globalThis);
