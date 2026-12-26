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
  const stride=p.moving?sin(phase):0,drag=p.dash?sin(PI*clamp(p.dash/.205)):0;
  const drive=pose.drive??(drag*.38+(active?.23*(1-swing):0)-.1*charge);
  const bend=pose.bend??(down?.35:p.stun?.18:0);
  const yaw=pose.yaw??(active?side*(ease(swing*1.6)-.5)*1.16:-side*charge*.65);
  const drop=pose.drop??(down?.39:.24*drag+.08*charge+.025*abs(stride));
  const base=[p.x,floorY,p.z];
  const dir=(u,v,w)=>[u*cos(a)+w*sin(a),v,w*cos(a)-u*sin(a)];
  const at=(u,v,w)=>add3(base,mul3(dir(u,v,w),sc));
  const torso=(u,v,w)=>{
    let y=v-.81;
    let f=w*cos(yaw)-u*sin(yaw);
    return at(u*cos(yaw)+w*sin(yaw),.81-drop+y*cos(bend)-f*sin(bend),
      f*cos(bend)+y*sin(bend)+drive*y);
  };
  const robe=p.hurt?0xe88961:enemy?p.color:0x284263;
  const trim=enemy?0xffc678:0x7592aa,cloth=enemy?0x371f37:0x131f35;
  const sash=enemy?0xe4a451:0xfa3924,metal=0xb2d3e1;
  const segment=(A,B,r,s,k,n)=>bone(A,B,r*sc,s*sc,k,n);
  const band=(lo,hi,r,s,k,n=9)=>segment(torso(0,lo,0),torso(0,hi,0),r,s,k,n);
  for(let j of [-1,1]){
    let step=j*(stride*.34+.14+.25*drag+(pose.step||0));
    const raise=(p.moving?.13*max(0,-j*cos(phase)):0)+max(0,j*lift*.3);
    const foot=at(.17*j,.103+raise,step),hip=at(.126*j,.84-drop,.02);
    const knee=joint(hip,foot,dir(.24*j,0,1),.446*sc);
    segment(hip,knee,.142,.115,cloth);
    segment(knee,foot,.102,.069,0x192235);
    for(let q of [.28,.61,.75])segment(lerp3(knee,foot,q),lerp3(knee,foot,q+.075),.098,.098,trim);
    segment(foot,at(.17*j,.073+raise,step+.198),.097,.077,0x342835);
  }
  // Split skirt, belt and overlapping jacket panels.
  for(let j=0;j<12;j++){
    const panel=(angle,h,r)=>torso(r*sin(angle),h,r*cos(angle)-.095*drag);
    let b=j*PI/6,c=b+PI/6,hem=.368+.073*abs(stride)*cos(b*2)+.045*cos(3*b+t*4);
    quad(panel(b,.85,.205),panel(c,.85,.205),panel(c,hem,.354),panel(b,hem,.354),
      shade(robe,.59+.22*cos(b)+.15*(j%2)));
    quad(panel(b,hem,.355),panel(c,hem,.355),panel(c,hem+.027,.35),panel(b,hem+.027,.35),trim);
  }
  band(.78,1.29,.186,.283,robe,10);band(1.28,1.38,.277,.158,cloth);
  band(.788,.9,.238,.235,cloth);band(.84,.876,.243,.24,sash);
  segment(torso(-.16,1.33,.2),torso(.13,.92,.17),.044,.032,trim);
  band(1.33,1.67,.157,.197,ink);
  band(1.34,1.415,.212,.206,sash);
  for(let j of [-1,1]){
    segment(torso(j*.036,1.551,.184),torso(j*.124,1.579,.164),.021,.015,enemy?0xff6921:0xffedb8);
    segment(torso(.27*j,1.29,0),torso(.295*j,1.205,.01),.136,.171,cloth);
    segment(torso(.295*j,1.205,.01),torso(.297*j,1.18,.01),.174,.17,trim);
  }
  if(!enemy){
    // Scarf ribbons are anchored to the neck and trail behind the heading.
    for(let j of [-1,1]){
      let top,bottom;
      for(let i=0;i<=12;i++){
        const u=i/12,b=torso(.13*j+u*(.19*j+.16*sin(t*5-u*5)),1.39-u*.27+u*.11*sin(t*6-u*7),-.13-u*(1.03+.19*j+drag*.55));
        const tip=add3(b,[0,-.1+u*.048,.03*j]);
        if(i)quad(top,b,tip,bottom,j===1?sash:0xb6222b);
        top=b;bottom=tip;
      }
    }
    band(1.65,1.69,.492,.505,ink,18);
    band(1.69,1.95,.51,.079,0xdbab64,18);
    band(1.94,1.986,.091,.06,0x512e20);
    for(let j=0;j<18;j++){
      const u=sin(j*tau/18),v=cos(j*tau/18);
      tri(torso(.513*u,1.692,.513*v),torso(.511*u+.018,1.693,.511*v),torso(.086*u,1.958,.086*v),0xffdd98);
    }
  }else{
    band(1.61,1.84,.253,.118,robe,10);
    segment(torso(0,1.415,.151),torso(0,1.51,.168),.086,.129,0xe0cfad);
    if(p.kind==='reed'||p.kind==='practice')band(1.69,1.94,.53,.072,trim,14);
    else for(let j of [-1,1]){
      segment(torso(.162*j,1.7,0),torso(.326*j,big?2.22:1.98,-.075),.086,.012,gold);
    }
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
  const follow=ease(swing/.58),settle=ease((swing-.6)/.4);
  let angle=pose.blade??(p.wind?-1.56*side*prep:active?
    side*(spin?5.45:1.86)*follow*(1-settle)+settle*1.09:ready?-.59:1.09);
  let pitch=pose.pitch??(p.wind?(p.move==='heavy'?1.32:.76)*prep:active?.28-.59*follow:
    ready?.93:p.stun||down?-.71:-.23);
  if(lunge){angle=.025;pitch=.01}
  const hand=pose.hand??[.12+.16*sin(angle),1.09+(ready?.1:0)+.18*prep,.38+.12*(active?1:0)];
  let grip=torso(...hand);
  let blade=dir(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch));
  if(contact&&p.clash){
    const k=pose.bind??1;
    grip=lerp3(grip,torso(.23,enemy?1.33:.98,.33),k);
    blade=norm3(lerp3(blade,norm3(sub3([contact.x,contact.y,contact.z],grip)),k));
  }
  const reach=enemy?1.64:1.58;
  const steel=d=>add3(grip,mul3(blade,d*sc));
  for(let j of [-1,1]){
    let shoulder=torso(j*.27,1.24,0),fist=steel(j===1?0:-.17);
    let elbow=joint(shoulder,fist,dir(j*.76,-1,-.26),.367*sc);
    segment(shoulder,elbow,.123,.114,robe);
    segment(elbow,fist,.103,.064,cloth);
    segment(lerp3(elbow,fist,.64),lerp3(elbow,fist,.76),.084,.083,trim);
    segment(fist,add3(fist,mul3(blade,.084)),.079,.069,ink);
  }
  segment(steel(-.32),steel(.08),.038,.036,ink);
  segment(steel(.08),steel(.117),.118,.118,gold,10);
  segment(steel(.111),steel(reach),.039,.021,p.wind&&enemy?0xffad82:metal);
  const edge=mul3(norm3(cross3(blade,dir(1,0,0))),.036*sc);
  quad(steel(.12),steel(reach),add3(steel(reach+.09),edge),add3(steel(.12),edge),0xfcffff);
  if(active&&!p.clash&&!pose.cinema){
    const size=spin?3.18:lunge?2.55:2.21;
    const length=clamp(swing*8)*clamp((1-swing)*2.35);
    const tint=enemy?0xff734d:p.focus?0xffd387:spin?0xe2abff:0x81f6ff;
    if(lunge){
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
