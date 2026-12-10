const assert=require('node:assert/strict'),G=require('../src/gpu-scene.js');
const depth=(x,z)=>Math.max(0,5.3*Math.min(1,(5.35-Math.hypot(x,z))/(5.35*.6)));
let tested=0,under=0,above=0;
for(const x of [0,1,2.6,3.6,4.3])for(const z of [0,.4])for(const az of [0,.86,1.6,3,4.6,6])for(const size of [6.4,9,12]){
 const d=depth(x,z);if(d<1.7)continue;
 const c=[x,Math.min(-.2,-d+.9),z],q=G.resolveSwimCamera(c,az,.54,size,depth,[],"glasswater");
 assert(q.eye.every(Number.isFinite)&&q.distance>=4.79);
 if(q.underwater){under++;assert(q.eye[1]<=-.13&&q.eye[1]>=-depth(q.eye[0],q.eye[2])+.31);for(let i=1;i<=8;i++){let t=i/8,k=c.map((v,j)=>v+(q.eye[j]-v)*t);assert(k[1]>=-depth(k[0],k[2])+.17);}}else{above++;assert(q.eye[1]>=.74);}
 tested++;
}
assert(under>0&&above>0);console.log("Swim camera",tested,"cases:",under,"underwater,",above,"overhead");