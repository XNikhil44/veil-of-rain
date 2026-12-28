const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({ImageData:class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}});
for(const file of ['valley','world','living','wild','story','game','../forge/moves','rig','post','ridge','reed','perspective']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/'+file+'.js'),'utf8'),ctx);
}
const {journey,STEP,Reed,thirdPerson,shrines,guardWindow}=vm.runInContext('({journey,STEP,Reed,thirdPerson,shrines,guardWindow})',ctx);
const play=(g,n,input={})=>{while(n-->0)g.step(STEP,input)};
const area=quiet=>{let g=journey(quiet);g.travel();return g};
function at(g,b){Object.assign(g.hero,{x:b.x,z:b.z,y:Math.max(Reed.land(b.x,b.z),Reed.roof(b.x,b.z))})}
test('legacy slot, gear, waypoints, checkpoint and guardians survive travel',()=>{
 const g=journey(false,{owned:[1],equipped:1,life:{outfit:2,weapon:3},checkpoint:{x:4,z:1},cleared:[0]});
 g.waypoint=shrines[2];g.hero.x=5.5;
 assert.ok(g.travel());assert.equal(g.reeds.bits,0);
 assert.equal(guardWindow(g),.185);
 for(let b of Reed.bells){at(g,b);g.action('use');g.action('use')}
 assert.equal(g.reeds.bits,7);assert.equal(g.stage,1);
 assert.ok(g.travel());assert.equal(g.hero.x,5.5);assert.equal(g.target(),shrines[2]);
 let s=journey(false,g.save());assert.equal(s.reeds.bits,7);assert.equal(s.hero.x,4);
 assert.equal(s.life.weapon,3);assert.equal(s.equipped,1);assert.equal(s.life.outfit,2);
});
test('wading, swimming, arrival and ringing the island bell from the gate',()=>{
 const g=area(true);let swam=false;
 for(let i=0;i<950&&g.hero.z>-6;i++){g.step(STEP,{z:-1});swam||=g.hero.swim}
 assert.ok(swam);assert.ok(!g.hero.swim);g.action('use');assert.equal(g.reeds.bits,1);
 at(g,Reed.court);g.action('use');assert.ok(!g.arena);assert.equal(g.phase,'road');
});
test('climb stairs and cross three roof gaps with sprint and jump',()=>{
 const g=area(false),h=g.hero;
 play(g,246,{x:1});play(g,20);play(g,218,{z:-1});play(g,18);
 assert.ok(h.y>4,'roof '+[h.x,h.y,h.z]);
 for(let v of [{x:1},{x:1},{z:-1}]){
   play(g,11,v);g.action('jump');play(g,90,{...v,run:true});play(g,26);
   assert.ok(h.y>3.75,'roof landing '+[h.x,h.y,h.z]);
 }
 g.action('use');assert.equal(g.reeds.bits,4)
});
test('Warden uses campaign deflect, counter and finisher without clearing a valley boss',()=>{
 let events=[];
 let g=journey(false,null,t=>events.push(t),()=>.15);
 g.travel();at(g,Reed.court);g.action('use');assert.equal(g.arena,Reed.warden);
 assert.equal(g.travel(),false);
 let e=g.foes[0];for(let i=0;i<500&&(!e.wind||e.wind>.088);i++)play(g,1);
 g.action('guard');play(g,13);assert.equal(g.parries,1);assert.ok(g.contact);
 e.hp=1;g.action('hit');play(g,45);assert.equal(g.phase,'finisher');play(g,320);
 assert.ok(g.reeds.won);assert.equal(g.stage,0);assert.ok(g.district);
 assert.equal(events.filter(v=>v==='victory').length,1);assert.ok(journey(false,g.save()).reeds.won);
});
test('momentum, braking and diagonal normalization work in both regions',()=>{
 for(let g of [journey(),area(false)]){
  let h=g.hero;play(g,1,{x:1,run:true});let start=h.vx;
  play(g,28,{x:1,z:-1,run:true});assert.ok(start>0&&h.vx>start);assert.ok(Math.hypot(h.vx,h.vz)<=7.651);
  play(g,30);assert.equal(h.vx,0);assert.equal(h.vz,0)
 }
});
test('facing north or east rotates walk and dodge directions with camera',()=>{
 thirdPerson.lens.yaw=Math.PI/2;
 const v=thirdPerson.moveInput({x:0,z:-1});assert.ok(Math.abs(v.x-1)<1e-5);
 const g=area(false);g.action('dodge',v);play(g,23);assert.ok(g.hero.x>2);
});
test('stationary dodge creates space away from a locked enemy',()=>{
 const g=journey();g.hero.z=-13;g.action('use');
 const e=g.foes[0],p=g.hero;e.x=p.x+1.76;e.z=p.z;e.wait=1;
 const x=p.x;g.action('dodge');play(g,14);assert.ok(p.x<x-1);
});
test('dodge exit can buffer guard but an early tap cannot cancel dodge',()=>{
 const g=journey();g.action('dodge');play(g,4);g.action('guard');play(g,15);
 assert.ok(g.hero.dash>0);assert.equal(g.hero.guard,0);
 g.action('guard');assert.equal(g.hero.guard,0);play(g,6);
 assert.equal(g.hero.dash,0);assert.ok(g.hero.guard>0&&g.hero.guard<=.15)
});
test('a swing cuts both gate canes once, ignores stems behind, and resets on re-entry',()=>{
 const cues=[],g=journey(false,null,t=>cues.push(t));
 g.travel();
 const behind={...g.canes[0],z:g.hero.z+.7};g.canes.push(behind);
 g.action('hit');play(g,12);
 assert.equal(g.canes.filter(c=>c.cut).length,2);
 assert.equal(behind.cut,null);
 assert.notEqual(g.canes[0].cut.y,g.canes[1].cut.y);
 play(g,50);g.action('hit');play(g,15);
 assert.equal(cues.filter(t=>t==='split').length,1);
 g.travel();g.travel();assert.ok(g.canes.every(c=>!c.cut));
 const q=area(true);q.action('hit');play(q,20);
 assert.ok(q.canes.every(c=>!c.cut));
});
test('a sideways dodge moves off the attack line while facing the attacker',()=>{
 const g=area(false);at(g,Reed.court);g.action('use');
 const p=g.hero,e=g.foes[0];g.action('dodge',{x:1});play(g,19);
 assert.ok(p.x>1.4);
 assert.ok(Math.cos(Math.atan2(e.x-p.x,e.z-p.z)-p.angle)>.93);
});
test('a return cut can be deflected twice or interrupted by an immediate counter',()=>{
 for(const counter of [false,true]){
   const g=area(false);at(g,Reed.court);g.action('use');
   const e=g.foes[0];e.z=g.hero.z-1.79;
   Object.assign(e,{move:'cut',wind:.04,duration:.71,follow:true});
   g.action('guard');play(g,6);
   assert.equal(g.parries,1);assert.equal(e.reply,true);
   if(counter){
     g.action('hit');play(g,32);
     assert.ok(!e.reply&&!e.wind&&e.hp<e.maxHp);
   }else{
     for(let i=0;i<120&&(!e.wind||e.wind>.08);i++)play(g,1);
     assert.equal(e.move,'reply');g.action('guard');play(g,12);
     assert.equal(g.parries,2);assert.equal(g.hero.hp,100);
   }
 }
});
test('the Warden court leaves space for a full dry backstep',()=>{
 const g=area(false);at(g,Reed.court);g.action('use');
 const start=g.hero.z;g.action('dodge');play(g,26);
 assert.ok(g.hero.z>start+2.25);
 play(g,60,{z:1});
 assert.ok(Reed.land(g.hero.x,g.hero.z)>.15);
});
