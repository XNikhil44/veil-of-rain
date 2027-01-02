function effects(g,canvas,c,lights,composite=false){
 const land=g.game.district?Reed.land:(x,z)=>height(z);
 const roof=g.game.district?Reed.roof:()=>-50;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,t=g.time;
 if(!composite)ctx.clearRect(0,0,w,h);
 const outside=House.exposure(g.game);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function projectPoint(a){
  const d=sub3(a,c.eye),z=dot(d,c.forwardV);
  if(z<.44)return null;
  let k=h*.5*c.scaleV[1]/z;
  return [w*.5+dot(d,c.rightV)*k,h*.5-dot(d,c.upV)*k,k];
 }
 function glow(x,y,r,color,level=1){
  if(x<-r||y<-r||x>w+r||y>h+r)return;
  let gr=ctx.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,'rgba('+color+','+level+')');gr.addColorStop(.27,'rgba('+color+','+level*.4+')');gr.addColorStop(1,'rgba('+color+',0)');
  ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 ctx.globalCompositeOperation='lighter';
 for(let a of lights){
  let q=projectPoint(a);if(!q||q[2]<h*.03)continue;
  const radius=q[2]*a[3]*1.34;
  if(q[0]<-radius||q[0]>w+radius||q[1]<-radius||q[1]>h+radius)continue;
  let blocked=false;
  for(let u=.1;u<.96;u+=.085){
   let [x,y,z]=lerp3(c.eye,a,u);if(max(land(x,z),roof(x,z))>y){blocked=true;break}
  }
  if(!blocked)glow(q[0],q[1],q[2]*a[3]*(1.28+.052*sin(4*t+a[0])),'255,117,30',g.sky?.81:.54)
 }
 if(g.duel&&g.tip&&g.e.wind>0&&g.e.wind<=guardWindow(g.game)&&!["tackle","quake"].includes(g.e.move)){
  let q=projectPoint(g.tip);
  if(q){
   let [x,y,k]=q,r=k*.21;
   glow(x,y,r*2,'255,165,20',1);
   ctx.fillStyle='#fffada';ctx.beginPath();
   for(let i=0;i<8;i++){
    let a=i*PI/4,v=i%2?r*.16:r;
    ctx.lineTo(x+cos(a)*v,y+sin(a)*v)
   }
   ctx.fill()
  }
 }
 if(g.p.clash&&g.touch){
  let q=projectPoint([g.touch.x,g.touch.y,g.touch.z]);
  if(q){
   let [x,y,k]=q;glow(x,y,k*.94,'255,131,35',.9);glow(x,y,k*.36,'255,255,212',1);
   ctx.fillStyle='#fff6c7';
   for(let a=0;a<8;a++){
    ctx.beginPath();ctx.moveTo(x-2,y);ctx.lineTo(x+2,y+2);ctx.lineTo(x+cos(a*2.4)*k*.56,y+sin(a*2.4)*k*.56);ctx.fill()
   }
  }
 }
 // Outdoor motes should not glow across the floor of the cutaway.
 ctx.globalAlpha=outside;
 if(outside>.005)for(let i=0;i<135;i++){
  let a=i*2.3999,d=4+(i*7.815)%18;
  let x=cos(a)*d+sin(t*.67+i),z=sin(a)*d+cos(t*.4-i)+(g.game.district?0:-30);
  let q=projectPoint([x,max(land(x,z),0)+.7+.5*sin(i+t),z]);
  if(!q||q[0]<-17||q[0]>w+17||q[1]<-17||q[1]>h+17)continue;
  let bright=.57+.4*sin(t*2+i);
  glow(q[0],q[1],clamp(.13*q[2],3,17),'219,234,66',bright*.49);
  ctx.fillStyle='rgba(255,253,137,'+bright+')';ctx.fillRect(q[0],q[1],2,2)
 }
 ctx.globalAlpha=1;
 ctx.globalCompositeOperation='source-over';
 if(g.game.ink)RainScript.trace(ctx,g,c);
 if(g.still)return;
 // No screen-space precipitation inside the cutaway; retain the same
 // particles at the doorway and fade their opacity, not their positions.
 if(outside>.005){
  ctx.globalAlpha=outside;
  if(g.sky===1){
   ctx.lineWidth=.85;ctx.strokeStyle='#c1ecee52';ctx.beginPath();
   const ink=g.game.ink&&!g.game.film;
   if(ink)ctx.strokeStyle='#d9f6ff4a';
   const count=(ink?320:700)*clamp(Math.sqrt(w*h/620000),.43,1);
   for(let i=0;i<count;i++){
    let x=(i*377.57+t*101*(1+i%3*.14))%(w+90)-45,y=(i*133.133+t*(730+i%9*45))%(h+45)-30;
    if(ink&&i%9===0){
      x=(x+w*.5*(1+sin(i*3.71)))%w;
      y=(y+h*.5*(1+sin(i*.83)))%h;
      // A few drops carry the hand-cut rain mark.
      const u=max(1,round(h/490)),stamp=RainScript.stamps[4];
      ctx.fillStyle='#e4f7ff73';
      for(let j=0;j<25;j++)if(stamp>>j&1)ctx.fillRect(floor(x)+j%5*u,floor(y)+floor(j/5)*u,u,u);
    }else {ctx.moveTo(x,y);ctx.lineTo(x+1+i%3*.43,y+8+i%17)}
   }
   ctx.stroke();
  }else {
   const snow=g.sky===2;
   if(snow){
    // Bounded footfall history. No per-flake lifetime state.
    for(const b of g.tracks){
     const age=t-b.t;
     if(age<0||age>.58||b.indoor)continue;
     const n=b.ice?3:Math.min(40,12+Math.floor(3*b.stride)),y=max(0,land(b.x,b.z));
     for(let j=0;j<n;j++){
       const seed=j*13.37+b.t*37,drag=(1-Math.exp(-4*age))*.25;
       const Y=y+.035+age*(.86+.74*sin(seed)+.65*(j%3))-5.5*age*age;
       if(Y<y)continue;
       const a=b.a+PI+sin(seed*7.2)*1.37,s=drag*(1.4+.83*cos(seed));
       const q=projectPoint([b.x+s*sin(a),Y,b.z+s*cos(a)]);if(!q)continue;
       const w=max(.65,q[2]*(j%13===0?.046:j%3?.013:.024));
       ctx.fillStyle=j%3?'#f4faffc0':'#c3e3ff7b';ctx.fillRect(q[0],q[1],w,w);
     }
    }
   }
   for(let i=0;i<(snow?420:51);i++){
    let s=1+i%4,x=(i*367.24+t*s*9+sin(t+i)*21)%(w+100)-50,y=(i*151.37+t*s*17)%(h+36)-15;
    ctx.fillStyle=snow?'#ffffffad':i%3?'#ed6e32c4':'#a71e20ba';
    if(snow)ctx.fillRect(x,y,s*.77,s*.77);
    else{
     ctx.beginPath();ctx.ellipse(x,y,s*1.49,.45+s*.35,sin(i+t*2)*2,0,tau);ctx.fill()
    }
   }
  }
  ctx.globalAlpha=1;
 }
 if(g.p.hurt||g.sky===0&&outside>.005){
  let v=ctx.createRadialGradient(w*.5,h*.48,h*.23,w*.5,h*.48,w*.63);
  v.addColorStop(0,'transparent');v.addColorStop(1,g.p.hurt?'#a81d1de6':'#2b0d1838');
  ctx.globalAlpha=g.p.hurt?1:outside;ctx.fillStyle=v;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1
 }
}
