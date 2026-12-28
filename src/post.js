// The Last Post shares Reed Moon's coordinates. Distances are in metres.
// A single table drives discovery, map markers, interactions and respawns.
const Post=(()=>{
 const stops=[
  ['Dead Letter Gate',-1.25,-37,'Open the mailbag'],
  ['Ash Orchard',-28,-52,'Meet the courier'],
  ['Rain Mill',29,-84,'Turn the printing wheel'],
  ['Rope House',1.25,-78,'Lower the bridge'],
  ['Bell Prison',0,-101,'Face the Collector'],
  ['First Snow',0,-117,'Deliver the letter'],
  ['Dye Yard',32,-51,'Unfold the blue scarf'],
  ['Fox Grave',-32,-92,'Read the wooden tag']
 ].map(([name,x,z,prompt],id)=>({name,x,z,prompt,id,type:'post'}));
 const duels={
  1:{...stops[1],z:-56,post:1,reed:true,boss:'Sayo, the Last Runner',kind:'ronin',hp:148,color:0xa32c34,moves:['quick','rush','sweep','cut']},
  4:{...stops[4],z:-105,post:4,reed:true,boss:'The Toll Collector',kind:'monk',hp:288,color:0x44355a,moves:['heavy','quake','rush','cut','sweep']}
 };
 const roads=[[0,-27,0,-39],[0,-39,-28,-52],[0,-39,32,-51],[-28,-52,-23,-62],[32,-51,23,-62],
   ...[-23,0,23].map(x=>[x,-62,x,-74]),[0,-39,0,-62],[0,-74,0,-118],[-23,-74,-32,-92],[23,-74,29,-84],
   [-32,-92,0,-101],[29,-84,0,-101],[-23,-74,0,-78],[23,-74,0,-78]];
 const has=(g,id)=>!!(g.post.bits&(1<<id));
 const active=g=>g.district&&g.hero.z<-27&&g.hero.z>=-135;
 const crossing=x=>min(abs(x),abs(abs(x)-23));
 const width=z=>z> -42?4+39*ease((-z-30)/12):43-35*ease((-z-105)/9);
 function passable(x,z,bridge){
   if(z< -122||z> -26||abs(x)>width(z))return false;
   if(abs(z+68)<5.8)return abs(abs(x)-23)<1.62||bridge&&abs(x)<1.62;
   if(abs(z+109)<.68&&abs(x)>1.84)return false;
   for(const [u,v,r] of buildings)if(abs(x-u)<r&&abs(z-v)<r)return false;
   return true;
 }
 const buildings=[[-38,-51,3.1],[38,-85,3.1],[-10,-101,3.2],[10,-101,3.2],[0,-126,3.2]];
 function road(x,z){
   let d=1e4;
   for(const [a,b,c,f] of roads){
     const u=clamp(((x-a)*(c-a)+(z-b)*(f-b))/((c-a)**2+(f-b)**2));
     d=min(d,(x-a-(c-a)*u)**2+(z-b-(f-b)*u)**2);
   }
   return Math.sqrt(d);
 }
 function ground(x,z){
   const shelf=3+4*ease((-z-76)/18)+3.7*ease((-z-106)/9);
   if(abs(z+68)<6)return 3-6.7*ease((6-abs(z+68))/1.7);
   const flat=min(1,ease((abs(z+68)-6)/3),ease((abs(z+52)+max(0,abs(x+28)-8)-6)/5),
     ease((abs(z+101)+max(0,abs(x)-8)-6)/4));
   return shelf+flat*(.44*sin(.24*x)*sin(.26*z)+.17*cos(x*.59+.28*z))+
     4.8*ease((abs(x)-width(z)-.4)/5);
 }
 const deck=(x,z)=>abs(z+68)<=6&&crossing(x)<1.95;
 function objective(g){
   if(g.waypoint)return g.waypoint;
   const todo=[1,2].filter(i=>!has(g,i)).map(i=>stops[i]);
   if(!has(g,0))return stops[0];
   if(todo.length)return closest(g.hero,todo);
   if(!has(g,4))return stops[4];
   if(!has(g,5))return stops[5];
   return !has(g,3)?stops[3]:Reed.gatePoint;
 }
 // Guide the player to the near end before aiming across a ravine.
 function turn(g,to){
   const p=g.hero;
   if(p.z> -41.5&&to.z< -42)return {x:0,z:-42};
   if(p.z< -109&&to.z> -109)return {x:0,z:-108};
   if(p.z> -109&&to.z< -109&&!has(g,4))return stops[4];
   if((p.z+68)*(to.z+68)<0||abs(p.z+68)<6){
     const side=Math.sign(to.z+68)||1;
     const lanes=has(g,3)?[-23,0,23]:[-23,23];
     const cost=x=>hypot(p.x-x,abs(p.z+68)-6)+hypot(to.x-x,abs(to.z+68)-6);
     const x=lanes.reduce((a,b)=>cost(a)<cost(b)?a:b);
     if(abs(p.z+68)<6)return {x:23*round(p.x/23),z:-68+side*7};
     if(abs(p.x-x)>.9)return {x,z:-68-side*7};
     return {x,z:-68+side*7};
   }

   // Approach the courtyard between the prison towers from the south.
   if((to.z<=-100||p.z<=-100)&&abs(to.x-p.x)>5){
     for(const x of [-10,10]){
       const u=(x-p.x)/(to.x-p.x);
       if(u>0&&u<1&&p.z+u*(to.z-p.z)<-97){
         if(abs(p.x)<6.7&&p.z<-97)return {x:0,z:-95};
         return {x,z:-95};
       }
     }
   }
   if(p.z< -42&&to.z> -40&&abs(p.x)>3)return {x:0,z:-42};
   if((p.z+109)*(to.z+109)<0&&abs(p.x)>1.4)return {x:0,z:-109+Math.sign(p.z+109)*2};
   return to;
 }
 function place(g,id){
   const spot=stops[id]||stops[0],h=g.hero;
   Reed.atGate(h);
   const x=id===0||id===3?0:spot.x;
   Object.assign(h,{x,z:spot.z+1.65,y:Reed.land(x,spot.z+1.65),hp:100,energy:100});
   stopOuting(g);Object.assign(g.life.fox,{x:h.x-.88,z:h.z-.38,paws:[]});
   g.waypoint=null;
 }
 function visit(g,spot){
   const id=spot.id,r=g.post,f=g.life.name||'the fox';
   const both=has(g,6)&&has(g,7);
   const scene=(speaker,lines,answers,task='read')=>({id,speaker,lines,answers,task,page:0});
   if(id!==0&&!has(g,0))return scene('An empty brass slot',
     ['The seal is the shape of a fox’s paw. Your companion pulls your sleeve south, towards Dead Letter Gate.'],['Mark the gate'],'gate');
   if(id===4&&(!has(g,1)||!has(g,2))||id===5&&!has(g,4))
     return scene('A voice behind the door',[id===4?'“Bring me the runner’s stamp from Ash Orchard and the missing address from Rain Mill.”':'A chain runs from the bell to the prison below. Somebody is still holding it.'],['Follow the thread'],'hint');
   if(has(g,id)){
     const reminders=[
       'A brass slot for letters that could not find their way home.',
       'Sayo’s stamp smells faintly of burnt pears. Her last delivery was a child, carried out of the flood in a mailbag.',
       'The missing address reads “To my little fox, wherever you decide to sleep.”',
       'The short bridge is down. Follow the red flags across the middle of the gorge.',
       'Hundreds of keys lie on the ground. For once, the gate makes no sound.',
       ['','A small red envelope rests beside the fox’s heart.','The village answers the evening bell with two knocks.','There is a paw print beside each name in the book.'][r.ending],
       'A blue scarf for a child, a red thread for the fox. Both cut from the same cloth.',
       'The wooden tag reads “Nobody is buried here. This is where I waited.”'
     ];
     return scene(spot.name,[reminders[id]],id===5?['Rest and refill tea','Follow the kite to Cloudbreak']:['Rest and refill tea'],'rest');
   }
   if(id===0)return scene('An undelivered letter',[
     'The mailbag is stitched shut with a strand of red silk. '+f+' picks out the knot with two teeth. Inside, every envelope is dry.',
     'One letter has no address. Instead of a seal there are two little dents in the wax. Your fox taps the ground twice.',
     'You remember that sound. On the night the river took the village, someone knocked twice on the lid of the box you were hiding in.',
     'A note in the lining reads “Sayo has my stamp. The mill has the address. Please take my last letter home.”'
   ],['Carry the letter']);
   if(id===1)return scene('Sayo · the runner',[
     '“I carried three bags out of this orchard. Two were full of letters. The third kept asking where its mother was.”',
     'She lays a copper stamp in the ashes. You recognise the pattern on the handle. It matches the scar inside your palm.',
     g.quiet?'“Show me you remember. How many knocks meant it was safe to come out?”':'“I promised your mother I would test every courier. Show me you can protect what you carry.”'
   ],g.quiet?['Knock once','Knock twice']:['Draw your blade'],g.quiet?'knock':'fight');
   if(id===2)return scene('The printer’s daughter',[
     'The wheel turns, but there is no paper. '+f+' presses a paw against the wet wood. Backwards letters appear between the toes.',
     'You take a rubbing. “To my little fox, wherever you decide to sleep.” There is a second line, small enough to miss.',
     '“I taught you to guard my child. I forgot to tell you when to stop.”'
   ],['Keep the rubbing']);
   if(id===3)return scene('The last bridge tender',[
     'A cord hangs from a rusted winch. Something has been chewing on it for years.',
     'You take one end. '+f+' takes the other. Three planks rise from the mist, then thirty more. The road home just got shorter.'
   ],['Lower the centre span']);
   if(id===4)return scene('The Toll Collector',[
     '“Every letter you deliver costs me one voice. Listen.” He opens his coat. Where his heart should be, hundreds of people whisper their names.',
     'Your mother’s voice rises above the others. For a moment you want him to close his coat and keep her safe.',
     g.quiet?'“Tell me who she wrote to. If you know, the key is yours.”':'The fox stands between you. You kneel and untie its red cord. “This one is my fight.”'
   ],g.quiet?['Her child','Her fox']:['Break the chain'],g.quiet?'address':'fight');
   if(id===6)return scene('A length of blue silk',[
     'Rain washes a line of ash from the dye trough. Two lengths are marked on the rim. One fits your neck. The other fits a fox.',
     'A seamstress has sewn a joke into the hem. “If either of you grows any bigger, the other will have to get smaller.”'
   ],['Tuck it into the bag']);
   if(id===7)return scene('A grave without a name',[
     'The fox digs under the wooden tag. You find a bowl and a row of little stones, one for every winter.',
     'On the back of the tag, in your mother’s hand, “Nobody is buried here. This is where I waited.”'
   ],['Leave a warm stone']);
   return scene('Your mother · First Snow',[
     'You break the seal. “Little fox, you may go now. You have kept your promise longer than anyone should.”',
     '“If you decide to stay, let it be because you like the way my child scratches behind your ears.”',
     'For the first time since the flood, '+f+' walks ahead without looking back. Then the fox turns around, sits down and offers you a paw.',
     both?'The scarf and the wooden tag fit inside the register. There is room for two new names.':'The village bell is waiting. You can keep the letter between you or read it to everyone below.'
   ],['Tie it to the fox’s collar','Read it from the tower',...(both?['Sign the register together']:[])],'ending');
 }
 function commit(g,index,emit,begin){
   const page=g.postScene;
   if(!page||page.page!==page.lines.length-1||!Number.isInteger(index)||!page.answers[index])return;
   const {id,task}=page,r=g.post,h=g.hero;
   g.postScene=null;
   if(task==='rest'&&id===5&&index===1){g.toRidge();return}
   if(task==='gate'||task==='hint'){g.waypoint=task==='gate'?stops[0]:null;return}
   if(task==='fight'){begin(duels[id]);return}
   if((task==='knock'||task==='address')&&index!==1){
     emit('story',h.x,h.z,task==='knock'?'The wax holds two dents. Try again.':'Read the address on the rubbing again.');return;
   }
   if(task==='ending'){
     r.ending=index+1;
     g.life.bond=min(6,g.life.bond+1);
     g.life.emotion='♥';g.life.mood=3;
   }
   complete(g,id,emit);
   if(task==='ending')g.postScene={id,speaker:'After the rain',page:0,answers:['Walk on'],task:'hint',lines:[[
     'You tuck the letter under the collar. On the way down, the fox stops at every puddle to check that the envelope is still dry.',
     'You read until your voice gives out. Far below, a child knocks twice on a shutter. All along the river, windows light up.',
     'You sign first. The fox steps into the ink, then onto the page. Under “Occupation” you write “We carry each other.”'
   ][index]]};
 }
 function complete(g,id,emit){
   g.post.bits|=1<<id;g.post.camp=id;
   g.hero.hp=100;g.tea=3;g.waypoint=null;
   emit(id===3?'shoji':id===5?(g.post.ending===2?'twoTaps':'yip'):'tinyBell',g.hero.x,g.hero.z);
   emit('save',g.hero.x,g.hero.z);
   emit('story',g.hero.x,g.hero.z,['Find the runner and the mill','Copper stamp recovered','Address recovered','Centre bridge open','The tower is open','The letter is home','Blue silk found','Winter tag found'][id]);
 }
 return {stops,buildings,roads,duels,has,active,passable,width,ground,deck,road,objective,turn,place,visit,commit,complete};
})();
