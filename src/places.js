// Landmarks are baked once. Actors, wind, water and lights are drawn live.
function lodge(x,z,s=1){
  box(x,0,z,3.2*s,1.57*s,2.1*s,0x392c34);
  for(const j of [-1,1]){
    box(x+j*s,.59*s,z+1.069*s,.63*s,.66*s,.04,0xffb657);
    box(x+j*s,.59*s,z+1.1*s,.056,.7*s,.05,ink);
    box(x+j*1.52*s,0,z+1.09*s,.17*s,1.7*s,.19*s,0xa43925);
  }
  box(x,0,z+1.12*s,.8*s,1.26*s,.08,ink);
  cone(x,1.54*s,z,2.88*s,.81*s,.96*s,0x374859,4,.72,0,0,PI/4);
  box(x,2.44*s,z,1.51*s,.14*s,.35*s,gold);
}
function places(){
  for(const a of sites){
    const {x,z,kind}=a;
    if(kind==='village')for(let i of [-1,1])lodge(x+3*i,z-2,1.13);
    if(kind==='maple')for(let i of [-1,1])tree(x+4.6*i,z-2.1,1.25,true);
    if(kind==='lake'){
      cone(x,.025,z-3,5.5,5.5,.079,0x297388,28,.56);

    }
    if(kind==='cave')for(let j=0;j<23;j++){
      const d=j*.19-.57;
      rock(x+5.6*cos(d),0,z-2.5*sin(d)-.5,rand(.89,1.87),0x414563);
      if(j%4===0)cone(x+4.5*cos(d),.37,z-2.33*sin(d),.56,0,1.84,0x83d5dc,5);
    }
    if(kind==='gothic'){
      for(let j=-2;j<=2;j++){
        const h=abs(j)===2?4.74:2.81;
        box(x+1.3*j,0,z-2.1,1.32,h,1.4,0x302b47);
        cone(x+1.3*j,h,z-2.1,1.35,0,h*.72,0x261f3c,5);
        box(x+1.3*j,1,z-1.35,.47,1.07,.1,0xc481ee);
        cone(x+1.3*j,2.06,z-1.35,.33,0,.59,0xeeb8fc,4,.3);
      }
    }
    if(kind==='snow')for(let j=-2;j<=2;j++){
      const h=3.7+sin(j*5)*1.9;
      cone(x+2.82*j,0,z-3.76,3.6,0,h,0x566583,7);
      cone(x+2.82*j,h*.54,z-3.76,1.69,0,h*.48,0xe1f0f6,7);
    }
    if(kind==='ash')for(let j=0;j<31;j++){
      const u=x+rand(-6,6),v=z+rand(-4,5),r=rand(.18,.98);
      box(u,0,v,.073,r,.09,0xb1b1bd);box(u,r,v,.45,.065,.14,0xac7d54);box(u,r,v,.084,.26,.097,ink);
    }
    if(kind==='garden')for(let j=0;j<133;j++){
      const u=x+rand(-6,6),v=z+rand(-5,5);
      grass(u,v,0,0x558e69,.39,false);cone(u,.22,v,.04,.16,.18,pick([0xf2a5b9,0x9fffee,0xf0d1ff]),5);
    }
    for(const j of [-1,1])lantern(x+2.45*j,z+.4,0,.79);
  }
  for(const {x,z,i:index} of camps){
    for(let j=0;j<9;j++)rock(x+.56*cos(.7*j),0,z+.5*sin(.7*j),.18,0x514757);
    for(let j of [1,-1])box(x,.05,z,.86,.16,.17,0x65422a,j*.7);
    if(index===0)continue;
    for(let j of [-1,1])box(x+1.51+.94*j,0,z-1.41,.12,1.96,.14,0x632b28);
    cone(x+1.51,1.77,z-1.46,1.83,.6,.53,0x4a454d,4,.7,0,0,PI/4);
  }
}
function spiritFox(game,t){
  const r=game.life,f=r.fox,a=f.angle,s=f.sit,k=f.curl;
  const coat=game.stage>=3?0xd8fff8:0xffefd0,mark=0xcc442f,tip=game.stage?0x74eedd:0xe87e42;
  const run=clamp(f.speed/4),phase=f.walk,breath=.014*sin(t*3);
  const jump=(r.mood&&r.emotion==='♪'?.29:0)*abs(sin(t*7));
  const floorY=foxLand(game,f.x,f.z)+.047;
  const point=(x,y,z)=>[f.x+x*cos(a)+z*sin(a),floorY+y+jump,f.z+z*cos(a)-x*sin(a)];
  const link=(p,q,u,v,c,n=6)=>bone(point(...p),point(...q),u,v,c,n);
  const back=.361-.194*s-.161*k+.039*run*abs(sin(phase));
  const chest=.408+.026*s-.242*k+breath+.031*run*cos(phase*2);
  const ca=cos(f.head),sa=sin(f.head);
  const neck=chest+.14-.267*f.nose-.135*k+.05*f.contact;
  const head=([x,y,z])=>[ca*x+sa*z,neck+y,.278+ca*z-sa*x];
  const h=(u,v,b,c,col,n=6)=>link(head(u),head(v),b,c,col,n);
  if(!game.district||floorY>.16)cone(f.x,floorY-.019,f.z,.33,.32,.007,0x252339,10,.75);
  link([0,back,-.23],[0,chest,.177],.164,.178,coat,9);
  link([0,chest+.01,.16],[0,neck-.015,.29],.182,.137,coat,8);
  link([0,chest-.1,.225],[0,chest+.082,.235],.09,.185,0xfffbeb);
  link([0,chest+.049,.21],[0,chest+.092,.229],.167,.17,mark,9);
  // Keep the token attached to the breathing chest in every district.
  if(game.post?.ending){
    const token=[0,0xc53227,0xffbc4d,0x41849e][game.post.ending];
    link([-.21,chest+.02,.15],[-.21,chest+.115,.19],.076,.076,token,4);
    link([-.26,chest+.064,.16],[-.26,chest+.086,.17],.026,.026,0xffe6b3,6);
  }
  if(answered(r,0)){
    const tint=r.answers[0]?0x51ceec:0xf03929;
    for(const side of [-1,1]){
      let last=[side*.141,chest+.086,.22];
      for(let j=1;j<=6;j++){
        const u=j/6,q=[side*(.14+.083*u+.034*sin(t*3-u*4)*u),
          chest+.09+u*(.052*run-.117+.066*sin(t*4-u*3+side)),.22-u*(.39+.16*run)];
        link(last,q,.035,.031,tint,4);last=q;
      }
    }
  }
  if(r.answers[8]===1)link([0,chest-.029,.416],[0,chest-.112,.423],.05,.066,0xffbb55);
  if(r.bond>=2)link([0,chest+.02,.396],[0,chest-.04,.396],.042,.03,0xffbf41);
  for(const j of [-1,1]){
    for(const q of [-1,1]){
      const stride=sin(phase)*j*q*run*(1-k);
      const hip=[.099*j,q>0?chest:back,.174*q];
      const lift=.106*max(0,j*q*cos(phase))*run+(f.dig>0&&f.dig<.85&&q>0?.12*max(0,j*sin(t*24)):0);
      const foot=[.106*j,.032+lift,q*.23+stride*.172+.114*s+.15*k];
      const elbow=lerp3(hip,foot,.53);elbow[2]-=q*(.072+.035*run);
      link(hip,elbow,.078,.061,coat);
      link(elbow,foot,.057,.034,0x9f502e);
      link(foot,add3(foot,[0,0,.076]),.044,.031,ink);
    }
    const ear=.025*sin(t*2.5+j)+.055*f.ears+.065*max(0,sin(t*4+j))**17;
    h([j*.092,.064,0],[j*(.143-ear*.35),.258+ear,-.075],.093,.011,coat,5);
    h([j*.092,.078,.043],[j*(.138-ear*.35),.232+ear,-.047],.061,.004,0xcb5c47,5);
    h([j*.107,-.041,.082],[j*.218,-.101,.023],.085,.008,coat,5);
  }
  h([0,-.015,-.073],[0,0,.121],.168,.135,coat,9);
  h([0,-.037,.093],[0,-.052,.282],.108,.042,0xfff9dc);
  h([0,-.042,.271],[0,-.049,.308],.049,.027,ink);
  const blink=k>.2||f.contact>.47||sin(t*1.52)>.994;
  for(const j of [-1,1]){
    h([j*.071,.018,.151],[j*.113,.036,.124],blink?.009:.026,.013,ink);
    if(!blink)h([j*.074,.025,.174],[j*.09,.031,.16],.009,.007,0xffb73c);
    h([j*.103,-.014,.132],[j*.143,-.013,.086],.013,.006,mark);
  }
  // A travelling wave through the tail lags behind the hips at each joint.
  for(let i=0;i<(game.stage===5?3:1);i++){
    let prev=[0,back,-.18];
    for(let j=1;j<=8;j++){
      const u=j/8,wave=sin(f.tailPhase-u*1.8);
      const bend=(i===0?0:i===1?.37:-.37)+wave*(.12+.22*f.happy);
      const p=[u*bend*(1-k)+k*.34*sin(PI*u),back+(.37*u*u-.14*run*u+.079*sin(u*PI))* (1-k),-.18-.69*u+.11*u*u+.99*k*u];
      const size=v=>.024+.108*sin(PI*v)**.64;
      link(prev,p,size(u-.125),size(u),j>5?tip:coat);
      prev=p;
    }
  }
  if(f.toy){
    const b=f.toy,v=clamp((b.age-.28)/.7);
    const x=b.start.x+(b.x-b.start.x)*v,z=b.start.z+(b.z-b.start.z)*v;
    const p=b.carried?point(...head([0,-.104,.27])):[x,(b.height??foxLand(game,x,z)+.71)*(1-v)+(foxLand(game,b.x,b.z)+.08)*v+3.9*v*(1-v)+.12*max(0,sin((b.age-.98)*15))*Number(b.age>.98&&b.age<1.19),z];
    bone(p,add3(p,[.074,.11,.045]),.089,.041,0x97441d,7);
    bone(p,add3(p,[-.116,.07,.006]),.04,.006,0xffc044,5);
  }
  if(f.lead&&f.dig>.85){
    const o=f.lead,y=foxLand(game,o.x,o.z)+1.07+.07*sin(t*3);
    cone(o.x,y,o.z,.13,0,.18,0xffe189,5);cone(o.x,y-.18,o.z,0,.13,.18,0x75ffd9,5);
  }
}
function wildModels(g,t,visible){
  if(g.arena)return;
  const r=g.life,f=r.fox,env=skyAt(g);
  for(const b of r.flocks){
    if(b.district!==g.district||b.flight===1||!visible(b))continue;
    for(let j=0;j<3;j++){
      const u=b.flight,fly=clamp(u*9),a=2.4*j+.65;
      const x=b.x+cos(a)*(.48+u*5.5),z=b.z+sin(a)*(.48+u*5.5);
      const y=foxLand(g,b.x,b.z)+.163+u*(3+j*.96)+.09*abs(sin(5*t+j))*fly;
      const pt=(i,h,k)=>[x+i*cos(a)+k*sin(a),y+h,z+k*cos(a)-i*sin(a)];
      const wing=sin(31*t+j)*fly;
      bone(pt(0,0,-.11),pt(0,.016,.074),.053,.083,0x825044,5);
      bone(pt(0,.061,.048),pt(0,.082,.12),.065,.05,ink,5);
      bone(pt(0,.08,.152),pt(0,.066,.216),.038,.006,gold,4);
      for(const q of [-1,1]){
        tri(pt(.033*q,.046,.06),pt(.04*q,0,-.156),pt(q*(.078+.23*fly),.23*wing,.015),0xd6d1ba);
        bone(pt(q*.034,-.022,.044),pt(q*.039,-.135,.056),.013,.009,ink,4);
      }
    }
  }
  for(const p of f.paws)if(visible(p)&&(env.snow||env.rain>.2||f.lead)){
    const age=r.elapsed-p.t,w=.054*clamp((4-age)/2);
    const x=p.x+.112*p.j*cos(p.a),z=p.z-.112*p.j*sin(p.a);
    cone(x,foxLand(g,x,z)+.042,z,w,w,.007,f.lead?0xffc563:0x4b5360,5);
  }
  if(env.night||env.hour===18)for(let j=0;j<16;j++){
    const a=j*2.41+t*.16,x=(g.district?0:2)+sin(a)*(1.4+j*.27),z=(g.district?10:1)+cos(a)*3;
    if(visible({x,z})){
      const y=foxLand(g,x,z)+.91+.36*sin(t*1.4+j);
      const size=.023+.014*sin(t*3+j);
      bone([x,y,z],[x,y+.043,z],size,.014,0xffec86,4);
    }
  }
}

function floatingLight(j,t){
  const lake=sites[2];
  return {x:lake.x-3.2+j*1.21+.16*sin(t*.7+j),z:lake.z-3+.83*sin(j*3.8+t*.25),y:.17+.058*sin(t*2+j)};
}
function livingModels(g,t,cam,w,h){
  const r=g.life,visible=o=>abs(cam.x-o.x)<w/P/2+2&&abs(cam.z-o.z)<h/P+3;
  lifeDetails(g,t,visible);wildModels(g,t,visible);
  if(visible(r.fox))spiritFox(g,t);
  if(g.film)memoryObjects(g,t);
  if(visible(sites[2]))for(let j=0;j<6;j++){
    const o=floatingLight(j,t);
    lantern(o.x,o.z,o.y,.59,false);
  }
  for(const a of sites)if(visible(a)&&!g.arena){
    const env=skyAt(g),walk=(1-r.shelter[a.i])*clamp((dist(g.hero,a)-2)/3);
    const z=a.z+.43*walk*sin(t*.48+a.i),x=a.x+1.2*r.shelter[a.i]+walk*.86*cos(t*.48+a.i),c=r.met.includes(a.i)?0x94dfda:0xc7824f;
    cone(x,.07,z,.31,.19,.96,c);cone(x,1,z,.22,.16,.34,0x2a263c);
    cone(x,1.29,z,.45,0,.21,c);
    for(const j of [-1,1]){
      const side=x+.235*j;
      bone([x+.14*j,.94,z],[side,.65,z+.14],.118,.097,c);
      bone([side,.65,z+.14],[side,.64+.042*sin(t*3),z+.215],.079,.057,0xf3bb8a);
    }
    if(env.night||env.storm)lantern(x+.33,z+.26,.24,.32,false);
    if(a.kind==='garden')for(let j=0;j<4;j++)cone(x+2*sin(j*2+t*.4),.93+sin(t+j)*.28,z+2*cos(j*2),.14,.07,.3,0x97ffec);
  }
  if(!g.arena)for(const a of ruins)if(!r.memories.includes(a.i)&&visible(a)){
    box(a.x,.51+sin(t*2)*.074,a.z,.41,.23,.15,0xffdd95);
    box(a.x,.49+sin(t*2)*.074,a.z,.078,.29,.161,0xd74732);
  }
  if(!g.arena)for(const a of stones)if((g.quiet||a.i>=5)&&visible(a)){
    const lit=r.solved.includes(a.i)||r.tiles[a.i][a.j];
    cone(a.x,0,a.z,.38,.28,.73,0x526675,6);
    for(let i=0;i<=a.j;i++)box(a.x+.131*(i-a.j*.5),.74,a.z,.071,.13,.28,lit?0x7fffe5:0xffb860);
  }
  if(House.built(g)&&(visible(camps[0])||House.inside(g)))reedHouse(g,t);
  for(const o of camps)if(r.camps.includes(o.i)&&visible(o)){
    for(let i=0;i<6;i++)cone(o.x+sin(4*i)*.22,.16,o.z+cos(4*i)*.19,.19,.01,.52+.28*sin(9*t+i),i%2?0xff7825:0xffda5d,5,1,.11*sin(t*4+i));
  }
}

function lifeDetails(g,t,visible){
  const r=g.life,env=skyAt(g),p=g.hero;
  for(const a of sites)if(visible(a)){
    const {x,z,i}=a;
    if(r.solved.includes(i)||g.cleared.includes(i)){
      for(let j=0;j<21;j++){
        const u=x+4.8*cos(j*2.41),v=z+2.9*sin(j*2.41);
        cone(u,.06,v,.038,.027,.34,0x39734b,4);
        cone(u,.4,v,.06,.14,.12,[0xf69d5f,0xf6bb50,0x92ddff,0xb484fc,0xfcf5ff,0xa2df73,0x799fff,0xff8aa0,0xe6c769][i],5);
      }
    }
    if(env.storm){
      cone(x+1.25,1.93,z-.3,1.45,.18,.66,0x994230,6);
      box(x+1.86,0,z-.53,.09,2,.09,ink);
    }
  }
  for(const a of r.deer)if(visible(a)){
    const z=a.z,x=a.x,c=0xbe774a,bounce=a.flee?.15*abs(sin(a.phase)):0;
    const pt=(u,y,v)=>[x+cos(a.a)*u+sin(a.a)*v,y+bounce,z+cos(a.a)*v-sin(a.a)*u];
    bone(pt(0,.73,-.39),pt(0,.81,.33),.23,.19,c,6);
    const brow=1.28-.93*a.graze,reach=.5+.28*a.graze;
    bone(pt(0,.76,.28),pt(0,brow,reach),.15,.1,c,6);
    bone(pt(0,brow+.04,reach-.06),pt(0,brow-.02-.19*a.graze,reach+.22),.14,.08,0xd79758,6);
    for(let j of [-1,1]){
      bone(pt(.06*j,brow+.11,reach-.03),pt(.21*j,brow+.27,reach-.09),.06,.015,c,5);
      for(let k of [-1,1])bone(pt(.12*j,.73,k*.31),pt(.15*j,.03,k*.35+(.19*clamp(a.speed/3)*sin(a.phase)*k*j)),.062,.028,0x753e30,5);
    }
  }
  if(visible(sites[2]))for(let j=0;j<7;j++){
    const a=.43*t+j*1.74,x=33+(2+j*.37)*sin(a),z=-39+1.87*cos(a);
    bone([x,.13,z],[x+.52*cos(a),.13,z-.29*sin(a)],.046,.097,j%2?0xff7236:0xffebdf,6);
    tri([x,.14,z],[x-.16*cos(a),.14,z+.15],[x-.16*cos(a),.14,z-.11],0xff973a);
  }
  if(r.carry>=0)cone(p.x+.71,1.39+.13*sin(t*3),p.z,.14,.04,.25,0xacf5ee);
  if(!r.camps.includes(0)||!visible(camps[0]))return;
  if(r.answers[8]===0||r.answers[2]===0)lantern(2.28,2.41,0,.51);
  if(r.choice==='stay')for(const a of [-1,1])lantern(4.5+a*1.36,1.14,0,.84);
  if(r.choice==='free')for(let j=0;j<5;j++){
    const a=j*1.21+t*.22;
    lantern(3+2.55*sin(a),2+2*cos(a),1.72+.37*cos(a*2),.4,false);
  }
  if(r.replies.length&&!g.interior){
    bone([2.22,1.53,-.36],[4.09,1.53,-.36],.012,.012,ink,4);
    r.replies.forEach((i,k)=>{
      const x=2.41+k*.35,z=-.36+.024*sin(t*2+k);
      box(x,1.21,z,.216,.32,.016,0xffe2a7);
      box(x,1.27,z+.018,.074,.068,.012,[0xc73d35,0xe67936,0x438aa9,0x7057a2,0x65946b][i]);
    });
  }
  const [layout,blade,shade,flowers,bed,pages]=r.decor;
  const x=[3.48,8.73,1.31][layout],z=[.23,1.53,-1.7][layout];
  box(x,0,z,1.74,.31,.67,0x744437);
  for(let j of [-1,1])box(x+j*.52,.31,z,.08,.32,.09,ink);
  for(let i=0;i<(r.choice?2:1);i++){
    cone(x-.56+i*.33,.32,z+.19,.076,.109,.142,0xe8dac4,8);
    cone(x-.56+i*.33,.464,z+.19,.087,.087,.005,0x794932,8);
  }
  if(blade)bone([x-.8,.6,z],[x+.92,.7,z],.047,.017,blade===1?0xd2eeff:gold);
  for(let j of [-1,1]){
    cone(5.5+j*1.28,1,-.45,.23,.2,.51,[0xffaa43,0x58feeb,0xfb85b0][shade],7);
    if(pages&&!g.interior)for(let k=0;k<min(5,r.memories.length);k++)box(5.5+j*(2+k*.18),1.15,-.43,.14,.35,.03,pages===1?0xffdfae:0xfba4a2);
  }
  for(let j=0;j<flowers*9;j++)cone(7.9+sin(j*4),.15,j*.13,.11,.05,.43,j%2?0xf690be:0xffdd8a,6);
  if(bed)cone(4.3,.04,2.58,.64,.57,.16,bed===1?0xad4d3e:0x48788b,9,.73);
}

// Small objects in the same 3D space as the traveller and the fox.
function memoryObjects(g,time){
  const {id,line,pick,still,age}=g.film,h=g.hero;
  const t=still?0:time,opened=line>=4;
  const x=h.x-.32,z=h.z-.71;
  if([0,6,8,9].includes(id)){
    box(x,.015,z-.76,.41,.092,.84,0x623328);
    for(let j of [-1,1]){
      const k=z-.76+.15*j,up=j<0||id===9&&opened;
      cone(x,.107,k,up?.071:.103,up?.103:.071,.139,0xa1bab4,10);
      cone(x,.246,k,up?.094:.067,up?.094:.067,.009,up?0x557c93:0xcbd8c7,10);
      if(up)cone(x,.256,k,.036,.043,.004,0xf9ebc3,8);
    }
    if(id===8)cone(x,.11,z-.47,.054,.02,.17,0xef9945,6);
    if(id===0||id===6)for(let i=0;i<4;i++){
      const k=(t*1.4+i*.254)%1;
      if(k<.58)bone([x,.27+1.1-k*1.9,z-.91],[x,.23+1.1-k*1.9,z-.91],.005,.012,0xa8c6f2,4);
    }
  }
  if(id===1||id===2){
    for(let i=0;i<25;i++){
      const a=i*2.4+t*.58,u=(i*.73+t*.24)%1;
      const b=x+1.21+.88*sin(a),c=z+2.51*cos(a);
      const y=id===1?2.8*(1-u):.22+1.74*u;
      const w=id===1?.081:.018;
      tri([b-w,y,c],[b+w,y+w*sin(a*5),c],[b,y+w*cos(a*4),c+2*w],i%2?0xff9938:0xef4523);
    }
    if(id===2)lantern(x+.1,z,.012,.69);
  }
  if(id===4){
    for(let i=0;i<3;i++){
      const v=z-1.1-i*.26,w=sin(t*2.1+i*.47)*(opened&&pick?.125:.034);
      bone([x,2.85,v],[x+w,1.47+i*.11,v],.008,.008,0xf2e0c3,4);
      cone(x+w,1.27+i*.11,v,.107,.034,.2,gold,7);
      box(x+w,1+i*.11,v,.01,.26,.07,0xcc4225);
    }
  }
  if(id===3||id===9&&opened){
    const n=id===9?5:opened?2:1;
    for(let j=0;j<n;j++){
      const a=j*tau/n+t*.18;
      lantern(x+1.3+sin(a)*.44,z+1.7*cos(a),
        .45+.1*sin(a*3)+(id===9?min(1.45,(still?1:age)*.37):0),.47,false);
    }
  }
  if(id===5)for(let j=0;j<16;j++){
    const v=z-1.3+j*.081;
    cone(x+.16*sin(j*5),.016,v,.029,.007,.035,gold,4);
  }
}

// The facade retracts into a cutaway as the threshold is crossed. Upstairs
// shares the same footprint, with a real opening over the flight of stairs.
function reedHouse(g,t){
 const p=g.hero,cut=ease(g.interior||0),floorY=House.level(g),up=floorY>1.55;
 const wood=0x522e29,cedar=0xa15332,rail=0x352330,straw=0xc9a667,cream=0xffda92;
 const screen=(x,z,y,w,h,silk)=>{
   if(h<.05)return;
   box(x,y,z,w,h,.069,silk);
   for(let i=-2;i<=2;i++)box(x+i*w/4,y,z+.045,.037,h,.038,wood);
   for(let i=0;i<=5;i++)box(x,y+h*i/5,z+.05,w,.034,.04,wood);
   box(x,y,z+.058,w,h*.18,.05,cedar);
 };
 function door(i,y,h){
   const [x,z]=House.doors[i],slide=ease(g.screens?.[i].slide||0);
   if(h<.04)return;
   for(const j of [-1,1]){
     const X=x+j*(.55+slide*.54);
     screen(X,z,y,max(.034,1.1-slide*1.07),h,0xf3bb70);
     box(X-j*.41*(1-slide),y+h*.41,z+.11,.066,h*.16,.04,rail);
     box(x+j*1.17,y,z,.14,h+.08,.16,wood);
   }
   box(x,y+h,z,2.54,.105,.18,rail);
 }
 const lamp=(x,y,z)=>lantern(x,z,y,.67,false);
 function mats(y){
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const x=2.91+1.72*i,z=-1.68-2.06*j;
     box(x,y-.058,z,1.72,.065,2.06,0x464134);
     box(x,y+.008,z,1.665,.012,1.99,(i+j)%2?0xc39558:0xd5ad70);
     for(const s of [-1,1])box(x+s*.79,y+.021,z,.038,.01,1.96,0x385555);
   }
   box(9.95,y-.08,-8.13,2.1,.1,1.74,cedar);
   if(!y)box(9.95,-.02,-1.48,2.1,.043,1.77,cedar);
 }
 function walls(y,upper){
   box(6.5,y,-9,9,2.69,.14,wood);
   for(const x of [3.8,7.25,9.92]){
     screen(x,-8.91,y+.52,x===9.92?1.58:2.63,1.73,upper?0xffce83:0xdfa561);
     lamp(x-.66,y+.44,-8.47);
   }
   for(const x of [2,11]){
     box(x,y,-4.8,.13,cut>.45?.47:2.73,8.44,wood);
     for(const z of [-.6,-4.65,-9])box(x,y,z,.17,2.72,.17,cedar);
   }
   box(5.52,y,-6.85,.13,1.44,4.34,wood);
   const H=.18+2.07*ease((p.z+5.42)/.93);
   for(const [x,w] of [[2.34,.68],[5.52,1.21],[8.68,.64]])box(x,y,-4.65,w,H,.17,wood);
   door(upper?3:1,y,H);door(upper?4:2,y,H);
   box(9,y,upper?-3.97:-5.81,.13,.59,upper?6.62:6.35,wood);
   if(upper)box(5.5,y,-.62,7,.35,.14,wood);
 }
 if(!up){
   mats(0);walls(0,false);
   // Indigo runner, inset brass seams and a cedar shoe shelf.
   box(5.5,.036,-2.48,1.67,.014,3.69,0x294453);
   for(const s of [-1,1]){
     box(5.5+s*.765,.052,-2.48,.03,.01,3.67,gold);
     box(5.5+s*.692,.052,-2.48,.018,.01,3.67,cream);
     box(2.46+s*.235,.035,-2.04,.092,.65,1.49,wood);
     for(let i=0;i<3;i++)cone(2.47+s*.12,.24,-1.56-.48*i,.092,.087,.056,0xc17b47,8,1.63);
   }
   for(const y of [.16,.66])box(2.46,y,-2.04,.65,.069,1.54,cedar);
   lamp(2.48,.733,-2.15);
   for(let k=0;k<3;k++)for(let j=0;j<6;j++){
     const a=j*PI/3,x=5.5,z=-1.31-k*1.17;
     tri([x,.058,z],[x+.21*sin(a),.058,z+.21*cos(a)],[x+.095*sin(a+.52),.058,z+.095*cos(a+.52)],gold);
   }
   box(3.75,.04,-7,2,.38,1.19,wood);
   box(3.75,.42,-7,2.06,.085,1.27,cedar);
   for(const j of [-1,1]){
     cone(3.75+j*.54,.51,-7,.126,.15,.14,0xffeed8,9);
     cone(3.75+j*.54,.653,-7,.12,.12,.008,0x673828,9);
     box(3.75,.03,-7+j*1.12,.82,.084,.62,0x903636);
   }
   cone(3.75,.51,-7,.266,.18,.34,0x374c4a,10);
   box(7.2,.035,-7,2.05,.46,1.07,wood);
   for(let j=0;j<5;j++)box(6.82,.51+j*.047,-7,.61,.045,.4,j%2?0x515e6a:cream);
   box(7.55,.52,-7,.56,.012,.68,0xffedbf,.15);lamp(8,.52,-7.1);
 }
 for(let i=0;i<15;i++){
   const y=2.85*(i+1)/15,z=-2.35-4.9*(i+.5)/15;
   box(10,y-.2,z,1.94,.2,.33,wood);
   box(10,y,z,1.97,.027,.318,i%2?0xb26b40:0x995533);
   if(i%3===0)box(10.89,y,z,.08,.71,.08,cedar);
 }
 bone([10.89,.8,-2.35],[10.89,3.65,-7.25],.077,.077,wood);
 if(up){
   mats(2.85);walls(2.85,true);
   box(3.75,2.89,-7,1.94,.18,1.95,cream);
   box(3.75,3.07,-6.75,1.92,.14,1.33,0x365066);
   box(3.75,3.08,-7.67,1.08,.19,.46,0xffe7c3);
   for(let i=0;i<4;i++)box(3.75,3.214,-6.37-i*.14,1.94,.012,.047,i===2?gold:0x698590);
   screen(3.64,-.66,3.19,2.34,1.29,0xe8ae64);
   for(let j=0;j<4;j++)box(3.65,3.28+j*.036,-2.29,.43,.036,.31,j%2?0xb34132:cream);
   box(3.65,2.86,-2,2.02,.34,.86,wood);box(3.65,3.21,-2,1.68,.1,.74,0xc74631);
   lamp(2.48,2.91,-2);
   cone(7.25,2.89,-7.35,1,1.08,.74,cedar,16,.83);
   for(const y of [3,3.47])cone(7.25,y,-7.35,1.09,1.09,.055,rail,16,.83);
   cone(7.25,3.64,-7.35,.97,.97,.016,0x539895,20,.83);
   for(let j=0;j<11;j++){
     const u=(t*.33+j*.163)%1,x=7.25+.61*sin(j*21+t*.8);
     if(g.steam||j<3)bone([x,3.69+u,-7.3],[x+.09,3.79+u,-7.38],.021*(1-u),.007,0xb6dfd6);
   }
   box(8.4,2.9,-8.23,.78,.72,.68,wood);
   cone(8.4,3.63,-8.23,.19,.34,.18,cream,10);
   box(8.4,3.9,-8.79,.81,.98,.04,0x91b8bc);
 }
 if(cut<.995){
   const h=2.42*(1-cut);
   for(const [x,w] of [[3.18,2.4],[8.8,4.4]]){
     box(x,0,-.6,w,h,.14,wood);screen(x,-.5,h*.23,w*.76,h*.62,cream);
   }
   door(0,0,h);
   for(const x of [4.09,6.91])lamp(x,h*.68,-.21);
   // Raised ridge and curved eaves disappear behind the camera.
   const y=2.8+cut*6.2;
   box(6.5,y,-4.8,9,2.58,8.55,wood);
   for(let i=0;i<4;i++)screen(3.1+i*2.22,-.47,y+.39,1.68,1.66,cream);
   for(let j=0;j<2;j++){
     const b=y-.35+j*2.9;
     for(let i=0;i<22;i++){
       const x=1.25+i*.5,lift=.41*((i-10.5)/10.5)**6;
       box(x,b+lift,-4.75,.506,.19,9.74,0x263245);
       if(j)for(let k=0;k<6;k++)box(x,b+lift+.19+k*.18,-4.75,.5,.19,9.45-k*1.48,k%2?0x374458:0x303849);
     }
     box(6.5,b-.12,-.36,9.68,.135,.32,cedar);
   }
 }
}
