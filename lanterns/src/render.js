// Dynamic meshes share the projection and depth scale of the baked forest.
function actor(p,t,seated=false,contact=null) {
  let {x,z,angle:a,walk,moving,swing,kind}=p;
  const enemy=!!kind,big=kind==="warden"||kind==="monk",size=big?1.33:enemy?1.14:1,bob=moving?.067*abs(sin(walk)):.016*sin(t*2.7);
  const progress=p.wind?1-p.wind/(enemy?p.duration:p.windTime):0;
  const recoil=swing?sin(PI*swing/.21):0;
  const lean=p.dash?.34:p.stun?.18:.2*recoil-.12*progress;
  x+=lean*sin(a);z+=lean*cos(a);
  let foot=height(z)+.09, y=foot+bob-(seated?.44:p.dash?.28:p.stun?.21:0);
  const robe=p.hurt?0xff9376:enemy?p.color:0x1c2c46;
  const sash=enemy?0xe64c3f:0xff351b;
  const point=(u,v,h)=>[x+size*(u*cos(a)+v*sin(a)),y+size*h,z+size*(v*cos(a)-u*sin(a))];
  function part(u,v,h,r,k,r2,length,n=9){
    let [X,Y,Z]=point(u,v,h);
    cone(X,Y,Z,r*size,r2*size,length*size,k,n);
  }
  function stick(A,B,r,k){
    let [X,Y,Z]=A,[X2,Y2,Z2]=B;
    if(abs(Y-Y2)<.05)Y2+=.055;
    cone(X,Y,Z,r,r*.86,Y2-Y,k,6,1,X2-X,Z2-Z);
  }
  for(let i of [-1,1]){
    let phase=moving?sin(walk)*i:lean*i*2.5;
    stick(point(i*.145,.29*phase,.03+.12*max(0,phase)),point(i*.136,0,.59),.104,ink);
    part(.151*i,.27*phase,.02+.11*max(0,phase),.114,0x574034,.128,.09);
  }
  part(0,0,.32,.412,robe,.267,.46,12);
  part(0,0,.335,.418,big?gold:0x55718a,.416,.044,12);
  part(0,0,.76,.263,robe,.341,.52);
  part(0,0,.78,.31,enemy?gold:0xb4482e,.31,.119);
  part(0,0,1.21,.29,sash,.251,.15);
  part(0,0,1.32,.231,ink,.229,.34);
  for(let i of [-1,1]){
    part(.32*i,.045,1,.168,robe,.182,.26);
    part(.32*i,.045,1.18,.2,big?gold:0x435271,.19,.066);
  }
  if(!enemy){
    // Wind-blown ribbon, two trailing ends.
    for(let k of [-1,1])for(let j=0;j<8;j++){
      let q=j/8,drift=.11*sin(t*4+q*4);
      const X=x-.1-q*(1.04+.16*k)-sin(a)*q*.52,Y=y+1.33-q*(.36+.2*k)+drift,Z=z-cos(a)*q*.47;
      quad([X,Y,Z],[X,Y-.125,Z],[X-.27,Y-.178,Z-.032],[X-.27,Y-.066,Z-.032],k>0?sash:0xb92322);
    }
    part(0,0,1.58,.563,ink,.561,.055,16);
    part(0,0,1.635,.57,0xf1cb87,.096,.295,16);
    part(0,0,1.924,.106,0x856248,.07,.046);
    for(let i=0;i<16;i++){
      let u=sin(i*PI/8),v=cos(i*PI/8);
      tri(point(.56*u,.56*v,1.65),point(.55*u+.019,.55*v,1.65),point(.088*u,.088*v,1.95),0xffe6ae);
    }
  }else{
    part(0,0,1.59,.342,robe,.16,.26,8);
    if(kind==='reed'||kind==='practice')part(0,0,1.76,.62,kind==='reed'?0x4ae4cb:gold,.08,.24,12);
    if(kind==='monk')for(let i=0;i<12;i++)part(.36*sin(i),.36*cos(i),1.26,.081,0xffd599,.064,.12);
    if(kind==='fox')for(let j of [-1,1]){
      part(.16*j,.1,1.72,.154,0xffdfc3,0,.49,4);
      for(let i=0;i<6;i++)part(.21*j+i*.075*j,-.18-i*.17,.48+.075*i+.12*sin(t*5+i*.8),.19,i===5?0xffedcd:0xed6424,.13,.28);
    }
    if(kind==='warden')for(let i of [-2,-1,0,1,2])part(i*.158,-.11,1.71,.09,gold,.01,.32+abs(i)*.14);
    part(0,.156,1.31,.213,0xc0b7a0,.236,.29,6);
    for(let j of [-1,1]){
      part(j*.108,.34,1.45,.067,0xff3822,.041,.078);
      stick(point(.191*j,0,1.69),point(.4*j,.08,big?2.29:1.98),.073,gold);
    }
  }
  // Each arm follows the hilt. Both weapon segments are forced through
  // one contact point for the short parry pose, including oblique strikes.
  const q=swing?clamp(1-swing/.21):0;
  const direction=enemy?(p.turn%2?1:-1):p.combo===2?-1:1;
  const sweep=enemy&&p.move==='sweep';
  const rot=p.wind?(-.75-1.23*progress)*direction:
    swing?(-.63+(sweep?5.9:2.61)*(1-(1-q)**3))*direction:
    p.guard?-.63:p.stun?2.45:p.heal?-.25:1.18+.06*sin(t*3);
  const tip=p.wind?1.58+progress*.86:p.guard?2.05:swing?1.56-q*.71:p.stun?.36:.65;
  const reach=swing?(p.focus?2.51:2.12):1.75;
  let grip=point(.45*sin(rot),.47*cos(rot),1.05);
  let end=point(reach*sin(rot),reach*cos(rot),tip);
  if(p.clash&&contact){
    grip=point(.38,.33,enemy?1.31:.84);
    end=[contact.x,contact.y,contact.z].map((v,i)=>v+.49*(v-grip[i]));
  }
  const along=d=>grip.map((v,i)=>v+(end[i]-v)*d);
  stick(point(.31,.03,1.23),grip,.124,robe);
  stick(point(-.31,.03,1.22),along(-.1),.093,robe);
  stick(along(-.24),grip,.065,ink);
  stick(grip,end,.054,p.wind?0xff8663:0xe5fcff);
  stick(along(.04),along(.12),.113,gold);
  if(swing&&!p.clash){
    const length=clamp(q*7)*clamp((1-q)*2.5),blade=sweep?3.45:2.36;
    for(let i=0;i<24;i++){
      const v=rot-i*.098*direction*length,u=v-.102*direction*length;
      const at=(r,d)=>point(d*sin(r),d*cos(r),tip+.05+i*.008);
      const width=.34*length*(1-i/24);
      quad(at(v,blade),at(u,blade),at(u,blade-width),at(v,blade-width),
        enemy?0xff593b:p.focus?0xffd17d:0x91ffff);
      quad(at(v,blade),at(u,blade),at(u,blade+.06),at(v,blade+.06),0xfffce8);
    }
  }
}
let frame;
const particles=[];
function burst(type,x,z,c){
  let n={clear:76,parry:26,riposte:22,found:34,cut:16,release:36,wound:14,dash:6}[type]||0;
  for(let i=0;i<n;i++){
    const a=rand(0,tau),v=rand(1,5);
    particles.push({x,z,y:c?.y??1,type,vx:sin(a)*v*2,vz:cos(a)*v,vy:rand(-2,6),
      life:rand(.24,.68),color:type==='wound'?'#ff684b':type==='release'?'#87f9ff':'#ffe79a'});
  }
}
function paint(ctx,game,cam,t,dt,still=false){
  const {width:w,height:h}=ctx.canvas;
  const {hero,foes}=game;
  if(!frame||frame.w!==w||frame.h!==h) frame=surface(w,h,0,0);
  target=frame;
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
    if(p.guard||p.stun||p.dash||p.riposte){
      ellipse(x,y-5,25,'#8dfffe',0,tau,2);
      glow(x,y-22,47,'#64fde9',.66);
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
    if(p.type==='parry'){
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
