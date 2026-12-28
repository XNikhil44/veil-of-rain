// Staging uses a disposable valley. Reading, pausing or replaying a scene
// never advances the traveller's position, weather, cooldowns or combat RNG.
let film=null;
function showStoryShelf(safe){
  const r=game.life,count=r.answers.filter(v=>v>=0).length;
  byId('storyStatus').textContent=count+' / 10 memories　 ·　 '+(game.quiet?'Peaceful walk':'Journey');
  byId('storyHelp').textContent=!safe?'Return to the road to read these memories.':
    answered(r,6)&&!game.quiet?'Shared breath · One manual parry refreshes recovering arts each duel. Excludes practice and trials.':
    'Your answers stay with this journey. Revisit the keepers to hear what changed.';
  const person=nextReply();
  byId('trackReply').hidden=!safe||game.district||!person;
  if(person)byId('trackReply').textContent='Follow the compass to '+person.npc+' · '+person.name+'  →';
  byId('lettersHome').textContent=r.replies.length+' / 5 letters home'+r.replies.map(i=>'\n'+sites[i].npc+'  ·  '+afterword(r,i)).join('');
  byId('showScenes').checked=r.scenes;byId('showScenes').disabled=!safe;
  byId('sharedPages').hidden=!safe;
  const order=[0,...game.cleared.map(i=>i+1),...[1,2,3,4,5].filter(i=>!game.cleared.includes(i-1)),6,7,8,9];
  for(let i=0;i<titles.length;i++){
    const btn=byId('chapter'+i),seen=answered(r,i);
    btn.disabled=!safe||!canRead(game,i);
    btn.style.order=order.indexOf(i);
    btn.textContent=(seen?'◆  ':canRead(game,i)?'✦  ':'◇  ')+titles[i]+'\n'+
      (seen?replies[i][r.answers[i]]+'  ·  Replay':storyHint(game,i));
    btn.setAttribute('data-read',String(seen));
  }
}
function nextReply(){
  return closest(game.hero,sites.filter(o=>hasReply(game.life,o.i)));
}
byId('trackReply').onclick=()=>{
  const person=nextReply();
  if(!person||game.district||game.arena)return;
  if(game.life.fox.lead)stopOuting(game);
  game.waypoint=person;closeField();message('A letter from '+person.npc+' · '+person.name);
};
byId('showScenes').onchange=()=>{game.life.scenes=byId('showScenes').checked;checkpoint()};
byId('storyMenu').onclick=()=>openField(1);
byId('sharedPages').onclick=()=>{section=1;showBook();byId('field').scrollTop=0};
titles.forEach((_,i)=>byId('chapter'+i).onclick=()=>openStory(i));
byId('prologue').onclick=()=>{
  launch(false,slots.journey);game.follow=true;game.life.scenes=true;thirdPerson.reset(game);
  fit();layout();
  const pending=unread(game);
  if(pending.length)openStory(pending[0]);
  else openField(1);
};
function openStory(id){
  if(!['run','field'].includes(mode)||game.arena||trainingOnly||preview||
      !['road','ending'].includes(game.phase)||!canRead(game,id))return false;
  const r=game.life,copy=game.save();
  const atBell=id>0&&id<6,site=atBell?shrines[id-1]:null;
  copy.checkpoint=site?{x:site.x,z:site.z+3.6}:{x:0,z:3.25};
  const stage=journey(true,copy),f=stage.life.fox,h=stage.hero;
  stage.follow=true;
  stage.film={push:0};
  stage.life.weather=[1,4,1,3,1,5,1,4,1,game.life.choice==='free'?5:4][id];
  stage.life.light=[3,3,4,1,3,3,4,2,3,1][id];
  stage.life.elapsed=0;
  Object.assign(f,beside(h,.34,.87),{sit:1,angle:PI+.37+h.angle});
  const replay=answered(r,id);
  film={id,stage,replay,line:0,pick:r.answers[id],age:0,stroke:0,call:0,
    restore:mode,view:{...thirdPerson.lens},ended:game.phase==='ending'};
  mode='story';fit();layout();showLine();
  return true;
}
function showLine(){
  const {id,line,pick,replay}=film,rows=telling(game,id,pick);
  const [speaker,text,cue]=rows[line];
  const choice=line===3&&!replay;
  const nth=id>0&&id<6?game.cleared.indexOf(id-1)+1:0;
  byId('chapterNo').textContent=(replay?'Replay  /  ':'')+(nth?'Bell '+nth+'  /  '+voices[id-1]:
    !id?'Prologue  /  Reed House':id===9?'Epilogue  /  '+(game.life.choice==='free'?'The open road':'The hearth'):'Shared memory  /  '+game.life.name);
  byId('sceneTitle').textContent=titles[id];
  byId('speaker').textContent=speaker;
  byId('passage').textContent=text;
  byId('stitches').textContent=rows.map((_,i)=>line===i?'◆':'◇').join('  ');
  byId('responses').hidden=!choice;
  byId('responseA').textContent=replies[id][0];
  byId('responseB').textContent=replies[id][1];
  const next=byId('sceneNext');
  next.hidden=choice;
  const knock=!replay&&((id===0&&line===1)||(id===9&&line===4&&pick===0));
  next.textContent=knock?(film.call?'Knock again':'Knock back'):line===rows.length-1?
    (replay?'Close memory':id===0?'Begin the walk':id===9?'Return home':'Keep this memory'):
    replay&&line===3?replies[id][pick]+'  →':'Continue　→';
  byId('leaveStory').textContent=(replay?'Close':'Later')+'　×';
  byId('soundAgain').onclick=()=>sound.cue(cue,.36);
  film.age=0;film.cue=cue;film.knock=knock;
  if(!byId('still').checked)byId('passage').animate?.([{opacity:.33},{opacity:1}],{duration:310});
  sound.cue(cue,.36);
}
function turnStory(answer){
  if(!film||mode!=='story')return;
  const {id,line,replay}=film;
  if(line===3&&!replay){
    if(![0,1].includes(answer))return;
    film.pick=answer;
    film.stage.life.answers[id]=answer;
  }else if(answer!==undefined)return;
  if(film.knock){
    sound.cue('woodTap',-.56);
    if(!film.call++){
      byId('sceneNext').textContent='Knock again';return;
    }
  }
  if(line+1===telling(game,id,film.pick).length){closeStory(true);return}
  film.line++;showLine();
}
function closeStory(finished){
  if(!film)return;
  const {id,pick,ended,restore,view}=film;
  const kept=finished&&recordAnswer(game,id,pick);
  if(kept){
    checkpoint();
    sound.cue(id===6?'breathPair':'paper');
    message(id===0?'Follow the compass to your first bell. Story opens your memories.':
      titles[id]+'  ·  '+(id>=6&&id<=8?'Bond '+game.life.bond+'/6':'Saved to Chronicle'),4);
  }
  film=null;
  mode=ended?'won':restore;
  if(mode==='field')showBook();
  thirdPerson.reset(game);Object.assign(thirdPerson.lens,view);
  fit();layout();
}
byId('responseA').onclick=()=>turnStory(0);
byId('responseB').onclick=()=>turnStory(1);
byId('sceneNext').onclick=()=>turnStory();
byId('leaveStory').onclick=()=>closeStory(false);
function storyKey(e){
  if(e.code==='Escape')closeStory(false);
  else if(e.code==='Digit1'||e.code==='Digit2')turnStory(e.code==='Digit1'?0:1);
  else if(['KeyE','Space','Enter'].includes(e.code)){
    if(e.target?.tagName==='BUTTON'&&e.code!=='KeyE')return;
    e.preventDefault();turnStory();
  }
}
function drawStory(dt){
  const {stage:s,line,id}=film,h=s.hero,r=s.life,f=r.fox,still=byId('still').checked;
  film.age+=dt;s.time+=dt;r.elapsed+=dt;
  const t=s.time,trust=line>=4||id===6;
  s.film.portrait=innerWidth/innerHeight<.87;
  Object.assign(s.film,{id,line,pick:film.pick,still,age:film.age});
  s.film.push+=(ease(line/5)-s.film.push)*(1-Math.exp(-dt*1.3));
  const blend=1-Math.exp(-dt*4.2);
  const approach=trust?.85:line===0?1.49:1.08;
  const dest=beside(h,.34,approach);
  f.speed=min(3,dist(f,dest)*5);f.walk+=f.speed*dt*5;
  f.x+=(dest.x-f.x)*blend;f.z+=(dest.z-f.z)*blend;
  f.sit+=((f.speed<.4?1:0)-f.sit)*blend;
  f.head=.18*sin(t*1.1);f.happy+=((trust?1:0)-f.happy)*blend;
  advanceTail(f,dt);
  f.ears+=(((line===2||film.call) ? .87 : -.14)-f.ears)*blend;
  f.nose+=((line===1?.51:0)-f.nose)*blend;
  film.stroke=min(trust?.49:.18,film.stroke+dt*(trust?.33:.22));
  const u=trust?min(.49,film.stroke):min(.18,film.stroke);
  f.contact=ease((u-.18)/.25);
  h.affection={u:u+(trust?.078*ease((u-.18)/.24)*sin(t*2):0),fox:f,feed:false,y:height(f.z)};
  if(id===6)r.light=line>=4&&film.pick===0?1:4;
  if(id===7)f.toy={carried:true,age:1.1,x:f.x,z:f.z,start:f};
  if(id===9&&line>=5)r.weather=4;
  sound.air(h.x,h.z,true,s);
  thirdPerson.draw(ctx,s,clock,dt,still);
}
