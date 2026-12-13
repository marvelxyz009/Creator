const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),scope={};
new Function('globalThis',fs.readFileSync(process.env.DNA_AUDIO_SOURCE||path.join(__dirname,'../src/audio-dna.js'),'utf8'))(scope);
const A=scope.DNAAudio,near=(a,b)=>assert(Math.abs(a-b)<1e-12,`${a} != ${b}`);let checks=0;
for(const h of [-120,0,120])for(const delta of [-100,0,100]){
 const listener={x:10,y:15,altitude:h},source={x:70,y:95,altitude:h+delta},m=A.spatialMix(source,listener,{x:0,y:1});
 near(m.pan,80/170);near(m.gain,1/(1+(Math.hypot(60,80,delta)/220)**2));checks++;
}
const p={x:0,y:0,altitude:-120};near(A.spatialMix({x:0,y:0,altitude:-120},p).gain,1);near(A.spatialMix({x:0,y:0},p).gain,1/(1+(120/220)**2));checks+=2;
near(A.spatialMix({x:0,y:0,altitude:-120,ground:true},p).gain,1/(1+(120/220)**2));checks++;
near(A.spatialMix({x:0,y:0,altitude:NaN},{x:0,y:0,altitude:Infinity}).gain,1);checks++;
assert.deepEqual(A.spatialMix({x:0,y:0},{x:0,y:0}),{pan:0,gain:1});checks++;
console.log('Spatial audio altitude',checks,'checks passed');
