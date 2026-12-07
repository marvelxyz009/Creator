const M=require('../src/matter-dna.js')();
function checks(M){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++};
 for(let i=0;i<256;i++)for(let f of M.families){let a=M.material(i,f.id),b=M.material(i+3,"balanced");ok(M.validateMaterial(a),"material bounds");ok(JSON.stringify(a)===JSON.stringify(M.material(i,f.id)),"seed deterministic");ok(M.validateMaterial(M.mixMaterial(a,b,.60)),"mix valid");}
 const g={genes:[60,60,60,60,60,60,60]},w=M.newWorld(42),weapons=M.starter(42);
 ok(M.validateWorld(w),"world valid");ok(new Set(weapons.map(x=>M.weapon(x,g).shape)).size===4,"4 weapon delivery shapes");
 let c=w.nodes[0],weak={impulse:.1,energy:.1},energy={impulse:.4,energy:.9},force={impulse:.8,energy:.2};
 ok(M.react(w,c,weak)===null,"weak stimulus rejected");
 let a=M.react(w,c,energy);ok(a.kind==="discharge"&&a.first&&!a.confirmed,"observe conductance");ok(M.react(w,c,energy)===null,"cooldown");M.tick(w,3);ok(M.react(w,c,energy).confirmed,"reproduce conductance");
 let e=w.nodes[1];ok(M.react(w,e,force).kind==="memoryStore","store");M.tick(w,.3);ok(M.react(w,e,force).kind==="memoryRelease","release");M.tick(w,2);M.react(w,e,force);M.tick(w,.3);ok(M.react(w,e,force).confirmed,"confirm memory");
 let s=w.nodes[2];ok(M.react(w,s,energy)===null,"wrong force");ok(M.react(w,s,force).kind==="crack","crack");M.tick(w,.3);ok(M.react(w,s,force).kind==="fracture","break");M.tick(w,3);M.react(w,s,force);M.tick(w,.3);ok(M.react(w,s,force).confirmed,"confirm fracture");
 let r=w.nodes[3];ok(M.react(w,r,energy).kind==="growth"&&r.field===4,"growth field");M.tick(w,6);ok(M.react(w,r,energy).confirmed,"confirm growth");
 ok(M.harvest(w,c)&&!M.harvest(w,c),"no duplicate sample");let copy=JSON.stringify(weapons[0]),p=M.preview(weapons[0],w.inventory[0]);ok(p.material.traits.conductivity>weapons[0].material.traits.conductivity&&JSON.stringify(weapons[0])===copy,"nonmutating preview");let out=M.reforge(w,weapons[0],1);ok(JSON.stringify(out)===JSON.stringify(p)&&w.inventory.length===0,"consume sample");ok(M.reforge(w,weapons[0],1)===null,"no double craft");
 let m=M.mixMaterial(M.material(2,"imprint"),M.material(3,"lattice"),.6);let fake={...w.nodes[4],material:{...m,family:"arbitrary-name",traits:{...m.traits,conductivity:.9}}};ok(M.react(w,fake,energy)?.kind==="discharge","rule uses property not material ID");
 return n;
}
console.log(checks(M)+' material/weapon assertions passed');
