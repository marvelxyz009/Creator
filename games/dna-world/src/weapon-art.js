/* Deterministic 2D weapon portrait; material traits affect silhouette, ornament and color. */
function makeWeaponArt(){
 const clamp=(x)=>Math.max(0,Math.min(1,Number(x)||0));
 const hex=c=>/^#[\da-fA-F]{6}$/.test(c||"")?c:"#b4c8bc";
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 const tint=(a,b,t)=>"#"+rgb(a).map((v,i)=>Math.round(v*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,"0")).join("");
 function render(weapon,spec,uid="portrait"){
   const id=String(uid).replace(/[^a-zA-Z0-9_-]/g,"")||"portrait",m=weapon.material,t=m.traits,c=hex(m.color),light=tint(c,"#f2e8d1",.6),dark=tint(c,"#15232b",.77),mid=tint(c,"#48594c",.48),co=clamp(t.cohesion),el=clamp(t.elasticity),mem=clamp(t.memory),grow=clamp(t.growth),den=clamp(t.density),cond=clamp(t.conductivity),grad="url(#"+id+"-metal)",handle="url(#"+id+"-handle)",energy="url(#"+id+"-glow)",glow=tint(c,"#d8fff0",.45);
   let defs='<defs><linearGradient id="'+id+'-metal" x1="0" x2=".2" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="'+light+'"/><stop offset=".4" stop-color="'+c+'"/><stop offset=".58" stop-color="'+dark+'"/><stop offset=".82" stop-color="'+mid+'"/><stop offset="1" stop-color="'+light+'"/></linearGradient><linearGradient id="'+id+'-handle" x2=".1" y2="1"><stop stop-color="'+mid+'"/><stop offset=".55" stop-color="#152329"/><stop offset="1" stop-color="'+dark+'"/></linearGradient><radialGradient id="'+id+'-glow"><stop stop-color="#f0fff2"/><stop offset=".24" stop-color="'+glow+'"/><stop offset=".7" stop-color="'+c+'" stop-opacity=".5"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient></defs>';
   const path=(d,fill,stroke=dark,sw=1.1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round" stroke-linecap="round"/>';
   const line=(d,stroke,width=1)=>path(d,"none",stroke,width);
   const circle=(x,y,r,fill,stroke="none")=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
   const poly=(pts,fill,stroke=dark)=>path("M "+pts.join(" L ")+" Z",fill,stroke);
   const rect=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
   let a=[],length=Math.round(184+Math.min(1,(spec.range||100)/330)*36),body=Math.round(9+den*7+co*4),curve=Math.round(7+el*13),seed=m.seed>>>0;
   const detail=(x,y,i)=>{let r=2+mem*1.8;a.push(circle(x,y,r+3,energy));a.push(circle(x,y,r,glow,dark));if(cond>.5)a.push(circle(x,y,1.2,"#f4fff1"));};
   if(weapon.id==="blade"){
     let tip=Math.min(234,length+13);
     a.push(path("M 25 45 Q 29 38 38 42 L 75 43 77 57 37 58 Q 28 61 25 55 Z",handle),path("M 18 43 L 26 39 35 50 26 62 18 57 Z",grad));
     for(let x=39;x<68;x+=6)a.push(line("M "+x+" 44 l 4 12",mid,2));
     a.push(path("M 72 50 Q 69 "+(23-curve*.2)+" 80 22 L 86 40 98 47 88 56 82 79 Q 70 72 72 50 Z",grad));
     a.push(path("M 83 43 Q 142 "+(43-body)+" "+(tip-32)+" "+(42-curve)+" Q "+(tip-14)+" 24 "+tip+" "+(17+curve*.25)+" Q "+(tip-5)+" 55 "+(tip-33)+" "+(48+body)+" Q 130 "+(52+body)+" 87 56 Z",grad));
     a.push(line("M 91 48 Q 158 48 "+(tip-22)+" "+(29+curve*.3),light,1.8),line("M 102 55 Q 168 56 "+(tip-13)+" "+(26+curve*.2),glow,.8+cond));
     for(let i=0;i<Math.floor(2+grow*4);i++){let x=112+i*17;a.push(poly([[x,39],[x+11,47],[x+2,50],[x-5,43]],mid));}
     detail(83,50,0);
   }else if(weapon.id==="pike"){
     let tip=Math.min(242,length+23),head=140+Math.round(den*12);
     a.push(path("M 18 48 L "+head+" 45 "+head+" 55 18 53 Z",handle),path("M 17 47 L 24 42 34 50 23 57 17 54 Z",grad));
     for(let x=39;x<119;x+=11)a.push(line("M "+x+" 47 l 3 6",mid,1.3));
     a.push(path("M "+(head-11)+" 50 Q "+(head-14)+" 32 "+head+" 29 L "+(head+15)+" 41 "+(head+5)+" 50 "+(head+15)+" 59 "+head+" 71 Q "+(head-12)+" 63 "+(head-11)+" 50 Z",grad));
     a.push(path("M "+head+" 44 Q "+(head+20)+" "+(43-body*.8)+" "+tip+" 50 Q "+(head+20)+" "+(57+body*.8)+" "+head+" 56 L "+(head+8)+" 50 Z",grad));
     a.push(line("M "+(head+8)+" 50 L "+(tip-5)+" 50",glow,1.5+cond));
     for(let i=0;i<Math.floor(2+grow*3);i++)a.push(poly([[head+6+i*10,45],[head+13+i*10,49],[head+7+i*10,53]],light));
     detail(head,50,0);
   }else if(weapon.id==="bow"){
     let bowCurve=Math.round(27+el*13),limb=Math.round(5+co*4+den*3);
     a.push(line("M 54 12 Q "+(38-bowCurve*.2)+" 50 54 88",light,.9));
     a.push(path("M 49 10 Q "+(106+bowCurve)+" "+(9+limb)+" 154 50 Q "+(106+bowCurve)+" "+(91-limb)+" 49 90 Q 72 70 109 65 Q 126 58 132 50 Q 126 42 109 35 Q 72 30 49 10 Z",grad));
     a.push(path("M 130 35 Q 150 33 162 48 L 162 52 Q 151 67 130 65 L 139 51 Z",handle));
     a.push(line("M 54 14 Q 102 18 143 50 Q 103 82 54 86",glow,1.2+cond));
     a.push(line("M 54 14 L 54 86",glow,.8));
     a.push(line("M 54 50 L 222 50",light,1.6),poly([[220,46],[238,50],[220,54]],grad));
     for(let i=0;i<Math.floor(2+grow*3);i++){let x=76+i*12,y=24+i*4;a.push(poly([[x,y],[x+9,y+3],[x+5,y+8]],mid));a.push(poly([[x,100-y],[x+9,97-y],[x+5,92-y]],mid));}
     detail(145,50,0);
   }else{
     let x=193,rr=Math.round(12+cond*6+grow*5);
     a.push(path("M 22 45 L 138 44 154 37 168 47 168 53 154 63 138 56 22 55 Z",handle),path("M 18 42 L 31 38 40 50 31 62 18 58 Z",grad));
     for(let q=45;q<133;q+=13)a.push(line("M "+q+" 46 l 5 8",mid,1.6));
     a.push(circle(x,50,rr+13,energy));
     for(let i=0;i<4;i++){let sign=i%2?1:-1,shift=Math.floor(i/2)*10;let tx=x+17+shift,ty=50+sign*(rr+7-shift*.3);a.push(path("M "+(149+shift)+" "+(50+sign*5)+" Q "+(x-10)+" "+(50+sign*(rr+15))+" "+tx+" "+ty+" Q "+(x+5)+" "+(50+sign*rr*.56)+" "+(x-rr+6)+" "+(50+sign*4)+" Z",grad));}
     a.push(poly([[x,50-rr],[x+rr*.8,50-rr*.25],[x+rr*.6,50+rr*.68],[x,50+rr],[x-rr*.6,50+rr*.68],[x-rr*.8,50-rr*.25]],grad));
     a.push(poly([[x,50-rr],[x+rr*.6,50],[x,50+rr],[x-rr*.6,50]],glow,light));
     detail(x,50,0);
   }
   if(mem>.58){let n=Math.min(4,Math.floor(mem*5));for(let i=0;i<n;i++){let x=95+i*20+seed%4,y=weapon.id==="bow"?32+i*5:50;a.push(circle(x,y,1.6+mem,glow,dark));}}
   let bodySvg=a.join("");
   return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 100" role="img" aria-label="Generated weapon illustration">'+defs+'<ellipse cx="130" cy="68" rx="103" ry="17" fill="#0b191d" opacity=".38"/><path d="M 17 76 H 243" stroke="#a1c7b4" stroke-opacity=".12" stroke-dasharray="3 5"/>'+bodySvg+'</svg>';
 }
 return {render};
}
if(typeof module==="object"&&module.exports)module.exports=makeWeaponArt;else globalThis.DNAWeaponArt=makeWeaponArt();
