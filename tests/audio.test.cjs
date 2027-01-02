const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const code=fs.readFileSync(path.resolve(__dirname,'../src/sound.js'),'utf8');
const soften=Function(code.split('const sound=')[0]+'\nreturn softenBed')();
const buffer=(channels,rate=48000)=>({
  numberOfChannels:channels.length,length:channels[0].length,sampleRate:rate,getChannelData:i=>channels[i]
});
test('softening preserves quiet samples and limits both channels together across the loop',async()=>{
 const a=new Float32Array(48000).fill(.012),b=new Float32Array(48000).fill(-.006);
 await soften(buffer([a,b]));
 assert.equal(a[1234],Math.fround(.012));
 for(const i of [0,13423,47999]){a[i]=.78;b[i]=-1.56}
 await soften(buffer([a,b]));
 for(const i of [0,13423,47999]){
   assert.ok(Math.abs(b[i])<=.27001);
   assert.equal(b[i],-2*a[i]);
 }
 assert.equal(a[0],a.at(-1));
});
const available=spawnSync('ffmpeg',['-version']).status===0;
for(const name of ['rain','brook','grove'])test(name+' has two active channels and bounded transients after processing',{skip:!available},async()=>{
 const file=path.resolve(__dirname,'../assets/'+name+'.mp3');
 const decoded=spawnSync('ffmpeg',['-loglevel','error','-i',file,'-f','f32le','-'],{maxBuffer:40*1024*1024});
 assert.equal(decoded.status,0,decoded.stderr.toString());
 const data=new Float32Array(decoded.stdout.buffer,decoded.stdout.byteOffset,decoded.stdout.length/4);
 const channels=[new Float32Array(data.length/2),new Float32Array(data.length/2)];
 let raw=0;
 for(let i=0;i<data.length;i++){channels[i%2][i>>1]=data[i];raw=Math.max(raw,Math.abs(data[i]))}
 await soften(buffer(channels));
 const levels=channels.map(ch=>{
   let power=0,peak=0;
   for(const x of ch){power+=x*x;peak=Math.max(peak,Math.abs(x))}
   const rms=Math.sqrt(power/ch.length);
   assert.ok(rms>.003&&rms<.05);
   assert.ok(peak<=.27001);
   return [peak,rms];
 });
 const db=v=>(20*Math.log10(v)).toFixed(2);
 assert.ok(Math.abs(db(levels[0][1])-db(levels[1][1]))<1.5);
 console.log(name,'raw peak',db(raw),'processed peak',db(Math.max(...levels.map(v=>v[0]))),'rms L/R',levels.map(v=>db(v[1])),'dBFS');
});
test('sheltered ambience smoothly attenuates exterior beds and restores open-air values',()=>{
 const mix=Function(code.split('const sound=')[0]+'\nreturn shelterMix')();
 const inside=mix(0,15000),outside=mix(1,15000);
 assert.deepEqual(inside,{rain:.46,water:.55,wind:.33,cutoff:3200});
 assert.deepEqual(outside,{rain:1,water:1,wind:1,cutoff:15000});
 let prev=inside;
 for(let i=1;i<=100;i++){
   const n=mix(i/100,15000);
   for(const k of Object.keys(n))assert.ok(n[k]>prev[k]);
   assert.ok(n.cutoff-prev.cutoff<119);prev=n;
 }
 assert.deepEqual(mix(-1,15000),inside);
 assert.deepEqual(mix(2,15000),outside);
});
