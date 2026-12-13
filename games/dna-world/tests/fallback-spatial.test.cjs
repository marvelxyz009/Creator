// Exercise the actual Canvas snippets without requiring a browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.env.DNA_JOURNEY_SOURCE||path.join(__dirname,'../src/journey.js'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);};
const markerStart=src.includes('if(!e.dead){let cueY=')?'if(!e.dead){let cueY=':'if(e.shield>0)circle(ctx,e.x,e.y-24';
const marker=new Function('e','player','ctx','circle',cut(markerStart,'sprite(e,(player?82:'));
const calls=[],circle=(_,x,y,r)=>calls.push([x,y,r]),line=(_,pts)=>calls.push(pts),ctx=new Proxy({}, {get:(o,k)=>o[k]||(()=>{})});let count=0;
for(const player of [true,false])for(const h of [0,-28,42,-56]){const e={x:100,y:200,altitude:h,shield:10,slowTime:1,boss:!player};calls.length=0;marker(e,player,ctx,circle);assert.deepEqual(calls,[[100,176-h*.65,player?34:52],[100,200-h*.65,21]]);e.dead=true;calls.length=0;marker(e,player,ctx,circle);assert.equal(calls.length,0);e.dead=false;e.shield=0;e.slowTime=0;marker(e,player,ctx,circle);assert.equal(calls.length,0);count+=3;}
const cast=new Function('ctx','line','circle',cut('function castField(fx,t){','function materialNode')+';return castField;')(ctx,line,circle);
for(const h of [0,-28,42,-56]){const fx={kind:'dnaCast',shape:'chain',x:100,y:200-h*.65,points:[{x:160,y:230,altitude:h},{x:200,y:250,altitude:-h}],color:'#abcdef',r:100};const before=JSON.stringify(fx);calls.length=0;cast(fx,.5);assert.deepEqual(calls[0][0],[100,200-h*.65]);assert.deepEqual(calls[0].at(-1),[160,230-h*.65]);assert.deepEqual(calls[2].at(-1),[200,250+h*.65]);assert.equal(JSON.stringify(fx),before);count++;}
const loop=new Function('w','ctx','circle','line',cut('for(let original of w.effects){','\n ctx.restore();let climate='));
for(const h of [0,-28,42,-56])for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const t of [.2,.8]){const f={kind:'dash',x:100,y:200,altitude:h,a,life:1-t,max:1};const before=JSON.stringify(f);calls.length=0;loop({effects:[f]},ctx,circle,line);assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);const [[x,y],[tx,ty]]=calls[0],d=18+10*t;assert(Math.abs(x-100)<1e-8&&Math.abs(y-(190-h*.65))<1e-8);assert(Math.abs(tx-(x-Math.cos(a)*d))<1e-8&&Math.abs(ty-(y-Math.sin(a)*d-14))<1e-8);assert.equal(JSON.stringify(f),before);count++;}
console.log('Fallback live markers, chain endpoints and dash',count,'checks passed');
