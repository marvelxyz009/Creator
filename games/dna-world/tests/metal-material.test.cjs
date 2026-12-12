// Directional metal grain: actual generated texture, not shader timing or native visual signoff.
const assert=require('node:assert/strict'),create=require('../src/gpu-scene.js');
for(const size of [64,128,256]){
 const a=create.makeSurfaceAtlas(size),b=create.makeSurfaceAtlas(size),at=(x,y)=>a[4*(y*size+x)+2];
 assert.deepEqual(a,b);let mean=0,min=255,max=0,dx=0,dy=0,edgeX=0,edgeY=0;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const z=at(x,y);mean+=z;min=Math.min(min,z);max=Math.max(max,z);
  if(x+1<size)dx+=Math.abs(z-at(x+1,y));else edgeX+=Math.abs(z-at(0,y));
  if(y+1<size)dy+=Math.abs(z-at(x,y+1));else edgeY+=Math.abs(z-at(x,0));
 }
 mean/=size*size;dx/=size*(size-1);dy/=size*(size-1);edgeX/=size;edgeY/=size;
 let total=0,rows=0;
 for(let y=0;y<size;y++){let row=0;for(let x=0;x<size;x++){const z=at(x,y);row+=z;total+=(z-mean)**2;}rows+=(row/size-mean)**2;}
 const share=rows*size/total;
 assert(mean>149&&mean<154&&min>0&&max<255&&max-min>95,'bounded exposure and material range');
 assert(share<.35,'avoid coherent full-width horizontal bands');
 assert(dy/dx>1.2&&dy/dx<4,'retain directional brushing, not stripes or isotropic noise');
 assert(edgeX<=dx*1.2&&edgeY<=dy*1.2,'both repeat boundaries remain locally smooth');
 console.log('Metal grain',{size,mean,share,dx,dy,edgeX,edgeY});
}
