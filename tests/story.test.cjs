const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=['valley','world','living','wild','story','game','post','ridge','reed','../forge/moves','rig']
 .map(f=>fs.readFileSync(path.resolve(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
const {journey,STEP,shrines,camps,sites,telling,afterword,canRead,recordAnswer,unread,secondWind,companion}=
 Function('ImageData',src+'\nreturn {journey,STEP,shrines,camps,sites,telling,afterword,canRead,recordAnswer,unread,secondWind,companion}')(class {data=new Uint8Array(4)});
function wait(g,n){while(n-->0)g.step(STEP)}
test('old saves retain their path, fox and bell order without inventing answers',()=>{
 const g=journey(true,{cleared:[3,1],life:{name:'Suzu',bond:4,keepsakes:[1]}});
 assert.deepEqual(unread(g),[0,4,2]);assert.equal(g.life.bond,4);
 assert.ok(!recordAnswer(g,1,1));assert.ok(recordAnswer(g,4,0));
 assert.match(telling(g,4,0)[0][1],/first/);
 assert.match(telling(g,2,1)[0][1],/second/);
 const before=g.save();assert.ok(!recordAnswer(g,4,1));
 assert.ok(recordAnswer(g,2,1));assert.equal(before.life.answers[2],-1);
 const reloaded=journey(true,before);assert.equal(reloaded.life.name,'Suzu');
 assert.deepEqual(unread(reloaded),[0,2]);
});
test('shared breathing needs continuous quiet time together and grants bond once',()=>{
 const events=[],g=journey(true,null,k=>events.push(k));
 g.action('listen');wait(g,700);assert.ok(!canRead(g,6));
 g.action('listen');wait(g,10);g.action('listen');wait(g,380);assert.ok(!canRead(g,6));
 wait(g,780);assert.ok(canRead(g,6));assert.equal(events.filter(k=>k==='breathPair').length,1);
 assert.ok(recordAnswer(g,6,1));assert.ok(!recordAnswer(g,6,0));
 const next=journey(true,g.save());assert.equal(next.life.bond,1);
 assert.equal(next.life.answers[6],1);assert.ok(canRead(next,6));
});
test('a pet and completed fetch, and a keepsake at a lit hearth unlock separate memories',()=>{
 const g=journey(true);
 assert.ok(!canRead(g,7)&&!canRead(g,8));
 g.order('fetch');wait(g,550);assert.ok(!canRead(g,7));
 companion(g,'pet');wait(g,400);assert.ok(canRead(g,7));assert.ok(recordAnswer(g,7,0));
 g.order('seek');let f=g.life.fox;
 for(let i=0;i<700&&g.nearby()!==f.lead;i++)g.step(STEP,Math.hypot(g.hero.x-f.lead.x,g.hero.z-f.lead.z)<.85?{}:{x:-.59,z:-.76});
 g.action('use');assert.equal(g.life.keepsakes.length,1);
 assert.ok(!canRead(g,8));Object.assign(g.hero,{x:3,z:2});g.action('use');
 assert.ok(canRead(g,8));assert.match(telling(g,8,1)[0][1],/cedar cone/);
 assert.ok(recordAnswer(g,8,1));assert.equal(g.life.bond,3);
});
test('a keeper remembers the answer, including when the player visits after a reload',()=>{
 for(const a of [0,1]){
   const lines=[],g=journey(false,{cleared:[0],life:{met:[0]}},(k,x,z,n)=>{if(k==='story')lines.push(n)});
   recordAnswer(g,1,a);Object.assign(g.hero,{x:sites[0].x,z:sites[0].z});g.action('use');
   assert.equal(lines.at(-1),'Mio · '+afterword(g.life,0));
   assert.equal(afterword(journey(false,g.save()).life,0),afterword(g.life,0));
   assert.deepEqual(g.save().life.replies,[0]);assert.ok(!g.arena);
   g.action('use');assert.ok(g.arena.outpost);
 }
});
test('all replies have complete text for either mode and both endings',()=>{
 for(const quiet of [false,true])for(const choice of ['free','stay'])for(const answer of [0,1]){
   const g=journey(quiet,{cleared:[4,2,1,0,3],life:{choice,shared:true,fetches:2,petDay:0,camps:[0],keepsakes:[5],name:'Kiri',bond:5}});
   for(let i=0;i<10;i++){
     const rows=telling(g,i,answer);assert.ok(rows.length>=6);
     assert.ok(rows.every(row=>row.length===3&&row.every(s=>s&&!s.includes('undefined'))));
     assert.ok(recordAnswer(g,i,answer));
   }
   assert.deepEqual(unread(g),[]);assert.equal(g.life.bond,6);
   const last=telling(g,9,answer);
   assert.match(last[2][1],/Kiri/);assert.match(last[5][1],/tile charm/);
   assert.match(last.at(-1)[1],choice==='free'?/tracks/:/Come in/);
 }
});
test('a fifth bell can be recorded during the ending transition before the final decision',()=>{
 const g=journey(true,{cleared:[1,2,3,4],life:{solved:[0]}});
 Object.assign(g.hero,{x:0,z:-13});g.action('use');
 assert.equal(g.phase,'ending');assert.ok(recordAnswer(g,1,0));assert.ok(!canRead(g,9));
});
test('an actual manual parry refreshes recovering arts once per campaign fight',()=>{
 const events=[],g=journey(false,{life:{shared:true,answers:[-1,-1,-1,-1,-1,-1,1]}},k=>events.push(k));
 const h=g.hero;Object.assign(h,{x:0,z:-12});g.action('use');assert.ok(g.life.attuned);
 assert.equal(secondWind(g,false),false);
 h.thrustCd=2;h.moonCd=4;
 assert.equal(secondWind(g,true),false);
 const e=g.foes[0];Object.assign(e,{x:h.x,z:h.z-1.84,angle:0,wind:.08,duration:1,reach:3,arc:1.4,move:'cut',turn:1});
 g.action('guard');wait(g,17);assert.equal(g.parries,1);
 assert.deepEqual([h.thrustCd,h.moonCd],[0,0]);assert.ok(events.includes('attuned'));
 h.moonCd=4;assert.equal(secondWind(g,false),false);assert.equal(h.moonCd,4);
 assert.ok(!recordAnswer(g,0,1));
});
test('practice, ambient mode and boss rush cannot earn or spend story bonuses',()=>{
 const g=journey(false,{cleared:[0,1,2,3,4],life:{shared:true,answers:[-1,-1,-1,-1,-1,-1,0]}});
 g.life.ambient=true;assert.ok(!recordAnswer(g,0,0));g.life.ambient=false;
 assert.ok(g.trial('rush'));assert.ok(!g.life.attuned);
 g.hero.moonCd=4;assert.ok(!secondWind(g,false));
 g.life.trial='';g.practice=true;g.life.attuned=true;assert.ok(!secondWind(g,false));
});
