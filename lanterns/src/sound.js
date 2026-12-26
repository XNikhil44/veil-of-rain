// The rain bed plays even when file:// prevents fetch(). All incidental
// sounds are synthesized at the moment of contact, with independent levels.
const sound=(()=>{
  let ac,out,fx,bed,noise,filter,master=.75,rain=.8,effects=.64,mute=false;
  const track=document.getElementById('rain');
  const layers=['brook','grove'].map(id=>({media:document.getElementById(id),level:0}));
  // Local file media may be opaque to Web Audio. Let the browser play it
  // directly when opening the unpacked sources via file://.
  const direct=location.protocol==='file:'&&!track.src.startsWith('data:');
  function mixLevels(){
    if(!ac)return;
    const now=ac.currentTime;
    if(direct){track.muted=mute;track.volume=master*rain}
    for(let layer of layers)if(direct){
      layer.media.muted=mute;layer.media.volume=master*rain*layer.level;
    }
    out.gain.setTargetAtTime(mute?0:master,now,.035);
    bed.gain.setTargetAtTime(rain,now,.04);
    fx.gain.setTargetAtTime(effects,now,.04);
  }
  function start(){
    if(typeof AudioContext==="undefined")return;
    if(!ac){
      ac=new AudioContext({latencyHint:'interactive'});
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
      for(let layer of layers)if(!direct){
        layer.gain=ac.createGain();layer.gain.gain.value=0;
        ac.createMediaElementSource(layer.media).connect(layer.gain).connect(bed);
      }
      mixLevels();
    }
    ac.resume().catch(()=>{});
    for(let m of [track,...layers.map(l=>l.media)])m.play().catch(()=>{});
  }
  function air(x,z,listening=false){
    if(!ac)return;
    let d=min(...bridges.map(b=>abs(z-b)));
    d=min(d,...springs.map(p=>hypot(x-p.x,z-p.z)));
    const strength=listening?.95:.59;
    const levels=[strength*clamp(1-d/10),strength*clamp(1-abs(z+40)/15)];
    layers.forEach((layer,i)=>{
      if(direct){
        layer.level+=(levels[i]-layer.level)*.055;
        layer.media.volume=master*rain*layer.level;
      }else layer.gain.gain.setTargetAtTime(levels[i],ac.currentTime,.28);
    });
    let under=min(...shrines.map(b=>hypot(z-b.z,x-b.x)));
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
    env.gain.linearRampToValueAtTime(level,now+min(.004,span*.14));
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
      case 'drink':tap(320,.08,.37);break;
      case 'found':case 'spring':case 'healed':
        voice(872,871,.025,1.8,pan);voice(1749,1749,.012,1,pan,.036);break;
      case 'riposte':tap(1400,.17,.23);voice(250,62,.115,.27,pan);break;
      case 'wound':case 'cut':tap(1090,.26,.22);voice(180,63,.12,.22,pan);break;
      case 'warn':voice(154,271,.044,.56,pan);break;
      case 'guard':tap(1300,.075,.12);break;
      case 'draw':case 'sheathe':
        tap(type==='draw'?3100:1550,.12,.42);
        voice(1730,1680,.027,.38,pan,.035);
        break;
      case 'thrust':case 'evade':
        voice(1840,220,.14,.34,pan,0,true);
        voice(314,620,.03,.21,-pan,.02);break;
      case 'moon':
        voice(1220,328,.15,.35,-.61,0,true);
        voice(1960,340,.11,.37,.61,.13,true);break;
      case 'pull':
        voice(1140,270,.08,.24,pan,0,true);
        voice(1580,1370,.017,.48,-pan,.04);break;
      case 'slice':
        voice(4040,320,.19,.44,-.39,0,true);
        voice(220,55,.13,.51,.38,.025);
        voice(1825,1819,.033,1.27,.33,.026);break;
      case 'break':case 'stagger':case 'block':case 'counter':
        tap(1850,.19,.18);voice(331,162,.069,.24,pan);
        voice(1361,1348,.033,.4,pan,.015);break;
      case 'auto':case 'bind':case 'parry':
        voice(3286,3274,.054,.42,pan);voice(2317,2314,.041,.39,-pan,.02);
        tap(3700,.136,.12);
        for(let f of [977,1494,2301])voice(f,f,.032,1.34,pan);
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
  return {start,cue,air,stop(){track.pause();layers.forEach(l=>l.media.pause());if(ac)ac.suspend()},
    levels(a,b,c,d){master=a;rain=b;effects=c;mute=d;mixLevels()}};
})();
