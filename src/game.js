// Simulation time is independent of display refresh. Buttons are edge-triggered.
// Advance to each input timestamp before applying it, even between render frames.
const STEP=1/120, PARRY=.15, BUFFER=.125;
const attacks={
  leap:{wind:.98,recovery:.73,reach:2.76,damage:31,arc:1.06},
  tackle:{wind:.9,recovery:.86,reach:2.16,damage:21,arc:.84},
  reply:{wind:.42,recovery:.52,reach:2.95,damage:19,arc:1.28},
  quick:{wind:.48,recovery:.33,reach:2.58,damage:14,arc:1.45},
  cut:{wind:.71,recovery:.57,reach:2.82,damage:23,arc:1.63},
  rush:{wind:.83,recovery:.75,reach:3.2,damage:25,arc:.95},
  sweep:{wind:.91,recovery:.69,reach:3.46,damage:25,arc:PI},
  heavy:{wind:1.13,recovery:.83,reach:3.14,damage:36,arc:1.32},
  quake:{wind:1.04,recovery:.96,reach:3.8,damage:29,arc:PI}
};
const facing=(p,q)=>atan2(q.x-p.x,q.z-p.z);
function clampWorld(p,arena){
  if(arena?.post||arena?.ridge){
    p.x=clamp(p.x,arena.x-5.25,arena.x+5.25);
    p.z=clamp(p.z,arena.z+.98,arena.z+8.5);
    return;
  }
  const x=p.x,z=p.z;
  p.x=clamp(x,bounds.left,bounds.right);p.z=clamp(z,bounds.north,bounds.south);
  if(arena){
    p.x=clamp(p.x,arena.x-5.25,arena.x+5.25);
    // Leave a dry backstep behind the starting stance at the lakeside court.
    p.z=clamp(p.z,arena.z+.98,arena.reed?-17.16:arena.z+9.65);
    return;
  }
  for(let b of bridges){
    if(abs(p.z-b)>=4.03)continue;
    let center=clamp(round(x/18),-1,1)*18;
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
// Combat randomness is independent of weather, particles and display refresh.
// Blend velocities, not button timings. A change of direction can brake
// faster than a sprint accelerates. Distances drive the feet and footfalls.
function locomotion(p,x,z,speed,dt,grounded=true){
  const n=max(1,hypot(x,z)),tx=x/n*speed,tz=z/n*speed;
  // Blend the braking rate with the change in direction. A tiny stick
  // correction across 90 degrees should not flip the response in one tick.
  const dot=tx*p.vx+tz*p.vz;
  const braking=(!x&&!z)?1:clamp(-dot/max(.01,hypot(tx,tz)*hypot(p.vx,p.vz))*1.65+.24);
  const rate=p.onIce&&grounded?(braking?9:11):!grounded?5.6:p.swim?7:21+14*braking;
  const k=1-Math.exp(-rate*dt);
  p.vx+=(tx-p.vx)*k;p.vz+=(tz-p.vz)*k;
  if(!x&&abs(p.vx)<.015)p.vx=0;
  if(!z&&abs(p.vz)<.015)p.vz=0;
  const run=hypot(p.vx,p.vz);
  p.gait+=(clamp(run/3.8)-p.gait)*(1-Math.exp(-15*dt));
  p.lean+=(clamp((run-4)/3)-p.lean)*(1-Math.exp(-9*dt));
  return run;
}
function turnTo(a,b,rate){
  return a+atan2(sin(b-a),cos(b-a))*clamp(rate);
}
// Inertial cloth and stance contacts belong to simulation time. Rendering
// at a different refresh rate must never advance either spring or foot.
function followThrough(p,dt,x,z){
  const vx=clamp((p.x-x)/dt,-12,12),vz=clamp((p.z-z)/dt,-12,12);
  // Project acceleration onto the rig later, after lock-on and turning.
  // Compare two filtered speeds so a collision cannot snap the shoulders.
  const load=p.balance??={x:0,z:0,vx:0,vz:0};
  const lag=1-Math.exp(-10*dt),response=1-Math.exp(-29*dt);
  load.vx+=(vx-load.vx)*lag;load.vz+=(vz-load.vz)*lag;
  load.x+=(clamp((vx-load.vx)*.023,-.1,.1)-load.x)*response;
  load.z+=(clamp((vz-load.vz)*.023,-.1,.1)-load.z)*response;
  const previous=p.lastHeading??p.angle;
  const turn=atan2(sin(p.angle-previous),cos(p.angle-previous));
  p.lastHeading=p.angle;
  p.twist=clamp(((p.twist||0)-turn*.29)*Math.exp(-dt*13),-.24,.24);
  const cloth=p.cloth??={x:0,y:0,z:0,vx:0,vy:0,vz:0};
  for(const [axis,goal] of [['x',-.033*vx],['z',-.033*vz],['y',clamp(-.032*(p.jumpV||p.vy||0),-.17,.23)]]){
    const v='v'+axis;
    cloth[v]+=dt*(131*(goal-cloth[axis])-14*cloth[v]);
    cloth[axis]+=dt*cloth[v];
  }
  p.landWeight=max(0,(p.landWeight||0)-dt*5);
  const feet=p.feet??={};
  for(const j of [-1,1]){
    const phase=p.walk+(j<0?PI:0),plant=-cos(phase);
    if(plant<=0||p.ground===false||p.dash||p.wind||p.swing||p.stun||!p.moving||p.swim){
      delete feet[j];continue;
    }
    const a=p.angle,s=sin(a),c=cos(a),sc=!p.kind?1:['warden','monk'].includes(p.kind)?1.2:1.09;
    const n=max(.1,hypot(vx,vz)),stride=.43*clamp(n/3.5);
    const foot=feet[j]??={x:p.x+sc*j*(.15*c+.126*s)+vx/n*stride,
      z:p.z+sc*j*(.126*c-.15*s)+vz/n*stride};
    foot.weight=clamp(plant*3)*clamp((.83-hypot(foot.x-p.x,foot.z-p.z))*5);
  }
}
function journey(quiet=false,saved=null,emit=()=>{},random=Math.random){
  const origin=saved?.checkpoint||{x:0,z:3.25};
  const h={x:origin.x,z:origin.z,angle:PI,hp:100,energy:100,vx:0,vz:0,gait:0,lean:0,walk:0,moving:false,
    combo:0,chain:0,swing:0,wind:0,cool:0,guard:0,guardWait:0,rest:0,inv:0,
    dash:0,hurt:0,delay:0,heal:0,stun:0,riposte:0,clash:0,focus:false,blocking:false,autoWait:0,
    posture:0,pressure:0,broken:0,art:null,thrustCd:0,moonCd:0,evade:0};
  const old=saved?.post||{},bits=(old.bits|0)&255,camp=clamp(old.camp|0,0,7);
  const log=saved?.ridge||{},found=(log.bits|0)&255,rest=clamp(log.camp|0,0,5);
  const ridge={bits:found,camp:found&(1<<rest)?rest:0,end:found&8?clamp(log.end|0,1,3):0,silent:(log.silent|0)&found&192};
  const state={ridge,line:null,execution:null,alarm:0,post:{bits,camp:bits&(1<<camp)?camp:0,ending:bits&32?clamp(old.ending|0,1,3):0},postScene:null,hero:h,quiet,foes:[],phase:'road',time:0,stage:0,parries:saved?.parries||0,
    district:false,reeds:{bits:(saved?.reeds?.bits|0)&7,won:saved?.reeds?.won===true,sky:clamp(saved?.reeds?.sky|0,0,2)},
    listening:false,checkpoint:{...origin},cleared:[...(saved?.cleared||[])],
    owned:[...(saved?.owned||[])],equipped:saved?.equipped??-1,tea:saved?.tea??3,
    assist:false,blood:!quiet,finisher:null,arena:null,practice:false,freeze:0,contact:null,waypoint:null};
  state.cleared=validList(state.cleared,5);
  state.stage=state.cleared.length;
  const life=state.life=createLife(h,saved);
  const queue={};
  let dodgeAim=null,jumpAim=null;
  function save(){
    return {quiet,ridge:{...ridge},onRidge:state.district&&h.z< -135,post:{...state.post},onRoute:state.district&&h.z< -27&&h.z>=-135,district:state.district,reeds:{...state.reeds},life:storeLife(life),checkpoint:{...state.checkpoint},cleared:[...state.cleared],
      owned:[...state.owned],equipped:state.equipped,tea:state.tea,parries:state.parries};
  }
  function equip(index){
    if(state.arena)return false;
    if(index!==-1&&!state.owned.includes(index))return false;
    state.equipped=index;emit('save',h.x,h.z);return true;
  }
  function move(p,a,v){
    p.prevZ=p.z;
    if(state.district&&!state.arena){Reed.move(p,p.x+sin(a)*v,p.z+cos(a)*v,state);return}
    if(p===h&&House.built(state)){
      House.move(state,p.x+sin(a)*v,p.z+cos(a)*v);clampWorld(p,null);return
    }
    p.x+=sin(a)*v;p.z+=cos(a)*v;
    clampWorld(p,state.arena);
  }
  // Impulses ease out over several fixed ticks instead of teleporting on hit.
  function push(p,a,length){
    p.kick=length;p.kickDir=a;
  }
  function recoil(p,dt){
    if(!p.kick)return;
    const step=p.kick*(1-Math.exp(-25*dt));
    move(p,p.kickDir,step);p.kick-=step;
    if(p.kick<.002)p.kick=0;
  }
  function target(){
    if(state.arena)return state.arena;
    if(life.fox.lead)return life.fox.lead.stop||life.fox.lead;
    if(state.district)return Reed.goal(state);
    if(state.waypoint)return state.waypoint;
    if(quiet&&state.stage<5)return routeLife(state);
    if(state.stage===5&&!life.choice)return camps[0];
    return closest(h,shrines.filter((b,i)=>!state.cleared.includes(i)));
  }
  function nearby(){
    if(state.phase!=='road')return state.practice?dojo:null;
    if(House.inside(state))return House.near(state);
    const dig=digSpot(state);if(dig)return dig;
    if(state.district)return Reed.nearby(state);
    const candidates=[...points,...markers].filter(o=>{
      if(o.type==='stone'&&(!quiet&&o.i<5||life.solved.includes(o.i)))return false;
      if(o.type==='veil'&&(!life.sense||!secrets(state,o)))return false;
      if(o.type==='letter'&&life.memories.includes(o.i))return false;
      if(o===dojo&&quiet)return false;
      if(charms.includes(o)&&state.owned.includes(charms.indexOf(o)))return false;
      return dist(h,o)<(shrines.includes(o)?3.1:2.25);
    });
    return closest(h,candidates);
  }
  function resetAction(){
    for(let k of ['guard','guardWait','dash','swing','wind','cool','chain','riposte','stun','clash','hurt','heal','inv','rest'])h[k]=0;
    for(let k of Object.keys(queue))delete queue[k];
    Object.assign(h,{vx:0,vz:0,gait:0,lean:0,autoWait:0,blocking:false,posture:0,pressure:0,broken:0,evade:0,
      lift:0,jumpV:0,ground:true,lastHeading:null,twist:0,feet:null,cloth:null,balance:null,airUsed:false,airMove:null,landWeight:0,jumpBuffer:0,art:null,focus:false,moonCd:0,thrustCd:0,delay:0,moving:false});
    life.zones=[];Object.assign(h,{kick:0,bind:0,brace:0,repeats:0,lock:0,precision:0,sideStep:0});state.finisher=null;h.energy=100;state.contact=null;state.freeze=0;
  }
  let road=null;
  function travel(){
    if(state.phase!=='road'||state.arena||state.postScene||state.line||state.execution||life.trial||life.ambient)return false;
    resetAction();state.listening=false;
    if(!state.district){
      state.canes=Reed.grove();
      road={x:h.x,z:h.z,angle:h.angle,waypoint:state.waypoint};
      state.waypoint=null;Reed.atGate(h);state.district=true;
    }else{
      Object.assign(h,{x:road.x,z:road.z,angle:road.angle,swim:false,vy:0,landing:0,ground:true});
      delete h.y;state.waypoint=road.waypoint;state.district=false;
    }
    stopOuting(state);life.fox.paws=[];life.fox.x=h.x-.9;life.fox.z=h.z;
    emit('travel',h.x,h.z);emit('save',h.x,h.z);return true;
  }
  function toPost(retry=0){
    if(state.phase!=='road'||state.arena||state.postScene||state.line||state.execution||life.trial||life.ambient)return false;
    if(!state.district&&!travel())return false;
    state.listening=false;resetAction();
    Post.place(state,retry||state.post.camp);life.sheathe=1;
    emit('travel',h.x,h.z);emit('save',h.x,h.z);
    if(retry&&Post.duels[retry]&&!quiet)begin(Post.duels[retry]);
    return true;
  }
  function toRidge(retry=0){
    if(state.phase!=='road'||state.arena||state.postScene||state.line||state.execution||life.trial||life.ambient)return false;
    if(!state.district&&!travel())return false;
    resetAction();state.listening=false;life.sheathe=1;
    Ridge.place(state,ridge.camp);
    emit('travel',h.x,h.z);emit('save',h.x,h.z);
    if(retry&&Ridge.duels[retry]&&!quiet)begin(Ridge.duels[retry]);
    return true;
  }
  function answerPost(i){
    if(state.postScene?.ridge)Ridge.commit(state,i,emit,begin);
    else Post.commit(state,i,emit,begin);
  }
  function districtUse(){
    const o=Reed.nearby(state);if(!o)return;
    if(o.type==='post'){
      if(!h.ground||h.dash||h.wind||h.swing)return;
      stopOuting(state);resetAction();h.angle=facing(h,o);
      state.postScene=Post.visit(state,o);
      emit('leafFold',o.x,o.z);return;
    }
    if(o===Reed.gatePoint){travel();return}
    if(o===Reed.court){begin(Reed.warden);return}
    if(state.waypoint===o)state.waypoint=null;
    state.reeds.bits|=1<<Reed.bells.indexOf(o);
    emit('bell',o.x,o.z);emit('awaken',o.x,o.z);
    emit('story',o.x,o.z,state.reeds.bits===7?'Three bells awake · +4 stamina per second':o.name+' · Bell awakened');
    emit('save',h.x,h.z);
  }
  function finish(){
    const b=state.arena,i=shrines.indexOf(b);
    const fresh=i>=0&&!state.cleared.includes(i);
    if(fresh)state.cleared.push(i);
    state.foes=[];state.phase='road';state.arena=null;state.practice=false;
    resetAction();h.hp=100;life.sheathe=1;
    if(b.ridge){
      h.y=Reed.land(h.x,h.z);h.vy=0;
      Ridge.complete(state,b.ridge,emit);return;
    }
    if(b.post){
      h.y=Reed.land(h.x,h.z);h.vy=0;
      Post.complete(state,b.post,emit);
      return;
    }
    if(b.reed){
      state.reeds.won=true;state.tea=3;h.y=Reed.land(h.x,h.z);
      emit('save',h.x,h.z);emit('victory',h.x,h.z,b.boss);return;
    }
    if(b.outpost){
      if(!life.guardians.includes(b.i))life.guardians.push(b.i);
      state.checkpoint={x:b.x,z:b.z+2};emit('save',h.x,h.z);emit('victory',h.x,h.z,b.boss);return;
    }
    if(i>=0&&!life.damage&&!quiet&&!life.clean.includes(i))life.clean.push(i);
    if(life.trial){
      life.round++;
      if(life.round<5){begin(shrines[life.round]);return}
      life.best++;life.trial='';state.tea=3;emit('save',h.x,h.z);emit('victory',h.x,h.z,'Five guardians');return;
    }
    if(i===-1){emit('practiceEnd' ,h.x,h.z);return}
    state.stage=state.cleared.length;
    state.tea=3;state.checkpoint={x:b.x,z:b.z+2};
    state.waypoint=null;
    if(fresh&&state.stage===shrines.length)state.phase='ending';
    emit('clear',b.x,b.z,i);
  }
  function use(){
    if(House.inside(state)){const item=House.near(state);if(item)House.use(state,item,emit);return}
    if(state.practice){finish();return}
    if(!state.arena&&collectEcho(state,emit))return;
    if(state.district){if(!state.arena)districtUse();return}
    const o=nearby();if(!o)return;
    if(state.waypoint===o)state.waypoint=null;
    if(o.type){
      if(o.type==='keeper'&&hasReply(life,o.i)){fieldUse(state,o,emit);return}
      if(o.type==='keeper'&&!quiet&&life.met.includes(o.i)&&!life.guardians.includes(o.i)){
        begin(ward(o));return;
      }
      fieldUse(state,o,emit);
      if(o.type==='keeper'&&!quiet&&o.i<5&&!life.guardians.includes(o.i))emit('challenge',h.x,h.z,o);
      return;
    }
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
    const i=shrines.indexOf(o);
    if(quiet&&!life.solved.includes(i)){
      state.waypoint=sites[i];
      emit('story',h.x,h.z,'Sealed · Find '+sites[i].npc+' at '+sites[i].name);return;
    }
    begin(o);
  }
  function trial(name){
    if(state.district||quiet||state.stage!==5||state.phase!=='road'||!['rush','flawless'].includes(name))return false;
    life.round=0;life.trial=name;state.tea=3;h.hp=100;begin(shrines[0]);return true;
  }
  function begin(o){
    stopOuting(state);
    life.damage=0;state.listening=false;state.waypoint=null;
    if(life.trial||o.outpost){h.x=o.x;h.z=o.z+2}
    state.practice=o===dojo;
    life.attuned=answered(life,6)&&!quiet&&!state.practice&&!life.trial;
    state.arena=state.practice?{x:7,z:-5,name:'Training',boss:'Practice spirit',
      kind:'practice',color:0x548b98,hp:100,moves:['cut','cut','heavy','quick']}:o;
    const b=state.arena;
    if(b.post||b.ridge)Object.assign(h,{x:b.x,z:b.z+6.5,y:Reed.land(b.x,b.z+6.5),vy:0,ground:true,swim:false});
    else if(b.reed)Object.assign(h,{x:0,z:-19.9,y:Reed.land(0,-19.9),vy:0,ground:true,swim:false});
    emit('bell',h.x,h.z);
    if(quiet){finish();return}
    resetAction();state.phase='fight';
    clampWorld(h,b);
    const x=b.x+(h.x>b.x?-2.6:2.6),z=b.z+(h.z>b.z+4.9?2.2:6);
    let e={x,z,hp:b.hp,maxHp:b.hp,kind:b.kind,color:b.color,angle:0,
      stage:1,follow:false,turn:0,walk:0,posture:0,pressure:0,broken:0,guard:0,dash:0,
      defenseCd:0,landing:0,reply:false,plan:null,lastMove:null,guardType:null,moving:false,wait:.82,wind:0,stun:0,hurt:0,swing:0,clash:0};
    if(state.practice){
      // Keep both fighters clear of the wooden post and its crossbar.
      h.x=7;h.z=-.7;e.x=7;e.z=-3.5;
    }
    if(b.post||b.ridge){e.x=b.x;e.z=b.z+2.25}
    else if(b.reed){e.x=0;e.z=-22.9}
    if(!state.practice){
      e.hp=e.maxHp=round(b.hp*(1+life.cycle*.18)*[.8,1,1.18][life.difficulty]);
      if(life.stealth&&!life.trial){const cover=skyAt(state).rain>.7;
        e.wait=cover?2.35:1.75;e.posture=cover?39:26;h.riposte=cover?2.1:1.41;h.assisted=false}
    }
    life.stealth=false;
    e.angle=facing(e,h);h.angle=facing(h,e);state.foes=[e];
    emit('engage',x,z);
  }
  function cost(n){h.energy=max(0,h.energy-n);h.delay=.37}
  function tickDown(p,keys,dt){
    for(const k of keys)p[k]=max(0,(p[k]??0)-dt);
  }
  function pressure(p,n){
    if(p.broken)return;
    // Later guardians resist pressure. Wounding one also slows its recovery.
    const resistance=p===h?1:clamp(p.maxHp/193,1,2.18);
    p.posture=clamp(p.posture+n/resistance,0,100);p.pressure=2.15;
    if(p.posture<100)return;
    p.broken=p===h?.79:2.15;
    p.wind=p.swing=p.dash=p.guard=p.stun=0;
    p.blocking=p.moving=false;
    if(p===h)h.riposte=0;
    else{p.reply=false;p.plan=null;h.cool=h.guard=0}
    emit(p===h?'stagger':'break',p.x,p.z);
  }
  function recover(p,dt){
    if(p.broken){
      p.broken=max(0,p.broken-dt);
      if(!p.broken){p.posture=28;p.wait=.38}
    }else if(!p.pressure&&!p.wind&&!p.swing){
      const rate=p===h?(p.blocking?28:13):9*(.3+.7*p.hp/p.maxHp);
      p.posture=max(0,p.posture-rate*dt);
    }
  }
  function launch(p,speed,dir,travel=0){
    p.jumpV=speed;p.lift=0;p.ground=false;p.airUsed=false;p.airMove=null;
    p.flightDir=dir;p.flightSpeed=travel;
    emit('launch',p.x,p.z);
  }
  function flight(p,dt){
    if(!p.jumpV&&!p.lift)return;
    p.lift+=p.jumpV*dt-11*dt*dt;p.jumpV-=22*dt;
    if(p!==h&&p.flightSpeed&&!p.broken&&!p.stun)
      move(p,p.flightDir,dt*p.flightSpeed);
    if(p.lift>0)return;
    p.lift=p.jumpV=0;p.ground=true;p.landWeight=1;
    if(p!==h)p.landing=.37;
    emit('land',p.x,p.z);
    emit(House.underRoof(state,p.x,p.z)?'wood':state.district?(state.reeds.sky===2?'snowStep':'foot'):crossing(p.z)?'wood':onLake(p)?'splash':skyAt(state).snow?'snowStep':life.rainwater>.24?'mud':'foot',p.x,p.z);
  }
  function clash(e,type,contact){
    const c=contact||{x:(e.x+h.x)/2,y:1.31+.48*((h.lift||0)+(e.lift||0)),z:(e.z+h.z)/2};
    state.contact=c;
    state.freeze=type==='parry'?.041:.023;
    e.clash=h.clash=.082;
    e.bind=h.bind=.198;
    c.counter=type==='counter';
    h.angle=facing(h,e);e.angle=facing(e,h);
    emit(type,c.x,c.z,c);
  }
  function defend(e,assisted){
    clash(e,assisted?'auto':'parry');
    // The first beat of a double cut still carries momentum after a deflect.
    // A precise counter can interrupt the return cut before it starts.
    const double=e.reply&&!e.broken;
    h.repeats=0;e.follow=false;h.precision=assisted?0:.8;
    e.stun=assisted?.34:.65;e.swing=0;e.wait=e.stun+.06;
    if(double){
      e.stun=.11;e.wait=.13;e.plan='reply';
      emit('returnCut',e.x,e.z);
    }
    h.guard=h.cool=h.swing=h.wind=0;
    h.guardWait=0;h.inv=.18;h.riposte=assisted?.47:.7;
    h.autoWait=2.1;h.posture=max(0,h.posture-(assisted?4:27));
    if(assisted)cost(17);
    else{
      life.slow=.145;
      h.energy=min(100,h.energy+26);
      if(state.equipped===4||state.cleared.includes(3))h.hp=min(100,h.hp+(state.equipped===4?10:0)+(state.cleared.includes(3)?3:0));
    }
    if(secondWind(state,assisted))emit('attuned',h.x,h.z);
    h.assisted=assisted;state.parries++;
    pressure(e,assisted?13:life.stance===3?48:31);
  }
  function impact(e){
    const a=attacks[e.move];
    e.wait=a.recovery;e.swing=.21;
    if(e.follow){e.follow=false;e.reply=true;e.wait=.25}
    e.open=.34;
    emit(e.move==='tackle'?'rushCloth':'slash',e.x,e.z);
    const d=dist(h,e);
    const clear=(e.move==='sweep'||e.move==='quake')&&h.lift>.36;
    if((clear||h.dash&&h.dash>.055)&&d<a.reach+1.3&&cos(facing(e,h)-e.angle)>=cos(a.arc)){
      h.repeats=0;h.precision=h.evade=h.riposte=life.stance===2?.91:.55;h.cool=0;h.assisted=false;
      h.energy=min(100,h.energy+12);emit('evade',h.x,h.z);
      return;
    }
    if(d>a.reach||cos(facing(e,h)-e.angle)<cos(a.arc)||h.inv>0)return;
    if(e.move==='tackle'){
      if(h.lift>.81){emit('evade',h.x,h.z);h.evade=h.riposte=.46;h.assisted=false;return}
      if(h.blocking||h.guard){push(h,e.angle,.78);pressure(h,45);emit('crush',h.x,h.z);return}
    }
    if(e.move!=='tackle'&&e.move!=='quake'&&!h.broken&&!h.stun&&!h.heal){
      if(h.guard){defend(e,false);return}
      if(state.assist&&!h.autoWait&&!h.guardWait&&!h.swing&&!h.wind&&h.energy>=17){
        defend(e,true);return;
      }
      if(h.blocking){
        // Heavier cuts displace a planted guard more than a quick strike.
        push(h,facing(e,h),min(.24,a.damage*.006));
        clash(e,'block');pressure(h,a.damage*1.42);e.swing=0;
        h.energy=max(0,h.energy-6);return;
      }
    }
    hurt(a.damage,e);
  }
  function hurt(damage,e){
    if(!state.practice)life.damage++;
    h.hp=life.trial==='flawless'?0:max(0,h.hp-(state.practice?0:round(damage*[.6,1,1.3][life.difficulty])));
    h.hurt=.26;h.inv=.31;h.stun=.14;h.swing=h.wind=h.chain=h.heal=h.riposte=0;
    push(h,facing(e,h),.42);state.freeze=.026;
    emit('wound',h.x,h.z);
    if(state.blood&&!state.practice)emit('blood',h.x,h.z);
    if(!h.hp)state.phase='dead';
  }
  // Plan a single move, then commit to its telegraph. No rerolling every tick.
  function chooseMove(e,d){
    let pool=state.arena.moves.filter(m=>m!==e.lastMove);
    if(e.turn&&state.practice)return ['sweep','cut','reply','leap','tackle','reply'][e.turn%6];
    if(e.turn&&!state.practice){
      if(e.lastMove!=='leap')pool.push('leap');
      if(e.lastMove!=='tackle')pool.push('tackle');
    }
    if(d>3.5&&pool.includes('rush'))pool=pool.concat('rush','rush');
    if(d<2.25&&pool.includes('quick'))pool=pool.concat('quick');
    return pool[Math.floor(random()*pool.length)]||'cut';
  }
  function sidestep(e){
    e.dash=.205;e.side=(random()<.5?-1:1)*PI/2;
    e.reply=true;e.wait=.19;e.plan=null;e.defenseCd=1.42;e.landing=.55;
    emit('dash',e.x,e.z);
  }
  function enemy(e,dt){
    e.moving=false;
    tickDown(e,['wait','open','stun','swing','hurt','clash','pressure','defenseCd','landing'],dt);
    recover(e,dt);
    // An earned read commits the guardian to a plan during recovery.
    // The same plan drives the attack. Defensive reactions may interrupt it.
    if(state.ink?.readUntil>state.time&&!e.plan&&!e.broken&&!e.wind&&!e.dash&&!e.guard&&
       (e.stun||e.swing||e.clash))e.plan=e.reply?'reply':chooseMove(e,dist(e,h));
    if(e.stun||e.swing||e.clash||e.broken)return;
    if(e.dash){
      e.dash=max(0,e.dash-dt);
      move(e,e.angle+e.side,dt*(6+5*sin(PI*e.dash/.205)));
      return;
    }
    if(e.guard){
      e.guard=max(0,e.guard-dt);
      if(!e.guard)e.guardType=null;
      return;
    }
    if(e.wind){
      // Commit at takeoff. There is no steering towards a dodging player.
      if(e.move==='leap'||e.move==='tackle'){
        const high=e.move==='leap',span=high?.66:.45;
        if(!e.launched){
          e.angle=turnTo(e.angle,facing(e,h),dt*15);
          if(e.wind<=span){
            const gap=clamp(dist(e,h)-(high?1.65:1.19),0,4);
            launch(e,11*e.wind,e.angle,gap/e.wind);
            e.launched=true;e.airMove=e.move;
          }
        }
        e.wind=max(0,e.wind-dt);
        if(!e.wind)impact(e);
        return;
      }
      if(e.wind<.125&&e.move!=='rush'&&e.move!=='reply'&&e.move!=='quake'&&dist(e,h)>1.8)
        move(e,e.angle,dt*(e.move==='heavy'?4.4:2.65));
      if((e.move==='rush'||e.move==='reply')&&e.wind<.2&&dist(e,h)>1.72)
        move(e,e.angle,14*dt);
      if(e.wind>.27)e.angle=turnTo(e.angle,facing(e,h),dt*16);
      e.wind=max(0,e.wind-dt);
      if(!e.wind)impact(e);
      return;
    }
    if(e.lift>0)return;
    const enraged=e.hp<e.maxHp*.5&&!state.practice;
    if(!state.practice&&h.repeats>=3&&h.chain&&!e.reply&&dist(e,h)<3.9){
      h.repeats=0;e.guard=.43;e.guardType='read';e.plan=null;e.reply=true;e.wait=.23;
      emit('read',e.x,e.z);return;
    }
    const d=dist(h,e);
    e.angle=turnTo(e.angle,facing(e,h),1-Math.exp(-dt*24));
    if(!e.plan)e.plan=e.reply?'reply':chooseMove(e,d);
    const moveName=e.plan,a=attacks[moveName];
    const reach=moveName==='leap'?5.6:moveName==='tackle'?4.3:moveName==='rush'?5:moveName==='reply'?4:a.reach-.36;
    if(!e.wait&&d<=reach){
      // Guardians may take a defensive stance before attacking. Their
      // response is visible and punishable, independent of the player's tap.
      if(!state.practice&&!e.reply&&!e.defenseCd&&d<2.9&&e.turn>0){
        const roll=random();
        if(roll<(e.kind==='fox'?.29:.16)){sidestep(e);return}
        if(roll>=.48&&roll<.6){
          launch(e,6.24,e.angle+(random()<.5?-1:1)*1.99,3.72);
          e.reply=true;e.wait=.63;e.plan=null;e.defenseCd=1.64;return;
        }
        if(roll<.48){
          e.guard=.42;e.guardType='counter';e.defenseCd=1.35;
          emit('brace',e.x,e.z);return;
        }
      }
      e.reply=false;e.plan=null;e.lastMove=moveName;
      e.launched=false;e.airMove=null;e.turn++;e.move=moveName;e.reach=a.reach;e.arc=a.arc;
      e.wind=e.duration=a.wind*(enraged?.89:1)*(.94+random()*.12)*[1.17,1,.93][life.difficulty];
      signature(state,e,emit);
      if(state.practice)e.follow=e.turn%3===2&&moveName!=='reply';
      if(e.kind==='fox'&&e.stage===3)e.wind=e.duration*=e.turn%2?1.48:.81;
      if(moveName==='leap'||moveName==='tackle')e.wind=e.duration=max(e.wind,moveName==='leap'?.88:.74);
      emit('warn',e.x,e.z,moveName);
    }else if(e.turn&&!state.practice&&e.wait>.24&&d<2.38){
      // Step off the line during recovery, keeping the committed wind-up readable.
      move(e,e.angle+(e.turn%2?1:-1)*1.84,dt*1.42);
      e.moving=true;
    }else if(d>1.78){
      move(e,e.angle,(enraged?4:3.15)*dt);e.moving=true;
    }else if(e.wait>.28&&e.kind==='fox'){
      move(e,e.angle+PI/2,dt*2.3);e.moving=true;
    }
  }
  function beginFinish(e,broken){
    state.phase='finisher';
    state.finisher={time:0,style:broken||h.lift>.18?'vault':'draw',duration:2.44};
    h.moving=e.moving=false;h.wind=h.swing=e.wind=e.swing=0;
    state.freeze=0;emit('draw',h.x,h.z);
  }
  function advanceFinish(dt){
    const f=state.finisher,e=state.foes[0],prev=f.time;
    f.time+=dt;
    for(const [t,sound] of [[.37,'bind'],[.8,'slice'],[1.46,'pull'],[1.59,'steelDrop'],[1.79,'knee'],[1.94,'release'],[2.17,'sheathe']]){
      if(prev<t&&f.time>=t){
        const source=sound==='sheathe'||sound==='pull'?h:e;
        emit(sound,source.x,source.z);
      }
    }
    if(f.time>=f.duration)finish();
  }
  function strike(e){
    h.swing=.21;emit(h.airMove==='tackle'?'rushCloth':'slash',h.x,h.z);
    const thrust=h.art==='thrust',moon=h.art==='moon',heavy=h.art==='heavy';
    const w=arms[life.weapon],form=life.stance;
    if(state.district&&!e&&!h.swim){
      const n=Reed.slice(state,emit);
      if(n){state.freeze=.016;return}
    }
    const miss=()=>{if(heavy||life.weapon===1&&!h.focus){h.lock=.29;h.cool=max(h.cool,.53);emit('miss',h.x,h.z)}};
    const gap=e?dist(h,e):0;
    if(!e||gap>(h.focus?3.78:moon?3.42:thrust?3:w.reach+(heavy?.31:0))||
       (!moon&&cos(facing(h,e)-h.angle)<-.1))return miss();
    if(h.airMove==='tackle'&&gap>1.84)return miss();
    if(e.dash&&!moon)return miss();
    if(e.lift>.42&&(moon||thrust||h.airMove==='tackle'))return miss();
    if(h.airMove==='tackle'){
      const braced=!!e.guard;
      push(e,h.angle,braced?.31:.78);
      if(!braced&&!e.wind)e.stun=.35;
      pressure(e,braced?57:39);emit('crush',e.x,e.z);
      state.freeze=.033;h.chain=0;return;
    }
    if(e.guard&&!thrust&&!h.focus){
      clash(e,'counter');pressure(h,40);pressure(e,4);h.repeats=0;cost(7);
      e.guard=0;e.guardType=null;e.reply=!e.broken;e.plan=null;e.wait=.085;
      h.swing=h.chain=0;h.cool=.15;h.guardWait=0;return;
    }
    let damage=h.focus?(h.assisted?39:68)+(state.equipped===2?30:0):
      h.airMove==='leap'?31:thrust?43:moon?36:heavy?39:h.combo===3?32:19;
    const flank=cos(facing(e,h)-e.angle)<.24;
    const exploit=flank||e.open>0||e.stun>0||e.landing>0||e.guard&&thrust;
    const timed=h.focus&&!h.assisted;
    const weight=timed&&life.weapon===4?1.51:life.weapon===3&&gap>2.36?1.2:w.power;
    if(!h.art&&!h.focus&&!exploit)h.repeats=h.combo===1&&!h.wasChaining?1:h.repeats+1;
    else h.repeats=0;
    const exposed=timed||exploit||h.art;
    const defended=!exposed&&e.wind>0;
    const scale=timed?form===2&&h.evade?1.39:form===3?1.24:1:
      [1,heavy&&exploit?1.25:.89,.77,.85][form];
    damage=round(damage*scale*weight*(flank?1.15:1)*(defended?.48:h.repeats>=3?.65:1)*(state.cleared.includes(1)?1.06:1));
    if(!state.practice)e.hp=max(0,e.hp-damage);
    // Grounded punishes transfer weight. Keep the enemy on its line
    // during a committed attack so that its hit cone stays honest.
    if(!e.wind&&!e.guard&&!e.broken&&(heavy||h.focus))
      push(e,facing(h,e),heavy?.29:.22);
    if(timed&&e.reply&&!e.wind){
      e.reply=false;e.plan=null;e.stun=.39;e.wait=.49;
    }
    e.hurt=.105;state.freeze=h.focus?.04:.019;
    if(thrust&&e.guard){e.guard=0;e.guardType=null;e.stun=.44}
    if(moon&&(e.dash||e.landing)){
      e.dash=e.landing=e.wind=0;e.reply=false;e.plan=null;e.stun=.35;
    }
    emit(h.focus?'riposte':'cut',e.x,e.z);
    if(state.blood&&!state.practice)emit('blood',e.x,e.z);
    if(e.hp<=0){beginFinish(e,false);return}
    const base=moon?40:thrust?24:heavy?29:timed?26:h.focus?12:h.combo===3?16:8;
    const bonus=timed?1.65:exploit?(heavy?1.84:1.43):heavy?1.14:1;
    pressure(e,base*w.poise*(form===1?bonus:form===2&&h.evade?1.7:1)*(defended?.4:1));
    if(heavy&&exploit){e.stun=max(.31,e.stun);emit('crush',e.x,e.z)}
  }
  function action(key,input={}){
    if(state.postScene||state.execution||state.line)return;
    if(state.district&&h.z< -135&&!state.arena&&state.phase==='road'&&(key==='hit'||key==='use')){
      if(Ridge.interact(state,key,emit,resetAction)||key==='use')return;
    }
    if(!['fight','road'].includes(state.phase))return;
    if(key==='travel'){travel();return}
    if(key==='listen'&&!state.listening&&life.fox.mode!=='follow')stopOuting(state);
    if(key==='jump'){
      if(state.freeze||h.lock||h.heal||h.broken||h.stun||h.dash||h.wind||h.guard||h.clash||h.swim)return;
      state.listening=false;
      if(state.district&&!state.arena){Reed.jump(h);return}
      if(h.ground===false){
        // Accept a fresh jump only in the last 90 ms of descent.
        if(h.jumpV<0&&h.lift+h.jumpV*.09-11*.09*.09<=0){
          queue.jump=.1;jumpAim={x:input.x||0,z:input.z||0};
        }
        return;
      }
      if(state.arena&&h.energy<14)return;
      if(state.arena)cost(14);
      if(input.x||input.z){
        const dir=atan2(input.x||0,input.z||0);
        h.vx=.5*h.vx+sin(dir)*2.7;h.vz=.5*h.vz+cos(dir)*2.7;
      }
      launch(h,7.4,h.angle);return;
    }
    if(House.inside(state)&&['hit','heavy','moon','thrust','dodge'].includes(key))return;
    if(state.district&&h.swim&&!['use','listen'].includes(key))return;
    if(key==='stance'&&!quiet){if(state.arena&&(h.wind||h.guard||h.dash||h.lock))return;life.stance=(life.stance+1)%4;emit('stance',h.x,h.z,life.stance);return}
    if(key==='stealth'&&!state.arena&&!quiet){life.stealth=!life.stealth;return}
    if(key==='listen'){
      if(!state.arena&&h.ground!==false){state.listening=!state.listening;h.moving=false;resetAction()}
      return;
    }
    state.listening=false;
    if(key==='use'){use();return}
    if((quiet&&key!=='dodge')||h.broken)return;
    const e=state.foes[0];
    if(key==='guard'){
      // A tap just before the end of a dodge can be queued. The actual
      // parry window only starts on a legal simulation tick.
      const recovery=max(h.dash,h.lock||0,h.stun,h.clash);
      if(recovery>0&&recovery<=.065&&!h.guardWait&&!h.heal){
        for(const k in queue)delete queue[k];
        queue.guard=.075;return;
      }
      if(h.guardWait||h.dash||h.stun||h.clash||h.heal)return;
      if(h.lock)return;h.guard=guardWindow(state);h.guardWait=.34;
      h.swing=h.wind=0;h.art=null;
      for(const k in queue)delete queue[k];
      if(e)h.angle=facing(h,e);
      emit('guard',h.x,h.z);return;
    }
    if(key==='heal'){
      if(h.ground===false||!state.tea||h.hp>=100||h.heal||h.stun||h.dash||h.guard||h.wind)return;
      h.heal=.52;emit('drink',h.x,h.z);return;
    }
    if(['hit','heavy','thrust','moon','dodge'].includes(key)){
      if((key==='thrust'||key==='moon')&&(!e||h[key+'Cd']))return;
      for(const k in queue)delete queue[k];
      // Preserve the stick direction of a buffered tap even if released
      // before hit stop or the final few frames of recovery have ended.
      if(key==='dodge')dodgeAim=input.x||input.z?atan2(input.x||0,input.z||0):null;
      queue[key]=BUFFER;consume(input);
    }
  }
  function consume(input){
    if(h.lock||h.stun||h.broken||h.clash||h.dash||h.heal||state.freeze)return;
    // A valid sidestep may replace a raised guard. Preserve the guard
    // cooldown and only lower the blade after checking the cost below.
    if(h.guard&&!queue.dodge)return;
    if(queue.jump&&h.ground){
      delete queue.jump;action('jump',jumpAim);return;
    }
    if(queue.guard){delete queue.guard;action('guard',input);return}
    const toll=(state.equipped===0?16:26)-(state.cleared.includes(0)?3:0),e=state.foes[0];
    const air=h.ground===false&&!!e;
    if(air&&h.airUsed)return;
    if(queue.dodge&&!h.rest&&(!state.arena||h.energy>=toll)){
      delete queue.dodge;h.guard=0;
      if(air){h.airUsed=true;h.airMove='slip'}
      if(state.arena)cost(toll);
      h.dodgeDir=dodgeAim??(e?facing(h,e)+PI:h.angle);
      if(!e)h.angle=h.dodgeDir;
      h.vx=h.vz=0;
      h.dash=.205;h.rest=life.stance===2?.31:.43;h.inv=life.stance===2?.253:.218;h.swing=h.wind=0;h.blocking=false;
      emit('dash',h.x,h.z);return;
    }
    if(h.guard)return;
    if(!air&&queue.hit&&e?.broken&&!state.practice&&dist(h,e)<3.9){
      delete queue.hit;beginFinish(e,true);return;
    }
    const art=queue.thrust?'thrust':queue.moon?'moon':queue.heavy?'heavy':null;
    const expense=art==='thrust'?23:art==='moon'?30:art==='heavy'?24:h.riposte?0:arms[life.weapon].cost;
    if(!(queue.hit||art)||h.cool||h.wind||h.energy<expense)return;
    if(air&&art&&art!=='heavy')return;
    h.airMove=air?(art?'tackle':'leap'):null;
    if(air)h.airUsed=true;
    delete queue[art||'hit'];h.art=art;h.blocking=false;
    if(e)h.angle=facing(h,e);
    else if(input.x||input.z)h.angle=atan2(input.x||0,input.z||0);
    h.focus=!art&&h.riposte>0;h.riposte=0;
    h.wasChaining=!!h.chain;h.combo=h.chain?h.combo%3+1:1;h.chain=.69;
    h.wind=h.windTime=art==='thrust'?.16:art==='moon'?.19:art==='heavy'?.31*arms[life.weapon].speed:h.focus?.049:(h.combo===3?.09:.061)*arms[life.weapon].speed;
    if(air){
      h.wind=h.windTime=art?.167:.127;
      if(art)h.jumpV=min(h.jumpV,-h.lift/h.wind+11*h.wind);
    }
    h.swing=0;h.cool=(art==='heavy'?.73:art?.49:h.focus?.36:h.combo===3?.36:.245)*arms[life.weapon].speed*(life.stance===1?1.23:1);
    if(art){
      if(art!=='heavy')h[art+'Cd']=art==='thrust'?3.4:5.2;
      emit(art,h.x,h.z);
    }
    if(state.arena)cost(expense);
  }
  function step(dt,keys={}){
    if(state.postScene)return;
    if(state.district&&h.z< -135&&!state.arena&&state.phase==='road'&&Ridge.step(state,dt,emit,begin))return;
    life.sense=!!keys.sense&&!state.finisher;
    House.step(state,dt,emit);
    lifeStep(state,dt,emit);
    if(life.sense&&life.pulse>.87){
      life.pulse=0;
      for(const o of audible(state))emit('echo',o.x,o.z,{kind:o.kind,d:dist(h,o)});
    }
    if(state.phase==='finisher'){advanceFinish(dt);return}
    if(!['fight','road'].includes(state.phase))return;
    for(let key of ['listen','use','guard','jump','dodge','hit','heavy','heal','thrust','moon'])if(keys[key])action(key,keys);
    if(state.postScene||state.line||state.execution)return;
    if(state.phase==='ending'||state.phase==='finisher')return;
    state.time+=dt;
    if(state.freeze>0){state.freeze=max(0,state.freeze-dt);return}
    let x=keys.x||0,z=keys.z||0,m=hypot(x,z),e=state.foes[0];
    const hx=h.x,hz=h.z,ex=e?.x,ez=e?.z;
    if(state.district&&!e)Reed.vertical(state,dt,emit);
    else flight(h,dt);
    if(e)flight(e,dt);
    if(state.listening&&!m)return;
    state.listening=false;
    if(h.heal&&h.heal<=dt){
      h.hp=min(100,h.hp+(state.cleared.includes(2)?56:46));state.tea--;emit('healed',h.x,h.z);
    }
    if(e&&life.zones.length){
      for(const zone of life.zones)if((zone.life-=dt)<=0&&dist(h,zone)<zone.radius&&!(h.lift>.36)&&!h.inv&&!h.dash)hurt(16,e);
      life.zones=life.zones.filter(z=>z.life>0);
      if(state.phase==='dead')return;
    }
    tickDown(h,['lock','precision','swing','chain','cool','hurt','dash','rest','guardWait','inv','delay','stun',
      'riposte','heal','clash','pressure','autoWait','thrustCd','moonCd','evade'],dt);
    for(const p of state.foes.length?[h,e]:[h]){
      recoil(p,dt);
      p.bind=max(0,(p.bind||0)-dt);
      const ready=p.guard||p===h&&keys.hold&&e&&!h.dash&&!h.wind&&!h.swing&&!h.stun;
      p.brace=(p.brace||0)+((ready?1:0)-(p.brace||0))*(1-Math.exp(-(ready?38:16)*dt));
    }
    h.blocking=!!(keys.hold&&e&&!h.heal&&!h.dash&&!h.broken&&!h.wind&&!h.swing&&!h.stun);
    recover(h,dt);
    if(!h.delay)h.energy=min(100,h.energy+dt*((state.equipped===3?54:36)+(state.cleared.includes(4)?6:0)+(state.reeds.bits===7?4:0)));
    // Sample both edges before either damage event. A bind is neutral,
    // never a free precision parry and never a second hit after damage.
    if(e?.wind&&h.wind&&max(e.wind,h.wind)<.049&&!h.guard&&!h.blocking&&
        !['quake','tackle'].includes(e.move)&&h.airMove!=='tackle'){
      const meet=steelContact(h,e,life.weapon,dt,state.district?Reed.land:(x,z)=>height(z));
      if(meet){
        h.wind=e.wind=0;e.wait=.35;e.follow=false;h.cool=.18;
        clash(e,'steel',meet);pressure(h,9);pressure(e,14);
        push(h,e.angle,.14);push(e,h.angle,.18);
      }
    }
    if(h.wind){
      h.wind=max(0,h.wind-dt);
      if(e){
        const gap=dist(h,e),reach=h.airMove==='tackle'?1.16:life.weapon===3&&!h.focus?2.65:1.65;
        // Accelerate into the last few centimetres, with no overshoot.
        const progress=1-h.wind/h.windTime;
        const speed=(h.airMove==='tackle'?12:h.airMove==='leap'?7:h.art==='thrust'?20:h.focus?13:5)*(.48+.87*sin(PI*progress));
        if(gap>reach)move(h,h.angle,min(gap-reach,dt*speed));
      }
      if(!h.wind){strike(e);if(state.phase==='finisher')return}
    }
    consume(keys);
    if(state.phase==='finisher')return;
    for(let key in queue)if((queue[key]-=dt)<=0)delete queue[key];
    const free=!h.dash&&!h.stun&&!h.clash&&!h.broken;
    const indoors=House.inside(state);
    const speed=indoors?(keys.run?4.65:3.12):h.swim?2.96:h.heal?1.4:h.wind||h.swing||h.blocking?2.8:life.stealth?1.94:!e&&keys.run?7.65:e&&life.stance===0?5.87:5.4;
    h.onIce=state.district&&!e&&state.reeds.sky===2&&Reed.land(h.x,h.z)<0;
    const nearPorch=House.built(state)&&!indoors&&abs(h.x-5.5)<1.38&&h.z>-.6;
    const pace=locomotion(h,free?x:0,free?z:0,nearPorch?min(speed,(keys.run?4.65:3.12)+max(0,h.z)*1.46):speed,dt,h.ground!==false);
    h.moving=free&&pace>.05;life.run=pace>6;
    if(h.dash){
      // Ease out on the trailing foot and carry a held direction into the run.
      const u=h.dash/.205;
      move(h,h.dodgeDir,dt*(2+17*sin(PI*u)));
      if(h.dash<.05&&m){
        const carry=clamp(1-h.dash/.05)*min(3.4,speed)/max(1,m);
        h.vx=x*carry;h.vz=z*carry;
      }
      if(e)h.angle=turnTo(h.angle,facing(h,e),1-Math.exp(-dt*22));
    }
    else if(h.moving){
      const dir=atan2(h.vx,h.vz);
      if(!h.swing&&!h.guard&&!h.wind)h.angle=turnTo(h.angle,e?facing(h,e):dir,1-Math.exp(-dt*(e?34:23)));
      const beforeX=h.x,beforeZ=h.z;
      move(h,dir,dt*pace);
      const stepSize=hypot(h.x-beforeX,h.z-beforeZ);
      if(stepSize<.00001){h.moving=false;h.gait*=Math.exp(-24*dt)}
      const prev=floor(h.walk/PI);
      h.walk+=stepSize*(h.swim?1.72:2.34-.42*h.lean);
      if(prev!==floor(h.walk/PI)&&h.ground!==false)emit(House.inside(state)?'wood':state.district?Reed.foot(h,state.reeds.sky):crossing(h.z)?'wood':onLake(h)?'splash':skyAt(state).snow?'snowStep':life.rainwater>.24?'mud':'foot',h.x,h.z);
    }else if(e&&!h.swing&&!h.wind)h.angle=turnTo(h.angle,facing(h,e),1-Math.exp(-dt*34));
    h.guard=max(0,h.guard-dt);
    if(e){
      const oldX=e.x,oldZ=e.z;
      enemy(e,dt);
      // Separate walking from knockback, aerial moves and body separation.
      if(e.moving&&!e.lift&&!e.dash&&!e.stun){
        const travel=hypot(e.x-oldX,e.z-oldZ),before=floor(e.walk/PI);
        e.moving=travel>.00001;
        e.walk+=travel*2.82;
        if(floor(e.walk/PI)!==before)emit('bamboo',e.x,e.z);
      }
      const smooth=1-Math.exp(-dt*21);
      e.vx=(e.vx||0)*(1-smooth)+(e.x-oldX)/dt*smooth;
      e.vz=(e.vz||0)*(1-smooth)+(e.z-oldZ)/dt*smooth;
      e.gait=(e.gait||0)+(clamp(hypot(e.vx,e.vz)/3)- (e.gait||0))*smooth;
      if(dist(h,e)<1.15&&!h.dash&&!e.clash)move(e,facing(h,e),1.15-dist(h,e));
    }
    followThrough(h,dt,hx,hz);
    if(e)followThrough(e,dt,ex,ez);
    if(state.waypoint&&state.waypoint.type!=='stone'&&dist(h,state.waypoint)<1.1)state.waypoint=null;
  }
  return Object.assign(state,{order:cmd=>foxOrder(state,cmd,emit),travel,toPost,toRidge,answerPost,trial,step,action,save,equip,nearby,target});
}
