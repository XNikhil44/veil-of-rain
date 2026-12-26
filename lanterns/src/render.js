let frame;
const particles=[];
function burst(type,x,z,c){
  let n={blood:14,clear:76,parry:28,auto:18,block:10,counter:18,break:29,evade:12,moon:16,thrust:10,riposte:22,found:34,cut:16,release:36,wound:14,dash:6}[type]||0;
  for(let i=0;i<n;i++){
    const a=rand(0,tau),v=rand(1,5);
    if(type==='blood'){
      particles.push({x,z,y:.95,type,vx:sin(a)*v*.66,vz:cos(a)*v*.66,vy:rand(-.5,2.4),
        life:rand(1.1,2.1),color:i%3?'#941325':'#ea3433'});
      continue;
    }
    particles.push({x,z,y:c?.y??1,type,vx:sin(a)*v*2,vz:cos(a)*v,vy:rand(-2,6),
      life:rand(.24,.68),color:type==='wound'?'#ff684b':type==='release'?'#87f9ff':'#ffe79a'});
  }
}
function paint(ctx,game,cam,t,dt,still=false){
  const {width:w,height:h}=ctx.canvas;
  const {hero,foes}=game;
  if(!frame||frame.w!==w||frame.h!==h) frame=surface(w,h,0,0);
  target=frame;
  if(game.finisher){particles.length=0;cinematic(ctx,game,still);return}
  frame.x=round(w/2-cam.x*P);frame.y=round(h/2-cam.z*S*P);
  let origin=(atlas.y-frame.y)*atlas.w+atlas.x-frame.x;
  for(let y=0;y<h;y++){
    const i=origin+y*atlas.w;
    frame.data.set(atlas.data.subarray(i,i+w),y*w);
    frame.z.set(atlas.z.subarray(i,i+w),y*w);
  }
  for(let z of arches)if(abs(cam.x)<w/P/2+4&&cam.z-z<h/(S*P*2)&&z-cam.z<h/(S*P*2)+8&&!(abs(hero.x)<4&&hero.z<z+.02&&hero.z>z-7.9))gate(z);
  for(let p of [...foes,hero]){
    const y=height(p.z)+.081;
    cone(p.x,y,p.z,.55,.55,.002,0x192532,14,.73);
    // Keep a ghost outline visible when a taller foe crosses in front.
    if(p===hero&&foes.some(e=>e.z>p.z&&e.z-p.z<3&&abs(e.x-p.x)<1.12)){
      let [x,y]=project([p.x,0,p.z]);

      for(let j=round(y)-58;j<y;j++)for(let i=round(x)-18;i<x+18;i++){
        if((i+j)%2===0)frame.z[j*w+i]=-200;
      }
    }
    // Cut away tree canopies in a narrow area around the moving silhouette.
    let [sx,sy,sz]=project([p.x,0,p.z]);
    for(let j=max(0,round(sy)-81);j<min(h,sy+2);j++)
      for(let i=max(0,round(sx)-20);i<min(w,sx+20);i++)
        if(frame.z[j*w+i]>sz+1.54)frame.z[j*w+i]=-200;
    actor(p,t,p===hero&&game.listening,game.contact);
  }
  ctx.putImageData(frame.im,0,0);
  const at=(x,y,z)=>project([x,y,z]);
  function glow(x,y,r,c,k){
    let g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,'transparent');
    ctx.globalAlpha=k;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.globalAlpha=1;
  }
  function ellipse(x,y,r,color,a=0,b=tau,width=1){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    ctx.ellipse(x,y,r,r*S,0,a,b);ctx.stroke();
  }
  ctx.globalCompositeOperation='lighter';
  for(let [x,y,z,s] of lamps){
    let [u,v]=at(x,y,z);
    if(u<-85||u>w+85||v<-85||v>h+85)continue;
    if(frame.z[round(v)*w+round(u)]>z*C+y*S+1)continue;
    let k=still?.94:.93+sin(t*6+z)*.046+cos(t*11+x)*.021;
    glow(u,v,s*77,'#ff6222',.31*k);glow(u,v,s*32,'#ff7e22',.76*k);
    glow(u,v,s*13,'#fff7a6',k);
    glow(u,v+y*C*P,s*46,'#ff9434',.21);
  }
  for(let z of arches)if(!(abs(hero.x)<4&&hero.z<z+.02&&hero.z>z-7.9)){
    for(let j of [-1,1]){
      let [x,y]=at(j*2.78,2.7,z);
      glow(x,y,44,'#ff6716',.68);glow(x,y,15,'#ffdc68',1);
    }
  }
  for(let [i,b] of shrines.entries()){
    let [x,y]=at(b.x,1.35,b.z);
    if(y<-100||y>h+100)continue;
    let lit=game.cleared.includes(i);
    glow(x,y,63,lit?'#51eeda':'#ffb939',.48);
    if(lit)glow(x,y,21,'#80fffb',.96);
    else if(game.phase==='road'&&!game.listening){
      ellipse(x,y+51,44,'#ffd68194');
      let v=y-54+sin(t*2)*3;
      ctx.fillStyle='#ffe8a6';
      for(let j=-5;j<=5;j++)ctx.fillRect(x-5+abs(j),v+j,11-abs(j)*2,1);
    }
  }
  if(!game.arena&&!game.listening)for(let o of [...charms,...springs,dojo]){
    if(o===dojo&&game.quiet||abs(o.x-cam.x)>18||abs(o.z-cam.z)>20)continue;
    if(game.owned.includes(charms.indexOf(o)))continue;
    const [x,y]=at(o.x,0,o.z);
    if(springs.includes(o)){
      glow(x,y,63,'#1df2bd',.5);
      for(let l=0;l<3;l++)ellipse(x,y,42*((t*.25+l/3)%1),'#9ffff88a');
    }else{
      const v=y-23+(still?0:sin(t*2)*4),k=o===dojo?'#ff9956':'#aaf9ff';
      glow(x,v,27,k,.57);ellipse(x,y,14,k);
      ctx.fillStyle=k;
      if(o===dojo){ctx.fillRect(x-1,y-36,2,35);ctx.fillRect(x-9,y-25,18,2)}
      else for(let j=-7;j<=7;j++)ctx.fillRect(x-4+abs(j)*.5,v+j,9-abs(j),1);
    }
  }
  for(let p of [hero,...foes]){
    let [x,y]=at(p.x,height(p.z),p.z);
    if(p.guard||p.blocking||p.stun||p.dash||p.riposte){
      ellipse(x,y-5,25,'#8dfffe',0,tau,2);
      glow(x,y-22,47,'#64fde9',.66);
    }
    if(p.broken){
      ellipse(x,y,31,"#ffc753",0,tau,2);
      glow(x,y-24,43,"#ff6a21",.65);
    }
    if(p.dash){
      for(let j=0;j<4;j++){
        const a=p.angle+(p.kind?p.side:0);
        glow(x-sin(a)*j*9,y-18-cos(a)*j*6,24,"#5ab4fa",.52-j*.1);
      }
    }
    if(p.wind&&p.kind){
      let q=1-p.wind/p.duration,r=p.reach*P,a=PI/2-p.angle;
      const b=p.arc,ready=p.wind<=(PARRY+(game.equipped===1?.035:0));
      const tint=p.move==='quake'?'#fd4922':ready?'#98ffff':'#ffac66';
      ellipse(x,y,r,'#f6482c',a-b,a+b,1.5);
      ellipse(x,y,r*q,tint,a-b,a+b,ready?3:1.7);
      if(ready)glow(x,y-44,23,tint,.98);
      glow(x,y-36,48,'#ff3311',q);
    }
  }
  ctx.globalCompositeOperation='source-over';
  if(game.contact&&hero.clash){
    const c=game.contact,[x,y]=at(c.x,c.y,c.z);
    ctx.globalCompositeOperation='lighter';
    glow(x,y,77,'#ff8616',.65);glow(x,y,27,'#ffdc60',1);
    const r=still?12:42;
    for(let j=0;j<12;j++){
      let a=j*PI/6+.17,l=j%3===0?r:r*.5;
      ctx.fillStyle=j%2?'#ffc349':'#fffbe2';ctx.beginPath();
      ctx.moveTo(x-3*sin(a),y+3*cos(a));ctx.lineTo(x+l*cos(a),y+l*sin(a));
      ctx.lineTo(x+3*sin(a),y-3*cos(a));ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';
  }
  for(let i=particles.length-1;i>=0;i--){
    let p=particles[i];p.life-=dt;
    if(p.life<0){particles.splice(i,1);continue}
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=10*dt;
    let [x,y]=at(p.x,max(0,p.y),p.z);
    if(p.type==='blood'){
      if(!game.blood||game.practice){particles.splice(i,1);continue}
      if(p.y<=0){p.y=p.vx=p.vy=p.vz=0}
      ctx.globalAlpha=clamp(p.life*2);
      ctx.fillStyle=p.y?p.color:'#600f1e';
      ctx.fillRect(round(x),round(y),p.y?2:4,2);
      ctx.globalAlpha=1;
      continue;
    }
    if(["parry","auto","block","counter","break"].includes(p.type)){
      const [u,v]=at(p.x-p.vx*.032,p.y-p.vy*.032,p.z-p.vz*.032);
      ctx.strokeStyle=p.life>.24?'#fff8ca':'#ff9427';ctx.lineWidth=1.7;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }else{ctx.fillStyle=p.color;ctx.fillRect(x,y,2,2)}
  }
  // Low mist, rain rings, falling maple leaves and fireflies.
  let mist=ctx.createLinearGradient(0,0,0,h);
  mist.addColorStop(0,'#9ec9ce69');mist.addColorStop(.48,'#85b3cf08');mist.addColorStop(1,'#06102055');
  ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
  for(let [x,y,z] of waterSpots){
    if(abs(x-cam.x)>17||abs(z-cam.z)>19)continue;
    let [u,v]=at(x,y,z),q=(t*.85+abs(x*3+z))%1;
    if(u>0&&u<w&&q<.34&&abs(frame.z[round(v)*w+round(u)]-z*C)<.12)ellipse(u,v,q*15,'#acdbe74d');
  }
  for(let i=0;i<55;i++){
    let x=(.5+.49*sin(i*43.52+t*.086))*w,y=h*(.5+.49*sin(i*7.48+t*.13));
    if(i%3===0){
      glow(x,y,11,'#a7ffb6',.43);ctx.fillStyle='#f3ffbb';ctx.fillRect(x,y,1.6,1.6);
    }else if(!still){
      ctx.fillStyle=i%2?'#ff7338':'#c63722';
      ctx.fillRect((x-t*13%w+w)%w,(i*187+t*26)%h,3,1.7);
    }
  }
  if(!still){
    ctx.beginPath();ctx.lineWidth=.65;
    for(let i=0;i<420;i++){
      let x=(i*233.657-t*52%w+w)%w,y=(i*74.923+t*(226+i%7*16))%h;
      ctx.moveTo(x,y);ctx.lineTo(x-1.7,y+6+i%7);
    }
    ctx.strokeStyle='#a4e3ff4d';ctx.stroke();
  }
  let shade=ctx.createRadialGradient(w*.5,h*.46,h*.22,w*.5,h*.46,h*.99);
  shade.addColorStop(0,'#03102100');shade.addColorStop(1,'#020814c7');
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
}
