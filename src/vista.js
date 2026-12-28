// Cache one fixed 3D meditation camera at a time. The reflected scene has
// its own depth buffer. The traveller, weather and ripples remain animated.
const vista=(()=>{
let zoom=1,W,H,ctx,real,ref,cache,key='',hero,env,water
const deck=z=>.64*(1-clamp(z/4,-1,1)**2)
let geo=[],lights=[],which=0
function build(id){
 which=id;seed=9218+id*19;geo=[];lights=[]
 target={faces:geo,lights}
 function pagoda(x,z){
  for(let j=0;j<5;j++){
   let y=j*1.88,r=4.25-j*.54;
   box(x,y,z,r,1.63,r,0x522533)
   for(let i of [-1,0,1]){
    box(x+i*r*.31,y+.53,z+r*.51,.37,.54,.06,0xffae55)
    lights.push([x+i*r*.31,y+.79,z+r*.52,.46])
   }
   cone(x,y+1.57,z,r*1.22,r*.44,.84,0x203348,4,1,0,0,PI/4)
   cone(x,y+1.57,z,r*1.22,r*1.17,.07,0xbc6745,4,1,0,0,PI/4)
  }
  cone(x,9.5,z,.13,.02,2,gold)
 }
 function grove(x,z,count){
  for(let i=0;i<count;i++){
   let dx=x+rand(-1.8,1.8),dz=z+rand(-3.1,3.1),l=rand(-.136,.136),k=pick([0x2a7359,0x297963,0x35635a,0x3d8665])
   for(let j=0;j<13;j++){
    let u=dx+j*l,y=.78*j
    cone(u,y,dz,.071,.069,.78,shade(k,.75+.05*j),5,1,l)
    cone(u,y,dz,.082,.082,.06,0x84b879,5)
    if(j>=2&&rnd()<.43){
     let d=pick([-1,1])*rand(.42,.96)
     for(let v=0;v<6;v++){
      let a=v/6,e=u+d*a,f=y+a*.43
      tri([e,f,dz],[e+.1,f+.065,dz+.08],[e+rand(-.54,.52),f+rand(-.23,.46),dz+rand(-.3,.3)],pick([0x69a860,0x3b9467,0x487654]))
     }
    }
   }
  }
 }
 function bank(x,z,r,deep=1){
  cone(x,-.45,z,r,r*.89,.55,0x334354,13,deep)
  cone(x,.07,z,r*.9,r*.83,.095,0x24504d,13,deep)
  for(let j=0;j<23;j++){
   const a=j*2.4,u=x+cos(a)*r*.88,v=z+sin(a)*r*.88*deep
   rock(u,-.1,v,rand(.12,.53),pick([0x435669,0x263c4f,0x33485c]))
   for(let k=0;k<3;k++)grass(u*.98,v,.11,pick([0x68a255,0x397848,0x479a76]),rand(.23,.76),rnd()<.26)
  }
 }
 for(let i=0;i<94;i++){
  const d=rand(-47,-21),x=rand(-27,27)
  tree(x,d,rand(1.3,3.5),false)
 }
 for(let j of [-1,1]){
  for(let i=0;i<33;i++)tree(j*rand(6,19),rand(-25,-3),rand(1.1,2.8),false)
  for(let i=0;i<6;i++)bank(j*rand(6,8),-2.8*i-1,2.7)
 }
 if(id===0){
  gate(-7.4);pagoda(4.65,-21)
  tree(-5.6,-5.6,1.53,true);tree(5.58,-9.3,1.64,true)
  tree(-5.7,-14,1.4,true)
  bank(-2.8,.9,2.56,.92);bank(3.8,-2.3,1.39)
  lantern(-2.23,-.32,.14,1.07);lantern(3.17,-2,.14,1.07)
  for(let j of [-1,1])for(let i=0;i<5;i++)lantern(j*3.55,-12-i*1.63,0,1.14)
  tree(-6.36,.1,2.1,true);tree(6.73,.3,2.04,true)
 }else if(id===1){
  // Transpose the existing bridge to the centre of the camera stage.
  bridge(0,0,deck)
  for(let j of [-1,1]){
   bank(j*3.3,-6.43,2.6,.94)
   tree(j*4.42,-6.49,1.51,true)
   tree(j*5.34,-10.37,1.7,true)
   tree(j*4.65,-2.43,1.15,true)
   lantern(j*2.07,-5.67,.14,1.24)
  }
  for(let z=-17;z<=-4.2;z+=.75)for(let i=-2;i<=2;i++)box(i*.93,0,z,.9,.04,.73,pick([0x37475a,0x43596a,0x385162]))
  gate(-8.95);pagoda(0,-17)
 }else if(id===2){
  for(let j of [-1,1]){
   for(let i=0;i<3;i++)grove((4.78+rand(-.26,.73))*j,-i*6-1.6,9)
   grove(j*2.36,-16,6)
   bank(4.34*j,-2.4,2.23)
  }
  bank(2.55,.7,2.04)
  bank(-3.57,-5.4,2.71)
  lantern(-1.84,-4.6,.14,1.3); lantern(2.41,-.64,.14,.98)
  for(let i=0;i<32;i++){
   let x=rand(-3.3,3.3),z=rand(-11,-8.7)
   rock(x,-.32,z,rand(.49,1.61),pick([0x243a4b,0x3c5c65,0x22394a]))
  }
  for(let i=0;i<56;i++){
   let x=rand(-4,4),z=rand(-8,2)
   if(abs(x)<.7)continue
   cone(x,.017,z,.14,.14,.017,pick([0x337960,0x457a62]),7,.83)
   if(i%5===0)for(let j=0;j<7;j++){
    cone(x+sin(j)*.033,.035,z+cos(j)*.033,.047,0,.093,0xff99a1,5,1,sin(j)*.069,cos(j)*.069)
   }
  }
 }else{
  bank(0,-6.86,5,1.3);bell(-4.86,0)
  for(let j of [-1,1]){
   tree(j*3.7,-4.99,1.29,true)
   tree(j*4.9,-8.9,1.85,true)
   lantern(j*1.94,-1.26,.1,1.1)
   lantern(j*1.74,1.43,.08,.95)
   for(let i=0;i<3;i++)grass(j*1.79,-1.89+i*.33,.17,0x529362,.74,true)
  }
  for(let z=-4.65;z<5;z+=.67)for(let k=-1;k<=1;k++)box(k*.9,.07,z,.883,.119,.65,pick([0x455265,0x384c5f,0x374e60]))
  for(let i=0;i<150;i++){
   let u=rand(-1.31,1.31),z=rand(-4.6,5)
   tri([u,.197,z],[u+.06,.2,z+.084],[u-.028,.2,z+.044],pick([0xd34d22,0xff9419,0x9b1526]))
  }
  gate(-10.9)
 }
 // Freeze the geometry and its lantern lighting once per take.
 for(let face of geo){
  const [a,b,c,k]=face
  const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3
  let q=0
  for(let [u,v,w,r] of lights)q+=r*r*.95/(.4+(x-u)**2+(y-v)**2+(z-w)**2)
  q=Math.min(q*.74,2.65);let lit=col((k>>16)*(.85+q)+(q*43),(k>>8&255)*(.93+.42*q)+q*12,(k&255)*(1.05+.13*q))
  let fog=clamp((-z-3)/39,0,.95)
  face[3]=mix(lit,0x447a8e,fog*(1-.42*clamp(y/8)))
 }


}
const dither=(i)=>{let q=sin(i*98.244)*71384.184;return q-floor(q)}
function glow(x,y,r,c,k){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent')
 ctx.globalAlpha=clamp(k);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.globalAlpha=1
}
function draw(t){
 const u=.5
 const g=which===0,b=which===1,f=which===2,s=which===3
 const xcam=g?-.75+u*1.48:b?.49-.83*u:f?-1.7+1.97*u:1.32-1.28*u
 const zcam=g?7.3-1.19*u:b?9.2-5.5*u:f?6.7-.91*u:6.65-1.68*u
 const ycam=g?2.48+.41*u:b?2.76+.45*u:f?1.42+.61*u:1.48+.83*u
 const fx=g?-.36:b?0:f?-.07:0
 const lookY=g?1.77:b?1.91:f?1.43:1.47
 const dist=g?zcam+2.3:b?6.77:f?zcam+2:zcam+3
 const angle=Math.atan2(fx-xcam,dist),tilt=Math.atan2(ycam-lookY,dist)
 const ca=cos(angle),sa=sin(angle),ct=cos(tilt),st=sin(tilt),lens=(g?456:b?468:f?431:502)*H/640*zoom
 const horizon=H*.5-lens*st/ct
 const pos=(x,y,z)=>{
  const dz=zcam-z,dx=x-xcam,dy=y-ycam
  const xx=dx*ca-dz*sa,dd=dz*ca+dx*sa,dp=dd*ct-dy*st,k=lens/max(.3,dp)
  return [W*.5+xx*k,H*.5-(dy*ct+dd*st)*k,dp<.3?-1000:k]
 }
 const flip=(x,y,z)=>pos(x,-y,z)
 let mx=W*(g?.44:b?.63:f?.5:.42)-sa*110,my=horizon-(g?155:b?172:182)*H/640,radius=(g?41:31)*H/640
 if(!cache){
 for(let y=0;y<H;y++){
  let k=clamp(y/horizon),sky=mix(0x07102b,0x427896,k*k*.77+.23*k)
  real.data.fill(packed(sky),y*W,y*W+W)
  ref.data.fill(packed(mix(0x6bbacd,0x10263a,clamp((y-horizon)/350))),y*W,y*W+W)
  for(let x=0;x<W&&y<horizon;x++){
   const idx=y*W+x,d=(x-mx)**2+(y-my)**2
   let m=sky
   if(d<4e4)m=mix(m,0x9fdcf3,.8*Math.exp(-d/7600))
   if(d<radius*radius)m=mix(0xfff5ce,0xffebc0,clamp(.6+.25*sin(x*.08+y*.33)))
   if(dither(idx)<.0016&&y<my)m=0xb4d2f9
   real.data[idx]=packed(m)
  }
 }
 for(let x=0;x<W;x++){
  for(let j=0;j<3;j++){
   let a=x+sa*(120+j*75)+j*95
   let h=floor(horizon-99+j*27+23*sin(a*.028)+11*sin(a*.057)+3*sin(a*.13)+dither(x)*2)
   for(let y=h;y<horizon;y++)real.data[y*W+x]=packed(mix([0x3f6883,0x244960,0x122740][j],0x749daa,clamp((y-h)/134)))
  }
 }
 real.z.fill(-10000);ref.z.fill(-10000)
 for(let pass=0;pass<2;pass++){

  target=pass?ref:real
  cinematicCamera=pass?flip:pos
  for(let n=0;n<geo.length;n++){
   let item=geo[n],a=item[0],c=item[1],d=item[2]
   if(a[2]>zcam+.8||abs(a[0]-xcam)>(zcam-a[2])*(W/lens*.64+.18)+3)continue
   let A=cinematicCamera(...a),B=cinematicCamera(...c),D=cinematicCamera(...d)
   if(A[2]<0||B[2]<0||D[2]<0||A[0]<0&&B[0]<0&&D[0]<0||A[0]>W&&B[0]>W&&D[0]>W)continue
   face(A,B,D,item[3])
  }

 }
 cache=[real,ref].map(o=>({z:o.z.slice(),data:o.data.slice()}))
 geo=[]
 }
 for(let pass=0;pass<2;pass++){
   target=pass?ref:real
   target.data.set(cache[pass].data);target.z.set(cache[pass].z)
   cinematicCamera=pass?flip:pos
   const x=g?-1.29:b?-.12:f?1.38:-.78,z=g?.54:b?0:f?.23:-2.68
   const lift=b?deck(z):s?.18:.16
   Object.assign(hero,{angle:g?2.54:f?-2.23:s?2.83:PI,x,z,moving:false,walk:0,sheathe:1,resting:1})
   cone(x,lift+.017,z,.47,.47,.008,0x102134,13,.61)
   actor(hero,t,true,null,{lift,blade:-.48,pitch:-.22})
 }
 target=real;cinematicCamera=pos
 water.fill(0)
 for(let y=floor(horizon)+1;y<H;y++){
  let r=(y-horizon)/H,d=(y-horizon)*ct/ycam,base=mix(0x5490a3,0x092539,clamp(r*2.2))
  for(let x=0,i=y*W;x<W;x++,i++){
   if(real.z[i]>=d)continue
   let ripple=sin(.098*x+sin(y*.08+t)*1.7+y*.74+2.5*t)+sin(y*1.7+x*.023-3.8*t)+.43*cos(.24*x+.62*y+3*t)
   const xx=clamp(x+round((1.2+8*r)*ripple),0,W-1)
   const yy=clamp(y+round(.8*ripple+2.13*sin(y*1.4+x*.013+2*t)),0,H-1)
   let k=ref.data[yy*W+xx],cc=(k&255)<<16|(k&65280)|(k>>16&255)
   let lit=mix(base,cc,.62)
   let q=.057*sin(ripple*2+sin(x*.07))+ripple*.035
   if(abs(x-mx+ripple*18)<radius*.81)q+=max(0,ripple-1.2)*.45
   real.data[i]=packed(q>0?mix(lit,0x98d9f3,clamp(q)):shade(lit,1+q))
   water[i]=1
  }
 }
 // Re-light the sky and mountains behind the fixed geometry at dawn.
 if(env.daylight>0){
  for(let y=0;y<horizon;y++){
   const sky=mix(0x5f9cbc,0xffdec1,clamp(y/horizon));
   for(let x=0,i=y*W;x<W;x++,i++)if(real.z[i]===-10000){
    const k=real.data[i],rgb=(k&255)<<16|(k&65280)|(k>>16&255);
    real.data[i]=packed(mix(rgb,sky,env.daylight*.59))
   }
  }
 }
 ctx.putImageData(real.im,0,0)
 ctx.globalCompositeOperation='lighter'
 for(let [x,y,z,r] of lights){
  let [a,c,q]=pos(x,y,z)
  if(q<0||a< -84||a>W+84||c< -75||c>H+75)continue
  if(real.z[floor(c)*W+floor(a)]>q*1.12)continue
  let k=.74+.074*sin(t*4+z)+.04*cos(t*9+x)
  glow(a,c,q*r*1.4,'#ff5624',k*.68);glow(a,c,q*r*.64,'#ff992a',k*.89)
  glow(a,c,q*r*.26,'#ffdc69',k)
  let [rx,ry]=flip(x,y,z)
  if(water[round(ry)*W+round(rx)])glow(rx,ry,q*r*.82,'#ff733a',k*.43)
 }
 if(s)glow(...pos(0,1.36,-4.42).slice(0,2),64,'#ff9e24',.39)
 for(let i=0;i<188*env.rain;i++){
  let u=(dither(100+i)+t*(.81+dither(i+782)*.73))%1;if(u<0)u++
  let x=floor(W*dither(500+i)),y=floor(horizon+(H-horizon)*dither(300+i))
  const wet=water[y*W+x]
  if(!wet&&(!(s||b)||y<H*.65||abs(x-180)>120||i>83))continue
  let r=.5+u*(2+11*(y-horizon)/(H-horizon))
  ctx.globalAlpha=(wet?.5:.25)*(1-u)
  ctx.strokeStyle='#acdfee';ctx.lineWidth=.75
  ctx.beginPath();ctx.ellipse(x,y,r,r*(y-horizon)/lens,0,0,tau);ctx.stroke()
  ctx.fillStyle="#bce4ff";if(u<.12)ctx.fillRect(x,y-1,1,2)
 }
 ctx.globalAlpha=1
 // Foreground rain and floating lights in three depth layers.
 for(let i=0;i<88;i++){
  let x=dither(i+200)*W+10*sin(t*.62+i*7),y=H*(.42+dither(i*58)*.57)+13*cos(t*.79+i)
  let a=.36+.42*sin(i*17+t*(.8+dither(i)))
  if(a<=0)continue
  glow(x,y,6+dither(i)*9,f?'#58ffc4':'#ffe286',a*.65)
  ctx.fillStyle=f?'#cdff94':'#ffeebb';ctx.globalAlpha=a;ctx.fillRect(round(x),round(y),i%3?1:2,2)
 }
 ctx.globalAlpha=1
 for(let j=0;j<3;j++){
  ctx.beginPath();ctx.lineWidth=.56+j*.24;ctx.strokeStyle=['#addcff33','#c1e8fe47','#d5edff5a'][j]
  for(let i=0;i<[480,126,39][j]*env.rain*1.65;i++){
   let idx=i+699*j,rate=260+j*159+134*dither(idx+411)
   let y=((dither(idx)*(H+100)+t*rate)%(H+100)+H+100)%(H+100)-50
   let x=((dither(idx+556)*(W+96)-t*rate*.13)%(W+96)+W+96)%(W+96)-32
   let l=rate*.019
   ctx.moveTo(x,y);ctx.lineTo(x-l*.13,y+l)
  }
  ctx.stroke()
 }
 ctx.globalCompositeOperation='source-over'
 for(let i=0;i<23;i++){
  let x=W*dither(101+i)+33*sin(t*.8+i*123.02),y=((H*dither(i+601)+t*(23+dither(i)*25))%(H+40)+H+40)%(H+40)-20
  ctx.save();ctx.translate(x,y);ctx.rotate(t*1.8+8*i)
  ctx.fillStyle=f?'#a6d073':i%3?'#d85228':'#ff8b40'
  ctx.fillRect(-2,0,5,1.6);ctx.fillRect(-1,-1,3,2);ctx.restore()
 }
 if(env.snow){
  ctx.fillStyle='#fbffffce'
  for(let i=0;i<240;i++)ctx.fillRect((i*83.91+W+24*sin(t+i))%W,(i*77.66+t*(18+i%22))%H,2,2)
 }
 ctx.globalCompositeOperation='screen'
 ctx.fillStyle=['#ffd19a','#dcecff','#ffbfdc','#afffba'][env.season]
 ctx.globalAlpha=.2*env.daylight;ctx.fillRect(0,0,W,H)
 ctx.fillStyle='#bed8eb';ctx.globalAlpha=env.mist*.56;ctx.fillRect(0,0,W,H)
 if(env.storm&&t%17<.8&&t>0){ctx.globalAlpha=.21*(1-t%17/.8)**2;ctx.fillRect(0,0,W,H)}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 const r=Math.hypot(W,H)/2
 let vg=ctx.createRadialGradient(W/2,H/2,r*.35,W/2,H/2,r)
 vg.addColorStop(0,'transparent');vg.addColorStop(1,'#0208159e')
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H)
}
return (canvas,g,still)=>{
 if(g.life.vista>=4){gardenArt.draw(canvas,g,still);return}
 const old=target,prevCamera=cinematicCamera,treeCount=trees.length,oldSeed=seed
 try{
  ctx=canvas;W=ctx.canvas.width;H=ctx.canvas.height
  zoom=[1,1.28,.82][g.life.zoom]||1;const id=g.life.vista||0,k=id+'_'+W+'_'+H+'_'+zoom
  if(k!==key){
    real=surface(W,H,0,0);ref=surface(W,H,0,0)
    cache=null;water=new Uint8Array(W*H)
    build(id);key=k
  }
  env=skyAt(g);env.season=g.life.season
  hero={...g.hero,robe:robes[g.life.outfit]}
  draw(still?0:g.life.elapsed)
 }finally{
  trees.length=treeCount;target=old;cinematicCamera=prevCamera;seed=oldSeed
 }
}
})()
