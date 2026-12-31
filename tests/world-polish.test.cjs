const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({ImageData:class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}});
for(const file of ['valley','world','living','wild','story','game','../forge/moves','rig','post','ridge','reed','perspective','terrain','ink','shaders']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/'+file+'.js'),'utf8'),ctx);
}
const {journey,STEP,Reed,camera,dryPaws,foxStep,terrain,Batch,worldFS}=vm.runInContext('({journey,STEP,Reed,camera,dryPaws,foxStep,terrain,Batch,worldFS})',ctx);
const game=()=>{const g=journey(true);g.travel();return g};
const place=(g,x,z,y=Reed.land(x,z))=>Object.assign(g.hero,{x,z,y,vx:0,vz:0,vy:0,ground:true});
const clear=(g,p)=>Reed.obstruction(g,p.x,p.z,p.y+.045,p.y+1.63,.28)<1e-7;
test('bell and torii solids stop large movement impulses; gate middle and ring interaction remain open',()=>{
 const g=game(),p=g.hero;
 place(g,1,-5.55,Reed.land(1,-7));
 Reed.move(p,1,-8.5,g);
 assert.ok(p.z>-6.5&&clear(g,p));
 g.action('use');assert.equal(g.reeds.bits&1,1);
 place(g,2.25,7.4,Reed.land(0,6));Reed.move(p,2.25,5,g);
 assert.ok(p.z>6.55&&clear(g,p));
 place(g,0,7.4,Reed.land(0,6));Reed.move(p,0,5,g);assert.ok(p.z<5.1);
});
test('standing bamboo stops movement; low stumps retain their collision but can be jumped',()=>{
 const g=game();const b=g.canes[0],p=g.hero;
 g.canes=[b];place(g,b.x,b.z+.7,b.y);
 Reed.move(p,b.x,b.z-.6,g);
 assert.ok(p.z>b.z+.3&&clear(g,p));
 b.cut={y:.36};place(g,b.x,b.z+.7,b.y);Reed.move(p,b.x,b.z-.6,g);
 assert.ok(p.z>b.z+.3&&clear(g,p));
 place(g,b.x,b.z+.7,b.y+.65);Reed.move(p,b.x,b.z-.6,g);
 assert.ok(p.z<b.z-.5&&clear(g,p));
});
test('a companion stays opaque, avoids a solid stem and covers real distance',()=>{
 const g=game(),f=g.life.fox,h=g.hero;
 g.canes=[];const x=0,z=12.4,y=Reed.land(x,z);
 g.canes=[{x,z,y,r:.1,h:5,cut:null}];
 place(g,.87,11.1);h.angle=0; // desired shoulder is at x=0,z=10.05
 Object.assign(f,{x:0,z:13.15,angle:Math.PI,mode:'follow'});
 assert.equal(dryPaws(g,x,z),false);
 let travel=0;
 for(let i=0;i<360;i++){
  const ox=f.x,oz=f.z;
  foxStep(g,STEP,{rain:.5,snow:false},()=>{});
  assert.ok(dryPaws(g,f.x,f.z),'fox entered a landmark');
  travel+=Math.hypot(f.x-ox,f.z-oz);
 }
 assert.ok(travel>2&&f.z<11,'fox must pass around, not wait indefinitely');
 assert.ok(worldFS.includes('kind!=5')&&worldFS.includes('kind!=8'));
});
test('camera retracts for a cane and eases back out when it is cut',()=>{
 const g=game(),b=g.canes[0];g.canes=[b];
 const p=place(g,b.x,b.z-2.5,b.y);
 const view={p,game:g,yaw:0,pitch:.22,zoom:4.75,dt:1/60,cameraBoom:{},pace:0,time:0,sky:0,waves:[]};
 const a=camera(view,1280,720);
 const boom=view.cameraBoom.distance;
 assert.ok(boom<2.5&&boom>=1.85);
 assert.equal(Reed.obstruction(g,a.eye[0],a.eye[2],a.eye[1]-.13,a.eye[1]+.13,.13),0);
 b.cut={y:.2};
 camera(view,1280,720);assert.ok(view.cameraBoom.distance>boom&&view.cameraBoom.distance<3);
 for(let i=0;i<96;i++)camera(view,1280,720);
 assert.ok(view.cameraBoom.distance>4.7);
});

test('a very close cane shifts the camera to a clear shoulder instead of the traveller’s torso',()=>{
 const g=game(),b=g.canes[0];g.canes=[b];
 const p=place(g,b.x,b.z-.94,b.y);
 const view={p,game:g,yaw:0,pitch:.22,zoom:4.75,dt:1/60,cameraBoom:{},pace:0,time:0,sky:0,waves:[]};
 const a=camera(view,1280,720);
 assert.ok(view.cameraBoom.distance>=1.85);
 assert.ok(Math.abs(view.cameraBoom.offset)>.1);
 assert.equal(Reed.obstruction(g,a.eye[0],a.eye[2],a.eye[1]-.13,a.eye[1]+.13,.13),0);
 b.cut={y:.2};for(let i=0;i<80;i++)camera(view,1280,720);
 assert.ok(Math.abs(view.cameraBoom.offset)<.001);
});

test('grove spatial queries match an independent full stem scan, including cut heights and cell edges',()=>{
 const g=journey(false);g.travel();
 const unindexed={canes:g.canes.slice()};
 for(let i=0;i<g.canes.length;i+=3)g.canes[i].cut={y:.31};
 let seed=117;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<3000;i++){
  const c=g.canes[i%g.canes.length],x=c.x+(rnd()-.5)*1.5,z=c.z+(rnd()-.5)*1.5;
  const y=c.y+rnd()*7-.8,pad=rnd()*.65;
  assert.equal(Reed.obstruction(g,x,z,y,y+.7,pad),Reed.obstruction(unindexed,x,z,y,y+.7,pad));
 }
 // A collection that has been extended takes the full-scan path.
 const extra={x:8.99,z:1.01,y:2,h:4,r:.1,cut:null};
 g.canes.push(extra);
 assert.ok(Reed.obstruction(g,9.01,1.01,2.1,2.8,.15)>0);
});
