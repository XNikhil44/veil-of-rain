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
  for(const {x,z} of camps){
    for(let j=0;j<9;j++)rock(x+.56*cos(.7*j),0,z+.5*sin(.7*j),.18,0x514757);
    for(let j of [1,-1])box(x,.05,z,.86,.16,.17,0x65422a,j*.7);
    for(let j of [-1,1])box(x+1.51+.94*j,0,z-1.41,.12,1.96,.14,0x632b28);
    cone(x+1.51,1.77,z-1.46,1.83,.6,.53,0x4a454d,4,.7,0,0,PI/4);
  }
}
function spiritFox(game,t){
  const f=game.life.fox,a=f.angle,coat=game.stage>=3?0xd8fff8:0xf4edd7;
  const k=f.sleep?.62:1,base=height(f.z)+.09;
  const point=(x,y,z)=>[f.x+x*cos(a)+z*sin(a),base+y*k,f.z+z*cos(a)-x*sin(a)];
  function link(p,q,r,l,c){bone(point(...p),point(...q),r,l,c,6)}
  link([0,.34,-.23],[0,.4,.22],.169,.174,coat);
  for(const j of [-1,1]){
    for(const q of [-1,1]){
      const stride=sin(f.walk)*j*q;
      link([j*.095,.31,q*.16],[j*.117,.046+.082*max(stride,0),q*.23+stride*.126],.078,.044,coat);
    }
    link([j*.098,.57,.31],[j*.143,.79,.28],.087,.009,0xf78a69);
  }
  link([0,.46,.26],[0,.535,.398],.201,.156,coat);
  link([0,.49,.39],[0,.467,.57],.126,.043,coat);
  for(const j of [-1,1])link([j*.101,.54,.442],[j*.124,.57,.43],.038,.022,ink);
  for(let j=0;j<(game.stage===5?3:1);j++){
    const sway=(j===0?0:j===1?.22:-.22)+sin(t*3)*.11;
    link([0,.37,-.18],[sway,.45,-.57],.084,.148,coat);
    link([sway,.45,-.57],[sway*1.51,.68,-.74],.144,.027,game.stage?0x81ffda:0xfea983);
  }
}
function floatingLight(j,t){
  const lake=sites[2];
  return {x:lake.x-3.2+j*1.21+.16*sin(t*.7+j),z:lake.z-3+.83*sin(j*3.8+t*.25),y:.17+.058*sin(t*2+j)};
}
function livingModels(g,t,cam,w,h){
  const r=g.life,visible=o=>abs(cam.x-o.x)<w/P/2+2&&abs(cam.z-o.z)<h/P+3;
  if(visible(r.fox))spiritFox(g,t);
  if(visible(sites[2]))for(let j=0;j<6;j++){
    const o=floatingLight(j,t);
    lantern(o.x,o.z,o.y,.59,false);
  }
  for(const a of sites)if(visible(a)&&!g.arena){
    const {x,z}=a,c=r.met.includes(a.i)?0x94dfda:0xc7824f;
    cone(x,.07,z,.31,.19,.96,c);cone(x,1,z,.22,.16,.34,0x2a263c);
    cone(x,1.29,z,.45,0,.21,c);
    if(a.kind==='garden')for(let j=0;j<4;j++)cone(x+2*sin(j*2+t*.4),.93+sin(t+j)*.28,z+2*cos(j*2),.14,.07,.3,0x97ffec);
  }
  if(!g.arena)for(const a of ruins)if(!r.memories.includes(a.i)&&visible(a)){
    box(a.x,.51+sin(t*2)*.074,a.z,.41,.23,.15,0xffdd95);
    box(a.x,.49+sin(t*2)*.074,a.z,.078,.29,.161,0xd74732);
  }
  if(g.quiet)for(const a of stones)if(visible(a)){
    const lit=r.solved.includes(a.i)||verses[a.i].indexOf(a.j)<r.puzzle[a.i];
    cone(a.x,0,a.z,.38,.28,.73,0x526675,6);
    for(let i=0;i<=a.j;i++)box(a.x+.131*(i-a.j*.5),.74,a.z,.071,.13,.28,lit?0x7fffe5:0xffb860);
  }
  if(r.camps.includes(0))lodge(5.5,-1.43,.8);
  for(const o of camps)if(r.camps.includes(o.i)&&visible(o)){
    for(let i=0;i<6;i++)cone(o.x+sin(4*i)*.22,.16,o.z+cos(4*i)*.19,.19,.01,.52+.28*sin(9*t+i),i%2?0xff7825:0xffda5d,5,1,.11*sin(t*4+i));
  }
}
