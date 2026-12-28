const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({ImageData:class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}});
for(const file of ['valley','world','living','wild','story','game','../forge/moves','rig','post','ridge','reed','perspective']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/'+file+'.js'),'utf8'),ctx);
}
const {journey,STEP,Reed,Post,dist}=vm.runInContext('({journey,STEP,Reed,Post,dist})',ctx);
function play(g,n,v={}){while(n--)g.step(STEP,v)}
function answer(g,i=0){
 const page=g.postScene;assert.ok(page);
 page.page=page.lines.length-1;g.answerPost(i);
}
function visit(g,id,choice=0){Post.place(g,id);g.action('use');answer(g,choice)}
function walk(g,to,r=.34,guide=false){
 const h=g.hero;
 for(let i=0;i<3200;i++){
   if(dist(h,to)<r){play(g,22);return}
   const turn=guide?Post.turn(g,to):to,d=dist(h,turn);
   g.step(STEP,{x:(turn.x-h.x)/d,z:(turn.z-h.z)/d,run:true});
 }
 assert.fail('Stopped at '+[h.x,h.z]+' heading to '+[to.x,to.z]);
}
test('walk up from the Warden, cross both spans and open the shortcut from behind',()=>{
 const g=journey(true),h=g.hero;
 g.travel();Object.assign(h,{x:0,z:-20,y:Reed.land(0,-20)});
 walk(g,Post.stops[0],1.8);
 g.action('use');assert.equal(g.travel(),false);g.answerPost(0);assert.equal(g.post.bits,0);
 answer(g);assert.equal(g.post.bits,1);
 walk(g,{x:0,z:-60});play(g,120,{z:-1});assert.ok(h.z>=-62.21);
 for(const x of [-23,23]){
   walk(g,{x,z:-60});walk(g,{x,z:-76});assert.ok(!h.swim);
   walk(g,{x,z:-60});g.reeds.sky=2;
 }
 walk(g,{x:23,z:-76});walk(g,Post.stops[3],1.95);
 g.action('use');answer(g);
 assert.ok(Post.has(g,3));walk(g,{x:0,z:-76});walk(g,{x:0,z:-60});walk(g,{x:0,z:-76});
 assert.equal(g.post.camp,3);assert.ok(dist(g.life.fox,h)<6);
});
test('compass leads across the gorge both ways and through the final gate',()=>{
 for(const ids of [[1,2,4,5],[6,2,3,7,1,4,5],[1,2,7,4,5]]){
   const g=journey(true);g.toPost();g.action('use');answer(g);
   for(const id of ids){
     walk(g,Post.stops[id],1.95,true);
     g.action('use');answer(g,Post.duels[id]?1:0);assert.ok(Post.has(g,id));
   }
 }
});
test('the letter, both seals and the prison key gate progress in Peaceful walk',()=>{
 const g=journey(true);g.toPost();visit(g,1);assert.equal(g.waypoint,Post.stops[0]);
 visit(g,0);visit(g,1,0);assert.ok(!Post.has(g,1));
 visit(g,1,1);visit(g,4);assert.ok(!Post.has(g,4));
 visit(g,2);visit(g,4,0);assert.ok(!Post.has(g,4));
 visit(g,5);assert.equal(g.post.ending,0);
 Post.place(g,4);play(g,330,{z:-1});assert.ok(g.hero.z>=-109);
 visit(g,4,1);assert.ok(Post.has(g,4)&&!g.arena);
 visit(g,5,2);assert.equal(g.postScene.answers.length,2);assert.equal(g.post.ending,0);
});
test('all three endings persist and revisiting never rewards the bond twice',()=>{
 for(let i=0;i<3;i++){
   const g=journey(true);g.toPost();
   for(let id of [0,2,1,4,6,7])visit(g,id,Post.duels[id]?1:0);
   const bond=g.life.bond;visit(g,5,i);
   assert.equal(g.post.ending,i+1);assert.equal(g.life.bond,bond+1);answer(g);
   const save=g.save();assert.ok(save.onRoute);
   const copy=journey(true,save);copy.toPost();assert.equal(copy.nearby(),Post.stops[5]);
   visit(copy,5);assert.equal(copy.life.bond,g.life.bond);assert.equal(copy.post.ending,i+1);
   assert.ok(copy.travel());assert.equal(copy.save().onRoute,false);
 }
});
test('both finishers award their own seals without modifying Reed or valley victories',()=>{
 const g=journey(false,{cleared:[0]},()=>{},()=>.15);g.toPost();visit(g,0);visit(g,2);
 for(let id of [1,4]){
   visit(g,id);assert.equal(g.arena,Post.duels[id]);
   const h=g.hero,e=g.foes[0];
   assert.ok(h.z<-45&&e.z<h.z);
   Object.assign(e,{hp:1,x:h.x,z:h.z-1.75,wait:5,stun:.6,wind:0});
   g.action('hit');play(g,45);assert.equal(g.phase,'finisher');play(g,350);
   assert.equal(g.phase,'road');assert.equal(g.post.camp,id);assert.ok(Post.has(g,id));
   assert.ok(!g.reeds.won);assert.equal(g.stage,1);
   walk(g,{x:h.x,z:h.z-4});
 }
});
test('the fox guides the player to both memories without spending valley keepsakes',()=>{
 const g=journey(true);g.toPost();visit(g,0);
 for(const id of [6,7]){
   g.order('seek');assert.equal(g.target(),Post.stops[id]);
   const h=g.hero,f=g.life.fox;
   for(let n=0;n<5000&&!(f.dig>.9&&dist(h,f)<1.4);n++){
     const d=dist(h,f);
     g.step(STEP,d<1.2?{}:{x:(f.x-h.x)/d,z:(f.z-h.z)/d});
   }
   assert.ok(f.dig>.9,'fox and traveller at '+[f.x,f.z,h.x,h.z]);
   assert.equal(g.nearby(),Post.stops[id]);g.action('use');answer(g);
   assert.equal(g.life.keepsakes.length,0);assert.ok(Post.has(g,id));
 }
});
