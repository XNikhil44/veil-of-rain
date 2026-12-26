// A second camera looks across the bell court at ground level. Both fighters,
// the steel, the shrine and all contact effects are projected from 3D points.
function cinematic(ctx,game,still){
  const {w,h,data,z}=target;
  const {time:t,style,duration}=game.finisher;
  const vault=style==='vault';
  const beat=(start,end)=>ease((t-start)/(end-start));
  const u=t/duration,curve=name=>motion(name,u);
  const [range,look,orbit]=curve('camera');
  const twist=still?0:orbit*(vault?-1:1);
  const c=cos(twist),s=sin(twist),focus=still?1.1:look;
  const lens=min(h*1.45,w*1.09),distance=still?5.75:range;
  const elevation=still?.16:.17-.11*beat(.05,.79)+.12*beat(1.43,2.2);
  const ce=cos(elevation),se=sin(elevation);
  cinematicCamera=(x,y,z)=>{
    const depth=x*s+z*c,up=y-focus;
    const front=depth*ce+up*se,k=lens/max(.5,distance-front);
    return [w*.5+(x*c-z*s)*k,h*.51-(up*ce-depth*se)*k,front];
  };
  z.fill(-200);
  for(let y=0;y<h;y++)data.fill(packed(mix(0x071324,0x526e82,clamp(y/h*1.6))),y*w,(y+1)*w);
  // Distant silhouettes and stone paving.
  // A continuous dark underlay closes the mortar joints between the slabs.
  for(let i=-8;i<7;i++){
    quad([i,-.02,-14],[i+1,-.02,-14],[i+1,-.02,2.25],[i,-.02,2.25],0x152637);
  }
  for(let j=-13;j<=13;j++){
    let x=j*.93,r=1.48+.39*sin(j*14);
    for(let i=0;i<3;i++)cone(x,i*.94,-9+sin(j*3),r-.23*i,0,2.4+.81*cos(j),0x244457,6);
  }
  for(let row=-7;row<4;row++)for(let u=-6;u<=6;u++){
    let x=u*1.06+(row%2)*.53;
    if(x*s+row*c>3.95)continue;
    quad([x-.524,0,row-.492],[x+.524,0,row-.492],[x+.524,0,row+.492],
      [x-.524,0,row+.492],shade(0x304854,.86+.15*cos(row*7+u*5)));
  }
  gate(-5.3);
  for(let x of [-3.1,3.1,-1.9,1.9])lantern(x,-2.4-abs(x)*.24,0,1.09);
  const [hx,leap,hz]=curve(style);
  const [ex,collapse,pitch]=curve('victim');
  const [drive,drop,yaw]=curve('body');
  const [edge,angle,reach]=curve('blade');
  const hero={...game.hero,x:hx,z:hz,angle:PI/2};
  const boss={...game.foes[0],x:ex,z:0,angle:-PI/2};
  const scale=['monk','warden'].includes(boss.kind)?1.2:1.09;
  const centre=ex-.26*scale*sin(pitch);
  const hitY=.085+scale*(.81-collapse+.26*cos(pitch));
  const bind=beat(.18,.33)*(1-beat(.42,.58)),contact={x:-.04,y:1.43+leap*.41,z:0};
  const thrust=beat(.54,.71)*(1-beat(1.53,1.74));
  for(let p of [hero,boss]){
    Object.assign(p,{wind:0,guard:0,blocking:false,dash:0,swing:0,hurt:0,broken:0,
      moving:false,stun:0,clash:bind,heal:0,art:null});
    const r=p===boss?.47*(1-beat(1.94,2.24)):.48-leap*.23;
    if(r>.01)cone(p.x,.013,p.z,r,r,.003,0x121d29,14,.63);
  }
  const measure={};
  actor(hero,t,false,contact,{
    cinema:true,step:.18*beat(.06,.39)-.16*beat(1.41,1.72),
    drive,lift:leap,drop,yaw,blade:edge,pitch:angle,
    hand:[.14*(1-thrust),1.075+.26*bind,reach],bind,
    aim:[centre,hitY-.042,0],aimWeight:thrust,measure,
    stain:game.blood?beat(.85,1.03):0
  });
  if(t>1.91&&t<2.19)target.dissolve=beat(1.91,2.19);
  if(t<2.19)actor(boss,t,false,contact,{
    cinema:true,bind,step:.07,drop:collapse,bend:pitch,drive:0,
    blade:.72+1.59*beat(.79,1.59),pitch:.85-1.68*beat(.8,1.74),
    yaw:.53*(1-beat(.45,.75))-.44*beat(1.54,1.93)
  });
  target.dissolve=0;
  const entry=centre-.21*scale,exit=centre+.21*scale;
  const depth=measure.tip[0]-entry;
  const contactY=hitY-.042;
  if(game.blood&&t>.79&&t<2.16){
    // Place the cut at the armour seam; the same depth buffer occludes the
    // steel behind the near plate until its tip clears the back plate.
    const open=beat(.79,.88)*(1-beat(1.91,2.16));
    for(let j=0;j<8;j++){
      const a=j*.785,b=(j+1)*.785;
      const point=(r,angle)=>[entry-.025+cos(angle)*r*.019,contactY+sin(angle)*r*.058*open,.06+cos(angle)*r*.094*open];
      tri(point(0,0),point(1,a),point(1,b),j%2?0x4b0a13:0x731220);
      quad(point(1,a),point(1,b),point(1.28,b),point(1.45,a),j%2?0xaf1f27:0x85111e);
    }
    // An exit split on the far plate opens only after breakthrough.
    const back=beat(.87,.96)*(1-beat(1.89,2.1));
    if(back)for(let j=0;j<9;j++){
      const dy=.065*sin(j*2.4)*back,dz=.089*cos(j*2.4)*back;
      const tip=[exit+.036+back*(.04+.027*cos(j*4)),contactY+dy*1.65+.036,.06+dz*1.1];
      tri([exit,contactY+.03,.06],[exit+.027,contactY+dy,.06+dz],tip,j%2?0x941325:0x580816);
      if(j%3===0)tri(tip,[exit+.046,tip[1],tip[2]+.026],[exit+.05,tip[1]-.19*beat(.99,1.7),tip[2]],0x690d20);
    }
    for(let j=0;j<5;j++){
      let y=contactY-.33*beat(.91+j*.037,1.73+j*.04);
      const z=.016+j*.025;
      tri([entry-.03,contactY,z],[entry-.03,contactY,z+.025],[entry-.015,y,z+.04],0x85091c);
    }
  }
  if(game.blood){
    // A few heavy drops leave the moving edge just after the pull-back.
    if(t>1.47&&t<1.93)for(let j=0;j<4;j++){
      const [x,y,z]=measure.tip,d=.47*(t-1.47)+.02*sin(t*20+j);
      const dx=(measure.grip[0]-x)*.085*j,dz=(measure.grip[2]-z)*.085*j;
      tri([x+dx,y,z+dz],[x+dx+.023,y,z+dz],[x+dx,y-d*(.47+.22*sin(j)),z+dz],0x860d1c);
    }
    const spread=beat(1.14,2.2);
    if(spread)for(let j=0;j<17;j++){
      let a=j*2.4,l=.14+.033*j;
      const x=.91+l*cos(a),v=.08+l*sin(a);
      cone(x,.018,v,.19*spread,.18*spread,.003,j%3?0x601020:0x430c19,7,.6);
    }
  }
  ctx.putImageData(target.im,0,0);
  function halo(x,y,z,r,k,color){
    const [u,v]=project([x,y,z]);
    const g=ctx.createRadialGradient(u,v,0,u,v,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    ctx.globalAlpha=clamp(k);ctx.fillStyle=g;ctx.fillRect(u-r,v-r,2*r,2*r);ctx.globalAlpha=1;
  }
  ctx.globalCompositeOperation='lighter';
  for(let x of [-3.1,3.1,-1.9,1.9])halo(x,1.21,-2.4-abs(x)*.24,58,.65,'#ff902c');
  for(let x of [-2.78,2.78])halo(x,2.69,-5.3,49,.45,'#ff7939');
  for(let [time,ox,oy] of [[.36,-.04,contact.y],[.8,entry,1.12]]){
    const d=t-time;if(d<0||d>.4)continue;
    halo(ox,oy,0,time<.5?72:39,1.1-d*7,'#ffbc51');
    for(let j=0;j<43;j++){
      const v=5+sin(j*658)*3;
      const path=q=>project([ox+q*v*cos(j*3.4),oy+q*(1.3+v*sin(j*3.4))-7*q*q,q*2*cos(j)]);
      const [x,y]=path(d),[u,b]=path(max(0,d-.047));
      ctx.globalAlpha=clamp(1-d*2.5);ctx.strokeStyle=j%2?'#ff7c22':'#ffdfa5';
      ctx.lineWidth=j%3===0?2:1;ctx.beginPath();ctx.moveTo(u,b);ctx.lineTo(x,y);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  if(t>1.89){
    const q=t-1.89;
    halo(ex,.79,0,131,1.4*sin(PI*clamp(q/.44)),'#6bdcff');
    for(let j=0;j<133;j++){
      const [x,y]=project([ex+sin(j*5.27)*(.24+q*1.9),.16+(j%29)/21+q*(1+sin(j)),q*cos(j*75)]);
      ctx.fillStyle=j%3?'#92fff5':'#fffbe2';ctx.globalAlpha=clamp(1.5-q*2);
      ctx.fillRect(x,y,2,3);
    }
    ctx.globalAlpha=1;
  }
  ctx.globalCompositeOperation='source-over';
  if(game.blood){
    // Deterministic ballistic droplets from entry, breakthrough and withdrawal.
    // This clock is independent of frame rate and camera motion.
    for(let [start,origin,speed,amount] of [[.8,.45,-1,27],[.88,.98,1,53],[1.47,.52,-1,46]]){
      const d=t-start;if(d<0||d>1.32)continue;
      if(start===.88&&depth<exit-entry&&t<1.07)continue;
      for(let j=0;j<amount;j++){
        const a=j*15.637,k=d-.072*(.5+sin(a)*.5);if(k<0)continue;
        const vx=speed*(1.16+2.88*(.5+.5*sin(32.3*j))),vy=1.21+1.85*cos(a);
        const land=(vy+Math.sqrt(vy*vy+2*10.6*1.07))/10.6;
        const pos=seconds=>{
          let q=clamp(seconds,0,land);
          return project([origin+vx*q, max(.025,1.07+vy*q-5.3*q*q),.1+q*sin(a)*1.78]);
        };
        const [x,y]=pos(k),[u,v]=pos(k-.025);
        ctx.globalAlpha=1-beat(2.16,2.4);
        ctx.strokeStyle=j%5===0?'#e34433':j%2?'#ae1125':'#640820';
        ctx.lineWidth=j%4===0?3.6:1.9;
        ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke();
        ctx.fillStyle=ctx.strokeStyle;
        ctx.fillRect(x,y,k>land?4:2,k>land?1.35:2);
      }
    }
    ctx.globalAlpha=1;
  }
  cinematicCamera=null;
  if(!still){
    ctx.strokeStyle='#b2ddea4d';ctx.lineWidth=.8;ctx.beginPath();
    for(let i=0;i<130;i++){
      const x=(w+i*123.334-44*t)%w,y=(i*93.272+341*t)%h;
      ctx.moveTo(x,y);ctx.lineTo(x-2,y+11);
    }
    ctx.stroke();
  }
  ctx.fillStyle='#040a10';ctx.fillRect(0,0,w,h*.07);ctx.fillRect(0,h*.93,w,h*.07);
  ctx.globalAlpha=max(1-beat(0,.13),beat(duration-.18,duration));ctx.fillRect(0,0,w,h);
  ctx.globalAlpha=1;
}
