// Godot's cubic tracks are baked at 120 Hz in signed 1/10000 units.
function motion(name,fraction){
  const track=motions[name],n=track.length/3-1,f=clamp(fraction)*n;
  const i=min(floor(f),n-1),k=f-i;
  return [0,1,2].map(j=>(track[3*i+j]*(1-k)+track[3*i+j+3]*k)/10000);
}
// Project each unique Blender vertex once, then reuse it across the indexed
// triangles. A shared material slot carries the guardian's garment colour.
function dress(name,transform,dye,stain=0,bladeLight=false){
  const [points,faces]=armour[name],verts=Array(points.length),screen=Array(points.length);
  for(let i=0;i<points.length;i++){
    const p=points[i];
    const q=transform(p[0],p[1],p[2]);
    verts[i]=q;if(!target.triangle)screen[i]=project(q);
  }
  for(const [a,b,c,mat] of faces){
    let colour=mat===12?dye:armour.palette[mat];
    if(name==='katana'&&mat>=13){
      if(bladeLight)colour=0xffb976;
      if(stain&&points[a][2]>.83+.12*cos(a))colour=mix(colour,0x991122,stain*.86);
    }
    const u=verts[a],v=verts[b],w=verts[c];
    const ax=v[0]-u[0],ay=v[1]-u[1],az=v[2]-u[2];
    const bx=w[0]-u[0],by=w[1]-u[1],bz=w[2]-u[2];
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
    const light=abs(-.56*x+.71*y+.41*z)/Math.sqrt(x*x+y*y+z*z+1e-16);
    const tone=mat===14||mat===8?1.1:.64+.56*light;
    if(target.triangle)tri(u,v,w,shade(colour,tone));
    else face(screen[a],screen[b],screen[c],shade(colour,tone));
  }
}
// Articulated low-poly models in world coordinates. Each limb has a fixed
// upper and lower length and a pole vector to orient the knee or elbow.
const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul3=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
const norm3=v=>mul3(v,1/(hypot(...v)||1));
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lerp3=(a,b,t)=>add3(a,mul3(sub3(b,a),t));
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function joint(a,b,pole,length){
  const line=sub3(b,a),n=norm3(line);
  const bend=norm3(cross3(n,cross3(pole,n)));
  return add3(lerp3(a,b,.5),mul3(bend,Math.sqrt(max(0,length**2-(hypot(...line)*.5)**2))));
}
// Mesh rings normal to an arbitrary bone. The final face closes the end.
function bone(a,b,r,s,color,n=6){
  const axis=norm3(sub3(b,a));
  const u=norm3(cross3(axis,abs(axis[1])>.88?[0,0,1]:[0,1,0])),v=cross3(axis,u);
  let prev,tip;
  for(let j=0;j<=n;j++){
    const q=j*tau/n,dir=add3(mul3(u,cos(q)),mul3(v,sin(q)));
    const A=add3(a,mul3(dir,r)),B=add3(b,mul3(dir,s));
    if(j){
      quad(prev,A,B,tip,shade(color,.8-.18*dir[0]+.24*dir[1]+.12*dir[2]));
      if(s)tri(tip,B,b,shade(color,1.06));
    }
    prev=A;tip=B;
  }
}
// Sample the same sword path at impact (time 0) and along its trail.
// Units are seconds, radians and metres in the actor's local frame.
// Each key stores blade yaw, pitch, grip XYZ and shoulder twist.
function readySword(p){
  const lift=ease((p.lift||0)/.87);
  // Draw the blade back beside the shoulder during takeoff. The first
  // sample of the next swing starts at the same grip instead of snapping.
  return [1.08-.28*lift,-.21+.94*lift,.26-.11*lift,1.09+.23*lift,.38-.16*lift,0];
}
function cutPath(p,side,time){
  const span=p.kind?p.duration||.48:p.windTime||.061;
  const overhead=p.airMove==='leap'||p.art==='heavy'||p.move==='heavy'||p.move==='quake';
  const thrust=p.art==='thrust'||p.move==='rush';
  const sweep=p.move==='sweep'||p.art==='moon';
  const low=p.combo===2||p.move==='reply',s=side;
  const rest=readySword(p);
  const load=thrust?[.24,.05,.25,1.01,.15,.37]:
    overhead?[.34*s,1.42,.08*s,1.67,.27,.18*s]:
    [s*1.68,low?-.59:sweep?-.18:.64,.24*s,low?.91:1.28,.24,.51*s];
  const through=[0,thrust?.025:overhead?-.13:low?.055:-.048,0,low?1:1.12,thrust?.65:.55,-.065*s];
  const end=thrust?[.02,.08,.03,1.19,.67,-.35]:
    overhead?[-.18*s,-.48,-.1*s,.87,.47,-.27*s]:
    [-s*(sweep?2.12:1.54),low?.66:sweep?.08:-.46,-.24*s,low?1.41:.94,.29,-.63*s];
  const mixKey=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  if(p.airMove==='tackle'){
    const tuck=[1.97,-.42,.23,.9,.14,-.62];
    return mixKey(rest,tuck,ease((time+span)/min(.19,span))*(1-ease((time-.045)/.165)));
  }
  if(p.airMove==='leap'){through[1]=-.46;end[1]=-.83;end[0]=-.7*s}
  if(sweep){through[3]=.68;through[1]=-.25}
  const release=min(span*.69,overhead?.153:.114);
  if(time < -release)return mixKey(rest,load,ease((time+span)/max(.001,min(.24,span-release))));
  // The two Hermite segments share the velocity at blade contact.
  // A reversing axis rests at its extremum instead of overshooting it.
  if(time<.101){
    const before=time<0,u=before?1+time/release:time/.101;
    const weight=u*u*(3-2*u),tangent=before?release*u*u*(u-1):.101*u*(1-u)*(1-u);
    return through.map((v,i)=>{
      const a=(v-load[i])/release,b=(end[i]-v)/.101;
      const speed=a*b>0?2*a*b/(a+b):0;
      return (before?load[i]+(v-load[i])*weight:v+(end[i]-v)*weight)+tangent*speed;
    });
  }
  return mixKey(end,rest,ease((time-.108)/.102));
}
function actor(p,t,seated=false,contact=null,pose={}){
  const enemy=!!p.kind,big=['warden','monk'].includes(p.kind);
  const sc=big?1.2:enemy?1.09:1, a=p.angle,phase=p.walk||0;
  const lift=pose.lift??(p.lift||0), floorY=(pose.floor??(height(p.z)+.085))+lift;
  const swing=p.swing?clamp(1-p.swing/.21):0;
  const affection=pose.cinema||enemy?null:p.affection;
  const [kneel,leanIn,stroke]=affection?motion('pet',affection.u):[0,0,0];
  const charge=p.wind?clamp(1-p.wind/(enemy?p.duration:p.windTime)):0;
  const side=enemy?(p.turn%2?1:-1):p.combo===2?-1:1;
  const active=!!p.swing,ready=p.blocking||p.guard>0,down=p.broken>0||seated;
  const spin=(p.move==='sweep'||p.art==='moon')&&(active||p.wind);
  const cycle=(phase/tau)%1;
  const dodge=p.dash?motion('dodge',1-p.dash/.205):[0,0,0];
  const clock=active?.21-p.swing:-p.wind;
  const path=!pose.cinema&&!pose.execution&&(active||p.wind)?cutPath(p,side,clock):null;
  const slip=enemy?p.side||0:(p.dodgeDir??a)-a;
  const brace=pose.cinema?0:p.brace??(ready?1:0);
  // Lead with the hips, then let the blade settle back into neutral.
  const follow=ease(swing/.24),recover=ease((swing-.57)/.43);
  const gaitWeight=pose.cinema||seated?0:p.gait??(p.moving?1:0);
  const stride=sin(phase)*gaitWeight,drag=dodge[0]/.38;
  const air=pose.air??ease(lift/.72),settle=pose.cinema?0:max(p.landWeight||0,pose.landing||0);
  const landed=ease((1-settle)/.29)*ease(settle/.71);
  const dive=p.airMove==='tackle'&&path?ease(charge/.6+Number(active))*(1-recover):0;
  const flight=p.jumpV&&!pose.cinema?motion('flight',.5-.5*p.jumpV/(p.airMove==='tackle'?4.95:7.4)):null;
  const fold=air*clamp(.75+(p.jumpV||p.vy||0)*.052);
  const spring=pose.cinema?null:p.cloth;
  const trail=(point,amount)=>spring?add3(point,mul3([spring.x,spring.y,spring.z],amount)):point;
  const across=clamp(((p.vx||0)*cos(a)-(p.vz||0)*sin(a))/5,-1,1);
  const ahead=clamp(((p.vx||0)*sin(a)+(p.vz||0)*cos(a))/4,-1,1);
  const balance=!pose.cinema&&!down&&!p.swim&&!path&&!p.clash&&p.balance;
  const sideLoad=balance?(balance.x*cos(a)-balance.z*sin(a))*(1-air):0;
  const forwardLoad=balance?(balance.x*sin(a)+balance.z*cos(a))*(1-air):0;
  const swim=!!pose.swim;
  const breathing=.009*sin(t*3.15+(enemy?.83:0));
  const flinch=p.hurt?sin(PI*clamp(p.hurt/(enemy?.105:.26))):0;
  // Weight moves onto the lead foot before impact and unwinds into the
  // recovery. The pivot follows the planted leg and leaves input timing alone.
  const weight=path?(active?1-ease(swing/.76):ease((charge-.55)/.45)):0;
  const pivot=.064*weight*side;
  const drive=pose.drive??(dodge[0]*cos(slip)+(active?.18*(1-swing):-.07*charge+.25*ease((charge-.7)/.3))-.18*flinch);
  const sit=seated?(pose.cinema?1:p.resting??1):0,run=pose.cinema?0:p.lean??(p.running&&p.moving?1:0);
  const crouch=ease(p.stealth||0);
  const bend=pose.bend??(.14*crouch+leanIn+forwardLoad+(down?.35*(seated?sit:1):p.stun?.18:dodge[2]*.64+run*.19+brace*.073+(flight?.[2]??air*.16)+landed*.26+dive*.46+(swim?.63:0)));
  const recovery=path?ease(swing)*sin(swing*PI):0;
  const turnLag=path||p.clash||ready?-.14*side*recovery:p.twist||0;
  const yaw=pose.yaw??((path?.[5]||0)+turnLag-.155*stride+.046*across-.22*brace+drag*.26*sin(slip)+.21*flinch);
  const drop=pose.drop??(.155*crouch+kneel+(down?.39*(seated?sit:1):dodge[1]+.068*brace+.071*(active?1-ease(swing/.36):charge)+.04*abs(stride)+.171*landed+.06*air+.072*dive+breathing+.038*flinch));
  const sway=.042*cos(phase)*gaitWeight*(1-air)+pivot;
  const base=[p.x+sway*cos(a),floorY,p.z-sway*sin(a)];
  const dir=(u,v,w)=>[u*cos(a)+w*sin(a),v,w*cos(a)-u*sin(a)];
  const at=(u,v,w)=>add3(base,mul3(dir(u,v,w),sc));
  const torso=(u,v,w)=>{
    let y=v-.81;
    let f=w*cos(yaw)-u*sin(yaw);
    return at(u*cos(yaw)-pivot*clamp(y/.1)/sc+w*sin(yaw)+y*(sideLoad+across*.085+.35*drag*sin(slip)),.81-drop+y*cos(bend)-f*sin(bend),
      f*cos(bend)+y*sin(bend)+drive*y);
  };
  const robe=p.hurt?0xe88961:enemy?p.color:p.robe||0x284263;
  const trim=enemy?0xffc678:0x7592aa,cloth=enemy?0x371f37:0x131f35;
  const sash=enemy?0xe4a451:0xfa3924,metal=0xb2d3e1;
  const segment=(A,B,r,s,k,n)=>bone(A,B,r*sc,s*sc,k,n);
  const band=(lo,hi,r,s,k,n=9)=>segment(torso(0,lo,0),torso(0,hi,0),r,s,k,n);
  if(!pose.edgeOnly){
    for(let j of [-1,1]){
      const gait=gaitWeight?motion('stride',(cycle+(j<0?.5:0))%1):[0,0,0];
      const swingFoot=gait[0]*gaitWeight*(1-air)*(1+run*.32);
      const step=pose.feet?.[j]?.[0]??(swingFoot*ahead+sit*.31+j*(.126+.21*drag*cos(slip)+air*.18+.104*brace+(pose.step||0)+.1*(active?1-recover:charge)));
      const raise=pose.feet?.[j]?.[1]??(gait[1]*gaitWeight*(1-air)*(1+run*.55)+(flight?flight[j===1?0:1]:fold*(j===1?.34:.16)));
      const sideFoot=.15*j+across*swingFoot*.78+j*.17*drag*abs(sin(slip));
      const foot=at(sideFoot-pivot,.096+raise,step),hip=at(.126*j,.84-drop,.02+.052*weight);
      const heel=weight*(side!==j?.056:0);
      foot[1]+=heel;
      const planted=!pose.cinema&&p.feet?.[j];
      if(planted){
        foot[0]+=(planted.x-foot[0])*planted.weight;
        foot[2]+=(planted.z-foot[2])*planted.weight;
        foot[1]-=raise*sc*planted.weight;
      }
      const ground=pose.groundAt||((x,z)=>height(z)+.085);
      const adjust=(x,z)=>pose.cinema||swim||air?0:clamp(ground(x,z)-floorY,-.18,.18);
      foot[1]+=adjust(foot[0],foot[2]);
      // Roll from toe to heel only during the raised part of a stride.
      const roll=clamp(raise*5)*gait[0]*.52*(1-air)*(1-(planted?.weight||0));
      const sole=(y,w)=>{
        const pt=add3(foot,mul3(dir(0,y,w),sc));
        pt[1]+=adjust(pt[0],pt[2])-adjust(foot[0],foot[2])+w*(roll-fold*.47-heel*4.7);
        return pt;
      };
      const knee=joint(hip,foot,dir((.24+sit*1.22)*j,0,1),.446*sc);
      if(kneel&&j<0){
        const planted=at(-.18,.102,.137);
        for(let i=0;i<3;i++)knee[i]+=(planted[i]-knee[i])*ease(kneel/.34);
      }
      if(pose.collapse&&j<0){
        const sunk=at(-.19,.108,.055);
        for(let i=0;i<3;i++)knee[i]+=(sunk[i]-knee[i])*pose.collapse;
      }
      segment(hip,knee,.142,.115,cloth);
      segment(knee,foot,.102,.069,0x192235);
      for(let q of [.28,.61,.75])segment(lerp3(knee,foot,q),lerp3(knee,foot,q+.075),.098,.098,trim);
      segment(foot,sole(-.03,.194),.086,.072,0x342835);
      segment(sole(-.068,-.02),sole(-.068,.199),.045,.052,0x0e1422);
    }
    // Split skirt, belt and overlapping jacket panels.
    for(let j=0;j<20;j++){
      const panel=(angle,h,r)=>trail(torso(r*sin(angle),h,r*cos(angle)-.095*drag),(.85-h)*.51);
      let b=j*PI/10,c=b+PI/10,hem=.312+.074*abs(stride)*cos(b*2)+.022*cos(3*b+t*4)+.036*run;
      quad(panel(b,.85,.205),panel(c,.85,.205),panel(c,hem,.354),panel(b,hem,.354),
        shade(robe,.72+.19*cos(b)+.145*(j%2)));
      quad(panel(b,hem,.355),panel(c,hem,.355),panel(c,hem+.027,.35),panel(b,hem+.027,.35),trim);
    }
    if(enemy||!pose.travel)dress('cuirass',torso,robe);
    else{
      // Layered kosode, wrapped obi and contrasting collar.
      band(.83,1.24,.184,.237,0xe8ddc9,16);
      band(1.24,1.37,.237,.139,0xfaf0d9,16);
      band(.815,.96,.212,.219,0x991a30,18);band(.879,.9,.224,.224,gold,18);
      band(1.34,1.48,.183,.166,0xc8242d,15);
      for(const j of [-1,1]){
        segment(torso(.152*j,1.32,.13),torso(-.095*j,.97,.184),.035,.018,ink);
        segment(torso(.022*j,.91,-.21),torso(.11*j,.885,-.24),.051,.038,0xcc2b2e);
      }
      // Embroidered diamond on the back.
      for(let j of [-1,1]){
        segment(torso(0,1.23,-.24),torso(.053*j,1.17,-.233),.009,.011,0x733236);
        segment(torso(.053*j,1.17,-.233),torso(0,1.11,-.224),.011,.009,0x733236);
      }
    }
    dress('mask',torso,robe);
    if(enemy||!pose.travel)for(const j of [-1,1])dress('pauldron',(x,y,z)=>torso(j*x,y,z),robe);
    if(!enemy){
      // Scarf ribbons are anchored to the neck and trail behind the heading.
      for(let j of [-1,1]){
        let top,bottom;
        for(let i=0;i<=12;i++){
          const u=i/12,b=trail(torso(.13*j+u*(.19*j+.25+.16*sin(t*5-u*5)+.23*(p.windCloth||0)*sin(t*2-u*3)),1.39-u*(.54-.29*gaitWeight-.49*(pose.trail||0))+u*.11*sin(t*6-u*7),-.13-u*(1.03+.19*j+drag*.55+.47*(pose.trail||0))),u*u*1.39);
          const tip=add3(b,[0,-.1+u*.048,.03*j]);
          if(i){
            const twist=.17+.15*cos(t*4-u*6+j);
            const hem=lerp3(b,tip,twist),prior=lerp3(top,bottom,twist);
            quad(top,b,hem,prior,j===1?0xff8754:0xea4a39);
            quad(prior,hem,tip,bottom,j===1?sash:0xb6222b);
          }
          top=b;bottom=tip;
        }
      }
      dress('kasa',torso,robe);
      if(!pose.cinema&&p.wet>.24&&!p.swim&&p.windCloth)for(let j=0;j<4;j++){
        const u=(t*1.64+j*.73)%1,theta=j*2.4+floor(t*1.64+j*.73);
        const drop=torso(.46*sin(theta),1.61,.46*cos(theta));
        drop[1]-=u*u*1.37;
        drop[0]+=u*(.17*p.windCloth-.069*(p.vx||0));
        drop[2]-=u*.069*(p.vz||0);
        const r=.014*(1-u*u);
        segment(drop,add3(drop,[0,.019+u*.072,0]),r,r*.31,0xc4e4f2,3);
      }
    }else{
      if(p.kind==='reed'||p.kind==='practice')dress('kasa',torso,trim);
      else dress('kabuto',torso,robe);
      if(p.kind==='warden')for(let i=-2;i<=2;i++)
        segment(torso(.084*i,1.69,-.11),torso(.14*i,2.12-.11*abs(i),-.12),.078,.008,0xffc459);
      if(p.kind==='fox')for(let j of [-1,1])for(let i=0;i<6;i++)
        segment(torso(.12*j+i*.063*j,.54+i*.09+.09*sin(t*5+i),-.17*i),
          torso(.18*j+i*.063*j,.61+i*.09+.09*sin(t*5+i+1),-.17*i-.19),.144,.099,i===5?0xffedcd:robe);
      if(p.kind==='monk')for(let i=0;i<10;i++)
        segment(torso(.31*sin(i),1.26,.31*cos(i)),torso(.31*sin(i),1.37,.31*cos(i)),.063,.062,gold);
    }
  }
  const rest=readySword(pose.cinema?{}:p);
  const hand=pose.hand??(path?path.slice(2,5):[rest[2]-.33*brace,rest[3]+.063*brace,rest[4]+.06*brace]);
  let grip=torso(...hand);
  const axis=(angle,pitch)=>dir(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch));
  let blade=axis(pose.blade??path?.[0]??(rest[0]+(-.77-rest[0])*brace),
    pose.pitch??path?.[1]??(p.stun||down?-.71:rest[1]+(.92-rest[1])*brace));
  const bind=pose.bind??(p.clash?1:ease((p.bind||0)/.116)*(active?0:1-ease(charge)));
  if(contact&&bind){
    const high=enemy!==!!contact.counter;
    grip=lerp3(grip,torso(high?.24:-.25,high?1.42:.94,.36),bind);
    const line=sub3([contact.x,contact.y,contact.z],grip);
    // Compensate for the slight upward curve of the forged cutting edge.
    if(!pose.cinema)line[1]-=.08*(hypot(...line)/(1.525*sc))**2;
    blade=norm3(lerp3(blade,norm3(line),bind));
  }
  if(pose.aim){
    const aimed=norm3(sub3(pose.aim,grip));
    blade=norm3(lerp3(blade,aimed,pose.aimWeight));
  }
  const sheathed=pose.sheathe??(pose.cinema||enemy||active||bind?0:clamp(p.sheathe||0));
  const long=pose.cinema||enemy?1:[1,1.27,.76,1.57,.51][p.weapon]||1;
  if(!pose.cinema&&!pose.execution&&!enemy&&!bind&&!active&&!p.wind&&!ready&&p.stance)
    blade=[blade,dir(-.13,.93,.345),dir(-.69,-.31,.65),dir(.18,.42,.89)][p.stance];
  // Slide the scabbard back along the sash as the traveller kneels.
  const tuck=affection?.fox.contact*.41||0;
  if(pose.execution&&!pose.edgeOnly)segment(torso(-.33,.82,.12),torso(-.51,.46,-1.15*long),.051,.036,ink);
  if(sheathed){
    grip=lerp3(grip,torso(-.29,.87,.31-tuck),sheathed);
    blade=norm3(lerp3(blade,dir(-.19,-.29,-.945),sheathed));
    if(!pose.edgeOnly)segment(torso(-.33,.82,.12-tuck),torso(-.51,.46,-1.15*long-tuck),.051,.036,ink);
  }
  if(pose.edgeOnly)return [add3(grip,mul3(blade,.16*sc)),add3(add3(grip,mul3(blade,1.525*sc*long)),[0,.08*sc,0])];
  const held=grip,heldAxis=blade;
  if(pose.release){
    const r=pose.release;
    grip=lerp3(held,[.83,.052+.064*(pose.bounce||0),.52],r);
    blade=norm3(lerp3(blade,[.84,.012,.54],r));
  }
  const steel=d=>add3(grip,mul3(blade,d*sc*long));
  for(let j of [-1,1]){
    let shoulder=torso(j*.27,1.24,0),fist=steel(j===1?0:-.17);
    if(!pose.cinema&&!pose.execution&&p.weapon===2&&j<0&&!p.clash&&!sheathed){
      fist=torso(-.41,.99,.57+.22*follow);
      segment(fist,add3(fist,dir(-.46,.62,.87)),.046,.012,0xd5eeff);
    }
    if(pose.release){
      const rest=j<0?torso(-.28,.97,.26):at(.33,.15,.48);
      fist=lerp3(add3(held,mul3(heldAxis,j===1?0:-.17)),rest,ease(pose.release*1.24));
    }
    if(sheathed||pose.execution){
      if(pose.cinema&&j<0)fist=lerp3(fist,torso(-.33,.83,.14),ease(sheathed*2));
      fist=lerp3(fist,torso(.315*j,.69+.21*run+.25*air,.084-.38*j*stride),pose.relax??sheathed);
    }
    if(affection&&j>0){
      const f=affection.fox,q=affection.feed?.54:.29+stroke;
      const touch=[f.x+q*sin(f.angle),affection.y+(affection.feed?.58:.777)+.013*sin(t*3),f.z+q*cos(f.angle)];
      const hand=ease(affection.u/.26)*(1-ease((affection.u-.73)/.27));
      fist=lerp3(fist,touch,hand);
      if(affection.feed&&affection.u<.49)segment(fist,add3(fist,[0,.082,0]),.061,.035,0xec402f);
    }
    if(!pose.cinema&&p.throwing&&j>0)fist=torso(...motion('toss',p.throwing));
    if(pose.execution&&j<0)
      fist=lerp3(fist,torso(-.33,1.19,.62),pose.braceHand);
    if(pose.line){
      const rope=pose.line,u=rope.u;
      if(j<0){
        const length=.69-.18*ease(u/.21)*(1-ease((u-.29)/.25));
        const reach=add3(shoulder,mul3(norm3(sub3(rope.pin,shoulder)),length));
        fist=lerp3(fist,reach,ease(rope.t/.14)*(1-ease((u-.71)/.26)));
        pose.view.hand=fist;
      }else fist=lerp3(fist,torso(.52,.96,-.44),pose.air);
    }
    if(swim)fist=torso(j*(.5+.28*sin(phase)),1.28+.2*cos(phase),.57*cos(phase));
    const spread=.76+.19*brace+.082*weight;
    let elbow=joint(shoulder,fist,dir(j*spread,-1,-.26+.23*weight),.367*sc);
    segment(shoulder,elbow,.123,pose.travel?.149:.114,pose.travel?0xe6d7ba:robe);
    segment(elbow,fist,pose.travel?.15:.103,.064,pose.travel?0xf3ebd6:cloth);
    segment(lerp3(elbow,fist,.64),lerp3(elbow,fist,.76),.084,.083,trim);
    segment(fist,add3(fist,mul3(blade,.084)),.079,.069,ink);
  }
  const transverse=norm3(cross3(blade,abs(blade[1])>.96?[0,0,1]:[0,1,0]));
  const up=cross3(transverse,blade);
  const cover=pose.execution?pose.relax:sheathed;
  if(cover>.77){
    segment(grip,torso(-.24,1.0,.65-tuck),.037,.034,ink);
    segment(grip,steel(.032),.078,.076,gold);
  }
  if(cover<.98)dress('katana',(x,y,z)=>add3(steel(z),add3(mul3(transverse,x*sc),mul3(up,y*sc))),
    metal,(pose.stain||0)*(1-sheathed),!!p.wind&&enemy);
  if(!pose.cinema&&!enemy){
    if(p.sensing)segment(torso(-.14,1.56,.18),torso(.14,1.56,.18),.033,.033,0x132337);
    if(p.weapon===3&&sheathed<.98){
      segment(steel(-.41),steel(1.27),.05,.042,0x824935);
      segment(steel(1.22),steel(1.61),.108,.002,0xe5f8ff);
    }
    if(p.wet>.2&&!sheathed)for(let j=0;j<5;j++){
      const a=steel(.3+(j*.21+t*.57)%1);
      segment(a,add3(a,[0,-.053,0]),.022,.01,0xd4ffff);
    }
  }
  if(pose.measure){pose.measure.grip=grip;pose.measure.tip=add3(steel(1.525),mul3(up,.08*sc))}
  // Reconstruct a short swept edge even on displays that miss a render frame.
  if(path&&p.airMove!=='tackle'&&!bind&&clock>-.047&&clock<.155&&sheathed<.1){
    const tint=enemy?0xff9956:p.focus?0xffd387:spin?0xe2abff:0xa3e8ff;
    let edge=add3(steel(1.525),mul3(up,.08*sc)),inside=steel(1.41);
    let filament=lerp3(edge,inside,.28);
    const tail=min(.083,clock+(enemy?p.duration||.48:p.windTime||.061));
    for(let i=1;i<=10;i++){
      const u=i/10,v=cutPath(p,side,clock-tail*u);
      const d=axis(v[0],v[1]),hand=torso(v[2],v[3],v[4]);
      const point=add3(hand,mul3(d,1.525*sc*long));point[1]+=.08*sc;
      const inset=add3(point,mul3(d,-.166*sc*(1-u)));
      const hair=lerp3(point,inset,.28);
      quad(edge,point,hair,filament,i<5?0xfffdeb:tint);
      quad(filament,hair,inset,inside,shade(tint,1-.58*u));
      edge=point;inside=inset;filament=hair;
    }
  }
}

// Closest pair on two finite edges, including parallel blades and end caps.
function edgePair([a,b],[c,d]){
  const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
  const u=sub3(b,a),v=sub3(d,c),r=sub3(a,c);
  const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,r),E=dot(v,r),det=A*C-B*B;
  let i=det>1e-8?clamp((B*E-C*D)/det):0;
  const j=clamp((B*i+E)/C);
  i=clamp((B*j-D)/A);
  const x=lerp3(a,b,i),y=lerp3(c,d,j);
  return {gap:hypot(...sub3(x,y)),point:lerp3(x,y,.5)};
}
function steelContact(h,e,weapon,dt,ground){
  // Substep only the overlap, before either attack resolves. Use the
  // mesh rig's own grip and tip including reach, lean and aerial height.
  for(let i=0;i<=5;i++){
    const offset=min(dt,h.wind,e.wind)*i/5;
    const sample=p=>actor({...p,weapon:p===h?weapon:0,wind:max(.000001,p.wind-offset)},0,false,null,{edgeOnly:true,floor:ground(p.x,p.z)});
    const {gap,point:[x,y,z]}=edgePair(sample(h),sample(e));
    if(gap<.085)return {x,y:y-ground(x,z),z};
  }
}
