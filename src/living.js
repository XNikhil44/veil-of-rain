// World time runs even when the traveller is sitting still.
const voices=['Wind & leaves','Hearths','Streams','Wind chimes','Wildlife'];
const skies=['Cycle','Drizzle','Storm','Fog','Clear','Snow'];
const times=['Cycle','Dawn','Day','Dusk','Night'];
const seasons=['Autumn','Winter','Spring','Summer'];
const robes=[0x284263,0x208682,0x852939,0xb6afcf];
const camps=[['Reed House',3,2],['Ferryman’s rest',-10,-19],['Moss camp',-8,-44],['Summit fire',9,-66]].map(([name,x,z],i)=>({name,x,z,i,type:'camp'}));
const sites=[
 ['Crimson Forest',32,1,'maple','Mio','My son used to count the red leaves. I still leave one on his pillow.','A pressed leaf is folded inside a letter. “The wind knows your name.”'],
 ['Forgotten Village',-33,-14,'village','Ren','I left a coal under every roof. I was sure someone would come back.','A child has drawn nine glowing windows on a scrap of paper.'],
 ['Moonlight Lake',33,-36,'lake','Sora','I built the bridge for two. I cross it every night with his lantern.','The last ferry log has no passengers, only a fox paw print.'],
 ['Black Cathedral',-34,-41,'gothic','Jun','When the bell fell silent, I learnt every creak in the tower.','A brass rubbing shows the tower before the flood.'],
 ['Snow Mountain',34,-65,'snow','Hana','Every winter I put seed out for birds I cannot hear.','A white feather is sealed in the last page of a weather journal.'],
 ['Bamboo Sanctuary',10,-40,'bamboo','Ko','I cut a flute from the last green stalk. Someday my sister will play it.','A flute maker’s scroll shows where to breathe between notes.'],
 ['Underground Shrine',-35,-66,'cave','Aya','I waited below the stone for the rain to find me. It came one drop at a time.','A damp letter asks the reader to bring a lantern home.'],
 ['Spirit Garden',-33,2,'garden','Yui','That white fox once followed me too. He led me back to the living.','A paw print marks the path to an empty little house.'],
 ['Ashen Battlefield',35,-15,'ash','Jin','I laid down my sword here. My brother left his standing beside it.','Two names share the same sword guard. Only one is crossed out.']
].map(([name,x,z,kind,npc,line,letter],i)=>({type:'keeper',name,x,z,kind,npc,line,letter,i}));
const ruins=sites.map((a,i)=>({type:'letter',name:i%2?'Hidden scroll':'Lost letter',i,x:a.x+(i%2?4:-4),z:a.z-4}));
const runes=['Leaf','Flame','Wave','Chime','Wing'];
const verses=[[2,0,1],[0,1,2],[1,2,0],[2,1,0],[1,0,2]];
const stones=sites.slice(0,5).flatMap((a,i)=>[-1,0,1].map((d,j)=>({
  type:'stone',i,j,name:['West','Middle','East'][j]+' stone',x:a.x+3.55*d,z:a.z+3.5
})));
const markers=[...sites,...camps,...ruins,...stones];
const regionAt=p=>{const b=closest(p,sites);return dist(p,b)<8.9?b:null};
const sequenceText=i=>verses[i].map(k=>['West','Middle','East'][k]).join(' → ');
const validList=(v,n)=>Array.isArray(v)?[...new Set(v.filter(i=>Number.isInteger(i)&&i>=0&&i<n))]:[];
function skyAt(g){
  const r=g.life,t=r.elapsed,area=regionAt(g.hero);
  const hour=r.light?[0,6,12,18,23][r.light]:(21+t/15)%24;
  const daylight=clamp(.5+.7*sin((hour-6)*PI/12)),dawn=clamp(1-abs(hour-6)/2.8);
  const cycle=[1,3,4,1,2,1,4],index=floor(t/53)%7;
  const weather=r.weather||cycle[index],prev=cycle[(index+6)%7];
  const blend=r.weather||t<53?1:clamp(t%53/7);
  const fade=values=>values[prev]*(1-blend)+values[weather]*blend;
  const storm=weather===2,snow=weather===5||area?.kind==='snow'||r.season===1&&weather===1;
  const rain=snow?0:fade([0,.57,1,.12,0,0]);
  const wind=(.56+.35*sin(t*.67)+.17*cos(t*1.47))*fade([1,1,2.4,1,1,1]);
  const mist=clamp(fade([0,.06,.06,.52,.06,.06])+.39*dawn+(area?.kind==='cave'?.23:0));
  return {area,hour,daylight,dawn,storm,snow,rain,wind,mist,weather,night:daylight<.38};
}
function createLife(h,saved){
  const s=saved?.life||{};
  const r={elapsed:Number.isFinite(s.elapsed)?max(0,s.elapsed):0,weather:0,light:0,season:0,
    camps:validList(s.camps,4),memories:validList(s.memories,9),met:validList(s.met,9),
    solved:validList(s.solved,5),clean:validList(s.clean,5),cycle:s.cycle||0,
    choice:s.choice||'',stance:s.stance===1?1:0,weapon:s.weapon||0,outfit:s.outfit||0,
    puzzle:[0,0,0,0,0],fox:{x:h.x-.92,z:h.z+.28,angle:PI,walk:0},
    slow:0,sheathe:1,stealth:false,run:false,running:false,rest:0,ambient:false,
    difficulty:1,trial:'',round:0,damage:0,best:s.best||0,guardians:validList(s.guardians,9)};
  return r;
}
function storeLife(r){
  const keys=['elapsed','camps','memories','met','solved','clean','cycle','choice','stance','weapon','outfit','best','guardians'];
  return Object.fromEntries(keys.map(k=>[k,Array.isArray(r[k])?[...r[k]]:r[k]]));
}
function chapter(g){
  let l=g.life
  if(l.choice==='stay')return 'The keeper of Reed House · You light a hearth for every lost traveller.';
  if(l.choice==='free')return 'The open road · You untie the bells. The fox carries their voices over the pass.';
  return 'The valley sings again. Return to Reed House and decide what happens to the bells.';
}
function activeVoice(g,i){return g.cleared.includes(i)||g.life.ambient}
function progress(g){
  return [['First light',g.stage>0],['Archivist',g.life.memories.length===9],['Unscathed',g.life.clean.length>0],
    ['Keeper',g.life.camps.length===4],['Five voices',g.stage===5],['Gauntlet',g.life.best>0]];
}
function onLake(h){
  const lake=sites[2];
  return ((h.x-lake.x)/5.5)**2+((h.z-lake.z+3)/3.08)**2<1;
}
function lifeStep(g,dt){
  const r=g.life,h=g.hero,f=r.fox;
  r.elapsed+=dt;
  r.sheathe=clamp(r.sheathe+dt*(g.arena||h.wind||h.swing||h.guard||h.blocking?-7:3));
  r.rest=clamp(r.rest+dt*(g.listening?3:-5));
  r.slow=max(0,r.slow-dt);
  const env=skyAt(g),camp=closest(h,camps);
  if(h.moving&&(crossing(h.z)||onLake(h)||env.rain>.25||dist(h,closest(h,springs))<2)){
    if(r.foot!==floor(h.walk/PI)){
      r.foot=floor(h.walk/PI);
      r.ripples=[...(r.ripples||[]).slice(-3),{x:h.x,z:h.z,t:r.elapsed}];
    }
  }
  let target={x:h.x-.95*cos(h.angle)-1.15*sin(h.angle),z:h.z+.95*sin(h.angle)-1.15*cos(h.angle)};
  const loot=closest(h,ruins.filter(b=>!r.memories.includes(b.i)));
  f.sleep=g.listening;f.alert=!!g.arena;f.find=false;f.shelter=false;
  if(g.arena)target={x:g.arena.x-4.4,z:g.arena.z+2};
  else if(g.listening)target={x:h.x+.82,z:h.z+.45};
  else if(loot&&dist(h,loot)<5.9){target=loot;f.find=true}
  else if(env.rain>.4&&dist(h,camp)<5.3){target={x:camp.x+1.45,z:camp.z-1};f.shelter=true}
  if(crossing(h.z)&&!g.arena)target={x:h.x+.43,z:h.z+.96};
  const a=facing(f,target),d=dist(f,target),stride=min(d,dt*(d>3?8.9:5.7),dt*d*6);
  if(d>13){f.x=h.x;f.z=h.z+.6}
  else if(d>.08){f.angle=a;f.x+=sin(a)*stride;f.z+=cos(a)*stride;f.walk+=stride*3.9}
  else if(g.arena)f.angle=facing(f,h);
  else f.walk=0;
}
function fieldUse(g,o,emit){
  const r=g.life,h=g.hero,i=o.i;
  const tell=(message)=>emit('story',o.x,o.z,message);
  const persist=()=>emit('save',h.x,h.z);
  if(o.type==='camp'){
    if(!r.camps.includes(i))r.camps.push(i);
    h.hp=h.energy=100;g.tea=3;g.checkpoint={x:o.x,z:o.z+.95};
    emit('hearth',o.x,o.z);persist();
    if(i===0&&g.stage===5&&!r.choice){emit('decide',o.x,o.z);return}
    tell(i===0&&g.stage===5?chapter(g):o.name+' · Fire lit. Tea and health restored. Press R to rest.');
  }else if(o.type==='keeper'){
    if(!r.met.includes(i))r.met.push(i);
    if(g.quiet&&i<5&&!r.solved.includes(i)){
      g.waypoint=stones[i*3+verses[i][r.puzzle[i]]];
      tell(o.npc+' · Touch the three stones south of me. '+sequenceText(i));
    }else tell(o.npc+' · '+o.line);
    persist();
  }else if(o.type==='letter'){
    if(!r.memories.includes(i))r.memories.push(i);
    emit('foundPage',o.x,o.z);persist();tell(sites[i].letter);
  }else if(o.type==='stone'){
    if(r.solved.includes(i)){tell('This seal is open. Ring the bell at '+shrines[i].name+'.');return}
    const correct=o.j===verses[i][r.puzzle[i]];
    r.puzzle[i]=correct?r.puzzle[i]+1:0;
    emit(correct?'tone':'miss',o.x,o.z,o.j);
    if(r.puzzle[i]===3){
      r.solved.push(i);g.waypoint=shrines[i];persist();tell(runes[i]+' seal open · Return to '+shrines[i].name);
    }else{
      g.waypoint=stones[i*3+verses[i][r.puzzle[i]]];
      tell((correct?r.puzzle[i]+' / 3':'Try again')+' · '+sequenceText(i));
    }
  }
}
function routeLife(g){
  if(!g.quiet)return null;
  const i=g.life.solved.find(j=>!g.cleared.includes(j));
  if(i!=null)return shrines[i];
  return closest(g.hero,sites.slice(0,5).filter(o=>!g.cleared.includes(o.i)));
}
function guardInput(){
  const sources=new Set();
  return {press:id=>sources.add(id),release:id=>sources.delete(id),reset:()=>sources.clear(),held:()=>sources.size>0};
}

const boons=['Dodge costs 3 less','6% more damage','Tea restores 56 HP','Deflect heals 3 HP','+6 stamina per second'];
function ward(o){
  const [boss,kind,moves]=[
    ['Maple shade','ronin',['cut','heavy']],['The Watchman','warden',['quick','reply']],
    ['Ferryman','reed',['sweep','rush']],['Vesper Knight','warden',['heavy','quake','reply']],
    ['Snow Lion','monk',['rush','quake']],['Jade Fang','reed',['cut','sweep','quick']],
    ['Stone Widow','fox',['heavy','rush']],['Pollen spirit','fox',['quick','sweep']],
    ['The Last Banner','monk',['reply','cut','heavy']]
  ][o.i];
  return {...o,z:o.z< -56?-67:o.z< -30?-42:min(o.z,-3),outpost:true,kind,boss,moves,hp:140+o.i*13,color:[0xe2512b,0xcaa365,0x4bccbd,0x8968c4,0xf1e2d8,0x639e65,0x739ada,0xd9799e,0x864554][o.i]};
}
