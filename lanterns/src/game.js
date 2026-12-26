// Simulation time is independent of display refresh. Buttons are edge-triggered.
// Advance to each input timestamp before applying it, even between render frames.
const STEP=1/120, PARRY=.15, BUFFER=.125;
const attacks={
  quick:{wind:.48,recovery:.33,reach:2.58,damage:14,arc:1.45},
  cut:{wind:.71,recovery:.57,reach:2.82,damage:23,arc:1.63},
  rush:{wind:.83,recovery:.75,reach:3.2,damage:25,arc:.95},
  sweep:{wind:.91,recovery:.69,reach:3.46,damage:25,arc:PI},
  heavy:{wind:1.13,recovery:.83,reach:3.14,damage:36,arc:1.32},
  quake:{wind:1.04,recovery:.96,reach:3.8,damage:29,arc:PI}
};
const facing=(p,q)=>atan2(q.x-p.x,q.z-p.z);
function clampWorld(p,arena){
  const x=p.x,z=p.z;
  p.x=clamp(x,bounds.left,bounds.right);p.z=clamp(z,bounds.north,bounds.south);
  if(arena){
    p.x=clamp(p.x,arena.x-5.25,arena.x+5.25);
    p.z=clamp(p.z,arena.z+.98,arena.z+9.65);
    return;
  }
  for(let b of bridges){
    if(abs(p.z-b)>=4.03)continue;
    let center=round(x/18)*18;
    if(abs(x-center)>1.54&&abs(p.prevZ-b)>=4.03)p.z=b+Math.sign(p.prevZ-b)*4.04;
    else p.x=clamp(x,center-1.54,center+1.54);
  }
  function repel(u,v,r){
    let d=hypot(p.x-u,p.z-v);
    if(d<r){
      let a=atan2(p.x-u,p.z-v);p.x=u+sin(a)*r;p.z=v+cos(a)*r;
    }
  }
  for(let b of shrines)repel(b.x,b.z,1.17);
  for(let [u,v] of woods)repel(u,v,.55);
  for(let v of [-3.5,-33,-59])for(let u of [-2.25,2.25])repel(u,v,.62);
}
function journey(quiet=false,saved=null,emit=()=>{}){
  const origin=saved?.checkpoint||{x:0,z:3.25};
  const h={x:origin.x,z:origin.z,angle:PI,hp:100,energy:100,walk:0,moving:false,
    combo:0,chain:0,swing:0,wind:0,cool:0,guard:0,guardWait:0,rest:0,inv:0,
    dash:0,hurt:0,delay:0,heal:0,stun:0,riposte:0,clash:0,focus:false};
  const state={hero:h,quiet,foes:[],phase:'road',time:0,stage:0,parries:saved?.parries||0,
    listening:false,checkpoint:{...origin},cleared:[...(saved?.cleared||[])],
    owned:[...(saved?.owned||[])],equipped:saved?.equipped??-1,tea:saved?.tea??3,
    arena:null,practice:false,freeze:0,contact:null,waypoint:null};
  state.stage=state.cleared.length;
  const queue={};
  function save(){
    return {quiet,checkpoint:{...state.checkpoint},cleared:[...state.cleared],
      owned:[...state.owned],equipped:state.equipped,tea:state.tea,parries:state.parries};
  }
  function equip(index){
    if(state.arena)return false;
    if(index!==-1&&!state.owned.includes(index))return false;
    state.equipped=index;emit('save',h.x,h.z);return true;
  }
  function move(p,a,v){
    p.prevZ=p.z;p.x+=sin(a)*v;p.z+=cos(a)*v;
    clampWorld(p,state.arena);
  }
  function target(){
    if(state.arena)return state.arena;
    if(state.waypoint)return state.waypoint;
    return closest(h,shrines.filter((b,i)=>!state.cleared.includes(i)));
  }
  function nearby(){
    if(state.phase!=='road')return state.practice?dojo:null;
    const candidates=points.filter(o=>{
      if(o===dojo&&quiet)return false;
      if(charms.includes(o)&&state.owned.includes(charms.indexOf(o)))return false;
      return dist(h,o)<(shrines.includes(o)?3.1:2.25);
    });
    return closest(h,candidates);
  }
  function resetAction(){
    for(let k of ['guard','guardWait','dash','swing','wind','cool','chain','riposte','stun','clash','hurt','heal','inv','rest'])h[k]=0;
    for(let k of Object.keys(queue))delete queue[k];
    h.energy=100;state.contact=null;state.freeze=0;
  }
  function finish(){
    const b=state.arena,i=shrines.indexOf(b);
    const fresh=i>=0&&!state.cleared.includes(i);
    if(fresh)state.cleared.push(i);
    state.foes=[];state.phase='road';state.arena=null;state.practice=false;
    resetAction();h.hp=100;
    if(i===-1){emit('practiceEnd',h.x,h.z);return}
    state.stage=state.cleared.length;
    state.tea=3;state.checkpoint={x:b.x,z:b.z+2};
    state.waypoint=null;
    if(fresh&&state.stage===shrines.length)state.phase='ending';
    emit('clear',b.x,b.z,i);
  }
  function use(){
    if(state.practice){finish();return}
    const o=nearby();if(!o)return;
    if(state.waypoint===o)state.waypoint=null;
    if(charms.includes(o)){
      let i=charms.indexOf(o);
      state.owned.push(i);
      if(state.equipped===-1)state.equipped=i;
      emit('found',o.x,o.z,i);return;
    }
    if(springs.includes(o)){
      h.hp=100;state.tea=3;state.checkpoint={x:o.x,z:o.z+2};
      emit('spring',o.x,o.z);return;
    }
    if(quiet&&state.cleared.includes(shrines.indexOf(o))){emit('bell',o.x,o.z);return}
    state.practice=o===dojo;
    state.arena=state.practice?{x:7,z:-5,name:'Training',boss:'Practice spirit',
      kind:'practice',color:0x548b98,hp:100,moves:['cut','cut','heavy']}:o;
    const b=state.arena;
    emit('bell',h.x,h.z);
    if(quiet){finish();return}
    resetAction();state.phase='fight';
    clampWorld(h,b);
    const x=b.x+(h.x>b.x?-2.6:2.6),z=b.z+(h.z>b.z+4.9?2.2:6);
    let e={x,z,hp:b.hp,maxHp:b.hp,kind:b.kind,color:b.color,angle:0,
      turn:0,walk:0,moving:false,wait:.82,wind:0,stun:0,hurt:0,swing:0,clash:0};
    e.angle=facing(e,h);h.angle=facing(h,e);state.foes=[e];
    emit('engage',x,z);
  }
  function cost(n){h.energy=max(0,h.energy-n);h.delay=.43}
  function defend(e){
    // Freeze both hilts on the same 3D contact for a brief impact accent.
    const c={x:(e.x+h.x)/2,y:1.31,z:(e.z+h.z)/2};
    state.contact=c;state.freeze=.046;
    e.clash=h.clash=.095;e.stun=.82;e.swing=0;e.wait=.99;
    h.guard=0;h.guardWait=0;h.inv=.24;h.riposte=.78;h.cool=0;
    h.angle=facing(h,e);e.angle=facing(e,h);
    h.energy=min(100,h.energy+26);
    if(state.equipped===4)h.hp=min(100,h.hp+10);
    state.parries++;emit('parry',c.x,c.z,c);
  }
  function impact(e){
    const a=attacks[e.move];
    e.wait=a.recovery;e.swing=.21;
    emit('slash',e.x,e.z);
    if(dist(h,e)>a.reach||cos(facing(e,h)-e.angle)<cos(a.arc)||h.inv>0)return;
    if(h.guard>0&&e.move!=='quake'){defend(e);return}
    h.hp=max(0,h.hp-(state.practice?0:a.damage));
    h.hurt=.26;h.inv=.31;h.stun=.14;h.swing=h.wind=h.chain=h.heal=h.riposte=0;
    move(h,facing(e,h),.42);state.freeze=.028;
    emit('wound',h.x,h.z);
    if(!h.hp)state.phase='dead';
  }
  function enemy(e,dt){
    e.moving=false;
    for(let k of ['wait','stun','swing','hurt','clash'])e[k]=max(0,e[k]-dt);
    if(e.stun||e.swing)return;
    if(e.wind){
      if(e.move==='rush'&&e.wind<.2&&dist(e,h)>1.72)move(e,e.angle,14*dt);
      if(e.wind>.29)e.angle=facing(e,h);
      e.wind=max(0,e.wind-dt);
      if(!e.wind)impact(e);
      return;
    }
    const enraged=e.hp<e.maxHp*.5&&!state.practice;
    const seq=state.arena.moves;
    const moveName=seq[e.turn%seq.length],d=dist(h,e),a=attacks[moveName];
    e.angle=facing(e,h);
    const reach=moveName==='rush'?5:a.reach-.36;
    if(!e.wait&&d<=reach){
      e.turn++;e.move=moveName;e.reach=a.reach;e.arc=a.arc;
      e.wind=e.duration=a.wind*(enraged?.88:1);
      emit('warn',e.x,e.z,moveName);
    }else if(d>1.78){
      move(e,e.angle,(enraged?3.9:3.03)*dt);e.walk+=dt*10;e.moving=true;
    }else if(e.wait>.32&&e.kind==='fox'){
      move(e,e.angle+PI/2,dt*2.3);e.walk+=dt*9;e.moving=true;
    }
  }
  function strike(e){
    h.swing=.21;emit('slash',h.x,h.z);
    if(!e||dist(h,e)>(h.focus?3.64:2.62)||cos(facing(h,e)-h.angle)<-.1)return;
    const damage=h.focus?68+(state.equipped===2?30:0):h.combo===3?32:19;
    if(!state.practice)e.hp-=damage;
    e.hurt=.105;state.freeze=h.focus?.049:.022;
    emit(h.focus?'riposte':'cut',e.x,e.z);
    if(e.hp<=0){emit('release',e.x,e.z);finish()}
  }
  // A defence can interrupt a slash. Parry is never buffered or auto-repeated.
  function action(key,input={}){
    if(!['fight','road'].includes(state.phase))return;
    if(key==='listen'){
      if(!state.arena){
        state.listening=!state.listening;h.moving=false;resetAction();
      }
      return;
    }
    state.listening=false;
    if(key==='use'){use();return}
    if(quiet&&key!=='dodge')return;
    const e=state.foes[0];
    if(key==='guard'){
      if(h.guardWait||h.dash||h.stun||h.clash||h.heal)return;
      h.guard=PARRY+(state.equipped===1?.035:0);h.guardWait=.47;
      h.swing=h.wind=0;delete queue.hit;delete queue.dodge;
      if(e)h.angle=facing(h,e);
      emit('guard',h.x,h.z);return;
    }
    if(key==='heal'){
      if(!state.tea||h.hp>=100||h.heal||h.stun||h.dash||h.guard||h.wind)return;
      h.heal=.52;emit('drink',h.x,h.z);return;
    }
    if(key==='hit'||key==='dodge'){queue[key]=BUFFER;consume(input)}
  }
  function consume(input){
    if(h.stun||h.clash||h.dash||h.guard||h.heal||state.freeze)return;
    const toll=state.equipped===0?16:26;
    if(queue.dodge&&!h.rest&&(!state.arena||h.energy>=toll)){
      delete queue.dodge;delete queue.hit;
      if(state.arena)cost(toll);
      h.angle=input.x||input.z?atan2(input.x||0,input.z||0):h.angle;
      h.dash=.205;h.rest=.46;h.inv=.218;h.swing=h.wind=0;
      emit('dash',h.x,h.z);return;
    }
    if(!queue.hit||h.cool||h.wind||h.energy<12)return;
    delete queue.hit;
    let e=state.foes[0];
    if(e)h.angle=facing(h,e);
    else if(input.x||input.z)h.angle=atan2(input.x||0,input.z||0);
    h.focus=h.riposte>0;h.riposte=0;
    h.combo=h.chain?h.combo%3+1:1;h.chain=.69;
    h.wind=h.windTime=h.focus?.051:h.combo===3?.094:.064;
    h.swing=0;h.cool=h.focus?.39:h.combo===3?.405:.265;
    if(state.arena&&!h.focus)cost(12);
  }
  function step(dt,keys={}){
    if(!['fight','road'].includes(state.phase))return;
    for(let key of ['listen','use','guard','dodge','hit','heal'])if(keys[key])action(key,keys);
    if(state.phase==='ending')return;
    state.time+=dt;
    if(state.freeze>0){state.freeze=max(0,state.freeze-dt);return}
    let x=keys.x||0,z=keys.z||0,m=hypot(x,z),e=state.foes[0];
    if(state.listening&&!m)return;
    state.listening=false;
    if(h.heal&&h.heal<=dt){
      h.hp=min(100,h.hp+46);state.tea--;emit('healed',h.x,h.z);
    }
    for(let k of ['swing','chain','cool','hurt','dash','rest','guardWait','inv','delay','stun','riposte','heal','clash'])
      h[k]=max(0,h[k]-dt);
    if(!h.delay)h.energy=min(100,h.energy+dt*(state.equipped===3?54:36));
    if(h.wind){
      h.wind=max(0,h.wind-dt);
      if(e&&dist(h,e)>1.75)move(h,h.angle,dt*(h.focus?9:4));
      if(!h.wind){strike(e);if(e&&!state.arena)return}
    }
    consume(keys);
    for(let key in queue)if((queue[key]-=dt)<=0)delete queue[key];
    h.moving=m>.04&&!h.dash&&!h.stun&&!h.clash;
    if(h.dash)move(h,h.angle,dt*(6+11*sin(PI*h.dash/.205)));
    else if(h.moving){
      const dir=atan2(x,z);
      if(!h.swing&&!h.guard&&!h.wind)h.angle=e?facing(h,e):dir;
      move(h,dir,dt*(h.heal?1.4:h.wind||h.swing?2.8:5.4)*min(1,m));
      let prev=floor(h.walk/PI);h.walk+=dt*12;
      if(prev!==floor(h.walk/PI))emit(crossing(h.z)?'wood':'foot',h.x,h.z);
    }
    // Evaluate at impact time. The tolerance is at most one physics step.
    h.guard=max(0,h.guard-dt);
    if(e){
      enemy(e,dt);
      if(dist(h,e)<1.15&&!h.dash&&!e.clash)move(e,facing(h,e),1.15-dist(h,e));
    }
    if(state.waypoint&&dist(h,state.waypoint)<1.1)state.waypoint=null;
  }
  return Object.assign(state,{step,action,save,equip,nearby,target});
}
