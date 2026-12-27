// World time runs even when the traveller is sitting still.
const voices=['Wind & leaves','Hearths','Streams','Wind chimes','Wildlife'];
const skies=['Cycle','Drizzle','Storm','Fog','Clear','Snow'];
const times=['Cycle','Dawn','Day','Dusk','Night'];
const seasons=['Autumn','Winter','Spring','Summer'];
const robes=[0x284263,0x208682,0x852939,0xb6afcf,0x3baf83];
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
const relics=['Wind ribbons','Hearth chain','Moon mirrors','Choir bells','Paw prints','Reed pipes','Hollow gates','Lost pair','Banner fragments'];
const tasks=[
 'Start at the fluttering ribbon. Follow the gusts with Echo.',
 'Light every hearth. Each switch flips its neighbours too.',
 'Turn each mirror to match the reflected arrow below it.',
 'Listen, then play back the pitches. Ring a bell to try it.',
 'Follow the moving paw prints and calls. Use Echo to see the tracks.',
 'Point all pipes north. Each pipe turns the next one too.',
 'Find the hollow gate three times. Shorter echoes mean you are closer.',
 'Escort each wandering light from an outer shrine to the centre.',
 'Read the three fragments. Rebuild the banner from dawn to night.'
];
const stones=sites.flatMap((a,i)=>[-1,0,1].map((d,j)=>({
  type:'stone',i,j,name:relics[i]+' · '+['West','Middle','East'][j],
  x:a.x+3.55*d,z:a.z+(i===2?-3.1:i===4?3.5-abs(d)*1.8:i===6?2.2:3.5)
})));
const veils=[
 {type:'veil',i:0,x:-28,z:-9,name:'Rain passage',to:[-30,-36]},
 {type:'veil',i:1,x:27,z:-63,name:'Snow passage',to:[28,-41]}
];
const markers=[...sites,...camps,...ruins,...stones,...veils];
const regionAt=p=>{const b=closest(p,sites);return dist(p,b)<8.9?b:null};
const pitches=['Low','Middle','High'],arrows=['↑','→','↓','←'];
const verses=[[2,0,1],[],[],[2,1,0,1],[1,0,2],[],[0,2,1],[],[1,2,0]];
const secrets=(g,o)=>o.i===0?skyAt(g).rain>.4:skyAt(g).snow;
function sealHint(g,i){
  const r=g.life,b=r.tiles[i],n=r.puzzle[i];
  if(i===1)return b.map(x=>x?'◆':'◇').join('   ');
  if(i===2||i===5)return b.map(x=>arrows[x]).join('  ')+(i===2?'   /   →  ↓  ←':'   /   ↑  ↑  ↑');
  if(i===3)return verses[i].map(j=>pitches[j]).join(' · ')+'   '+n+'/4';
  if(i===7)return r.carry>=0?'Return to the centre':b[0]+b[2]+' / 2 reunited';
  return n+' / 3';
}
function operate(g,o,emit,tell,persist){
  const {i,j}=o,r=g.life,t=r.tiles[i],n=r.puzzle[i];
  let done=false,ok=true;
  if(i===1){
    for(let a=0;a<3;a++)if(abs(j-a)<=1)t[a]^=1;
    done=t.every(Boolean);
  }else if(i===2||i===5){
    t[j]=(t[j]+1)%4;
    if(i===5)t[(j+1)%3]=(t[(j+1)%3]+1)%4;
    done=t.every((v,k)=>v===(i===2?k+1:0));
  }else if(i===7){
    if(j===1&&r.carry>=0){t[r.carry]=1;r.carry=-1}
    else if(j!==1&&!t[j]&&r.carry<0)r.carry=j;
    else ok=false;
    done=!!(t[0]&&t[2]);
  }else{
    ok=j===verses[i][n];
    if(ok){t[j]=1;r.puzzle[i]++}
    else if(i===3||i===8){t.fill(0);r.puzzle[i]=0}
    done=r.puzzle[i]===verses[i].length;
  }
  if(i===3)emit('pitch',o.x,o.z,j);
  else emit(ok?'tone':'miss',o.x,o.z,j);
  if(done){
    r.solved.push(i);g.waypoint=i<5&&g.quiet?shrines[i]:null;
    emit('awaken',o.x,o.z);persist();
    tell(relics[i]+' restored'+(g.quiet&&i<5?' · Ring the bell at '+shrines[i].name:' · The grove remembers'));
  }else tell((ok?'':'Try again · ')+tasks[i]+'  '+sealHint(g,i));
}
const validList=(v,n)=>Array.isArray(v)?[...new Set(v.filter(i=>Number.isInteger(i)&&i>=0&&i<n))]:[];
function skyAt(g){
  const r=g.life,t=r.elapsed,area=g.district?{name:'Reed Moon',kind:'reed'}:regionAt(g.hero);
  if(g.district){
    const k=g.reeds.sky;
    return {area,hour:[18,16,23][k],daylight:[.63,.44,.08][k],dawn:0,storm:false,snow:k===2,rain:k===1?.78:0,wind:.74+.3*sin(t),mist:.08,weather:[4,1,5][k],night:k===2};
  }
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
    solved:validList(s.solved,9),clean:validList(s.clean,5),cycle:s.cycle||0,
    choice:s.choice||'',stance:forms[s.stance]?+s.stance:0,weapon:arms[s.weapon]?+s.weapon:0,outfit:s.outfit||0,
    puzzle:Array(9).fill(0),tiles:sites.map((_,i)=>i===5?[1,2,1]:i===1?[1,0,1]:[0,0,0]),carry:-1,
    name:String(s.name||'Yuki').slice(0,16),bond:clamp(s.bond||0,0,6),gifts:validList(s.gifts,9),petDay:s.petDay??-1,playDay:s.playDay??-1,
    decor:[0,0,0,0,0,0].map((v,i)=>clamp(s.decor?.[i]|0,0,2)),sense:false,pulse:0,prints:[],rainwater:0,
    shelter:Array(9).fill(0),deer:[[-6,-12],[24,-34],[-27,-62]].map(([x,z])=>({x,z,a:0})),birds:0,emotion:'',mood:0,
    fox:{x:h.x-.92,z:h.z+.28,angle:PI,walk:0},
    zones:[],slow:0,sheathe:1,stealth:false,run:false,running:false,rest:0,ambient:false,
    difficulty:1,trial:'',round:0,damage:0,best:s.best||0,guardians:validList(s.guardians,9)};
  return r;
}
function storeLife(r){
  const keys=['name','bond','gifts','decor','petDay','playDay','elapsed','camps','memories','met','solved','clean','cycle','choice','stance','weapon','outfit','best','guardians'];
  return Object.fromEntries(keys.map(k=>[k,Array.isArray(r[k])?[...r[k]]:r[k]]));
}
function chapter(g){
  let l=g.life
  if(l.choice==='stay')return 'The keeper of Reed House · You and '+l.name+' keep a hearth for every lost traveller.';
  if(l.choice==='free')return 'The open road · '+l.name+' carries the voices over the pass. The curse has lifted.';
  return 'The valley sings again. Return to Reed House and decide what happens to the bells.';
}
function activeVoice(g,i){return g.cleared.includes(i)||g.life.ambient}
function progress(g){
  return [['Reed Moon',g.reeds?.bits===7],['Reed Warden',!!g.reeds?.won],['First light',g.stage>0],['Archivist',g.life.memories.length===9],['Unscathed',g.life.clean.length>0],
    ['Keeper',g.life.camps.length===4],['Five voices',g.stage===5],['Gauntlet',g.life.best>0]];
}
function onLake(h){
  const lake=sites[2];
  return ((h.x-lake.x)/5.5)**2+((h.z-lake.z+3)/3.08)**2<1;
}
function lifeStep(g,dt){
  const r=g.life,h=g.hero,f=r.fox;
  r.elapsed+=dt;r.pulse+=dt;r.mood=max(0,r.mood-dt);
  r.birds=g.arena?min(4,r.birds+dt):max(0,r.birds-dt);
  for(const a of r.deer){
    const d=dist(a,h);a.flee=d<4;
    if(a.flee){a.a=facing(h,a);a.x=clamp(a.x+sin(a.a)*dt*5,-40,40);a.z=clamp(a.z+cos(a.a)*dt*4,-69,6)}
  }
  r.sheathe=clamp(r.sheathe+dt*(h.wind?-1/max(.03,h.windTime*.62):g.arena||h.swing||h.guard||h.blocking||h.chain?-9:3));
  r.rest=clamp(r.rest+dt*(g.listening?3:-5));
  r.slow=max(0,r.slow-dt);
  if(g.district){
    // The fox waits on the shore while the traveller swims or climbs.
    if(!h.swim&&h.y>0&&h.y<3){
      const a=facing(f,h),d=dist(f,h);
      if(d>9){f.x=h.x-.9;f.z=h.z}
      else if(d>1.45){const s=min(d-1.45,dt*7.8);f.x+=sin(a)*s;f.z+=cos(a)*s;f.walk+=s*4;f.angle=a}
      else f.walk=0;
    }
    return;
  }
  const env=skyAt(g),camp=closest(h,camps);
  for(let i=0;i<9;i++)r.shelter[i]=clamp(r.shelter[i]+dt*(env.storm?1:-1));
  r.rainwater=clamp(r.rainwater+dt*(env.rain>.4?.055:-.016));
  if(env.snow&&(!r.prints.length||dist(f,r.prints.at(-1))>.48)){
    r.prints.push({x:f.x,z:f.z,a:f.angle});if(r.prints.length>19)r.prints.shift();
  }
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
  else if(!r.mood&&loot&&dist(h,loot)<5.9){target=loot;f.find=true}
  else if(!r.mood&&env.rain>.4&&dist(h,camp)<5.3){target={x:camp.x+1.45,z:camp.z-1};f.shelter=true}
  if(r.mood&&r.emotion==='♪'&&!g.arena)target={x:camp.x+1.5*sin(r.elapsed*4),z:camp.z+1.5*cos(r.elapsed*4)};
  if(g.listening&&r.decor[4]&&dist(h,camps[0])<3.1)target={x:4.3,z:2.58};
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
  if(o.type==='veil'){
    [h.x,h.z]=o.to;g.waypoint=null;emit('passage',h.x,h.z);tell('A lost path opens on the far bank.');
  }else if(o.type==='camp'){
    if(!r.camps.includes(i))r.camps.push(i);
    h.hp=h.energy=100;g.tea=3;g.checkpoint={x:o.x,z:o.z+.95};
    emit('hearth',o.x,o.z);persist();
    if(i===0&&g.stage===5&&!r.choice){emit('decide',o.x,o.z);return}
    tell(i===0&&g.stage===5?chapter(g):o.name+' · Fire lit. Tea and health restored. Press R to rest.');
  }else if(o.type==='keeper'){
    if(!r.met.includes(i))r.met.push(i);
    if(!r.solved.includes(i)&&(g.quiet||i>=5)){
      g.waypoint=null;
      if(i===3)emit('choir',o.x,o.z);
      tell(o.npc+' · '+tasks[i]+' '+sealHint(g,i));
    }else tell(o.npc+' · '+o.line);
    persist();
  }else if(o.type==='letter'){
    if(!r.memories.includes(i))r.memories.push(i);
    emit('foundPage',o.x,o.z);persist();tell(sites[i].letter);
  }else if(o.type==='stone'&&!r.solved.includes(i))operate(g,o,emit,tell,persist);
}
function routeLife(g){
  if(!g.quiet)return null;
  const i=g.life.solved.find(j=>j<5&&!g.cleared.includes(j));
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

// Stance and weapon identities are shared by the simulation, HUD and telegraphs.
const forms=['Reed','Stone','Mist','Moon'];
const arms=[
  {name:'Katana',speed:1,reach:2.62,power:1,poise:1,cost:12},
  {name:'Ōdachi',speed:1.38,reach:3.12,power:1.32,poise:1.38,cost:17},
  {name:'Twin blades',speed:.78,reach:2.32,power:.73,poise:.78,cost:9},
  {name:'Spear',speed:1.12,reach:3.62,power:.97,poise:.94,cost:13},
  {name:'Tantō',speed:.84,reach:2.02,power:.69,poise:.72,cost:8}
];
const guardWindow=g=>(g.life.stance===3?.105:PARRY)+(g.equipped===1?.035:0);
const omens=['Double draw','Ember trail','Crosscurrent','Stone pulse','Borrowed echoes'];
function signature(g,e,emit){
  if(g.practice||g.arena.outpost)return;
  if(g.arena.reed){
    if(e.hp<=e.maxHp*.5){
      if(e.stage===1)emit('phase',e.x,e.z,'Twin current');
      e.stage=2;e.follow=e.move!=='reply'&&e.turn%2===0;
    }
    return;
  }
  const i=shrines.indexOf(g.arena),p=g.hero,r=g.life;
  const stage=e.hp/e.maxHp<=.3?3:e.hp/e.maxHp<=.66?2:1;
  if(stage>e.stage){
    e.stage=stage;emit('phase',e.x,e.z,omens[i]+' · '+stage);
    if(i===1&&stage===3)r.zones.length=0;
  }
  if(e.stage<2||e.move==='reply')return;
  const mark=(x,z,delay,radius,color)=>r.zones.push({x,z,life:delay,duration:delay,radius,color});
  if(i===0)e.follow=true;
  if(i===1&&stage===2)for(let j=0;j<4;j++)mark(p.x+j*.96*sin(e.angle),p.z+j*.96*cos(e.angle),1.4+j*.17,1.06,'#ff753a');
  if(i===2)for(const side of [-1,1])mark(p.x+side*1.48*cos(e.angle),p.z-side*1.48*sin(e.angle),1.05,1.22,'#60e2f7');
  if(i===3)mark(p.x,p.z,1.55,stage===3?2.3:1.85,'#ffae68');
  if(i===4){
    mark(p.x,p.z,1.38,1.16,'#db9aff');
    if(stage===3)e.follow=true;
  }
}


function audible(g){
  const h=g.hero,r=g.life,sources=[];
  if(g.district)return [{...(g.foes[0]||g.target()),kind:g.arena?'Blade':'Call'}];
  const add=(o,kind,range=10)=>{if(o&&dist(h,o)<range)sources.push({x:o.x,z:o.z,kind})};
  if(g.arena){add(g.foes[0],'Blade',18);return sources}
  for(const v of veils)if(secrets(g,v))add(v,'Whisper',12);
  add(closest(h,ruins.filter(o=>!r.memories.includes(o.i))),'Letter',7);
  const area=regionAt(h),i=area?.i;
  if(area&&!r.solved.includes(i)&&(g.quiet||i>=5)){
    if([0,4,6].includes(i))add(stones[i*3+verses[i][r.puzzle[i]]],['Wind','','','','Paw','','Hollow'][i],12);
    else if(i===7)add(stones[3*i+(r.carry>=0?1:r.tiles[i][0]?2:0)],'Spirit');
    else add(area,relics[i]);
  }
  if(!sources.length)add(g.target(),'Call',20);
  return sources;
}
const memories=[
 'I know this bell. I slept beside it when your house was empty.',
 'Each winter I carried a lost voice through the snow. I kept yours until last.',
 'The curse gave me a fox’s shape when I hid the voices. You brought me home.'
];
function companion(g,action){
  const r=g.life,p=g.hero,day=floor(r.elapsed/360),camp=closest(p,camps);
  const home=dist(p,camps[0])<3.1,lit=dist(p,camp)<3.1&&r.camps.includes(camp.i);
  if(g.arena||r.ambient)return '';
  let gain=false;
  if(action==='pet'){
    gain=r.petDay!==day;r.petDay=day;r.emotion='♥';
  }else if(action==='feed'){
    const berry=r.memories.find(i=>!r.gifts.includes(i));
    if(berry===undefined)return 'A berry grows beside each unread letter.';
    r.gifts.push(berry);gain=true;r.emotion='♥';
  }else if(action==='play'){
    if(!lit)return 'Light a nearby hearth first.';
    gain=r.playDay!==day;r.playDay=day;r.emotion='♪';
  }else if(action==='sleep'){
    if(!home||!lit)return 'Rest at Reed House first.';
    r.elapsed+=((30-(21+r.elapsed/15)%24)%24||24)*15;
    g.hero.hp=g.hero.energy=100;g.tea=3;r.emotion='z';
    if(!g.listening)g.action('listen');
  }
  r.mood=5;
  if(gain)r.bond=min(6,r.bond+1);
  return r.name+(action==='sleep'?' wakes beside you at dawn.':action==='play'?' bounds around the fire.':action==='feed'?' takes a berry.':' leans into your hand.')+(gain?'  ♥ '+r.bond+'/6':'');
}
