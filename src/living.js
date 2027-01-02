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
    shelter:Array(9).fill(0),birds:0,emotion:'',mood:0,
    fox:{x:h.x-.92,z:h.z+.28,angle:PI,walk:0},
    zones:[],slow:0,sheathe:1,stealth:false,run:false,running:false,rest:0,ambient:false,
    difficulty:1,trial:'',round:0,damage:0,best:s.best||0,guardians:validList(s.guardians,9)};
  wildState(r,s);readStory(r,s);return r;
}
function storeLife(r){
  const keys=['replies','answers','shared','scenes','keepsakes','fetches','name','bond','gifts','decor','petDay','playDay','elapsed','camps','memories','met','solved','clean','cycle','choice','stance','weapon','outfit','best','guardians'];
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
function lifeStep(g,dt,emit=()=>{}){
  const r=g.life,h=g.hero,f=r.fox;
  r.crouch=clamp((r.crouch||0)+dt*(r.stealth?6:-5));
  r.elapsed+=dt;r.pulse+=dt;r.mood=max(0,r.mood-dt);
  r.birds=g.arena?min(4,r.birds+dt):max(0,r.birds-dt);
  const env=skyAt(g);
  if(!g.arena)wildlife(g,dt,env,emit);
  if(!g.arena||!g.district)foxStep(g,dt,env,emit);
  shareSilence(g,dt,emit);
  r.sheathe=clamp(r.sheathe+dt*(h.wind?-1/max(.03,h.windTime*.62):g.arena||h.swing||h.guard||h.blocking||h.chain?-9:3));
  r.rest=clamp(r.rest+dt*(g.listening?3:-5));
  r.slow=max(0,r.slow-dt);
  if(g.district)return;
  for(let i=0;i<9;i++)r.shelter[i]=clamp(r.shelter[i]+dt*(env.storm?1:-1));
  r.rainwater=clamp(r.rainwater+dt*(env.rain>.4?.055:-.016));
  if(env.snow&&!House.underRoof(g,f.x,f.z)&&(!r.prints.length||dist(f,r.prints.at(-1))>.48)){
    r.prints.push({x:f.x,z:f.z,a:f.angle});if(r.prints.length>19)r.prints.shift();
  }
  if(h.moving&&!House.inside(g)&&(crossing(h.z)||onLake(h)||env.rain>.25||dist(h,closest(h,springs))<2)){
    if(r.foot!==floor(h.walk/PI)){
      r.foot=floor(h.walk/PI);
      r.ripples=[...(r.ripples||[]).slice(-3),{x:h.x,z:h.z,t:r.elapsed}];
    }
  }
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
    tell(i===0&&g.stage===5?chapter(g):i===0?'Reed House · Walk through the lit screens to your right.':o.name+' · Fire lit. Tea and health restored. Press R to rest.');
  }else if(o.type==='keeper'){
    if(!r.met.includes(i))r.met.push(i);
    if(hasReply(r,i)){
      r.replies.push(i);g.waypoint=null;
      emit('paper',o.x,o.z);tell(o.npc+' · '+afterword(r,i));persist();return;
    }
    if(!r.solved.includes(i)&&(g.quiet||i>=5)){
      g.waypoint=null;
      if(i===3)emit('choir',o.x,o.z);
      tell(o.npc+' · '+tasks[i]+' '+sealHint(g,i));
    }else tell(o.npc+' · '+(i<5&&answered(r,i+1)?afterword(r,i):o.line));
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
  if(g.arena.ridge){
    const id=g.arena.ridge;
    if(id>2)return;
    const stage=e.hp<e.maxHp*.3?3:e.hp<e.maxHp*.69?2:1;
    if(stage>e.stage)emit('phase',e.x,e.z,id===1?'Crossed threads':'Echoing names');
    e.stage=stage;
    if(e.move==='reply')return;
    if(id===1){
      e.follow=stage===3||e.move==='rush'||stage===2&&e.turn%2===0;
      if(stage>1&&e.move==='sweep')e.wind=e.duration*=1.23;
    }else if(e.turn%2===0||e.move==='quake'){
      const h=g.hero;
      for(let i=0;i<stage;i++){
        const delay=1.45+.42*i;
        g.life.zones.push({x:h.x+(i===1?1.96:i===2?-1.96:0),z:h.z,life:delay,duration:delay,radius:1.26,color:'#ed824a'});
      }
      emit('tinyBell',h.x,h.z);
    }
    return;
  }
  if(g.arena.post){
    const runner=g.arena.post===1;
    const stage=e.hp<e.maxHp*.33?3:e.hp<e.maxHp*.68?2:1;
    if(stage>e.stage)emit('phase',e.x,e.z,runner?'Returning blade':'Prison bells');
    e.stage=stage;
    if(stage>1&&e.move!=='reply'){
      if(runner)e.follow=stage===3||e.turn%2===0;
      else if(e.turn%2===0){
        const p=g.hero,delay=1.58;
        g.life.zones.push({x:p.x,z:p.z,life:delay,duration:delay,radius:stage===3?2.08:1.46,color:'#ff815b'});
        emit('tinyBell',p.x,p.z);
      }
    }
    return;
  }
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
  r.fox.accepted=false;
  if(g.arena||r.ambient||g.phase!=='road')return '';
  if(p.swim||p.ground===false||g.district&&(Reed.roof(p.x,p.z)>0&&p.y>3||!dryPaws(g,p.x,p.z)))return 'Return to open ground first.';
  if(p.dash||p.wind||p.swing||p.heal)return 'Let your stance settle first.';
  if(g.district&&(action==='sleep'||action==='play'))return 'Return to a valley camp first.';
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
  stopOuting(g);
  if(action!=='sleep'&&g.listening)g.action('listen');
  if(action==='pet'||action==='feed'){
    p.vx=p.vz=0;p.moving=false;r.fox.act=action;
  }
  r.fox.accepted=true;r.mood=5;
  if(gain)r.bond=min(6,r.bond+1);
  return r.name+(action==='sleep'?' wakes beside you at dawn.':action==='play'?' bounds around the fire.':action==='feed'?' takes a berry.':' leans into your hand.')+(gain?'  ♥ '+r.bond+'/6':'');
}

// Reed House lives in valley coordinates. The entrance and all room screens
// use the same opening, trigger, clearance and delayed close from either side.
const House=(()=>{
 const doors=[[5.5,-.6,0],[3.8,-4.65,0],[7.25,-4.65,0],[3.8,-4.65,1],[7.25,-4.65,1]];
 const things=[
  [3.75,-7,0,'Pour tea','porcelain','Tea for two. A wet nose nudges the second cup.'],
  [7.2,-7,0,'Read the letter','paper','Leave the light on. I know my way back by the colour of your windows.'],
  [3.75,-7,1,'Sleep until dawn','breathPair','Morning light slips between the paper screens.'],
  [7.25,-7.35,1,'Run the bath','splash','Cedar steam rises. The rain softens against the roof.'],
  [3.65,-2,1,'Listen at the window','tinyBell','A glass bell answers the wind under the eaves.']
 ].map(([x,z,up,name,cue,line])=>({x,z,up,name,cue,line,type:'room'}));
 const built=g=>!g.district&&!g.arena&&!g.film&&g.life.camps.includes(0);
 const contains=(x,z)=>x>2&&x<11&&z<-.6&&z>-9;
 // The roof is still present for weather/footsteps, even when the camera
 // cuts it away. Exposure is derived from the existing doorway easing.
 const underRoof=(g,x=g.hero.x,z=g.hero.z)=>built(g)&&contains(x,z);
 const inside=g=>underRoof(g);
 function exposure(g){
   const k=g&&built(g)?clamp(g.interior||0):0;
   return 1-k*k*(3-2*k);
 }
 const ramp=(x,z)=>x>9&&z<=-2.35&&z>=-7.25;
 const rise=z=>2.85*clamp((-z-2.35)/4.9);
 function level(g,x=g.hero.x,z=g.hero.z){
   if(!built(g)||!contains(x,z))return 0;
   return (ramp(x,z)?rise(z):g.loft?2.85:0)+.042;
 }
 function near(g){
   if(ramp(g.hero.x,g.hero.z))return null;
   const o=closest(g.hero,things.filter(o=>o.up===+!!g.loft));
   return dist(g.hero,o)<1.78?o:null;
 }
 function use(g,o,emit){
   if(o.cue==='breathPair'){
     g.life.elapsed+=((30-(21+g.life.elapsed/15)%24)%24||24)*15;
     g.life.light=1;g.hero.hp=g.hero.energy=100;g.tea=3;g.action('listen');
   }else if(o.cue==='porcelain')g.tea=3;
   else if(o.cue==='splash'){g.hero.energy=100;g.steam=10}
   else if(o.cue==='tinyBell')g.action('listen');
   emit(o.cue,o.x,o.z);emit('story',o.x,o.z,o.line);emit('save',o.x,o.z);
 }
 function step(g,dt,emit){
   if(!built(g)){g.interior=0;return}
   const p=g.hero;
   g.steam=max(0,(g.steam||0)-dt);
   const open=inside(g)||abs(p.x-5.5)<1.33&&p.z<.48&&p.z>=-.6;
   g.interior=((g.interior||0)+(Number(open)-(g.interior||0))*(1-Math.exp(-dt*9)));
   if(g.interior<.001)g.interior=0;else if(g.interior>.999)g.interior=1;
   if(!g.screens)g.screens=doors.map(()=>({slide:0,hold:0}));
   doors.forEach(([x,z,up],i)=>{
     const d=g.screens[i],near=abs(p.z-z)<1.9&&abs(p.x-x)<1.48&&up===+!!g.loft;
     if(near&&!d.hold)emit('shoji',x,z);
     d.hold=near?.56:max(0,d.hold-dt);
     d.slide=clamp(d.slide+dt*(d.hold?4.9:-2.65));
   });
 }
 function move(g,x,z){
   const p=g.hero;
   function clear(a,b){
     if(a<1.78||a>11.22||b< -9.22||b>-.38)return true;
     if(a<2.22||a>10.78||b< -8.78)return false;
     const gate=(i)=>abs(a-doors[i][0])<1.12*(g.screens?.[i].slide||0)-.18;
     if(b>-.82)return !g.loft&&gate(0);
     if(abs(a-9)<.21&&(g.loft?b> -7.25:b< -2.35))return false;
     if(a>9)return true;
     if(abs(b+4.65)<.21&&!gate(g.loft?3:1)&&!gate(g.loft?4:2))return false;
     if(b< -4.65&&abs(a-5.52)<.21)return false;
     return !things.some(o=>o.up===+!!g.loft&&abs(a-o.x)<1.08&&abs(b-o.z)<.8);
   }
   if(clear(x,p.z))p.x=x;else p.vx=0;
   if(clear(p.x,z))p.z=z;else p.vz=0;
   if(p.x>9&&p.x<11&&p.z<-.6&&p.z> -9){
     if(p.z<=-7.25)g.loft=true;
     if(p.z>=-2.35)g.loft=false;
   }
 }
 return {built,underRoof,inside,exposure,move,step,level,near,use,doors,ramp,things};
})();
