// Run with node --test tests/*.test.cjs. No browser or packages required.
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const context=vm.createContext({ImageData:class{
  constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}
}});
for(const name of ['valley','world','game','render']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),context,{filename:name+'.js'});
}
const {journey,shrines,bridges,fords,charms,springs,dojo,STEP}=vm.runInContext(
  '({journey,shrines,bridges,fords,charms,springs,dojo,STEP})',context);
function at(g,p,d=1.9){g.hero.x=p.x;g.hero.z=p.z+d}
function frames(g,n,k={}){for(let i=0;i<n;i++)g.step(STEP,k)}
function duel(i=0,emit){
  let g=journey(false,null,emit);at(g,shrines[i]);g.action('use');return g
}
function nearImpact(g,seconds){
  const e=g.foes[0];
  for(let i=0;i<600;i++){
    if(e.wind>0&&e.wind<=seconds)return;
    g.step(STEP);
  }
  assert.fail('No attack');
}
test('early and late guards fail, button mashing cannot refresh parry',()=>{
  let g=duel();nearImpact(g,.24);
  g.action('guard');frames(g,18);g.action('guard');frames(g,16);
  assert.equal(g.parries,0);assert.ok(g.hero.hp<100);
  g=duel();nearImpact(g,.05);frames(g,8);g.action('guard');
  assert.equal(g.parries,0);assert.ok(g.hero.hp<100);
});
test('immediate parry interrupts attack and sparks originate between both fighters',()=>{
  let hit;const g=duel(0,(type,x,z,c)=>{if(type==='parry')hit=c});
  nearImpact(g,.112);g.action('hit');g.action('guard');
  assert.equal(g.hero.wind,0);assert.equal(g.hero.guard,.15);
  frames(g,15);
  assert.equal(g.parries,1);assert.equal(g.hero.hp,100);
  const e=g.foes[0];
  assert.equal(hit.x,(e.x+g.hero.x)/2);assert.equal(hit.z,(e.z+g.hero.z)/2);
  assert.ok(g.hero.clash&&e.clash);
  g.action('hit');frames(g,29);
  assert.equal(e.maxHp-e.hp,68);
});
test('a normal slash resolves during the swing, and the next tap is buffered',()=>{
  const g=duel(),e=g.foes[0];e.x=g.hero.x+1.8;e.z=g.hero.z;
  g.action('hit');assert.equal(e.hp,e.maxHp);frames(g,10);
  assert.equal(e.hp,e.maxHp-19);
  frames(g,12);g.action('hit');frames(g,15);assert.equal(g.hero.combo,2);
});
test('dodge consumes stamina and protects during impact',()=>{
  const g=duel();nearImpact(g,.09);g.action('dodge',{x:1});
  assert.equal(g.hero.energy,74);frames(g,20);assert.equal(g.hero.hp,100);
  assert.ok(g.hero.rest>0);
});
test('red shockwaves cannot be parried',()=>{
  const g=duel(3);g.foes[0].turn=1;nearImpact(g,.11);
  g.action('guard');frames(g,16);assert.equal(g.parries,0);assert.equal(g.hero.hp,71);
});
test('practice loops without damage and can be left',()=>{
  const g=journey();at(g,dojo,0);g.action('use');frames(g,2400);
  assert.ok(g.practice);assert.equal(g.hero.hp,100);g.action('use');assert.equal(g.phase,'road');
});
test('a lost fight restores the last permanent checkpoint',()=>{
  let g=journey();at(g,springs[0],0);g.action('use');
  at(g,shrines[1]);g.action('use');frames(g,3400);assert.equal(g.phase,'dead');
  const retry=journey(false,g.save());assert.equal(retry.hero.hp,100);assert.equal(retry.hero.x,springs[0].x);
});
test('listening and quiet mode support any order, with no encounters',()=>{
  let g=journey(true);g.action('listen');frames(g,60);assert.ok(g.listening);
  frames(g,1,{x:1});assert.ok(!g.listening);
  for(let i of [4,1,2,1,0,3]){
    at(g,shrines[i]);g.action('use');assert.equal(g.foes.length,0);
  }
  assert.equal(g.stage,5);assert.equal(g.phase,'ending');
});
test('world navigation crosses all six bridges and prevents walking on water',()=>{
  for(let z of bridges)for(let x of fords){
    const g=journey(true);
    at(g,{x,z},5);frames(g,224,{z:-1});assert.ok(g.hero.z<z-4);
    frames(g,224,{z:1});assert.ok(g.hero.z>z+4);
    at(g,{x:8,z},5);frames(g,100,{z:-1});assert.ok(g.hero.z>=z+4);
  }
});
test('collect, equip, save, reload, drink tea and refill at a spring',()=>{
  const g=journey();assert.equal(g.equip(1),false);
  for(let c of charms){at(g,c,0);g.action('use')}
  assert.equal(g.owned.length,5);g.equip(1);
  const restored=journey(false,g.save());
  assert.equal(restored.equipped,1);restored.action('guard');assert.equal(restored.hero.guard,.185);
  frames(restored,80);restored.hero.hp=30;restored.action('heal');frames(restored,64);
  assert.equal(restored.hero.hp,76);assert.equal(restored.tea,2);
  at(restored,springs[1],0);restored.action('use');assert.equal(restored.tea,3);
});
test('all five bosses can be defeated with single taps, counters and dodges',()=>{
  let g=journey();
  for(const i of [3,1,4,0,2]){
    at(g,shrines[i]);g.action('use');
    assert.equal(g.phase,'fight');
    const e=g.foes[0];
    for(let j=0;j<5500&&g.phase==='fight';j++){
      const h=g.hero;
      if(e.wind&&e.wind<.112&&e.wind>=.103)g.action(e.move==='quake'?'dodge':'guard');
      if(h.riposte&&!h.clash&&!h.wind)g.action('hit');
      if(!e.wind&&!h.cool&&!h.stun&&Math.hypot(h.x-e.x,h.z-e.z)<2.4)g.action('hit');
      g.step(STEP);
    }
    assert.ok(g.cleared.includes(i),e.kind+' '+e.hp+' '+g.phase);
  }
  assert.equal(g.stage,5);assert.equal(g.phase,'ending');assert.ok(g.parries>0);
});
test('depth buffer respects nearer triangles in both draw orders',()=>{
  vm.runInContext(`
    target=surface(8,8,0,0);
    for(let d of [1,2,0])face([1,1,d],[1,7,d],[7,1,d],d===2?0xff0000:0);
  `,context);
  assert.equal(vm.runInContext('target.z[18]',context),2);
  assert.equal(vm.runInContext('target.data[18]',context),0xff0000ff);
});
