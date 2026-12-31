// A second, canvas-only renderer for browsers without WebGL. Geometry and
// controls are shared. Static depth and colour survive stationary frames.
function raster(canvas,overlay,geo){
 const {scenery,actors}=geo;
 const ctx=canvas.getContext('2d',{alpha:false}),scene=scenery(true),dynamic=new Batch(52000);
 const pixel=(r,g,b)=>0xff000000|clamp(r,0,255)|(clamp(g,0,255)<<8)|(clamp(b,0,255)<<16);
 const color=c=>pixel(c>>16,c>>8&255,c&255);
 let W,H,image,rgb,depth,still,stillZ,last='',cam,F,R,U,f,ex,ey,ez,t,sky,fogR,fogG,fogB,grain;
 // Group by world tile so most triangles need no projection or depth tests.
 function partition(batch){
  let cells=new Map(),a=batch.a;
  for(let i=0;i<batch.n;i+=24){
   let x=floor(a[i]/4),z=floor(a[i+2]/4),key=x+100*z;
   if(!cells.has(key))cells.set(key,{x:x*4+2,z:z*4+2,ids:[]});
   cells.get(key).ids.push(i);
  }
  return Array.from(cells.values(),cell=>{
   let v=new Float32Array(cell.ids.length*24),shades=new Float64Array(cell.ids.length),n=0;
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let j of cell.ids){
    for(let k=0;k<24;k++)v[n+k]=a[j+k];
    for(let i=j;i<j+24;i+=8)for(let k=0;k<3;k++){
     lo[k]=min(lo[k],a[i+k]);hi[k]=max(hi[k],a[i+k]);
    }
    shades[n/24]=.83+.16*sin(a[j]*.8+sin(a[j+2]*1.63));
    n+=24;
   }
   const [x,y,z]=lerp3(lo,hi,.5);
   return {x,y,z,r:hypot(...sub3(hi,lo))*.5+.1,v,shades};
  });
 }
 let far=40;
 let ground=partition(scene.fixed),field=partition(scene.meadow);
 function frame(){
  W=canvas.width;H=canvas.height;
  image=ctx.createImageData(W,H);rgb=new Uint32Array(image.data.buffer);depth=new Float32Array(W*H);
  still=new Uint32Array(W*H);stillZ=new Float32Array(W*H);grain=new Int8Array(W*H);
  for(let i=0;i<grain.length;i++)grain[i]=rand(-3,3);
  last='';
 }

 function skybox(){
  let horizon=clamp(H*.5+F[1]*f/max(.001,U[1]),-1500,H);
  let hi=[0x334563,0x1a333f,0x394766][sky],lo=[0xffb971,0x91a6a5,0xedb286][sky];
  for(let i=0;i<H;i++)rgb.fill(color(mix(lo,hi,clamp((horizon-i)/(H*.65)))),i*W,(i+1)*W);
  let angle=atan2(F[0],-F[2]),sunX=W*.5+f*Math.tan(.262-angle),sunY=horizon-.205*f;
  if(sky!==1&&cos(angle-.37)>0)for(let y=max(0,floor(sunY-f*.22));y<min(H,sunY+f*.22);y++){
   for(let x=max(0,floor(sunX-f*.22));x<min(W,sunX+f*.22);x++){
    let d=((x-sunX)**2+(y-sunY)**2)/(f*f);
    if(d>.0484)continue;
    let i=y*W+x,q=rgb[i],v=(1-d/.0484)**4;
    rgb[i]=d<.0026?0xfffffaff:pixel((q&255)+110*v,(q>>8&255)+88*v,(q>>16&255)+64*v);
   }
  }
  const tones=[0,1,2].map(j=>color(mix(lo,hi,.32+j*.16)));
  for(let x=0;x<W;x++){
   const bearing=angle+Math.atan((x-W*.5)/f);
   let end=H;
   // Paint front to back into uncovered rows only. In the old order
   // the foreground ridge overwrote every pixel below its silhouette.
   for(let j=2;j>=0;j--){
    const q=bearing+j*23;
    const ridge=.105-.047*j+.049*sin(q*8)+.035*sin(q*17)+.013*sin(q*37)+.007*sin(q*88);
    const y=max(0,floor(horizon-f*ridge));
    for(let k=y*W+x;k<end*W+x;k+=W)rgb[k]=tones[j];
    end=min(end,y);
   }
  }
 }
 // Scan-convert the triangle as two trapezoids. Reciprocal depth is
 // interpolated in screen space, including for the sloped tile roofs.
 function face(x,y,z,u,v,w,a,b,c,tint,texture){
  if(y>v){let q=x;x=u;u=q;q=y;y=v;v=q;q=z;z=w;w=q}
  if(v>b){let q=u;u=a;a=q;q=v;v=b;b=q;q=w;w=c;c=q}
  if(y>v){let q=x;x=u;u=q;q=y;y=v;v=q;q=z;z=w;w=q}
  if(b<.5||y>=H||b-y<.001||max(x,u,a)<.5||min(x,u,a)>=W)return;
  let top=max(0,Math.ceil(y-.5)),end=min(H,Math.ceil(b-.5));
  if(top>=end)return;
  let k=(a-x)/(b-y),j=(c-z)/(b-y),k1=(u-x)/(v-y),j1=(w-z)/(v-y),k2=(a-u)/(b-v),j2=(c-w)/(b-v);
  for(let row=top;row<end;row++){
   let m=row+.5,l=x+(m-y)*k,d=z+(m-y)*j,h=m<v?x+(m-y)*k1:u+(m-v)*k2,r=m<v?z+(m-y)*j1:w+(m-v)*j2;
   if(l>h){let q=l;l=h;h=q;q=d;d=r;r=q}
   let first=max(0,Math.ceil(l-.5)),stop=min(W,Math.ceil(h-.5));
   if(stop<=first)continue;
   let step=(r-d)/(h-l);d+=(first+.5-l)*step;
   for(let i=row*W+first,last=row*W+stop;i<last;i++,d+=step){
    if(d>depth[i]){depth[i]=d;rgb[i]=texture?tint+grain[i]*65793:tint}
   }
  }
 }
 function batch(a,n,grass=false,stride=24,shades){
  const rx=R[0],rz=R[2],fx=F[0],fy=F[1],fz=F[2],ux=U[0],uy=U[1],uz=U[2];
  const hh=H*.5,hw=W*.5,limit=hw/f,playerZ=(cam.hero[0]-ex)*fx+(cam.hero[1]+.92-ey)*fy+(cam.hero[2]-ez)*fz;
  let cr=[1.19,.75,.82][sky],cg=[1.03,.88,.84][sky],cb=[.85,.95,.88][sky];
  for(let i=0;i<n;i+=stride){
   let x=a[i]-ex,y=a[i+1]-ey,z=a[i+2]-ez,k=a[i+6];
   let d=x*fx+y*fy+z*fz,m=x*rx+z*rz;
   if(d>far||d<-.9||abs(m)>d*limit+(grass?.69:5.9)||grass&&(d<1.39||d>24))continue;
   let v=x*ux+y*uy+z*uz;
   if(abs(v)>d*hh/f+(grass?1:6))continue;
   if(k!==1&&k!==5&&k!==6&&k!==8&&d<playerZ-.73&&(d<1.65||m*m+v*v<d*d*.074))continue;
   let x1=a[i+8]-ex,y1=a[i+9]-ey,z1=a[i+10]-ez,x2=a[i+16]-ex,y2=a[i+17]-ey,z2=a[i+18]-ez;
   let r=a[i+3],g=a[i+4],b=a[i+5];
   if(grass){
    let gust=.26+.18*sin((a[i]+a[i+2])*.88-t*2.06);
    x+=gust*a[i+7];x1+=gust*a[i+15];x2+=gust*a[i+23];
    m=x*rx+z*rz;
    r=.22*r+.78*a[i+19];g=.22*g+.78*a[i+20];b=.22*b+.78*a[i+21];
   }
   let d1=x1*fx+y1*fy+z1*fz,d2=x2*fx+y2*fy+z2*fz;
   if(min(d,d1,d2)<.066)continue;
   let inv=1/d,inv1=1/d1,inv2=1/d2;
   let x0=hw+m*f*inv,xB=hw+(x1*rx+z1*rz)*f*inv1,xC=hw+(x2*rx+z2*rz)*f*inv2;
   if(max(x0,xB,xC)<0||min(x0,xB,xC)>W)continue;
   let y0=hh-v*f*inv,yB=hh-(x1*ux+y1*uy+z1*uz)*f*inv1,yC=hh-(x2*ux+y2*uy+z2*uz)*f*inv2;
   if(max(y0,yB,yC)<0||min(y0,yB,yC)>H)continue;
   let light=k===6||(k===0||k===8)&&r>.85&&g>.52?1.3:0;
   let fog=max(clamp((d-3)*(sky===1?.018:.011),0,.89),clamp((d-far+19)/18));
   if(k===1||grass){
    if(sky===2){r=.72+.24*r;g=.77+.21*g;b=.9+.08*b}
    let shade=shades?shades[i/24]:.83+.16*sin(a[i]*.8+sin(a[i+2]*1.63));
    r*=shade;g*=shade;b*=shade;
    if(a[i+1]<0&&!grass){r=.04;g=.24;b=.27}
   }
   if(!light&&cam.day<1){
    const dusk=(1-cam.day)*(k===5?.58:1);
    r*=1-.42*dusk;g*=1-.31*dusk;b*=1-.12*dusk;
   }
   if(k===5){r+=.042*(1-r);g+=.052*(1-g);b+=.061*(1-b)}
   let tint=pixel(r*255*(light||cr)*(1-fog)+fogR*fog,g*255*(light||cg)*(1-fog)+fogG*fog,b*255*(light||cb)*(1-fog)+fogB*fog);
   face(x0,y0,inv,xB,yB,inv1,xC,yC,inv2,tint,k===1);
  }
 }
 function lake(){
  if(ey<.04)return;
  let p=cam.hero;
  for(let y=0;y<H;y++){
   let step=(H*.5-y-.5)/f,dy=F[1]+step*U[1];
   if(dy>-.003)continue;
   let d=-ey/dy;if(d>46)continue;
   let inv=1/d,x0=ex+d*(F[0]+U[0]*step),z0=ez+d*(F[2]+U[2]*step);
   const half=abs(R[2])*W*.5*d/f;
   if(cam.district?abs(z0+6)>11+half:!bridges.some(b=>abs(z0-b)<=4+half))continue;
   let refY=clamp(round(y-f*2.2/d+2*sin(y*4+t*3)),0,H-1);
   let gloss=sin(y*7.47+t*2)*.1;
   for(let x=0,i=y*W;x<W;x++,i++){
    if(depth[i]>inv)continue;
    let u=(x+.5-W*.5)*d/f,X=x0+R[0]*u,Z=z0+R[2]*u;
    if(cam.district?X*X*.66+(Z+6)**2>118:!crossing(Z))continue;
    let q=rgb[refY*W+x],v=rgb[i],a=grain[i]+grain[y*W+(x>>3)]*2;
    let r=.31+gloss;
    let d2=(X-p[0])**2+(Z-p[2])**2;
    if(sky!==2&&d2<4&&abs(sin(Math.sqrt(d2)*20-t*8))>.965)a+=67*(1-d2/4);
    if(sky===2&&cam.district){
     const mirror=.16+.76*(1+dy)**3;
     const snow=clamp((sin(X*2+sin(Z*3))+sin(Z*1.5)-1.24)*1.9);
     const crack=abs(sin(X*2.7+sin(Z*4)+.2*sin(12*Z)))<.036?.35:0;
     const frost=clamp(snow+crack),base=85+frost*136;
     const ice=(c,b)=>c*mirror*(1-frost)+b*(1-mirror*(1-frost))+a;
     rgb[i]=pixel(ice(q&255,base),ice(q>>8&255,base+30),ice(q>>16&255,base+45));
     continue;
    }
    rgb[i]=pixel(13+(q&255)*r+(v&255)*.32+a,48+(q>>8&255)*r+(v>>8&255)*.32+a,55+(q>>16&255)*r+(v>>16&255)*.32+a);
   }
  }
 }
 return function draw(g,out=ctx){
  if(!image||W!==canvas.width||H!==canvas.height){
   frame();
  }
  cam=camera(g,W,H);cam.district=g.game.district;F=cam.forwardV;R=cam.rightV;U=cam.upV;f=cam.scaleV[1]*H*.5;
  [ex,ey,ez]=cam.eye;[fogR,fogG,fogB]=cam.fog.map(x=>x*255);sky=g.sky;t=g.time;
  far=g.duel?30:40;
  let key=[far,ex,ey,ez,...F,f,sky,round(cam.day*12)].map(x=>round(x*2000)).join();
  if(key!==last){
   depth.fill(0);skybox();
   for(let c of ground){
    // Fade distant detail into the horizon before discarding entire tiles.
    const dx=c.x-ex,dz=c.z-ez;
    if(dx*dx+dz*dz>(far+c.r)**2||!visible(c,cam,false))continue;
    batch(c.v,c.v.length,false,24,c.shades);
   }
   still.set(rgb);stillZ.set(depth);last=key;
  }else{rgb.set(still);depth.set(stillZ)}
  if(!(g.game.interior>.55))for(let c of field){
   let x=c.x-ex,z=c.z-ez;
   if(x*x+z*z>360||x*F[0]+z*F[2]<-5||abs(x*R[0]+z*R[2])>(x*F[0]+z*F[2]+6)*W/(2*f)+4)continue;
   const d=x*x+z*z;batch(c.v,c.v.length,true,d>225?96:d>100?48:24,c.shades);
  }
  actors(g,dynamic);batch(dynamic.a,dynamic.n);if(!g.game.interior)lake();
  // The CSS pixel-art surface already scales to the window. Composite
  // effects here to avoid two full-size canvas copies on CPU devices.
  if(g.game.ink&&!g.game.film)RainScript.print(rgb,cam,g.game,g.still);
  out.putImageData(image,0,0);
  out.save();effects(g,out.canvas,cam,scene.lights,true);out.restore();
 }
}
