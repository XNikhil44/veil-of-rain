// Shared preferences, separate journeys. The sound garden never writes a campaign.
const choices=['weather','light','season','difficulty','vista','zoom'];
const soundKeys=Object.keys(sound.mix);
const valleyPrefs=read('garden',{}),gardenPrefs=read('wallpaper',{vista:4,weather:1,light:4});
const defaults={...sound.mix};
let prefs=valleyPrefs;
const gates={wind:0,fire:1,water:2,chimes:3,wild:4};
let section=0,photoFrom='run';
function applySettings(){
  prefs=preview?gardenPrefs:valleyPrefs;
  for(const k of choices){
    const val=prefs[k]??(k==='difficulty'?1:0);
    byId(k).selectedIndex=game.life[k]=val;
  }
  for(const k of soundKeys){
    sound.mix[k]=clamp(prefs[k]??defaults[k]);
    byId('mix'+k).value=round(sound.mix[k]*100);
  }
}
function remember(){
  for(const k of choices)prefs[k]=game.life[k];
  Object.assign(prefs,sound.mix);write(preview?'wallpaper':'garden',prefs);
}
for(const k of choices)byId(k).onchange=()=>{
  game.life[k]=byId(k).selectedIndex;
  if(preview&&k==='vista')gardenScene();
  remember();showBook();
};
for(const k of soundKeys)byId('mix'+k).oninput=()=>{
  sound.mix[k]=+byId('mix'+k).value/100;remember();
};
function showBook(){
  const r=game.life,env=skyAt(game),p=game.hero;
  const safe=!game.arena&&!preview&&!trainingOnly;
  byId('travel').hidden=!safe||returnTo==='vista';
  byId('travel').textContent=game.district?'Return to valley':'Visit Reed Moon';
  byId('reedSky').hidden=!game.district||returnTo==='vista';
  byId('reedSky').textContent='Sky · '+['Dusk','Rain','Snow'][game.reeds.sky];
  byId('reedHome').hidden=!safe||!game.district||returnTo==='vista';
  for(let id of ['weather','light','season'])byId(id).disabled=!!game.district;
  byId('stereoCheck').hidden=!preview;
  byId('region').textContent=preview?'Sound garden':Ridge.active(game)?'Cloudbreak':Post.active(game)?'The Last Post':env.area?.name||closest(p,camps).name;
  byId('objective').textContent=(Ridge.active(game)?'Cloudbreak · Follow the gold rings. Use the sky hook at a cliff edge. Open Map to return to The Last Post.':Post.active(game)?'The Last Post · Follow the trail map and deliver the letter.':game.district?'Find the island, bamboo grove and rooftop bells. U to jump, G to return.':preview?'All layers unlocked. Choose a vista and set your mix.':
    game.stage===5?chapter(game):game.quiet?'Find a keeper, solve their puzzle and ring the bell.':'Defeat guardians to restore the five sounds.')+
    '　'+String(floor(env.hour)).padStart(2,'0')+'h · '+(env.snow?'Snow':skies[env.weather]);
  for(let [idx,k] of ['senses','diary','loadout','den'].entries()){
    byId(k).hidden=idx!==section;
    byId(['audioTab','lifeTab','styleTab','denTab'][idx]).setAttribute('aria-pressed',String(idx===section));
  }
  for(let k of soundKeys){
    const locked=game.district?!['rain','wind','water'].includes(k):k in gates&&!activeVoice(game,gates[k]);
    byId('mix'+k).disabled=locked;byId('row'+k).title=locked?(game.district?'Available in the main valley':'Restore '+shrines[gates[k]].name):'';
  }
  byId('rest').hidden=preview||!!game.arena;
  byId('lifeTab').hidden=byId('styleTab').hidden=preview;
  byId('rest').textContent=game.listening?'Stand':'Meditate';
  byId('view').disabled=!!game.arena||game.district;
  byId('view').textContent=returnTo==='vista'?'View scene':'Open vista';
  byId('denTab').hidden=preview||!!game.arena||returnTo==='vista';
  byId('focusPanel').hidden=!!game.arena;
  showDen();showStoryShelf(safe&&returnTo==='run');
  byId('lifeTab').hidden=byId('styleTab').hidden=preview;
  byId('awards').textContent=progress(game).map(([s,k])=>(k?'◆ ':'◇ ')+s).join('　');
  byId('voices').textContent=voices.map((s,i)=>(game.cleared.includes(i)?'◆ ':'◇ ')+s+' · '+shrines[i].name+(game.quiet?'':' · '+boons[i])).join('\n');
  const home=!game.district&&game.stage===5&&dist(p,camps[0])<3.1&&safe;
  byId('endChoice').hidden=!home||!!r.choice;
  byId('choicehint').textContent=r.choice?chapter(game):home?'Your choice will set the ending of this journey.':'Restore all five sounds, then return to Reed House.';
  byId('pages').textContent='Puzzles  '+r.solved.length+'/9　 ·　 Letters  '+r.memories.length+'/9　 ·　 Echoes defeated  '+r.guardians.length+'/9\n'+
    sites.map((o,i)=>[r.met.includes(i)?o.npc+' · '+o.line:'',r.memories.includes(i)?o.name+' · '+o.letter:''].filter(Boolean).join('\n')).filter(Boolean).join('\n\n');
  byId('difficulty').disabled=!!game.arena;
  byId('outfit').selectedIndex=r.outfit;byId('weapon').selectedIndex=r.weapon;
  byId('outfit').disabled=!safe;
  byId('weapon').disabled=!safe||game.quiet||r.memories.length<2;
  for(let i=1;i<4;i++)byId('outfit').options[i].disabled=game.stage<[0,1,3,5][i];
  byId('gearinfo').textContent='Robe colours unlock at 1, 3 and 5 bells. Collect 2–5 letters for each new weapon. Finish a focus session for the Jade robe. Cycle '+(r.cycle+1)+'.';
  byId('stance').textContent=forms[r.stance]+' stance';
  for(let i=1;i<=4;i++)byId('weapon').options[i].disabled=r.memories.length<i+1;
  byId('outfit').options[4].disabled=!read('focusWins',0);
  byId('sneak').textContent=r.stealth?'Stand tall':'Sneak';
  byId('sprint').textContent=r.running?'Walk':'Run';
  byId('stance').disabled=game.quiet;
  byId('sneak').disabled=game.quiet||!safe;
  byId('rush').disabled=byId('nohit').disabled=!safe||game.district||game.stage<5||game.quiet;
  byId('plus').disabled=!safe||game.district||game.stage<5||game.quiet;
  byId('trials').textContent='Complete Journey to unlock five consecutive duels. No-hit ends on the first wound. Rush victories '+r.best+'.';
}
function openField(tab=0){
  if(!['run','vista'].includes(mode)||game.finisher||game.line||game.execution)return;
  returnTo=mode;mode='field';section=tab;showBook();layout();byId('field').scrollTop=0;
}
function closeField(){mode=returnTo;fit();layout()}
byId('travel').onclick=()=>{closeField();game.travel()};
byId('reedSky').onclick=()=>{changeSky();showBook()};
function returnToPass(){
  if(game.arena||!game.district)return;
  Reed.atGate(game.hero);thirdPerson.reset(game);game.waypoint=null;
  stopOuting(game);
  Object.assign(game.life.fox,{x:-.9,z:game.hero.z,paws:[]});
  checkpoint();message('Reed pass');
}
byId('reedHome').onclick=()=>{closeField();returnToPass()};
byId('valley').onclick=()=>openField();
byId('journal').onclick=()=>{openPack();openField(1)};
byId('back').onclick=closeField;
byId('leave').onclick=title;
for(const [i,k] of ['audioTab','lifeTab','styleTab','denTab'].entries())byId(k).onclick=()=>{section=i;showBook()};
for(const k of ['weapon','outfit'])byId(k).onchange=()=>{game.life[k]=byId(k).selectedIndex;checkpoint();showBook()};
for(const [id,key] of [['stance','stance'],['sneak','stealth']])byId(id).onclick=()=>{game.action(key);showBook()};
byId('sprint').onclick=()=>{game.life.running=!game.life.running;showBook()};
byId('rest').onclick=()=>{mode='run';game.action('listen');layout()};
byId('garden').onclick=()=>{
  if(!ready)return;
  launch(true);preview=true;applySettings();game.life.ambient=true;
  game.action('listen');mode='vista';layout();
};
byId('view').onclick=()=>{
  if(!game.listening)game.action('listen');
  mode='vista';hud=true;layout();
};
function leaveView(){
  exitImmersion();hud=true;fit();
  if(preview){title();return}
  stopSession();hud=true;mode='run';if(game.listening)game.action('listen');fit();layout();
}
function photo(){
  if(game.finisher)return;
  photoFrom=mode==='field'?returnTo:mode;
  if(photoFrom==='vista')vista(ctx,game,byId('still').checked);
  else if(thirdPerson.active(game))thirdPerson.draw(ctx,game,clock,0,byId('still').checked);
  else paint(ctx,game,cam,clock,0,byId('still').checked);
  mode='photo';layout();
}
function exitPhoto(){mode=photoFrom;fit();layout()}
byId('exitlens').onclick=exitPhoto;
byId('photo').onclick=photo;
byId('capture').onclick=()=>{
  const a=document.createElement('a');
  a.href=scene.toDataURL('image/png');a.download='Veil-of-Rain-'+Date.now()+'.png';a.click();
};
for(let name of ['stay','free'])byId(name).onclick=()=>{
  const r=game.life;
  if(game.arena||game.district||game.stage!==5||r.choice||dist(game.hero,camps[0])>3.1)return;
  r.choice=name;
  if(!r.camps.includes(0))r.camps.push(0);
  if(name==='stay')r.camps=camps.map(o=>o.i);
  sound.cue('clear');checkpoint();showBook();
  if(r.scenes)openStory(9);
};
for(let [id,key] of [['rush','rush'],['nohit','flawless']])byId(id).onclick=()=>{
  if(game.trial(key)){mode='run';fit();cam.x=game.hero.x;cam.z=game.hero.z;layout()}
};
byId('plus').onclick=()=>{
  if(game.quiet||game.arena||game.stage<5)return;
  if(!confirm('Start a harder cycle? This replaces Journey progress. Keep letters, gear and charms. Peaceful walk is unchanged.'))return;
  const old=game.save(),r=old.life;
  const next={...old,cleared:[],tea:3,checkpoint:{x:0,z:3.25},life:{...r,cycle:r.cycle+1,guardians:[],choice:'',replies:[],answers:r.answers.map((v,i)=>i>=1&&i<=5||i===9?-1:v),solved:[],clean:[],outfit:0}};
  if(!write('previousJourney',old)){message('Storage unavailable. Your journey was kept.');return}
  launch(false,next);checkpoint();
};

const furnishings=['table','stand','lanternHue','flowers','bed','scrolls'];
function showDen(){
  const r=game.life,home=!game.district&&dist(game.hero,camps[0])<3.1&&r.camps.includes(0);
  byId('foxname').value=r.name;
  const f=r.fox,left=keepsakes.filter(o=>!r.keepsakes.includes(o.i)&&game.district===o.district);
  const state=f.act?'Happy':f.sleep?'Asleep':f.mode==='stay'?'Waiting':f.lead?'Tracking':f.toy?'Playing':f.shelter?'Under cover':'By your side';
  byId('foxMood').textContent=r.name+'  ·  '+state;
  byId('hearts').textContent='♥'.repeat(floor(r.bond))+'♡'.repeat(6-floor(r.bond));
  byId('friend').textContent='Bond '+r.bond+'/6   ·   '+(r.memories.length-r.gifts.length)+' berries   ·   '+r.fetches+' cones returned. Pet and play once each valley day to grow closer.';
  byId('stayFox').disabled=f.mode==='stay';
  byId('play').hidden=byId('sleep').hidden=game.district;
  byId('seekFox').disabled=!left.length;
  byId('echoCount').textContent='Pocket sounds   ·   '+r.keepsakes.length+' / 6';
  byId('echoHint').textContent=left.length?'Find a trail and follow '+r.name+'. Pick up the glint after the digging stops. Select a find to hear it again.':r.keepsakes.length===6?'Six little sounds, safe in your pocket. Select one to listen.':'Try the other side of Reed Pass for more trails.';
  for(const o of keepsakes){
    const b=byId('echo'+o.i),found=r.keepsakes.includes(o.i);
    b.disabled=!found;b.textContent=found?'▷ '+o.name:'◇ '+(o.district?'Reed Moon':'Valley');
  }
  byId('storylines').textContent=memories.slice(0,floor(r.bond/2)).join('  ');
  byId('houseHint').textContent=home?'Reed House · Arrange your porch and garden.':'Light the camp at Reed House to decorate your home.';
  byId('houseHint').hidden=game.district;byId('furnish').hidden=!home;
  furnishings.forEach((id,i)=>byId(id).selectedIndex=r.decor[i]);
  byId('timer').textContent=sessionEnd?'Stop session':'Start session';
}
byId('foxname').onchange=()=>{
  game.life.name=byId('foxname').value.trim().slice(0,16)||'Yuki';checkpoint();showDen();
};
byId('foxMenu').onclick=()=>{if(!game.arena&&!preview&&mode==='run')openField(3)};
for(const o of keepsakes)byId('echo'+o.i).onclick=()=>{
  if(!game.life.keepsakes.includes(o.i))return;
  sound.cue('keepsake',0,o.i);byId('echoHint').textContent=o.name+' · '+o.line;
};
function orderFox(cmd){
  const text=game.order(cmd);
  if(!text)return;
  if(mode==='field'){
    if(!game.life.fox.accepted){byId('friend').textContent=text;return}
    closeField();
  }
  message(text,2.4);
}
for(const [id,cmd] of [['recallFox','call'],['stayFox','stay'],['fetchFox','fetch'],['seekFox','seek']])
  byId(id).onclick=()=>orderFox(cmd);
for(const action of ['pet','feed','play','sleep'])byId(action).onclick=()=>{
  const line=companion(game,action);
  if(!line)return;
  if(!game.life.fox.accepted){byId('friend').textContent=line;return}
  checkpoint();mode='run';message(line,2.6);layout();
};
furnishings.forEach((id,i)=>byId(id).onchange=()=>{
  game.life.decor[i]=byId(id).selectedIndex;checkpoint();
});
let sessionEnd=0,sessionKind=0;
function stopSession(){
  sessionEnd=0;byId('session').hidden=true;byId('timer').textContent='Start session';
}
function updateSession(){
  if(!sessionEnd)return;
  const remaining=Math.ceil((sessionEnd-Date.now())/1000);
  byId('session').hidden=!hud||mode!=='vista';
  if(remaining>0){
    byId('session').textContent=floor(remaining/60)+' : '+String(remaining%60).padStart(2,'0');
    return;
  }
  const sleep=sessionKind===2||sessionKind===3;
  stopSession();hud=true;
  if(sleep){title();sound.stop();return}
  if(sessionKind<2)write('focusWins',read('focusWins',0)+1);
  sound.cue('tone');if(mode==='vista')openField();
  byId('focusPanel').open=true;byId('focusInfo').textContent=sessionKind===4?'Break complete.':'Session complete · Jade robe unlocked.';
}
byId('timer').onclick=()=>{
  if(sessionEnd){stopSession();return}
  sessionKind=byId('duration').selectedIndex;
  sessionEnd=Date.now()+[25,50,30,60,5][sessionKind]*60000;
  byId('view').click();
};
byId('wall').onclick=()=>{byId('view').click();gardenHud(false)};
byId('unhide').onclick=()=>gardenHud(true);
byId('stash').onclick=()=>{
  remember();const ok=write('preset'+byId('preset').selectedIndex,prefs);
  byId('focusInfo').textContent=ok?'Weather, camera and sound mix saved.':'Storage unavailable.';
};
byId('recall').onclick=()=>{
  const saved=read('preset'+byId('preset').selectedIndex,null);
  if(saved){const level=game.life.difficulty;Object.assign(prefs,saved,{difficulty:level});applySettings();remember();showBook()}
  byId('focusInfo').textContent=saved?'Mix restored.':'Save a mix in this slot first.';
};
applySettings();

const gardenNames=['Maple Pond','Red Bridge','Bamboo Pool','Bell Court','Lotus Drift','Snow Lanterns'];
let immersive=false;
function exitImmersion(){
  if(immersive&&document.fullscreenElement)document.exitFullscreen()?.catch(()=>{});
  immersive=false;
}
function gardenHud(show){
  hud=show;
  if(!show&&document.documentElement?.requestFullscreen&&!document.fullscreenElement){
    document.documentElement.requestFullscreen().then(()=>{
      immersive=true;
      if(hud||mode!=='vista')exitImmersion();
    }).catch(()=>{});
  }
  if(show)exitImmersion();
  layout();
}
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement&&mode==='vista'&&!hud){immersive=false;hud=true;layout()}
});
function gardenScene(){
  const r=game.life;
  r.weather=[1,3,1,4,1,5][r.vista];
  r.light=[3,4,1,4,4,4][r.vista];
  r.season=[0,0,3,0,3,1][r.vista];
  for(const k of choices)byId(k).selectedIndex=r[k];
}
function changeGarden(direction){
  const r=game.life;
  r.vista=(r.vista+direction+gardenNames.length)%gardenNames.length;
  if(preview){
    gardenScene();remember();
  }
  byId('vista').selectedIndex=r.vista;
  fit();refreshGarden();
}
function refreshGarden(){
  const i=game.life.vista;
  labelHud('vistaName',gardenNames[i]);
  labelHud('vistaIndex','　0'+(i+1)+' / 06');
  labelHud('exitGarden',preview?'Exit　×':'Return　×');
  byId('gardenLevel').value=byId('master').value;
  gardenMeter();
}
function updateStereoCheck(){
  const message=sound.checkStatus();
  if(message)labelHud('stereoResult',message);
}
byId('testStereo').onclick=()=>{
  const reason=sound.testStereo();
  if(reason)labelHud('stereoResult',reason);
  else updateStereoCheck();
};
function gardenMeter(){
  const {state,rms}=sound.signal();
  const off=state==='Enable sound'||state==='Muted'||preview&&silentBeds();
  labelHud('signalText',off?'Play sound':state);
  byId('gardenPlay').setAttribute('aria-label',off?'Play sound':'Mute sound');
  byId('signalBars').style.transform='scaleY('+clamp(rms*29,.18,1)+')';
}
function silentBeds(){
  const sky=skyAt(game);
  // A chimes-only or wildlife-only mix can have long intentional silences.
  const m=sound.mix;
  return !(m.wind||m.water||m.chimes||m.wild||m.fire||m.thunder&&sky.storm||m.rain&&(sky.rain||sky.snow));
}
function enableGarden(){
  if(+byId('master').value===0)byId('master').value=65;
  if(+byId('ambient').value===0)byId('ambient').value=75;
  if(preview&&silentBeds()){
    sound.mix.water=defaults.water;remember();applySettings();
  }
  muted=false;sync();sound.start();refreshGarden();
}
byId('gardenLevel').oninput=()=>{
  byId('master').value=byId('gardenLevel').value;
  if(+byId('master').value&&(muted||+byId('ambient').value===0||sound.signal().state==='Enable sound'))enableGarden();
  else{sync();gardenMeter()}
};
byId('gardenPlay').onclick=()=>{
  if(byId('signalText').textContent==='Play sound')enableGarden();
  else{muted=true;sync();gardenMeter()}
};
byId('prevGarden').onclick=()=>changeGarden(-1);
byId('nextGarden').onclick=()=>changeGarden(1);
byId('exitGarden').onclick=leaveView;
byId('gardenMix').onclick=()=>openField();
byId('immerse').onclick=()=>gardenHud(false);
