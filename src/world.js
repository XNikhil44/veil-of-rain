// Coordinates are metres. The traveller faces north (-Z), with Y up.
const {sin,cos,PI,hypot,abs,min,max,floor,round,atan2}=Math;
const tau=2*PI, clamp=(v,a=0,b=1)=>max(a,min(v,b));
const S=.573576, C=.819152, P=32;
let seed=23;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rand=(a,b)=>a+(b-a)*rnd(), pick=a=>a[floor(rnd()*a.length)];
function col(r,g,b){return (clamp(r,0,255)<<16)|(clamp(g,0,255)<<8)|clamp(b,0,255)}
function shade(c,k){return col((c>>16)*k,(c>>8&255)*k,(c&255)*k)}
function mix(a,b,k){return col((a>>16)*(1-k)+(b>>16)*k,(a>>8&255)*(1-k)+(b>>8&255)*k,(a&255)*(1-k)+(b&255)*k)}

const packed=c=>0xff000000|((c&255)<<16)|(c&65280)|(c>>16);

// Orthographic software rasterizer. Bake scenery once, then test moving meshes
// against the same depth values. Pixel units stay aligned while panning.
function surface(w,h,x,y) {
  let im=new ImageData(w,h);
  return {w,h,x,y,im,data:new Uint32Array(im.data.buffer),z:new Float32Array(w*h).fill(-200)};
}
const atlas=surface(P*118,P*70,P*59,P*54);
let target=atlas,grain=0;
let cinematicCamera=null;
function project([x,y,z]){
  if(cinematicCamera)return cinematicCamera(x,y,z);
  return [x*P+target.x,(z*S-y*C)*P+target.y,z*C+y*S];
}
function face(a,b,c,color){
  const {w,h,data,z}=target;
  const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(w-1,Math.ceil(max(a[0],b[0],c[0])));
  const y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(h-1,Math.ceil(max(a[1],b[1],c[1])));
  let u=b[0]-a[0],v=b[1]-a[1],p=c[0]-a[0],q=c[1]-a[1],det=u*q-v*p;
  if(abs(det)<.001)return;
  let dz=b[2]-a[2],dw=c[2]-a[2],px=packed(color);
  const du=q/det,dv=-v/det;
  for(let y=y0;y<=y1;y++){
    let t=y+.5-a[1],s=x0+.5-a[0],l=(s*q-t*p)/det,m=(t*u-s*v)/det;
    for(let x=x0,i=y*w+x;x<=x1;x++,i++,l+=du,m+=dv){
      if(l<-.00001||m<-.00001||l+m>1.00001) continue;
      const d=a[2]+dz*l+dw*m;
      if(d>=z[i]){
        if(target.dissolve&&((x*17+y*7)%31)/31<target.dissolve)continue;
        z[i]=d;
        data[i]=grain?packed(shade(color,1+grain*(rnd()-.5))):px;
      }
    }
  }
}
function tri(a,b,c,k){if(target.triangle){target.triangle(a,b,c,k);return}if(target.faces){target.faces.push([a,b,c,k]);return}face(project(a),project(b),project(c),k)}
function quad(a,b,c,d,k){tri(a,b,c,k);tri(c,d,a,k)}
// Polygonal frustum with independently sized ends. Offsets let trunks lean.
function cone(x,y,z,r,t,h,k,n=8,rz=1,dx=0,dz=0,rot=0){
  let last,top;
  for(let i=0;i<=n;i++){
    const a=i*tau/n+rot,u=cos(a),v=sin(a)*rz;
    const b=[x+u*r,y,z+v*r],e=[x+u*t+dx,y+h,z+v*t+dz];
    if(i){
      const f=.69-.19*cos(a-PI/n)+.07*sin(a-PI/n);
      quad(last,b,e,top,shade(k,f));
      if(t)tri(top,e,[x+dx,y+h,z+dz],shade(k,1.09));
    }
    last=b;top=e;
  }
}
function box(x,y,z,w,h,d,k,rot=0){
  cone(x,y,z,w*.707107,w*.707107,h,k,4,d/w,0,0,PI/4+rot);
}
function rock(x,y,z,r,c){
  let t=r*rand(.38,.92);
  cone(x,y,z,r,r*.67,t,c,6,.73,.08*r,-.1*r);
  cone(x+.08*r,y+t,z-.1*r,r*.672,r*.33,t*.26,shade(c,1.26),6,.73,0,0);
}
const arches=[],lamps=[],waterSpots=[],trees=[];
const vermilion=0xc03520,ink=0x121927,gold=0xe8ab55;
function lantern(x,z,y=0,s=1,post=true){
  if(post){
    box(x,y,z,.61*s,.14*s,.61*s,0x536162);
    cone(x,y+.14*s,z,.25*s,.15*s,.6*s,0x485360,6);
    box(x,y+.72*s,z,.54*s,.12*s,.54*s,ink);
    y+=.84*s;
  }
  box(x,y,z,.39*s,.52*s,.39*s,0xffad46);
  for(let j of [-1,1])box(x+j*.205*s,y,z,.045*s,.52*s,.46*s,0x512125);
  box(x,y+.05*s,z+.2*s,.32*s,.42*s,.02*s,0xffef95);
  box(x,y+.52*s,z,.72*s,.06*s,.72*s,ink);
  cone(x,y+.58*s,z,.5*s,.09*s,.22*s,0x384350,4,1,0,0,PI/4);
  cone(x,y+.8*s,z,.105*s,0,.17*s,gold);
  if(target.lamp)target.lamp(x,y+.27*s,z+.21*s,s);
  else if(target.lights)target.lights.push([x,y+.27*s,z+.21*s,s]);
  if(target===atlas)lamps.push([x,y+.27*s,z,s]);
}
function gate(z){
  for(let j of [-1,1]){
    let x=2.25*j;
    box(x,0,z,.79,.26,.84,0x414457);
    cone(x,.22,z,.32,.27,.79,ink);
    cone(x,.99,z,.257,.216,3.33,vermilion,12,1,-j*.14);
    for(let y of [1,3.26,4.05])cone(x-j*.04*y,y,z,.294,.294,.08,0xc68040);
    // Tied straw rope, paper streamers and hanging lanterns.
    for(let i=0;i<10;i++){
      let u=i/10;
      box(j*(2*u+.1),2.82+u*u*.46,z,.215,.062,.068,0xbe8851);
      if(i%3===1)for(let q=0;q<3;q++)
        box(j*(2*u+.1)+.042*(q%2),2.74+u*u*.46-q*.103,z,.098,.113,.045,0xf1e3c6);
    }
    box(2.78*j,3.14,z,.04,.37,.04,gold);
    lantern(2.78*j,z,2.46,.85,false);
    for(let i=0;i<14;i++){
      let x=j*(i+.5)*.263,y=4.2+.4*(i/13)**4;
      box(x,y,z,.274,.24,.53,vermilion);
      box(x,y+.24,z,.28,.17,.69,ink);
      box(x,y+.41,z,.28,.055,.71,0x52616a);
    }
  }
  box(0,3.48,z,6.46,.23,.26,vermilion);
  box(0,3.7,z,.59,.6,.33,0xa47442);
  box(0,3.76,z+.17,.49,.52,.05,ink);
  cone(0,3.88,z+.22,.12,.03,.22,gold,5);
}
function bell(z,offset){
  atlas.x+=offset*P;
  for(let j of [-1,1]){
    box(j*.88,0,z,.31,2.37,.36,0x9d3525);
    box(j*.88,0,z,.47,.32,.5,ink);
    lantern(j*2,z+.1,0,.85);
  }
  box(0,2.25,z,2.7,.18,.64,vermilion);
  cone(0,2.42,z,2.29,.74,.56,0x334653,4,.59,0,0,PI/4);
  box(0,2.98,z,1.94,.11,.29,gold);
  box(0,1.91,z,.085,.36,.085,gold);
  cone(0,.98,z,.49,.35,.78,0xb68945,12);
  cone(0,1.75,z,.35,.13,.19,gold,12);
  for(let y of [.95,1.07,1.52])cone(0,y,z,y<1.2?.52:.41,y<1.2?.52:.41,.058,gold,12);
  box(0,.38,z,.065,.6,.065,0xffb069);
  atlas.x-=offset*P;
}
function bridge(z,offset,level=height){
  atlas.x+=offset*P;
  for(let i=0;i<32;i++){
    let t=z-3.875+.25*i,y=level(t);
    box(0,y-.15,t,3.95,.16,.24,pick([0x824941,0x654345,0x915041]));
    for(let j of [-1,1]){
      if(i%4===0||i===31)box(j*1.89,y-.23,t,.18,1.15,.18,vermilion);
      for(let l of [.28,.72])box(j*1.89,y+l,t,.145,.105,.26,vermilion);
      if(i%16===0||i===31)lantern(j*1.89,t,y+.88,.65,false);
    }
  }
  atlas.x-=offset*P;
}
function grass(x,z,y,k,s,plume){
  for(let i=0;i<5;i++){
    let u=x+rand(-.2,.2),v=z+rand(-.17,.17),dx=rand(-.42,.25)*s,h=rand(.32,1)*s;
    tri([u,y,v],[u+.062,y,v],[u+dx,y+h,v],shade(k,rand(.7,1.25)));
    if(plume&&i<2)tri([u+dx,y+h,v],[u+dx+.078,y+h+.016,v],[u+dx-.17,y+h+.23,v],pick([0xd1bf94,0xf0dcad,0xbcd7bf]));
  }
}
function tree(x,z,r,red){
  const bark=red?0x321e2a:0x152736;
  cone(x,0,z,r*.22,r*.077,r*3,bark,7,1,r*.2);
  if(!red){
    for(let j=0;j<5;j++)
      cone(x+r*.16,r*(1+j*.56),z,r*(1.07-j*.13),0,r*1.7,pick([0x164047,0x163442,0x195052]),8);
    return;
  }
  if(!target.triangle)trees.push([x,z]);
  for(let i=0;i<10;i++){
    let a=i*2.4,d=r*rand(.65,1.74),dx=d*sin(a),dz=d*cos(a),y=r*rand(1.9,3.1);
    cone(x+.12*r,r,z,.104*r,.04*r,y-r,bark,6,1,dx,dz);
    for(let j=0;j<12;j++){
      let xx=x+.12*r+dx+rand(-.75,.75)*r,zz=z+dz+rand(-.6,.6)*r;
      let yy=y+rand(-.26,.44)*r,rr=rand(.21,.68)*r;
      let c=z< -56 ? pick([0x958ab2,0xa498ba,0x686092,0xc9a1be]) :
        z< -26 ? pick([0x9f4122,0x993128,0xf17831,0xd94a14]) :
        pick([0x8c1635,0xc32436,0x9a202c,0xe33a2a,0xac142b]);
      cone(xx,yy,zz,rr,rr*.45,.32*r,c,6);
      for(let l=0;l<15;l++){
        let u=xx+rand(-1,1)*rr,v=zz+rand(-1,1)*rr;
        let h=yy+rand(-.12,.43)*r;
        tri([u,h,v],[u+.15,h+.05,v],[u+.035,h+.15,v],shade(c,rand(.6,1.6)));
      }
    }
  }
}

// Ground and buildings are baked at startup. The trees leave clear arenas
// around the bell courts. The two rivers each have three crossings.
function landscape(){
  grain=.12;
  // Reuse the X components of both waves and a palette per terrain.
  // Keeping the same number of seeded samples preserves landmark positions.
  const palettes=[0x425765,0x354861,0x2a514c,0x284946].map(c=>
    Uint32Array.from({length:384},(_,i)=>packed(shade(c,i/256))));
  const a=[],b=[],c=[],d=[],edge=[],ground=[];
  for(let u=0;u<atlas.w;u++){
    const x=(u-atlas.x)/P;
    a.push(.12*sin(2*x));b.push(.12*cos(2*x));c.push(.14*cos(.8*x));d.push(.14*sin(.8*x));
    edge.push(256*clamp(1.13-.08*(abs(x)-41),.44,1));
    ground.push(abs(x-clamp(round(x/18),-1,1)*18)<2.28?0:x< -7?2:3);
  }
  for(let j=0;j<atlas.h;j++){
    const z=(j-atlas.y)/P/S,wet=crossing(z),north=z< -56;
    const cz=cos(z),sz=sin(z),c3=cos(3*z),s3=sin(3*z);
    atlas.z.fill(z*C-.04,j*atlas.w,(j+1)*atlas.w);
    for(let u=0,i=j*atlas.w;u<atlas.w;u++,i++){
      const level=(.84+a[u]*cz-b[u]*sz+c[u]*s3-d[u]*c3+.17*rnd())*edge[u];
      if(wet){
        const water=mix(0x275566,0x57999c,.07+.06*sin(z*16+a[u]/.12));
        if(rnd()<.003)waterSpots.push([(u-atlas.x)/P,0,z]);
        atlas.data[i]=packed(shade(water,level/256));
      }else atlas.data[i]=palettes[north&&ground[u]?1:ground[u]][level|0];
    }
  }
  for(let i=0;i<21300;i++){
    let x=rand(-44,44),z=rand(-84,18),r=rand(.06,.49);
    if(crossing(z)){
      if(rnd()<.48)box(x,0,z,r,.01,.026,pick([0x50818c,0x4e9da0,0x286575]));
      continue;
    }
    if(abs(x-clamp(round(x/18),-1,1)*18)<2.34||shrines.some(b=>abs(x-b.x)<5&&z>b.z&&z<b.z+10))continue;
    const edge=abs(x)>41||z< -70||z>8;
    if(rnd()<.05)rock(x,0,z,edge?r*2:r*.56,pick([0x354d63,0x506474,0x273543]));
    grass(x,z,0,pick([0x407561,0x386655,0x537a54,0x28584e]),r*1.37,rnd()<.13);
  }
  for(let x of fords){
    for(let z=-76;z<12;z+=.62){
      if(crossing(z))continue;
      for(let j=-2;j<=2;j++){
        let u=x+j*.88+sin(1.7*z)*.19+rand(-.08,.08);
        if(abs(j)===2&&rnd()<.36)continue;
        let k=pick([0x496274,0x547082,0x405869,0x395567,0x526472]);
        box(u,.004,z,rand(.68,.91),rand(.02,.065),rand(.52,.61),k);
        if(rnd()<.45)box(u,.073,z,rand(.08,.56),.006,.027,0x83a3ac);
      }
    }
    for(let z of bridges)bridge(z,x);
    for(let z of [6,-.65,-9,-18.8,-21,-31,-39,-47,-58,-65]){
      for(let s of [-1,1])lantern(x+3.12*s,z,0,.88);
    }
  }
  for(let z of [2,-20,-32,-47,-60]){
    for(let x=-41;x<=41;x+=.72){
      if(abs(x-clamp(round(x/18),-1,1)*18)<2.1)continue;
      box(x,.01,z+sin(x*.6)*.26,.65,.053,rand(.74,1.3),pick([0x425963,0x596870,0x39505e]));
    }
  }
  // Distant pines at the edge of the map need no per-pixel grain.
  grain=0;
  for(let side of [-1,1]){
    for(let z=-85;z<18;z+=2.05)tree(rand(44,51)*side,z,rand(1.6,3.5),false);
    for(let x=-44;x<44;x+=2.13)tree(x,side===1?rand(22,25):rand(-77,-73),side===1?rand(1.2,2.2):rand(1.6,3),false);
  }
  grain=.12;
  for(let [x,z] of woods)tree(x,z,rand(1.1,1.52),true);
  for(let [x,z] of trees)for(let i=0;i<210;i++){
    let u=x+rand(-6.5,6.5),v=z+rand(-5,5);
    if(crossing(v))continue;
    tri([u,.1,v],[u+rand(.06,.19),.1,v],[u+.035,.11,v+.12],pick([0x963337,0xf04e29,0xec8c39,0xb73234]));
  }
  for(let i=0;i<85;i++){
    let x=pick([-12,10,24])+rand(-1,1),z=rand(-47,-32),lean=rand(-.11,.11);
    for(let l=0;l<9;l++){
      let u=x+lean*l,y=l*.68;
      cone(u,y,z,.073,.071,.68,0x4b7958,6,1,lean);
      cone(u,y,z,.082,.082,.055,0x98af71,6);
      if(l>=3&&rnd()<.45)for(let f of [-1,1])
        tri([u,y,z],[u+.28*f,y+.31,z],[u+rand(.42,.93)*f,y+.32,z+.27],0x4b9056);
    }
  }
  for(let {x,z} of springs){
    cone(x,0,z,1.44,1.44,.11,0x4aa8a3,20,.78);
    for(let j=0;j<13;j++)rock(x+1.55*cos(j*.48),0,z+1.22*sin(j*.48),.38,0x465764);
    lantern(x-1.75,z-.6,0,.75);
  }
  for(let {x,z} of shrines){
    bell(z,x);
    for(let j=0;j<3;j++)for(let i of [-1,1]){
      let u=x+i*4.6,v=z+1.6+j*3;
      box(u,0,v,.54,.14,.54,0x566979);
      cone(u,.14,v,.22,.08,.44,0x475368);
    }
  }
  for(let [x,z] of [[-22,-71],[17,-71],[24,-13],[-25,-45]]){
    for(let j=0;j<4;j++){
      let y=j*1.95,r=3.6-j*.39;
      box(x,y,z,r,1.62,r,0x562831);
      for(let i of [-1,0,1])box(x+i*r*.32,y+.5,z+r*.51,.39,.72,.06,0xffb258);
      cone(x,y+1.58,z,r*1.36,r*.49,.85,0x394656,4,1,0,0,PI/4);
    }
    cone(x,8.2,z,.19,.02,1.75,gold);
  }
  places();
  arches.push(-3.5,-33,-59);
  grain=0;
}
