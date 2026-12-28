"use strict";
const fs=require('fs'),{createCanvas,ImageData}=require('@napi-rs/canvas'),assert=require("node:assert/strict")
const html=fs.readFileSync(process.argv[2] || 'Veil-of-Rain.html','utf8');
const nodes={},listeners={},state={},scene=createCanvas(704,396);
for(const m of html.matchAll(/ id="([^"]+)"/g)){
  assert.ok(!nodes[m[1]], 'Duplicate ID '+m[1]);
  nodes[m[1]]={options:Array.from({length:9},()=>({})), setAttribute(){},selectedIndex:0,style:{},firstElementChild:{style:{}},src:"data:audio/mpeg",play:async()=>{},pause(){},click(){this.onclick()}};
}
scene.setPointerCapture=()=>{};
const simulateTouch=process.argv.includes('--touch');
const actions=[...html.matchAll(/<button ([^>]*data-action="([^"]+)"[^>]*)>/g)].map(m=>{
  const button=nodes[m[1].match(/id="([^"]+)"/)?.[1]]||{style:{}};
  button.dataset={action:m[2]};button.setPointerCapture=()=>{};return button;
});
Object.assign(nodes.pad,{setPointerCapture(){},hasPointerCapture(){return true},
  getBoundingClientRect:()=>({left:0,top:0,width:96,height:96})});
state['veil.bells.valley']=JSON.stringify({quiet:false,cleared:[0]});
nodes.scene=scene;nodes.mapview=createCanvas(500,620);nodes.charms.append=()=>{};nodes.charms.replaceChildren=()=>{};
const param={setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
class AudioContext {
  currentTime=0;sampleRate=48000;
  createGain(){return {connect(t){return t},gain:param,ratio:{},threshold:{},frequency:param,pan:param,Q:param,start(){},stop(){}}}
  createBuffer(){return {getChannelData(){return new Float32Array(22050)}}}
  resume(){return Promise.resolve()}suspend(){}
}
for(let n of ['BufferSource','Oscillator','BiquadFilter','MediaElementSource','StereoPanner','DynamicsCompressor'])AudioContext.prototype['create'+n]=AudioContext.prototype.createGain;
let next;
Object.assign(global,{listeners,confirm:()=>true,AudioContext,ImageData,location:{protocol:'file:'},document:{createElement:tag=>{
  if(tag!=='canvas')return {append(){},setAttribute(){}};
  const canvas=createCanvas(1,1),get=canvas.getContext.bind(canvas);
  canvas.getContext=(k,opts)=>k==='webgl2'?null:get(k,opts);
  return canvas
 },getElementById:k=>nodes[k],querySelectorAll:q=>q==='[data-action]'?actions:[],addEventListener(){}},HTMLElement:class{},innerWidth:simulateTouch?390:1366,innerHeight:simulateTouch?844:768,matchMedia:()=>({matches:simulateTouch}),localStorage:{getItem:k=>state[k],setItem:(k,v)=>state[k]=v},requestAnimationFrame:fn=>next=fn,addEventListener:(k,f)=>listeners[k]=f,assert,nodes,scene,fs});
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n')
new Function('nextFrame',code+`
nextFrame();nextFrame();let now=performance.now();
function play(n=1){for(let i=0;i<n;i++)nextFrame(now+=80)}
function key(code){listeners.keydown({code,timeStamp:now,preventDefault(){}})}
function up(code){listeners.keyup({code,timeStamp:now})}
assert.ok(ready);assert.ok(!game.assist);assert.deepEqual(slots.journey.cleared,[0]);
const campaignBefore=JSON.stringify(slots);
if(process.argv.includes('--motion')){
 assert.ok(touchMode);
 let id=0;
 function tap(action){
   const el=document.querySelectorAll('[data-action]').find(b=>b.dataset.action===action);
   const e={pointerId:++id,timeStamp:now,preventDefault(){}};
   assert.ok(!el.hidden);el.onpointerdown(e);el.onpointerup?.(e);
 }
 function rotate(){[innerWidth,innerHeight]=[innerHeight,innerWidth];listeners.resize();play()}
 nodes.ridgeStart.click();play(2);tap('use');play();
 for(let i=0;i<3;i++)nodes.answerOne.click();
 play();assert.ok(scene.width>=230&&scene.height>490);
 const h=game.hero;
 h.z=-170;
 const p=Ridge.patrol(game);Object.assign(h,{x:p.x,z:p.z+2.1});
 tap('stealth');play(2);assert.ok(game.life.stealth);
 tap('hit');play(3);assert.ok(game.execution);rotate();assert.ok(h.swing);
 tap('hit');tap('jump');play(12);assert.equal(game.ridge.silent,64);
 assert.ok(!game.execution&&!game.arena&&h.ground);
 Object.assign(h,{x:0,z:-194,angle:0});play(2);
 tap('use');play(4);rotate();assert.ok(scene.height>scene.width);
 assert.ok(game.line&&h.y>4);tap('jump');tap('use');play(15);
 assert.ok(!game.line&&h.ground&&h.y===10);assert.equal(Ridge.tile(h.x,h.z),1);
 nodes.pad.onpointerdown({pointerId:++id,clientX:48,clientY:3,preventDefault(){}});play(2);
 assert.ok(h.moving);
 console.log('PASS touch sneak, attack, grapple, rotation during both actions, input recovery');
 return;
}
if(process.argv.includes('--ridge')){
 nodes.ridgeStart.click();play(2);assert.ok(Ridge.active(game));assert.equal(game.nearby(),Ridge.stops[0]);
 key('KeyE');play();assert.equal(mode,'letter');
 for(let i=0;i<3;i++)nodes.answerOne.click();
 play();assert.equal(game.ridge.bits,1);assert.equal(game.target(),Ridge.stops[1]);
 key('KeyI');assert.equal(nodes.maplabel.textContent,'Cloudbreak');
 nodes.closepack.click();play();
 const h=game.hero;
 Object.assign(h,{z:-192,y:4});play(2);
 key('KeyE');play(6);assert.ok(game.line&&h.y>4);
 play(15);assert.equal(Ridge.tile(h.x,h.z),1);assert.ok(!game.line);
 Ridge.place(game,1);play(2);
 key('KeyE');play();for(let i=0;i<3;i++)nodes.answerOne.click();play(2);
 assert.equal(game.arena,Ridge.duels[1]);
 game.phase='dead';play();nodes.resume.click();play();
 assert.equal(game.arena,Ridge.duels[1]);
 key('Escape');nodes.home.click();nodes.continue.click();play();
 assert.ok(Ridge.active(game));key('KeyI');nodes.northTrail.click();play();
 assert.ok(Post.active(game));key('KeyI');nodes.ridgeTrail.click();play();
 assert.ok(Ridge.active(game)&&Ridge.has(game,0));
 key('Escape');nodes.home.click();nodes.quiet.click();play();key('KeyI');nodes.ridgeTrail.click();play();
 assert.ok(game.quiet&&Ridge.active(game));assert.equal(game.ridge.bits,0);
 assert.equal(slots.journey.ridge.bits,1);
 console.log('PASS Cloudbreak scene, map, hook, retry, Continue and save isolation');
 return;
}
if(process.argv.includes('--post')){
 nodes.postStart.click();play(2);assert.ok(Post.active(game));
 assert.equal(game.nearby(),Post.stops[0]);
 key('KeyE');play();assert.equal(mode,'letter');
 nodes.foldLetter.click();assert.ok(!game.post.bits);
 key('KeyE');play();
 for(let i=0;i<4;i++)nodes.answerOne.click();
 play();assert.equal(mode,'run');assert.equal(game.post.bits,1);
 key('KeyI');assert.equal(mode,'pack');assert.equal(nodes.maplabel.textContent,'The Last Post');
 nodes.mapview.onclick({clientX:trailX(-28),clientY:trailZ(-52),currentTarget:{getBoundingClientRect:()=>({left:0,top:0,width:500,height:620})}});
 assert.equal(game.waypoint,Post.stops[1]);nodes.closepack.click();play();
 Post.place(game,1);thirdPerson.reset(game);play(2);
 key('KeyE');play();for(let i=0;i<3;i++)nodes.answerOne.click();play(3);
 assert.equal(game.arena,Post.duels[1]);
 game.phase='dead';play();nodes.resume.click();play();
 assert.equal(game.arena,Post.duels[1]);assert.ok(Post.has(game,0));
 key('Escape');nodes.home.click();nodes.continue.click();play();
 assert.ok(Post.active(game));key('KeyI');nodes.northTrail.click();play();
 assert.equal(game.hero.z,Reed.gatePoint.z);
 key('Escape');nodes.home.click();nodes.quiet.click();play();key('KeyI');nodes.northTrail.click();play();
 assert.ok(game.quiet&&Post.active(game));assert.equal(game.post.bits,0);
 assert.equal(slots.journey.post.bits,1);
 console.log('PASS chapter, letters, trail map, save isolation and Sayo retry');
 return;
}
if(process.argv.includes('--timing')){
  const samples=[];
  for(const hz of [120,60,30,20,10]){
    nodes.train.click();
    const e=game.foes[0],h=game.hero;
    Object.assign(e,{x:h.x,z:h.z-1.82,angle:0,wind:.05,duration:.5,reach:3,arc:1.4,move:'cut',turn:1});
    h.angle=Math.PI;
    const time=now+=2000;
    down('guard',time,7);
    for(let i=1;i<=hz/2;i++)advance(time+1000*i/hz);
    samples.push([hz,game.parries,Math.round(game.time*120),h.riposte.toFixed(4)]);
    title();
  }
  assert.deepEqual(samples.map(s=>s.slice(1)),samples.map(()=>samples[0].slice(1)));
  assert.equal(samples[0][1],1);
  console.log('PASS same parry and counter at 10, 20, 30, 60 and 120 Hz',samples);
  return;
}
if(process.argv.includes('--garden')){
 nodes.garden.click();play(3);
 assert.equal(mode,'vista');assert.equal(game.life.vista,4);
 assert.equal(nodes.vistaName.textContent,'Lotus Drift');
 assert.equal(nodes.sanctuary.hidden,false);
 assert.equal(nodes.signalText.textContent,'Soft ambience');
 key('KeyM');assert.equal(nodes.signalText.textContent,'Play sound');
 nodes.gardenPlay.click();assert.equal(muted,false);
 nodes.gardenLevel.value=0;nodes.gardenLevel.oninput();
 assert.equal(nodes.signalText.textContent,'Play sound');
 nodes.gardenPlay.click();assert.ok(+nodes.master.value>0);
 key('KeyH');assert.equal(hud,false);key('Escape');assert.ok(hud&&mode==='vista');
 for(let i=0;i<6;i++){
   if(game.life.vista>=4){
     const a=scene.toBuffer('image/png');
     scene.onpointerdown({clientX:152,clientY:200});play(4);
     assert.ok(!scene.toBuffer('image/png').equals(a));
   }
   nodes.nextGarden.click();play(2);
   assert.equal(game.life.vista,(5+i)%6);
   assert.equal(nodes.weather.selectedIndex,game.life.weather);
   assert.equal(nodes.vista.selectedIndex,game.life.vista);
   if(!i)assert.equal(nodes.vistaName.textContent,'Snow Lanterns');
 }
 nodes.gardenMix.click();
 nodes.testStereo.click();assert.match(nodes.stereoResult.textContent,/Web Audio/);
 for(const k of ['wind','rain','water']){nodes['mix'+k].value=0;nodes['mix'+k].oninput()}
 nodes.back.click();play(3);
 assert.notEqual(nodes.signalText.textContent,'Play sound');
 key('KeyM');assert.ok(muted);key('KeyM');assert.equal(sound.mix.water,0);
 nodes.ambient.value=0;nodes.ambient.oninput();
 nodes.gardenLevel.value=42;nodes.gardenLevel.oninput();
 assert.ok(+nodes.ambient.value>0);assert.equal(+nodes.master.value,42);
 nodes.gardenMix.click();
 for(const k of soundKeys){nodes['mix'+k].value=0;nodes['mix'+k].oninput()}
 nodes.back.click();play(3);
 assert.equal(nodes.signalText.textContent,'Play sound');
 nodes.gardenPlay.click();assert.ok(sound.mix.water>0);
 nodes.exitGarden.click();
 assert.equal(JSON.stringify(slots),campaignBefore);
 nodes.begin.click();play();assert.ok(game.follow&&game.ink);
 assert.equal(sound.mix.rain,1);
 key('Digit1');key('Escape');nodes.home.click();nodes.begin.click();
 assert.equal(game.ink,null);
 console.log('PASS six wallpapers, motion, audio fallback, silent mix recovery, HUD, save isolation, ink opt-out');
 return;
}
if(process.argv.includes('--ink')){
 nodes.scriptDuel.click();play(2);
 assert.ok(game.ink.lesson&&game.practice&&game.follow);
 key('KeyD');play(5);up('KeyD');assert.ok(game.ink.step);
 key('Digit1');play();assert.equal(game.ink,null);
 key('Digit1');play();assert.ok(game.ink.lesson);
 key('KeyE');play();assert.equal(mode,'title');
 assert.equal(JSON.stringify(slots),campaignBefore);
 assert.ok(nodes.inkMode.checked);
 nodes.begin.click();play();assert.ok(game.follow&&game.ink);
 key('ShiftLeft');key('ShiftRight');up('ShiftLeft');assert.ok(movement().run);up('ShiftRight');
 assert.ok(!movement().run);
 nodes.frameCheck.checked=true;play(42);key('Escape');
 assert.match(nodes.deviceReport.textContent,/Canvas .*Ink.*p95/);
 console.log('PASS ink lesson, campaign isolation, alternate shift keys and frame report');
 return;
}
if(process.argv.includes('--story')){
 nodes.prologue.click();play(2);assert.equal(mode,'story');assert.ok(game.follow);
 const original={x:game.hero.x,z:game.hero.z};
 nodes.sceneNext.click();nodes.sceneNext.click();assert.equal(film.line,1);
 nodes.sceneNext.click();nodes.sceneNext.click();assert.equal(film.line,3);
 nodes.responseB.click();play();nodes.sceneNext.click();nodes.sceneNext.click();play();
 assert.equal(mode,'run');assert.equal(game.life.answers[0],1);
 assert.deepEqual([game.hero.x,game.hero.z],[original.x,original.z]);
 assert.equal(read('journey',{}).life.answers[0],1);
 nodes.storyMenu.click();nodes.chapter0.click();play();nodes.leaveStory.click();
 assert.equal(mode,'field');nodes.back.click();
 game.cleared=[0,2,3,4,1];game.stage=5;game.phase='ending';game.curtain=2;play();
 assert.equal(film.id,2);assert.equal(mode,'story');
 for(let j=0;j<3;j++)key('KeyE');key('Digit1');key('KeyE');key('KeyE');play();
 assert.equal(mode,'won');assert.equal(read('journey',{}).life.answers[2],0);
 nodes.resume.click();Object.assign(game.hero,{x:3,z:2});game.action('use');
 nodes.stay.click();assert.equal(film.id,9);play();
 for(let j=0;j<3;j++)key('KeyE');key('Digit2');for(let j=0;j<3;j++)key('KeyE');
 assert.equal(mode,'field');assert.equal(game.life.answers[9],1);
 nodes.trackReply.click();assert.equal(game.target(),sites[1]);
 Object.assign(game.hero,{x:sites[1].x,z:sites[1].z});game.action('use');
 assert.deepEqual(game.life.replies,[1]);assert.ok(!game.arena);
 key('Escape');nodes.home.click();nodes.continue.click();
 assert.equal(game.life.choice,'stay');assert.equal(game.life.answers[9],1);
 key('KeyV');nodes.styleTab.click();nodes.plus.click();
 assert.equal(game.life.answers[9],-1);assert.equal(game.life.answers[2],-1);
 assert.deepEqual(game.life.replies,[]);assert.equal(game.life.answers[0],1);assert.equal(read('previousJourney',{}).life.answers[9],1);
 key('Escape');nodes.home.click();nodes.quiet.click();nodes.storyMenu.click();
 nodes.showScenes.checked=true;nodes.showScenes.onchange();
 nodes.chapter0.click();assert.equal(film.replay,false);nodes.leaveStory.click();nodes.back.click();
 Object.assign(game.hero,{x:0,z:-13});game.life.solved=[0];game.action('use');play();
 assert.equal(film.id,1);nodes.leaveStory.click();assert.equal(mode,'run');
 assert.equal(game.life.answers[1],-1);assert.equal(read('peaceful',{}).life.scenes,true);
 assert.equal(read('journey',{}).life.answers[0],1);
 console.log('PASS playable prologue, knocks, replay, bell transition, epilogue, persistence and new cycle');
 return;
}
if(touchMode){
 const pointer=id=>({timeStamp:now,pointerId:id,preventDefault(){}});
 const button=k=>document.querySelectorAll('[data-action]').find(b=>b.dataset.action===k);
 nodes.pawtrail.click();play(2);
 assert.ok(game.follow&&game.quiet&&game.life.fox.lead);
 nodes.foxMenu.click();nodes.stayFox.click();play();assert.equal(game.life.fox.mode,'stay');
 nodes.foxMenu.click();nodes.recallFox.click();play();assert.equal(game.life.fox.mode,'follow');
 nodes.pad.onpointerdown({...pointer(1),clientX:90,clientY:48});play(2);
 assert.ok(pad.x>.95&&game.hero.moving);
 nodes.angle.click();assert.equal(pad.id,1);assert.ok(pad.x>.95);
 nodes.angle.click();assert.equal(pad.id,1);
 const echo=button('sense');
 echo.onpointerdown(pointer(10));echo.onpointerdown(pointer(11));
 echo.onpointercancel(pointer(10));assert.ok(movement().sense);
 echo.onlostpointercapture(pointer(11));assert.ok(!movement().sense);
 nodes.pad.onpointerdown({...pointer(55),clientX:0,clientY:48});
 nodes.pad.onpointercancel(pointer(55));assert.ok(pad.x>.95);
 nodes.pad.onlostpointercapture(pointer(1));assert.equal(pad.x,0);
 nodes.frameCheck.checked=true;play(7);assert.match(nodes.frameReadout.textContent,/FPS · p95/);
 key('Escape');nodes.home.click();
 innerWidth=844;innerHeight=390;listeners.resize();
 nodes.train.click();play(2);
 button('jump').onpointerdown(pointer(2));play(2);assert.ok(game.hero.lift>.5);
 button('heavy').onpointerdown(pointer(3));assert.equal(game.hero.airMove,'tackle');play(5);
 const shield=button('guard');
 shield.onpointerdown(pointer(4));shield.onpointerdown(pointer(5));
 shield.onpointercancel(pointer(4));assert.ok(guard.held());
 shield.onpointerup(pointer(5));assert.ok(!guard.held());
 assert.equal(JSON.stringify(slots),campaignBefore);
 console.log('PASS simulated portrait fox orders, stick cancel, diagnostics, rotation, jump tackle, multi-touch guard and saves');
 return;
}
nodes.duel.click();play();assert.ok(game.arena.reed&&game.district);
const pressed={button:0,pointerId:4,pointerType:'mouse',timeStamp:now};
scene.onpointerdown(pressed);assert.ok(game.hero.wind>0);scene.onpointerup(pressed);
game.phase='dead';play();nodes.resume.click();play();assert.equal(game.phase,'fight');
game.reeds.won=true;play();assert.equal(mode,'won');nodes.resume.click();play();
assert.ok(game.arena.reed&&!game.reeds.won);key('Escape');nodes.home.click();
assert.equal(JSON.stringify(slots),campaignBefore);
nodes.train.click();play();assert.ok(game.practice&&game.follow);
assert.equal(nodes.jump.hidden,false);
key('KeyU');play(2);assert.ok(game.hero.lift>.5);
assert.equal(nodes.heavyButton.textContent,'Tackle');
key('KeyT');assert.equal(game.hero.airMove,'tackle');play(4);
assert.equal(game.hero.ground,true);assert.equal(nodes.heavyButton.textContent,'Heavy');
key('KeyE');play();assert.equal(mode,'title');
nodes.garden.click();play();
key('KeyV');nodes.zoom.selectedIndex=1;nodes.zoom.onchange();nodes.stash.click();
nodes.zoom.selectedIndex=2;nodes.zoom.onchange();nodes.recall.click();assert.equal(game.life.zoom,1);
nodes.timer.click();sessionEnd=Date.now()-1;play();assert.equal(read('focusWins',0),1);
nodes.wall.click();assert.ok(!hud);nodes.unhide.click();assert.ok(hud);assert.equal(mode,'vista');
for(let i=0;i<4;i++){
  nodes.valley.click();assert.equal(mode,'field');
  nodes.vista.selectedIndex=i;nodes.vista.onchange();
  nodes.weather.selectedIndex=i+1;nodes.weather.onchange();
  nodes.mixrain.value=32;nodes.mixrain.oninput();assert.equal(sound.mix.rain,.32);
  nodes.view.click();play(2);
}
key('KeyP');assert.equal(mode,'photo');nodes.exitlens.click();nodes.listen.click();play();
assert.equal(mode,'title');assert.equal(slots.peaceful,null);
nodes.begin.click();play();assert.equal(game.stage,1);
const mouse=button=>({pointerType:'mouse',pointerId:5,button,timeStamp:now});
key('KeyK');scene.onpointerdown(mouse(0));scene.onpointerup(mouse(0));
assert.ok(movement().hold);scene.onpointerdown(mouse(2));up('KeyK');
assert.ok(movement().hold);scene.onpointercancel(mouse(2));assert.ok(!movement().hold);
key('KeyI');assert.equal(mode,'pack');nodes.journal.click();assert.equal(mode,'field');
nodes.styleTab.click();nodes.stance.click();assert.equal(game.life.stance,1);nodes.back.click();
function useAt(o){game.hero.x=o.x;game.hero.z=o.z;game.action('use');}
useAt(camps[0]);play();key('KeyV');nodes.denTab.click();
nodes.foxname.value='Hoshi';nodes.foxname.onchange();nodes.bed.selectedIndex=2;nodes.bed.onchange();nodes.pet.click();play();
assert.equal(game.life.name,'Hoshi');assert.equal(game.life.decor[4],2);
key('KeyB');play(2);assert.ok(game.life.sense);up('KeyB');play();assert.ok(!game.life.sense);key('Escape');nodes.home.click();
nodes.quiet.click();play();assert.ok(game.quiet);assert.equal(game.stage,0);
for(let i=0;i<5;i++){
 useAt(sites[i]);for(const j of [[2,0,1],[0,1,2],[0,1,1,2,2,2],[2,1,0,1],[1,0,2],[0,1,2,2],[0,2,1],[0,1,2,1],[1,2,0]][i])useAt(stones[i*3+j]);
 useAt(shrines[i]);assert.equal(game.stage,i+1);play();
}
assert.equal(mode,'won');nodes.resume.click();useAt(camps[0]);
assert.equal(mode,'field');nodes.stay.click();nodes.back.click();
assert.equal(read('peaceful',{}).life.camps.length,4);
assert.deepEqual(read('journey',{}).cleared,[0]);assert.equal(read('journey',{}).life.stance,1);
key('Escape');nodes.home.click();nodes.continue.click();play();assert.ok(game.quiet);
assert.equal(game.life.choice,'stay');
for(const [x,z] of [[41,7],[41,-70],[-41,-70],[-41,7],...sites.map(o=>[o.x,o.z])]){
 game.hero.x=x;game.hero.z=z;cam.x=x;cam.z=z-2.3;play();
}
innerWidth=390;innerHeight=844;listeners.resize();play();
key('KeyR');play();assert.ok(game.listening);key('KeyR');play();
key('Escape');nodes.home.click();nodes.begin.click();
for(let i=1;i<5;i++){
 useAt(shrines[i]);assert.ok(game.foes.length);
 Object.assign(game.foes[0],{hp:1,x:game.hero.x+1.8,z:game.hero.z});
 game.action('hit');for(let n=0;n<320;n++)game.step(STEP);
 play();
}
assert.equal(mode,'won');nodes.resume.click();useAt(camps[0]);nodes.free.click();nodes.back.click();
key('KeyV');nodes.styleTab.click();nodes.rush.click();play();assert.equal(game.life.trial,'rush');
key('Escape');nodes.home.click();nodes.begin.click();
assert.equal(game.life.choice,'free');assert.equal(game.life.trial,'');
key('KeyV');nodes.styleTab.click();nodes.plus.click();play();
assert.equal(game.life.cycle,1);assert.equal(game.stage,0);assert.equal(game.life.choice,'');
assert.equal(read('previousJourney',{}).cleared.length,5);assert.equal(read('peaceful',{}).cleared.length,5);
key('Escape');nodes.home.click();nodes.reed.click();play();
assert.ok(game.district);key('KeyJ');play(3);assert.ok(game.canes.some(b=>b.cut));key('KeyN');play();assert.equal(game.reeds.sky,1);
key('KeyI');assert.equal(mode,'pack');nodes.closepack.click();key('KeyV');nodes.reedHome.click();play();
key('Escape');nodes.home.click();nodes.continue.click();play();assert.ok(game.district);
Object.assign(game.hero,{x:0,z:-18,y:.83});game.action('use');play();
assert.ok(game.arena.reed);game.phase='dead';play();nodes.resume.click();play();
assert.equal(game.phase,'fight');assert.ok(game.arena.reed);assert.ok(game.district);
key('Escape');nodes.home.click();nodes.quiet.click();key('KeyG');play();
assert.ok(game.district&&game.quiet);key('KeyG');play();assert.ok(!game.district);
key('KeyY');play();assert.ok(!game.follow);key('KeyP');nodes.exitlens.click();play();key('KeyY');play();
console.log("PASS integrated camera, photo, district, map, retry, weather, both save slots");
console.log("PASS NG+, both endings and trial isolation");
console.log("PASS offline scripts with simulated DOM and audio, native canvas, four vistas, training, guard, inventory, settings, peaceful ending, portrait and independent saves");
`)(t=>next(t))
