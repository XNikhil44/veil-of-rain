// Reproducible CPU fallback workload. No DOM, audio or frame scheduling.
const fs=require('node:fs'),{createCanvas,ImageData}=require('@napi-rs/canvas');
const files=Array.from(fs.readFileSync('index.html','utf8').matchAll(/<script src="(.*?)"/g),m=>m[1]);
const code=files.slice(0,files.indexOf('src/app.js')).filter(n=>n!=='src/sound.js').map(f=>fs.readFileSync(f,'utf8')).join('\n');
const document={createElement(){
 const c=createCanvas(1,1),get=c.getContext.bind(c);
 c.getContext=(k,...args)=>k==='webgl2'?null:get(k,...args);
 return c;
}};
let seed=732;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
new Function('document','ImageData','fs','createCanvas',code+`
const out=createCanvas(540,304),ctx=out.getContext('2d');
for(const fight of [false,true]){
 const ink=process.argv.includes('--ink');
 let g=journey(false,null,(k,x,z,n)=>{thirdPerson.event(g,k,x,z,n)});
 g.life.light=3;g.life.weather=1;g.follow=true;
 if(fight){Object.assign(g.hero,{x:dojo.x,z:dojo.z});g.action('use')}
 if(ink)RainScript.start(g,fight);
 thirdPerson.reset(g);
 const times=[];
 for(let j=0;j<126;j++){
   for(let k=0;k<2;k++){
     if(fight&&g.foes[0].wind>0&&g.foes[0].wind<.1&&!g.hero.guard)g.action('guard');
     g.step(STEP,fight?{}:{z:-1});
   }
   const start=performance.now();
   thirdPerson.draw(ctx,g,g.time,1/60,false);
   if(j>=26)times.push(performance.now()-start);
   if(process.env.SHOTS&&[10,72,98,124].includes(j))fs.writeFileSync(process.env.SHOTS+Number(fight)+'-'+j+'.png',out.toBuffer('image/png'));
 }
 times.sort((a,b)=>a-b);
 console.log(fight?'dojo':'walk','ms, p50 / p95',times[49].toFixed(2),times[94].toFixed(2));
}`)(document,ImageData,fs,createCanvas);
