// Fixed-step simulation. Rendering, sound playback and storage are subscribers.
function journey(quiet=false,stage=0,emit=()=>{}){
  const start=stage?shrines[stage-1].z+1.7:3.25;
  const hero={x:0,z:start,angle:PI,hp:100,walk:0,moving:false,swing:0,
    combo:0,chain:0,cool:0,hurt:0,dash:0,rest:0,guard:0,guardWait:0,inv:0};
  const state={hero,quiet,stage,foes:[],phase:'road',time:0,kills:0,parries:0,
    listening:false,clear:0};
  function foe(x,z,hp,kind,delay){
    return {x,z,hp,maxHp:hp,angle:0,kind,wait:delay,wind:0,stun:0,walk:0,
      moving:false,hurt:0,swing:0,pulse:false,turn:0};
  }
  function ring(){
    if(state.phase!=='road')return;
    const z=shrines[state.stage].z;
    if(hypot(hero.x,hero.z-z)>3.15)return;
    emit('bell',0,z);
    if(quiet){complete();return}
    state.phase='fight';
    state.foes=[
      [foe(2.8,z+3.7,86,'shade',1.2)],
      [foe(-3,z+3.9,79,'shade',1),foe(3,z+4,72,'reed',2.35)],
      [foe(2.35,z+5.4,364,'warden',1.4)]
    ][state.stage];
  }
  function complete(){
    state.stage++;
    hero.hp=100;hero.inv=.8;hero.hurt=0;
    state.phase=state.stage===3?'ending':'road';
    state.clear=state.stage===3?3:0;

    emit('clear',hero.x,hero.z,state.stage);
  }
  function constrain(p){
    const back=state.phase==='fight'?shrines[state.stage].z+8.6:6.7;
    const limit=shrines[min(state.stage,2)].z+.82;
    p.z=clamp(p.z,limit,back);
    let bound=4.88;
    for(let b of bridges)bound=min(bound,1.49+max(0,abs(p.z-b)-4)*1.55);
    p.x=clamp(p.x,-bound,bound);
    for(const z of [-3.5,-36,-60]){
      if(abs(p.z-z)<.66&&abs(abs(p.x)-2.25)<.65){
        p.x=Math.sign(p.x)*(abs(p.x)<2.25?1.6:2.9);
      }
    }
  }
  function move(p,a,v){p.x+=sin(a)*v;p.z+=cos(a)*v;constrain(p)}
  function step(dt,keys={}){
    state.time+=dt;
    if(state.phase==='dead'||state.phase==='won')return;
    if(state.phase==='ending'){
      if((state.clear-=dt)<=0)state.phase='won';
      hero.moving=false;hero.swing=0;
      return;
    }
    if(state.phase==='road'&&keys.listen){
      state.listening=!state.listening;
      hero.moving=false;hero.dash=hero.swing=hero.guard=0;
    }
    if(state.listening){
      if(!keys.x&&!keys.z&&!keys.dodge&&!keys.hit&&!keys.use)return;
      state.listening=false;
    }
    for(let k of ['swing','cool','chain','hurt','dash','rest','guard','guardWait','inv'])
      hero[k]=max(0,hero[k]-dt);
    if(keys.use)ring();
    if(state.phase==='ending')return;
    const dx=keys.x||0,dz=keys.z||0,m=hypot(dx,dz),dir=m?atan2(dx,dz):hero.angle;
    if(keys.dodge&&!hero.rest&&!hero.guard){
      hero.dash=.23;hero.rest=.86;hero.inv=.32;hero.angle=dir;hero.swing=0;
      emit('dash',hero.x,hero.z);
    }
    if(keys.guard&&!quiet&&!hero.guardWait&&!hero.dash){
      hero.guard=.29;hero.guardWait=.81;hero.swing=0;
      emit('guard',hero.x,hero.z);
    }
    const distance=e=>hypot(hero.x-e.x,hero.z-e.z);
    hero.moving=m>0&&!hero.dash;
    if(hero.dash)move(hero,hero.angle,dt*11.4);
    else if(m){
      if(!hero.swing)hero.angle=dir;
      move(hero,dir,dt*(hero.guard?1.9:hero.swing?2.4:4.52)*min(1,m));
      let last=floor(hero.walk/PI);
      hero.walk+=dt*11.4;
      if(last!==floor(hero.walk/PI))emit(crossing(hero.z)?'wood':'foot',hero.x,hero.z);
    }
    if(keys.hit&&!quiet&&!hero.dash&&!hero.guard&&!hero.cool){
      let near=state.foes.slice().sort((a,b)=>distance(a)-distance(b))[0];
      if(near&&distance(near)<3.7)hero.angle=atan2(near.x-hero.x,near.z-hero.z);
      hero.combo=hero.chain?(hero.combo%3)+1:1;
      hero.swing=.26;hero.cool=hero.combo===3?.59:.36;hero.chain=.94;
      emit('slash',hero.x,hero.z);
      for(let e of state.foes){
        const dot=sin(hero.angle)*(e.x-hero.x)+cos(hero.angle)*(e.z-hero.z);
        if(distance(e)>2.55||(dot<-.1&&hero.combo!==3))continue;
        e.hp-=(hero.combo===3?33:19)*(e.kind==='warden' && e.wind ? .45 : 1);
        e.hurt=.13;
        if(!e.wind&&e.kind!=='warden')move(e,hero.angle,.12);
        emit('cut',e.x,e.z);
      }
    }
    if(state.phase!=='fight')return;
    state.foes=state.foes.filter(e=>{
      if(e.hp>0)return true;
      state.kills++;emit('release',e.x,e.z);return false;
    });
    if(!state.foes.length){complete();return}
    for(let e of state.foes){
      const boss=e.kind==='warden',fast=e.kind==='reed'||(boss&&e.hp<132);
      e.moving=false;
      for(let k of ['stun','wait','hurt','swing'])e[k]=max(0,e[k]-dt);
      if(e.stun)continue;
      if(e.wind>0){
        e.wind=max(0,e.wind-dt);
        if(e.wind)continue;
        e.swing=.26;e.wait=fast?.83:1.24;
        const front=sin(e.angle)*(hero.x-e.x)+cos(e.angle)*(hero.z-e.z);
        emit('slash',e.x,e.z);
        if(distance(e)>e.reach||(!e.pulse&&front<0)||hero.inv)continue;
        if(hero.guard){
          e.stun=1.66;e.hp-=24;hero.guardWait=0;hero.inv=.4;
          hero.hp=min(100,hero.hp+10);state.parries++;
          emit('parry',e.x,e.z);
        }else{
          hero.hp=max(0,hero.hp-(boss?33:19));
          hero.hurt=.33;hero.inv=.72;hero.chain=0;
          move(hero,atan2(hero.x-e.x,hero.z-e.z),.63);
          emit('wound',hero.x,hero.z);
          if(!hero.hp){state.phase='dead';return}
        }
      }else if(!e.swing){
        e.angle=atan2(hero.x-e.x,hero.z-e.z);
        if(distance(e)<(boss?2.6:2.05)&&!e.wait){
          e.turn++;e.pulse=boss&&e.turn%2===0;
          e.reach=e.pulse?3.8:boss?3:2.4;
          e.duration=e.pulse?1.08:fast?.59:.89;
          e.wind=e.duration;
          emit('warn',e.x,e.z);
        }else if(distance(e)>(boss?2.15:1.65)){
          move(e,e.angle,dt*(fast?3.3:2.18));
          e.moving=true;e.walk+=dt*8;
        }
      }
      for(let p of [hero,...state.foes]){
        if(e===p)continue;
        let d=hypot(e.x-p.x,e.z-p.z);
        if(d<.9)move(e,atan2(e.x-p.x,e.z-p.z),.9-d);
      }
    }
  }
  return Object.assign(state,{step});
}
if(typeof module!=='undefined'&&module.exports)module.exports={journey,shrines};
