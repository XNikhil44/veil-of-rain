// Same pixel budget in either orientation. Portrait used to inherit the
// short landscape height, leaving just 141 pixels across a 390px phone.
function sceneLimit(ratio,cpu){
 const wide=cpu?704:1600,short=cpu?396:900;
 return ratio>=1?min(short,wide/ratio):min(wide,short/ratio);
}
// Context changes and large gaps (loading/background tabs) are not a
// sustained slow frame rate. Keep native pixel floors identical to fit().
function qualityBudget(){
 let context='',slow=0,fast=0;
 return (scale,dt,key,cpu)=>{
  const floorScale=cpu?.72:.62;
  if(key!==context||!key||dt<=0||dt>=.25){
   context=key;slow=fast=0;return scale;
  }
  scale=max(floorScale,scale);
  slow=dt>.031?slow+1:max(0,slow-1);
  fast=dt<.019?fast+1:0;
  if(slow>24||fast>230){
   const next=clamp(scale+(slow>24?-.15:.15),floorScale,1);
   slow=fast=0;return next;
  }
  return scale;
 };
}
function camera(g,w,h){
 let p=g.p,r=g.yaw,b=g.pitch,d=g.zoom;
 const film=g.game?.film;
 if(!g.still&&g.game?.line)r+=.37*sin(PI*g.game.line.u)**2;
 const move=!g.still&&g.game?.execution;
 const cut=move?ease(move.t/.39)*(1-ease((move.t-.51)/.49)):0;
 if(cut){
   // Use the nearer shoulder. Keep the input axes and user zoom untouched.
   const rear=PI-move.aim,side=sin(r-rear)>.12?1:-1;
   r=turnTo(r,rear+side*1.34,cut);
   b+=(.25-b)*cut;d+=(min(d,3.36)-d)*cut;
 }
 const close=!film&&!g.duel&&p.affection&&!g.still?ease(p.affection.u/.3)*(1-ease((p.affection.u-.69)/.31)):0;
 if(close){
   r=turnTo(r,PI-p.angle-1.29,close);
   b+=(.249-b)*close;
 }
 if(film){
   r=PI-p.angle-1.29-(film.portrait?0:Math.atan(.213*w/h))+(g.still?0:.07*sin(g.time*.38));
   d=(film.portrait?2.67:3.06)-(g.still?0:film.push*.38);
   b=.22;
 }
 const indoors=g.game?.interior||0;
 if(indoors&&!film){
   b+=(.92-b)*indoors;
   d+=((w<h?6.65:5.85)-d)*indoors;
 }
 const sb=sin(b),cb=cos(b);
 const axes=a=>{
   const sw=sin(a),cw=cos(a);
   return [[cw,0,sw],[sw*cb,-sb,-cw*cb],[sw*sb,cb,-cw*sb]];
 };
 let [R,F,U]=axes(r);
 let focus=[p.x,max(p.y+.99,.47),p.z];
 if(g.focusY!==undefined)focus[1]=g.focusY;
 if(cut)focus=lerp3(focus,[move.p.x,p.y+.82,move.p.z],cut*.46);
 if(!g.duel&&p.affection&&!g.still){
   const amount=close;
   const fox=p.affection.fox;
   focus=lerp3(focus,[fox.x,p.y+.68,fox.z],amount*.59);
   d+=(min(d,2.56)-d)*amount;
 }
 if(film){
   const fox=g.game.life.fox,portrait=film.portrait;
   focus=lerp3([p.x,p.y+.76,p.z],[fox.x,p.y+.66,fox.z],.54);
   // Keep the faces in the unlettered portion of the image.
   const offset=portrait?0:-.213*d*w/h;
   focus=add3(focus,mul3(portrait?U:R,offset));
 }
 if(g.duel){
   focus=g.lock||lerp3(focus,[g.e.x,g.e.y+1,g.e.z],.46);
   const span=dist(g.p,g.e);
   d=max(d,g.framing||max(4.84,(span+2.1)*.61*max(1,min(1.46,h/w))));
 }
 // Retract before a solid reaches the near plane; extend gradually when
 // it clears. A photo frame uses the safe distance immediately.
 const desired=d,boom=g.cameraBoom;
 function limit(ray){
  for(let q=.48;q<=desired+.001;q=min(q+.12,desired)){
   const [x,y,z]=sub3(focus,mul3(ray,q));
   const ground=g.game.district?max(Reed.roof(x,z),Reed.floorAt(x,z),0):height(z);
   const solid=g.game.district&&Reed.obstruction(g.game,x,z,y-.24,y+.24,.24)>0;
   if(ground>y-.21||solid)return {d:max(.32,q-.19),solid};
   if(q===desired)break;
  }
  return {d:desired,solid:false};
 }
 const initial=limit(F);
 let safe=initial,offset=0;
 // A very close post would otherwise push the lens into the traveller's
 // body. Try the closest unobstructed shoulder before shortening further.
 if(!film&&!g.duel&&g.game.district&&g.p.z>=-28){
  if(safe.solid&&safe.d<1.85){
   const side=Math.sign(boom?.offset)||1;
   let best=safe;
   for(const a of [.34,.68,1.02,1.36,1.7,2.08,2.5,PI]){
    for(const j of [side,-side]){
     const v=limit(axes(r+a*j)[1]);
     if(v.d>best.d+.05){best=v;offset=a*j}
     if(best.d>=min(2.65,desired))break;
    }
    if(best.d>=min(2.65,desired))break;
   }
  }
  let selected=null;
  if(boom&&!g.still){
   const prev=boom.offset||0;
   const eased=prev+(offset-prev)*(1-Math.exp(-max(0,g.dt||0)*10));
   const candidate=eased===0?initial:limit(axes(r+eased)[1]);
   if(candidate.d>=min(1.85,desired)){offset=eased;selected=candidate}
  }
  if(offset!==0){[R,F,U]=axes(r+offset);safe=selected||limit(F)}
  else safe=initial;
 }
 d=safe.d;
 if(boom){
  boom.offset=offset;
  if(g.still||!Number.isFinite(boom.distance)||d<=boom.distance)boom.distance=d;
  else{
   if(boom.distance<1.45&&d>1.85)boom.distance=min(d,1.85);
   boom.distance+=(d-boom.distance)*(1-Math.exp(-max(0,g.dt||0)*8));
  }
  d=min(d,boom.distance);
 }
 let eye=sub3(focus,mul3(F,d));
 let f=1.82*(w<h?w/h*1.14:1)*(1-.06*g.pace);
 return {eye,rightV:R,forwardV:F,upV:U,scaleV:[f*h/w,f],sizeV:[w,h],
  T:g.time,day:g.day??1,wake:[p.cloth?.x||0,p.cloth?.z||0],hero:[p.x,p.y,p.z],weather:g.sky,lightDir:[.25882,.17633,-.96593],district:+g.game.district,companion:[g.game.life.fox.x,foxLand(g.game,g.game.life.fox.x,g.game.life.fox.z),g.game.life.fox.z],
  fog:[[.914,.658,.498],[.43,.586,.611],[.242,.31,.475]][g.sky],
  rings:Array.from({length:6},(_,i)=>g.waves[i]?[g.waves[i].x,g.waves[i].z,g.waves[i].t]:[0,0,-10]).flat()};
}
// Store nearby triangles together once. Cull entire boxes in camera space,
// with independent bounds for the upside-down reflection pass.
function clusters(batch){
 const cells=new Map(),a=batch.a;
 for(let i=0;i<batch.n;i+=24){
   const key=floor(a[i]/9)*100+floor(a[i+2]/9);
   if(!cells.has(key))cells.set(key,{indices:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]});
   const c=cells.get(key);c.indices.push(i);
   for(let j=i;j<i+24;j+=8)for(let k=0;k<3;k++){
     c.lo[k]=min(c.lo[k],a[j+k]);c.hi[k]=max(c.hi[k],a[j+k]);
   }
 }
 const sorted=new Float32Array(batch.n);
 let offset=0;
 const runs=[];
 for(const {lo,hi,indices} of cells.values()){
   const start=offset/8;
   for(const i of indices)for(let j=i;j<i+24;j++)sorted[offset++]=a[j];
   const [x,y,z]=lerp3(lo,hi,.5);
   runs.push({x,y,z,r:hypot(...sub3(hi,lo))*.5+.7,start,count:offset/8-start});
 }
 batch.a=sorted;
 return runs;
}
function visible(cell,cam,mirror){
 const x=cell.x-cam.eye[0],y=(mirror?-cell.y:cell.y)-cam.eye[1],z=cell.z-cam.eye[2];
 const dot=v=>v[0]*x+v[1]*y+v[2]*z,d=dot(cam.forwardV);
 return d+cell.r>0&&abs(dot(cam.rightV))*cam.scaleV[0]<d+cell.r*(1+cam.scaleV[0])
   &&abs(dot(cam.upV))*cam.scaleV[1]<d+cell.r*(1+cam.scaleV[1]);
}
function renderer(canvas,overlay,geo){
 const {scenery,actors}=geo;
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:false});
 if(!gl)return Object.assign(raster(canvas,overlay,geo),{software:true});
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
 const mistPass=program(skyVS,volumeFS),finishPass=program(skyVS,finishFS);
 function use({p,loc},uniforms){
  gl.useProgram(p);
  for(let [k,v] of Object.entries(uniforms)){
   if(!(k in loc))loc[k]=gl.getUniformLocation(p,k==='rings'||k==='warm'||k==='inkMarks'||k==='inkFade'?k+'[0]':k);
   let u=loc[k];if(u===null)continue;
   if(['reflection','depthTex','imageTex','zTex','mistTex'].includes(k))gl.uniform1i(u,v);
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
  const runs=!moving&&batch.n>24000?clusters(batch):null;
  if(!moving)gl.bufferData(gl.ARRAY_BUFFER,batch.values(),gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return (upload=false,cam=null,mirror=false)=>{
   gl.bindVertexArray(vao);
   if(upload){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,batch.values(),gl.DYNAMIC_DRAW)}
   if(!runs||!cam){gl.drawArrays(gl.TRIANGLES,0,batch.n/8);return}
   let first=0,count=0;
   for(const c of runs){
     if(visible(c,cam,mirror)){
       if(!count)first=c.start;
       count+=c.count;
     }else if(count){gl.drawArrays(gl.TRIANGLES,first,count);count=0}
   }
   if(count)gl.drawArrays(gl.TRIANGLES,first,count);
  }
 }
 let fixed=mesh(scene.fixed),grass=mesh(scene.meadow),water=mesh(scene.water),cast=mesh(dynamic,true);
 function buffer(w,h,depth,sample=false){
  let z,rb;
  let f=gl.createFramebuffer(),tex=gl.createTexture();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
  for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,depth?gl.NEAREST:gl.LINEAR);
  for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  if(sample){
   z=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,z);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,z,0);
  }else if(!depth){
   rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
  }else{gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer not supported');
  gl.bindTexture(gl.TEXTURE_2D,null);
  return {f,tex,w,h,z,rb}
 }
 const mapSize=canvas.width>1000&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?4096:2048;
 let shadows=buffer(mapSize,mapSize,true),mirror=buffer(480,270,false),picture,volume;
 function sizes(w,h){
  if(picture&&picture.w===w&&picture.h===h)return;
  for(const b of [picture,volume])if(b){
   gl.deleteFramebuffer(b.f);gl.deleteTexture(b.tex);if(b.z)gl.deleteTexture(b.z);
   if(b.rb)gl.deleteRenderbuffer(b.rb);
  }
  picture=buffer(w,h,false,true);volume=buffer(Math.ceil(w/2),Math.ceil(h/2),false);
 }
 function bind(unit,tex){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex)}
 function post(cam,g){
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
  bind(2,picture.z);bind(3,picture.tex);
  begin(volume);use(mistPass,{...cam,sizeV:[volume.w,volume.h],depthTex:1,zTex:2});
  gl.drawArrays(gl.TRIANGLES,0,3);
  bind(4,volume.tex);begin({f:null,w:picture.w,h:picture.h});
  const u={...cam,zTex:2,imageTex:3,mistTex:4,inkBase:-1};
  if(g.game.ink&&!g.game.film){
    const {dots,mix}=RainScript.marks(g.game,cam,g.still);
    u.inkBase=mix;u.inkMarks=Array(12).fill(0);u.inkFade=Array(6).fill(0);
    dots.forEach(([x,y,r,a],i)=>{
      u.inkMarks[3*i]=x;u.inkMarks[3*i+1]=y;u.inkMarks[3*i+2]=r;
      u.inkFade[3*(i>>1)+(i%2)]=a;
    });
  }
  use(finishPass,u);gl.drawArrays(gl.TRIANGLES,0,3);
  bind(4,null);bind(3,null);bind(2,null);bind(0,null);gl.enable(gl.DEPTH_TEST);
 }
 function begin(b){gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.clear(gl.DEPTH_BUFFER_BIT)}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 // Keep four sorted distances. A full sort creates garbage on every frame.
 const distances=new Float64Array(4),lanterns=new Array(12).fill(0);
 function closestLights(p){
   distances.fill(Infinity);
   for(const lamp of scene.lights){
     const d=(lamp[0]-p.x)**2+(lamp[2]-p.z)**2;
     if(d>=distances[3])continue;
     let i=3;
     while(i&&d<distances[i-1]){
       distances[i]=distances[i-1];
       for(let k=0;k<3;k++)lanterns[3*i+k]=lanterns[3*i+k-3];
       i--;
     }
     distances[i]=d;
     for(let k=0;k<3;k++)lanterns[3*i+k]=lamp[k];
   }
   return lanterns;
 }
 let shadowReady=false,reflected=null,mirrorTime=0;
 function render(g){
  let w=canvas.width,h=canvas.height,cam=camera(g,w,h);actors(g,dynamic);
  // Feed the four closest lanterns to the fragment shader, in world space.
  cam.warm=g.game.interior>.4?
    [3.14,cam.hero[1]+.69,-8.47,6.59,cam.hero[1]+.69,-8.47,9.46,cam.hero[1]+.9,-6,4.4,cam.hero[1]+1,-2.3]:
    closestLights(g.p);
  sizes(w,h);
  if(!shadowReady){
   begin(shadows);use(world,{...cam,mode:2});fixed();shadowReady=true;
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shadows.tex);
  }
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
  // Refresh water at half rate during a stationary duel, and immediately
  // on camera motion. Upload the moving mesh exactly once in either case.
  let upload=true;
  function pass(b,mode){
   begin(b);const u={...cam,sizeV:[b.w,b.h],mode,depthTex:1,reflection:0};
   gl.bindVertexArray(null);use(sky,u);gl.drawArrays(gl.TRIANGLES,0,3);
   use(world,u);fixed(false,cam,mode===1);cast(upload);upload=false;
  }
  const inView=!Ridge.active(g.game)&&!g.game.interior&&(g.game.district?visible({x:0,y:0,z:-6,r:13.9},cam,false):
    bridges.some(z=>visible({x:g.p.x,y:0,z,r:6},cam,false)||abs(cam.forwardV[0])>.42));
  if(inView&&(!reflected||g.time<mirrorTime||g.time-mirrorTime>=1/30||g.sky!==reflected.weather||
     cam.eye.some((v,i)=>abs(v-reflected.eye[i])>.025)||cam.sizeV[0]!==reflected.sizeV[0]||cam.sizeV[1]!==reflected.sizeV[1])){
    pass(mirror,1);reflected=cam;mirrorTime=g.time;
  }
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mirror.tex);
  pass(picture,0);if(!(g.game.interior>.55))grass(false,cam);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);water();gl.disable(gl.BLEND);
  post(cam,g);
  effects(g,overlay,cam,scene.lights);
 }
 return render;
}

// Share the same simulation, draw destination and photo mode across both lenses.
// Only the camera eases. Inputs are converted into world axes at event time.
const thirdPerson=(()=>{
 const cache=[],lens={yaw:0,pitch:.22,zoom:4.75,wait:0,speed:0};
 let framing,lock,focus,owner,lastDistrict,sparks=[],tracks=[],waves=[],drag=null;
 const cameraBoom={distance:undefined,offset:0};
 function active(g){return !!(g.district||g.follow)}
 function reset(g){
   drag=null;cameraBoom.distance=undefined;cameraBoom.offset=0;owner=g;lastDistrict=g.district;framing=lock=focus=undefined;sparks=[];tracks=[];waves=[];
   Object.assign(lens,{yaw:0,pitch:.22,zoom:4.75,wait:0,speed:0});
   if(g.foes[0]){lens.yaw=PI-facing(g.hero,g.foes[0])+1.13;lens.pitch=.35}
 }
 function event(g,type,x,z,contact){
  if(!active(g))return;
  RainScript.cue(g,type,x,z,contact);
  let p=g.hero,t=g.time;
  if(type==='splash'){
    waves.push({x,z,t});if(waves.length>6)waves.shift();
  }
  if(['foot','mud','snowStep','iceStep','wood'].includes(type)&&dist(p,{x,z})<.1){
    const side=floor(p.walk/PI)%2?1:-1;
    let offset=side*.115;
    const foot=p.feet?.[side];
    if(foot?.weight>.6){x=foot.x;z=foot.z;offset=0}
    tracks.push({ice:type==='iceStep',indoor:House.inside(g),stride:hypot(p.vx,p.vz),x:x+cos(p.angle)*offset,z:z-sin(p.angle)*offset,a:p.angle,t});
    if(tracks.length>32)tracks.shift();
  }
  const count={blood:g.blood?17:0,split:19,chip:12,steel:32,parry:46,auto:22,cut:11,block:12,counter:17,awaken:42,riposte:23,break:31}[type]||0;
  for(let i=0;i<count;i++){
    const a=i*2.4,k=1+i%7*.76;
    sparks.push({kind:type==='split'?'chip':type,x,y:(contact?.y||1.13)+(g.district?Reed.land(x,z):height(z)),z,
      vx:k*sin(a),vy:sin(i*1.91)*3.2+1.6,vz:k*cos(a),t});
  }
 }
 function moveInput(v){
  const a=lens.yaw+(cameraBoom.offset||0),c=cos(a),s=sin(a);
  return {...v,x:v.x*c-v.z*s,z:v.x*s+v.z*c};
 }
 function turn(dx,dy){
  lens.yaw-=dx*.0058;lens.pitch=clamp(lens.pitch+dy*.0046,-.065,1.23);lens.wait=2;lens.speed=0;
 }
 function draw(ctx,g,t,dt,still){
   if(owner!==g||lastDistrict!==g.district)reset(g);
   let idx=Ridge.active(g)?2:+g.district;
   if(!cache[idx]){
     const canvas=document.createElement('canvas'),air=document.createElement('canvas');
     canvas.width=air.width=ctx.canvas.width;canvas.height=air.height=ctx.canvas.height;
     cache[idx]={canvas,air,render:renderer(canvas,air,terrain(g.district,idx===2))};
   }
   const {canvas,air,render}=cache[idx];
   if(render.software){
     const ratio=ctx.canvas.width/ctx.canvas.height,cap=round(sceneLimit(ratio,true));
     if(ctx.canvas.height>cap+1){
       ctx.canvas.height=cap;ctx.canvas.width=round(cap*ratio);
     }
   }
   if(canvas.width!==ctx.canvas.width||canvas.height!==ctx.canvas.height){
     canvas.width=air.width=ctx.canvas.width;canvas.height=air.height=ctx.canvas.height;
   }
   const hero=g.hero,r=g.life,env=skyAt(g),enemy=g.foes[0];
   const floor=(x,z)=>g.district?Reed.land(x,z):height(z)+.076+House.level(g,x,z);
   const exposure=House.exposure(g);
   const p={...hero,y:g.district&&!enemy?hero.y:floor(hero.x,hero.z),
     sensing:r.sense,wet:env.rain*exposure,robe:robes[r.outfit],weapon:r.weapon,stance:r.stance,sheathe:r.sheathe,
     stealth:r.crouch||0,running:r.run,resting:r.rest,windCloth:still?0:env.wind*(.15+.85*exposure)};
   let e=enemy?{...enemy,y:floor(enemy.x,enemy.z)}:null;
   const sky=g.district?g.reeds.sky:env.snow?2:env.rain>.16?1:0;
   const k=still?1:1-Math.exp(-dt*8);
   if(g.line&&!still){
     const a=PI-g.line.aim,gap=turnTo(lens.yaw,a,1)-lens.yaw;
     lens.yaw+=clamp(gap*(1-Math.exp(-dt*6)),-4*dt,4*dt)*ease(g.line.t/.21);
     lens.pitch+=(.28-lens.pitch)*k;
   }
   if(g.interior&&!g.film)lens.yaw=turnTo(lens.yaw,0,1-Math.exp(-dt*6*g.interior));
   if(enemy&&lens.wait<=0){
     lens.pitch=abs(lens.pitch-.35)<.001?.35:lens.pitch+(.35-lens.pitch)*(1-Math.exp(-dt*4.4));
   }
   if(!enemy||hero.dash||enemy.dash)lens.speed=0;
   if(lens.wait>0)lens.wait-=dt;
   else if(enemy&&!hero.dash&&!enemy.dash){
     const target=PI-facing(hero,enemy)+1.13;
     const gap=turnTo(lens.yaw,target,1)-lens.yaw;
     // Brake the lock-on after crossing behind the target. Keep both
     // fighters framed without snapping the stick axes around mid-dodge.
     const rate=clamp(gap*5.4,-3.5,3.5);
     lens.speed+=(rate-lens.speed)*(1-Math.exp(-dt*21));
     if(abs(gap)<.001)lens.speed=0;
     lens.yaw+=Math.sign(gap)*min(abs(gap),max(0,Math.sign(gap)*lens.speed*dt));
   }
   const aim=max(p.y+.99,.47);
   if(g.line)focus=aim;
   focus=focus===undefined||abs(focus-aim)>2?aim:focus+(aim-focus)*(g.interior?1-Math.exp(-dt*15):k);
   if(abs(focus-aim)<.002)focus=aim;
   if(e){
     const centre=lerp3([p.x,focus,p.z],[e.x,e.y+1,e.z],.46);
     const rise=max(p.lift||0,e.lift||0);
     centre[1]+=.64*rise;
     const desired=max(4.84,(dist(p,e)+2.1)*.61*max(1,min(1.46,ctx.canvas.height/ctx.canvas.width)))+.68*rise;
     framing=framing===undefined?desired:framing+(desired-framing)*(1-Math.exp(-dt*(desired>framing?13:4)));
     if(!lock||still||hypot(...sub3(lock,centre))>2)lock=centre;
     else for(let i=0;i<3;i++)lock[i]+=(centre[i]-lock[i])*(i===1?k*.82:k);
   }else lock=framing=undefined;
   const contact=g.contact;
   sparks=sparks.filter(v=>g.time-v.t<.57);
   const view={...lens,cameraBoom,dt,zoom:lens.zoom+(g.line&&!still?sin(PI*g.line.u)**2*1.13:0),day:g.district?(sky===2?.71:1):env.daylight,lock,framing,game:g,p,e,sky,duel:!!enemy,still,focusY:focus,
     pace:still?0:p.lean,time:g.time,bits:g.reeds.bits,sparks,tracks,waves,
     touch:contact?{...contact,y:contact.y+floor(contact.x,contact.z)}:null};
   if(render.software)render(view,ctx);
   else{
     render(view);
     ctx.drawImage(canvas,0,0);ctx.drawImage(air,0,0);
   }
   particles.length=0;
 }
 function start(e){drag={x:e.clientX,y:e.clientY,id:e.pointerId,primary:e.button===0,moved:false}}
 function move(e){
   if(e.pointerId!==drag?.id||!drag)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&abs(dx)+abs(dy)<4)return;
   drag.moved=true;turn(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
 }
 function release(e){
   if(!drag||drag.id!==e.pointerId)return false;
   const tap=drag.primary&&!drag.moved;drag=null;return tap&&e.pointerType==='mouse';
 }
 function backend(g){return cache[Ridge.active(g)?2:+g.district]?.render.software?'Canvas':'WebGL 2'}
 return {active,draw,event,reset,moveInput,lens,start,move,release,turn,backend,cancelDrag(){drag=null}};
})();
