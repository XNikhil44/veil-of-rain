// Packed triangle lists, in metres. The last two attributes select surface and wind weight.
class Batch{
 constructor(n=8192){this.a=new Float32Array(8*n);this.n=0}
 add(x,y,z,c,type=0,flex=0){
  let k=this.n,b=this.a;
  if(k===b.length){this.a=new Float32Array(k*2);this.a.set(b);b=this.a}
  b[k]=x;b[k+1]=y;b[k+2]=z;b[k+3]=(c>>16)/255;b[k+4]=(c>>8&255)/255;b[k+5]=(c&255)/255;
  b[k+6]=type;b[k+7]=flex;this.n+=8;
 }
 values(){return this.a.subarray(0,this.n)}
}
function terrain(district,ridge=false){
const {bells,houses,path,roof}=Reed;
const land=district?Reed.land:(x,z)=>height(z);
let batch,ox=0,oy=0,oz=0,material=0;
function collect(a,b,c,k){
 batch.add(a[0]+ox,a[1]+oy,a[2]+oz,k,material);
 batch.add(b[0]+ox,b[1]+oy,b[2]+oz,k,material);
 batch.add(c[0]+ox,c[1]+oy,c[2]+oz,k,material);
}
let pointsOfLight=[];
function capture(fn){
 const old=target,savedSeed=seed;
 target={triangle:collect,lamp:(x,y,z,s)=>{if(batch===staticBatch)pointsOfLight.push([x+ox,y+oy,z+oz,s])}};
 try{return fn()}finally{target=old;seed=savedSeed;ox=oy=oz=material=0}
}
let staticBatch;
function place(x,y,z,fn){
 ox=x;oy=y;oz=z;fn();ox=oy=oz=0;
}
function building(x,z){
 place(x,0,z,()=>{
  box(0,0,0,4.48,3.55,4.12,0x48332e);
  for(let j of [-1,1]){
   for(let i=-2;i<=2;i++){
    box(i*1.04,0,2.09*j,.115,3.62,.135,0x291f24);
    box(2.28*j,0,i,.12,3.62,.11,0x342428);
   }
   for(let i of [-1,1]){
    box(i*1.05,1.38,2.074*j,1.86,1.72,.04,0xffbe67);
    box(2.252*j,1.38,i*.96,.035,1.76,1.74,0xe7a04d);
   }
   for(let i=-7;i<=7;i++){
    box(i*.26,1.38,2.11*j,.033,1.74,.04,0x392529);
    box(2.28*j,1.38,i*.253,.04,1.74,.034,0x513332);
   }
   for(let h of [1.37,1.82,2.24,2.68,3.1,3.44]){
    box(0,h,2.13*j,4.53,.061,.04,0x311f24);
    box(2.31*j,h,0,.047,.067,4.17,0x311f24);
   }
   for(let i=0;i<28;i++){
    let u=-2.68+i*5.36/28,dx=5.36/28;
    const point=(a,v,h=0)=>[a,4.79-1.04*v+.19*(a/2.68)**5*Math.sign(a)+h,v*j*2.56];
    let A=point(u,0),B=point(u,1),C=point(u+dx,1),D=point(u+dx,0);
    quad(A,B,C,D,shade(0x30303c,rand(.8,1.23)));
    quad(A,B,point(u+.046,1,.033),point(u+.046,0,.033),0x59606c);
    quad(B,C,point(u+dx,1,-.16),point(u,1,-.16),0x261c26);
    if(i===0||i===27){
     let m=i===0?u:u+dx;
     tri(point(m,0),point(m,1),point(m,0,-1.05),0x553d36);
    }
   }
   box(0,3.5,2.25*j,5.18,.17,.42,0x9c4932);
   lantern(1.48*j,2.38,2.57,.73,false);
  }
  box(0,4.78,0,5.48,.14,.24,0x222332);
 })
}
function pagoda(x,z){
 place(x,land(x,z),z,()=>{
  for(let i=0;i<5;i++){
   let w=6.2-.72*i,y=i*2.65;
   box(0,y,0,w,2.47,w,0x71332b);
   for(let j=-2;j<3;j++)for(let d of [-1,1]){
    box(j*w*.18,y+.83,d*w*.502,.34,.85,.04,0xffbb5a);
    box(d*w*.502,y+.83,j*w*.18,.04,.85,.34,0xffc878);
   }
   for(let j=0;j<3;j++)cone(0,y+2+j*.32,0,w*(1.11-.204*j),w*(.91-.204*j),.335,0x262739,4,1,0,0,PI/4);
   cone(0,y+1.92,0,w*1.13,w*1.13,.12,0xb45029,4,1,0,0,PI/4);
   for(let a of [-1,1])for(let b of [-1,1])tri([a*w*.82,y+2,b*w*.82],[a*w*.85,y+2.61,b*w*.85],[a*w*.52,y+2,b*w*.52],ink)
  }
  cone(0,13.5,0,.18,.035,3.2,gold);
  for(let i=0;i<7;i++)cone(0,13.9+i*.33,0,.48-i*.047,.09,.16,0x312633);
 })
}
function maple(x,z,s,red=true){
 let y=land(x,z),lean=rand(-.25,.25);
 bone([x,y-.18,z],[x+lean,y+2.5*s,z],s*.28,s*.17,0x372429);
 for(let i=0;i<8;i++){
  let d=rand(1,2.8)*s,h=y+(3.2+i*.36)*s,a=i*2.4;
  let X=x+cos(a)*d,Z=z+sin(a)*d,mid=[x+.55*(X-x),h-.72*s,z+.55*(Z-z)];
  bone([x+lean,y+2.17*s,z],mid,.145*s,.082*s,0x37212b,4);
  bone(mid,[X,h,Z],s*.1,.036*s,0x39212b,4);
  const color=red?pick([0xaf2522,0xd34219,0xe1411e,0x9f1e28]):pick([0x3d663a,0x48713c,0x224c37]);
  cone(X,h-.38*s,Z,1.4*s,1.87*s,.42*s,shade(color,.68),8);
  cone(X,h,Z,1.91*s,.91*s,.54*s,color,8);
  material=3;
  for(let j=0;j<190;j++){
   let q=rnd()*tau,R=rand(1.45,2.34)*s,L=X+cos(q)*R,N=Z+sin(q)*R,H=h+rand(-.52,.47)*s;
   tri([L,H,N],[L+rand(-.48,.4)*s,H+rand(.02,.43)*s,N+.24*s],[L-.21*s,H+.13*s,N-.26*s],shade(color,rand(.56,1.44)));
  }
  material=0;
 }
}
function bamboo(x,z){
 let h=land(x,z),off=rand(-.118,.12),t=rand(.065,.117),k=pick([0x426a43,0x49793b,0x577541,0x214b37]);
 for(let j=0;j<12;j++){
  let u=x+off*j,y=h+.8*j;
  cone(u,y,z,t,t-.004,.81,k,5,1,off);
  cone(u,y,z,t+.008,t+.007,.045,shade(k,1.59),5);
  if(j>2&&rnd()<.57){
   let b=rand(-1.4,1.4);
   tri([u,y,z],[u,y+.062,z+.055],[u+b,y+.73,z],k);
   material=3;
   for(let l=0;l<16;l++){
    let w=rnd(),X=u+b*w,H=y+.73*w;
    tri([X,H,z],[X+.138,H+.16,z+.05],[X+rand(-.66,.66),H+rand(-.34,.62),z+rand(-.57,.57)],shade(k,rand(.81,1.58)));
   }
   material=0;
  }
 }
}
// Keep the southern grid intact. The northern land uses a coarser lattice,
// with the exact same bridge and river coordinates as Post.passable.
function postalRoad(edge,light){
 material=1;
 const grid=light?1.5:1,limit=light?36:54;
 const point=(x,z)=>[x,z>=-32?land(x,z):Post.ground(x,z),z];
 for(let i=-limit;i<limit;i++)for(let z=edge;z> -134;z-=grid){
   const x=i*grid,d=Post.road(x+grid*.5,z-grid*.5);
   const a=point(x,z),b=point(x+grid,z),c=point(x+grid,z-grid),e=point(x,z-grid);
   const base=z< -106?0x586570:z< -76?0x3a5448:x<0?0x584033:0x365743;
   const k=shade(abs(z+68)<6?0x30404b:mix(base,0xad8962,clamp((2-d)*1.25)),rand(.89,1.11));
   tri(e,c,b,k);tri(e,b,a,k);
 }
 material=0;
 // River, stone abutments, two timber spans and a raised centre span.
 quad([-53,-2.5,-74],[53,-2.5,-74],[53,-2.5,-62],[-53,-2.5,-62],0x427e84);
 for(const x of [-23,0,23]){
   for(const s of [-1,1])for(const side of [-1,1]){
     const X=x+side*1.83,Z=-68+s*6.15;
     box(X,1,Z,.46,3.45,.45,0x743225);
     lantern(X,Z,4.45,.91,false);
   }
   if(x)span(x);
 }
 // Hearth, towers, roofed wayside shrines and the prison wall.
 for(const [x,z] of Post.buildings)pagoda(x,z);
 for(const x of [-1,1]){
   box(x*6.84,6,-109,9.6,5.1,.84,0x563536);
   box(x*6.84,10.82,-109,9.99,.45,1.53,0x27323f);
 }
 for(const z of [-31,-41,-95,-109,-113])place(0,land(0,z),z,()=>gate(0));
 for(const b of Post.stops){
   const {x,z,id}=b,y=land(x,z);
   if(id===1||id===4){
     for(const side of [-1,1])for(let j=-1;j<=1;j++){
       const X=x+side*5.9,Z=z+j*3.4;
       box(X,land(X,Z),Z,.1,4.6,.11,ink);
       box(X,land(X,Z)+2,Z,1,2.25,.08,id===1?0xad2922:0x5e3b67);
       box(X,land(X,Z)+3,Z+.056,.52,.51,.04,0xffd18a);
       lantern(X-side*.4,Z,land(X,Z),1);
     }
     continue;
   }
   place(x,y,z,()=>{
     if(id===5){bell(0,0);return}
     if(id===7){
       // A winter for each stone. The empty dish faces the trail.
       box(0,-.3,-.22,.21,2.03,.2,0x734835);
       box(0,.92,-.12,.77,.59,.11,0xe1bc82);
       for(let i=0;i<4;i++)box(-.22+i*.14,1.03,-.05,.048,.28-.034*i,.03,ink);
       cone(0,0,.32,.21,.39,.23,0x9e3f22);
       cone(0,.23,.32,.36,.36,.014,0x273445);
       for(let i=-5;i<=5;i++){
         let X=i*.28,Z=.78-.14*i*i*.27;
         cone(X,land(x+X,z+Z)-y-.04,Z,.14,.08,.17+.04*sin(i),0x948e83,6);
       }
       return;
     }
     if(id===6){
       box(0,-.29,0,1.62,.85,.78,0x54342d);
       box(0,.56,0,1.46,.014,.65,0x214069);
       for(const s of [-1,1])box(s*1.5,-.35,-.27,.11,2.85,.12,0x78392c);
       box(0,2.23,-.27,3.46,.09,.09,0x492d20);
       return;
     }
     if(id===3){
       for(const s of [-1,1])box(s*.48,-.15,0,.17,1.65,.22,0x78432b);
       bone([-.68,1,0],[.68,1,0],.24,.24,0x4d281e,9);
       for(let n=-3;n<=3;n++)bone([n*.11,1,0],[n*.11+.09,1,0],.29,.29,0xdcb775,9);
       box(.69,.49,0,.09,.56,.11,0x301b17);
       box(.82,.5,0,.32,.12,.12,0xa73822);
       return;
     }
     box(0,-.18,0,1.18,.56,1,0x404554);
     box(0,.36,0,.83,1.07,.71,0x872f22);
     box(0,1.04,.36,.59,.1,.04,ink);
     box(0,.81,.39,.46,.25,.03,0xf1e3bd);
     box(0,.86,.42,.12,.12,.03,0xa42b24);
     cone(0,1.4,0,1.18,.51,.49,0x253142,4,.83,0,0,PI/4);
     cone(0,1.88,0,.18,.03,.25,gold);
     for(const j of [-1,1])if(abs(x+j*1.45)>.6)lantern(j*1.45,0,0,1);
   });
 }
 for(let j=0;j<90;j++){
   const side=j%2?1:-1,z=-33-j*.99,x=side*(Post.width(z)+2+rand(0,6));
   cone(x,land(x,z)-3,z,rand(2.4,5),.27,rand(6,17),pick([0x28343c,0x43404a,0x2a393b]),6);
 }
 for(let j=0;j<205;j++){
   const z=rand(-117,-42),x=rand(-44,44);
   if(abs(z+68)<7||Post.road(x,z)<3.6||abs(x)>Post.width(z)||Post.stops.some(o=>hypot(x-o.x,z-o.z)<7.8))continue;
   const y=land(x,z),h=rand(3.3,9);
   cone(x,y-.42,z,.27,.08,h,0x34222a,5);
   if(x< -12&&z> -65){
     for(let a=0;a<3;a++)bone([x,y+h*.55,z],[x+sin(j+a*2)*1.5,y+h*.87,z+cos(j+a*2)],.12,.012,0x412424,4);
   }else for(let i=0;i<4;i++)cone(x,y+(.28+i*.14)*h,z,h*(.28-i*.045),.06,h*.43,i%2?0x244639:0x183933,6);
 }
 for(const [x,z] of [[-4,-37],[5,-41],[-35,-55],[23,-85],[-28,-88],[-6,-116]])maple(x,z,.95);
 for(let i=0;i<45;i++){
   const [a,b,c,d]=Post.roads[i%Post.roads.length],u=(i*.618)%1;
   const x=a+u*(c-a)+(i%2?1:-1)*2.64,z=b+u*(d-b);
   if(abs(z+68)>7&&Post.stops.every(o=>hypot(x-o.x,z-o.z)>5.9))lantern(x,z,land(x,z),.78);
 }
 for(let j=0;j<(light?2300:5600);j++){
   const x=rand(-41,41),z=rand(-116,-40);
   if(abs(z+68)<6||abs(x)>Post.width(z)||Post.road(x,z)<1.8)continue;
   const y=land(x,z),h=rand(.15,.51);
   tri([x-.13,y-.08,z],[x+.09,y-.08,z],[x+.18,y+h,z+.06],j%6===0?(x<0?0xe94927:0xeee7ae):0x617246);
 }
}
function span(x){
 for(let i=0;i<32;i++)box(x,2.81,-74.2+i*.4,3.6,.2,.386,i%2?0x854a32:0x663c2b);
 for(const s of [-1,1]){
   const X=x+s*1.77;
   box(X,3.87,-68,.115,.12,12.65,0xb13723);
   for(let j=-3;j<=3;j++)box(X,2.67,-68+2*j,.15,1.33,.16,0x75302a);
 }
}
function postActors(g,t){
 const game=g.game,p=g.p;
 if(p.z> -12)return;
 if(abs(p.z+68)<29){
   if(Post.has(game,3))span(0);
   else for(const s of [-1,1]){
     for(let j=0;j<14;j++)box(0,3+j*.34,-68+s*(6.1-.058*j),3.53,.31,.17,0x683920);
     box(0,3.14,-68+s*6.19,.22,4.45,.11,0xc99556);
   }
   for(let i=0;i<100;i++){
     const x=42-((i*7.9+t*2.7)%84),z=-68+4*sin(i*31.4+i*.8);
     tri([x,-2.39,z],[x+1.6,-2.4,z],[x+.93,-2.36,z+.17],0xb2e6d6);
   }
 }
 if(!Post.has(game,4))box(0,7,-109,4.32,4.2,.6,0x872e24);
 if(hypot(p.x-29,p.z+84)<32){
   for(let i=0;i<18;i++){
     let a=t*.45+i*tau/18;
     const spoke=r=>[33+r*sin(a),9.45+r*cos(a),-85];
     bone(spoke(.18),spoke(3),.09,.075,0x62301f,4);
     bone(spoke(3),[33+3*sin(a+tau/18),9.45+3*cos(a+tau/18),-85],.18,.18,0xc77939,4);
   }
 }
 for(const o of Post.stops){
   if(dist(p,o)>27||game.arena)continue;
   const y=land(o.x,o.z),done=Post.has(game,o.id);
   if(o.id===6){
     for(let n=-2;n<=2;n++){
       if(!n&&done)continue;
       const k=[0x647296,0x384b75,0x519cc6,0xc3422e,0x354477][n+2];
       const cloth=(i,u)=>[o.x+n*.57+u+.009*i*sin(t*2+n),y+2.3-i*(n===1?.094:.15),
         o.z-.22+.026*i*sin(t*1.6+i*.48+n+u)];
       for(let i=0;i<10;i++){
         const w=n===1?.065:.22;
         quad(cloth(i,-w),cloth(i,w),cloth(i+1,w),cloth(i+1,-w),i===8?0xe2c583:k);
       }
     }
   }
   if(o.id===7&&done)cone(o.x,y+.24,o.z+.32,.13,.075,.109,0xe49d52,6);
   if(o.id===1||o.id===4){
     if(!done){
       const b=Post.duels[o.id];
       actor({...b,x:o.x,z:o.z,angle:facing(o,p),walk:0,swing:0,wind:0,turn:0,sheathe:1},t,false,null,{floor:y});
     }else lantern(o.x+1.85,o.z,y,1.05);
   }
   const top=y+(o.id===5?3.7:2.63)+.115*sin(t*2+o.id);
   const k=done?0x8bf1e4:0xffbf58;
   cone(o.x,top,o.z,.148,.003,.27,k,4);
   cone(o.x,top-.27,o.z,.003,.148,.27,k,4);
   if(game.waypoint===o||game.target()===o)for(let j=0;j<9;j++){
     let a=t*.69+j*2.4,X=o.x+.49*sin(a),Z=o.z+.49*cos(a),Y=y+.42+(t*.56+j*.39)%2;
     tri([X,Y,Z],[X+.057,Y+.1,Z],[X-.05,Y+.1,Z+.04],k);
   }
 }
 if(p.z< -32)for(let i=0;i<43;i++){
   const x=p.x-8+(i*5.13+sin(t+i)*.91+86)%16,z=p.z-8+(i*7.11)%16;
   const y=land(x,z)+5-(t*.73+i*2.41)%5;
   tri([x-.076,y,z],[x+.068,y+.025,z],[x,y+.113,z+.073],game.post.ending===2?gold:p.z< -105?0xe9ffff:0xeeb68d);
 }
}

// Render Cloudbreak separately so the valley never pays for the five new islands.
function ridgeScene(light){
 seed=907;const fixed=batch=staticBatch=new Batch(260000);
 const path=(x,z,i)=>i<3?min(abs(x-(i===1?12*ease((-z-216)/24):i===2?12*(1-ease((-z-287)/20)):0)),
   i===0&&x<0?abs(z+178):i===1&&x>3?abs(z+226):100):min(abs(z+(i===3?178:226)),abs(abs(x)-71));
 for(const [i,[l,r,a,b,y,c]] of Ridge.lands.entries()){
   material=1;
   const step=light?2:1;
   for(let x=l;x<r;x+=step)for(let z=a;z<b;z+=step){
     const X=min(r,x+step),Z=min(b,z+step),d=path(x+.5,z+.5,i);
     const p=(x,z)=>[x,land(x,z),z];
     quad(p(x,z),p(X,z),p(X,Z),p(x,Z),shade(mix(c,0xad8060,clamp((2.36-d)*.86)),rand(.91,1.07)));
   }
   material=0;
   for(const [A,B,C,D] of [[l,a,r,a],[r,a,r,b],[r,b,l,b],[l,b,l,a]]){
     const n=Math.ceil(hypot(A-C,B-D)/2);
     const top=k=>[A+(C-A)*k/n,land(A+(C-A)*k/n,B+(D-B)*k/n),B+(D-B)*k/n];
     for(let j=0;j<n;j++){
       const u=top(j),v=top(j+1);
       quad(u,v,[v[0],-7,v[2]],[u[0],-7,u[2]],shade(0x41475c,rand(.63,1)));
       cone(u[0],-8,u[2],rand(.6,1.2),rand(.3,.9),u[1]+7.7,shade(0x48526a,rand(.74,1)),5);
     }
   }
   for(let j=0;j<(i<3?105:12);j++){
     const x=rand(l+1,r-1),z=rand(a+1,b-1);
     if(path(x,z,i)<4||Ridge.stops.some(o=>hypot(x-o.x,z-o.z)<8)||Ridge.guards.some(o=>hypot(x-o.x,z-o.z)<7))continue;
     if(i<3&&abs(x)<8&&abs(z+215)<7)continue;
     if(j%6===0)maple(x,z,rand(.74,1.32),i!==1);
     else place(x,land(x,z)-.13,z,()=>tree(0,0,rand(1,2.78),false));
   }
 }
 for(const [x,z] of Ridge.towers)pagoda(x,z);
 for(const o of Ridge.stops){
   const {x,z,id}=o,y=land(x,z);
   if(id!==1&&id!==2)place(x,y,z-1,()=>gate(0));
   if(id===3||id===4)place(x,y,z,()=>bell(0,0));
   if(id===1||id===2){
     for(const j of [-1,1])for(let n=-2;n<=2;n++){
       const X=x+j*6,Z=z+n*2.7;
       box(X,y,Z,.11,4.5,.11,ink);
       if(id===1){
         box(X,y+1,Z,.11,3.15,1.21,n%2?0x146d71:0xb63c2b);
         for(let a=0;a<3;a++)box(X,y+1.3+a*.16,Z,.14,.05,1.21,0xf7d7a1);
       }else{
         bone([X,y+4.5,Z],[X-j*.9,y+4.5,Z],.064,.073,ink);
         cone(X-j*.85,y+3.1,Z,.36,.17,1.4,0xe4ae59);
       }
       lantern(X-j*.52,Z,y,.93);
     }
   }
   if(id!==1&&id!==2)for(const j of [-1,1])lantern(x+2*j,z+.45,y,1);
   if(id===0||id===5){
     for(let j=0;j<9;j++){
       const x0=x-3.9+j*.97;
       bone([x0,y+2.66,z-1],[x0+.38,y+2.21,z-1],.016,.015,gold,4);
       box(x0+.38,y+1.85,z-1,.22,.47,.028,j%2?0xf1ca93:0xc24729,.16*j);
     }
   }
   if(id===3){
     for(let j of [-1,1])for(let a=0;a<7;a++){
       box(x+3.6*j,y+.34*a,z,1.9,.09,.83,0x522425);
       for(let n=0;n<9;n++)box(x+j*(2.85+.18*n),y+.34*a+.09,z,.13,.23,.55,[0xc69265,0x315555,0xb04635][(a+n)%3]);
     }
   }
 }
 for(const o of Ridge.rings){
   const y=land(o.x,o.z);
   const side=o.i<2?1:0,dx=side*1.6,dz=(1-side)*1.6;
   for(const s of [-1,1]){
     const x=o.x+s*dx,z=o.z+s*dz;
     box(x,y,z,.23,4.62,.23,0x9d3421);
     lantern(x,z,y+2.72,.88);
   }
   bone([o.x-dx*1.26,y+4.6,o.z-dz*1.26],[o.x+dx*1.26,y+4.6,o.z+dz*1.26],.14,.14,ink);
   const rim=a=>[o.x+dx*.29*sin(a),y+4+.47*cos(a),o.z+dz*.29*sin(a)];
   for(let i=0;i<16;i++)bone(rim(i*tau/16),rim((i+1)*tau/16),.082,.082,0xffc158,5);
   for(let i=0;i<4;i++)box(o.x,y+.026,o.z+(i-1.5)*.51,2.55,.05,.47,0x835338);
 }
 // Chipped basalt shoulders, with broad streams spilling into the valley.
 for(const z of [-213,-284]){
   for(let i=0;i<85;i++){
     const x=rand(-47,47),h=land(x,z);
     if(abs(x+9)<3.5||abs(x-23)<3.5||abs(x-(z===-213?0:12))<3)continue;
     cone(x,-6,z+rand(.3,2.4),rand(1.2,3.5),rand(.43,1.9),h+rand(1.57,5.57),shade(0x34465a,rand(.74,1.22)),5);
     if(i%3===0)place(x,h-.57,z,()=>tree(0,0,rand(.56,1.96),false));
   }
   for(const x of [-9,23])for(let i=-4;i<=4;i++){
     const X=x+i*.42,Y=land(X,z),Z=z+2.9+.1*cos(i);
     quad([X,Y,z],[X+.45,Y,z],[X+.46,Y-.75,Z],[X,Y-.75,Z],0x9ecbd2);
     quad([X,Y-.75,Z],[X+.46,Y-.75,Z],[X+.66,-5,Z+1],[X,-5,Z+1],shade(0x689eaf,rand(.93,1.21)));
   }
 }
 for(let i=0;i<95;i++){
   const x=rand(-86,86),z=pick([-206,-276])+rand(-4,4);
   cone(x,-5,z,rand(2,6),.28,rand(1.7,5),0x8595a5,7);
 }
 const meadow=batch=new Batch(165000);
 for(let j=0;j<(light?12500:54000);j++){
   const x=rand(-47,47),z=rand(-329,-146),i=Ridge.tile(x,z);
   if(i<0||path(x,z,i)<1.95)continue;
   const y=land(x,z),h=rand(.09,.46),c=i===2?0xd6dada:i===1?0x82afa4:0xc8ac6f;
   meadow.add(x-.05,y-.05,z,0x254443,2);meadow.add(x+.05,y-.05,z,0x314b42,2);
   meadow.add(x+.11,y+h,z,c,2,h);
 }
 return {fixed,meadow,water:new Batch(3),lights:pointsOfLight};
}
function ridgeActors(g,t){
 const {game,p}=g;
 for(const z of [-213,-284])if(abs(p.z-z)<34)for(const x of [-9,23]){
   const y=land(x,z);
   for(let j=0;j<44;j++){
     const d=(t*7+j*2.3)%(y+3),X=x+1.59*sin(j*1.98),Z=z+3.1+d/(y+4);
     tri([X,y-1-d,Z],[X+.13,y-1.3-d,Z],[X+.075,y-1.93-d,Z+.04],0xb8dfed);
   }
 }
 if(abs(p.x)>55)for(let i=0;i<32;i++){
   const o=Ridge.stops[p.x<0?4:5],a=i*2.4+t*.62,x=o.x+sin(a)*(1.5+i%4),z=o.z+cos(a)*(1.5+i%4);
   const y=land(x,z)+1.7+.8*sin(t*1.24+i),flap=sin(t*9+i)*.092;
   for(let side of [-1,1])tri([x,y,z],[x+side*.108,y+flap,z-.05],[x+side*.063,y+flap,z+.095],0xffebba);
 }
 if(game.line){
   const r=game.line,from=g.hand||[p.x,p.y+1.4,p.z];
   const cast=ease((r.t-.025)/.135),release=ease((r.u-.63)/.2),length=cast*(1-release);
   if(length>.002){
     const end=lerp3(from,r.pin,length),slack=(1-ease(r.u/.12))*.67+.046+.51*release;
     const point=n=>{
       const q=lerp3(from,end,n);
       q[1]-=sin(n*PI)*slack*length;return q;
     };
     for(let i=0;i<12;i++)bone(point(i/12),point((i+1)/12),.028,.028,0xf9c476,4);
     const axis=norm3(sub3(end,from)),side=[cos(r.aim),0,-sin(r.aim)];
     const claw=(a,b)=>add3(end,add3(mul3(axis,a),mul3(side,b)));
     for(const j of [-1,1]){
       const tip=claw(.075,j*.145);
       bone(claw(-.18,0),tip,.046,.034,0xffde99,5);
       bone(tip,claw(-.055,j*.17),.036,.004,0xfff4dc,5);
     }
     const flash=sin(PI*clamp((r.t-.16)/.14));
     if(flash>0)for(const j of [-1,1])
       bone(end,claw(-.42*flash,j*.45*flash),.062,.003,0xfff7cb,4);
   }
 }
 for(const o of Ridge.rings){
   if(dist(p,o)>32)continue;
   const y=land(o.x,o.z)+4;
   const k=Ridge.has(game,o.key)?0x83ffe5:0xf29255;
   for(let j=0;j<3;j++){
     const a=t*2.3+j*2.094;
     cone(o.x+sin(a)*.28,y+cos(a)*.28,o.z,.056,.003,.18,k,5);
   }
 }
 if(game.arena)return;
 const k=game.execution,age=game.fallen?t-game.fallen.at:Infinity;
 const fading=age>=0&&age<.48&&dist(game.fallen.p,p)<7;
 const q=k?.p||(fading?game.fallen.p:Ridge.patrol(game));
 if(q){
   const clock=k?k.t:fading?1+age:0,hit=ease((clock-.34)/.115),knee=ease((clock-.45)/.22);
   const fall=ease((clock-.59)/.36),stagger=hit*(1-knee),fade=ease((clock-1)/.48);
   const y=land(q.x,q.z),saved=target;
   // Dissolve upwards into the same paper flecks as the ridge wind.
   if(fade)target={...saved,triangle(a,b,c,color){
     if((a[1]+b[1]+c[1])/3>y+1.4*fade)collect(a,b,c,color);
   }};
   try{
     actor({...q,kind:'ronin',color:0x805372,walk:t*4,gait:1-ease(clock/.2),sheathe:1,wind:0,swing:0},t,false,null,
       {floor:y,groundAt:land,drop:.08*stagger+.45*knee+.14*fall,bend:.08-.19*stagger+.45*knee+.54*fall,
        yaw:-.31*hit+.4*fall,drive:.09*stagger,collapse:knee,
        feet:knee?{1:[.126+.21*knee,0],'-1':[-.126-.2*knee,0]}:undefined});
   }finally{target=saved}
   if(fade)for(let i=0;i<19;i++){
     const a=i*2.4+fade,x=q.x+(.16+fade*.63)*sin(a),z=q.z+(.16+fade*.63)*cos(a);
     const h=y+fade*(1.2+i%5*.27),s=.065*sin(PI*fade);
     tri([x-s,h,z],[x+s,h+s,z+s],[x,h+s*2,z-s],i%3?0xffdb94:0x86eadb);
   }
   if(!k&&!fading){
     const y=land(q.x,q.z)+2.43;
     cone(q.x,y,q.z,.145,0,.26,q.behind?0x6bfde0:game.alarm?0xff4325:0xffbc63);
     const ray=a=>[q.x+sin(a)*4,y-2.36,q.z+cos(a)*4];
     if(game.life.stealth||game.alarm)for(let i=-8;i<8;i++)
       bone(ray(q.angle+i*.13),ray(q.angle+(i+1)*.13),.025,.025,0xe5a058,4);
   }
 }
 for(const o of Ridge.stops){
   if(dist(o,p)>34)continue;
   const {x,z,id}=o,y=land(x,z),done=Ridge.has(game,id);
   if(Ridge.duels[id]&&!done)
     actor({...Ridge.duels[id],x,z,angle:facing(o,p),walk:0,wind:0,swing:0,sheathe:1},t,false,null,{floor:y});
   const Y=y+2.57+.21*sin(t*1.42+x),X=x+.41*cos(t*.71+z);
   const P=[X,Y,z],tone=done?0x72e3d2:0xffbe5a;
   tri([X-.41,Y,z], [X,Y+.47,z], [X,Y-.53,z],tone);
   tri([X+.41,Y,z], [X,Y+.47,z], [X,Y-.53,z],done?0xe1fffc:0xb72d1b);
   if([0,5].includes(id))bone([x,y,z],P,.018,.018,0xf9d39e,4);
   for(let j=0;j<6;j++)box(X+.08*sin(t*4+j*.7),Y-.61-j*.115,z,.066,.13,.04,tone);
 }
}

function districtScene(light=false){
 seed=4186;const fixed=staticBatch=batch=new Batch(390000),lights=pointsOfLight;
 material=1;
 const grid=light?.84:.54;
 const count=light?48:75;
 const north=-Math.ceil(27/grid);
 for(let i=-count;i<count;i++)for(let j=north;j<count;j++){
  let x=i*grid,z=j*grid,h=land(x,z);
  const p=(a,b)=>[a,land(a,b),b],k=mix(0x344e28,0x98845f,clamp((1.25-path(x,z))*3));
  const tint=shade(h<.12?0x544e41:k,rand(.91,1.09));
  const emitGround=([X,Y,Z])=>{
    const crest=clamp((Y-.25*(land(X-grid,Z)+land(X+grid,Z)+land(X,Z-grid)+land(X,Z+grid)))*8);
    batch.add(X,Y,Z,tint,1,crest);
  };
  const A=[x,h,z],B=p(x+grid,z),C=p(x+grid,z+grid),D=p(x,z+grid);
  for(const v of [A,B,C,A,C,D])emitGround(v);
 }
 material=0;
 material=8; // Solid landmarks never use the screen-door reveal.
 for(const [x,z] of Reed.gates)place(x,land(x,z),z,()=>gate(0));
 for(let b of bells)place(b.x,roof(b.x,b.z)>0?4.8:land(b.x,b.z),b.z,()=>bell(0,0));
 material=0;
 houses.forEach(([x,z])=>building(x,z));
 for(let i=0;i<14;i++)box(11,.5,9.41-i*.38,2.68,.33+(i+1)*.216,.395,i%2?0x694331:0x78503a);
 pagoda(8.7,-24.8);
 // Sun-side cedars at the gate and a shaded walk to the grove.
 for(let i=0;i<18;i++){
   const z=22-i*1.68,x=i<8?4.2+sin(i)*1.18:-16+(i%2?3.05:-3.25)+.7*sin(i);
   const y=land(x,z),h=5.6+1.13*sin(8*i);
   if(y<.4)continue;
   cone(x,y,z,.21,.105,h,0x51382d,6);
   for(let j=0;j<4;j++)cone(x,y+h*(.33+.145*j),z,1.52-j*.24,.027,2.22,0x264739,8);
 }
 for(let i=0;i<(light?108:170);i++){
  let a=i*2.3999,r=rand(28.5,40),x=r*cos(a),z=r*sin(a),y=land(x,z)-.45,s=rand(2.4,7.9);
  if(z< -23&&abs(x)<8)continue;
  cone(x,y-.22,z,.34,.16,s,0x25222b,5);
  for(let j=0;j<5;j++)cone(x,y+s*(.26+.183*j),z,s*(.37-.046*j),.08,s*.54,0x213c34,7);
 }
 for(let [x,z,s] of [[-4.8,6.3,1.18],[6.8,5.4,.94],[-7,-15,1.4],[5,-18,1],[-5,17,1.4],[7,18,1.47],[15,11,.8],[-12,12,1.1],[17,-15,1.4],[-18,-17,1.4],[27,3,1.5],[-20,6,1]])maple(x,z,s);
 for(let i=0;i<160;i++){
  let a=rnd()*tau,x=cos(a)*12.51,z=sin(a)*10.2-6;
  if(abs(x)>1.86)rock(x,land(x,z)-.18,z,rand(.22,.88),pick([0x514e51,0x444442,0x71645a]));
 }
 material=8;
 for(const [x,z] of Reed.lanterns)lantern(x,z,land(x,z),1.13);
 material=0;
 for(let j=0;j<(light?410:1200);j++){
  let x=rand(-24,25),z=rand(-23,25),h=land(x,z);
  if(path(x,z)<1.18&&h>.2)rock(x,h-.028,z,rand(.024,.092),pick([0x69645a,0xc19a6c,0x655550]));
 }
 postalRoad(north*grid,light);
 // Wind-weighted meadow blades, reed heads and spider lilies.
 const meadow=batch=new Batch(610000);
 for(let i=0;i<(light?102000:186000);i++){
  let x=rand(-29,29),z=rand(-29,29),h=land(x,z),d=Reed.path(x,z);
  if(hypot(x-1,z+7)<1.9||h<-.13||d<rand(.65,1.42)||x>8&&z>-9&&z<5||x*x+z*z>865)continue;
  let l=rand(.14,.57)*(.93+.32*sin(1.4*x+sin(z*2))+.25*cos(2*z+x*.55)),w=rand(.016,.043),a=rnd()*tau;
  if(h<.19)l*=1.7;
  let k=shade(mix(0x51722c,0xb6b64d,.48+.42*sin(x*.8+sin(z))),rand(.79,1.27));
  const dx=w*cos(a),dz=w*sin(a),tx=x+rand(-.12,.19),tz=z+rand(-.18,.19);
  meadow.add(x-dx,h-.055,z-dz,shade(k,.34),2);meadow.add(x+dx,h-.055,z+dz,shade(k,.47),2);
  meadow.add(tx,h+l,tz,shade(k,1.26),2,l);
  if(l>.38&&rnd()<.19){
   let c=sin(x*1.7+z*.57)>.85?0xfc4325:0xffedbd;
   meadow.add(tx-.018,h+l-.014,tz,shade(c,.84),2,l);meadow.add(tx+.018,h+l,tz+.03,c,2,l);
   meadow.add(tx+.03,h+l+.19,tz-.04,c,2,l+.19);
  }
 }
 const water=batch=new Batch();
 material=4;quad([-16,0,-19],[16,0,-19],[16,0,7],[-16,0,7],0x245462);material=0;
 return {fixed,meadow,water,lights};
}

// Render the existing campaign by its real landmark coordinates. The same
// world functions emit meshes here and pixels for the original atlas.
function mainland(light){
 seed=502;
 const fixed=batch=staticBatch=new Batch(360000);
 material=1;
 for(let x=-50;x<50;x++)for(let z=-80;z<19;z++){
   let road=fords.some(u=>abs(x+.5-u)<2)||[2,-20,-32,-47,-60].includes(z);
   const y=crossing(z+.5)?-.13:0;
   quad([x,y,z],[x+1,y,z],[x+1,y,z+1],[x,y,z+1],shade(road?0x716351:z<-56?0x657479:0x38502c,rand(.91,1.08)));
 }
 material=0;
 for(let z of [-3.5,-33,-59])gate(z);
 for(let b of shrines)place(b.x,0,b.z,()=>bell(0,0));
 for(let x of fords){
   for(let z of bridges)place(x,0,z,()=>bridge(z,0));
   for(let z of [4,-7,-20,-32,-47,-58,-65])for(let j of [-1,1])lantern(x+j*2.96,z,0,.96);
 }
 for(let a of springs){
   cone(a.x,0,a.z,1.36,1.36,.06,0x4aa8a3,18);
   for(let i=0;i<12;i++)rock(a.x+1.53*cos(i*.52),0,a.z+1.53*sin(i*.52),.36,0x6d6971);
 }
 box(dojo.x,0,dojo.z,.22,2,.22,0xd49663);
 box(dojo.x,1.3,dojo.z,1.1,.12,.13,0xe06738);
 places();
 for(let [x,z] of woods)maple(x,z,rand(.82,1.15),z>-56);
 for(let i=0;i<(light?22:43);i++)bamboo(pick([-11,12,24])+rand(-1,1),rand(-47,-32));
 for(let [x,z] of [[-21,-74],[12,-74],[-24,-47],[23,-17]])pagoda(x,z);
 for(let x=-48;x<50;x+=2.7)for(let z of [-76,14])tree(x,z,rand(1,2.1),false);
 for(let z=-76;z<16;z+=2.7)for(let x of [-46,46])tree(x,z,rand(1.5,2.7),false);
 const meadow=batch=new Batch(410000);
 for(let j=0;j<(light?87000:182000);j++){
   const x=rand(-43,43),z=rand(-74,10);
   if(x>1.8&&x<11.2&&z>-9.2&&z<.52||crossing(z)||fords.some(f=>abs(x-f)<1.9)||shrines.some(b=>abs(x-b.x)<5&&z>b.z&&z<b.z+10))continue;
   let c=shade(z<-55?0x7d978d:0x89a94a,rand(.68,1.24)),l=rand(.14,.52);
   meadow.add(x-.03,-.021,z,shade(c,.39),2);
   meadow.add(x+.03,-.021,z+.053,shade(c,.55),2);
   meadow.add(x+.084,l,z+.04,c,2,l);
 }
 const water=batch=new Batch();
 material=4;
 for(let z of bridges)quad([-50,0,z-4],[50,0,z-4],[50,0,z+4],[-50,0,z+4],0x245462);
 return {fixed,meadow,water,lights:pointsOfLight};
}
// Both halves share an oblique cut plane. Rotate the released section
// around its base, then drop the broken end and let it settle on the slope.
function canes(game,p){
 const time=game.time;
 for(const b of game.canes||[]){
  const d2=(p.x-b.x)**2+(p.z-b.z)**2;
  if(d2>36*36)continue;
  const {x,y,z,h,r,cut}=b;
  const age=cut?time-cut.t:0;
  const green=shade(0x538442,.92+.21*sin(17*x));
  if(d2>13*13&&!cut){
    cone(x,y,z,r,r*.72,h,green,5);
    tri([x,y+h-1,z],[x+.13,y+h,z],[x+1.28,y+h+.41,z],0x517b34);
    continue;
  }
  const dx=cut?sin(cut.a):0,dz=cut?cos(cut.a):1;
  const fall=cut?.fall||1,phase=min(1,age/fall),after=max(0,age-fall);
  const bounce=abs(sin(after*16))*Math.exp(-after*6);
  const rotate=PI*.5*(.19*phase+.81*phase*phase)-.116*bounce;
  const shift=cut?cut.kick*(1-Math.exp(-age*4))+.13*(1-Math.exp(-after*5)):0;
  const drop=cut?(cut.y-r)*phase**2-.078*bounce:0;
  const co=cos(rotate),si=sin(rotate);
  function point(u,v,w,loose){
    if(!loose)return [x+u,y+v,z+w];
    const along=u*dx+w*dz,span=v-cut.y;
    const offset=shift+span*si+along*(co-1);
    const X=x+u+offset*dx,Z=z+w+offset*dz;
    return [X,max(land(X,Z)+.013,y+cut.y-drop+span*co-along*si),Z];
  }
  function tube(lo,hi,loose){
    let prev,tip,inner;
    const wall=loose?lo:hi,centre=point(0,wall,0,loose);
    for(let i=0;i<=7;i++){
      const a=i*tau/7,u=cos(a)*r,w=sin(a)*r,slope=cut?.53*(u*cut.normal[0]+w*cut.normal[1]):0;
      const A=point(u,lo+(loose?slope:0),w,loose);
      const B=point(u,hi+(loose?0:slope),w,loose);
      const hole=point(u*.67,wall+slope*.67,w*.67,loose);
      if(i){
        quad(prev,A,B,tip,shade(green,.97+.32*sin(a)));
        if(cut){
          quad(loose?prev:tip,loose?A:B,hole,inner,0xffe397);
          tri(inner,hole,centre,0x453923);
        }
      }
      prev=A;tip=B;inner=hole;
    }
    for(let j=.46;j<hi-.08;j+=.69)if(j>lo+.08)
      bone(point(0,j,0,loose),point(0,j+.037,0,loose),r*1.09,r*1.09,0xabc16b,5);
    if(hi===h)for(let j=0;j<13;j++){
      const a=j*2.4+x,k=h-.32-(j%3)*.46,s=.88+.37*cos(j+x);
      const A=point(0,k,0,loose),B=point(s*cos(a),k+.45,s*sin(a),loose);
      const C=point(s*.53*cos(a),k+.43+.046*sin(time*3+a),s*.53*sin(a),loose);
      tri(A,C,B,j%3?0x5b913b:0x8eae42);
    }
  }
  tube(-.03,cut?cut.y:h,false);
  if(cut&&age<8)tube(cut.y,h-(h-cut.y)*ease((age-6)/2),true);
 }
}

function actors(g,dynamic){
 batch=dynamic;batch.n=0;let t=g.time;
 material=5;
 let p=g.p;
 const game=g.game;
 actor(p,t,game.listening,g.touch,{line:game.line,view:g,travel:district,floor:p.y,swim:p.swim,
   groundAt:House.inside(game)?(x,z)=>House.level(game,x,z)+.076:district?(x,z)=>max(g.sky===2?.02:-50,Reed.floorAt(x,z),p.y>3.35?Reed.roof(x,z):-50):undefined,
   landing:p.landing||0,air:district&&!g.e&&p.ground===false?clamp((p.y-max(Reed.floorAt(p.x,p.z),Reed.roof(p.x,p.z)))/.54):undefined,...Ridge.heroPose(game)});
 if(g.e){
  let pose={measure:{},floor:g.e.y,groundAt:district?Reed.land:undefined};
  actor(g.e,t,false,g.touch,pose);g.tip=pose.measure.tip;
 }
 if(!district){
   livingModels(game,t,p,1500,1100);
   for(let [i,c] of charms.entries())if(!game.owned.includes(i)){
    cone(c.x,.3,c.z,.01,.18,.26,0xffcb50);
    cone(c.x,.56,c.z,.18,.01,.26,0xffff8a);
   }
   for(let i of game.cleared){let b=shrines[i];cone(b.x,3.14,b.z,.22,0,.54,0x83f9dc)}
 }else{
   material=0;if(ridge)ridgeActors(g,t);else{material=8;canes(game,p);material=0;postActors(g,t)}
   const f=game.life.fox;
   wildModels(game,t,o=>dist(p,o)<17);
   material=5;
   if(!game.line&&!game.arena&&(g.sky===2||land(f.x,f.z)>.05)&&dist(f,p)<8)spiritFox(game,t);
 }
 material=6;
 function arc(x,z,r,a,b,k,width=.045){
   const pt=(a,d)=>[x+sin(a)*d,land(x+sin(a)*d,z+cos(a)*d)+.068,z+cos(a)*d];
   for(let i=0;i<40;i++){
     const u=a+(b-a)*i/40,v=u+(b-a)/40;
     quad(pt(u,r),pt(v,r),pt(v,r-width),pt(u,r-width),k);
   }
 }
 let e=g.e;
 for(const body of e?[p,e]:[p]){
   if(body.lift||body.landWeight)arc(body.x,body.z,.32+.23*(body.lift||0)+.38*(body.landWeight||0),0,tau,body===p?0x97c6c5:0xd89758,.024);
 }
 if(e?.wind){
   const tone=['tackle','quake'].includes(e.move)?0xeb4430:e.wind<=guardWindow(game)?0x73fff4:0xfcbd52;
   arc(e.x,e.z,e.reach,e.angle-e.arc,e.angle+e.arc,tone);
   arc(e.x,e.z,e.reach*(1-e.wind/e.duration),e.angle-e.arc,e.angle+e.arc,tone,.026);
 }
 for(const z of game.life.zones)arc(z.x,z.z,z.radius,0,tau,0xff4e30,.094);
 if(game.life.sense&&!game.arena)for(let o of audible(game)){
   arc(o.x,o.z,.4+game.life.pulse,0,tau,0x84fefc);
   cone(o.x,land(o.x,o.z)+.5,o.z,.04,.009,2.3,0x84fefc);
 }
 if(!district&&game.waypoint)arc(game.waypoint.x,game.waypoint.z,.95,0,tau,gold);
 // Marks follow the foot that touched down. Snow keeps them longer.
 material=7;
 for(let b of g.tracks){
   let r=t-b.t;
   if(r>(g.sky===2?9:3)||b.ice||b.indoor)continue;
   let k=g.sky===2?0x9ca7bc:0x574837;
   const pt=(u,v)=>{let x=b.x+cos(b.a)*u+sin(b.a)*v,z=b.z+cos(b.a)*v-sin(b.a)*u;
    return [x,max(land(x,z),g.sky===2?.013:-5)+.024,z]};
   quad(pt(-.062,-.095),pt(.062,-.095),pt(.078,.164),pt(-.078,.164),k);
 }
 for(let a of [p,g.e]){
   if(!a||a===g.e&&g.won&&!g.duel||a.y<0||!g.duel&&a!==p||a.y-land(a.x,a.z)>.2)continue;
   const point=h=>{let x=a.x+.35*sin(h),z=a.z+.24*cos(h);return [x,game.district?max(land(x,z),g.sky===2?.02:-3)+.023:land(x,z)+House.level(game,x,z)+.068,z]};
   for(let j=0;j<12;j++)tri(point(j*PI/6),point((j+1)*PI/6),[a.x,a.y+.008,a.z],0x3c362f)
 }
 material=5;
 if(district)for(let i=0;i<19&&g.sky!==2;i++){
  let a=i*2.4+t*(.23+.057*(i%4)),r=3.65+i%5*.82;
  let x=1.17*cos(a)*r,z=-6+r*sin(a),y=-.138+.056*sin(i+t*3);
  if(land(x,z)>-.34)continue;
  let A=[x,y,z],B=[x-.31*sin(a),y,z+.31*cos(a)],C=[x+.31*sin(a),y,z-.31*cos(a)];
  bone(A,B,.112,.059,i%3===0?0xffae1d:0xfff1da,5);
  bone(A,C,.107,.025,i%3===2?0xfff7ea:0xff4717,5);
  let tail=add3(C,[.16*sin(a)+.074*sin(t*9+i),0,-.16*cos(a)]);
  tri(C,add3(tail,[.11,0,.065]),add3(tail,[-.11,0,-.065]),0xf9cb97);
 }
 material=6;
 for(let b of g.sparks){
  let dt=t-b.t,A=[b.x+b.vx*dt,b.y+b.vy*dt-7*dt*dt,b.z+b.vz*dt];
  if(b.kind==='blood'||b.kind==='chip'){
   if(A[1]<land(A[0],A[2]))continue;
   const w=b.kind==='chip'?.035:.046;
   tri(A,add3(A,[w,-w,w]),add3(A,[-b.vx*.04,-b.vy*.053,-b.vz*.04]),b.kind==='chip'?0xffdc8b:0x9c1425);
   continue;
  }
  if(A[1]<land(A[0],A[2]))continue;
  const fade=clamp(1-dt/.57),r=.032*fade,tail=.044*fade;
  const B=add3(A,[-b.vx*tail,-(b.vy-14*dt)*tail,-b.vz*tail]);
  const hot=dt<.155?0xfff6bc:dt<.31?0xffb554:0xe96627;
  tri(A,add3(A,[r,r,r]),B,hot);
  if(dt<.19){
   tri(A,add3(A,[-r,r,-r]),B,0xffc457);
   if(b.kind==='parry'||b.kind==='steel'){
    const s=r*(1.6+.7*cos(b.vx*5+dt*49));
    tri(add3(A,[0,s*2,0]),add3(A,[s*.36,0,s*.36]),add3(A,[0,-s*2,0]),0xffffee);
    tri(add3(A,[s,0,-s]),add3(A,[0,s*.38,0]),add3(A,[-s,0,s]),0xffec92);
   }
  }
 }
 if(district)for(let [i,b] of bells.entries())if(g.bits&(1<<i)){
  let y=(i===2?4.8:land(b.x,b.z))+3.35;
  for(let k=0;k<15;k++){
   let a=2.4*k+t*.61,Y=y+(k*.35+t*.36)%1.54;
   let x=b.x+.41*cos(a),z=b.z+.42*sin(a);
   tri([x-.025,Y,z],[x+.025,Y,z],[x,Y+.09,z+.04],0xffcb63);
  }
 }
 material=0;
}
return {land,scenery:light=>capture(()=>ridge?ridgeScene(light):district?districtScene(light):mainland(light)),actors:(g,d)=>capture(()=>actors(g,d))};
}
