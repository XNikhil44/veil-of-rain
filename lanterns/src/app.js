'use strict';
const byId=id=>document.getElementById(id);
const scene=byId('scene'),ctx=scene.getContext('2d',{alpha:false});
const keys=new Set(),touchMode=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const pad={x:0,z:0};
const cam={x:0,z:0};
let game=journey(),mode='title',hud=true,muted=false,clock=0,last=0,lag=0,drop=0,simLast=0;
let wasListening=false;
let note='',expiry=0,ready=false;
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem('veil.bells.'+key))??fallback}catch{return fallback}
}
function write(key,value){
  try{localStorage.setItem('veil.bells.'+key,JSON.stringify(value));return true}catch{return false}
}
let save=read('valley',null);
if(save&&!Array.isArray(save.cleared))save=null;
const settings=read('levels',[75,80,64,false,false]);
['master','ambient','effects'].forEach((id,i)=>{
  byId(id).value=settings[i];
  byId(id).oninput=sync;
});
byId('still').checked=settings[3];byId('still').onchange=sync;muted=settings[4];
function sync(){
  const v=['master','ambient','effects'].map(id=>+byId(id).value);
  write('levels',[...v,byId('still').checked,muted]);
  sound.levels(v[0]/100,v[1]/100,v[2]/100,muted);
  byId('mute').textContent=muted?'Sound off':'Sound on';
}
sync();
function fit(){
  const ratio=innerWidth/innerHeight;
  const duel=mode!=='title'&&game.phase==='fight';
  scene.height=round(clamp((duel?560:705)/ratio,duel?315:352,664));
  scene.width=round(clamp(scene.height*ratio,320,1000));
  if(mode==='title'){
    cam.x=ratio<1?0:-scene.width*.183/P;
    cam.z=ratio<1?5.6:-1.45;
  }
}
function resetKeys(){keys.clear();pad.x=pad.z=0;byId('pad').firstElementChild.style.transform=''}
function layout(keepInput=false){
  if(!keepInput)resetKeys();
  byId('pack').hidden=mode!=='pack';
  byId('bag').hidden=game.listening;
  byId('title').hidden=mode!=='title';
  byId('menu').hidden=!['pause','guide','dead','won'].includes(mode);
  byId('hud').hidden=mode!=='run'||!hud||game.listening;
  byId('listen').hidden=game.phase!=='road';
  byId('listen').textContent=game.listening?'Stand':'Listen';
  byId('mute').hidden=game.listening;
  byId('tools').hidden=mode!=='run'||(!hud&&!touchMode);
  byId('touch').hidden=!touchMode||mode!=='run'||game.listening;
  byId('health').hidden=game.quiet;
  byId('continue').hidden=!save;
  if(save)byId('continue').textContent='Continue · '+save.cleared.length+' / 5 bells';
  byId('help').textContent=touchMode?'':game.quiet?'WASD Move　·　E Use　·　R Listen　·　I Map　·　H Hide HUD　·　Esc Pause':
    'WASD Move　·　J Slash　·　K Parry　·　Space Dodge　·　Q Tea　·　E Use　·　R Listen　·　I Map';
  for(let b of document.querySelectorAll('[data-action]'))
    b.hidden=game.quiet&&['guard','hit','heal'].includes(b.dataset.action);
  const end=mode==='won'||mode==='dead';
  byId('options').hidden=end;byId('result').hidden=!end;
  byId('home').hidden=mode==='guide';
  byId('heading').textContent={pause:'Shelter',guide:'How to play',dead:'Lost in the rain',won:'The veil lifts'}[mode]||'';
  byId('resume').textContent={pause:'Resume',guide:'Back',won:'Keep exploring',dead:'Retry duel'}[mode]||'';
  if(end){
    byId('result').textContent=mode==='won'?'All five bells carry across the valley. '+(game.quiet?'Stay as long as you like.':game.parries+' parries. Return to any bell for a rematch.'):'The bell is still calling. Retry the duel with full health.';
  }
  last=0;lag=0;simLast=0;
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function message(text,seconds=2.4){note=text;expiry=game.time+seconds}
function eventCue(type,x,z,n){
  sound.cue(type,x-game.hero.x);
  burst(type,x,z,type==='parry'?n:null);
  if(type==='engage'){
    fit();
    message(game.practice?'Tap parry as the arc turns cyan. E to leave.':'',1.9);
  }
  if(type==='clear'){fit();message(shrines[n].line)}
  if(type==='practiceEnd'){fit();message('Training complete')}
  if(type==='parry')message('Perfect parry  ·  Strike now',.69);
  if(type==='found')message(charms[n].name+'  ·  '+(game.equipped===n?'Equipped':'Added to pack'));
  if(type==='spring')message('Health and tea restored');
  if(type==='wound')expiry=0;
  if(['save','clear','found','spring'].includes(type)){
    save=game.save();
    if(!write('valley',save))message('Checkpoint held for this session');
  }
}
function launch(quiet,saved=null,training=false){
  if(!ready)return;
  sound.start();wasListening=false;game=journey(quiet,saved,eventCue);particles.length=0;
  hud=true;mode='run';
  if(training){game.hero.x=dojo.x;game.hero.z=dojo.z;game.action('use')}
  else message(quiet?'Walk freely. R to sit and listen.':'Find a bell or open the map to choose a path.',3.3);
  fit();cam.x=game.hero.x;cam.z=game.hero.z-2.2;layout();
}
function title(){
  mode='title';particles.length=0;game=journey();fit();layout();sound.air(0,3);
}
function toggle(){
  switch(mode){
    case 'run':mode='pause';break;
    case 'pause':mode='run';sound.start();break;
    case 'guide':title();return;
    case 'dead':{
      const b=game.arena,s=game.save();
      launch(false,s);game.hero.x=b.x;game.hero.z=b.z+2;
      cam.x=b.x;cam.z=b.z+3;game.action('use');return;
    }
    case 'won':game.phase='road';mode='run';sound.start();break;
    default:return;
  }
  layout();
}
byId('begin').onclick=()=>launch(false);
byId('quiet').onclick=()=>launch(true);
byId('train').onclick=()=>launch(false,null,true);
byId('continue').onclick=()=>launch(save.quiet,save);
byId('guide').onclick=()=>{sound.start();mode='guide';layout()};
byId('resume').onclick=byId('pause').onclick=toggle;
byId('home').onclick=title;
byId('listen').onclick=()=>down('listen',performance.now());
byId('mute').onclick=()=>{muted=!muted;sync()};
const map={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowDown:'down',
  ArrowLeft:'left',ArrowRight:'right',Space:'dodge',KeyJ:'hit',KeyK:'guard',KeyE:'use',KeyR:'listen',KeyQ:'heal'};
function movement(){
  return {x:keys.has('right')-keys.has('left')+pad.x,z:keys.has('down')-keys.has('up')+pad.z};
}
// Apply input on arrival. A slow display frame cannot move a late parry
// backwards across the impact, or silently discard a tap between frames.
function advance(now){
  if(!Number.isFinite(now)||now>1e12)now=performance.now();
  if(!simLast)simLast=now;
  if(now<=simLast)return;
  lag+=min(.125,(now-simLast)/1000);simLast=now;
  const v=movement();
  while(lag>=STEP){game.step(STEP,v);lag-=STEP}
}
function down(key,time){
  if(mode!=='run')return;
  advance(time);
  if(['up','down','left','right'].includes(key))keys.add(key);
  else game.action(key,movement());
}
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if((e.code==='KeyI'||e.code==='Tab')&&['run','pack'].includes(mode)){
    e.preventDefault();if(!e.repeat)openPack();return;
  }
  if(e.code==='Escape'&&!e.repeat){
    if(mode==='pack')openPack();
    else if(['guide','run','pause'].includes(mode))toggle();
    return;
  }
  if(mode!=='run')return;
  if(e.code==='KeyH'&&!e.repeat){hud=!hud;layout()}
  if(e.code==='KeyM'&&!e.repeat)byId('mute').click();
  if(map[e.code]){e.preventDefault();if(!e.repeat)down(map[e.code],e.timeStamp)}
});
addEventListener('keyup',e=>{
  if(mode==='run')advance(e.timeStamp);
  keys.delete(map[e.code]);
});
scene.oncontextmenu=e=>e.preventDefault();
scene.onpointerdown=e=>{
  if(mode==='run'&&e.pointerType==='mouse'&&[0,2].includes(e.button))
    down(e.button===2?'guard':'hit',e.timeStamp);
};
for(let b of document.querySelectorAll('[data-action]')){
  b.onpointerdown=e=>{e.preventDefault();down(b.dataset.action,e.timeStamp)};
}
const joystick=byId('pad');
joystick.onpointerdown=e=>{joystick.setPointerCapture(e.pointerId);joystick.onpointermove(e)};
joystick.onpointermove=e=>{
  if(!joystick.hasPointerCapture(e.pointerId))return;
  const r=joystick.getBoundingClientRect();
  let x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2,k=max(36,hypot(x,z));
  pad.x=x/k;pad.z=z/k;
  joystick.firstElementChild.style.transform='translate('+36*pad.x+'px,'+36*pad.z+'px)';
};
joystick.onpointerup=joystick.onpointercancel=()=>{pad.x=pad.z=0;joystick.firstElementChild.style.transform=''};
addEventListener('resize',fit);
addEventListener('blur',()=>{if(mode==='run')toggle();resetKeys()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(mode==='run')toggle();
    sound.stop();
  }else if(mode!=='title'&&mode!=='pause')sound.start();
});
function updateHud(){
  const p=game.hero,e=game.foes[0],b=game.target(),o=game.nearby();
  byId('hp').style.width=p.hp+'%';byId('energy').style.width=p.energy+'%';
  byId('roll').style.opacity=p.rest?.35:1;byId('parry').style.opacity=p.guardWait?.35:1;
  byId('tea').textContent='Tea × '+game.tea;
  byId('count').textContent=game.practice?'Practice  ·  '+game.parries+' parries':game.stage+' / 5  ·  BELLS';
  byId('place').textContent=e?b.boss:b?.name||'Valley at peace';
  byId('bossbar').hidden=!e||game.practice;
  byId('interact').textContent=game.practice?'Leave':'Use';
  let line='';
  if(e){
    byId('bosslife').style.width=100*max(0,e.hp/e.maxHp)+'%';
    if(e.wind)line=e.move==='quake'?'Shockwave  ·  Dodge':e.wind<=PARRY+(game.equipped===1?.035:0)?'Parry now':e.move+'  ·  Watch the arc';
    else line=game.practice?'E to leave   ·   No damage':p.riposte?'Counter now':'';
  }else if(b){
    const turn=nextTurn(p,b);
    const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(round(atan2(turn.x-p.x,p.z-turn.z)*4/PI)+8)%8];
    line=arrow+'  '+Math.ceil(dist(p,b))+' m'+(turn!==b?'   ·   via bridge':'');
  }
  byId('distance').textContent=line;
  const label=o===dojo?'Practise parries':charms.includes(o)?'Take '+o.name:springs.includes(o)?'Rest at spring':
    game.cleared.includes(shrines.indexOf(o))&&!game.quiet?'Rematch':'Ring bell';
  const near=!e&&o;
  byId('tip').textContent=near?(touchMode?'Use':'E')+'　·　'+label:'';
  byId('notice').textContent=near?'':game.time<expiry?note:'';
}
function tick(now){
  let dt=last?clamp((now-last)/1000,0,.1):0;last=now;
  if(mode==='run'||mode==='title'){
    clock+=dt;
    if(clock>drop){
      if(game.listening&&abs(game.hero.z+40)<10)sound.cue('bamboo',rand(-4,4));
      sound.cue('drop',rand(-1,1));drop=clock+rand(1.7,5.4);
    }
    if(mode==='run'){
      advance(now);
      let p=game.hero,e=game.foes[0],f=1-Math.exp(-dt*11);
      const focusX=e?p.x+clamp((e.x-p.x)*.45,-2.3,2.3):p.x;
      const focusZ=e?(p.z+e.z)/2-1.1:p.z-(game.listening?1.45:2.3);
      cam.x+=(focusX-cam.x)*f;cam.z+=(focusZ-cam.z)*f;
      if(game.listening!==wasListening){wasListening=game.listening;layout(true)}
      byId('listen').hidden=game.phase!=='road';
      sound.air(p.x,p.z,game.listening);
      if(game.phase==='dead'||game.phase==='ending'){
        mode=game.phase==='ending'?'won':'dead';layout();
      }else updateHud();
    }
    paint(ctx,game,cam,clock,dt,byId('still').checked);
  }
  requestAnimationFrame(tick);
}
fit();layout();
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  landscape();ready=true;byId('begin').disabled=byId('quiet').disabled=false;
  byId('status').textContent='Headphones recommended';
  tick(performance.now());
}));
