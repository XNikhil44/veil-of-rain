// Shared preferences, separate journeys. The sound garden never writes a campaign.
const choices=['weather','light','season','difficulty','vista'];
const soundKeys=Object.keys(sound.mix);
const prefs=read('garden',{});
const gates={wind:0,fire:1,water:2,chimes:3,wild:4};
let section=0,photoFrom='run';
function applySettings(){
  for(const k of choices){
    const val=prefs[k]??(k==='difficulty'?1:0);
    byId(k).selectedIndex=game.life[k]=val;
  }
  for(const k of soundKeys){
    sound.mix[k]=clamp(prefs[k]??sound.mix[k]);
    byId('mix'+k).value=round(sound.mix[k]*100);
  }
}
function remember(){
  for(const k of choices)prefs[k]=game.life[k];
  Object.assign(prefs,sound.mix);write('garden',prefs);
}
for(const k of choices)byId(k).onchange=()=>{
  game.life[k]=byId(k).selectedIndex;remember();showBook();
};
for(const k of soundKeys)byId('mix'+k).oninput=()=>{
  sound.mix[k]=+byId('mix'+k).value/100;remember();
};
function showBook(){
  const r=game.life,env=skyAt(game),p=game.hero;
  const safe=!game.arena&&!preview&&!trainingOnly;
  byId('region').textContent=preview?'Sound garden':env.area?.name||closest(p,camps).name;
  byId('objective').textContent=(preview?'All layers unlocked. Choose a vista and set your mix.':
    game.stage===5?chapter(game):game.quiet?'Find a keeper, follow the stones, then ring the bell.':'Defeat guardians to restore the five sounds.')+
    '　'+String(floor(env.hour)).padStart(2,'0')+'h · '+(env.snow?'Snow':skies[env.weather]);
  for(let [idx,k] of ['senses','diary','loadout'].entries()){
    byId(k).hidden=idx!==section;
    byId(['audioTab','lifeTab','styleTab'][idx]).setAttribute('aria-pressed',String(idx===section));
  }
  for(let k of soundKeys){
    const locked=k in gates&&!activeVoice(game,gates[k]);
    byId('mix'+k).disabled=locked;byId('row'+k).title=locked?'Restore '+shrines[gates[k]].name:'';
  }
  byId('rest').hidden=preview||!!game.arena;
  byId('rest').textContent=game.listening?'Stand':'Meditate';
  byId('view').disabled=!!game.arena;
  byId('view').textContent=returnTo==='vista'?'View scene':'Open vista';
  byId('lifeTab').hidden=byId('styleTab').hidden=preview;
  byId('awards').textContent=progress(game).map(([s,k])=>(k?'◆ ':'◇ ')+s).join('　');
  byId('voices').textContent=voices.map((s,i)=>(game.cleared.includes(i)?'◆ ':'◇ ')+s+' · '+shrines[i].name+(game.quiet?'':' · '+boons[i])).join('\n');
  const home=game.stage===5&&dist(p,camps[0])<3.1&&safe;
  byId('endChoice').hidden=!home||!!r.choice;
  byId('choicehint').textContent=r.choice?chapter(game):home?'Your choice will set the ending of this journey.':'Restore all five sounds, then return to Reed House.';
  byId('pages').textContent='Letters  '+r.memories.length+'/9　 ·　 Echoes defeated  '+r.guardians.length+'/9\n'+
    sites.map((o,i)=>[r.met.includes(i)?o.npc+' · '+o.line:'',r.memories.includes(i)?o.name+' · '+o.letter:''].filter(Boolean).join('\n')).filter(Boolean).join('\n\n');
  byId('difficulty').disabled=!!game.arena;
  byId('outfit').selectedIndex=r.outfit;byId('weapon').selectedIndex=r.weapon;
  byId('outfit').disabled=!safe;
  byId('weapon').disabled=!safe||game.quiet||r.memories.length<2;
  for(let i=1;i<4;i++)byId('outfit').options[i].disabled=game.stage<[0,1,3,5][i];
  byId('gearinfo').textContent='Robe colours unlock at 1, 3 and 5 bells. Find two letters for the ōdachi. Cycle '+(r.cycle+1)+'.';
  byId('stance').textContent=r.stance?'Stone stance':'Reed stance';
  byId('sneak').textContent=r.stealth?'Stand tall':'Sneak';
  byId('sprint').textContent=r.running?'Walk':'Run';
  byId('stance').disabled=game.quiet;
  byId('sneak').disabled=game.quiet||!safe;
  byId('rush').disabled=byId('nohit').disabled=!safe||game.stage<5||game.quiet;
  byId('plus').disabled=!safe||game.stage<5||game.quiet;
  byId('trials').textContent='Complete Journey to unlock five consecutive duels. No-hit ends on the first wound. Rush victories '+r.best+'.';
}
function openField(tab=0){
  if(!['run','vista'].includes(mode)||game.finisher)return;
  returnTo=mode;mode='field';section=tab;showBook();layout();byId('field').scrollTop=0;
}
function closeField(){mode=returnTo;layout()}
byId('valley').onclick=()=>openField();
byId('journal').onclick=()=>{openPack();openField(1)};
byId('back').onclick=closeField;
byId('leave').onclick=title;
for(const [i,k] of ['audioTab','lifeTab','styleTab'].entries())byId(k).onclick=()=>{section=i;showBook()};
for(const k of ['weapon','outfit'])byId(k).onchange=()=>{game.life[k]=byId(k).selectedIndex;checkpoint();showBook()};
for(const [id,key] of [['stance','stance'],['sneak','stealth']])byId(id).onclick=()=>{game.action(key);showBook()};
byId('sprint').onclick=()=>{game.life.running=!game.life.running;showBook()};
byId('rest').onclick=()=>{mode='run';game.action('listen');layout()};
byId('garden').onclick=()=>{
  if(!ready)return;
  launch(true);preview=true;game.life.ambient=true;game.action('listen');mode='vista';layout();
};
byId('view').onclick=()=>{
  if(!game.listening)game.action('listen');
  mode='vista';hud=true;layout();
};
function leaveView(){
  if(preview){title();return}
  mode='run';if(game.listening)game.action('listen');layout();
}
function photo(){
  if(game.finisher)return;
  photoFrom=mode==='field'?returnTo:mode;
  if(photoFrom==='vista')vista(ctx,game,byId('still').checked);
  else paint(ctx,game,cam,clock,0,byId('still').checked);
  mode='photo';layout();
}
function exitPhoto(){mode=photoFrom;layout()}
byId('exitlens').onclick=exitPhoto;
byId('photo').onclick=photo;
byId('capture').onclick=()=>{
  const a=document.createElement('a');
  a.href=scene.toDataURL('image/png');a.download='Veil-of-Rain-'+Date.now()+'.png';a.click();
};
for(let name of ['stay','free'])byId(name).onclick=()=>{
  const r=game.life;
  if(game.arena||game.stage!==5||r.choice||dist(game.hero,camps[0])>3.1)return;
  r.choice=name;
  if(!r.camps.includes(0))r.camps.push(0);
  if(name==='stay')r.camps=camps.map(o=>o.i);
  sound.cue('clear');checkpoint();showBook();
};
for(let [id,key] of [['rush','rush'],['nohit','flawless']])byId(id).onclick=()=>{
  if(game.trial(key)){mode='run';fit();cam.x=game.hero.x;cam.z=game.hero.z;layout()}
};
byId('plus').onclick=()=>{
  if(game.quiet||game.arena||game.stage<5)return;
  if(!confirm('Start a harder cycle? This replaces Journey progress. Keep letters, gear and charms. Peaceful walk is unchanged.'))return;
  const old=game.save(),r=old.life;
  const next={...old,cleared:[],tea:3,checkpoint:{x:0,z:3.25},life:{...r,cycle:r.cycle+1,guardians:[],choice:'',solved:[],clean:[],outfit:0}};
  if(!write('previousJourney',old)){message('Storage unavailable. Your journey was kept.');return}
  launch(false,next);checkpoint();
};
applySettings();
