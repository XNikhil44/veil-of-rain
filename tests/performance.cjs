// Repeatable CPU-only collision and camera workload; no physical-device claim.
const fs=require('node:fs'),crypto=require('node:crypto');
const files=Array.from(fs.readFileSync('index.html','utf8').matchAll(/<script src="(.*?)"/g),m=>m[1]);
const code=files.slice(0,files.indexOf('src/app.js')).filter(n=>n!=='src/sound.js').map(f=>fs.readFileSync(f,'utf8')).join('\n');
new Function('crypto','ImageData',code+`
const game=journey(false);game.travel();
const canes=game.canes,probes=[];
let benchSeed=532;
const benchRand=()=>((benchSeed=Math.imul(benchSeed,1664525)+1013904223>>>0)/4294967296);
const near=[...canes,...Reed.bells,...Reed.gates.map(([x,z])=>({x,z}))];
for(let i=0;i<24000;i++){
 const o=near[i%near.length],x=o.x+(benchRand()-.5)*3,z=o.z+(benchRand()-.5)*3;
 const low=Reed.land(x,z)+benchRand()*6-1,high=low+.2+benchRand()*1.5;
 probes.push([x,z,low,high,benchRand()*.6]);
}
for(let i=0;i<canes.length;i+=4)canes[i].cut={y:.35};
let values=new Float64Array(probes.length);
const run=()=>{for(let i=0;i<probes.length;i++)values[i]=Reed.obstruction(game,...probes[i])};
run();run();
const collision=[];
for(let i=0;i<11;i++){const start=performance.now();run();collision.push(performance.now()-start);}
collision.sort((a,b)=>a-b);
console.log('24000 probes, median ms:',collision[5].toFixed(2),'digest:',crypto.createHash('sha256').update(Buffer.from(values.buffer)).digest('hex'));
const g={game,p:game.hero,e:null,duel:false,yaw:0,pitch:.26,zoom:4.8,pace:0,sky:1,time:0,day:1,dt:1/60,waves:[],cameraBoom:{distance:4.8,offset:0}};
const shots=Array.from({length:540},(_,i)=>({x:-17+Math.sin(i*.035)*4,z:Math.cos(i*.03)*4,yaw:i*.016}));
const cameras=[];
for(let j=0;j<9;j++){
 const t=performance.now();
 for(const o of shots){Object.assign(g.p,{x:o.x,z:o.z,y:Reed.land(o.x,o.z)});g.yaw=o.yaw;camera(g,704,396)}
 if(j>1)cameras.push(performance.now()-t);
}
cameras.sort((a,b)=>a-b);
console.log('540 cameras, median ms:',cameras[3].toFixed(2));
`)(crypto,require('@napi-rs/canvas').ImageData);
