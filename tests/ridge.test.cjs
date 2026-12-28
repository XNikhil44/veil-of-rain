const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({ImageData:class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}});
for(const file of ['valley','world','living','wild','story','game','../forge/moves','rig','post','ridge','reed','perspective']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/'+file+'.js'),'utf8'),ctx);
}
const {journey,STEP,Reed,Ridge,Post,dist,signature}=vm.runInContext('({journey,STEP,Reed,Ridge,Post,dist,signature})',ctx);
function play(g,n,v={}){while(n--)g.step(STEP,v)}
function enter(quiet=true,s=null){
 const g=journey(quiet,s,()=>{},()=>.15);g.toRidge();return g;
}
function answer(g,i=0){
 const p=g.postScene;assert.ok(p?.ridge);
 p.page=p.lines.length-1;g.answerPost(i);
}
function use(g,i=0){g.action('use');answer(g,i)}
function go(g,to){
 const h=g.hero;
 for(let i=0;i<4800;i++){
   if(dist(h,to)<1.86){play(g,22);return}
   const dest=Ridge.turn(g,to);
   if(dest.type==='ring'&&dist(dest,h)<3.8){
     play(g,19);g.action('use');assert.ok(g.line);
     play(g,160);continue;
   }
   const d=dist(h,dest);
   g.step(STEP,{x:(dest.x-h.x)/d,z:(dest.z-h.z)/d,run:true});
 }
 assert.fail('Lost at '+[h.x,h.z,to.name]);
}
test('Cloudbreak routes through all four hooks in both directions and restores both hidden camps',()=>{
 let g=enter();use(g);
 for(const id of [4,5,1,2,3,0]){
   go(g,Ridge.stops[id]);assert.equal(g.nearby(),Ridge.stops[id]);
   use(g,id===1?1:id===3?2:0);if(id===3)answer(g);
   assert.ok(Ridge.has(g,id));assert.equal(g.ridge.camp,id);
   g=enter(true,g.save());assert.equal(g.nearby(),Ridge.stops[id]);
   assert.ok(dist(g.life.fox,g.hero)<2);
 }
 assert.equal(g.ridge.end,3);assert.equal(g.post.bits,0);
});
test('a locked grapple cannot launch, walking or jumping cannot bypass a chasm',()=>{
 const g=enter(),h=g.hero;
 Object.assign(h,{z:-194});g.action('use');assert.ok(!g.line);
 g.action('jump');play(g,128,{z:-1,run:true});assert.ok(h.z>=-196.55);
 Ridge.place(g,0);use(g);h.z=-194;g.action('use');
 assert.ok(g.line);assert.equal(g.travel(),false);assert.equal(g.toPost(),false);
 play(g,80,{z:-1});assert.ok(h.y>10);g.action('jump');g.action('use');play(g,80);
 assert.equal(h.y,10);assert.ok(!g.line&&h.ground);
 Object.assign(h,{x:12,z:-265});g.action('use');assert.ok(!g.line);assert.equal(g.waypoint,Ridge.stops[1]);
});
test('sneak attack checks the sentry facing, timing and distance, then persists once',()=>{
 const g=enter(false);use(g);
 const h=g.hero;h.z=-170;
 const p=Ridge.patrol(g);
 Object.assign(h,{x:p.x,z:p.z+1.72});
 g.action('stealth');assert.ok(Ridge.patrol(g).behind);g.action('hit');
 assert.ok(g.execution);play(g,47);assert.ok(h.swing);assert.ok(!Ridge.has(g,6));
 play(g,75);assert.ok(!g.execution&&!g.arena);assert.equal(g.ridge.silent,64);
 const copy=enter(false,g.save());copy.hero.z=-172;
 assert.ok(!Ridge.patrol(copy));assert.equal(copy.ridge.camp,0);
});
test('alert builds only while exposed and starts a normal duel',()=>{
 const g=enter(false);use(g);
 g.hero.z=-177;g.action('stealth');g.action('hit');assert.ok(!g.execution);
 play(g,29);assert.ok(g.alarm>0&&!g.arena);
 g.hero.z=-187;play(g,64);assert.equal(g.alarm,0);
 g.hero.z=-176;play(g,125);assert.equal(g.arena,Ridge.duels[6]);
 assert.ok(!g.life.stealth);
});
test('the two bosses have different phase mechanics and cannot clear other chapters',()=>{
 const g=enter(false,{cleared:[2],post:{bits:55,camp:5,ending:3}});
 assert.equal(g.post.ending,3);g.action('use');assert.match(g.postScene.lines[0],/paw print/);answer(g);
 for(const id of [1,2]){
   Ridge.place(g,id);use(g);const e=g.foes[0],h=g.hero;
   assert.equal(g.arena,Ridge.duels[id]);e.hp=1;e.move='cut';e.turn=2;
   signature(g,e,()=>{});assert.equal(e.stage,3);
   if(id===1)assert.ok(e.follow);else assert.equal(g.life.zones.length,3);
   Object.assign(e,{x:h.x,z:h.z-1.75,wait:5,stun:.6,wind:0});
   g.action('hit');play(g,43);assert.equal(g.phase,'finisher');play(g,351);
   assert.ok(Ridge.has(g,id)&&!g.arena);assert.equal(g.life.zones.length,0);
   assert.ok(!g.reeds.won);assert.equal(g.post.bits,55);assert.equal(g.stage,1);
 }
});
test('the archive requires both knots, optional clues unlock only the third answer',()=>{
 for(let i=0;i<2;i++){
   const g=enter();use(g);Ridge.place(g,3);use(g);assert.equal(g.ridge.end,0);
   Ridge.place(g,1);use(g,0);assert.ok(!Ridge.has(g,1));use(g,1);
   Ridge.place(g,2);use(g,1);assert.ok(!Ridge.has(g,2));use(g,0);
   Ridge.place(g,3);g.action('use');assert.equal(g.postScene.answers.length,2);answer(g,i);answer(g);
   const copy=enter(true,g.save());assert.equal(copy.ridge.end,i+1);
   assert.equal(copy.nearby(),Ridge.stops[3]);assert.ok(copy.travel());assert.equal(copy.save().onRidge,false);
 }
});
test('the completed Last Post tower connects to Cloudbreak without replacing its ending',()=>{
 const g=journey(false,{post:{bits:55,camp:5,ending:2}});
 g.toPost();g.action('use');g.answerPost(1);
 assert.ok(Ridge.active(g));assert.equal(g.post.ending,2);
 assert.ok(g.save().onRidge&&!g.save().onRoute);
 g.toPost();assert.equal(g.nearby(),Post.stops[5]);
});
test('find a trail guides the fox to an anchor and recalls it on the other bank',()=>{
 const g=enter();use(g);g.order('seek');
 assert.equal(g.target(),Ridge.rings[4]);
 go(g,Ridge.rings[4]);g.action('use');play(g,165);
 assert.ok(!g.life.fox.lead&&dist(g.hero,g.life.fox)<2);
 g.order('seek');assert.equal(g.target(),Ridge.stops[4]);
 go(g,Ridge.stops[4]);use(g);assert.ok(Ridge.has(g,4));
 assert.equal(g.life.keepsakes.length,0);
});
test('default compass advances on its own from the opening kite to the archive',()=>{
 const g=enter();
 for(let id=0;id<4;id++){
   assert.equal(g.target(),Ridge.stops[id]);
   go(g,g.target());use(g,id===1?1:0);
 }
 assert.ok(g.ridge.end);answer(g);assert.equal(g.target(),Ridge.stops[0]);
});
test('each direction starts and ends continuously with one latch, landing and grounded recovery',()=>{
 for(const ring of Ridge.rings){
   const events=[],g=journey(true,null,(type)=>events.push(type),()=>.15);
   g.toRidge();g.ridge.bits=3;
   const h=g.hero,[x,z]=ring.to;
   Object.assign(h,{x:ring.x,z:ring.z,y:Ridge.ground(ring.x,ring.z),angle:1.1});
   g.action('use');assert.equal(h.angle,1.1);assert.ok(g.line);
   let tucked=false;
   for(let i=0;i<160&&g.line;i++){
     const {x:X,y:Y,z:Z,angle}=h;
     const pose=Ridge.heroPose(g);assert.deepEqual(Ridge.heroPose(g),pose);
     if(pose.feet[1][1]>.28&&pose.feet[-1][0]<-.32)tucked=true;
     g.step(STEP);
     assert.ok(Math.hypot(X-h.x,Y-h.y,Z-h.z)<.37);
     assert.ok(Math.abs(h.angle-angle)<.19);
   }
   assert.ok(tucked&&h.ground&&!g.line&&h.landing);
   assert.equal(h.x,x);assert.equal(h.z,z);assert.equal(h.y,Ridge.ground(x,z));
   for(const type of ['hook','land'])assert.equal(events.filter(a=>a===type).length,1);
 }
});
test('sentry sequence has one draw, cut, kneel and sheathe even with repeated commands',()=>{
 const events=[],g=journey(false,null,type=>events.push(type),()=>.15);
 g.toRidge();const h=g.hero;h.z=-170;
 const p=Ridge.patrol(g);
 Object.assign(h,{x:p.x,z:p.z+2.3,angle:0});g.action('stealth');g.action('hit');
 assert.equal(h.angle,0);
 let last=Ridge.heroPose(g);
 for(let i=0;i<122&&g.execution;i++){
   const {x,z,angle}=h;
   g.action('hit');g.action('jump');g.step(STEP);
   assert.ok(Math.abs(h.angle-angle)<.19&&Math.hypot(x-h.x,z-h.z)<.07);
   if(!g.execution)break;
   const pose=Ridge.heroPose(g);
   assert.ok(Math.abs(pose.blade-last.blade)<.16);
   assert.ok(pose.drop>=0&&pose.drop<.23);last=pose;
 }
 assert.deepEqual(events.filter(x=>['draw','slash','knee','sheathe'].includes(x)),['draw','slash','knee','sheathe']);
 assert.ok(h.ground&&!g.execution&&g.life.sheathe===1);
});
