// A second camera looks across the bell court at ground level. Both fighters,
// the steel, the shrine and all contact effects are projected from 3D points.
function cinematic(ctx,game,still){
  const {w,h,data,z}=target;
  const {time:t,style,duration}=game.finisher;
  const vault=style==='vault';
  const beat=(start,end)=>ease((t-start)/(end-start));
  const approach=beat(.04,.38),stroke=beat(.55,.88),release=beat(.81,1.32);
  const twist=still?0:(vault?1:-1)*(.37-.77*beat(.04,1.59));
  const c=cos(twist),s=sin(twist),focus=1.09+(vault?.23:0)*sin(PI*stroke);
  const lens=min(h*1.45,w*1.09),distance=5.84-(still?0:(vault?.58:.9)*approach-.85*release);
  const elevation=still?.16:.22-.15*approach+.13*release;
  const ce=cos(elevation),se=sin(elevation);
  cinematicCamera=(x,y,z)=>{
    const depth=x*s+z*c,up=y-focus;
    const front=depth*ce+up*se,k=lens/max(.5,distance-front);
    return [w*.5+(x*c-z*s)*k,h*.51-(up*ce-depth*se)*k,front];
  };
  z.fill(-200);
  for(let y=0;y<h;y++)data.fill(packed(mix(0x0b1a32,0x78a2aa,clamp(y/h*1.6))),y*w,(y+1)*w);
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
  const hx=-1.83+.91*approach+(vault?2.93:.26)*stroke-(vault?0:.64)*release;
  const ex=.98-.16*approach+(vault?-.48:.41)*release;
  const hz=vault?-.65*sin(PI*stroke):.08;
  const leap=vault?.89*sin(PI*stroke):0;
  const hero={...game.hero,x:hx,z:hz,angle:PI/2-(vault?PI*beat(.75,1.08):0)};
  const boss={...game.foes[0],x:ex,z:0,angle:-PI/2};
  for(let p of [hero,boss]){
    Object.assign(p,{wind:0,guard:0,blocking:false,dash:0,swing:0,hurt:0,broken:0,
      moving:false,stun:0,clash:0,heal:0});
    const r=p===boss?.48*(1-beat(1.1,1.34)):.48-leap*.24;
    if(r>.01)cone(p.x,.013,p.z,r,r,.003,0x11202e,14,.65);
  }
  const bind=beat(.18,.34)*(1-beat(.45,.59)),contact={x:-.04,y:1.46,z:0};
  if(bind)hero.clash=boss.clash=bind;
  const blade=vault?-.77+1.49*stroke:1.59-3.48*stroke;
  actor(hero,t,false,contact,{
    cinema:true,step:.16*approach-.15*release,drive:.34*approach-.3*release,
    lift:leap,drop:.16*approach+.15*stroke-.29*release,
    yaw:-.68*approach+1.26*stroke-.71*release,
    blade:blade*(1-release)+1.14*release,pitch:.39*approach-.5*stroke-.34*release,
    hand:[.16,1.03+.32*approach-.31*stroke,.44],bind
  });
  // Fade the spirit in a screen-door pattern to keep the depth buffer intact.
  if(t>1.1&&t<1.27)target.dissolve=beat(1.1,1.27);
  if(t<1.27)actor(boss,t,false,contact,{
    cinema:true,bind,step:.07,drop:(vault?.27:.1)+(vault?.18:.32)*release,bend:.16+.45*release,
    blade:.77+1.39*release,pitch:.87-.95*release,yaw:.42-.87*stroke
  });
  target.dissolve=0;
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
  // A thin arc follows the sword through the air. Sparks originate in the bind.
  if(t>.61&&t<1.03){
    let k=clamp((t-.61)/.14),fade=1-beat(.78,1.03);
    ctx.globalAlpha=fade;
    for(let j=0;j<3;j++){
      ctx.beginPath();
      for(let i=0;i<60;i++){
        const q=i/59*k,u=-1.73+3.9*q;
        const [x,y]=project([u,1.39+.62*sin(u*1.38)*(vault?1:-1)+j*.043,.43*cos(u)]);
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=['#ff9649','#fff3be','#ffde79'][j];ctx.lineWidth=j===1?3:1;ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  for(let [time,ox,oy] of [[.36,-.04,1.46],[.74,.72,1.23]]){
    const d=t-time;if(d<0||d>.4)continue;
    halo(ox,oy,0,76,1.22-d*6,'#ffbc51');
    for(let j=0;j<43;j++){
      const v=5+sin(j*658)*3;
      const path=q=>project([ox+q*v*cos(j*3.4),oy+q*(1.3+v*sin(j*3.4))-7*q*q,q*2*cos(j)]);
      const [x,y]=path(d),[u,b]=path(max(0,d-.047));
      ctx.globalAlpha=clamp(1-d*2.5);ctx.strokeStyle=j%2?'#ff7c22':'#ffdfa5';
      ctx.lineWidth=j%3===0?2:1;ctx.beginPath();ctx.moveTo(u,b);ctx.lineTo(x,y);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  if(t>1.03){
    const q=t-1.03;
    halo(ex,.79,0,131,1.4*sin(PI*clamp(q/.44)),'#6bdcff');
    for(let j=0;j<133;j++){
      const [x,y]=project([ex+sin(j*5.27)*(.24+q*1.9),.16+(j%29)/21+q*(1+sin(j)),q*cos(j*75)]);
      ctx.fillStyle=j%3?'#92fff5':'#fffbe2';ctx.globalAlpha=clamp(1.5-q*2);
      ctx.fillRect(x,y,2,3);
    }
    ctx.globalAlpha=1;
  }
  ctx.globalCompositeOperation='source-over';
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
