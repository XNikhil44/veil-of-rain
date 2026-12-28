const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const files=['valley','world','living','wild','story','game','../forge/moves','rig','post','ridge','reed','sound'];
const src=files.map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
const {journey,STEP,shrines,ear,edgePair,Reed,dojo}=Function('ImageData','document','location',src+
  '\nreturn {journey,STEP,shrines,ear,edgePair,Reed,dojo}')(class {data=new Uint8ClampedArray(4)},{getElementById:()=>({})},{protocol:'https:'});
function play(g,n,keys={}){while(n-->0)g.step(STEP,keys)}
function duel(events=[],roll=.68){
  const g=journey(false,null,(k,x,z,n)=>events.push({k,x,z,n}),()=>roll);
  const h=g.hero;
  Object.assign(h,{x:shrines[0].x,z:shrines[0].z+3});
  g.action('use');
  const e=g.foes[0];
  Object.assign(e,{x:h.x,z:h.z-1.84,angle:0,wait:4});
  h.angle=Math.PI;
  return {g,h,e};
}
function warn(e,move,time){
  Object.assign(e,{wind:time,duration:1,reach:3,arc:1.4,move,turn:1});
}
test('jump spends once, carries momentum and lands once without phantom footfalls',()=>{
  const events=[],{g,h}=duel(events);
  g.action('jump',{x:1});play(g,20,{x:1});g.action('jump');
  assert.ok(h.lift>.8&&h.x>.4);assert.equal(h.energy,86);
  assert.equal(events.some(o=>o.k==='foot'),false);
  play(g,70);assert.ok(h.ground&&h.landWeight>0);assert.equal(h.lift,0);
  for(const k of ['land','launch'])assert.equal(events.filter(o=>o.k===k).length,1);
});
test('a low sweep, quake and ground marker miss above the threshold, high cuts connect',()=>{
  for(const move of ['sweep','quake','heavy']){
    const {g,h,e}=duel();
    warn(e,move,.235);g.life.zones=[{x:h.x,z:h.z,radius:1,life:.18}];
    g.action('jump');play(g,34);
    if(move==='heavy')assert.ok(h.hp<100);
    else assert.ok(h.hp===100&&h.riposte>0);
  }
  const {g,h,e}=duel();warn(e,'sweep',.01);g.action('jump');play(g,4);
  assert.ok(h.hp<100);
});
test('aerial slash deals damage, tackle displaces a guard and only one air action fits',()=>{
  for(const key of ['hit','heavy','dodge']){
    const {g,h,e}=duel();g.action('jump');play(g,24);
    if(key==='heavy')e.guard=.41;
    g.action(key,{x:1});play(g,2);
    assert.equal(h.airMove,{hit:'leap',heavy:'tackle',dodge:'slip'}[key]);
    const energy=h.energy;
    g.action(key==='dodge'?'hit':'dodge');play(g,20);
    assert.equal(h.energy,energy);
    if(key==='hit')assert.equal(e.hp,e.maxHp-31);
    if(key==='heavy')assert.ok(e.posture>=50&&e.hp===e.maxHp&&h.ground);
    if(key==='dodge')assert.ok(h.x>1.5&&!h.wind);
  }
});
test('enemy plunge locks at takeoff and can be deflected on landing',()=>{
  const {g,h,e}=duel();
  warn(e,'leap',.69);e.z=h.z-4;
  play(g,38);assert.ok(e.lift>1);
  const heading=e.angle;h.x+=.3;play(g,33);assert.equal(e.angle,heading);
  g.action('guard');play(g,18);assert.equal(g.parries,1);assert.equal(h.hp,100);
});
test('tackle beats auto-parry, lateral dodge and high jump beat tackle',()=>{
  for(const key of ['none','dodge','jump']){
    const {g,h,e}=duel();warn(e,'tackle',.51);g.assist=true;
    play(g,26);assert.ok(e.lift>.4);
    if(key==='dodge')play(g,18);
    g.action(key,{x:key==='dodge'?1:0});play(g,42);
    assert.equal(g.parries,0);assert.equal(h.hp===100,key!=='none');
  }
});
test('enemy evasive leap clears Moon Arc and commits to a reply',()=>{
  const {g,e}=duel([],.53);
  Object.assign(e,{turn:1,wait:0,plan:'cut'});
  play(g,8);assert.ok(e.lift>0&&e.reply);
  g.action('moon');play(g,27);assert.equal(e.hp,e.maxHp);
  play(g,49);assert.equal(e.move,'reply');
});
test('contacts use finite edges and suppress damage only on intersecting swings',()=>{
  const a=[[0,0,0],[1,0,0]],b=[[2,0,-1],[2,0,1]];
  assert.equal(edgePair(a,b).gap,1);assert.equal(edgePair(a,a).gap,0);
  const events=[],{g,h,e}=duel(events);
  g.action('hit');warn(e,'cut',h.wind);play(g,20);
  const contact=events.find(o=>o.k==='steel');
  assert.ok(contact&&contact.z>e.z&&contact.z<h.z);
  assert.equal(h.hp,100);assert.equal(e.hp,e.maxHp);assert.equal(g.parries,0);
});
test('both exploration modes allow valley jumps and the gate resets all flight state',()=>{
  for(const peaceful of [true,false]){
    const g=journey(peaceful);
    g.action('jump');play(g,25);assert.ok(g.hero.lift>.9);
    g.travel();assert.equal(g.hero.lift,0);assert.equal(g.hero.ground,true);
    g.action('jump');play(g,20);assert.ok(g.hero.y>Reed.land(0,11.8)+.7);
  }
});
test('cut stems settle individually and play one contact each',()=>{
  const cues=[],g=journey(false,null,k=>cues.push(k));g.travel();g.action('hit');play(g,25);
  const cut=g.canes.filter(c=>c.cut);
  assert.ok(cut.length>=2);assert.ok(!cues.includes('caneLand'));
  play(g,220);assert.equal(cues.filter(k=>k==='caneLand').length,cut.length);
});
test('rotating the listener swaps sides and attenuates distant sounds',()=>{
  assert.ok(ear(4,0,0).pan>.5&&ear(4,0,Math.PI).pan<-.5);
  assert.ok(ear(0,-7,Math.PI/2).pan<-.5);
  assert.ok(ear(0,6,0).rear>.5&&ear(0,-6,0).rear===0);
  assert.ok(ear(4,0,0).gain>ear(12,0,0).gain);
});
test('training teaches the complete sequence without hurting either fighter',()=>{
  const seen=new Set(),g=journey(false,null,(k,x,z,n)=>{if(k==='warn')seen.add(n)},()=>.4);
  Object.assign(g.hero,dojo);g.action('use');play(g,2200);
  for(const m of ['sweep','leap','tackle'])assert.ok(seen.has(m),m);
  assert.equal(g.hero.hp,100);assert.equal(g.foes[0].hp,100);
});
