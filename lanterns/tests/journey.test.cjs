// Run with node --test tests/*.test.cjs. No browser or packages required.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const context = vm.createContext({
  ImageData: class {constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}
});
for(const name of ['world','game','render']){
  const code=fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8');
  vm.runInContext(code,context,{filename:name+'.js'});
}
const {journey}=context;
function frames(g,n,input={}){
  for(let i=0;i<n;i++)g.step(1/60,input);
}
function reach(g){
  for(let n=0;n<1200&&g.phase==='road';n++){
    const x=g.hero.x;
    g.step(1/60,{z:-1,x:Math.abs(x)>.1?-Math.sign(x):0});
  }
  frames(g,1,{use:true});
}
test('peaceful walk can finish without spawning or striking',()=>{
  const g=journey(true);
  frames(g,1,{use:true,hit:true});
  assert.equal(g.stage,0);
  assert.equal(g.hero.swing,0);
  for(let i=1;i<=3;i++){
    reach(g);
    assert.equal(g.stage,i);
    assert.equal(g.foes.length,0);
  }
  frames(g,190);
  assert.equal(g.phase,'won');
});
test('no enemies before a bell, listening ends on movement',()=>{
  const g=journey();
  frames(g,1,{listen:true});
  frames(g,180);
  assert.ok(g.listening);
  frames(g,410,{z:-1});
  assert.ok(!g.listening);
  assert.equal(g.phase,'road');
  assert.equal(g.foes.length,0);
  assert.equal(g.hero.hp,100);
});
test('entering the bridge keeps the traveller between both rails',()=>{
  const g=journey(true,1);
  frames(g,130,{x:1});
  frames(g,189,{z:-1});
  assert.ok(Math.abs(g.hero.x)<=1.49);
  assert.ok(Math.abs(g.hero.z+29)<4);
});
test('dodge avoids an imminent hit and has a cooldown',()=>{
  const g=journey();reach(g);
  const e=g.foes[0];
  for(let i=0;i<240&&(!e.wind||e.wind>.1);i++)frames(g,1);
  assert.ok(e.wind);
  frames(g,1,{dodge:true});frames(g,21);
  assert.equal(g.hero.hp,100);
  frames(g,1,{dodge:true});assert.equal(g.hero.dash,0);
});
test('a lost fight can be retried from a cleared bell',()=>{
  const g=journey(false,1);reach(g);frames(g,1800);
  assert.equal(g.phase,'dead');assert.equal(g.stage,1);
  const retry=journey(false,g.stage);
  assert.equal(retry.hero.hp,100);
  assert.equal(retry.hero.z,-14.3);
  reach(retry);assert.equal(retry.foes.length,2);
});
test('combat campaign is winnable through movement, slashes and timed parries',()=>{
  let clears=0;
  const g=journey(false,0,type=>{if(type==='clear')clears++});
  for(let i=0;i<3;i++){
    reach(g);
    assert.equal(g.phase,'fight');
    for(let n=0;n<2700&&g.phase==='fight';n++){
      const guard=g.foes.some(e=>e.wind>0&&e.wind<.15);
      const e=g.foes[0],dx=e.x-g.hero.x,dz=e.z-g.hero.z;
      const move=Math.hypot(dx,dz)>1.9;
      g.step(1/60,{guard,hit:true,x:move?dx:0,z:move?dz:0});
    }
    assert.equal(g.stage,i+1);
  }
  frames(g,185);
  assert.equal(clears,3);
  assert.equal(g.phase,'won');assert.equal(g.kills,4);
  assert.ok(g.parries>0);
});

test('a fight cannot be frozen by sitting down or ringing twice',()=>{
  const g=journey();reach(g);
  const first=g.foes[0];
  frames(g,1,{listen:true,use:true});
  assert.equal(g.foes[0],first);
  assert.equal(g.listening,false);
});
test('nearer triangles occlude distant geometry regardless of draw order',()=>{
  vm.runInContext(`
    target=surface(8,8,0,0);
    for(let d of [1,2,0])face([1,1,d],[1,7,d],[7,1,d],d===2?0xff0000:0);
  `,context);
  assert.equal(vm.runInContext('target.z[18]',context),2);
  assert.equal(vm.runInContext('target.data[18]',context),0xff0000ff);
});
