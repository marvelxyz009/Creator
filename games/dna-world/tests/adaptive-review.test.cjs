const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
const names=["visual-genesis.js","skill-dna.js","matter-dna.js","world-dna.js","ecology-dna.js","memory-dna.js","audio-dna.js","engine.js","gpu-scene.js","adaptive-review.js","adaptive-lab.js"],html=fs.readFileSync(path.join(root,"prototypes/adaptive-lab-v030.html"),"utf8"),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(scripts.length!==names.length)throw Error("adaptive module count");
for(let i=0;i<names.length;i++){if(scripts[i][1].trim()!==fs.readFileSync(path.join(root,"src",names[i]),"utf8").trim())throw Error("adaptive bundle not synchronized: "+names[i]);new Function(scripts[i][1]);}
console.log("12 adaptive studio synchronization checks passed");
