// Map positions use the same coordinates as collision and navigation.
const mapX=x=>250+x*5.71,mapY=z=>310+(z+31.5)*7.16;
function markFox(g,X,Z){
  const f=game.life.fox;
  if(game.arena)return;
  if(f.lead){
    g.beginPath();g.arc(X(f.lead.x),Z(f.lead.z),12,0,tau);
    g.lineWidth=3;g.strokeStyle='#ffdc84';g.stroke();
  }
  const x=X(f.x),y=Z(f.z);
  g.fillStyle='#ffb56a';g.beginPath();g.moveTo(x-8,y-8);g.lineTo(x,y-4);
  g.lineTo(x+8,y-8);g.lineTo(x+7,y+2);g.lineTo(x,y+9);g.lineTo(x-7,y+2);g.fill();
}
function drawPack(){
  const cv=byId('mapview'),g=cv.getContext('2d'),p=game.hero,goal=game.target();
  const post=Post.active(game),ridge=Ridge.active(game);
  byId('northTrail').hidden=!!game.arena||!!game.life.trial||preview||trainingOnly;
  byId('ridgeTrail').hidden=byId('northTrail').hidden||ridge;
  labelHud('ridgeTrail',game.ridge.bits?'Resume Cloudbreak':'Visit Cloudbreak');
  labelHud('northTrail',post?'Return to Reed Pass':game.post.bits?'Resume The Last Post':'Visit The Last Post');
  labelHud('closepack',ridge?'Back to Cloudbreak':post?'Back to the trail':game.district?'Back to Reed Moon':'Back to the valley');
  if(ridge)drawRidgeMap(g,p,goal);
  else if(post)drawPostMap(g,p,goal);
  else if(game.district)drawReedMap(g,p,goal);
  else{
  g.fillStyle='#132e35';g.fillRect(0,0,500,620);
  g.fillStyle='#25483f';
  for(let [x,z] of woods){
    g.beginPath();g.arc(mapX(x),mapY(z),24,0,tau);g.fill();
  }
  g.fillStyle='#3a5252';
  for(let x of fords)g.fillRect(mapX(x)-6,0,12,620);
  for(let z of [2,-20,-32,-47,-60])g.fillRect(0,mapY(z)-2,500,4);
  for(let b of bridges){
    g.fillStyle='#246076';g.fillRect(0,mapY(b)-28,500,56);
    for(let j=0;j<7;j++){
      g.strokeStyle='#3c7885';g.beginPath();
      for(let i=0;i<501;i+=5)g.lineTo(i,mapY(b)+sin(i/24+j)*2+(j-3)*7);
      g.stroke();
    }
    for(let x of fords){
      g.fillStyle='#aa6646';g.fillRect(mapX(x)-9,mapY(b)-30,18,60);
      g.fillStyle='#d2a97a';for(let l=-3;l<=3;l++)g.fillRect(mapX(x)-9,mapY(b)+l*8,18,1);
    }
  }
  g.textAlign='center';g.textBaseline='middle';
  for(let o of [...points,...sites,...camps]){
    if(o===dojo&&game.quiet)continue;
    let x=mapX(o.x),y=mapY(o.z);
    let bell=shrines.indexOf(o),taken=game.cleared.includes(bell)||game.owned.includes(charms.indexOf(o));
    if(goal===o){
      g.beginPath();g.arc(x,y,18,0,tau);g.strokeStyle='#ffe6b1';g.lineWidth=2;g.stroke();
    }
    g.fillStyle=taken?'#8cb5a7':bell>=0?'#ffce86':'#93f2ea';
    if(o.type){
      g.font='bold 21px Georgia';g.fillStyle=o.type==='camp'?'#f8aa79':'#d0affc';
      g.fillText(o.type==='camp'?'▣':'△',x,y);
    }else if(taken){
      g.beginPath();g.moveTo(x-7,y);g.lineTo(x-2,y+6);g.lineTo(x+9,y-6);
      g.lineWidth=3;g.strokeStyle=g.fillStyle;g.stroke();
    }else if(charms.includes(o)){
      g.beginPath();g.moveTo(x,y-12);
      for(const [u,v] of [[3,-3],[10,0],[3,3],[0,12],[-3,3],[-10,0],[-3,-3]])g.lineTo(x+u,y+v);
      g.fill();
    }else{
      g.font='bold 26px Georgia';g.fillText(bell>=0?'◆':o===dojo?'†':'○',x,y);
    }
    if(bell>=0){
      g.font='bold 16px Georgia';g.lineWidth=4;g.strokeStyle='#112d36';g.fillStyle='#fff2d3';
      g.strokeText(o.name,x,y+27);g.fillText(o.name,x,y+27);g.lineWidth=1;
    }
  }
  for(const o of stones)if((game.quiet||o.i>=5)&&!game.life.solved.includes(o.i)){
    g.fillStyle=goal===o?'#ffea94':'#96cfd5';
    const r=goal===o?5:3;g.fillRect(mapX(o.x)-r,mapY(o.z)-r,2*r,2*r);
  }
  markFox(g,mapX,mapY);
  g.fillStyle='#fff';g.strokeStyle='#c34331';g.lineWidth=4;
  g.beginPath();g.arc(mapX(p.x),mapY(p.z),7,0,tau);g.fill();g.stroke();
  byId('maplabel').textContent=goal?.name||'All bells awake';
  byId('mapinfo').textContent=(goal?Math.ceil(dist(p,goal))+' m away. ':'')+
    'Select a symbol to guide your compass. Select it again to clear the route.';
  }
  byId('bagtea').textContent=game.quiet?'Peaceful walk · '+game.stage+'/5 bells':
    'Healing tea  × '+game.tea+' / 3    ·    Tea restores '+(game.cleared.includes(2)?56:46)+' health';
  const list=byId('charms');list.replaceChildren();
  charms.forEach((c,i)=>{
    const b=document.createElement('button'),d=document.createElement('span');
    const active=i===game.equipped,owned=game.owned.includes(i);
    b.disabled=!owned||!!game.arena;
    b.setAttribute('aria-pressed',String(active));
    b.textContent=(active?'◆  ':'◇  ')+c.name+(active?'  ·  Equipped':'');
    d.textContent=owned?c.text:'Find this charm in the valley';
    b.append(d);list.append(b);
    b.onclick=()=>{game.equip(active?-1:i);drawPack()};
  });
}
function openPack(){
  if(mode==='pack'){mode='run';layout();return}
  if(mode!=='run'||game.listening||game.line||game.execution||game.finisher)return;
  mode='pack';layout();drawPack();
}
byId('mapview').onclick=e=>{
  if(game.arena)return;
  const r=e.currentTarget.getBoundingClientRect();
  const x=(e.clientX-r.left)*500/r.width,y=(e.clientY-r.top)*620/r.height;
  if(Ridge.active(game)){
    const b=Ridge.stops.find(o=>(o.id<4||Ridge.has(game,o.id))&&hypot(cloudX(o.x)-x,cloudZ(o.z)-y)<25);
    if(b){stopOuting(game);game.waypoint=game.waypoint===b?null:b;drawPack()}
    return;
  }
  if(Post.active(game)){
    const b=Post.stops.find(b=>hypot(trailX(b.x)-x,trailZ(b.z)-y)<27);
    if(b){stopOuting(game);game.waypoint=game.waypoint===b?null:b;drawPack()}
    return;
  }
  if(game.district){
    const b=reedMarks().find(b=>hypot(250+b.x*7.7-x,310+b.z*7.7-y)<22);
    if(b){if(game.life.fox.lead)stopOuting(game);game.waypoint=game.waypoint===b?null:b;drawPack()}
    return;
  }
  const o=[...points,...sites,...camps,...stones.filter(o=>(game.quiet||o.i>=5)&&!game.life.solved.includes(o.i))].filter(p=>!(p===dojo&&game.quiet)&&hypot(mapX(p.x)-x,mapY(p.z)-y)<20)
    .sort((a,b)=>hypot(mapX(a.x)-x,mapY(a.z)-y)-hypot(mapX(b.x)-x,mapY(b.z)-y))[0];
  if(o){if(game.life.fox.lead)stopOuting(game);game.waypoint=game.waypoint===o?null:o;drawPack()}
};
byId('bag').onclick=byId('closepack').onclick=openPack;
function reedMarks(){
 return [...Reed.bells,Reed.gatePoint,...(game.quiet?[]:[Reed.court])];
}
function drawReedMap(g,p,goal){
 const X=x=>250+x*7.7,Z=z=>310+z*7.7;
 g.fillStyle='#122a33';g.fillRect(0,0,500,620);
 for(let x=-29;x<=29;x++)for(let z=-29;z<=29;z++){
  if(x*x+z*z>841)continue;
  let h=Reed.land(x,z);
  g.fillStyle=h<0?'#246679':Reed.path(x,z)<1.13?'#89765c':x<-12?'#325442':'#47624e';
  g.fillRect(X(x)-4,Z(z)-4,8,8)
 }
 for(let [x,z] of Reed.houses){g.fillStyle='#a65739';g.fillRect(X(x)-18,Z(z)-17,36,34)}
 g.fillStyle='#e8ab55';g.fillRect(X(11)-9,Z(4.5),18,40);
 g.textAlign='center';g.font='bold 16px Georgia';g.lineWidth=4;
 for(let b of reedMarks()){
  let i=Reed.bells.indexOf(b);
  let x=X(b.x),z=Z(b.z);
  g.strokeStyle='#102231';g.fillStyle=goal===b?'#ffce65':'#ffefcb';
  g.beginPath();g.arc(x,z,goal===b?10:7,0,tau);g.stroke();g.fill();
  let name=(i>=0&&Reed.ring(game,i)?'✓ ':'')+b.name;
  g.strokeText(name,x,z+27);g.fillText(name,x,z+27)
 }
 markFox(g,X,Z);
 g.fillStyle='#fc7a63';g.beginPath();g.arc(X(p.x),Z(p.z),7,0,tau);g.fill();
 g.fillStyle='#ffce65';g.fillText('↑   THE LAST POST',250,44);
 byId('maplabel').textContent='Reed Moon';
 byId('mapinfo').textContent='Select a marker. The gold stairs lead to the roofs. Ring all three bells to recover stamina faster in both regions.';
}

const trailX=x=>250+5.1*x,trailZ=z=>313+5.82*(z+74);
function drawPostMap(c,p,goal){
 const X=trailX,Z=trailZ;
 c.save();
 c.fillStyle='#081c25';c.fillRect(0,0,500,620);
 for(let z=-122;z<=-27;z++)for(let x=-44;x<=44;x++){
   if(abs(x)>Post.width(z))continue;
   const h=Post.ground(x,z);
   c.fillStyle=abs(z+68)<6?'#20596a':h>7?'#686366':x<0&&z> -65?'#613f38':h>5?'#36484d':'#284840';
   c.fillRect(X(x)-3,Z(z)-3,6,7);
 }
 c.lineCap='round';
 for(const [x,z,u,v] of Post.roads){
   const closed=x===0&&u===0&&z===-62&&!Post.has(game,3);
   c.strokeStyle=closed?'#9e8980':'#d3b884';c.lineWidth=closed?2:4;
   c.setLineDash(closed?[5,8]:[]);
   c.beginPath();c.moveTo(X(x),Z(z));c.lineTo(X(u),Z(v));c.stroke();
 }
 c.setLineDash([]);
 c.font='14px Arial';c.textAlign='center';c.fillStyle='#c4e5dc';
 c.fillText('N   ↑',250,24);
 c.fillText(Post.has(game,3)?'BRIDGE OPEN':'LOCKED SPAN',250,Z(-68)+6);
 c.fillText('↓ REED MOON',250,609);
 c.lineWidth=5;c.font='bold 17px Georgia';
 for(const b of Post.stops){
   const x=X(b.x),z=Z(b.z),done=Post.has(game,b.id);
   c.strokeStyle='#0d1e26';c.fillStyle=goal===b?'#ffda71':done?'#97e7d4':'#fff4d6';
   c.beginPath();c.arc(x,z,goal===b?10:6,0,tau);c.stroke();c.fill();
   const name=(done?'✓ ':'')+b.name;
   const u=clamp(x,84,416),v=z+(b.id===3?-17:24);
   c.strokeText(name,u,v);c.fillText(name,u,v);
 }
 markFox(c,X,Z);
 if(Post.active(game)){
   c.fillStyle='#ff675a';c.beginPath();c.arc(X(p.x),Z(p.z),7,0,tau);c.stroke();c.fill();
 }
 c.restore();
 const seals=Number(Post.has(game,1))+Number(Post.has(game,2)),tags=Number(Post.has(game,6))+Number(Post.has(game,7));
 labelHud('maplabel','The Last Post');
 labelHud('mapinfo',(game.post.ending?['','Red collar','Bell choir','Two signatures'][game.post.ending]:'Find '+(goal?.name||'the letter'))+
   '  ·  '+seals+'/2 seals  ·  '+tags+'/2 memories. Tap a marker to guide the compass. Turquoise marks show rest stops.');
}

byId('northTrail').onclick=()=>{
 if(mode!=='pack'||game.arena||game.life.trial||preview||trainingOnly)return;
 const back=Post.active(game);
 openPack();
 if(back)returnToPass();
 else game.toPost();
};

byId('ridgeTrail').onclick=()=>{
 if(mode!=='pack'||game.arena||game.life.trial||preview||trainingOnly)return;
 openPack();game.toRidge();
};
const cloudX=x=>250+x*2.9,cloudZ=z=>310+(z+237)*2.93;
function drawRidgeMap(c,h,goal){
 const X=cloudX,Z=cloudZ;
 c.save();c.fillStyle='#0d212e';c.fillRect(0,0,500,620);
 c.lineWidth=2;c.textAlign='center';
 c.font='14px Arial';c.fillStyle='#eddbb0';c.fillText('N   ↑',250,25);
 for(const [i,[l,r,a,b]] of Ridge.lands.entries()){
   if(i>2&&!Ridge.has(game,i+1)&&Ridge.tile(h.x,h.z)!==i)continue;
   c.fillStyle=['#245450','#304760','#605064','#356567','#674453'][i];
   const ink=c.fillStyle;
   c.save();c.beginPath();
   // Keep the compass scale exact, with hand-inked contour lines and relief.
   c.roundRect(X(l),Z(a),X(r)-X(l),Z(b)-Z(a),i<3?14:9);c.clip();
   c.fillStyle=ink;c.fillRect(X(l),Z(a),X(r)-X(l),Z(b)-Z(a));
   for(let z=a;z<b;z+=3){
     c.beginPath();c.strokeStyle='#c0dcca20';c.lineWidth=.9;
     for(let x=l;x<r;x++)c.lineTo(X(x),Z(z)+6*(Ridge.ground(x,z)-Ridge.lands[i][4])+sin(.26*x+z*.1)*2);
     c.stroke();
   }
   for(let j=0;j<(i>2?7:47);j++){
     const x=l+(r-l)*(.5+.45*sin(j*2.91)),z=a+(b-a)*(.5+.43*cos(j*1.78));
     if(abs(x)<18)continue;
     const w=2+j%4;
     c.fillStyle='#081d2d6e';c.beginPath();c.moveTo(X(x)-w,Z(z));c.lineTo(X(x),Z(z)-2.65*w);c.lineTo(X(x)+w,Z(z));c.fill();
   }
   c.restore();
 }
 const line=(a,b,dotted)=>{
   c.setLineDash(dotted?[5,5]:[]);
   c.beginPath();c.moveTo(X(a.x),Z(a.z));c.lineTo(X(b.x),Z(b.z));c.stroke();
 };
 c.fillStyle='#b9d6df';c.font='italic 13px Georgia';
 c.fillText('Cloud Stair',159,Z(-205)+4);c.fillText('Split Sky',196,Z(-276)+4);
 c.strokeStyle='#b9ba96';
 const path=[Ridge.stops[0],...Ridge.rings.slice(0,2),Ridge.stops[1],...Ridge.rings.slice(2,4),Ridge.stops[2],Ridge.stops[3]];
 for(let i=1;i<path.length;i++)line(path[i-1],path[i],false);
 for(let i=0;i<8;i+=2){
   const o=Ridge.rings[i];
   if(i>=4&&!Ridge.has(game,i/2+2)&&abs(h.x)<35&&!game.life.fox.lead)continue;
   c.strokeStyle=Ridge.has(game,o.key)?'#ffd387':'#a38073';
   line(o,Ridge.rings[i+1],true);
   for(const u of [o,Ridge.rings[i+1]]){
     c.setLineDash([]);c.beginPath();c.arc(X(u.x),Z(u.z),6,0,tau);c.stroke();
   }
 }
 for(const o of Ridge.stops){
   const done=Ridge.has(game,o.id);
   if(o.id>3&&!done&&Ridge.tile(h.x,h.z)!==o.id-1)continue;
   const x=X(o.x),z=Z(o.z);
   c.fillStyle=done?'#91f7dc':goal===o?'#ffcd72':'#fff2df';
   c.beginPath();c.arc(x,z,7,0,tau);c.fill();
   c.font='bold 16px Georgia';c.lineWidth=4;c.strokeStyle='#102234';
   const u=clamp(x,70,430);
   c.strokeText(o.name,u,z+22);c.fillText(o.name,u,z+22);
 }
 markFox(c,X,Z);c.fillStyle='#ff7357';c.beginPath();c.arc(X(h.x),Z(h.z),6,0,tau);c.fill();c.restore();
 labelHud('maplabel','Cloudbreak');
 labelHud('mapinfo',(game.ridge.end?'Archive restored':goal?.name)+' · '+(Number(Ridge.has(game,4))+Number(Ridge.has(game,5)))+'/2 secrets. Gold rings mark hook crossings. '+(game.quiet?'Follow the kite trail.':touchMode?'Sneak behind a sentry and tap Slash.':'C to sneak, J behind sentries. E at a ring to grapple.'));
}
