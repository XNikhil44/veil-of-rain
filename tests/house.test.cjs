const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['valley','world','living','wild','story','game','post','ridge','reed','../forge/moves','rig'].map(k=>fs.readFileSync(path.resolve(__dirname,'../src/'+k+'.js'),'utf8')).join('\n');
const {journey,House,STEP,Reed}=Function('ImageData',src+';return {journey,House,STEP,Reed}')(class {data=new Uint8Array(4)});
function start(){
 const g=journey(true);Object.assign(g.hero,{x:3,z:2});g.action('use');assert.ok(House.built(g));
 Object.assign(g.hero,{x:5.5,z:3.6});return g;
}
function walk(g,axis,dest,run=false){
 const h=g.hero,sign=Math.sign(dest-h[axis]);
 for(let n=0;n<450;n++){
   if((dest-h[axis])*sign<.05)break;
   const y=House.level(g);g.step(STEP,{[axis]:sign,run});
   assert.ok(Math.abs(y-House.level(g))<.09,'floor continuity');
 }
 assert.ok(Math.abs(h[axis]-dest)<.12,JSON.stringify([h.x,h.z,axis,dest,g.loft]));
}
test('entrance and all four shoji pass from both sides, landings connect and return to porch',()=>{
 for(const run of [true,false]){
  const g=start(),h=g.hero,X=d=>walk(g,'x',d,run),Z=d=>walk(g,'z',d,run);
  Z(-3.1);assert.ok(House.inside(g));
  for(const x of [3.8,7.25]){X(x);Z(-5.95);assert.ok(g.nearby());g.action('use');Z(-3)}
  Z(-1.5);X(10);Z(-8.45);assert.ok(g.loft);X(8.6);Z(-5.8);X(7.25);
  assert.equal(g.nearby().cue,'splash');g.action('use');assert.ok(g.steam);
  Z(-3.2);X(3.8);Z(-5.95);g.action('use');assert.equal(g.life.light,1);assert.ok(g.listening);
  Z(-3);X(7.25);Z(-5.85);X(8.62);Z(-8.45);X(10);Z(-1.6);assert.equal(g.loft,false);
  X(5.5);Z(2.5);assert.ok(!House.inside(g));assert.equal(House.level(g),0);
  for(let i=0;i<160;i++)g.step(STEP);
  assert.equal(g.screens[0].slide,0);
 }
});
test('wall blocks entry, threshold does not pinch or replay sounds while waiting',()=>{
 const g=start();g.hero.x=3.7;
 for(let i=0;i<220;i++)g.step(STEP,{z:-1});
 assert.ok(!House.inside(g));
 Object.assign(g.hero,{x:5.5,z:-.6,vz:0});
 for(let i=0;i<360;i++)g.step(STEP);
 assert.equal(g.screens[0].slide,1);
});
test('snow freezes the Reed Moon crossing, then thaw restores swimming',()=>{
 const cues=[],g=journey(true,null,name=>cues.push(name));g.travel();g.reeds.sky=2;
 for(let n=0;n<500&&g.hero.z> -.55;n++){
   g.step(STEP,{z:-1});
   assert.ok(!g.hero.swim&&g.hero.y>=0);
 }
 assert.ok(g.hero.z<=-.55&&g.hero.onIce);assert.ok(cues.includes('iceStep'));
 g.reeds.sky=1;
 for(let i=0;i<150;i++)g.step(STEP);
 assert.equal(g.hero.swim,true);assert.equal(g.hero.onIce,false);
 g.reeds.sky=2;g.step(STEP);assert.ok(!g.hero.swim&&g.hero.ground);
});
test('shoji sound plays once on approach and stays quiet while waiting',()=>{
 const cues=[],g=journey(false,{life:{camps:[0]}},k=>cues.push(k));
 Object.assign(g.hero,{x:5.5,z:1});
 for(let i=0;i<510;i++)g.step(STEP);
 assert.equal(cues.filter(k=>k==='shoji').length,1);
 assert.deepEqual(g.save().life.camps,[0]);
});
test('buffered dodge keeps the tapped direction after release, guard waits for unlock',()=>{
 const g=journey(false),p=g.hero;
 p.lock=.06;g.action('dodge',{x:1});for(let i=0;i<10;i++)g.step(STEP);
 assert.ok(p.dash>0&&Math.abs(p.dodgeDir-Math.PI/2)<.001);
 const k=journey(false);k.hero.lock=.058;k.action('guard');
 assert.equal(k.hero.guard,0);for(let i=0;i<8;i++)k.step(STEP);
 assert.ok(k.hero.guard>0);
});
test('doorway shelter fades monotonically, stops at full cover and restores outdoor weather',()=>{
 const g=start(),h=g.hero;
 assert.equal(House.exposure(g),1);assert.ok(!House.underRoof(g,h.x,h.z));
 Object.assign(h,{x:5.5,z:-1.5});
 let prev=1;
 for(let i=0;i<180;i++){
   g.step(STEP);
   const next=House.exposure(g);
   assert.ok(next<=prev&&prev-next<.1);prev=next;
 }
 assert.equal(prev,0);
 assert.ok(House.underRoof(g,5.5,-1.5));
 assert.ok(!House.underRoof(g,5.5,1));
 Object.assign(h,{x:5.5,z:2});
 for(let i=0;i<180;i++){
   g.step(STEP);
   const next=House.exposure(g);
   assert.ok(next>=prev&&next-prev<.1);prev=next;
 }
 assert.equal(prev,1);
 g.interior=1;g.travel();
 assert.equal(House.exposure(g),1);
});
test('rain and snow do not produce indoor water ripples or snowy fox prints; jumping lands on wood',()=>{
 const events=[],g=journey(true,null,(k,x,z,n)=>events.push({k,x,z,n}));
 Object.assign(g.hero,{x:3,z:2});g.action('use');
 Object.assign(g.hero,{x:5.5,z:-1.8});g.life.weather=2;
 for(let i=0;i<40;i++)g.step(STEP,{z:-1});
 assert.ok(House.inside(g));assert.ok(!g.life.ripples?.length);
 g.action('jump');
 for(let i=0;i<125;i++)g.step(STEP);
 assert.ok(g.hero.ground);
 assert.ok(events.some(o=>o.k==='land'));
 assert.ok(events.some(o=>o.k==='wood'));
 assert.ok(!events.some(o=>['snowStep','mud','splash'].includes(o.k)));
 g.life.weather=5;
 Object.assign(g.life.fox,{x:g.hero.x-.5,z:g.hero.z});
 g.life.prints=[];
 for(let i=0;i<24;i++)g.step(STEP);
 assert.ok(House.underRoof(g,g.life.fox.x,g.life.fox.z));
 assert.equal(g.life.prints.length,0);
});
