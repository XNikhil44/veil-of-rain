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
    verts[i]=q;screen[i]=project(q);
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
    face(screen[a],screen[b],screen[c],shade(colour,tone));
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
function actor(p,t,seated=false,contact=null,pose={}){
  const enemy=!!p.kind,big=['warden','monk'].includes(p.kind);
  const sc=big?1.2:enemy?1.09:1, a=p.angle,phase=p.walk||0;
  const lift=pose.lift||0, floorY=height(p.z)+.085+lift;
  const swing=p.swing?clamp(1-p.swing/.21):0;
  const charge=p.wind?clamp(1-p.wind/(enemy?p.duration:p.windTime)):0;
  const side=enemy?(p.turn%2?1:-1):p.combo===2?-1:1;
  const active=!!p.swing,ready=p.blocking||p.guard>0,down=p.broken>0||seated;
  const lunge=p.art==='thrust'&&(active||p.wind);
  const spin=(p.move==='sweep'||p.art==='moon')&&(active||p.wind);
  const cycle=(phase/tau)%1;
  const dodge=p.dash?motion('dodge',1-p.dash/.205):[0,0,0];
  const swingClip=spin?'spin':'follow',windClip=p.move==='heavy'?'heavy':'cut';
  const sword=motion(active?swingClip:windClip,active?swing:charge);
  // Lead with the hips, then let the blade settle back into neutral.
  const follow=ease(swing/.24),recover=ease((swing-.57)/.43);
  const thrustWeight=lunge?(active?1-recover:ease(charge/.63)):0;
  const stride=p.moving?sin(phase):0,drag=dodge[0]/.38;
  const breathing=.009*sin(t*3.15+(enemy?.83:0));
  const flinch=p.hurt?sin(PI*clamp(p.hurt/(enemy?.105:.26))):0;
  const drive=pose.drive??(dodge[0]+(active?(.28*follow-.1)*(1-swing):-.1*charge)-.18*flinch);
  const sit=seated?(pose.cinema?1:p.resting??1):0,run=p.running&&p.moving?1:0;
  const bend=pose.bend??(down?.35*(seated?sit:1):p.stun?.18:dodge[2]+run*.17);
  const yaw=pose.yaw??(side*sword[2]-.12*stride);
  const drop=pose.drop??(down?.39*(seated?sit:1):dodge[1]+.071*(active?1-ease(swing/.36):charge)+.025*abs(stride)+breathing+.038*flinch);
  const base=[p.x,floorY-(p.stealth?.155:0),p.z];
  const dir=(u,v,w)=>[u*cos(a)+w*sin(a),v,w*cos(a)-u*sin(a)];
  const at=(u,v,w)=>add3(base,mul3(dir(u,v,w),sc));
  const torso=(u,v,w)=>{
    let y=v-.81;
    let f=w*cos(yaw)-u*sin(yaw);
    return at(u*cos(yaw)+w*sin(yaw),.81-drop+y*cos(bend)-f*sin(bend),
      f*cos(bend)+y*sin(bend)+drive*y);
  };
  const robe=p.hurt?0xe88961:enemy?p.color:p.robe||0x284263;
  const trim=enemy?0xffc678:0x7592aa,cloth=enemy?0x371f37:0x131f35;
  const sash=enemy?0xe4a451:0xfa3924,metal=0xb2d3e1;
  const segment=(A,B,r,s,k,n)=>bone(A,B,r*sc,s*sc,k,n);
  const band=(lo,hi,r,s,k,n=9)=>segment(torso(0,lo,0),torso(0,hi,0),r,s,k,n);
  for(let j of [-1,1]){
    const gait=p.moving?motion('stride',(cycle+(j<0?.5:0))%1):[0,0,0];
    const step=gait[0]*(1+run*.32)+sit*.31+j*(.139+.21*drag+(pose.step||0));
    const raise=gait[1]*(1+run*.55)+max(0,j*lift*.3);
    const foot=at(.15*j,.096+raise,step),hip=at(.126*j,.84-drop,.02);
    const knee=joint(hip,foot,dir((.24+sit*1.22)*j,0,1),.446*sc);
    segment(hip,knee,.142,.115,cloth);
    segment(knee,foot,.102,.069,0x192235);
    for(let q of [.28,.61,.75])segment(lerp3(knee,foot,q),lerp3(knee,foot,q+.075),.098,.098,trim);
    segment(foot,at(.15*j,.066+raise,step+.194),.086,.072,0x342835);
    segment(at(.15*j,.028+raise,step-.02),at(.15*j,.028+raise,step+.199),.045,.052,0x0e1422);
  }
  // Split skirt, belt and overlapping jacket panels.
  for(let j=0;j<12;j++){
    const panel=(angle,h,r)=>torso(r*sin(angle),h,r*cos(angle)-.095*drag);
    let b=j*PI/6,c=b+PI/6,hem=.368+.073*abs(stride)*cos(b*2)+.045*cos(3*b+t*4);
    quad(panel(b,.85,.205),panel(c,.85,.205),panel(c,hem,.354),panel(b,hem,.354),
      shade(robe,.59+.22*cos(b)+.15*(j%2)));
    quad(panel(b,hem,.355),panel(c,hem,.355),panel(c,hem+.027,.35),panel(b,hem+.027,.35),trim);
  }
  dress('cuirass',torso,robe);
  dress('mask',torso,robe);
  for(const j of [-1,1])dress('pauldron',(x,y,z)=>torso(j*x,y,z),robe);
  if(!enemy){
    // Scarf ribbons are anchored to the neck and trail behind the heading.
    for(let j of [-1,1]){
      let top,bottom;
      for(let i=0;i<=12;i++){
        const u=i/12,b=torso(.13*j+u*(.19*j+.16*sin(t*5-u*5)+.23*(p.windCloth||0)*sin(t*2-u*3)),1.39-u*.27+u*.11*sin(t*6-u*7),-.13-u*(1.03+.19*j+drag*.55));
        const tip=add3(b,[0,-.1+u*.048,.03*j]);
        if(i)quad(top,b,tip,bottom,j===1?sash:0xb6222b);
        top=b;bottom=tip;
      }
    }
    dress('kasa',torso,robe);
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
  // The blade settles into the target over the last 22% of the wind-up.
  const prep=ease(charge/.5)*(1-ease((charge-.76)/.24));
  const mirror=side<0?2.16*(active?ease((swing-.58)/.42):1-ease(charge/.25)):0;
  let angle=pose.blade??(p.wind||active?side*sword[0]+mirror:ready?-.59:1.08);
  let pitch=pose.pitch??(p.wind||active?sword[1]:ready?.93:p.stun||down?-.71:-.21);
  if(!pose.cinema&&lunge){
    angle=1.08-1.055*thrustWeight;
    pitch=-.21+.22*thrustWeight;
  }
  const hand=pose.hand??[.12+.16*sin(angle),1.09+(ready?.1:0)+.18*prep,.38+.12*follow*(1-recover)+.115*thrustWeight];
  let grip=torso(...hand);
  let blade=dir(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch));
  if(contact&&p.clash){
    const k=pose.bind??1;
    grip=lerp3(grip,torso(.23,enemy?1.33:.98,.33),k);
    blade=norm3(lerp3(blade,norm3(sub3([contact.x,contact.y,contact.z],grip)),k));
  }
  if(pose.aim){
    const aimed=norm3(sub3(pose.aim,grip));
    blade=norm3(lerp3(blade,aimed,pose.aimWeight));
  }
  const sheathed=pose.cinema||enemy?0:clamp(p.sheathe||0);
  const long=pose.cinema||enemy?1:[1,1.27,.76,1.57,.51][p.weapon]||1;
  if(!pose.cinema&&!enemy&&!p.clash&&!active&&!p.wind&&!ready&&p.stance)
    blade=[blade,dir(-.13,.93,.345),dir(-.69,-.31,.65),dir(.18,.42,.89)][p.stance];
  if(p.art==='heavy'&&p.wind)blade=dir(.15,.98,.14);
  if(sheathed){
    grip=lerp3(grip,torso(-.29,.87,.31),sheathed);
    blade=norm3(lerp3(blade,dir(-.19,-.29,-.945),sheathed));
    segment(torso(-.33,.82,.12),torso(-.51,.46,-1.15*long),.051,.036,ink);
  }
  const steel=d=>add3(grip,mul3(blade,d*sc*long));
  for(let j of [-1,1]){
    let shoulder=torso(j*.27,1.24,0),fist=steel(j===1?0:-.17);
    if(!pose.cinema&&p.weapon===2&&j<0&&!p.clash&&!sheathed){
      fist=torso(-.41,.99,.57+.22*follow);
      segment(fist,add3(fist,dir(-.46,.62,.87)),.046,.012,0xd5eeff);
    }
    if(sheathed)fist=lerp3(fist,torso(.31*j,.69,.18-.18*j*stride),sheathed);
    let elbow=joint(shoulder,fist,dir(j*.76,-1,-.26),.367*sc);
    segment(shoulder,elbow,.123,.114,robe);
    segment(elbow,fist,.103,.064,cloth);
    segment(lerp3(elbow,fist,.64),lerp3(elbow,fist,.76),.084,.083,trim);
    segment(fist,add3(fist,mul3(blade,.084)),.079,.069,ink);
  }
  const transverse=norm3(cross3(blade,abs(blade[1])>.96?[0,0,1]:[0,1,0]));
  const up=cross3(transverse,blade);
  if(sheathed<.98)dress('katana',(x,y,z)=>add3(steel(z),add3(mul3(transverse,x*sc),mul3(up,y*sc))),
    metal,pose.stain||0,!!p.wind&&enemy);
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
  if(active&&!p.clash&&!pose.cinema){
    const size=spin?3.18:lunge?2.55:2.21;
    const length=clamp(swing*8)*clamp((1-swing)*2.35);
    const tint=enemy?0xff734d:p.focus?0xffd387:spin?0xe2abff:0x81f6ff;
    if(lunge&&!pose.cinema){
      for(let j of [-1,1])tri(at(0,1.17,3.21),at(j*.16,1.06,.64),at(0,1.18,.87),tint);
    }else for(let i=0;i<24;i++){
      const v=angle-i*.107*side*length,u=v-.11*side*length;
      const pt=(r,d)=>at(d*sin(r),1.12+pitch+i*.013,d*cos(r));
      const width=.29*length*(1-i/24);
      quad(pt(v,size),pt(u,size),pt(u,size-width),pt(v,size-width),tint);
      quad(pt(v,size),pt(u,size),pt(u,size+.042),pt(v,size+.042),0xfffce8);
    }
  }
}
