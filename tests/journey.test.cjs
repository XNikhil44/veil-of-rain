// Run with node --test tests/*.test.cjs. No browser or packages required.
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const context=vm.createContext({ImageData:class{
  constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}
}});
for(const name of ['valley','world','living','wild','story','game','../forge/armour','../forge/moves','rig','cinema','places','weather','render']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),context,{filename:name+'.js'});
}
const {journey,shrines,bridges,fords,charms,springs,dojo,STEP}=vm.runInContext(
  '({journey,shrines,bridges,fords,charms,springs,dojo,STEP})',context);
function at(g,p,d=1.9){g.hero.x=p.x;g.hero.z=p.z+d}
function frames(g,n,k={}){for(let i=0;i<n;i++)g.step(STEP,k)}
function sequence(seed=25){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
function duel(i=0,emit,rng=sequence()){
  let g=journey(false,null,emit,rng);g.assist=false;at(g,shrines[i]);g.action('use');return g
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
  const g=duel(3);g.foes[0].plan='quake';g.assist=true;nearImpact(g,.11);
  g.action('guard');frames(g,16);assert.equal(g.parries,0);assert.equal(g.hero.hp,71);
});
test('practice loops without damage and can be left',()=>{
  const g=journey();at(g,dojo,0);g.action('use');frames(g,2400);
  assert.ok(g.practice);assert.equal(g.hero.hp,100);g.action('use');assert.equal(g.phase,'road');
});
test('a lost fight restores the last permanent checkpoint',()=>{
  let g=journey(false,null,()=>{},sequence());g.assist=false;at(g,springs[0],0);g.action('use');
  at(g,shrines[1]);g.action('use');frames(g,3400);assert.equal(g.phase,'dead');
  const retry=journey(false,g.save());assert.equal(retry.hero.hp,100);assert.equal(retry.hero.x,springs[0].x);
});
test('listening and quiet mode support any order, with no encounters',()=>{
  let g=journey(true);g.action('listen');frames(g,60);assert.ok(g.listening);
  frames(g,1,{x:1});assert.ok(!g.listening);
  for(let i of [4,1,2,1,0,3]){
    const path=solutions[i].map(j=>stones[i*3+j]);
    if(!g.life.solved.includes(i))for(let stone of path){at(g,stone,0);g.action('use')}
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
  let g=journey(false,null,()=>{},sequence());g.assist=false;
  for(const i of [3,1,4,0,2]){
    at(g,shrines[i]);g.action('use');
    assert.equal(g.phase,'fight');
    const e=g.foes[0];
    for(let j=0;j<5500&&g.phase==='fight';j++){
      const h=g.hero;
      if(e.wind&&e.wind<.112&&e.wind>=.103)g.action(e.move==='quake'?'dodge':'guard');
      if((e.broken||h.riposte)&&!h.clash&&!h.wind)g.action('hit');
      if(!e.wind&&!h.cool&&!h.stun&&Math.hypot(h.x-e.x,h.z-e.z)<2.4)g.action('hit');
      g.step(STEP);
    }
    if(g.phase==='finisher')frames(g,310);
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

test('assisted guard deflects a neutral hit, pays stamina and respects cooldown',()=>{
  const g=duel();g.assist=true;
  nearImpact(g,.06);frames(g,10);
  assert.equal(g.parries,1);assert.ok(g.hero.assisted);
  assert.ok(g.hero.energy<100&&g.hero.autoWait>2);
  const e=g.foes[0];
  frames(g,50);e.stun=e.wait=0;e.move='quick';e.wind=.05;
  frames(g,8);assert.equal(g.parries,1);assert.ok(g.hero.hp<100);
});
test('manual guard takes precedence over assist and gives a stronger riposte',()=>{
  const g=duel();g.assist=true;
  nearImpact(g,.09);g.action('guard');frames(g,14);
  assert.equal(g.hero.assisted,false);assert.equal(g.parries,1);
  assert.equal(g.hero.energy,100);assert.ok(g.foes[0].posture>=30);
});
test('holding guard absorbs a cut but high pressure breaks the player stance',()=>{
  const g=duel();nearImpact(g,.12);g.hero.posture=96;g.hero.pressure=1;
  frames(g,20,{hold:true});
  assert.equal(g.hero.hp,100);assert.ok(g.hero.broken);
  g.action('dodge');assert.equal(g.hero.dash,0);
  frames(g,105);assert.equal(g.hero.broken,0);
});
test('a last-moment dodge opens a counter and a spent dodge does not repeat',()=>{
  const g=duel();nearImpact(g,.08);g.action('dodge',{x:1});
  frames(g,13);assert.ok(g.hero.riposte&&g.hero.evade);
  frames(g,17);g.action('hit');
  assert.ok(g.hero.wind&&g.hero.focus);
});
test('a guarded boss punishes a slash with a visible counter',()=>{
  const g=duel(),e=g.foes[0];e.x=g.hero.x+1.9;e.z=g.hero.z;e.guard=.4;
  g.action('hit');frames(g,12);
  assert.equal(e.hp,e.maxHp);assert.ok(e.reply);assert.ok(g.hero.posture>0);
  frames(g,24);assert.equal(e.move,'reply');assert.ok(e.wind>0);
});
test('rainstep pierces a guard and cannot be cast during cooldown',()=>{
  const g=duel(),e=g.foes[0];e.guard=.4;
  g.action('thrust');frames(g,26);assert.ok(e.hp<e.maxHp&&e.stun>0);
  assert.ok(g.hero.thrustCd>3);frames(g,53);
  g.action('thrust');assert.equal(g.hero.wind,0);
});
test('moon arc catches a moving target during its sidestep',()=>{
  const g=duel(),e=g.foes[0];e.x=g.hero.x+1.6;e.z=g.hero.z;
  e.dash=.205;e.side=Math.PI/2;e.angle=-Math.PI/2;
  g.action('moon');frames(g,24);
  assert.ok(e.posture>=40&&e.stun>0);assert.equal(e.dash,0);
});
test('different random values vary the first boss attack, with a committed warning',()=>{
  const moves=new Set();
  for(const r of [.01,.31,.72,.91]){
    const g=duel(0,undefined,()=>r),e=g.foes[0];
    nearImpact(g,.35);const planned=e.move;frames(g,12);
    assert.equal(e.move,planned);moves.add(planned);
  }
  assert.ok(moves.size>=3);
});
test('enemy can sidestep, then announce a counter',()=>{
  const g=duel(1,undefined,()=>.05),e=g.foes[0];
  e.turn=1;e.wait=0;e.x=g.hero.x+1.7;e.z=g.hero.z;
  frames(g,1);assert.ok(e.dash&&e.reply);const z=e.z;
  frames(g,35);assert.notEqual(e.z,z);assert.equal(e.move,'reply');
});
for(const style of ['vault','draw']){
  test(style+' finisher blocks inputs and awards a single victory after the animation',()=>{
    let awards=0;
    const g=duel(0,t=>{if(t==='clear')awards++}),e=g.foes[0];
    e.x=g.hero.x+1.8;e.z=g.hero.z;
    if(style==='vault')e.broken=1.8;else e.hp=1;
    g.action('hit');frames(g,20);
    assert.equal(g.finisher.style,style);assert.equal(awards,0);
    g.action('listen');g.action('use');g.action('dodge');frames(g,100);
    assert.equal(g.hero.dash,0);assert.equal(g.phase,'finisher');
    frames(g,200);assert.equal(g.phase,'road');assert.equal(awards,1);
    assert.equal(g.stage,1);assert.equal(g.finisher,null);
  });
}

test('blood only accompanies damaging hits in duels and can be disabled',()=>{
  assert.equal(journey(true).blood,false);
  for(const mode of ['on','off','practice']){
    const cues=[];
    const g=journey(false,null,k=>cues.push(k),sequence());
    at(g,mode==='practice'?dojo:shrines[0]);g.action('use');
    g.blood=mode!=='off';
    const e=g.foes[0];e.x=g.hero.x+1.7;e.z=g.hero.z;
    g.action('hit');frames(g,18);
    assert.ok(cues.includes('cut'));
    assert.equal(cues.includes('blood'),mode==='on');
  }
});
test('cinematic cue order survives a long frame and the guard window stays at 150 ms',()=>{
  const cues=[];
  const g=duel(0,k=>cues.push(k)),e=g.foes[0];
  e.x=g.hero.x+1.7;e.z=g.hero.z;e.hp=1;
  g.action('hit');frames(g,20);
  assert.equal(g.finisher.duration,2.44);
  for(let i=0;i<7;i++)g.step(.37);
  assert.deepEqual(cues.filter(k=>['draw','bind','slice','pull','release','sheathe','clear'].includes(k)),
    ['draw','bind','slice','pull','release','sheathe','clear']);
  assert.equal(vm.runInContext('PARRY',context),.15);
});
test('Godot tracks and Blender meshes have finite coordinates and valid indices',()=>{
  const {motions,armour,motion}=vm.runInContext('({motions,armour,motion})',context);
  assert.equal(Object.keys(motions).length,17);
  for(const [key,track] of Object.entries(motions)){
    assert.equal(track.length%3,0);
    assert.ok(track.length>=363);
    for(let i=0;i<=300;i++)assert.ok(motion(key,i/300).every(Number.isFinite));
  }
  for(const [key,data] of Object.entries(armour)){
    if(key==='palette')continue;
    const [verts,faces]=data;
    assert.ok(verts.length&&faces.length);
    for(let v of verts)assert.ok(v.length===3&&v.every(Number.isFinite));
    for(let [a,b,c,m] of faces){
      assert.ok([a,b,c].every(i=>verts[i]));
      assert.ok(Number.isInteger(armour.palette[m]));
    }
  }
});
test('both blade paths enter, clear the back plate and retract on all five guardians',()=>{
  const sample=vm.runInContext(`(function(style,kind,time){
    const s=journey(),foe={kind,color:0x68272d};
    s.foes=[foe];s.finisher={time,style,duration:2.44};
    target=surface(128,72,0,0);
    const savedActor=actor;
    let tip;
    actor=(...args)=>{
      savedActor(...args);
      if(args[4].measure)tip=args[4].measure.tip;
    };
    const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{
      get(obj,k){return obj[k]||(()=>{})}
    });
    try{cinematic(ctx,s,true)}finally{actor=savedActor}
    const [x,,pitch]=motion('victim',time/2.44);
    const scale=['monk','warden'].includes(kind)?1.2:1.09;
    return (tip[0]-x)/scale+.26*sin(pitch);
  })`,context);
  for(let style of ['draw','vault'])for(let boss of shrines){
    assert.ok(sample(style,boss.kind,.74)<-.21);
    assert.ok(sample(style,boss.kind,.84)>-.21);
    assert.ok(sample(style,boss.kind,.98)>.21);
    assert.ok(sample(style,boss.kind,1.53)<-.21);
  }
});

const {sites,stones,verses,camps,ruins,skyAt,activeVoice,guardInput}=vm.runInContext(
  '({sites,stones,verses,camps,ruins,skyAt,activeVoice,guardInput})',context);
const solutions=[[2,0,1],[0,1,2],[0,1,1,2,2,2],[2,1,0,1],[1,0,2],[0,1,2,2],[0,2,1],[0,1,2,1],[1,2,0]];
const useAt=(g,o)=>{at(g,o,0);g.action('use')};
function lastHit(g){
  Object.assign(g.foes[0],{x:g.hero.x+1.8,z:g.hero.z,hp:1});
  g.action('hit');frames(g,320);
}
test('mixed keyboard and pointer releases are independent and reset clears all holds',()=>{
  const k=guardInput();assert.equal(journey().assist,false);
  k.press('keyboard');k.release(4);assert.ok(k.held());
  k.press(8);k.release('keyboard');assert.ok(k.held());
  k.release(8);assert.ok(!k.held());k.press(3);k.reset();assert.ok(!k.held());
});
test('a sealed bell points to its keeper without giving the puzzle solution',()=>{
  const g=journey(true);
  for(const b of shrines)useAt(g,b);
  assert.equal(g.stage,0);assert.equal(g.target(),sites[4]);
  useAt(g,sites[0]);useAt(g,stones[2]);assert.equal(g.target(),sites[0]);
  useAt(g,stones[3]);useAt(g,stones[1]);
  assert.equal(g.life.puzzle[0],1);assert.deepEqual([...g.life.tiles[1]],[0,1,1]);
});
test('all five sound layers return individually in Peaceful and survive reload',()=>{
  let g=journey(true);
  for(const [i,b] of shrines.entries()){
    assert.equal(activeVoice(g,i),false);useAt(g,sites[i]);
    for(const j of solutions[i]){
      const stone=stones[i*3+j];assert.notEqual(g.target(),stone);useAt(g,stone);
    }
    assert.equal(g.target(),b);useAt(g,b);assert.equal(g.stage,i+1);
    g=journey(true,g.save());assert.equal(activeVoice(g,i),true);
  }
  assert.equal(g.target(),camps[0]);assert.equal(g.life.solved.length,5);
});
test('sky follows the clock, snow overrides rain and a fixed light overrides the clock',()=>{
  const g=journey(true);assert.ok(skyAt(g).night);assert.ok(skyAt(g).rain);
  g.life.elapsed=135;assert.ok(skyAt(g).mist>.4);
  g.life.elapsed=215;assert.equal(skyAt(g).storm,true);
  g.life.light=4;assert.ok(skyAt(g).night);
  at(g,sites[4],0);assert.equal(skyAt(g).rain,0);assert.ok(skyAt(g).snow);
  at(g,camps[0],0);g.life.season=1;g.life.weather=1;assert.ok(skyAt(g).snow);
});
test('fox shelters, rests, finds an unread letter and signals a threat',()=>{
  const g=journey();frames(g,2);assert.ok(g.life.fox.shelter);
  g.action('listen');frames(g,45);assert.ok(g.life.fox.sleep);assert.equal(g.life.rest,1);
  g.action('listen');at(g,ruins[2]);frames(g,15);assert.ok(g.life.fox.find);
  useAt(g,ruins[2]);frames(g,5);assert.ok(!g.life.fox.find);
  useAt(g,shrines[3]);frames(g,2);assert.ok(g.life.fox.alert);
});
test('all region letters and optional echoes save independently of main guardians',()=>{
  let g=journey(false,null,undefined,sequence());
  for(const site of sites){
    useAt(g,ruins[site.i]);useAt(g,site);assert.equal(g.phase,'road');
    useAt(g,site);assert.ok(g.arena.outpost);lastHit(g);assert.equal(g.phase,'road');
    assert.equal(g.stage,0);g=journey(false,g.save(),undefined,sequence());
  }
  assert.equal(g.life.guardians.length,9);assert.equal(g.life.memories.length,9);
});
test('sneaking creates a single opening, stance persists and difficulty scales health',()=>{
  const g=journey();g.action('stance');g.action('stealth');g.life.difficulty=2;
  useAt(g,shrines[0]);assert.ok(g.hero.riposte>0);assert.ok(!g.life.stealth);
  assert.ok(g.foes[0].hp>shrines[0].hp);assert.equal(journey(false,g.save()).life.stance,1);
});
test('rush requires five bells, advances across arenas and preserves the story checkpoint',()=>{
  const saved={cleared:[0,1,2,3,4],checkpoint:{x:3,z:3}};
  assert.ok(!journey().trial('rush'));assert.ok(!journey(true,saved).trial('rush'));
  const g=journey(false,saved,undefined,sequence());
  assert.ok(g.trial('rush'));
  for(const b of shrines){assert.equal(g.arena,b);lastHit(g)}
  assert.equal(g.phase,'road');assert.equal(g.life.best,1);assert.equal(g.stage,5);
  assert.equal(g.save().checkpoint.x,3);assert.ok(g.trial('flawless'));frames(g,600);
  assert.equal(g.phase,'dead');assert.equal(g.life.damage,1);
});

test('nine distinct puzzles can be completed and their permanent states reload',()=>{
  const g=journey(true);
  for(const [i,path] of solutions.entries()){
    useAt(g,sites[i]);
    for(const j of path)useAt(g,stones[3*i+j]);
    assert.ok(g.life.solved.includes(i),sites[i].name);
  }
  assert.equal(journey(true,g.save()).life.solved.length,9);
});
test('Echo Sense reveals a weather-specific passage and the same coordinates work muted',()=>{
  const g=journey(true);
  const {veils,audible}=vm.runInContext('({veils,audible})',context);
  const v=veils[0];at(g,v,0);assert.notEqual(g.nearby(),v);
  g.life.weather=4;frames(g,5,{sense:true});assert.notEqual(g.nearby(),v);
  g.life.weather=2;frames(g,2,{sense:true});
  assert.ok(audible(g).some(a=>a.kind==='Whisper'));
  assert.equal(g.nearby(),v);g.action('use');
  assert.deepEqual([g.hero.x,g.hero.z],[...v.to]);frames(g,1);assert.ok(!g.life.sense);
});
test('a mist dodge and moon deflection have distinct windows',()=>{
  let g=duel();g.life.stance=2;nearImpact(g,.08);g.action('dodge',{x:1});frames(g,14);
  assert.ok(g.hero.riposte>.8);
  g=duel();g.life.stance=3;nearImpact(g,.083);g.action('guard');
  assert.equal(g.hero.guard,.105);frames(g,14);assert.equal(g.parries,1);
  assert.ok(g.foes[0].posture>=47);
  g.action('use');assert.equal(journey(false,g.save()).life.stance,3);
});
test('Stone rewards a vulnerable heavy and a missed heavy leaves an opening',()=>{
  const posture=open=>{
    const g=duel(),e=g.foes[0];g.life.stance=1;e.x=g.hero.x+1.8;e.z=g.hero.z;e.open=open;
    g.action('heavy');frames(g,41);return e.posture;
  };
  assert.ok(posture(.58)>posture(0)*1.5);
  const g=duel(),e=g.foes[0];e.z=g.hero.z+6;e.stun=1;
  g.action('heavy');frames(g,41);assert.ok(g.hero.lock>0);g.action('guard');assert.equal(g.hero.guard,0);
});
test('every weapon has its own recovery time and the spear reaches beyond a katana',()=>{
  const recovery=new Set(),hit=[];
  for(let i=0;i<5;i++){
    const g=duel(),e=g.foes[0];g.life.weapon=i;e.x=g.hero.x+3.56;e.z=g.hero.z;e.stun=.3;
    g.action('hit');recovery.add(g.hero.cool);frames(g,16);hit.push(e.hp<e.maxHp);
  }
  assert.equal(recovery.size,5);assert.equal(hit[0],false);assert.equal(hit[3],true);
});
test('boss phases signal distinct dangers, ember trails fade and hazards respect no-hit',()=>{
  for(let i=0;i<5;i++){
    const g=duel(i),e=g.foes[0];e.hp=e.maxHp*.56;nearImpact(g,2);
    assert.equal(e.stage,2);if(!i)assert.ok(e.follow);else assert.ok(g.life.zones.length);
    if(i===1){
      e.wind=0;e.wait=0;e.plan='cut';e.hp=e.maxHp*.18;e.z=g.hero.z;e.x=g.hero.x+1.8;
      frames(g,1);assert.equal(g.life.zones.length,0);assert.equal(e.stage,3);
    }
  }
  const g=journey(false,{cleared:[0,1,2,3,4]});g.trial('flawless');
  g.life.zones.push({x:g.hero.x,z:g.hero.z,life:.005,radius:1});frames(g,1);
  assert.equal(g.phase,'dead');
});
test('fox, berry consumption and home arrangements persist without repeat feeding',()=>{
  const companion=vm.runInContext('companion',context),g=journey(true);
  useAt(g,ruins[0]);useAt(g,camps[0]);
  g.life.name='Hoshi';g.life.decor=[2,1,1,1,1,2];
  for(const k of ['pet','pet','feed','feed','play','play','sleep'])companion(g,k);
  assert.ok(g.listening);assert.equal(g.life.bond,3);
  const r=journey(true,g.save()).life;
  assert.equal(r.name,'Hoshi');assert.equal(r.bond,3);assert.equal(r.gifts.length,1);assert.equal(r.decor[4],1);
});
test('crossed blades converge at the spark and the edge path is continuous at impact',()=>{
 const sample=vm.runInContext(`(()=>{
   target={triangle(){}};
   const meet={x:0,y:1.31,z:0};
   const blades=[{x:0,z:-.95,angle:0},{x:0,z:.95,angle:PI,kind:'warden',color:0xa66244}].map(p=>{
     const measure={};actor({...p,clash:.08},0,false,meet,{measure,floor:0});
     const v=sub3(measure.tip,measure.grip),d=sub3([0,meet.y,0],measure.grip);
     return {miss:hypot(...cross3(v,d))/hypot(...v),length:hypot(...v),depth:hypot(...d)};
   });
   const jump=['heavy','thrust','moon',null].map(art=>{
     const p={art,windTime:.065};
     const a=cutPath(p,1,-.00001),b=cutPath(p,1,.00001);
     return max(...a.map((v,i)=>abs(v-b[i])));
   });
   return {blades,jump};
 })()`,context);
 for(const blade of sample.blades){assert.ok(blade.miss<.04);assert.ok(blade.depth<blade.length)}
 assert.ok(sample.jump.every(v=>v<.003));
});
