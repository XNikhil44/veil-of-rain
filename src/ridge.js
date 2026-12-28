// Cloudbreak. All collision, terrain, compass routes and grapple destinations
// share the same plateau boundaries. Negative z is north.
const Ridge=(()=>{
 const lands=[
   [-48,48,-197,-145,4,0x426454],[-48,48,-268,-213,10,0x465873],
   [-48,48,-330,-284,16,0x726d80],[-80,-61,-191,-166,12,0x395e5a],[61,80,-237,-217,17,0x75535e]
 ];
 const stops=[
   ['Kite Landing',0,-155,'Unwind the line'],['Storm Loom',12,-252,'Meet the weaver'],
   ['Chime Court',0,-308,'Challenge the keeper'],['Rain Archive',0,-324,'Open the register'],
   ['Moth Shrine',-71,-182,'Listen to the thread'],['Salt Garden',71,-229,'Read the kite']
 ].map(([name,x,z,prompt],id)=>({id,x,z,name,prompt,type:'ridge'}));
 const links=[
   [[0,-194],[0,-216],'Cloud Stair',0],[[12,-265],[12,-287],'Split Sky',1],
   [[-45,-178],[-64,-178],'Moth Line',0],[[45,-226],[64,-226],'Salt Line',0]
 ];
 const rings=links.flatMap(([a,b,name,key],i)=>[a,b].map(([x,z],j)=>({
   x,z,name,key,i,j,type:'ring',to:j?a:b
 })));
 const towers=[[-18,-187],[26,-249],[-16,-311],[17,-316]];
 const guards=[{id:6,x:0,z:-173},{id:7,x:8,z:-237}];
 const landmarks=[...stops,...guards,...rings];
 const duels={};
 for(const [id,boss,kind,hp,color,moves] of [
   [1,'Iori · Threadcutter','fox',211,0x1e928e,['rush','leap','quick','sweep','cut']],
   [2,'Tsuru · Keeper of Names','warden',338,0xa84536,['quake','heavy','tackle','sweep','rush']],
   ...guards.map(o=>[o.id,'Kite sentry','ronin',63,0x655973,['cut','quick','rush']])
 ]){
   const o=stops[id]||guards[id-6];
   duels[id]={x:o.x,z:o.z-4,reed:true,ridge:id,boss,name:boss,kind,hp,color,moves};
 }
 const active=g=>g.district&&g.hero.z< -135;
 const has=(g,id)=>!!(g.ridge.bits&(1<<id));
 function tile(x,z){
   return lands.findIndex(([l,r,a,b])=>x>=l&&x<=r&&z>=a&&z<=b);
 }
 function ground(x,z){
   const i=tile(x,z);if(i<0)return -5;
   const y=lands[i][4];
   let flat=1;for(const o of landmarks)flat=min(flat,(max(abs(o.x-x),abs(o.z-z))-7)/6);
   return y+ease(flat)*(.59*sin(.23*x+.21*z)+.27*cos(.33*z));
 }
 const walkable=(x,z)=>tile(x,z)>=0&&tile(x-.45,z-.45)>=0&&tile(x+.45,z+.45)>=0&&!towers.some(([u,v])=>abs(x-u)<3.35&&abs(z-v)<3.35);
 const target=g=>g.waypoint||stops.slice(0,4).find(o=>!has(g,o.id))||stops[0];
 function turn(g,to){
   const a=tile(g.hero.x,g.hero.z),b=tile(to.x,to.z);
   if(a===b||a<0)return to;
   if(a===3)return rings[5];
   if(a===4)return rings[7];
   const dest=b===3?0:b===4?1:b;
   if(a===dest)return rings[b===3?4:6];
   return rings[a<dest?2*a:2*a-1];
 }
 function nearby(g){
   return stops.find(o=>dist(g.hero,o)<2.75)||rings.find(o=>dist(g.hero,o)<5.6);
 }
 function place(g,id){
   const o=stops[id]||stops[0],h=g.hero;
   Reed.atGate(h);
   Object.assign(h,{x:o.x,z:o.z+1.95,y:ground(o.x,o.z+1.95),hp:100,energy:100});
   g.waypoint=null;g.alarm=0;stopOuting(g);
   Object.assign(g.life.fox,{x:h.x-.88,z:h.z,paws:[]});
 }
 function visit(g,o){
   const id=o.id,f=g.life.name||'Your fox',r=g.ridge;
   const page=(speaker,lines,answers=['Continue'],task='read')=>({ridge:true,id,speaker,lines,answers,task,page:0});
   if(has(g,id))return page(o.name,[
     ['The spool turns once for every voice the wind brings back.','Iori has left the loom threaded for the next traveller.',
      'The empty chimes swing in pairs.',r.end===1?'At night, the lanterns recite the names.':r.end===2?'Kites from the valley bring fresh letters.':'Every year another paw print appears in the book.',
      'A moth sleeps in the loose end of the thread.','There are two small tracks in the salt.'][id]
   ],['Rest and refill tea'],'rest');
   if(id===0)return page('The reply',[
     ['A paper kite falls out of an empty sky. It is addressed to a fox, in your mother’s hand.',
      'A paper kite hooks itself under the red envelope on your fox’s collar. Someone has written back.',
      'The bell you rang at First Snow is still humming. A kite comes down its invisible string.',
      'Two names and a paw print come sailing back on a kite. A third name has been rubbed away.'][g.post.ending],
     'Your mother stitched a hook into its spine. '+f+' pulls the string taut. In the wind you hear a girl counting the survivors of the flood.',
     '“You missed one,” she says. “I was the one holding the rope.” Follow the gold rings north. Use the line at the edge to cross.'
   ],['Take the sky hook']);
   if(!has(g,0)||id===2&&!has(g,1)||id===3&&!has(g,2))return page('A closed ledger',['A brass thread runs back towards '+target({...g,waypoint:null}).name+'.'],['Follow the thread'],'hint');
   if(id===4)return page('Moth Shrine',[
     'Every moth is tied to the same loose sleeve. You cut one thread. The whole cloud rises together.',
     'Inside the sleeve you find a school badge. The name is Mio. She was nine when she pulled you out.'
   ],['Take the badge']);
   if(id===5)return page('Salt Garden',[
     'The salt preserves two sets of tracks. A child led a fox up here and came down alone.',
     'There is a promise under the kite. “If you find the little one, stay until they stop waking up afraid.”'
   ],['Save the promise']);
   if(id===1)return page('Iori · Threadcutter',[
     '“My sister tied every boat to this loom. She gave up her place so you and that fox could go together.”',
     'Iori plucks a single thread. Two voices answer. One is yours. The other is still counting.',
     g.quiet?'“How many voices are on the line?”':'“The other end is wound round my wrist. Cut it free, without breaking the loom.”'
   ],g.quiet?['One','Two']:['Draw your blade'],g.quiet?'puzzle':'fight');
   if(id===2)return page('Tsuru · Keeper of Names',[
     '“I gave each missing person a bell. If I stop ringing them, who will remember?”',
     'The fox lies down against her boot. For the first time you notice that the keeper has been standing in the rain barefoot.',
     g.quiet?'“Tell me. Which of us has been holding the rope since the flood?”':'Tsuru closes her fist around the last bell. “Show me how to let go.”'
   ],g.quiet?['The girl on the line','The boatman']:['Answer her bell'],g.quiet?'puzzle':'fight');
   const secret=has(g,4)&&has(g,5);
   return page('The missing line',[
     'A fox hair marks a blank space in the register. Under it is the last entry. “One child ashore. One fox ashore. Rope still in my hand.”',
     f+' lays the end of the line in your open palm. For a while you listen to the paper moving in the rain.',
     secret?'You have her name and her promise. There is enough space in the book for both.':'Two small knots in the margin point to the west of Kite Landing and the east of Storm Loom. You can fold this page and return.'
   ],['Light a lantern','Send a reply',...(secret?['Write Mio back in']:[])],'end');
 }
 function complete(g,id,emit,silent=false){
   const r=g.ridge,h=g.hero;
   r.bits|=1<<id;g.waypoint=null;g.alarm=0;
   if(id<6){r.camp=id;h.hp=100;g.tea=3}
   if(silent)r.silent|=1<<id;
   emit(id===3?'twoTaps':id<6?'tinyBell':'sheathe',h.x,h.z);
   emit('save',h.x,h.z);
   emit('story',h.x,h.z,id>=6?(silent?'Silent takedown':'Sentry defeated'):
     ['Hook ready · Follow the gold rings north','Split Sky unlocked','The register is open','A voice returns','Mio’s badge','A promise in salt'][id]);
 }
 function commit(g,i,emit,begin){
   const p=g.postScene,{id,task}=p;
   if(i<0||!p.answers[i]||p.page!==p.lines.length-1)return;
   g.postScene=null;
   if(task==='hint'){g.waypoint=null;return}
   if(task==='fight'){begin(duels[id]);return}
   if(task==='puzzle'&&i!==(id===1?1:0)){
     emit('story',g.hero.x,g.hero.z,'Listen again to the voice on the line.');return;
   }
   if(task==='end'){
     g.ridge.end=i+1;
     g.postScene={...p,page:0,task:'hint',speaker:'When the wind drops',answers:['Walk on'],lines:[[
       'One lantern drifts down. Another rises to meet it. The counting stops at last.',
       'You write “We made it.” At dawn the kite returns, carrying two tiny dents in the wax.',
       'Mio. You press the badge into the page. A small wet hand takes the rope from yours. The fox runs a circle around three pairs of feet.'
     ][i]]};
   }
   complete(g,id,emit);
 }
 function patrol(g){
   if(g.quiet||g.arena||!active(g))return;
   const o=guards.find(o=>!has(g,o.id)&&dist(g.hero,o)<23);
   if(!o)return;
   const a=g.time*.51+o.id,angle=PI+.6*sin(a*.69);
   const p={...o,x:o.x+2.6*sin(a),angle},d=dist(p,g.hero);
   const dot=cos(facing(p,g.hero)-angle);
   return {...p,d,seen:d<.62||dot>.46&&d<(g.life.stealth?5.6:10.5)||!g.life.stealth&&d<3.7,
     behind:g.life.stealth&&dot<-.39&&d<=2.5&&g.hero.ground&&g.alarm<.95};
 }
 function interact(g,key,emit,reset){
   if(!active(g)||g.arena)return false;
   const h=g.hero,o=nearby(g),p=patrol(g);
   if(!h.ground||h.swing||h.wind||h.dash||h.heal||h.stun)return false;
   if(key==='hit'&&p?.behind){
     reset();stopOuting(g);g.listening=false;g.alarm=0;
     g.execution={p,t:0,x:h.x,z:h.z,angle:h.angle,aim:facing(h,p),low:g.life.crouch||0};
     emit('draw',h.x,h.z);return true;
   }
   if(key!=='use'||!o)return false;
   reset();stopOuting(g);g.listening=false;
   if(o.type==='ring'){
     if(!has(g,o.key)){
       emit('story',h.x,h.z,o.key?'Free the loom first':'Take the hook at Kite Landing first');g.waypoint=stops[o.key];return true;
     }
     const [x,z]=o.to,y=ground(x,z);
     h.ground=false;g.life.stealth=false;
     const span=hypot(x-h.x,z-h.z);
     g.line={from:[h.x,h.y,h.z],to:[x,y,z],pin:[x,y+4,z],t:0,u:0,
       span,flight:clamp(.58+.021*span,.92,1.1),angle:h.angle,aim:facing(h,{x,z}),low:g.life.crouch||0};
     emit('launch',h.x,h.z);
   }else{
     h.angle=facing(h,o);g.postScene=visit(g,o);emit('leafFold',h.x,h.z);
   }
   return true;
 }
 // These poses are sampled from the same simulation clock as contact and
 // sound. A second render (or a missed frame) cannot advance the action.
 function heroPose(g){
   const r=g.line,k=g.execution;
   if(r){
     const {t,u}=r,pull=ease(u/.29)*(1-ease((u-.56)/.44));
     const load=ease(t/.14)*(1-ease(u/.13)),air=ease(u/.17)*(1-ease((u-.79)/.21));
     const tuck=ease(u/.35)*(1-ease((u-.54)/.4));
     return {air,drop:.16*load+.05*tuck+.155*ease(r.low)*(1-ease(t/.14)),
       bend:.24*load-.15*pull+.31*air-.12*tuck,yaw:.25*load+.19*pull,
       drive:.07*air,sheathe:1,trail:pull,
       feet:{1:[.126+.23*tuck,.31*tuck],'-1':[-.126-.25*air,.21*air+.1*tuck]}};
   }
   if(!k)return {};
   const t=k.t,reach=ease(t/.24),cut=ease((t-.21)/.26);
   const pull=ease((t-.51)/.36),recover=ease((t-.63)/.37);
   const lead=sin(PI*clamp(t/.31))**2,step=sin(PI*clamp((t-.37)/.35))**2;
   const load=reach*(1-cut),strike=cut*(1-pull);
   // Sweep through the contact at .35s. Animate the angle through one
   // revolution to avoid interpolating opposite unit vectors at the draw.
   return {execution:true,drop:.155*ease(g.life.crouch)+.058*load-.057*strike,
     bend:.14*ease(g.life.crouch)+.19*load+.055*strike,
     yaw:-.41*load+.54*strike,drive:.1*load+.06*strike,
     hand:[-.29+.14*reach+.53*cut-.67*pull,.87+.25*load+.17*strike,.31+.23*load+.16*strike],
     blade:-2.943+1.36*reach+2.9*cut+2.023*pull,pitch:-.29+.51*load+.15*strike,
     sheathe:0,relax:g.life.sheathe,braceHand:ease(t/.3)*(1-ease((t-.4)/.23)),
     feet:{1:[.126+.25*reach*(1-recover),.14*lead],'-1':[-.126-.24*load,.11*step]}};
 }
 function step(g,dt,emit,begin){
   const h=g.hero,r=g.line,k=g.execution;
   if(r){
     g.time+=dt;const prev=r.t;r.t+=dt;
     if(prev<.16&&r.t>=.16)emit('hook',h.x,h.z);
     h.angle=turnTo(r.angle,r.aim,ease(r.t/.23));
     const u=r.u=clamp((r.t-.16)/r.flight),v=ease(u);
     [h.x,h.y,h.z]=lerp3(r.from,r.to,v);
     // Load the line at rest, coast past the high point, then carry a little
     // downward velocity into the existing grounded compression spring.
     const arc=clamp(3.25+.098*r.span,4.9,5.8);
     h.y+=16*arc*u*u*(1-u)**2+4*u**3*(1-u);
     g.life.sheathe=1;g.life.crouch=0;
     if(u>=1){
       g.line=null;h.ground=true;h.vy=0;h.landing=1;
       Object.assign(g.life.fox,{x:h.x-.85,z:h.z+.6,paws:[],speed:0});
       emit('land',h.x,h.z);emit('yip',h.x,h.z);
     }
     return true;
   }
   if(k){
     g.time+=dt;const t=k.t;k.t+=dt;
     const u=ease(k.t/.33),p=k.p,a=k.aim;
     h.angle=turnTo(k.angle,a,ease(k.t/.22));
     // Step to the exposed shoulder. The lead foot holds while the rear
     // foot comes through on recovery.
     const side=.26*ease(k.t/.28),back=.76+.24*ease((k.t-.48)/.35);
     h.x=k.x+(p.x-back*sin(a)-k.x)*u+side*cos(a);
     h.z=k.z+(p.z-back*cos(a)-k.z)*u-side*sin(a);
     g.life.crouch=k.low+(1-k.low)*ease(k.t/.19);
     g.life.sheathe=1-ease(k.t/.17)+ease((k.t-.78)/.22);
     if(t<.3&&k.t>=.3){h.swing=.21;emit('slash',h.x,h.z)}
     else h.swing=max(0,h.swing-dt);
     if(t<.61&&k.t>=.61)emit('knee',p.x,p.z);
     if(k.t>=1){
       g.fallen={p,at:g.time};g.execution=null;complete(g,p.id,emit,true);
     }
     return true;
   }
   const p=patrol(g);
   if(p){
     g.alarm=clamp((g.alarm||0)+dt*(p.seen?1.32:-.94));
     if(g.alarm>=1||h.swing&&p.d<3.2){
       g.life.stealth=false;g.alarm=0;begin(duels[p.id]);return true;
     }
   }else g.alarm=0;
   return false;
 }
 return {lands,towers,stops,rings,links,guards,duels,active,has,tile,ground,walkable,target,turn,nearby,place,commit,complete,patrol,interact,step,heroPose};
})();
