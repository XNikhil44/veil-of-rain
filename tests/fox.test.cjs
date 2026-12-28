const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=['valley','world','living','wild','story','game','post','ridge','reed','../forge/moves','rig'].map(k=>
 fs.readFileSync(path.resolve(__dirname,'../src/'+k+'.js'),'utf8')).join('\n');
const {journey,STEP,dist,companion,keepsakes,shrines,Reed,foxOrder}=Function('ImageData',src+
 '\nreturn {journey,STEP,dist,companion,keepsakes,shrines,Reed,foxOrder}')(class {data=new Uint8Array(4)});
const play=(g,n,v={})=>{while(n-->0)g.step(STEP,v)};
const create=(events=[],quiet=true)=>journey(quiet,null,(k,x,z,n)=>events.push({k,x,z,n}));
test('pet approach, timed hand contact, breath and release follow one clock',()=>{
 const events=[],g=create(events);
 companion(g,'pet');assert.ok(!g.hero.affection);play(g,157);
 assert.ok(g.hero.affection&&g.life.fox.sit>.9&&g.life.fox.contact>.9);
 assert.ok(dist(g.hero,g.life.fox)<1.12);
 play(g,301);assert.equal(g.hero.affection,null);
 for(const k of ['fur','foxBreath'])assert.equal(events.filter(e=>e.k===k).length,1);
 companion(g,'pet');assert.equal(g.life.bond,1);
});
test('berry can only be offered once and cannot be spent while swimming',()=>{
 const events=[],g=create(events);g.travel();g.life.memories=[4];g.hero.swim=true;
 companion(g,'feed');assert.equal(g.life.gifts.length,0);
 g.hero.swim=false;companion(g,'feed');play(g,411);companion(g,'feed');
 assert.equal(events.filter(e=>e.k==='nibble').length,1);
 assert.deepEqual(g.save().life.gifts,[4]);
});
test('cone leaves the hand, lands, is carried and returned in both districts',()=>{
 for(const reed of [false,true]){
   const events=[],g=create(events);if(reed)g.travel();
   g.order('fetch');assert.ok(g.life.fox.toy);
   let carried=false;
   for(let i=0;i<620;i++){g.step(STEP);if(g.life.fox.toy?.carried)carried=true}
   assert.ok(carried);assert.equal(g.life.fetches,1);assert.equal(g.life.fox.toy,null);
   assert.equal(events.filter(e=>e.k==='coneLand').length,1);
   assert.equal(journey(true,g.save()).life.fetches,1);
 }
});
test('stay, recall and travel release the previous command cleanly',()=>{
 const g=create(),f=g.life.fox;g.order('stay');const pos={...f};
 play(g,112,{x:1});assert.equal(dist(pos,f),0);
 g.order('call');play(g,143);assert.ok(dist(g.hero,f)<1.5);
 g.order('seek');assert.ok(f.lead);g.travel();
 assert.equal(f.lead,null);assert.equal(f.paws.length,0);
});
test('fox waits for a slow traveller then reaches the buried keepsake',()=>{
 const g=create(),f=g.life.fox;g.life.keepsakes=[0];g.order('seek');
 play(g,420);assert.ok(f.waiting);assert.ok(dist(g.hero,f)<5.65);
 const o=f.lead;assert.equal(o.i,1);
 for(let i=0;i<1250&&!f.dig;i++){
   const d=dist(g.hero,f);g.step(STEP,d<1?{}:{x:(f.x-g.hero.x)/d,z:(f.z-g.hero.z)/d});
 }
 assert.ok(f.dig>0,'fox should dig');
});
test('all six sounds require a dig, persist once and leave both story paths intact',()=>{
 const events=[],g=create(events);
 for(const o of keepsakes){
   if(o.district!==g.district)g.travel();
   Object.assign(g.hero,{x:o.x,z:o.z+1});if(g.district)g.hero.y=Reed.land(g.hero.x,g.hero.z);
   Object.assign(g.life.fox,{x:o.x,z:o.z+.82});
   g.order('seek');assert.equal(g.target(),o);assert.notEqual(g.nearby(),o);
   play(g,320);assert.equal(g.nearby(),o);g.action('use');
   assert.ok(g.life.keepsakes.includes(o.i));
 }
 assert.equal(events.filter(e=>e.k==='keepsake').length,6);
 assert.deepEqual(journey(true,g.save()).life.keepsakes,[0,1,2,3,4,5]);
 assert.equal(g.stage,0);assert.equal(g.reeds.bits,0);
 g.order('seek');assert.equal(g.life.fox.lead,null);
});
test('legacy save fields are optional and malformed finds cannot be replayed',()=>{
 const g=journey(false,{life:{name:'Hoshi',bond:3,keepsakes:[2,2,-3,999,'0']}});
 assert.deepEqual(g.life.keepsakes,[2]);assert.equal(g.life.name,'Hoshi');assert.equal(g.life.fetches,0);
});
test('combat overrides petting and refuses new commands',()=>{
 const g=create([],false);companion(g,'pet');play(g,152);
 Object.assign(g.hero,{x:shrines[0].x,z:shrines[0].z+2});g.action('use');
 assert.equal(g.phase,'fight');assert.equal(g.hero.affection,null);
 assert.equal(foxOrder(g,'seek'),'');assert.equal(g.life.fox.lead,null);
});
test('birds scatter, settle again and deer return to their home range',()=>{
 const events=[],g=create(events),a=g.life.deer[0],b=g.life.flocks[0];g.life.weather=4;
 g.hero.x=b.x;g.hero.z=b.z;play(g,108);assert.ok(b.flight>.5);
 g.hero.x=a.x;g.hero.z=a.z;play(g,70);assert.ok(a.flee);
 g.hero.x=10;play(g,1130);assert.equal(b.flight,0);assert.ok(dist(a,a.home)<6);
 for(const k of ['flutter','hoof'])assert.ok(events.some(o=>o.k===k));
});

test('a traveller can walk the entire route across both rivers and collect all six sounds',()=>{
 const g=create(),f=g.life.fox;
 for(const o of keepsakes){
   if(o.district!==g.district)g.travel();
   g.order('seek');assert.equal(f.lead,o);
   for(let i=0;i<3800&&g.nearby()!==o;i++){
     const d=dist(g.hero,f);
     g.step(STEP,d<.8?{}:{x:(f.x-g.hero.x)/d,z:(f.z-g.hero.z)/d});
   }
   assert.equal(g.nearby(),o);g.action('use');
 }
 assert.equal(g.life.keepsakes.length,6);
});
test('Reed Moon trails go around the lake and decline an isolated island',()=>{
 const g=create();g.travel();
 const h=g.hero,f=g.life.fox;
 for(const [x,z] of [[1,-7],[0,-21]]){
   Object.assign(h,{x,z,y:Reed.land(x,z)});Object.assign(f,{x,z});
   g.order('seek');
   if(z===-7){assert.equal(f.accepted,false);continue}
   assert.ok(f.route.length>1);
   for(let i=0;i<4000&&!f.dig;i++){
     const d=dist(h,f);
     g.step(STEP,d<.8?{}:{x:(f.x-h.x)/d,z:(f.z-h.z)/d});
     assert.ok(Reed.land(f.x,f.z)>.08);
   }
   assert.ok(f.dig>0);
 }
});
test('petting and feeding plant the paws while the fox faces the hero',()=>{
 for(const action of ['pet','feed']){
  const events=[],g=create(events),f=g.life.fox;
  g.life.memories=[4];g.time=2400;companion(g,action);
  play(g,130);
  const at={...f},paws=events.filter(e=>e.k==='paw').length;
  assert.equal(f.speed,0);
  for(let i=0;i<160;i++){
    const phase=f.tailPhase;
    play(g,1);
    assert.equal(dist(f,at),0);
    assert.equal(f.walk,at.walk);
    assert.ok(Math.abs(f.angle-at.angle)<.005);
    const delta=(f.tailPhase-phase+Math.PI*2)%(Math.PI*2);
    assert.ok(delta>=STEP*3-1e-9&&delta<=STEP*8+1e-9);
  }
  assert.equal(events.filter(e=>e.k==='paw').length,paws);
 }
});
