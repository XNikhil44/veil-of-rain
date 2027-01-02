// Pawprints. Only collected keepsakes persist. An interrupted outing can
// always be started again, independently of campaign objectives and combat RNG.
const keepsakes=[
 ['Cedar cone',-3.3,-1.25,'A squirrel hid this in the seam of your old sandal.'],
 ['River shell',-12.4,-17.7,'Under the shell you hear the ferry rope pulling tight.'],
 ['Reed whistle',7.3,-37.6,'A child has carved two tiny ears into the stem.'],
 ['Snow bell',5.6,-62.7,'A bell from a red collar. It still rings under the snow.'],
 ['Koi scale',-4.6,8.4,'A flash of amber, carried all the way from the shallows.'],
 ['Tile charm',7,10.7,'Two paw prints dried in clay before the roof was fired.']
].map(([name,x,z,line],i)=>({name,x,z,line,i,district:i>=4,type:'keepsake'}));
function wildState(r,s){
  r.keepsakes=validList(s.keepsakes,keepsakes.length);
  r.fetches=clamp(s.fetches|0,0,9999);
  r.deer=[[-4,-4],[-6,-13],[24,-34],[-27,-62],[12,-58]].map(([x,z],i)=>
    ({x,z,home:{x,z},a:i,phase:i*2,speed:0,alarm:0,graze:0}));
  r.flocks=[[-1.5,1],[-8,-17],[10,-39],[32,-35],[-32,-14],[6,-64],[-2,10],[5,8]]
    .map(([x,z],i)=>({x,z,district:i>=6,flight:0,away:0}));
  Object.assign(r.fox,{speed:0,tailPhase:0,sit:0,curl:0,ears:0,nose:0,happy:0,head:0,pause:0,
    mode:'follow',act:'',clock:0,contact:0,paws:[],lastStep:0,attention:0,lead:null});
}
function stopOuting(g){
  const r=g.life,f=r.fox;
  Object.assign(f,{mode:'follow',lead:null,route:null,toy:null,act:'',contact:0,clock:0,pause:0,dig:0});
  r.mood=0;g.hero.affection=null;g.hero.throwing=0;
}
function foxLand(g,x,z){return g.district?max(g.reeds.sky===2?.018:-5,Reed.land(x,z)):height(z)+House.level(g,x,z)}
function dryPaws(g,x,z,solid=true){
  if(g.district&&z< -135)return Ridge.walkable(x,z);
  if(g.district&&z< -109&&!Post.has(g,4))return false;
  if(g.district&&z< -26&&Post.passable(x,z,Post.has(g,3)))return true;
  if(g.district){
    const y=foxLand(g,x,z);
    return hypot(x,z)<28.8&&(g.reeds.sky===2||Reed.land(x,z)>.08)&&Reed.roof(x,z)<0&&
      (!solid||!Reed.obstruction(g,x,z,y+.02,y+.72,.17));
  }
  return x>-40.8&&x<40.8&&z>-69.9&&z<6.9&&(!crossing(z)||fords.some(u=>abs(x-u)<1.42));
}
function beside(p,right,forward){
  return {x:p.x+right*cos(p.angle)+forward*sin(p.angle),z:p.z-right*sin(p.angle)+forward*cos(p.angle)};
}
// Route around the lake and occupied lots only when a command is given.
// Smooth the grid path to straight, traversable stretches between bends.
function clearTrail(g,a,b,guide=false){
  // Sample the exact lip too. A quarter-metre step can skip a bridge corner.
  if(g.district&&a.z!==b.z)for(const z of [-73.8,-62.2]){
    const t=(z-a.z)/(b.z-a.z);
    if(t>0&&t<1&&!dryPaws(g,a.x+t*(b.x-a.x),z+Math.sign(-68-z)*.001))return false;
  }
  const n=Math.ceil(dist(a,b)*6);
  for(let i=1;i<=n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
    if(!dryPaws(g,x,z))return false;
    if(guide&&g.district&&z>=-26){
      const y=foxLand(g,x,z);
      if(Reed.obstruction(g,x,z,y+.045,y+1.63,.46))return false;
    }
  }
  return true;
}
function reedTrail(g,from,goal){
  if(clearTrail(g,from,goal,true))return [goal];
  const open=[from],seen=new Set();
  for(let k=0;k<open.length;k++){
    const p=open[k];
    if(dist(p,goal)<1.5&&clearTrail(g,p,goal,true)){
      const route=[goal];
      for(let n=p;n.prev;n=n.prev)if(!clearTrail(g,n.prev,route[0],true))route.unshift(n);
      return route;
    }
    for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
      const q={x:round(p.x)+dx,z:round(p.z)+dz,prev:p},key=q.x*192+q.z;
      if(seen.has(key)||!clearTrail(g,p,q,true))continue;
      seen.add(key);open.push(q);
    }
  }
  return null;
}
function foxOrder(g,cmd,emit=()=>{}){
  const r=g.life,h=g.hero,f=r.fox;
  f.accepted=false;
  if(g.phase!=='road'||r.ambient||g.arena||g.execution||g.line)return '';
  if(h.swim||h.ground===false||g.district&&(Reed.roof(h.x,h.z)>0&&h.y>3||!dryPaws(g,h.x,h.z)))return 'Return to open ground first.';
  if(h.wind||h.swing||h.dash||h.heal)return 'Let your stance settle first.';
  let mark,toy,route;
  if(cmd==='seek'){
    if(g.district&&Ridge.active(g)){
      const tile=Ridge.tile(h.x,h.z);
      const o=tile===3||tile===4?Ridge.stops[tile+1]:
        tile===0&&!Ridge.has(g,4)?Ridge.rings[4]:tile===1&&!Ridge.has(g,5)?Ridge.rings[6]:null;
      if(!o)return 'Try the western edge of Kite Landing or the east of Storm Loom.';
      mark={...o,z:o.z+.98,stop:o};
    }else if(g.district&&Post.active(g)){
      const clues=Post.has(g,0)?[6,7].filter(i=>!Post.has(g,i)):[0];
      if(!clues.length)return 'Both memories are home. Follow the compass to finish the letter.';
      const stop=closest(h,clues.map(i=>Post.stops[i]));
      mark={...stop,z:stop.z+1,stop};
    }else mark=closest(h,keepsakes.filter(o=>o.district===g.district&&!r.keepsakes.includes(o.i)));
    if(mark&&g.district){
      route=reedTrail(g,h,mark);
      if(!route)return 'Swim back to the mainland to find this trail.';
    }
    if(!mark)return r.keepsakes.length===6?'All six sounds are home.':'Try the other side of Reed Pass.';
  }
  if(cmd==='fetch'){
    for(const a of [.55,-.55,0,1.45,-1.45,PI]){
      const end=beside({...h,angle:h.angle+a},0,4.75);
      if([.2,.4,.6,.8,1].every(k=>dryPaws(g,h.x+(end.x-h.x)*k,h.z+(end.z-h.z)*k))){
        toy={...end,start:beside(h,.26,.3),age:0,carried:false};break;
      }
    }
    if(!toy)return 'Find a wider patch of dry ground.';
  }
  if(g.listening)g.action('listen');
  stopOuting(g);
  f.waiting=false;f.accepted=true;f.mode=cmd;f.lead=mark;f.toy=toy;f.route=route;
  if(route&&!clearTrail(g,f,route[0]))route.unshift({x:h.x,z:h.z});
  if(cmd==='stay')f.anchor={x:f.x,z:f.z};
  if(cmd==='call'){f.mode='follow';f.pause=4.5;emit('whistle',h.x,h.z)}
  else emit('yip',f.x,f.z);
  return cmd==='call'?r.name+' is coming back.':cmd==='stay'?r.name+' will wait here.':
    cmd==='seek'?'Follow '+r.name+' and listen for a scratch.':'Bring it back, '+r.name+'!';
}
function digSpot(g){
  const f=g.life.fox;
  return f.lead&&!f.lead.stop&&f.dig>=.85&&dist(g.hero,f.lead)<1.95?f.lead:null;
}
function collectEcho(g,emit){
  const o=digSpot(g);
  if(!o)return false;
  const r=g.life;
  if(!r.keepsakes.includes(o.i))r.keepsakes.push(o.i);
  stopOuting(g);r.fox.pause=3;r.mood=2.8;r.emotion='◆';
  emit('keepsake',o.x,o.z,o.i);emit('story',o.x,o.z,o.name+' · '+o.line);
  emit('save',o.x,o.z);return true;
}
function wildlife(g,dt,env,emit){
  const r=g.life,h=g.hero,t=r.elapsed;
  if(!g.district)for(const a of r.deer){
    const d=dist(a,h),danger=d<(h.swing||h.dash?7:h.stealth?1.55:h.moving?4.8:2.6);
    if(danger&&!a.alarm)emit('hoof',a.x,a.z);
    a.alarm=danger?1.65:max(0,a.alarm-dt);a.flee=!!a.alarm;
    const home=dist(a,a.home)>5,graze=!a.flee&&!home&&sin(t*.62+a.home.x)>.04;
    const aim=a.flee?facing(h,a):home?facing(a,a.home):a.home.z+.91*sin(t*.33);
    a.a=turnTo(a.a,aim,dt*(a.flee?12:2));
    a.speed+=((a.flee?5.1:home?1.73:graze?0:.54)-a.speed)*(1-Math.exp(-dt*6));
    a.graze+=(Number(graze)-a.graze)*(1-Math.exp(-dt*5));
    const x=a.x+dt*a.speed*sin(a.a),z=a.z+dt*a.speed*cos(a.a);
    if(dryPaws(g,x,z)&&!crossing(z)&&dist({x,z},a.home)<12){a.x=x;a.z=z}
    else a.a+=PI*dt;
    a.phase+=a.speed*dt*3.6;
  }
  for(const b of r.flocks)if(b.district===g.district){
    const d=dist(h,b);
    if(d<(h.stealth?1.15:r.run||h.swing||h.dash?5:2.1)||env.storm){
      if(!b.away&&b.flight<.2&&d<9)emit('flutter',b.x,b.z);
      b.away=3.3;
    }else b.away=max(0,b.away-dt);
    b.flight=clamp(b.flight+dt*(b.away?.72:-.37));
  }
}
function foxStep(g,dt,env,emit){
  const r=g.life,h=g.hero,f=r.fox,t=r.elapsed;
  const d=dist(f,h),close=d<1.6,camp=closest(h,camps);
  const easeBy=(key,to,k)=>f[key]+=(to-f[key])*(1-Math.exp(-dt*k));
  if(g.indoorTrail&&!House.inside(g))g.indoorTrail=null;
  const wait=g.district&&(h.swim||Reed.roof(h.x,h.z)>0&&h.y>3||!dryPaws(g,h.x,h.z));
  f.pause=max(0,f.pause-dt);f.attention=max(0,f.attention-dt);
  f.alert=!!g.arena;f.find=f.shelter=f.sleep=false;
  let target=beside(h,-.87,-1.05),sit=false,happy=false,sniff=false,face=false;
  if(f.act&&(h.moving&&hypot(h.vx,h.vz)>.5||h.swing||h.wind||h.ground===false||g.listening))stopOuting(g);
  if(f.act){
    const point=beside(h,.34,.87);
    if(!dryPaws(g,point.x,point.z))h.angle+=dt*6;
  }
  if(f.alert)target={x:g.arena.x-4.35,z:g.arena.z+2};
  else if(wait||f.mode==='stay'){
    target=wait?f:f.anchor;sit=true;face=true;
  }else if(g.listening){
    target=answered(r,6)?beside(h,.56,.19):!g.district&&r.decor[4]&&dist(h,camps[0])<3.1?{x:4.3,z:2.58}:beside(h,.83,-.23);
    f.sleep=true;
  }else if(f.act){
    target=beside(h,.34,.87);face=true;
    if(dist(f,target)<.12){
      const prev=f.clock;f.clock+=dt;happy=true;sit=true;
      if(prev<.57&&f.clock>=.57)emit(f.act==='feed'?'nibble':'fur',f.x,f.z);
      if(prev<1.42&&f.clock>=1.42)emit('foxBreath',f.x,f.z);
      if(f.clock>2.45){f.act='';f.pause=2.4}
    }
  }else if(f.toy){
    const b=f.toy,prev=b.age;b.age+=dt;
    if(prev<.28){
      const [side,up,reach]=motion('toss',min(.28,b.age)/.6);
      b.start=beside(h,side,reach);b.height=foxLand(g,h.x,h.z)+up;
      if(b.age>=.28)emit('toss',h.x,h.z);
    }
    if(prev<.98&&b.age>=.98)emit('coneLand',b.x,b.z);
    target=b.age<.24?f:b.carried?beside(h,.4,.88):b;
    happy=true;
    if(!b.carried&&b.age>=.98&&dist(f,b)<.32){
      b.carried=true;emit('snuffle',b.x,b.z);
    }else if(b.carried&&dist(f,h)<1.26){
      r.fetches=min(9999,r.fetches+1);stopOuting(g);
      if(answered(r,7))emit('twoTaps',f.x,f.z);f.pause=2.6;r.mood=2;r.emotion='♥';
      emit('yip',f.x,f.z);emit('story',h.x,h.z,r.name+' brought the cone back.  ·  '+r.fetches+' returned');
      emit('save',h.x,h.z);
    }
  }else if(f.lead){
    const o=f.lead,at=dist(f,o)<.35;
    if(at){
      const old=f.dig;f.dig+=dt;sniff=true;target=o;f.find=true;
      if(old<.12&&f.dig>=.12||old<.51&&f.dig>=.51)emit('scratch',o.x,o.z);
      if(old<.85&&f.dig>=.85)emit('yip',o.x,o.z);
      if(f.dig>.9){sit=true;face=true;sniff=false}
    }else if(d>5.4||f.waiting&&d>3.2){
      f.waiting=true;target=f;face=true;sit=true;
    }else{
      f.waiting=false;sniff=true;
      if(f.route){
        while(f.route.length>1&&dist(f,f.route[0])<.12&&clearTrail(g,f,f.route[1],true)){
          // At a bend, let the traveller round the same corner before
          // leading them down the next segment.
          if(h.z>=-26&&d>1.01){sit=true;face=true;break}
          f.route.shift();
        }
        target=f.route[0];
      }else target=nextTurn(f,o);
    }
  }else if(House.inside(g)){
    // Follow a short trail rather than circling the hero every time they turn.
    const trail=g.indoorTrail||(g.indoorTrail=[]);
    if(!trail.length||dist(trail[trail.length-1],h)>.12)trail.push({x:h.x,z:h.z});
    if(trail.length>7)trail.shift();
    target=trail[0];face=true;sit=!h.moving;
  }else if(f.pause){
    target=beside(h,.75,.44);face=true;happy=true;
  }else if(!g.district){
    const loot=closest(h,ruins.filter(b=>!r.memories.includes(b.i)));
    if(r.mood&&r.emotion==='♪'){target={x:camp.x+1.5*sin(t*4),z:camp.z+1.5*cos(t*4)};happy=true}
    else if(loot&&dist(h,loot)<5.9){target=loot;f.find=true;sniff=true}
    else if(env.rain>.4&&dist(h,camp)<5.3){target={x:camp.x+1.45,z:camp.z-1};f.shelter=true;sit=true}
    else if(crossing(h.z))target={x:h.x+.38,z:h.z+.61};
    else if(!h.moving){sit=true;face=true}
  }
  // On leaving water the fox rejoins on the new shore. Never run
  // along the bottom of the lake or through a house.
  if(g.district&&!wait&&!g.arena&&f.mode!=='stay'&&d>1.1){
    const shallow=[.25,.5,.75].some(k=>!dryPaws(g,h.x+(f.x-h.x)*k,h.z+(f.z-h.z)*k,false));
    if((shallow||!dryPaws(g,f.x,f.z,false))&&dryPaws(g,h.x,h.z)){
      f.x=h.x;f.z=h.z;f.paws=[];
      if(f.lead){
        f.route=reedTrail(g,h,f.lead);
        if(!f.route)stopOuting(g);
        return;
      }
    }
  }
  if(d>13&&!wait&&f.mode!=='stay'&&!f.alert&&dryPaws(g,h.x,h.z)){
    f.x=h.x;f.z=h.z;f.paws=[];f.waiting=false;
  }
  // Paws always approach the mark, even while the body turns to greet the hero.
  // Follow on the dry side of a post rather than teleporting through it.
  // If the shoulder mark itself is occupied, wait at a nearby clear mark.
  if(g.district&&h.z>=-26&&!dryPaws(g,target.x,target.z)&&dryPaws(g,target.x,target.z,false)&&!f.act&&!f.toy&&!f.lead){
    const choices=[beside(h,.87,-1.05),beside(h,-.85,.4),beside(h,.85,.4),beside(h,0,-1.25)].filter(p=>dryPaws(g,p.x,p.z));
    target=closest(target,choices)||f;
  }
  const gap=dist(f,target);
  let travel=facing(f,target);
  const look=gap>.11?travel:face||f.alert?facing(f,h):f.angle;
  const turn=turnTo(f.angle,look,1-Math.exp(-dt*11))-f.angle;
  f.angle+=clamp(turn,-9*dt,9*dt);
  easeBy('speed',gap<.06?0:min(gap*5.5,gap>3?8.6:f.lead?3.85:5.5),13);
  if(gap<.06&&f.speed<.02)f.speed=0;
  let step=gap<.012?0:min(gap,f.speed*dt);
  if(step>0){
    let x=f.x+step*sin(travel),z=f.z+step*cos(travel);
    if(g.district&&f.z>=-26&&!dryPaws(g,x,z)&&dryPaws(g,x,z,false)){
      // Keep the chosen side while skirting a stem; do not flip sides each frame.
      const side=f.detour||1;
      for(const a of [side*.55,side*1.1,side*1.55,side*2,-side*.55,-side*1.1,-side*1.55]){
        const nx=f.x+step*sin(travel+a),nz=f.z+step*cos(travel+a);
        if(dryPaws(g,nx,nz)){x=nx;z=nz;f.detour=Math.sign(a);break}
      }
    }else f.detour=0;
    const ox=f.x,oz=f.z;
    if(dryPaws(g,x,z)){f.x=x;f.z=z}
    else if(!g.district&&crossing(z)){
      const bridge=closest(f,fords.map(x=>({x,z})));
      f.x+=clamp(bridge.x-f.x,-step,step);
    }else step=0;
    step=hypot(f.x-ox,f.z-oz);
    if(!step)easeBy('speed',0,18);
  }
  f.walk+=step*4.75;
  if(step&&floor(f.walk/PI)!==f.lastStep){
    f.lastStep=floor(f.walk/PI);
    if(d<5&&!f.alert&&r.answers[8]===1&&f.lastStep%8===0)emit('tinyBell',f.x,f.z);
    if(d<6&&!f.alert&&f.lastStep%2===0)emit('paw',f.x,f.z,House.underRoof(g,f.x,f.z)?'wood':env.snow?'snow':env.rain>.3?'wet':'dry');
    f.paws.push({x:f.x,z:f.z,t,a:f.angle,j:f.lastStep%2?1:-1});
  }
  while(f.paws.length>16||f.paws.length&&t-f.paws[0].t>4)f.paws.shift();
  if(!f.attention&&!h.moving&&close&&!f.alert&&!f.sleep&&!f.act){
    f.attention=9+2*sin(t);emit('snuffle',f.x,f.z);
  }
  easeBy('sit',sit&&gap<.18?1:0,8);
  easeBy('curl',f.sleep&&gap<.24?1:0,4);
  easeBy('nose',sniff?1:0,8);easeBy('happy',happy?1:0,6);
  advanceTail(f,dt);
  easeBy('ears',f.alert?1:f.sleep?-.8:0,9);
  easeBy('head',clamp(atan2(sin(facing(f,h)-f.angle),cos(facing(f,h)-f.angle)),-.63,.63)*(face||close?1:0),9);
  const u=clamp(f.clock/2.45);
  f.contact=f.act?clamp(u*4)*clamp((1-u)*4):0;
  h.affection=f.act&&f.contact?{u,fox:f,feed:f.act==='feed',y:foxLand(g,f.x,f.z)}:null;
  h.throwing=f.toy&&f.toy.age<.6?f.toy.age/.6:0;
}

// Integrate wag speed once per simulation step. A change in mood must
// not multiply all the time elapsed since the start of a journey.
function advanceTail(f,dt){
  f.tailPhase=(f.tailPhase+dt*(3+5*f.happy))%(2*PI);
}
