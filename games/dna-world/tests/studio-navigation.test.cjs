// Offline build navigation: synchronized branch, version label and existing Studio targets.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const index=read("index.html"),play=read("play.html"),branch="https://github.com/marvelxyz009/Creator/blob/dna-world-v029-movement/games/dna-world/";
const links=s=>[...s.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].filter(m=>m[1].includes("prototypes/"));
const local=links(index),offline=links(play);
assert.equal(local.length,6);assert.equal(offline.length,local.length);
for(let i=0;i<local.length;i++){
 assert.equal(offline[i][1],branch+local[i][1],local[i][2]+" must reference the development branch");
 assert.equal(offline[i][2],local[i][2]);
 assert.ok(read(local[i][1]).toLowerCase().startsWith("<!doctype html>"),local[i][1]+" missing");
}
assert.ok(index.includes("LIVING WORLD 0.38B1 DEV"));
assert.ok(play.includes("LIVING WORLD 0.38B1 DEV"));
console.log("Verified six matching studio destinations and current development version");
