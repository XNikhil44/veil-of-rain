// Dynamic meshes share the projection and depth scale of the baked forest.
function actor(p,t,seated=false) {
  let {x,z,angle:a,walk,moving,swing,kind}=p;
  const enemy=!!kind,big=kind==='warden',size=big?1.36:1,bob=moving?.067*abs(sin(walk)):.016*sin(t*2.7);
  let foot=height(z)+.09, y=foot+bob-(seated?.44:p.dash?.28:p.stun?.21:0);
  const robe=p.hurt?0xff9376:enemy?big?0x612138:0x37263e:0x1c2c46;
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
    let phase=moving?sin(walk)*i:0;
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
    part(0,.156,1.31,.213,0xc0b7a0,.236,.29,6);
    for(let j of [-1,1]){
      part(j*.108,.34,1.45,.067,0xff3822,.041,.078);
      stick(point(.191*j,0,1.69),point(.4*j,.08,big?2.29:1.98),.073,gold);
    }
  }
  let phase=swing?1-swing/.26:0;
  let r=swing?(-1.97+phase*3.94)*(p.combo===2?-1:1):p.guard?-.52:p.wind?-1.1:1.23;
  let tip=p.wind?2.44:p.guard?1.91:swing?1.36:.61;
  let grip=point(.32*sin(r),.37*cos(r),1.01),end=point(1.84*sin(r),1.84*cos(r),tip);
  stick(grip,end,.052,p.wind?0xff4421:0xe5fcff);
  stick(point(.42*sin(r),.42*cos(r),1.01),point(.63*sin(r),.63*cos(r),1.02),.088,gold);
  if(swing){
    for(let i=0;i<11;i++){
      const v=r-.087*i*(p.combo===2?-1:1),u=v-.097*(p.combo===2?-1:1);
      const at=(r,d)=>point(d*sin(r),d*cos(r),tip);
      quad(at(v,1.84),at(u,1.84),at(u,1.7+i*.011),at(v,1.7+i*.011),enemy?0xff7753:0xacffff);
    }
  }
}
let frame;
const particles=[];
function burst(type,x,z){
  let n={clear:76,parry:32,cut:16,release:36,wound:14,dash:6}[type]||0;
  for(let i=0;i<n;i++){
    const a=rand(0,tau),v=rand(1,5);
    particles.push({x,z,y:1,vx:sin(a)*v,vz:cos(a)*v,vy:rand(.2,5),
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
  for(let z of arches)if(abs(cam.z-z)<22&&!(hero.z<z+.02&&hero.z>z-7.9))gate(z);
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
    actor(p,t,p===hero&&game.listening);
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
    if(v<-85||v>h+85)continue;
    if(frame.z[round(v)*w+round(u)]>z*C+y*S+1)continue;
    let k=still?.94:.93+sin(t*6+z)*.046+cos(t*11+x)*.021;
    glow(u,v,s*77,'#ff6222',.31*k);glow(u,v,s*32,'#ff7e22',.76*k);
    glow(u,v,s*13,'#fff7a6',k);
    glow(u,v+y*C*P,s*46,'#ff9434',.21);
  }
  for(let z of arches)if(!(hero.z<z+.02&&hero.z>z-7.9)){
    for(let j of [-1,1]){
      let [x,y]=at(j*2.78,2.7,z);
      glow(x,y,44,'#ff6716',.68);glow(x,y,15,'#ffdc68',1);
    }
  }
  for(let [i,b] of shrines.entries()){
    let [x,y]=at(0,1.35,b.z);
    if(y<-100||y>h+100)continue;
    let lit=i<game.stage;
    glow(x,y,63,lit?'#51eeda':'#ffb939',.48);
    if(lit)glow(x,y,21,'#80fffb',.96);
    else if(i===game.stage&&game.phase==='road'){
      ellipse(x,y+51,44,'#ffd68194');
      let v=y-54+sin(t*2)*3;
      ctx.fillStyle='#ffe8a6';
      for(let j=-5;j<=5;j++)ctx.fillRect(x-5+abs(j),v+j,11-abs(j)*2,1);
    }
  }
  for(let p of [hero,...foes]){
    let [x,y]=at(p.x,height(p.z),p.z);
    if(p.guard||p.stun||p.dash){
      ellipse(x,y-5,25,'#8dfffe',0,tau,2);
      glow(x,y-22,47,'#64fde9',.66);
    }
    if(p.wind){
      let q=1-p.wind/p.duration,r=p.reach*P,a=PI/2-p.angle;
      let b=p.pulse?PI:PI/2;
      ellipse(x,y,r,'#f6482c',a-b,a+b,1.5);
      ellipse(x,y,r*q,q>.66?'#ffe7ae':'#ff8f61',a-b,a+b,2);
      glow(x,y-36,48,'#ff3311',q);
    }
  }
  ctx.globalCompositeOperation='source-over';
  for(let e of foes){
    let [x,y]=at(e.x,e.kind==='warden'?3.4:2.4,e.z);
    ctx.fillStyle='#141c27';ctx.fillRect(x-20,y,40,4);
    ctx.fillStyle='#ff866c';ctx.fillRect(x-19,y+1,38*max(0,e.hp/e.maxHp),2);
  }
  for(let i=particles.length-1;i>=0;i--){
    let p=particles[i];p.life-=dt;
    if(p.life<0){particles.splice(i,1);continue}
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=10*dt;
    let [x,y]=at(p.x,max(0,p.y),p.z);
    ctx.fillStyle=p.color;ctx.fillRect(x,y,2,2);
  }
  // Low mist, rain rings, falling maple leaves and fireflies.
  let mist=ctx.createLinearGradient(0,0,0,h);
  mist.addColorStop(0,'#9ec9ce69');mist.addColorStop(.48,'#85b3cf08');mist.addColorStop(1,'#06102055');
  ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
  for(let [x,y,z] of waterSpots){
    if(abs(z-cam.z)>19)continue;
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
