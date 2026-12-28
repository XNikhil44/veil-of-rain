// Sound Garden. Fixed artwork is rasterised once per size, then the fish,
// reflections, weather and surface waves advance on the garden clock.
const gardenArt=(()=>{
 let w,h,c,bg,key='',flowers=[],ripples=[],lastScene=-1;
 const rand=i=>{const a=sin(i*17.17+5.367)*18345.727;return a-floor(a)};
 const oval=(x,y,a,b,col,r=0)=>{
   c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,r,0,tau);c.fill();
 };
 function glow(x,y,r,col){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 function line(x,y,x2,y2,col,n=1){
   c.strokeStyle=col;c.lineWidth=n;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
 }
 function gradient(y,end,a,b,d){
   const g=c.createLinearGradient(0,y,0,end);
   g.addColorStop(0,a);if(d)g.addColorStop(.57,d);g.addColorStop(1,b);
   c.fillStyle=g;c.fillRect(0,y,w,end-y);
 }
 function lily(x,y,r,angle,bloom){
   c.save();c.translate(x,y);c.scale(r,r*.83);c.rotate(angle);
   oval(.05,.16,1.02,.99,'#01141d83');
   const k=c.createLinearGradient(-1,-1,.6,.9);
   k.addColorStop(0,'#7ca87f');k.addColorStop(.34,'#407560');k.addColorStop(1,'#113e40');
   c.fillStyle=k;c.beginPath();c.arc(0,0,1,.18,tau-.14);c.lineTo(0,0);c.fill();
   for(let i=1;i<=15;i++){
     const a=tau*i/16;
     line(0,0,.96*cos(a),.96*sin(a),'#c5db9b40',.015);
   }
   oval(-.39,-.35,.088,.085,'#91d5c390');oval(-.42,-.38,.034,.03,'#d4ffffcd');
   oval(.28,.63,.038,.04,'#cdffecbc');
   c.restore();
   if(!bloom)return;
   glow(x,y,r*1.9,'#ffb0a950');
   for(let j=0;j<3;j++)for(let i=0;i<9;i++){
     const a=tau*(i+.5*j)/9,b=r*(.48-j*.115);
     c.save();c.translate(x,y);c.scale(1,.83);c.rotate(a);
     c.fillStyle=['#de7390','#ffb4ba','#fff5db'][j];
     c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-b,-b,0,-2*b);
     c.quadraticCurveTo(b,-b,0,0);c.fill();c.restore();
   }
   oval(x,y,.15*r,.13*r,'#ffbc5d');
 }
 function pond(){
   gradient(0,h,'#0e3646','#041422','#135158');
   const m=min(w,h);
   glow(w*.46,h*.29,m*.77,'#268e8c99');
   for(let i=0;i<800;i++){
     const x=rand(i)*w,y=rand(i+832)*h,a=m*(.004+.041*rand(i+220));
     oval(x,y,a,a*.65,'#09273539',i);
     oval(x-a*.12,y-a*.16,a*.9,a*.54,i%2?'#65877917':'#9ec8a30e',i);
   }
   // A pencil of moonlight below the surface.
   for(let i=0;i<23;i++){
     const x=rand(33+i)*w;
     c.fillStyle='#9ee5e407';c.beginPath();c.moveTo(x,0);c.lineTo(x+h*.16*rand(i),0);
     c.lineTo(x-h*.26,h);c.lineTo(x-h*.48,h);c.fill();
   }
   flowers=[];
   for(let i=0;i<55;i++){
     const right=i%2,x=w*(right?.86:.115)+m*(rand(i+231)-.5)*.45;
     const y=h*(right?.165:.81)+m*(rand(i+440)-.5)*.46;
     const r=(.021+rand(i+90)*.057)*m;
     if(flowers.some(o=>hypot(o.x-x,o.y-y)<.78*(o.r+r)))continue;
     flowers.push({x,y,r,a:i*5,b:i<2||i%7===0});
   }
 }
 // A swimming spine in the plane of the pond. Segment normals drive the
 // taper, the fork of the tail, the two fins, the mask and the markings.
 function koi(t,i){
   const m=min(w,h),a=t*(.13+.014*i)+i*tau/3,rr=.22+.039*i;
   const x=w*(.5+rr*cos(a)),y=h*(.47+.249*sin(a*1.0)+.06*sin(a*2));
   const depth=.5+.5*sin(t*.46+i*2),len=m*(.235-.026*i)*(.90+depth*.10);
   c.save();c.translate(x,y);
   c.rotate(atan2(h*(.249*cos(a)+.12*cos(2*a)),-w*rr*sin(a)));
   c.scale(len,len);
   const beat=t*(3.1+i*.17)+i;
   function point(u,b=0){
     const wave=beat-5*u,side=.135*u*u*sin(wave);
     const slope=.27*u*sin(wave)-.675*u*u*cos(wave);
     return [.39-u+b*slope,side+b];
   }
   const scales=['#fff1cd','#fdb641','#dde0d2'],mark=['#d7431e','#f47c22','#182637'];
   function fin(sign,u,tail){
     const k=tail?.168:.143;
     const spread=sign*k*(.98+.24*sin(beat+sign*.5));
     c.fillStyle=tail?scales[i]+'dc':'#ffdfb2a9';
     c.beginPath();c.moveTo(...point(u));c.quadraticCurveTo(...point(u+.05,spread),...point(u+.25,spread));
     c.quadraticCurveTo(...point(u+.19,spread*.18),...point(u+.08));c.fill();
     for(let j=1;j<5;j++)line(...point(u+.02),...point(u+.12+.023*j,spread*j*.19),'#ffefd784',.005);
   }
   for(let side of [-1,1]){fin(side,.27,false);fin(side,.81,true)}
   function body(){
     c.beginPath();
     for(const j of [-1,1])for(let k=0;k<=32;k++){
       const u=(j<0?k:32-k)/32;
       const r=.139*Math.sqrt(max(0,sin(PI*u)))*(1.38-u*1.26);
       c.lineTo(...point(.93*u,j*r));
     }
     c.closePath();
   }
   body();c.fillStyle=scales[i];c.fill();c.save();c.clip();
   for(let j=0;j<14;j++){
     const u=.111+.67*rand(i*20+j);
     oval(...point(u,(rand(i*20+j+20)-.5)*.22),.048+.039*rand(j+46),.048,
       i===2&&j%3===0?'#ff6337':mark[i],sin(j*3));
   }
   for(let j=0;j<44;j++){
     const u=.28+.046*floor(j/4),v=.038*(j%4-1.5);
     oval(...point(u,v),.023,.018,'#fffad329');
   }
   for(const j of [-1,1]){
     oval(...point(.126,j*.085),.025,.021,'#f9b746');
     oval(...point(.126,j*.085),.015,.015,'#0c1927');
     oval(...point(.12,j*.084),.005,.005,'#ffffff');
   }
   for(let j=0;j<14;j++)line(...point(.32+j*.023),...point(.36+j*.023),'#ffffeb77',.012);
   c.fillStyle='#095164';c.globalAlpha=.06+.23*(1-depth);c.fillRect(-1,-1,2,2);
   c.restore();c.restore();
 }
 function mountain(){
   const y=h*.64,m=min(w,h),X=w*.59,Y=h*.26;
   gradient(0,h,'#080d29','#796194','#435282');
   glow(X,Y,m*.39,'#fac59f91');glow(X,Y,m*.13,'#ffcc9cba');
   oval(X,Y,m*.078,m*.078,'#fff3d2');
   for(let j=0;j<290;j++)oval(rand(j)*w,rand(j+90)*y,.36+rand(j+400),.6,'#fff3da80');
   for(let k=0;k<4;k++){
     c.fillStyle=['#625e87','#474e74','#273955','#142638'][k];
     c.beginPath();c.moveTo(0,y);
     for(let x=0;x<=w+3;x+=3){
       const q=x/w;
       const high=.11*sin(q*6+k*6.63)+.025*sin(q*24+12*k)+.008*sin(q*86);
       c.lineTo(x,h*(.428+.051*k-high)-rand(x)*2);
     }
     c.lineTo(w,y);c.fill();
   }
   function pine(x,base,size){
     line(x,base,x,base-size,'#101f34',size*.03);
     for(let j=0;j<10;j++){
       const top=base-size+size*j*.079,r=size*(.033+j*.019);
       for(let d of [-1,1]){
         c.fillStyle='#122137';c.beginPath();c.moveTo(x,top);
         c.lineTo(x+d*r,top+.2*size);c.lineTo(x,top+.171*size);c.fill();
         line(x,top,x+d*r,top+.193*size,'#a3bbd6a9',1+size*.01);
       }
     }
   }
   for(let j=0;j<75;j++){
     const x=rand(j)*w;pine(x,y,m*(.096+rand(j+8)*.21)*(.36+abs(x/w-.5)));
   }
   const x=w*.5,r=.32*m;
   for(let d of [-1,1]){
     const a=x+d*.35*r;
     line(a,y,a,y-.93*r,'#371a28',.094*r);
     line(a-d*r*.014,y,a-d*r*.014,y-.93*r,'#ac3b26',.045*r);
     line(a,y,a,y-.18*r,'#151a26',.11*r);
     pine(w*(.5+d*.405),y,.52*m);
   }
   line(x-r*.54,y-.675*r,x+r*.54,y-.675*r,'#af4126',.062*r);
   line(x,y-.86*r,x,y-.69*r,'#81221e',r*.069);
   for(let j=0;j<3;j++){
     const Y=y-r*(.85+.045*j);
     c.beginPath();c.moveTo(x-.64*r,Y-.084*r);c.quadraticCurveTo(x,Y+.044*r,x+.64*r,Y-.084*r);
     c.lineWidth=r*[.07,.07,.03][j];c.strokeStyle=['#c74727','#161929','#b0cadd'][j];c.stroke();
   }
   for(let i=0;i<17;i++){
     const a=w*(i+.5)/17;
     if(abs(a-x)<.27*r)continue;
     const b=y-m*(.036+.013*rand(i));
     line(a,b,a,y,'#101526',m*.01);glow(a,b,m*.074,'#ff752da0');
     oval(a,b,m*.006,m*.012,'#ffdd8f');
   }
   gradient(y,h,'#394e75','#070f21');
   for(let j=0;j<h-y;j+=2){
     const u=j/(h-y);
     c.globalAlpha=.67*(1-u*.82);
     c.drawImage(bg,0,y-j*1.36-2,w,2,0,y+j,w,2);
   }
   c.globalAlpha=1;
 }
 function floatLight(x,y,r,t){
   glow(x,y,3.6*r,'#ff852661');
   oval(x,y+r*.54,r*.88,r*.35,'#0b1925b3');
   const a=.92+.08*sin(2.8*t+x);
   for(let j=0;j<6;j++){
     c.fillStyle='#ffb66045';c.fillRect(x-r*(.41+.22*sin(j+t)),y+r*(.86+.29*j),r*(.45+rand(j)),r*.09);
   }
   c.save();c.translate(x,y);c.rotate(.052*sin(t*1.8+x));
   c.fillStyle='#bc4d21';c.fillRect(-r*.58,-r*.62,r*1.16,r*1.17);
   c.fillStyle='#ffcb62';c.fillRect(-r*.49,-r*.58,r*.98,r*1.02);
   glow(0,0,r*a,'#fffad6');c.fillStyle='#994429';c.fillRect(-r*.68,r*.46,r*1.36,r*.16);
   c.restore();
 }
 function framing(zoom){return [1.055,1.22,1][zoom]||1}
 function touch(x,y,t,zoom){
   x=.5+(x-.5)/framing(zoom);y=.5+(y-.5)/framing(zoom);
   ripples.push({x,y,t});if(ripples.length>7)ripples.shift();
 }
 function draw(ctx,g,still){
   const id=g.life.vista,t=still?0:g.life.elapsed;
   w=ctx.canvas.width;h=ctx.canvas.height;
   const k=[w,h,id].join();
   if(k!==key){
     key=k;bg=document.createElement('canvas');bg.width=w;bg.height=h;
     c=bg.getContext('2d');if(id===4)pond();else mountain();
   }
   if(id!==lastScene){ripples=[];lastScene=id}
   c=ctx;c.save();
   const scale=framing(g.life.zoom);
   c.translate(w*.5,h*.5);c.scale(scale,scale);c.translate(-w*.5,-h*.5);
   c.drawImage(bg,0,0);
   const m=min(w,h),sky=skyAt(g);
   if(id===4){
     for(let i=0;i<3;i++)koi(t,i);
     for(let i=0;i<74;i++){
       const x=w*rand(i+52)+m*.027*sin(t*.37+i),y=h*rand(i+10)+m*.02*cos(t*.25+i);
       oval(x,y,.012*m*(1+.4*sin(t+i)),.0018*m,'#aef2dd18',.41*sin(t*.8+i));
     }
     for(const o of flowers)lily(o.x+sin(t*.65+o.a)*m*.005,o.y+cos(t*.71+o.a)*m*.004,o.r,o.a+.07*sin(t*.44),o.b);
   }else{
     for(let y=floor(h*.64);y<h-2;y+=2){
       const u=(y-h*.64)/h,dx=(sin(y*.24+1.25*t)+sin(y*.52-t))*(.8+u*9);
       c.drawImage(bg,0,y,w,2,dx,y,w,2);
     }
   }
   // Let custom light, season and fog settings carry into both illustrations.
   if(sky.daylight||sky.mist>.1){
     const light=c.createLinearGradient(0,0,0,h);
     light.addColorStop(0,sky.hour<8||sky.hour>16?'#ffd5a1':'#c0eff9');
     light.addColorStop(1,'#609ec5');
     c.globalAlpha=.19*sky.daylight+.33*max(0,sky.mist-.1);
     c.fillStyle=light;c.fillRect(0,0,w,h);c.globalAlpha=1;
   }
   if(!sky.snow&&[0,2].includes(g.life.season))for(let i=0;i<24;i++){
     const x=(rand(i+385)*w+t*(4+rand(i)*6))%w;
     const y=(rand(i+225)*h+t*(7+rand(i)*8))%h;
     oval(x,y,m*.006,m*.0025,g.life.season===2?'#ffc8c49c':'#e586509c',t*.9+i);
   }
   for(let j=0;j<7;j++){
     const x=w*(.14+.72*((rand(53+j)+.013*t)%1)),y=h*(id===4?.18+.6*rand(18+j):.656+.22*rand(190+j));
     c.globalAlpha=.91*clamp(min(x/w-.14,.86-x/w)*14);
     if(id!==4||abs(x-w*.5)>m*.27)floatLight(x,y+sin(t+j)*2,m*(.009+.018*rand(32+j)),t);
   }
   c.globalAlpha=1;
   for(let j=0;j<61;j++){
     const x=w*rand(60+j)+sin(t*.52+j)*13,y=h*rand(201+j)+cos(t*.75+j)*8;
     c.globalAlpha=.5+.4*sin(t*1.22+j);
     glow(x,y,m*(.006+.011*rand(j+34)),'#ffe39668');oval(x,y,1,1,'#fff9b6');
   }
   c.globalAlpha=1;
   function ring(x,y,u,r){
     c.lineWidth=1;c.strokeStyle='#bef7ff';c.globalAlpha=(1-u)**2*.56;
     c.beginPath();c.ellipse(x,y,r*(.05+u),r*(.05+u)*(id===4?.9:.22),0,0,tau);c.stroke();
   }
   for(let j=0;j<52*sky.rain;j++)
     ring(w*rand(j+4),h*(id===4?rand(j):.65+.35*rand(j)),(t*.66+rand(j+33))%1,m*.062);
   for(let j=0;j<ripples.length;j++){
     const p=ripples[j],age=t-p.t;
     for(let n=0;n<3;n++){
       const u=(age-.16*n)/2;
       if(u>=0&&u<1)ring(w*p.x,h*p.y,u,m*.32);
     }
   }
   c.globalAlpha=1;
   if(sky.snow)for(let i=0;i<210;i++){
     const x=rand(i)*w+sin(t*.46+i)*15,y=(rand(i+250)*h+t*(10+rand(i+100)*27))%h;
     oval(x,y,.68+i%4*.39,.68+i%4*.39,'#f9fbffaf');
   }
   if(sky.rain){
     c.strokeStyle='#d3f6ff38';c.lineWidth=.8;c.beginPath();
     for(let i=0;i<290*sky.rain;i++){
       const x=rand(i)*w,y=(rand(i+300)*h+t*(291+rand(i+130)*210))%h;
       c.moveTo(x,y);c.lineTo(x-1.4,y+7);
     }
     c.stroke();
   }
   const v=c.createRadialGradient(w*.5,h*.5,m*.2,w*.5,h*.5,hypot(w,h)*.51);
   v.addColorStop(0,'#00142500');v.addColorStop(1,'#000919a6');c.fillStyle=v;c.fillRect(0,0,w,h);
   c.restore();
 }
 return {draw,touch};
})();
