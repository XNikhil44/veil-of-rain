const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['valley','world','living','wild','story','game','post','ridge','reed','../forge/moves','rig','ink'].map(k=>fs.readFileSync(path.resolve(__dirname,'../src/'+k+'.js'),'utf8')).join('\n');
const {journey,STEP,RainScript,dojo,House,cutPath}=Function('ImageData',src+';return {journey,STEP,RainScript,dojo,House,cutPath}')(class {data=new Uint8Array(4)});
function drill(){
 const g=journey(false,null,(...a)=>RainScript.cue(g,...a),()=>.32);
 Object.assign(g.hero,dojo);g.action('use');RainScript.start(g,true);return g;
}
function play(g,n,v){while(n--)g.step(STEP,v)}
test('a real step, manual guard and buffered riposte finish the ink duel without writing progress',()=>{
 const g=drill();
 play(g,42,{x:.8});assert.ok(g.ink.step);
 const e=g.foes[0];
 for(let i=0;i<420&&(!e.wind||e.wind>.09);i++)g.step(STEP);
 g.action('guard');play(g,13);
 assert.ok(g.ink.guard);assert.ok(g.hero.riposte);
 g.action('hit');play(g,28);
 assert.ok(g.ink.answer);assert.ok(!('ink' in g.save()));
 assert.equal(g.stage,0);assert.equal(g.hero.hp,100);
 const plan=e.plan;assert.ok(plan);
 assert.ok(RainScript.forecast(g).includes(plan));
 play(g,80);assert.ok(e.wind);assert.equal(e.move,plan);
 assert.equal(RainScript.forecast(g),'');
});
test('auto guard and a fox paw cannot complete the manual challenge',()=>{
 const g=drill();
 RainScript.cue(g,'paw',g.hero.x,g.hero.z);
 assert.equal(g.ink.step,false);
 g.assist=true;play(g,44,{x:1});
 for(let i=0;i<360&&!g.parries;i++)g.step(STEP);
 assert.ok(g.parries);g.action('hit');play(g,25);
 assert.equal(g.ink.guard,false);assert.equal(g.ink.answer,false);
});
test('ink memory is bounded, projected in world space, and expires at rest',()=>{
 const g=drill(),cam={sizeV:[200,200],scaleV:[1,1],eye:[7,1,4],rightV:[1,0,0],upV:[0,1,0],forwardV:[0,0,-1]};
 for(let i=0;i<70;i++)RainScript.cue(g,'wood',7,0);
 assert.equal(g.ink.waves.length,10);
 const marks=()=>RainScript.marks(g,cam,false).dots;
 assert.equal(marks().length,4);assert.equal(marks()[0][0],100);
 cam.eye[0]=8;assert.equal(marks()[0][0],75);
 g.time+=4;assert.equal(marks().length,0);
});
test('tap close to the floor starts the next jump on landing, spending energy once',()=>{
 const g=drill(),p=g.hero;g.action('jump');
 play(g,74);assert.ok(p.jumpV<0&&p.lift>0);
 const energy=p.energy;g.action('jump',{x:1});assert.equal(p.energy,energy);
 play(g,9);assert.ok(p.jumpV>0&&p.vx>0&&p.energy<energy-10);
});
test('guard at end of stun waits, then opens with the full timing window',()=>{
 const g=drill(),p=g.hero;
 p.stun=.05;g.action('guard');play(g,4);assert.equal(p.guard,0);
 play(g,3);assert.ok(p.guard>.13);
});
test('first step does not create NaN timers and stairs cannot trigger the bath',()=>{
 const g=journey(true,{life:{camps:[0]}});
 play(g,3);for(const [k,v] of Object.entries(g.hero))if(typeof v==='number')assert.ok(Number.isFinite(v),k);
 g.loft=true;Object.assign(g.hero,{x:9.001,z:-7.2});
 assert.ok(House.ramp(g.hero.x,g.hero.z));assert.equal(g.nearby(),null);
});
test('guard can transition to a paid dodge without resetting its cooldown',()=>{
 const g=drill(),h=g.hero;
 g.action('guard');const wait=h.guardWait;
 g.action('dodge',{x:1});
 assert.equal(h.guard,0);assert.ok(h.dash);assert.equal(h.energy,74);
 assert.equal(h.guardWait,wait);
 const b=drill();b.hero.energy=3;b.action('guard');b.action('dodge',{x:1});
 assert.ok(b.hero.guard);assert.equal(b.hero.dash,0);assert.equal(b.hero.energy,3);
});
test('blade angles and grip share a tangent on both sides of impact',()=>{
 const dt=1e-6;
 for(const p of [{windTime:.061},{art:'heavy',windTime:.31},{move:'sweep',kind:'reed',duration:.48},{art:'moon',windTime:.19},{art:'thrust',windTime:.16},{airMove:'leap'}]){
   const a=cutPath(p,1,-dt),b=cutPath(p,1,0),c=cutPath(p,1,dt);
   for(let i=0;i<6;i++)assert.ok(Math.abs((b[i]-a[i])/dt-(c[i]-b[i])/dt)<.01);
 }
});
test('turn load eases out at rest and cannot move a planted character',()=>{
 const g=journey(),h=g.hero;
 play(g,12,{x:1});assert.ok(h.balance.x>0);
 play(g,11,{x:-1});assert.ok(h.balance.x<0);
 play(g,130,{});const x=h.x;
 assert.ok(Math.abs(h.balance.x)<.0001);
 play(g,25,{});assert.equal(x,h.x);
});
test('Rain Script retains highlight steps, lifts dark fabric and reduces hatch contrast',()=>{
 const g=journey();RainScript.start(g);g.ink.waves=[];
 function block(l){
   const v=new Uint32Array(30).fill(0xff000000|l*65793);
   RainScript.print(v,{sizeV:[5,6]},g,false);
   return Array.from(v,q=>q>>8&255);
 }
 const dark=block(22),paper=block(200);
 assert.ok(Math.min(...dark)>22);
 assert.ok(Math.max(...dark)-Math.min(...dark)<8);
 assert.ok(Math.max(...paper)<Math.min(...block(240)));
});
