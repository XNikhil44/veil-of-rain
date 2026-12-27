// The Sixth Voice. Scene IDs are stable across saves. The order of discovery
// is personal to the player and comes from the order of the restored bells.
const titles=['Two knocks','The leaf under the door','Room for one more','The empty crossing',
 'The bell without a tongue','A winter inventory','Breathing room','The game we forgot',
 'What the pocket held','The sixth voice'];
const replies=[
 ['Tie on my red thread','Offer my blue sash'],
 ['Let the leaf go','Press it in my journal'],
 ['Carry a coal home','Warm the empty room'],
 ['Light the other lantern','Row together'],
 ['Leave the rope still','Ring for the missing'],
 ['Open both hands','Scatter a path home'],
 ['Stay until dawn','Share my cloak'],
 ['Let the fox keep it','Throw it once more'],
 ['Keep it by the hearth','Tie it to the collar'],
 ['Answer with two knocks','Say the name aloud']
];
const answered=(r,id)=>r.answers[id]>=0;
function readStory(r,s){
  r.answers=titles.map((_,i)=>Array.isArray(s.answers)&&[0,1].includes(s.answers[i])?s.answers[i]:-1);
  r.replies=validList(s.replies,5).filter(i=>answered(r,i+1));
  r.shared=s.shared===true;r.stillTime=0;r.attuned=false;

  r.scenes=s.scenes===true;
}
function canRead(g,id){
  const r=g.life;
  if(id===0)return true;
  if(id>=1&&id<=5)return g.cleared.includes(id-1);
  if(id===6)return r.shared;
  if(id===7)return r.fetches>0&&r.petDay>=0;
  if(id===8)return r.keepsakes.length>0&&r.camps.includes(0);
  return id===9&&g.stage===5&&['stay','free'].includes(r.choice);
}
function unread(g){
  const r=g.life;
  return [0,...g.cleared.map(i=>i+1),6,7,8,9].filter(i=>canRead(g,i)&&!answered(r,i));
}
function storyHint(g,i){
  const r=g.life;
  if(canRead(g,i))return answered(r,i)?'Replay':'Open';
  if(i<=5)return g.quiet?'Restore '+runes[i-1]+' at '+sites[i-1].name:'Face '+shrines[i-1].boss;
  if(i===6)return 'Sit with '+r.name+' · Listen for 8 s';
  if(i===7)return r.fetches?'Pet '+r.name:'Play a round of Toss cone';
  if(i===8)return r.keepsakes.length?'Light the fire at Reed House':'Follow a fox trail to a keepsake';
  return g.stage===5?'Choose at Reed House':'Return all five voices';
}
function recordAnswer(g,id,value){
  const r=g.life;
  if(g.arena||!['road','ending'].includes(g.phase)||r.ambient||!canRead(g,id)||answered(r,id)||![0,1].includes(value))return false;
  r.answers[id]=value;
  if(id>=6&&id<=8)r.bond=min(6,r.bond+1);
  return true;
}
function shareSilence(g,dt,emit){
  const r=g.life,f=r.fox;
  if(r.shared||r.ambient||g.arena)return;
  if(!g.listening||g.hero.swim||dist(g.hero,f)>2.5){r.stillTime=0;return}
  r.stillTime+=dt;
  if(r.stillTime>=8){
    r.shared=true;emit('breathPair',f.x,f.z);emit('save',g.hero.x,g.hero.z);
  }
}
function secondWind(g,assisted){
  const h=g.hero,r=g.life;
  if(assisted||!r.attuned||!g.arena||g.practice||r.trial||!(h.moonCd||h.thrustCd))return false;
  h.moonCd=h.thrustCd=0;r.attuned=false;return true;
}
function keepsakeLine(r){
  return r.keepsakes.length?keepsakes[r.keepsakes[0]].name.toLowerCase():'little bell';
}
function hasReply(r,i){
  return i>=0&&i<5&&answered(r,i+1)&&!r.replies.includes(i);
}
function afterword(r,i){
  return [
    ['A maple turns once above the river. My son used to bet it would turn twice.','You kept his leaf flat. May I write his name on the back?'],
    ['That coal made it all the way home? Then my kitchen is still in use.','A stranger slept here last night. I heard him snoring through the wall.'],
    ['Two lights on the water. For the first time I was able to turn my back and go inside.','I found two wet oars, one much shorter. Did your little friend help?'],
    ['In the quiet I heard a woman tell her child which step creaks. The tower has visitors again.','Someone rang back from across the valley. We are going there tomorrow.'],
    ['I held very still. A bird stepped onto my thumb. I could feel both feet.','A whole line of sparrows followed me into the kitchen. You can help clean up.']
  ][i][r.answers[i+1]];
}
// Pages have a speaker, a line of dialogue, and a quiet physical sound.
// The fox is heard through the traveller’s recovered memories.
function telling(g,id,pick){
  const r=g.life,n=r.name,a=r.answers,free=r.choice==='free',gift=keepsakeLine(r);
  const fox=n+' · remembered',you='Traveller',silent='In the rain';
  const knocks=['You used to knock twice on the doorpost. Even when the door was open.','Two taps. One for “I am here.” One for “Are you?”'];
  const bond=[6,7,8].filter(i=>answered(r,i)).length;
  const colour=a[0]===1?'blue':'red';
  const local=[
   ['Mio counted the leaves that stuck to his sandals. Three on a school day. A dozen when he took the long way home.',
    'I used to steal one while he slept. In the morning he always accused the wind.',
    'A damp maple leaf slips out from under the door. It has a small, neat bite in it.',
    'The leaf spins past the gate. For a moment Mio laughs at the wind like an old accomplice.',
    'Mio folds your page over the leaf. “Leave a little stem showing. He liked to find things.”'],
   ['After the flood, I kept the kitchen warm for eleven nights. On the twelfth I found two small prints in the ash.',
    'I brought him the last coal. It burnt a hole in your good scarf. I am sorry about that.',
    'Ren opens the stove. There is just enough warmth for one long journey, or one more night.',
    'Ren packs the coal in rice husks. Your companion noses the singed edge of your scarf.',
    'You leave the door unlatched. Before dawn a pair of muddy sandals appears on the step.'],
   ['I heard the ferry come in without him. All the way across, a little bell was knocking against the hull.',
    'I held the rope in my teeth until my jaw went numb. He had tied his lantern to it for her.',
    'Sora lays a spare oar across your knees. The wick in the second lantern is still dry.',
    'The lantern rocks beside its twin. Sora watches their reflections touch before she lets go.',
    'Your oar catches in the reeds. A white muzzle takes the handle and helps you pull.'],
   ['I cut the bell rope when the flood reached the steps. People kept coming back for the sound.',
    'I hid the voices in five bells that night. Every guardian promised to hold one until the waters fell.',
    'The frayed end moves against your wrist. Below the tower, a lamp appears in a ruined window.',
    'A floorboard creaks. A child laughs. Jun lowers his hand and listens to the living.',
    'One low note travels down the steps. From far beyond the gate, a kitchen pan answers.'],
   ['I counted every bird that left. I even wrote down the dates. There was no column for coming back.',
    'It was easier to count footsteps going away. I knew yours by the drag of your left heel.',
    'Hana pours the last seed into your palms. Something small stirs under the eaves.',
    'Three sparrows settle on your hands. Hana tears the last page out and begins again.',
    'A crooked trail of millet leads to the gate. The fox follows it backwards, watching for you.']
  ];
  if(id>=1&&id<=5){
    const i=id-1,m=local[i],order=g.cleared.indexOf(i)+1;
    const act=g.quiet?'The seal opens.':(r.clean.includes(i)?'You lower an unmarked blade.':'You lower your blade.');
    const tie=r.memories.includes(i)?' You recognise the handwriting from the letter.':'';
    return [[shrines[i].name,act+' The '+['first','second','third','fourth','fifth'][order-1]+' sound returns. A note is tucked inside the bell.'+tie,'paper'],
     [sites[i].npc,m[0],'leafFold'],[fox,m[1],'foxBreath'],[silent,m[2],'paper'],
     [sites[i].name,m[pick+3],['leafFold','coal','hull','porcelain','flutter'][i]],
     [fox,order===5?'Five sounds. And you still have not spoken. Will you come home with me?':
      ['','The first night I waited outside. You were afraid of teeth.','The second night you left the door open a finger’s width.','The third night your hand found my ear in the dark.','The fourth night I almost told you whose voice I was carrying.'][order],'breathPair']];
  }
  if(id===0)return [
    ['Reed House','There are two cups on the sill. One is full of rain. The other has been turned over, just as you left it.','porcelain'],
    [silent,'A white fox taps the loose board twice. You try to say its name. Only breath comes out.','twoTaps'],
    [fox,knocks[0],'foxBreath'],
    [you,'There is a bare ring in the fur where a collar used to be. You tear a strip from your travelling clothes.','leafFold'],
    [silent,pick?'A blue knot, the colour of deep water. The fox tucks its nose under your wrist.':'A red knot, bright enough to find in a storm. The fox tests it with one careful shake.','fur'],
    [fox,'You carried me out of the river. I carried something out for you. Follow the five bells and I will give it back.','twoTaps']];
  if(id===6)return [
    ['Under the eaves','For once neither of you is looking down the road. Rain ticks through a hole in the roof.','hull'],
    [fox,'I used to wake and listen for you breathing. Some nights I had to put my nose right here.','foxBreath'],
    [silent,'A cold nose finds the hollow beneath your thumb. The two of you breathe out together.','breathPair'],
    [you,'The rain has almost stopped. A patch of floor beside you is still dry.','leafFold'],
    [fox,pick?'You always gave me the dry half. You thought I didn’t notice.':'When I opened my eyes you were still there. I checked twice.','fur'],
    [silent,g.quiet?'The fox settles against your knee. From now on it curls up closer when you sit.':'Shared breath · Once per duel, a manual deflection refreshes any recovering sword arts.','breathPair']];
  if(id===7)return [
    ['The old game','The pine cone lands between your boots. One of its scales has been polished smooth.','coneLand'],
    [fox,'You used to throw it over the wall. I always took the long way back.','snuffle'],
    [you,'You trace a little crescent in the wood. Two tiny tooth marks. You remember waiting at the gate.','scratch'],
    [fox,'I wanted to hear you call me one more time.','twoTaps'],
    [silent,pick?'The fox catches it on the first bounce and runs the long way round. This time you wait by the gate.':'Your companion hides it in your sleeve. A very poor hiding place. You pretend not to see.','paw'],
    [you,'Your throat still aches. But your laugh comes out almost right.','foxBreath']];
  if(id===8)return [
    ['Reed House','You empty your pocket beside the fire. The '+gift+' rolls to a stop against a pair of tiny paw prints.','coal'],
    [fox,'I walked over the wet clay the morning you laid this floor. You were so angry.','paw'],
    [you,'You find your own thumbprint beside the smaller tracks. A clumsy signature, made together.','scratch'],
    [silent,'A length of cord lies next to the '+gift+'. Where should it live?','leafFold'],
    [fox,pick?'I will carry it. If you lose me in the mist, follow the sound.':'I will know where home is, even when the fire is out.','porcelain'],
    [silent,pick?'A small brass loop holds the gift against the collar. It clicks softly as you walk.':'A little light warms the hearth. Its reflection trembles on the second cup.','coal']];
  const oldFriend=r.replies.length===5?'Five letters hang from the beam. They all start with your name.':answered(r,7)?(a[7]?'A pine cone rolls out from under the gate.':'You find the pine cone in your sleeve.'):knocks[1];
  return [[free?'The open road':'Keeper of Reed House',free?'The last bell comes loose. Wind takes its voice over the pass. You start to follow, then stop.':'Four hearths glow along the valley. You sweep the step and find that your hands are shaking.','hull'],
    [fox,'When I hid the five voices I hid a sixth under my tongue. You had spent yours calling for me in the flood.','foxBreath'],
    [silent,'The fox opens its mouth. You hear your own voice, hoarse and frightened, calling “'+n+'!” across the water.','twoTaps'],
    [you,oldFriend+' This time you can answer.','breathPair'],
    [you,pick?'“'+n+'.” Your voice cracks on the last sound. A warm forehead presses into your palm.':'You knock twice. Two paws answer. “I’m here,” you say, and the words stay.','fur'],
    [fox,bond===3?'I remember that morning, the cone, the '+gift+'. Even without a curse I would have found you.':
      answered(r,0)?'I could have gone anywhere. I kept the '+colour+' thread because I wanted to come back.':'The spell is gone. I am staying for the morning.','leafFold'],
    [free?'Beyond the pass':'One spring later',free?'You set off at daybreak. Two sets of tracks cross the snow. At every bend the first set waits for the second.':'A stranger knocks. You can finally say “Come in.” Beneath the table a white tail sweeps the dust from two pairs of boots.','porcelain']];
}
