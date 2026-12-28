// Rain Script. The sound events, including muted ones, are the score.
// Store world-space origins so the wash stays on the path when the camera turns.
const RainScript=(()=>{
 const sizes={foot:1.1,mud:1.25,wood:1.1,splash:1.55,snowStep:1,iceStep:1.4,paw:.75,
   snuffle:1.25,yip:2.7,fur:1.3,shoji:1.9,echo:2.1,tinyBell:2.4,bell:4.2,
   bamboo:.92,dash:1.35,slash:1.2,steel:2.35,block:1.8,auto:2.3,parry:5.6,
   riposte:4.1,evade:3.4,break:4.5,split:2.1,guard:.82,whistle:2.6};
 const steps=new Set(['foot','mud','wood','splash','snowStep','iceStep']);
 function start(g,lesson=false){
   g.ink={waves:[],lesson,step:false,guard:false,answer:false,readUntil:0,bloom:-10};
   cue(g,'bell',g.hero.x,g.hero.z);
 }
 function cue(g,type,x,z,contact){
   const ink=g.ink;
   if(!ink)return;
   if(type==='travel'||type==='engage'||type==='practiceEnd'){
     ink.waves.length=0;ink.readUntil=0;
   }
   if(!sizes[type])return;
   if(type==='parry'||type==='evade')ink.readUntil=g.time+3.2;
   if(ink.lesson&&!ink.answer){
     if(steps.has(type)&&hypot(g.hero.x-x,g.hero.z-z)<.14)ink.step=true;
     if(type==='parry'&&ink.step)ink.guard=ink.armed=true;
     if(type==='evade'||type==='auto')ink.armed=false;
     if(type==='riposte'&&ink.armed&&!g.hero.assisted){
       ink.answer=true;ink.bloom=g.time;
     }
   }
   let y=g.district?max(.02,Reed.land(x,z)):height(z)+House.level(g,x,z);
   if(g.district&&abs(g.hero.x-x)+abs(g.hero.z-z)<.13&&!g.arena)y=g.hero.y;
   y+=contact?.y??(steps.has(type)||type==='paw'||type==='bamboo'?.09:type==='yip'?.57:1.04);
   const r=sizes[type];
   ink.waves.push({x,y,z,r,t:g.time,duration:.59+r*.23});
   if(ink.waves.length>10)ink.waves.shift();
 }
 function hint(g,touch){
   const a=g.ink;
   if(!a?.lesson)return '';
   if(!a.step)return touch?'1 / 3   Move the stick to paint a step':'1 / 3   W A S D   ·   Paint a step';
   if(!a.guard)return touch?'2 / 3   Tap Guard on cyan':'2 / 3   K   ·   Deflect on cyan';
   if(!a.answer)return a.armed&&g.hero.riposte&&!g.hero.assisted?(touch?'3 / 3   Tap Slash now':'3 / 3   J   ·   Counter now'):
     (touch?'3 / 3   Deflect, then tap Slash':'3 / 3   K → J   ·   Answer the blade');
   return touch?'Seal complete   ·   Leave to return':'Seal complete   ·   E to leave';
 }
 function forecast(g){
   const e=g.foes[0];
   if(!g.ink||g.time>=g.ink.readUntil||!e||e.broken||e.wind)return '';
   const next=e.reply?'reply':e.plan;
   return next?'Ink · '+next+'  /  '+(next==='quake'||next==='sweep'?'Jump':next==='tackle'?'Sidestep':'Deflect'):'';
 }
 // Project at most four of the strongest audible marks. Coordinates use
 // bottom-left pixel centres on both paths. No GPU readback is needed.
 function marks(g,c,still){
   const [w,h]=c.sizeV,ink=g.ink,points=[];
   for(const a of ink.waves){
     const u=(g.time-a.t)/a.duration;
     if(u<0||u>=1)continue;
     const x=a.x-c.eye[0],y=a.y-c.eye[1],z=a.z-c.eye[2];
     const dot=v=>v[0]*x+v[1]*y+v[2]*z,d=dot(c.forwardV);
     if(d<.3)continue;
     const k=h*.5*c.scaleV[1]/d;
     const r=min(k*a.r,max(w,h)*.91)*(still?.64:.12+.88*(1-(1-u)**3));
     const X=w*.5+k*dot(c.rightV),Y=h*.5+k*dot(c.upV);
     if(X<-r||X>w+r||Y<-r||Y>h+r)continue;
     const strength=clamp((1-u)*1.6);
     points.push([X,Y,r,strength]);
   }
   points.sort((a,b)=>b[2]*b[3]-a[2]*a[3]);
   const mix=ink.answer?(still?.63:.48+.52*clamp(1-(g.time-ink.bloom)/4)):g.listening?.54:g.life.sense?.3:0;
   return {dots:points.slice(0,4),mix};
 }
 // Small relief-print blocks: drop, reed, mountain, stream, rain.
 const stamps=[
   ['00000','00000','00100','00000','00000','00000'],
   ['00010','00010','00100','00100','01000','00000'],
   ['00100','00100','10101','10101','11111','00000'],
   ['00100','10101','01110','10101','00100','00000'],
   ['11111','00100','11111','10101','10101','00000']
 ].map(a=>parseInt(a.join('').split('').reverse().join(''),2));
 // Precompute the two inks per shade. Interpolate packed channels with
 // 8-bit weights instead of rebuilding a palette at each pixel.
 const table=new Uint32Array(256*30);
 for(let l=0;l<256;l++){
   const stamp=stamps[clamp(4-(l>>5),0,4)],wash=clamp((l-10)*.0074);
   for(let j=0;j<30;j++){
     const value=wash*.77+.23*(floor(wash*6)/6)+((stamp>>>j)&1?-.109:.023);
     table[l*30+j]=0xff000000|clamp(14+228*value,0,255)|
       (clamp(29+205*value,0,255)<<8)|(clamp(41+170*value,0,255)<<16);
   }
 }
 let mask=new Uint8Array(0);
 function print(rgb,c,game,still){
   const [w,h]=c.sizeV,{dots,mix}=marks(game,c,still);
   if(mask.length!==rgb.length)mask=new Uint8Array(rgb.length);
   mask.fill(mix*255);
   for(const [X,Y,r,a] of dots){
     const y=h-Y,x0=max(0,floor(X-r)),x1=min(w,Math.ceil(X+r));
     const rr=1/(r*r);
     for(let j=max(0,floor(y-r));j<min(h,y+r);j++){
       const v=(j-y)**2*rr;
       for(let x=x0,i=j*w+x;x<x1;x++,i++){
         const q=v+(x-X)**2*rr;
         if(q<1)mask[i]=max(mask[i],a*255*min(1,(1-q)*2.25));
       }
     }
   }
   for(let y=0,i=0;y<h;y++){
     const row=y%6*5;
     for(let x=0;x<w;x++,i++){
       const v=rgb[i],r=v&255,g=v>>8&255,b=v>>16&255;
       const shade=table[((r+2*g+b)>>2)*30+row+x%5];
       if(r>g*1.54&&r>76||g>r*1.52&&b>165)continue;
       const a=mask[i];
       if(!a){rgb[i]=shade;continue}
       if(a===255)continue;
       const m=256-a;
       rgb[i]=0xff000000|(((shade&0xff00ff)*m+(v&0xff00ff)*a)>>>8&0xff00ff)|
          (((shade&0xff00)*m+(v&0xff00)*a)>>>8&0xff00);
     }
   }
 }
 // Broken brush rings accent the boundary of the returning colour.
 // A separate silhouette is kept for paw prints and small steps.
 function trace(ctx,g,c){
   if(g.still||g.game.film)return;
   const {dots}=marks(g.game,c,false),h=c.sizeV[1];
   ctx.save();
   for(const [x,y,r,a] of dots){
     const bold=r>h*.34;
     ctx.globalAlpha=a*(bold?.74:.56);
     ctx.strokeStyle=bold?'#ffe6a2':'#a4eee5';
     const width=max(1,h/450);
     for(let j=0;j<3;j++){
       const v=j*2.094+.37;
       ctx.beginPath();ctx.lineWidth=j===0?width*1.35:width*.71;
       ctx.arc(x,h-y,r*.90,v,v+1.74);ctx.stroke();
       ctx.beginPath();ctx.lineWidth=width*.5;
       ctx.arc(x,h-y,r*.93,v+.6,v+1.91);ctx.stroke();
     }
   }
   ctx.restore();
 }
 return {start,cue,hint,forecast,marks,print,trace,stamps};
})();
