// Reed Moon is a campaign district. The gate changes coordinates, never the save slot.
const Reed=(()=>{
function land(x,z){
 if(z< -135)return Ridge.ground(x,z);
 if(z<=-32)return Post.deck(x,z)?3:Post.ground(x,z);
 if(z>=-26)return lake(x,z);
 const blend=ease((-z-26)/6);
 return lake(x,z)*(1-blend)+Post.ground(x,z)*blend;
}
function lake(x,z){
 const radius=hypot(x/1.23,z+6)+.44*sin(.9*x+.2*z)+.27*cos(z*1.55);
 const shore=clamp((radius-10)*.41,-2.35,.83);
 const hills=ease((radius-12)/13)*(.92+.7*cos(.32*x)+.6*sin(z*.47)+.35*sin(.4*x+z*.6));
 const inland=ease((hypot(x,z)-23)/14)*(3.3+2*cos(x*.28-z*.26));
 const bank=1.4*(1-ease(abs(path(x,z)-2.54)/1.52))*ease((z-11)/2)*ease((22-z)/2);
 return bank+max(.76-max(0,hypot(x-1,z+7)-2.1)*.72,shore+hills*(1-ease((x-6)/3)*ease((z+12)/4))*(1-ease((-z-14)/3)*ease((7-abs(x))/2))+inland);
}
function path(x,z){
 if(z< -26)return Post.road(x,z);
 return min(z>4?abs(x-.85*sin((z-6)*.48)):50,z>4?abs(z-8-.8*sin(x*.41)):50,
  z<9?abs(x+16+.82*sin(z*.45)):50,z<-15?abs(z+20)-max(0,5-abs(x)):50);
}
const houses=[[11,2],[17,2],[23,2],[11,-4],[17,-4],[23,-4],[12,14],[19,14],[22,9]];
function roof(x,z){
 for(const [a,b] of houses){
  let u=abs(x-a),v=abs(z-b);
  if(u<2.68&&v<2.56)return 3.75+1.04*(1-v/2.56)+.19*(u/2.68)**5;
 }
 return -50;
}
function floorAt(x,z){
 const u=x-11;
 if(abs(u)<=1.34&&z>=4.32&&z<9.6)return max(land(x,z),.83+Math.ceil((9.6-z)/.38)*.216);
 return land(x,z);
}
const bells=[{x:1,z:-7,name:'Koi islet'},{x:-16,z:0,name:'Bamboo grove'},{x:23,z:-4,name:'Tile roofs'}];
const lanterns=[[-2.21,10.15],[3.61,9.85],[-1.7,4.7],[1.7,4.7],[-11,6],[-14,-5],[-17,4],[-13,-11],[8,7],[14,6],[21,6],[3,-21],[-3,-21],[-3,-18],[3,-18]];
const gates=[[0,6],[-1,-25]];
// Shared landmark layout. Vertical spans keep the route under a gate open,
// while the same solid volumes protect the camera and the companion.
let solids,solidGrid;
const caneGrids=new WeakMap(),cellSize=3;
// Index complete horizontal bounds (not just centres). Querying every cell
// touched by the probe keeps the original narrow phase and cut height exact.
function collisionGrid(items,radius){
 const cells=new Map();
 for(const o of items){
  const a=radius(o),b=o.b??a;
  for(let z=floor((o.z-b)/cellSize);z<=floor((o.z+b)/cellSize);z++)
   for(let x=floor((o.x-a)/cellSize);x<=floor((o.x+a)/cellSize);x++){
    const key=x+1000*z;
    let list=cells.get(key);if(!list)cells.set(key,list=[]);
    list.push(o);
   }
 }
 return cells;
}
function localCells(grid,x,z,pad,visit){
 for(let iz=floor((z-pad)/cellSize);iz<=floor((z+pad)/cellSize);iz++)
  for(let ix=floor((x-pad)/cellSize);ix<=floor((x+pad)/cellSize);ix++){
   const list=grid.get(ix+1000*iz);
   if(list)for(const o of list)visit(o);
  }
}
function landmarks(){
 if(solids)return solids;
 solids=[];
 const cylinder=(x,z,y,lo,hi,r)=>solids.push({x,z,lo:y+lo,hi:y+hi,r});
 const box=(x,z,y,lo,hi,a,b)=>solids.push({x,z,lo:y+lo,hi:y+hi,a,b});
 for(const [x,z] of gates){
  const y=land(x,z);
  for(const j of [-1,1]){
   box(x+j*2.25,z,y,0,.26,.395,.42);
   cylinder(x+j*2.25,z,y,.22,4.32,.37);
   cylinder(x+j*2.78,z,y,2.46,3.49,.43);
  }
  box(x,z,y,3.48,4.91,3.25,.36);
 }
 for(const b of bells){
  const {x,z}=b,y=roof(x,z)>0?4.8:land(x,z);
  for(const j of [-1,1]){
   box(x+j*.88,z,y,0,.32,.235,.25);
   box(x+j*.88,z,y,.32,2.37,.155,.18);
   cylinder(x+j*2,z+.1,y,0,1.54,.42);
  }
  cylinder(x,z,y,.95,1.94,.52);
  box(x,z,y,.38,.95,.04,.04);
  box(x,z,y,2.25,3.09,1.64,1.24);
 }
 for(const [x,z] of lanterns)cylinder(x,z,land(x,z),0,2.04,.47);
 solidGrid=collisionGrid(solids,o=>o.r??o.a);
 return solids;
}
function obstruction(g,x,z,low,high,pad){
 if(z< -28||z>29||abs(x)>30)return 0;
 let hit=0;
 landmarks();
 localCells(solidGrid,x,z,pad,o=>{
  if(high<=o.lo||low>=o.hi)return;
  const dx=abs(x-o.x),dz=abs(z-o.z);
  if(o.r!==undefined){
   if(dx<o.r+pad&&dz<o.r+pad)hit=max(hit,o.r+pad-hypot(dx,dz));
  }else{
   if(dx>=o.a+pad||dz>=o.b+pad)return;
   const u=dx-o.a,v=dz-o.b;
   hit=max(hit,pad-hypot(max(u,0),max(v,0))-min(max(u,v),0));
  }
 });
 const canes=g?.canes;
 if(!canes?.length)return hit;
 const probe=b=>{
  const top=b.y+(b.cut?b.cut.y:b.h);
  if(low>=top||high<=b.y)return;
  const r=b.r*1.09+pad,dx=x-b.x,dz=z-b.z;
  if(abs(dx)<r&&abs(dz)<r)hit=max(hit,r-hypot(dx,dz));
 };
 // The generated grove never moves; cutting only shortens a stem.
 // If a caller supplies a changed collection, retain the full-scan path.
 const indexed=caneGrids.get(canes);
 if(indexed?.length===canes.length)localCells(indexed.cells,x,z,pad,probe);
 else for(const b of canes)probe(b);
 return hit;
}
const court={x:0,z:-20};
const warden={x:0,z:-25,name:"Warden’s court",boss:"Warden of the Reeds",kind:"warden",color:0x962d24,
  reed:true,hp:240,moves:['cut','rush','quick','sweep','heavy']};
const gatePoint={x:0,z:11.8,name:'Reed pass'},stairs={x:11,z:10,name:'Roof stairs'};
const ring=(g,i)=>!!(g.reeds.bits&(1<<i));
function goal(g){
 if(Ridge.active(g))return Ridge.target(g);
 if(Post.active(g))return Post.objective(g);
 const p=g.hero;
 const b=g.waypoint||closest(p,bells.filter((_,i)=>!ring(g,i)))||(!g.quiet&&!g.reeds.won?court:gatePoint);
 return b===bells[2]&&p.y<3.14&&dist(p,stairs)>1.6?stairs:b;
}
court.name="Warden’s court";
function nearby(g){
 if(Ridge.active(g))return Ridge.nearby(g);
 if(Post.active(g))return Post.stops.find(o=>dist(g.hero,o)<2.65);
 const p=g.hero;
 for(let [i,b] of bells.entries())
  if(dist(p,b)<2.5&&abs(p.y-(i===2?4.79:land(b.x,b.z)))<1.4)return b;
 if(!g.quiet&&dist(p,court)<5.2)return court;
 if(dist(p,gatePoint)<1.7)return gatePoint;
}
function jump(p){
 if(!p.swim&&!p.stun&&!p.dash)p.jumpBuffer=.135;
}
function move(p,x,z,g){
 const ok=(x,z)=>{
  if(p.z< -135)return Ridge.walkable(x,z);
  if(z< -26){
    const bridge=g&&Post.has(g,3);
    if(x*x+z*z>29**2&&!Post.passable(x,z,bridge))return false;
    if(z< -109&&g&&!Post.has(g,4))return false;
    if(z< -35&&Post.stops.some(b=>!Post.duels[b.id]&&hypot(x-b.x,z-b.z)<.68&&dist(p,b)>=.68))return false;
  }else if(x*x+z*z>29**2)return false;
  let top=roof(x,z);
  if(top>0&&p.y<top-.42&&houses.some(([a,b])=>abs(x-a)<2.24&&abs(z-b)<2.06))return false;
  const overlap=obstruction(g,x,z,p.y+.045,p.y+1.63,.28);
  if(overlap>0&&overlap>=obstruction(g,p.x,p.z,p.y+.045,p.y+1.63,.28)-.00001)return false;
  return floorAt(x,z)<p.y+.36;
 };
 // Sweep even long impulses along the same collision envelope as walking.
 // An invalid legacy position can move outward, never deeper into a solid.
 const n=max(1,Math.ceil(hypot(x-p.x,z-p.z)/.14));
 const dx=(x-p.x)/n,dz=(z-p.z)/n;
 for(let i=0;i<n;i++){
  if(dx&&ok(p.x+dx,p.z))p.x+=dx;else if(dx)p.vx=0;
  if(dz&&ok(p.x,p.z+dz))p.z+=dz;else if(dz)p.vz=0;
 }
}
function vertical(g,dt,emit){
 const p=g.hero,was=p.swim;
 for(const b of g.canes||[]){
   const cut=b.cut;
   if(!cut||cut.grounded||g.time-cut.t<cut.fall)continue;
   cut.grounded=true;
   const reach=(b.h-cut.y)*.7;
   emit('caneLand',b.x+sin(cut.a)*reach,b.z+cos(cut.a)*reach);
 }
 const cue=k=>emit(k,p.x,p.z);
 p.grace=p.ground?.096:max(0,p.grace-dt);
 if(p.jumpBuffer>0&&p.grace&&!was&&!p.dash){
  p.vy=7.38;p.jumpBuffer=p.grace=0;p.ground=false;cue('launch');
 }
 p.jumpBuffer=max(0,p.jumpBuffer-dt);
 let floorY=floorAt(p.x,p.z),tile=roof(p.x,p.z);
 if(p.y>=tile-.38)floorY=max(floorY,tile);
 if(g.reeds.sky===2)floorY=max(.018,floorY);
 const y=max(floorY,-1.14+.038*sin(g.time*3.4));
 p.vy-=18.4*dt;p.y+=p.vy*dt;
 p.ground=p.y<=y||p.ground&&p.vy<0&&p.y<y+.11;
 if(p.ground){
  if(p.vy<-3.5){p.landing=clamp(-p.vy/8);cue('land');cue(y<0?'splash':tile>0?'wood':'foot')}
  p.y=y;p.vy=0;
 }
 p.swim=floorY<-1.08&&p.y<-1.02;
 if(!was&&p.swim)cue('splash');
 p.landing=max(0,p.landing-dt*5);
}
function foot(p,sky){
 if(Post.deck(p.x,p.z))return 'wood';
 if(sky===2&&land(p.x,p.z)<0&&p.y<.1)return 'iceStep';
 return p.y<0?'splash':p.y>3&&roof(p.x,p.z)>0||p.y>land(p.x,p.z)+.03?'wood':sky===2?'snowStep':'foot';
}
// Each trip seeds the same gate and forest. Cuts live only for that visit.
function grove(){
 const stems=[];
 function plant(x,z){
  const i=stems.length;
  stems.push({x,z,y:land(x,z),h:4.7+1.8*sin(i*7.8),r:.089+.017*cos(i*4),cut:null});
 }
 for(const pair of [[-.69,10.48],[.72,10.36],[-1.48,9.8],[1.63,9.45],[-1.3,8.9],[1.74,8.57]])plant(...pair);
 for(let i=0;i<96;i++){
  const x=-24+12*((i*.618034)%1),z=-14+25*((i*.37191)%1);
  if(land(x,z)>.24&&path(x,z)>.86&&x*x+z*z<800)plant(x,z);
 }
 caneGrids.set(stems,{length:stems.length,cells:collisionGrid(stems,b=>b.r*1.09)});
 return stems;
}
function slice(g,emit){
 const p=g.hero,reach=[2.02,2.45,1.66,2.89,1.23][g.life.weapon];
 const side=p.combo===2?-1:1;
 let hits=0;
 for(const b of g.canes){
  const dx=b.x-p.x,dz=b.z-p.z,d=hypot(dx,dz);
  const lateral=dx*cos(p.angle)-dz*sin(p.angle),ahead=dx*sin(p.angle)+dz*cos(p.angle);
  if(b.cut||d>reach+b.r||ahead<.17||abs(lateral)>ahead*1.62)continue;
  if(p.art==='heavy'&&abs(lateral)>.48)continue;
  const y=p.y+1.04-b.y+side*lateral*.29;
  if(y<.17||y>b.h-.3)continue;
  const fall=clamp(.44+.093*(b.h-y)-.013*hypot(p.vx,p.vz),.48,.98);
  b.cut={t:g.time,y,a:p.angle-side*.68+lateral*.2,side,fall,
    normal:[cos(p.angle)*side,-sin(p.angle)*side],kick:.43+.048*hypot(p.vx,p.vz)};
  if(!hits++)emit('split',b.x,b.z,{y});
  else emit('chip',b.x,b.z,{y});
 }
 return hits;
}
function atGate(p){
 Object.assign(p,{x:0,z:11.8,y:land(0,11.8),angle:PI,vy:0,vx:0,vz:0,ground:true,grace:0,jumpBuffer:0,swim:false,landing:0});
}
return {grove,slice,land,path,roof,houses,floorAt,bells,gates,lanterns,obstruction,warden,court,gatePoint,nearby,goal,move,jump,vertical,foot,atGate,ring};
})();
