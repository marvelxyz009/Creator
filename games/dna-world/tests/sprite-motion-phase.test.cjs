const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const sandbox={document:{createElement(){return {getContext(){return {}}}}},performance};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/visual-genesis.js'),'utf8'),sandbox);const V=sandbox.DNAVisual;
const continuous=new Set(['winged','swimmer','hover','radial','colonial']);let checks=0;
for(const f of V.frames)for(let seed=1;seed<=12;seed++){
 const g=V.pure(seed,f.index,0), now=40.123+seed*.07, moved=1.234+seed*.013, a=V.motionPose(g,now,false,0,now),b=V.motionPose(g,moved,true,0,now);
 if(continuous.has(f.locomotion)){assert.equal(a,b,`${f.id} phase jumps on movement transition`);assert.ok(a>=1&&a<=6);checks+=2;}
 else{assert.equal(a,0);assert.equal(b,V.motionPose(g,moved,true,0));checks+=2;}
 for(const [cast,pose] of [[.3,7],[.2,8],[.1,9]]){assert.equal(V.motionPose(g,moved,true,cast,now),pose);checks++;}
 assert.equal(V.motionPose(g,moved,true,0),1+Math.floor(moved*(5.2+g.genes[2]*.042))%6);checks++;
}
console.log(JSON.stringify({families:V.frames.length,checks}));