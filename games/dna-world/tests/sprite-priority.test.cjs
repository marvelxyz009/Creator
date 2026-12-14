const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.env.DNA_VISUAL_SOURCE||path.join(__dirname,'../src/visual-genesis.js'),'utf8');
let marker='global.DNAVisual={',pump='try{bake(q.g,q.dir,q.pose)}';assert.ok(src.includes(marker)&&src.includes(pump));
function setup(){const baked=[],scope={capture:q=>baked.push([q.g.seed,q.dir,q.pose,q.priority])};new Function('document','performance','globalThis',src.replace(marker,'global.DNAVisual={queueState:()=>({jobs:queue.map(q=>[q.g.seed,q.dir,q.pose,q.priority]),pending:[...pending]}),insertCached:(g,d,p,v)=>cache.set(key(g,d,p),v),').replace(pump,'try{globalThis.capture(q)}'))({createElement:()=>({getContext:()=>({})})},performance,scope);return {V:scope.DNAVisual,baked};}
const {V,baked}=setup(),g=i=>V.pure(i,0,0),jobs=()=>V.queueState().jobs,check=()=>{let q=V.queueState();assert.equal(q.jobs.length,q.pending.length);assert.equal(new Set(q.pending).size,q.pending.length);assert.ok(q.jobs.length<=36);assert.ok(q.jobs.every((x,i)=>i===0||q.jobs[i-1][3]>=x[3]));};
for(let i=1;i<=40;i++)V.request(g(i),0,0);assert.deepEqual(jobs().map(q=>q[0]),Array.from({length:36},(_,i)=>i+1));check();
// Existing full queue cannot block the current player windup and its next contact frame.
V.request(g(100),0,7,2);assert.deepEqual(jobs().slice(0,2),[[100,0,7,2],[100,0,8,2]]);assert.equal(jobs().length,36);assert.ok(!jobs().some(q=>q[0]===35||q[0]===36));check();
for(let i=0;i<20;i++)V.request(g(100),0,7,2);assert.equal(jobs().length,36);assert.deepEqual(jobs().slice(0,2),[[100,0,7,2],[100,0,8,2]]);check();
// The actual release promotes a prewarmed, still-pending contact rather than duplicating it.
V.request(g(100),0,8,3);assert.deepEqual(jobs().slice(0,2),[[100,0,8,3],[100,0,7,2]]);check();
V.pump();assert.deepEqual(baked,[[100,0,8,3]]);assert.equal(jobs().length,35);check();V.pump();assert.deepEqual(baked[1],[100,0,7,2]);check();
// Evicted work can be requested again; untouched background requests retain FIFO.
V.request(g(35),0,0);V.request(g(36),0,0);assert.deepEqual(jobs().map(q=>q[0]),Array.from({length:36},(_,i)=>i+1));check();
const {V:W}=setup(),player=W.pure(42,0,0),sprite={cached:true};W.insertCached(player,2,7,sprite);assert.equal(W.request(player,2,7,2),sprite);assert.deepEqual(W.queueState().jobs,[[42,2,8,2]]);W.insertCached(player,2,8,sprite);assert.equal(W.request(player,2,8,3),sprite);
const {V:X}=setup(),gx=X.pure(42,0,0),idle={idle:true};X.insertCached(gx,0,0,idle);assert.equal(X.request(gx,0,4),idle);assert.deepEqual(X.queueState().jobs,[[42,0,4,0]]);X.request(gx,0,7);assert.deepEqual(X.queueState().jobs,[[42,0,4,0],[42,0,7,0]]);assert.equal(X.request(gx,0,7,2),idle);assert.deepEqual(X.queueState().jobs,[[42,0,7,2],[42,0,8,2],[42,0,4,0]]);
console.log('Sprite queue scheduling passed: full queue, promotion, deduplication, eviction/requeue, one-job pump, cache hit prewarm and legacy FIFO');
