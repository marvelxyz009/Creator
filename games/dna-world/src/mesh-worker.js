/* Mesh worker: uses the same deterministic model builder, no Canvas rasterization. */
globalThis.document={createElement:()=>({getContext:()=>({})})};
importScripts('visual-genesis.js');
globalThis.onmessage=e=>{let {key,g,detail}=e.data;try{let start=performance.now(),data=DNAVisual.meshData(g,detail),transfer=data.parts.flatMap(p=>[p.vertices.buffer,p.indices.buffer]);postMessage({key,data,ms:performance.now()-start},transfer);}catch(error){postMessage({key,error:String(error?.message||error)});}};
