'use strict';
const byId=id=>document.getElementById(id);
const scene=byId('scene'),ctx=scene.getContext('2d',{alpha:false});
const keys=new Set(),touchMode=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const pad={x:0,z:0,id:null};
const cam={x:0,z:0};
let game=journey(),mode='title',hud=true,muted=false,clock=0,last=0,lag=0,drop=0,simLast=0;
let wasListening=false,wasCinema=false;
let note='',expiry=0,ready=false;
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem('veil.bells.'+key))??fallback}catch{return fallback}
}
function write(key,value){
  try{localStorage.setItem('veil.bells.'+key,JSON.stringify(value));return true}catch{return false}
}
const slot=q=>q?'peaceful':'journey';
const guard=guardInput(),echoTouches=new Set();
const legacy=read('valley',null);
const slots={journey:read('journey',null),peaceful:read('peaceful',null)};
if(legacy&&Array.isArray(legacy.cleared)&&!slots[slot(legacy.quiet)]){
  slots[slot(legacy.quiet)]=legacy;write(slot(legacy.quiet),legacy);
}
for(const id of Object.keys(slots))if(!Array.isArray(slots[id]?.cleared))slots[id]=null;
let save=slots[read('latest','journey')]||slots.journey||slots.peaceful;
let preview=false,trainingOnly=false,returnTo='run',vistaOpen=false;
function checkpoint(){
  if(preview||trainingOnly||game.practice||game.life.trial||mode==='title')return;
  const id=slot(game.quiet);
  save=slots[id]=game.save();
  if(!write(id,save))message('Checkpoint held for this session');
  write('latest',id);
}
const settings=read('levels',[75,80,64,false,false]);
['master','ambient','effects'].forEach((id,i)=>{
  byId(id).value=settings[i];
  byId(id).oninput=sync;
});
byId('blood').checked=settings[6]??true;byId('blood').onchange=sync;
byId('assist').checked=settings[5]??false;byId('assist').onchange=sync;
byId('still').checked=settings[3];byId('still').onchange=sync;muted=settings[4];
function sync(){
  const v=['master','ambient','effects'].map(id=>+byId(id).value);
  game.assist=byId('assist').checked;game.blood=!game.quiet&&byId('blood').checked;
  write('levels',[...v,byId('still').checked,muted,game.assist,byId('blood').checked]);
  sound.levels(v[0]/100,v[1]/100,v[2]/100,muted);
  byId('mute').textContent=muted?'Sound off':'Sound on';
}
sync();
// Change pixel budget only after a sustained slow interval. Never change STEP,
 // input timestamps, the canvas aspect ratio or the size of touch targets.
 let pixelBudget=1;
 const nextBudget=qualityBudget();
 function adapt(dt){
   const active=mode==='run'&&thirdPerson.active(game)&&!game.finisher&&!document.hidden;
   const backend=active?thirdPerson.backend(game):'';
   const key=active?backend+':'+(Ridge.active(game)?'ridge':Post.active(game)?'post':game.district?'reed':'valley'):'';
   const next=nextBudget(pixelBudget,dt,key,backend==='Canvas');
   if(next!==pixelBudget){pixelBudget=next;fit()}
 }
function fit(){
  tick.vistaAt=0;
  const portraitScene=mode==='story'&&innerWidth/innerHeight<.87;
  const ratio=innerWidth/innerHeight/(portraitScene?.56:1);
  const duel=mode!=='title'&&!!game.arena;
  let heightPx=round(clamp((duel?560:705)/ratio,duel?315:352,664));
  let widthPx=round(clamp(heightPx*ratio,320,1000));
  if(mode==='vista'||mode==='photo'&&photoFrom==='vista'){
    const art=game.life.vista>=4;
    heightPx=round(min(innerHeight,art?980:660,(art?1560:980)/ratio));
    widthPx=round(heightPx*ratio);
  }else if(mode==='story'||mode!=='title'&&thirdPerson.active(game)){
    const cpu=mode==='run'&&thirdPerson.backend(game)==='Canvas';
    const maxH=sceneLimit(ratio,cpu);
    const scale=mode==='run'?(cpu?max(.72,pixelBudget):max(.62,pixelBudget)):1;
    heightPx=round(min(maxH,innerHeight)*scale);widthPx=round(heightPx*ratio);
  }
  // Resizing resets the backing store even when the value did not change.
  if(scene.width!==widthPx)scene.width=widthPx;
  if(scene.height!==heightPx)scene.height=heightPx;
  if(mode==='title'){
    cam.x=ratio<1?0:-scene.width*.183/P;
    cam.z=ratio<1?5.6:-1.45;
  }
}
const inkMode=byId('inkMode');
inkMode.checked=read('inkMode',true)===true;
function applyInk(){
  if(inkMode.checked){
    if(!game.ink)RainScript.start(game,!!game.lesson);
  }else game.ink=null;
}
inkMode.onchange=()=>{
  if(!game.lesson)write('inkMode',inkMode.checked);
  applyInk();
};
function resetKeys(){pad.id=null;thirdPerson.cancelDrag();game.life.sense=false;guard.reset();echoTouches.clear();keys.clear();pad.x=pad.z=0;byId('pad').firstElementChild.style.transform=''}
function layout(keepInput=false){
  if(mode!=='field'||!preview){
    sound.cancelTest();
    labelHud('stereoResult','At low volume, listen for left, then right.');
  }
  if(!keepInput)resetKeys();
  wasCinema=!!game.finisher;
  byId('postLetter').hidden=mode!=='letter';
  byId('theatre').hidden=mode!=='story';
  byId('storyMenu').hidden=mode!=='run'||!!game.arena||preview||trainingOnly;
  byId('field').hidden=mode!=='field';
  byId('lens').hidden=mode!=='photo';
  byId('valley').hidden=!!game.finisher;
  byId('begin').textContent=slots.journey?'Journey · '+slots.journey.cleared.length+'/5':'Begin journey';
  byId('quiet').textContent=slots.peaceful?'Peaceful walk · '+slots.peaceful.cleared.length+'/5':'Peaceful walk';
  byId('pack').hidden=mode!=='pack';
  byId('bag').hidden=game.listening;
  byId('legend').hidden=!!game.district;
  byId('angle').hidden=mode!=='run'||game.listening||!!game.lesson;
  byId('angle').textContent=game.district?(thirdPerson.lens.pitch>.7?'Follow':'High'):game.follow?'Classic':'3D';
  byId('title').hidden=mode!=='title';
  byId('menu').hidden=!['pause','guide','dead','won'].includes(mode);
  byId('hud').hidden=mode!=='run'||!hud||game.listening||wasCinema;
  byId('listen').hidden=game.phase!=='road';
  byId('listen').textContent=game.listening?'Stand':'Listen';
  byId('mute').hidden=game.listening;
  byId('tools').hidden=!['run','vista'].includes(mode)||(!hud&&!touchMode)||wasCinema;
  byId('sanctuary').hidden=mode!=='vista'||!hud;
  byId('unhide').hidden=mode!=='vista'||hud;
  if(mode==='vista'){fit();refreshGarden()}
  if(mode==='vista')byId('tools').hidden=true;
  if(mode==='vista'){byId('bag').hidden=byId('mute').hidden=byId('pause').hidden=true;byId('listen').textContent=preview?'Exit':'Stand'}else byId('pause').hidden=false;
  byId('touch').hidden=!touchMode||mode!=='run'||game.listening||wasCinema;
  byId('health').hidden=game.quiet;
  byId('continue').hidden=!save;
  if(save)byId('continue').textContent='Continue '+(save.quiet?'walk':'journey')+' · '+(save.onRidge?'Cloudbreak':save.onRoute?'The Last Post':save.cleared.length+'/5');
  byId('help').textContent=touchMode?'':game.quiet?'WASD Move　·　E Use　·　R Listen　·　I Map　·　H Hide HUD　·　Esc Pause':
    'WASD Move　·　J Slash　·　K Guard　·　Space Dodge　·　Q Tea　·　E Use　·　R Listen　·　I Map';
  for(let b of document.querySelectorAll('[data-action]'))
    b.hidden=game.quiet&&['guard','hit','heavy','heal','thrust','moon'].includes(b.dataset.action);
  byId('foxMenu').hidden=mode!=='run'||!!game.arena||preview;
  byId('jump').hidden=false;
  const end=mode==='won'||mode==='dead';
  byId('options').hidden=end;byId('result').hidden=!end;
  byId('home').hidden=mode==='guide';
  byId('heading').textContent={pause:'Shelter',guide:'How to play',dead:'Lost in the rain',won:'The veil lifts'}[mode]||'';
  byId('resume').textContent={pause:'Resume',guide:'Back',won:trainingOnly?'Duel again':'Keep exploring',dead:'Retry duel'}[mode]||'';
  const stats=byId('deviceReport');
  stats.hidden=mode!=='pause'||!byId('frameCheck').checked||!frameReport;
  if(!stats.hidden)stats.textContent=frameReport;
  if(end){
    byId('result').textContent=mode==='won'?(trainingOnly?'Warden defeated · '+game.parries+' deflections. Your journey save is untouched.':chapter(game)):'The bell is still calling. Retry the duel with full health.';
  }
  if(!keepInput){last=0;lag=0;simLast=0}
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function message(text,seconds=2.4){note=text;expiry=game.time+seconds}
function eventCue(type,x,z,n){
  const yaw=thirdPerson.active(game)?thirdPerson.lens.yaw:0;
  const dx=x-game.hero.x,dz=z-game.hero.z;
  sound.cue(type,dx,n,dz,yaw);
  if(type==='travel'){
    thirdPerson.reset(game);fit();layout();
    cam.x=game.hero.x;cam.z=game.hero.z-2;particles.length=0;
    if(Ridge.active(game))message(Ridge.has(game,0)?'Cloudbreak  ·  '+Ridge.stops[game.ridge.camp].name:touchMode?'Tap Use at the kite':'E · Take the sky hook    I · Map',4);
    else if(Post.active(game)&&Post.has(game,0))message('The Last Post  ·  '+Post.stops[game.post.camp].name,3);
    else if(Post.active(game))message(touchMode?'Use the red post box · Map shows the trail':'E · Read the letter    I · Trail map',4);
    else message(game.district&&!game.quiet?(touchMode?'Tap Slash to slice the bamboo':'J · Cut the bamboo   /   Drag · Look around'):game.district?'Reed Moon  ·  Swim to the island, find the grove and cross the roofs.':'Back in the valley',3.1);
  }
  thirdPerson.event(game,type,x,z,n);
  if(type==='warn'&&game.practice){
    if(n==='tackle')message('Red shoulder · Dodge sideways',.72);
    else if(n==='sweep')message(touchMode?'Jump over the low sweep':'U · Jump over the low sweep',.72);
    else if(n==='leap')message('Deflect as the spirit lands',.73);
    else if(!game.parries)message('Tap guard when the arc turns cyan',.35);
  }
  if(type==='returnCut')message(touchMode?'Return cut · Deflect again or counter':'Return cut · K again or J to counter',.48);
  if(type==='read')message('Rhythm read · Deflect or pierce the guard',1.04);
  if(type==='phase')message(n+' · Watch the ground',1.65);
  if(type==='passage'){cam.x=x;cam.z=z-2;game.life.fox.x=x-.9;game.life.fox.z=z}
  if(!game.finisher&&!thirdPerson.active(game))burst(type,x,z,typeof n==='object'?n:null);
  if(type==='steel')message('Blades crossed',.3);
  if(type==='auto')message('Auto deflect  ·  Counter',.47);
  if(type==='evade')message('Perfect dodge  ·  Counter',.54);
  if(type==='counter')message('Turned aside  ·  Watch the reply',.42);
  if(type==='break')message(game.practice?'Posture broken':'Posture broken  ·  Strike now',1.05);
  if(type==='stagger')message('Guard broken',.66);
  if(type==='attuned')message('Shared breath · Arts ready',1.2);
  if(type==='engage'){
    byId('storyMenu').hidden=true;
    byId('foxMenu').hidden=true;

    if(game.life.trial||game.arena?.outpost||game.district){cam.x=game.hero.x;cam.z=game.hero.z}
    fit();
    message(game.practice?(touchMode?'Tap Guard on cyan, then Slash':'Tap guard on cyan. E to leave.'):touchMode?'Jump, then Slash or Heavy':'U · Jump, then J to cut or T to tackle',1.6);
  }
  if(type==='clear'){if(game.life.scenes)game.curtain=n+1;fit();message(voices[n]+' restored'+(game.quiet?'':' · '+boons[n]),4)}
  if(type==='story')message(n,6);
  if(type==='decide')openField(1);
  if(type==='victory'){fit();message(n+' · Victory',4)}
  if(type==='stance')message(forms[n]+' · '+['Fast footwork','Heavy punishes','Dodge counters','Precise deflections'][n]);
  if(type==='challenge')message(n.npc+' · '+n.line+(touchMode?'  Use':'  E')+' again to duel the echo.',8);
  if(type==='practiceEnd'){if(trainingOnly){title();return}fit();message('Training complete')}
  if(type==='parry')message('Perfect parry  ·  Strike now',.69);
  if(type==='found')message(charms[n].name+'  ·  '+(game.equipped===n?'Equipped':'Added to pack'));
  if(type==='spring')message('Health and tea restored');
  if(type==='wound')expiry=0;
  if(['save','clear','found','spring'].includes(type))checkpoint();
}
function launch(quiet,saved=null,training=false){
  if(!ready)return;
  frameReport=null;stopSession();preview=false;trainingOnly=training;vistaOpen=false;note='';expiry=0;sound.start();wasListening=false;game=journey(quiet,saved,eventCue);game.assist=byId('assist').checked;game.blood=!game.quiet&&byId('blood').checked;particles.length=0;
  hud=true;mode='run';game.follow=true;applySettings();applyInk();
  if(training){game.follow=true;game.hero.x=dojo.x;game.hero.z=dojo.z;game.action('use')}
  else message(quiet?'Find a keeper by following the compass. Use Echo to listen.':'Five guardians stole the valley’s sounds. Find a bell.',4);
  fit();cam.x=game.hero.x;cam.z=game.hero.z-2.2;layout();
}
function title(){
  inkMode.checked=read('inkMode',true)===true;
  if(preview)exitImmersion();
  stopSession();preview=false;trainingOnly=false;vistaOpen=false;mode='title';particles.length=0;game=journey();fit();layout();sound.air(0,3,false,game);
}
function toggle(){
  switch(mode){
    case 'run':mode='pause';break;
    case 'pause':mode='run';sound.start();break;
    case 'guide':title();return;
    case 'dead':{
      const b=game.arena,s=game.save(),retry=game.life.trial;
      if(b.ridge){launch(false,s);game.toRidge(b.ridge);thirdPerson.reset(game);return}
      if(b.post){launch(false,s);game.toPost(b.post);thirdPerson.reset(game);return}
      if(b.reed){
        game=journey(false,s,eventCue);game.travel();applySettings();applyInk();sync();particles.length=0;
        Object.assign(game.hero,{x:0,z:-18,y:Reed.land(0,-18)});
        game.action('use');thirdPerson.reset(game);mode='run';fit();layout();return;
      }
      if(retry){launch(false,slots.journey);game.trial(retry);fit();cam.x=game.hero.x;cam.z=game.hero.z;return}
      if(b.outpost){launch(false,s);game.hero.x=sites[b.i].x;game.hero.z=sites[b.i].z;game.action('use');return}
      launch(false,s);game.hero.x=b.x;game.hero.z=b.z+2;
      cam.x=b.x;cam.z=b.z+3;game.action('use');return;
    }
    case 'won':if(trainingOnly){quickDuel();return}game.phase='road';mode='run';sound.start();break;
    default:return;
  }
  layout();
}
function quickDuel(){
  if(!ready)return;
  launch(false);trainingOnly=true;
  game.travel();game.reeds.sky=1;
  Object.assign(game.hero,{x:0,z:-18,y:Reed.land(0,-18)});
  game.action('use');thirdPerson.reset(game);
  message(touchMode?'Guard on cyan · Slash to counter':'K on cyan · J to counter · Space to dodge',2.1);
}
byId('scriptDuel').onclick=()=>{
  if(!ready)return;
  launch(false,null,true);
  game.lesson=true;game.life.weather=1;game.life.light=3;
  inkMode.checked=true;RainScript.start(game,true);
  thirdPerson.reset(game);layout();expiry=0;
};
byId('duel').onclick=quickDuel;
byId('begin').onclick=()=>launch(false,slots.journey);
byId('ridgeStart').onclick=()=>{if(ready){launch(false,slots.journey);game.toRidge()}};
byId('postStart').onclick=()=>{
  if(!ready)return;
  launch(false,slots.journey);game.toPost();
};
byId('reed').onclick=()=>{if(ready){launch(false,slots.journey);game.travel()}};
function switchCamera(){
  if(mode!=='run'||game.finisher)return;
  if(game.lesson){message('Rain Script uses the 3D camera');return}
  if(game.district){
    const v=thirdPerson.lens;
    v.pitch=v.pitch>.7?.22:1.08;v.zoom=v.pitch>.7?9:4.75;
  }else{
    game.follow=!game.follow;thirdPerson.reset(game);
  }
  fit();layout(true);
}
function changeSky(){
  if(!game.district)return;
  const r=game.reeds;r.sky=(r.sky+1)%3;checkpoint();
  message(['Amber dusk','Summer rain','Frozen lake · Snow'][r.sky]);
}
byId('angle').onclick=switchCamera;
byId('visit').onclick=()=>{
  launch(true,slots.peaceful);
  game.follow=true;
  Object.assign(game.hero,{x:5.5,z:3.6,angle:PI});
  Object.assign(game.life.fox,{x:4.6,z:3.8});
  if(!game.life.camps.includes(0))game.life.camps.push(0);
  game.life.light=3;game.life.weather=1;
  fit();thirdPerson.reset(game);layout();
  message('Reed House · Walk forward through the sliding doors',4);
};
byId('pawtrail').onclick=()=>{
  launch(true,slots.peaceful);
  game.follow=true;fit();thirdPerson.reset(game);
  if(game.life.keepsakes.filter(i=>i<4).length===4&&game.life.keepsakes.length<6)game.travel();
  if(game.life.keepsakes.length<6)orderFox('seek');
  else message('All six sounds found · Open Fox to listen.',3);
};
byId('quiet').onclick=()=>launch(true,slots.peaceful);
byId('train').onclick=()=>launch(false,null,true);
byId('continue').onclick=()=>{const {district,onRoute,onRidge}=save;launch(save.quiet,save);if(onRidge)game.toRidge();else if(onRoute)game.toPost();else if(district)game.travel()};
byId('guide').onclick=()=>{sound.start();mode='guide';layout()};
byId('resume').onclick=byId('pause').onclick=toggle;
byId('home').onclick=title;
byId('listen').onclick=()=>mode==='vista'?leaveView():down('listen',performance.now());
byId('mute').onclick=()=>{muted=!muted;sync()};
const map={KeyT:'heavy',KeyB:'sense',KeyX:'stance',KeyC:'stealth',KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowDown:'down',
  ArrowLeft:'left',ArrowRight:'right',Space:'dodge',KeyJ:'hit',KeyK:'guard',KeyE:'use',KeyR:'listen',KeyQ:'heal',KeyF:'thrust',KeyL:'moon'};
function movement(){
  const v={sense:keys.has('sense')||echoTouches.size>0,hold:guard.held(),run:keys.has('ShiftLeft')||keys.has('ShiftRight')||game.life.running,x:keys.has('right')-keys.has('left')+pad.x,z:keys.has('down')-keys.has('up')+pad.z};
  if(game.district&&touchMode&&hypot(pad.x,pad.z)>.86)v.run=true;
  return thirdPerson.active(game)?thirdPerson.moveInput(v):v;
}
// Apply input on arrival. A slow display frame cannot move a late parry
// backwards across the impact, or silently discard a tap between frames.
function advance(now){
  if(!Number.isFinite(now)||now>1e12)now=performance.now();
  if(!simLast)simLast=now;
  if(now<=simLast)return;
  // Keep the remainder in wall seconds. A parry can start or end slow
  // motion part way through a long frame, including during a touch event.
  lag+=min(.125,(now-simLast)/1000);simLast=now;
  const v=movement(),motion=!byId('still').checked;
  while(mode==='run'){
    const cost=motion&&game.life.slow?STEP/.54:STEP;
    if(lag+1e-10<cost)break;
    lag=max(0,lag-cost);
    game.step(STEP,v);
  }
}
function down(key,time,source="keyboard"){
  if(mode!=='run'||game.finisher)return;
  advance(time);
  if(key==='sense'&&source!=='keyboard')echoTouches.add(source);
  else if(['sense','up','down','left','right'].includes(key))keys.add(key);
  else {
    if(key==='guard')guard.press(source);
    game.action(key,movement());
  }
}
addEventListener('keydown',e=>{
  if(mode==='letter'){postLetterKey(e);return}
  if(mode==='story'){
    if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)storyKey(e);
    return;
  }
  if(e.target?.id==='foxname'&&e.code!=='Escape')return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(!e.repeat&&(e.code==='KeyV'||e.code==='Escape')&&mode==='field'){closeField();return}
  if(!e.repeat&&e.code==='KeyV'&&['run','vista'].includes(mode)){openField();return}
  if(!e.repeat&&mode==='vista'&&!hud&&e.code==='Escape'){gardenHud(true);return}
  if(!e.repeat&&mode==='vista'&&['KeyR','Escape'].includes(e.code)){leaveView();return}
  if(!e.repeat&&mode==='photo'&&['KeyP','Escape'].includes(e.code)){exitPhoto();return}
  if(!e.repeat&&e.code==='KeyP'&&['run','vista'].includes(mode)){photo();return}
  if(mode==='vista'&&!e.repeat){
    if(e.code==='KeyH'){gardenHud(!hud);return}
    if(e.code==='KeyM'){byId('gardenPlay').click();return}
    if(e.target?.id!=='gardenLevel'&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();changeGarden(e.code==='ArrowLeft'?-1:1);return;
    }
  }
  if(mode==='run'&&!e.repeat&&!game.finisher){
    if(e.code==='Digit1'){
      inkMode.checked=!inkMode.checked;inkMode.onchange();
      if(inkMode.checked&&!thirdPerson.active(game))switchCamera();
      message(inkMode.checked?'Rain Script':'Original colours',1.3);return;
    }
    if(e.code==='KeyZ'&&!game.arena&&!trainingOnly){openField(3);return}
    if(e.code==='KeyO'&&!game.arena&&!trainingOnly){orderFox('call');return}
    if(e.code==='KeyY'){switchCamera();return}
    if(e.code==='KeyG'&&!trainingOnly&&!game.arena){game.travel();return}
    if(e.code==='KeyU'){down('jump',e.timeStamp);return}
    if(e.code==='KeyN'&&game.district){changeSky();return}
  }
  if(mode==='run'&&!e.repeat&&e.code.startsWith('Shift')){advance(e.timeStamp);keys.add(e.code)}
  if((e.code==='KeyI'||e.code==='Tab')&&['run','pack'].includes(mode)){
    e.preventDefault();if(!e.repeat)openPack();return;
  }
  if(e.code==='Escape'&&!e.repeat){
    if(mode==='pack')openPack();
    else if(['guide','run','pause'].includes(mode))toggle();
    return;
  }
  if(mode!=='run')return;
  if(e.code==='KeyH'&&!e.repeat){hud=!hud;layout(true)}
  if(e.code==='KeyM'&&!e.repeat)byId('mute').click();
  if(map[e.code]){e.preventDefault();if(!e.repeat)down(map[e.code],e.timeStamp)}
});
addEventListener('keyup',e=>{
  if(mode==='run')advance(e.timeStamp);
  if(e.code==='KeyK')guard.release('keyboard');
  if(e.code.startsWith('Shift'))keys.delete(e.code);
  keys.delete(map[e.code]);
});
scene.oncontextmenu=e=>e.preventDefault();
scene.onpointerdown=e=>{
  if(mode==='vista'){
    if(!hud){gardenHud(true);return}
    if(game.life.vista>=4&&!byId('still').checked){
      gardenArt.touch(e.clientX/innerWidth,e.clientY/innerHeight,game.life.elapsed,game.life.zoom);
      sound.ripple(e.clientX/innerWidth*2-1);
    }
    return;
  }
  // Lock-on frees the primary mouse button for a strike on press.
  // Outside combat, a short click and a camera drag still share that button.
  if(mode==='run'&&thirdPerson.active(game)&&
      (e.button===1||e.button===0&&(!game.arena||e.pointerType!=='mouse'))){
    scene.setPointerCapture(e.pointerId);thirdPerson.start(e);return;
  }
  if(mode==='run'&&e.pointerType==='mouse'&&[0,2].includes(e.button)){
    scene.setPointerCapture(e.pointerId);
    down(e.button===2?'guard':'hit',e.timeStamp,e.pointerId);
  }
};
function releaseGuard(e){
  if(mode==='run'&&guard.held())advance(e.timeStamp);
  guard.release(e.pointerId);
}
scene.onpointermove=e=>{if(mode==='run'&&thirdPerson.active(game))thirdPerson.move(e)};
scene.onwheel=e=>{
  if(mode!=='run'||!thirdPerson.active(game))return;
  const l=thirdPerson.lens;l.zoom=clamp(l.zoom+e.deltaY*.004,2.75,10.5);
};
scene.onpointerup=e=>{
  if(thirdPerson.release(e)&&thirdPerson.active(game))down('hit',e.timeStamp);
  releaseGuard(e);
};
scene.onlostpointercapture=scene.onpointercancel=e=>{thirdPerson.release(e);releaseGuard(e)};
for(let b of document.querySelectorAll('[data-action]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(b.dataset.action,e.timeStamp,e.pointerId)};
  if(b.dataset.action==='sense')b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
    if(mode==='run')advance(e.timeStamp);
    echoTouches.delete(e.pointerId);
  };
  if(b.dataset.action==='guard')b.onlostpointercapture=b.onpointerup=b.onpointercancel=releaseGuard;
}
const joystick=byId('pad');
joystick.onpointerdown=e=>{
  if(mode!=='run'||pad.id!==null)return;
  pad.id=e.pointerId;
  joystick.setPointerCapture(pad.id);joystick.onpointermove(e);
};
joystick.onpointermove=e=>{
  if(mode!=='run'||pad.id!==e.pointerId||!joystick.hasPointerCapture(e.pointerId))return;
  advance(e.timeStamp);
  const r=joystick.getBoundingClientRect();
  let x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
  const radius=max(8,min(r.width,r.height)*.375),length=hypot(x,z);
  const strength=clamp((length/radius-.10)/.90)/max(.001,length);
  pad.x=x*strength;pad.z=z*strength;
  joystick.firstElementChild.style.transform='translate('+radius*pad.x+'px,'+radius*pad.z+'px)';
};
joystick.onlostpointercapture=joystick.onpointerup=joystick.onpointercancel=e=>{
  if(pad.id===null||e&&pad.id!==e.pointerId)return;
  if(mode==='run'&&e)advance(e.timeStamp);
  pad.id=null;pad.x=pad.z=0;joystick.firstElementChild.style.transform='';
};
addEventListener('resize',fit);
addEventListener('blur',()=>{if(mode==='run')toggle();resetKeys()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(mode==='run')toggle();
    if(mode==='field'&&preview&&sound.cancelTest())labelHud('stereoResult','Playback interrupted. Tap to retry.');
    sound.stop();
  }else if(mode!=='title'&&mode!=='pause')sound.start();
});
// Avoid rebuilding text nodes on every frame, especially the live region.
function labelHud(id,copy){
  const node=byId(id);
  if(node.textContent!==copy)node.textContent=copy;
}
function updateHud(){
  const p=game.hero,e=game.foes[0],b=game.target(),o=game.nearby();
  byId('hp').style.width=p.hp+'%';byId('energy').style.width=p.energy+'%';
  byId('roll').style.opacity=p.rest?.35:1;byId('parry').style.opacity=p.guardWait?.35:1;
  byId('posture').style.width=p.posture+'%';
  byId('pressure').style.width=(e?.posture||0)+'%';
  labelHud('parry',!game.assist?'Manual':p.autoWait?'Auto '+p.autoWait.toFixed(1):
    p.energy<17||p.guardWait||p.stun||p.heal||p.broken||p.dash||p.wind||p.swing?'Auto busy':'Auto ready');
  byId('arts').hidden=!e||touchMode;
  for(const [id,touch,title,cd,cost] of [['flash','touchf','F · Rainstep',p.thrustCd,23],['crescent','touchl','L · Moon Arc',p.moonCd,30]]){
    const b=byId(touch);b.hidden=!e;
    labelHud(touch,cd?cd.toFixed(1):touch==='touchf'?'Step':'Arc');
    labelHud(id,title+(cd?'   '+cd.toFixed(1)+'s':''));
    byId(id).style.opacity=b.style.opacity=(cd||p.energy<cost)?.55:1;
  }
  const inAir=!!e&&p.ground===false&&!p.airUsed;
  labelHud('heavyButton',inAir?'Tackle':'Heavy');
  labelHud('hitButton',inAir?'Plunge':e?.broken&&!game.practice?'Finish':p.riposte?'Counter':'Slash');
  labelHud('tea','Tea × '+game.tea+(e&&game.life.attuned?' · Breath':''));
  const lesson=game.ink?.lesson&&e&&thirdPerson.active(game);
  labelHud('count',lesson?RainScript.hint(game,touchMode):game.life.trial?'RUSH · '+(game.life.round+1)+' / 5':game.practice?'Practice  ·  '+game.parries+' parries':game.stage+' / 5  ·  '+(game.life.stealth?'SNEAK':e?forms[game.life.stance].toUpperCase()+' · '+e.stage:regionAt(p)?.name||'SOUNDS'));
  labelHud('place',lesson?'Rain Script':e?b.boss:b?.name||'Valley at peace');
  byId('bossbar').hidden=!e;
  labelHud('interact',game.practice?'Leave':'Use');
  let line='';
  if(e){
    byId('bosslife').style.width=100*max(0,e.hp/e.maxHp)+'%';
    if(e.broken)line=game.practice?'Posture broken':dist(p,e)<3.9?'Strike to finish':'Move closer to finish';
    else if(e.guard)line='Guard  ·  Rainstep';
    else if(e.dash)line='Sidestep  ·  Moon Arc';
    else if(e.wind)line=e.move==='quake'?'Shockwave · Jump or dodge':
      e.move==='tackle'?'Shoulder · Dodge sideways':e.wind<=guardWindow(game)?'Parry now':
      e.move==='sweep'?'Low sweep · Jump':e.move==='leap'?'Plunge · Deflect on landing':e.move+'  ·  Watch the arc';
    else if(p.ground===false&&!p.airUsed)line=touchMode?'Slash · Heavy · Dodge':'J · Cut    T · Tackle    Space · Slip';
    else if(p.lock)line='Recovering';
    else line=p.riposte?'Counter now':game.practice?(touchMode?'Leave   ·   No damage':'E to leave   ·   No damage'):'';
  }else if(b){
    const turn=Ridge.active(game)?Ridge.turn(game,b):Post.active(game)?Post.turn(game,b):game.district?b:nextTurn(p,b);
    const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(round((atan2(turn.x-p.x,p.z-turn.z)-(thirdPerson.active(game)?thirdPerson.lens.yaw:0))*4/PI)%8+8)%8];
    line=arrow+'  '+Math.ceil(dist(p,b))+' m'+(turn!==b?(Ridge.active(game)?'   ·   hook':Post.active(game)?'   ·   trail':'   ·   via bridge'):'');
  }
  labelHud('distance',thirdPerson.active(game)&&RainScript.forecast(game)||line);
  const label=o?.type==='post'?(Post.has(game,o.id)?'Rest at '+o.name:o.prompt):o?.type==='room'?o.name:o?.type==='keepsake'?'Pick up '+o.name:o?.type==='veil'?o.name:o?.type==='keeper'?(hasReply(game.life,o.i)?'Reply from '+o.npc:game.life.met.includes(o.i)&&!game.quiet&&!game.life.guardians.includes(o.i)?'Duel '+ward(o).boss:'Speak to '+o.npc):o?.type==='letter'?'Read '+o.name:o?.type==='stone'?o.name:o?.type==='camp'?'Rest at '+o.name:o===dojo?'Practise parries':charms.includes(o)?'Take '+o.name:springs.includes(o)?'Rest at spring':
    game.cleared.includes(shrines.indexOf(o))&&!game.quiet?'Rematch':'Ring bell';
  if(game.district&&!e){
    const total=Reed.bells.filter((_,i)=>Reed.ring(game,i)).length;
    if(Ridge.active(game))labelHud('count',game.life.stealth?'CLOUDBREAK  ·  SNEAK':'CLOUDBREAK  ·  '+(game.ridge.end?'Returned':(Number(Ridge.has(game,1))+Number(Ridge.has(game,2)))+'/2 knots'));
    else if(Post.active(game))labelHud('count','THE LAST POST  ·  '+(game.post.ending?'Delivered':(Number(Post.has(game,1))+Number(Post.has(game,2)))+'/2 seals'));
    else labelHud('count','REED MOON  ·  '+total+'/3  ·  '+['Dusk','Rain','Snow'][game.reeds.sky]);
  }
  const near=!e&&o;
  const cutting=o?.type!=='keepsake'&&game.district&&!game.quiet&&!e&&game.canes.some(c=>!c.cut&&dist(c,p)<2.1);
  labelHud('tip',cutting?(touchMode?'Slash · Cut bamboo':'J · Cut bamboo'):near?(touchMode?'Use':'E')+'　·　'+(!game.district||o?.type==='keepsake'||o?.type==='post'?label:o===Reed.court?'Challenge the Warden':o===Reed.gatePoint?'Return to valley':'Ring '+o.name):'');
  const ridge=Ridge.active(game)&&!e;
  byId('crouch').hidden=!ridge||game.quiet;
  if(ridge){
    const q=Ridge.patrol(game),ring=o?.type==='ring';
    labelHud('crouch',game.life.stealth?'Stand':'Sneak');
    labelHud('interact',ring?'Hook':'Use');
    if(q?.behind)labelHud('hitButton','Silent');
    const cmd=touchMode?(ring?'Hook':'Use'):'E';
    labelHud('tip',game.line?'':game.execution?'Silent takedown':q?.behind?(touchMode?'Slash':'J')+' · Silent takedown':
      o?cmd+' · '+(ring?(Ridge.has(game,o.key)?'Grapple · '+o.name:'Locked · '+Ridge.stops[o.key].name):Ridge.has(game,o.id)?'Rest at '+o.name:o.prompt):
      q?.d<13?(game.alarm?'Spotted  '+Math.ceil(game.alarm*100)+'%':game.life.stealth?'Stay behind the sentry':(touchMode?'Sneak':'C')+' · Sneak behind the sentry'):'');
  }
  byId('foxMenu').hidden=!!e||trainingOnly||preview||!!game.line||!!game.execution;
  byId('storyMenu').hidden=!!e||trainingOnly||preview||!!game.line||!!game.execution;
  const area=regionAt(p),r=game.life;
  const clue=area&&!e&&!r.solved.includes(area.i)&&(game.quiet||area.i>=5)&&r.met.includes(area.i);
  labelHud('notice',game.time<expiry?note:r.fox.lead&&!near?(r.fox.dig>=.85?'A glint by the paws':r.fox.waiting?r.name+' is waiting for you':'Follow '+r.name+' · '+(touchMode?'Fox → Whistle':'O to recall')):game.district?(!e&&b?.name==='Roof stairs'?'Climb the stairs, then run and jump from each ridge.':''):clue?tasks[area.i]+'  '+sealHint(game,area.i):
    !game.district&&!game.stage&&game.time<40&&!o&&!e?(game.quiet?'Find a keeper · '+(touchMode?'Hold Echo':'Hold B')+' to listen':'Follow the compass · Ring a bell'):'');
  if(House.built(game)&&!House.inside(game)&&abs(p.x-5.5)<1.26&&p.z>=-.6&&p.z<4.1&&!o){
    labelHud('tip','Reed House  ·  Walk through the screens ↑');
    labelHud('place','Reed House');labelHud('distance','Ground floor');
    if(game.time>=expiry)labelHud('notice','');
  }
  if(House.inside(game)){
    const stairs=House.ramp(p.x,p.z);
    labelHud('place',stairs?'Cedar stairs':game.loft?'Reed House · Upstairs':'Reed House · Ground floor');
    labelHud('count',stairs?'STAIRS':p.z< -4.65?(p.x<5.52?(game.loft?'BEDROOM':'DINING ROOM'):(game.loft?'WASHROOM':'STUDY')):'REED HOUSE');
    labelHud('distance',game.loft?'Bedroom left · Bath right':'Dining left · Study right');
    if(!o)labelHud('tip',stairs?'North ↑ upstairs   ·   South ↓ downstairs':game.loft?(p.z< -4.6?'Stairs past the bath ↗':'Through the washroom ↗   ·   Window ↙'):'Stairs by the entrance ↘   ·   Exit ↓');
    if(game.time>=expiry)labelHud('notice','');
  }
  labelHud('help',touchMode?'':e?(inAir?'J Plunge   ·   T Tackle   ·   Space Air dodge':
      'U Jump   ·   J Slash   ·   T Heavy   ·   K Guard   ·   Space Dodge   ·   X Stance   ·   Q Tea'):
    Ridge.active(game)?(game.quiet?'E Use / Grapple   ·   Z Fox   ·   I Map   ·   N Sky':'E Use / Grapple   ·   C Sneak   ·   J Strike   ·   I Map   ·   Z Fox'):game.district?'Z Fox   ·   Drag Look   ·   Shift Run   ·   U Jump   ·   E Use   ·   N Sky   ·   G Return   ·   V Valley':'Z Fox   ·   WASD Move   ·   U Jump   ·   E Use   ·   G Reed Moon   ·   Y Camera   ·   V Valley   ·   I Map');
}
// Rolling display cadence, collected in memory only. This does not measure
// physical input-to-photon latency. Menus, tab switches and loads reset it.
const frameSamples=[];
let frameReport=null;
byId('frameCheck').onchange=()=>{frameReport=null;byId('deviceReport').hidden=true};
function monitorFrame(now){
  const out=byId('frameReadout');
  out.hidden=mode!=='run'||!byId('frameCheck').checked;
  if(out.hidden||!last||now<=last){frameSamples.length=0;return}
  frameSamples.push(now-last);
  if(frameSamples.length>120)frameSamples.shift();
  if(frameSamples.length<5){out.textContent='Sampling…';return}
  if(now<(monitorFrame.next||0)&&frameSamples.length!==5)return;
  monitorFrame.next=now+440;
  const ordered=frameSamples.slice().sort((a,b)=>a-b),n=ordered.length;
  const fps=round(n*1000/ordered.reduce((s,v)=>s+v,0));
  const p95=round(ordered[Math.ceil(n*.95)-1]);
  out.textContent=fps+' FPS · p95 '+p95+' ms · '+scene.width+'×'+scene.height;
  if(n>=30){
    const path=thirdPerson.active(game)?thirdPerson.backend(game):'Classic';
    frameReport=path+(game.ink&&thirdPerson.active(game)?' + Ink':'')+' · '+out.textContent+
      ' · '+ordered.filter(x=>x>50).length+'/'+n+' frames over 50 ms';
  }
}
function tick(now){
  monitorFrame(now);
  updateSession();
  let elapsed=last?max(0,(now-last)/1000):0,dt=min(elapsed,.1);last=now;adapt(elapsed);
  if(mode==='run'&&game.postScene)showLetter();
  if(mode==='letter'){
    clock+=dt;
    thirdPerson.draw(ctx,game,clock,dt,byId('still').checked);
    sound.air(game.hero.x,game.hero.z,true,game);
  }
  if(mode==='story')drawStory(dt);
  if(mode==='vista'||mode==='field'&&returnTo==='vista'){
    if(mode==='vista')game.life.elapsed+=dt;
    sound.air(game.hero.x,game.hero.z,true,game);
    if(mode==='field'&&preview)updateStereoCheck();
    if(mode==='vista'){
      if(now>=(tick.meterAt||0)){gardenMeter();tick.meterAt=now+116}
      // An idle backdrop can sleep between frames. Input and audio keep
      // their own clocks and reduced motion draws only when invalidated.
      const still=byId('still').checked;
      if(!tick.vistaAt||!still&&now>=tick.vistaAt){
        vista(ctx,game,still);tick.vistaAt=now+31;
      }
    }
  }else if(mode==='field')sound.air(game.hero.x,game.hero.z,game.listening,game);
  if(mode==='run'||mode==='title'){
    clock+=dt;
    if(mode==='run'){
      advance(now);
      if(game.curtain&&['road','ending'].includes(game.phase)){
        const id=game.curtain;game.curtain=0;
        if(openStory(id)){drawStory(dt);requestAnimationFrame(tick);return}
      }
      if(!game.arena&&!preview&&!trainingOnly&&hud){
        const available=unread(game).length;
        labelHud('storyMenu',game.listening&&!game.life.shared&&game.life.stillTime?
          'Listen '+floor(game.life.stillTime)+'/8':available?'Story · '+available:'Story');
      }
      let p=game.hero,e=game.foes[0],f=1-Math.exp(-dt*11);
      const focusX=e?p.x+clamp((e.x-p.x)*.45,-2.3,2.3):p.x;
      const focusZ=e?(p.z+e.z)/2-1.1:p.z-(game.listening?1.45:2.3);
      cam.x+=(focusX-cam.x)*f;cam.z+=(focusZ-cam.z)*f;cam.raised=((cam.raised||0)+(House.level(game)-(cam.raised||0))*f);
      if(wasCinema!==!!game.finisher)layout();
      if(game.listening!==wasListening){wasListening=game.listening;layout(true)}
      byId('listen').hidden=game.phase!=='road';
      sound.air(p.x,p.z,game.listening,game);
      if(game.phase==='dead'||game.phase==='ending'||trainingOnly&&game.reeds.won){
        mode=game.phase==='dead'?'dead':'won';layout();
      }else if(!game.finisher)updateHud();
    }
    if(mode==='run'&&thirdPerson.active(game)&&!game.finisher)thirdPerson.draw(ctx,game,clock,dt,byId('still').checked);
    else paint(ctx,game,cam,clock,dt,byId('still').checked);
  }
  requestAnimationFrame(tick);
}
fit();layout();
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  landscape();ready=true;byId('ridgeStart').disabled=false;byId('postStart').disabled=false;byId('scriptDuel').disabled=false;byId('visit').disabled=false;byId('prologue').disabled=false;byId('pawtrail').disabled=false;byId('duel').disabled=byId('reed').disabled=false;byId('begin').disabled=byId('quiet').disabled=false;
  byId('train').disabled=byId('garden').disabled=byId('continue').disabled=false;
  byId('status').textContent='Headphones recommended　·　V opens the sound mixer in game';
  tick(performance.now());
}));

// Letters pause the encounter clock. The last page is the commit point.
const postAnswers=['answerOne','answerTwo','answerThree'];
function showLetter(){
  const page=game.postScene;
  mode='letter';layout();
  const end=page.page===page.lines.length-1;
  labelHud('postBy',page.speaker);
  labelHud('postLine',page.lines[page.page]);
  labelHud('postStep',(page.ridge?'CLOUDBREAK   /   ':'THE LAST POST   /   ')+(page.page+1)+' OF '+page.lines.length);
  const labels=end?page.answers:['Continue'];
  postAnswers.forEach((id,i)=>{
    byId(id).hidden=!labels[i];labelHud(id,labels[i]||'');
  });
}
function turnLetter(i){
  const page=game.postScene;
  if(!page||mode!=='letter')return;
  if(i<0)game.postScene=null;
  else if(page.page<page.lines.length-1){
    if(i)return;
    page.page++;
    if(page.ridge&&page.id===0&&page.page===1)sound.cue('hook');
    else if(page.id===0&&page.page===1)sound.cue('twoTaps');
    else if(!page.ridge&&page.id===5&&page.page===2)sound.cue('yip');
    else sound.cue('leafFold');
    showLetter();return;
  }else if(page.answers[i]){
    game.answerPost(i);
    if(game.postScene){showLetter();return}
  }else return;
  mode='run';layout();
  if(game.arena)thirdPerson.reset(game);
}
postAnswers.forEach((id,i)=>byId(id).onclick=()=>turnLetter(i));
byId('foldLetter').onclick=()=>turnLetter(-1);
function postLetterKey(e){
  if(e.repeat)return;
  if(e.code==='Escape')turnLetter(-1);
  if(['Enter','Space','KeyE','Digit1','Digit2','Digit3'].includes(e.code)){
    e.preventDefault();
    if(e.code.startsWith('Digit'))turnLetter(+e.code.slice(-1)-1);
    else if(game.postScene.page<game.postScene.lines.length-1||game.postScene.answers.length===1)turnLetter(0);
    else if(postAnswers.includes(e.target?.id))turnLetter(postAnswers.indexOf(e.target.id));
  }
}
