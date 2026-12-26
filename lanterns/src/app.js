'use strict';
const byId=id=>document.getElementById(id);
const scene=byId('scene'),ctx=scene.getContext('2d',{alpha:false});
const keys=new Set(),presses=new Set(),touchMode=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const pad={x:0,z:0};
const cam={x:0,z:0};
let game=journey(),mode='title',hud=true,muted=false,clock=0,last=0,lag=0,drop=0;
let wasListening=false;
let note='',expiry=0,ready=false;
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem('veil.bells.'+key))??fallback}catch{return fallback}
}
function write(key,value){
  try{localStorage.setItem('veil.bells.'+key,JSON.stringify(value));return true}catch{return false}
}
let save=read('save',null);
if(save&&![1,2].includes(save.stage))save=null;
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
  scene.height=round(clamp(705/ratio,352,664));
  scene.width=round(clamp(scene.height*ratio,286,1000));
  if(mode==='title'){
    cam.x=ratio<1?0:-scene.width*.183/P;
    cam.z=ratio<1?5.6:-1.45;
  }
}
function resetKeys(){keys.clear();presses.clear();pad.x=pad.z=0;byId('pad').firstElementChild.style.transform=''}
function layout(keepInput=false){
  if(!keepInput)resetKeys();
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
  if(save)byId('continue').textContent='Continue · '+shrines[save.stage].name;
  byId('help').textContent=touchMode?'':game.quiet?'WASD   Move　 ·　 E   Ring　 ·　 R   Listen　 ·　 H   Hide HUD　 ·　 Esc   Pause':'WASD   Move　 ·　 J   Slash　 ·　 Space   Dodge　 ·　 K   Parry　 ·　 R   Listen　 ·　 E   Ring　 ·　 Esc   Pause';
  for(let b of document.querySelectorAll('[data-action]'))
    b.hidden=game.quiet&&['guard','hit'].includes(b.dataset.action);
  const end=mode==='won'||mode==='dead';
  byId('options').hidden=end;byId('result').hidden=!end;
  byId('home').hidden=mode==='guide';
  byId('heading').textContent={pause:'Shelter',guide:'How to play',dead:'Lost in the rain',won:'The veil lifts'}[mode]||'';
  byId('resume').textContent={pause:'Resume',guide:'Back',won:'Walk again',dead:'Return to checkpoint'}[mode]||'';
  if(end){
    byId('result').textContent=mode==='won'?shrines[2].line+' '+(game.quiet?'All three bells are awake.':game.kills+' spirits freed · '+game.parries+' perfect parries.'):'The last bell still remembers you. Return with full health.';
  }
  last=0;lag=0;
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function eventCue(type,x,z,n){
  sound.cue(type,x-game.hero.x);burst(type,x,z);
  if(type==='clear'){
    note=shrines[n-1].line;expiry=game.time+2.8;
    if(n<3){
      save={stage:n,quiet:game.quiet};
      if(!write('save',save))note='Checkpoint held for this session.';
    }else if(save?.quiet===game.quiet){save=null;write('save',null)}
  }
  if(type==='parry'){note='Perfect parry';expiry=game.time+.78}
}
function launch(quiet,stage=0){
  if(!ready)return;
  sound.start();wasListening=false;game=journey(quiet,stage,eventCue);particles.length=0;
  cam.x=0;cam.z=game.hero.z-2.7;hud=true;mode='run';
  expiry=game.time+3.6;note=quiet?'Take your time. No spirits will attack.':'Follow the stone path north.';
  layout();
}
function title(){
  mode='title';particles.length=0;game=journey();fit();layout();sound.air(0,3);
}
function toggle(){
  switch(mode){
    case 'run':mode='pause';break;
    case 'pause':mode='run';sound.start();break;
    case 'guide':title();return;
    case 'dead':launch(game.quiet,game.stage);return;
    case 'won':launch(game.quiet);return;
    default:return;
  }
  layout();
}
byId('begin').onclick=()=>launch(false);
byId('quiet').onclick=()=>launch(true);
byId('continue').onclick=()=>launch(save.quiet,save.stage);
byId('guide').onclick=()=>{sound.start();mode='guide';layout()};
byId('resume').onclick=byId('pause').onclick=toggle;
byId('home').onclick=title;
byId('listen').onclick=()=>presses.add('listen');
byId('mute').onclick=()=>{muted=!muted;sync()};
const map={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowDown:'down',
  ArrowLeft:'left',ArrowRight:'right',Space:'dodge',KeyJ:'hit',KeyK:'guard',KeyE:'use',KeyR:'listen'};
function down(key){keys.add(key);presses.add(key)}
addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!e.repeat){if(['guide','run','pause'].includes(mode))toggle();return}
  if(mode!=='run'||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='KeyH'&&!e.repeat){hud=!hud;layout()}
  if(e.code==='KeyM'&&!e.repeat)byId('mute').click();
  if(map[e.code]){e.preventDefault();if(!e.repeat)down(map[e.code])}
});
addEventListener('keyup',e=>keys.delete(map[e.code]));
scene.oncontextmenu=e=>e.preventDefault();
scene.onpointerdown=e=>{
  if(mode==='run'&&e.pointerType==='mouse'){
    scene.setPointerCapture(e.pointerId);down(e.button===2?'guard':'hit');
  }
};
scene.onpointerup=scene.onpointercancel=e=>keys.delete(e.button===2?'guard':'hit');
for(let b of document.querySelectorAll('[data-action]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(b.dataset.action)};
  b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.action);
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
  const p=game.hero,b=shrines[min(2,game.stage)],d=hypot(p.x,p.z-b.z);
  const fight=game.phase==='fight';
  byId('hp').style.width=p.hp+'%';
  byId('roll').style.opacity=p.rest?.35:1;
  byId('parry').style.opacity=p.guardWait?.35:1;
  byId('count').textContent=game.stage+' / 3  ·  BELLS';
  byId('place').textContent=fight&&game.stage===2?'The Bell Warden':b.name;
  byId('distance').textContent=fight?'Free the spirits':game.stage===3?'Journey complete':d>3.15?(p.z-b.z<3?(p.x>0?'← West':'East →'):'↑ North')+' · '+Math.ceil(d)+' m':'Ring the bell';
  const near=!fight&&d<=3.15&&game.stage<3;
  byId('tip').textContent=near?(touchMode?'Tap Bell':'E　·　Ring bell'):'';
  byId('notice').textContent=near?'':game.time<expiry?note:fight&&game.stage===0?'Parry as the arcs meet, then strike.':'';
}
function tick(now){
  let dt=last?min(.1,(now-last)/1000):0;last=now;
  if(mode==='run'||mode==='title'){
    clock+=dt;
    if(game.listening&&clock>drop&&game.hero.z< -33)
      sound.cue('bamboo',rand(-4,4));
    if(clock>drop){sound.cue('drop',rand(-1,1));drop=clock+rand(1.25,4.6)}
    if(mode==='run'){
      lag+=dt;
      while(lag>=1/60){
        game.step(1/60,{x:keys.has('right')-keys.has('left')+pad.x,z:keys.has('down')-keys.has('up')+pad.z,
          hit:keys.has('hit')||presses.has('hit'),dodge:presses.has('dodge'),guard:presses.has('guard'),use:presses.has('use'),listen:presses.has('listen')});
        presses.clear();lag-=1/60;
      }
      let p=game.hero,f=1-Math.exp(-dt*8);
      cam.x+=(p.x*.73-cam.x)*f;
      let focus=game.phase==='fight'?(shrines[game.stage].z+3.6)*.55+p.z*.45:p.z-(game.listening?1.45:2.7);
      cam.z+=(focus-cam.z)*f;
      if(game.listening!==wasListening){wasListening=game.listening;layout(true)}
      byId('listen').hidden=game.phase!=='road';
      sound.air(p.x,p.z,game.listening);updateHud();
      if(game.phase==='dead'||game.phase==='won'){mode=game.phase;layout()}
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
