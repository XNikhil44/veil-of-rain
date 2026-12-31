const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({min:Math.min,max:Math.max,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v))});
vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/perspective.js'),'utf8'),ctx);
const quality=vm.runInContext('qualityBudget',ctx);
test('quality budget ignores gaps and clears slow samples at a scene change',()=>{
 const step=quality();
 let scale=1;
 const run=(n,dt,key,cpu=false)=>{while(n--)scale=step(scale,dt,key,cpu)};
 run(20,.042,'reed');run(10,.5,'reed');assert.equal(scale,1);
 run(20,.042,'reed');run(20,.048,'ridge');assert.equal(scale,1);
 run(6,.048,'ridge');assert.equal(scale,.85);
 run(12,.048,'');assert.equal(scale,.85);
});
test('quality budget respects renderer floors and recovers only after stable fast frames',()=>{
 const step=quality();let scale=1;
 const run=(n,dt,cpu)=>{while(n--)scale=step(scale,dt,cpu?'cpu':'gpu',cpu)};
 run(200,.046,true);assert.equal(scale,.72);
 run(220,.016,true);assert.equal(scale,.72);
 run(20,.016,true);assert.equal(scale,.87);
 run(240,.016,true);assert.equal(scale,1);
 run(200,.046,false);assert.equal(scale,.62);
});
