function camera(g,w,h){
 let p=g.p,r=g.yaw,b=g.pitch,d=g.zoom,sw=sin(r),cw=cos(r),sb=sin(b),cb=cos(b);
 let R=[cw,0,sw],F=[sw*cb,-sb,-cw*cb],U=[sw*sb,cb,-cw*sb];
 let focus=[p.x,max(p.y+.99,.47),p.z];
 if(g.focusY!==undefined)focus[1]=g.focusY;
 if(g.duel){focus=lerp3(focus,[g.e.x,g.e.y+1,g.e.z],.32);d=max(d,5.3)}
 for(let q=.64;q<d;q+=.14){
  const [x,y,z]=sub3(focus,mul3(F,q));
  if((g.game.district?max(Reed.roof(x,z),Reed.floorAt(x,z),0):height(z))>y-.21){d=max(.61,q-.18);break}
 }
 let eye=sub3(focus,mul3(F,d));
 let f=1.82*(w<h?w/h*1.14:1)*(1-.06*g.pace);
 return {eye,rightV:R,forwardV:F,upV:U,scaleV:[f*h/w,f],sizeV:[w,h],
  T:g.time,hero:[p.x,p.y,p.z],weather:g.sky,lightDir:[.42,.56,-1],
  fog:[[.914,.658,.498],[.43,.586,.611],[.242,.31,.475]][g.sky],
  rings:Array.from({length:6},(_,i)=>g.waves[i]?[g.waves[i].x,g.waves[i].z,g.waves[i].t]:[0,0,-10]).flat()};
}
function renderer(canvas,overlay,geo){
 const {scenery,actors}=geo;
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:false});
 if(!gl)return raster(canvas,overlay,geo);
 const scene=scenery(),dynamic=new Batch(64000);
 function program(v,f){
  let p=gl.createProgram();
  for(let [k,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   let a=gl.createShader(k);gl.shaderSource(a,s);gl.compileShader(a);
   if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));
   gl.attachShader(p,a)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return {p,loc:{}};
 }
 const sky=program(skyVS,skyFS),world=program(worldVS,worldFS);
 function use({p,loc},uniforms){
  gl.useProgram(p);
  for(let [k,v] of Object.entries(uniforms)){
   if(!(k in loc))loc[k]=gl.getUniformLocation(p,k==='rings'||k==='warm'?k+'[0]':k);
   let u=loc[k];if(u===null)continue;
   if(k==='reflection'||k==='depthTex')gl.uniform1i(u,v);
   else if(typeof v==='number')gl.uniform1f(u,v);
   else if(v.length===2)gl.uniform2fv(u,v);
   else gl.uniform3fv(u,v);
  }
 }
 function mesh(batch,moving=false){
  let vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(let k=0;k<3;k++){
   gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,k===2?2:3,gl.FLOAT,false,32,12*k)
  }
  if(!moving)gl.bufferData(gl.ARRAY_BUFFER,batch.values(),gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return (upload=false)=>{
   gl.bindVertexArray(vao);
   if(upload){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,batch.values(),gl.DYNAMIC_DRAW)}
   gl.drawArrays(gl.TRIANGLES,0,batch.n/8);
  }
 }
 let fixed=mesh(scene.fixed),grass=mesh(scene.meadow),water=mesh(scene.water),cast=mesh(dynamic,true);
 function buffer(w,h,depth){
  let f=gl.createFramebuffer(),tex=gl.createTexture();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
  for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,depth?gl.NEAREST:gl.LINEAR);
  for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  if(!depth){
   let rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
  }else{gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer not supported');
  gl.bindTexture(gl.TEXTURE_2D,null);
  return {f,tex,w,h}
 }
 let shadows=buffer(2048,2048,true),mirror=buffer(480,270,false);
 function begin(b){gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.clear(gl.DEPTH_BUFFER_BIT)}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 let shadowReady=false;
 function render(g){
  let w=canvas.width,h=canvas.height,cam=camera(g,w,h);actors(g,dynamic);
  // Feed the four closest lanterns to the fragment shader, in world space.
  const nearby=scene.lights.slice().sort((a,b)=>(a[0]-g.p.x)**2+(a[2]-g.p.z)**2-(b[0]-g.p.x)**2-(b[2]-g.p.z)**2);
  cam.warm=nearby.slice(0,4).flatMap(l=>l.slice(0,3));
  if(!shadowReady){
   begin(shadows);use(world,{...cam,mode:2});fixed();shadowReady=true;
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shadows.tex);
  }
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
  function pass(b,mode){
   begin(b);const u={...cam,sizeV:[b.w,b.h],mode,depthTex:1,reflection:0};
   gl.bindVertexArray(null);use(sky,u);gl.drawArrays(gl.TRIANGLES,0,3);
   use(world,u);fixed();cast(mode===1);
  }
  pass(mirror,1);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mirror.tex);
  pass({w,h,f:null},0);grass();
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);water();gl.disable(gl.BLEND);
  effects(g,overlay,cam,scene.lights);
 }
 return render;
}

// Share the same simulation, draw destination and photo mode across both lenses.
// Only the camera eases. Inputs are converted into world axes at event time.
const thirdPerson=(()=>{
 const cache=[],lens={yaw:0,pitch:.22,zoom:4.75,wait:0};
 let focus,owner,lastDistrict,sparks=[],tracks=[],waves=[],drag=null;
 function active(g){return !!(g.district||g.follow)}
 function reset(g){
   owner=g;lastDistrict=g.district;focus=undefined;sparks=[];tracks=[];waves=[];
   Object.assign(lens,{yaw:0,pitch:.22,zoom:4.75,wait:0});
 }
 function event(g,type,x,z,contact){
  if(!active(g))return;
  let p=g.hero,t=g.time;
  if(type==='splash'){
    waves.push({x,z,t});if(waves.length>6)waves.shift();
  }
  if(['foot','mud','snowStep'].includes(type)&&dist(p,{x,z})<.1){
    let offset=floor(p.walk/PI)%2?.115:-.115;
    tracks.push({x:x+cos(p.angle)*offset,z:z-sin(p.angle)*offset,a:p.angle,t});
    if(tracks.length>32)tracks.shift();
  }
  const count={parry:46,auto:22,cut:11,block:12,counter:17,awaken:42,riposte:23,break:31}[type]||0;
  for(let i=0;i<count;i++){
    const a=i*2.4,k=1+i%7*.76;
    sparks.push({x,y:(contact?.y||1.13)+(g.district?Reed.land(x,z):height(z)),z,
      vx:k*sin(a),vy:sin(i*1.91)*3.2+1.6,vz:k*cos(a),t});
  }
 }
 function moveInput(v){
  const c=cos(lens.yaw),s=sin(lens.yaw);
  return {...v,x:v.x*c-v.z*s,z:v.x*s+v.z*c};
 }
 function turn(dx,dy){
  lens.yaw-=dx*.0058;lens.pitch=clamp(lens.pitch+dy*.0046,-.065,1.23);lens.wait=2;
 }
 function draw(ctx,g,t,dt,still){
   if(owner!==g||lastDistrict!==g.district)reset(g);
   let idx=+g.district;
   if(!cache[idx]){
     const canvas=document.createElement('canvas'),air=document.createElement('canvas');
     cache[idx]={canvas,air,render:renderer(canvas,air,terrain(g.district))};
   }
   const {canvas,air,render}=cache[idx];
   if(canvas.width!==ctx.canvas.width||canvas.height!==ctx.canvas.height){
     canvas.width=air.width=ctx.canvas.width;canvas.height=air.height=ctx.canvas.height;
   }
   const hero=g.hero,r=g.life,env=skyAt(g),enemy=g.foes[0];
   const floor=(x,z)=>g.district?Reed.land(x,z):height(z)+.076;
   const p={...hero,y:g.district&&!enemy?hero.y:floor(hero.x,hero.z),
     sensing:r.sense,wet:env.rain,robe:robes[r.outfit],weapon:r.weapon,stance:r.stance,sheathe:r.sheathe,
     stealth:r.stealth,running:r.run,resting:r.rest,windCloth:still?0:env.wind};
   let e=enemy?{...enemy,y:floor(enemy.x,enemy.z)}:null;
   const sky=g.district?g.reeds.sky:env.snow?2:env.rain>.16?1:0;
   const k=still?1:1-Math.exp(-dt*8);
   if(enemy&&lens.wait<=0){
     lens.pitch+=((.41-lens.pitch)*k*.55);
   }
   if(lens.wait>0)lens.wait-=dt;
   else if(enemy)lens.yaw=turnTo(lens.yaw,PI-facing(hero,enemy)+.98,k*.69);
   const aim=max(p.y+.99,.47);
   focus=focus===undefined||abs(focus-aim)>2?aim:focus+(aim-focus)*k;
   const contact=g.contact;
   sparks=sparks.filter(v=>g.time-v.t<.57);
   const view={...lens,game:g,p,e,sky,duel:!!enemy,still,focusY:focus,
     pace:still?0:p.lean,time:g.time,bits:g.reeds.bits,sparks,tracks,waves,
     touch:contact?{...contact,y:contact.y+floor(contact.x,contact.z)}:null};
   render(view);
   ctx.drawImage(canvas,0,0);ctx.drawImage(air,0,0);
   particles.length=0;
 }
 function start(e){drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}}
 function move(e){
   if(e.pointerId!==drag?.id||!drag)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&abs(dx)+abs(dy)<4)return;
   drag.moved=true;turn(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
 }
 function release(e){
   if(!drag||drag.id!==e.pointerId)return false;
   const tap=!drag.moved;drag=null;return tap&&e.pointerType==='mouse';
 }
 return {active,draw,event,reset,moveInput,lens,start,move,release,turn};
})();
