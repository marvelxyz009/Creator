/* Mesh worker: uses the same deterministic model builder, no Canvas rasterization. */
globalThis.document={createElement:()=>({getContext:()=>({})})};
importScripts('visual-genesis.js');
globalThis.onmessage=e=>{let {key,g,detail}=e.data;try{let start=performance.now(),data=DNAVisual.meshData(g,detail);data.packed=DNAVisual.packGPU(data.parts);delete data.parts;postMessage({key,data,ms:performance.now()-start},[data.packed.v.buffer,data.packed.idx.buffer]);}catch(error){postMessage({key,error:String(error?.message||error)});}};
