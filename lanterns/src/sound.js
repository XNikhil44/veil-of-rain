// The rain bed plays even when file:// prevents fetch(). All incidental
// sounds are synthesized at the moment of contact, with independent levels.
const sound=(()=>{
  let ac,out,fx,bed,noise,filter,river,master=.75,rain=.8,effects=.64,mute=false;
  const track=document.getElementById('rain');
  // Local file media may be opaque to Web Audio. Let the browser play it
  // directly when opening the unpacked sources via file://.
  const direct=location.protocol==='file:'&&!track.src.startsWith('data:');
  function mixLevels(){
    if(!ac)return;
    const now=ac.currentTime;
    if(direct){track.muted=mute;track.volume=master*rain}
    out.gain.setTargetAtTime(mute?0:master,now,.035);
    bed.gain.setTargetAtTime(rain,now,.04);
    fx.gain.setTargetAtTime(effects,now,.04);
  }
  function start(){
    if(typeof AudioContext==="undefined")return;
    if(!ac){
      ac=new AudioContext();
      out=ac.createGain();fx=ac.createGain();bed=ac.createGain();
      const limiter=ac.createDynamicsCompressor();
      limiter.threshold.value=-14;limiter.ratio.value=4;
      out.connect(limiter).connect(ac.destination);
      fx.connect(out);bed.connect(out);
      filter=ac.createBiquadFilter();filter.frequency.value=14000;
      if(!direct)ac.createMediaElementSource(track).connect(filter).connect(bed);
      noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
      const ch=noise.getChannelData(0);
      for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
      const flow=ac.createBufferSource(),water=ac.createBiquadFilter();
      flow.buffer=noise;flow.loop=true;water.type='bandpass';water.frequency.value=530;water.Q.value=.51;
      river=ac.createGain();river.gain.value=0;
      flow.connect(water).connect(river).connect(bed);flow.start();
      mixLevels();
    }
    ac.resume().catch(()=>{});
    track.play().catch(()=>{});
  }
  function air(x,z,listening=false){
    if(!ac)return;
    let d=min(...bridges.map(b=>abs(z-b)));
    river.gain.setTargetAtTime((listening?.096:.046)*clamp(1-d/8),ac.currentTime,.14);
    let under=min(...shrines.map(b=>hypot(z-b.z,x)));
    filter.frequency.setTargetAtTime(4500+10500*clamp(under/4),ac.currentTime,.18);
  }
  function voice(f,stop,level,span,pan=0,delay=0,wind=false){
    let src=wind?ac.createBufferSource():ac.createOscillator(),tone=src;
    if(wind){
      src.buffer=noise;tone=ac.createBiquadFilter();tone.type='bandpass';tone.Q.value=.77;
      src.connect(tone);
    }
    const now=ac.currentTime+delay,env=ac.createGain(),p=ac.createStereoPanner();
    p.pan.value=clamp(pan,-1,1);
    tone.frequency.setValueAtTime(f,now);
    tone.frequency.exponentialRampToValueAtTime(stop,now+span);
    env.gain.setValueAtTime(0,now);
    env.gain.linearRampToValueAtTime(level,now+min(.015,span*.14));
    env.gain.exponentialRampToValueAtTime(.000015,now+span);
    tone.connect(env).connect(p).connect(fx);
    src.start(now);src.stop(now+span+.03);
  }
  function cue(type,x=0){
    if(!ac||mute)return;
    let pan=clamp(x/6,-.9,.9);
    const tap=(f,k,d)=>voice(f,f*.35,k,d,pan,0,true);
    switch(type){
      case 'foot':case 'wood':
        tap(790+Math.random()*490,.093,.16);
        voice(type==='wood'?204:110,79,.044,.113,pan);
        if(type==='foot')voice(2200,740,.039,.12,pan,.037,true);
        break;
      case 'bamboo':
        voice(413,399,.025,.34,pan);voice(890,744,.009,.23,pan,.028);
        break;
      case 'drop':voice(670,1220,.014,.17,x);voice(1230,1330,.006,.26,x,.034);break;
      case 'dash':tap(790,.16,.38);break;
      case 'slash':tap(2400,.18,.3);voice(640,270,.025,.15,pan);break;
      case 'wound':case 'cut':tap(1090,.26,.22);voice(180,63,.12,.22,pan);break;
      case 'warn':voice(154,271,.044,.56,pan);break;
      case 'guard':case 'parry':
        tap(3700,.136,.12);
        for(let f of [977,1494,2301])voice(f,f,.032,type==='guard'?.23:1.6,pan);
        break;
      case 'bell':case 'clear':case 'release':{
        const f=type==='bell'?167:type==='clear'?332:552;
        for(let [m,k] of [[1,.109],[2.03,.046],[2.72,.025],[4.17,.012]]){
          voice(f*m,f*m*.998,k,4/m**.5,pan);
          voice(f*m+1,f*m,.41*k,5/m**.5,-pan,.12);
        }
      }
    }
  }
  return {start,cue,air,stop(){track.pause();if(ac)ac.suspend()},
    levels(a,b,c,d){master=a;rain=b;effects=c;mute=d;mixLevels()}};
})();
