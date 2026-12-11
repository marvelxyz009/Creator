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
let framing=0,portraitUnder=0,portraitAbove=0;
const fov=46*Math.PI/180;
for(const base of [7.3,10.5,20.5])for(const span of [2,4,6,9,12])for(const aspect of [.35,.44,.52,.65,.85,1,1.4,2]){
 const d=G.portraitCameraDistance(base,span,aspect,fov);
 assert(Number.isFinite(d)&&d>=base&&d<=30);
 if(aspect>=1)assert.equal(d,base);
 else if(d<30){const tangent=(span*.5)/Math.sqrt(d*d-(span*.5)**2);assert(tangent<=Math.tan(fov/2)*aspect*.78+1e-9);}
 if(aspect<1)assert(d>=G.portraitCameraDistance(base,span,Math.min(1,aspect+.1),fov));
 framing++;
}
assert.equal(G.portraitCameraDistance(10.5,4,0,fov),10.5);
assert.equal(G.portraitCameraDistance(10.5,4,NaN,fov),10.5);
for(const span of [4,6,9])for(const aspect of [.44,.52,.75])for(const x of [0,2.6,3.6])for(const yaw of [0,.86,3]){
 const base=Math.max(6.4,Math.min(12,span*1.55)),d=G.portraitCameraDistance(base,span,aspect,fov),c=[x,-depth(x,0)+.9,0],q=G.resolveSwimCamera(c,yaw,.54,d,depth,[],"glasswater",d>base?d:0);
 assert(q.eye.every(Number.isFinite));
 if(q.underwater){portraitUnder++;assert(q.distance>=Math.max(4.8,Math.min(8,d*.78),d>base?d*.78:0)-1e-8);assert(q.eye[1]<=-.13&&q.eye[1]>=-depth(q.eye[0],q.eye[2])+.31);}
 else{portraitAbove++;assert(q.eye[1]>=.74);}
}
console.log("Portrait camera",framing,"framing cases;",portraitUnder,"underwater,",portraitAbove,"overhead");
