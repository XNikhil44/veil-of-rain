// Rotate world offsets onto the listener's horizontal camera axes.
function ear(dx,dz,yaw){
  const side=dx*cos(yaw)+dz*sin(yaw),front=dx*sin(yaw)-dz*cos(yaw);
  const d=hypot(side,front);
  return {pan:.88*side/(1.18+d),gain:1/(1+.113*max(0,d-1)),rear:clamp(-front/(1+d))};
}
// The rain bed plays even when file:// prevents fetch(). All incidental
// sounds are synthesized at the moment of contact, with independent levels.
// Apply a single gain envelope to both channels of decoded ambience.
// Interpolate between 10 ms blocks with one block of lookahead. No work
// per audio callback, no extra copy of the decoded tracks.
async function softenBed(buffer){
  const n=buffer.length,block=Math.max(1,Math.round(buffer.sampleRate*.01));
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
  const gain=new Float32Array(Math.ceil(n/block));
  for(let k=0;k<gain.length;k++){
    const start=k*block,end=Math.min(n,start+block);
    let peak=0;
    for(const ch of channels)for(let i=start;i<end;i++)peak=Math.max(peak,Math.abs(ch[i]));
    // Leave the noise floor intact, compress short spikes above -14 dBFS.
    gain[k]=peak>.2?(.2+.07*Math.tanh((peak-.2)/.1))/peak:1;
    if(k%1024===1023)await new Promise(done=>setTimeout(done,0));
  }
  // Both ends of each block must be below its ceiling, even at the loop.
  const wrap=i=>(i+gain.length)%gain.length;
  let scale=1;
  for(let k=-32;k<gain.length;k++){
    const next=Math.min(gain[wrap(k)],gain[wrap(k+1)],scale+(1-scale)*.16);
    if(k>=0&&(scale!==1||next!==1)){
      const first=k*block,end=Math.min(n,first+block),slope=(next-scale)/(end-first);
      for(const ch of channels)for(let i=first;i<end;i++)ch[i]*=scale+slope*(i-first);
    }
    scale=next;
    if(k>=0&&k%1024===1023)await new Promise(done=>setTimeout(done,0));
  }
}
// Keep the outdoor beds audible through the walls without toggling a
// low-pass filter at the first nonzero fraction of the door animation.
function shelterMix(exposure,cutoff){
  const k=Math.max(0,Math.min(1,exposure));
  return {rain:.46+.54*k,water:.55+.45*k,wind:.33+.67*k,cutoff:3200+(cutoff-3200)*k};
}
const sound=(()=>{
  let ac,out,fx,bed,noise,filter,master=.75,rain=.8,effects=.64,mute=false;
  let silence=0,weatherGain,sceneGain,output,wet=.7;
  const mix={rain:1,wind:.85,water:.8,fire:.8,chimes:.65,wild:.8,thunder:.48};
  const next={};
  const track=document.getElementById('rain');
  const layers=['brook','grove'].map(id=>({media:document.getElementById(id),level:0}));
  // Local file media may be opaque to Web Audio. Let the browser play it
  // directly when opening the unpacked sources via file://.
  let direct=location.protocol==='file:'&&!track.src.startsWith('data:');
  let duck,stereoBus,channels,check,earSamples;
  let probe,samples,blocked=false,loading=0,fallbacks=0,playing=false,epoch=0;
  const media=[track,...layers.map(l=>l.media)];
  // A single audio clock drives all three beds. Decoding the portable
  // edition directly also avoids media element autoplay and CORS silence.
  async function loop(m,destination,i){
    loading++;
    let source=ac.createBufferSource(),bus=destination;
    try{
      if(!ac.decodeAudioData)throw Error('No decoder');
      let bytes;
      if(m.src.startsWith('data:')){
        const binary=atob(m.src.slice(m.src.indexOf(',')+1));
        const data=new Uint8Array(binary.length);
        for(let j=0;j<data.length;j++)data[j]=binary.charCodeAt(j);
        bytes=data.buffer;
      }else{
        const reply=await fetch(m.src,{signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(9000):undefined});
        if(!reply.ok)throw Error('Audio unavailable');
        bytes=await reply.arrayBuffer();
      }
      const buffer=await ac.decodeAudioData(bytes);
      if(!buffer||!buffer.length)throw Error('Empty track');
      await softenBed(buffer);
      source.buffer=buffer;
    }catch{
      // A failed layer gets a quiet, band-limited wash. It still uses
      // that layer's mixer, panner and master controls.
      fallbacks++;
      const colour=ac.createBiquadFilter(),level=ac.createGain();
      colour.type='bandpass';colour.frequency.value=[3200,980,380][i];
      colour.Q.value=.63;level.gain.value=[.068,.112,.124][i];
      colour.connect(level).connect(destination);bus=colour;source.buffer=noise;
    }finally{loading--}
    source.loop=true;source.connect(bus);source.start(ac.currentTime,i*.51);
  }
  function signal(){
    let rms=0;
    if(probe){
      probe.getFloatTimeDomainData(samples);
      for(let v of samples)rms+=v*v;
      rms=Math.sqrt(rms/samples.length);
    }
    const state=mute||!master||!rain?'Muted':blocked||!playing||ac&&ac.state&&ac.state!=='running'?'Enable sound':
      loading?'Loading sound':fallbacks?'Soft ambience':direct?'Audio on':rms>.00001?'Live':'Quiet';
    return {rms,state};
  }
  function mixLevels(){
    if(!ac&&!direct)return;
    const now=ac?.currentTime;
    if(direct){track.muted=mute;track.volume=master*rain*wet*mix.rain}
    for(let layer of layers)if(direct){
      layer.media.muted=mute;layer.media.volume=master*rain*layer.level;
    }
    if(!ac)return;
    if(mute||!master)cancelTest();
    out.gain.setTargetAtTime(mute?0:master,now,.035);
    bed.gain.setTargetAtTime(rain,now,.04);
    fx.gain.setTargetAtTime(effects,now,.04);
  }
  function stereo(){
    // Keep mono playback on older Web Audio implementations.
    return ac.createStereoPanner?ac.createStereoPanner():ac.createGain();
  }
  function start(){
    const token=++epoch;
    playing=true;blocked=false;
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!ac&&Context){
      try{ac=new Context({latencyHint:'interactive'})}catch{direct=true}
    }
    if(!ac)direct=true;
    if(ac&&!out){
      out=ac.createGain();fx=ac.createGain();bed=ac.createGain();
      const limiter=ac.createDynamicsCompressor();
      limiter.threshold.value=-14;limiter.ratio.value=4;
      out.connect(limiter);
      if(ac.createAnalyser){
        probe=ac.createAnalyser();probe.fftSize=1024;samples=new Float32Array(probe.fftSize);
        limiter.connect(probe).connect(ac.destination);
        if(ac.createChannelSplitter&&ac.createStereoPanner){
          const splitter=ac.createChannelSplitter(2);
          limiter.connect(splitter);
          // Around 90 ms of output history at 44.1/48 kHz so a slow
          // visual frame need not miss the start of a quiet test tone.
          earSamples=new Float32Array(4096);
          channels=[0,1].map(i=>{
            const meter=ac.createAnalyser();meter.fftSize=earSamples.length;
            splitter.connect(meter,i);return meter;
          });
        }
      }else limiter.connect(ac.destination);
      duck=ac.createGain();stereoBus=ac.createGain();
      fx.connect(out);bed.connect(duck).connect(out);stereoBus.connect(out);
      filter=ac.createBiquadFilter();filter.frequency.value=14000;
      weatherGain=ac.createGain();weatherGain.gain.value=0;
      filter.connect(weatherGain).connect(bed);
      sceneGain=ac.createGain();sceneGain.connect(bed);output=fx;
      noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
      const ch=noise.getChannelData(0);
      for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
      for(let layer of layers)if(!direct){
        layer.gain=ac.createGain();layer.gain.gain.value=0;
        layer.pan=stereo();
        layer.gain.connect(layer.pan).connect(bed);
      }
      if(!direct){
        const buses=[filter,...layers.map(l=>l.gain)];
        media.forEach((m,i)=>loop(m,buses[i],i));
      }
    }
    mixLevels();
    const failed=()=>{if(token===epoch)blocked=true};
    if(ac)ac.resume().catch(failed);
    if(direct)for(const m of media)m.play().catch(failed);
  }
  function air(x,z,listening=false,g=null){
    if(!ac){
      if(playing&&direct){
        const cover=shelterMix(House.exposure(g),15000);
        const env=g?skyAt(g):{rain:.6};
        wet=(env.snow?.1:env.rain)*cover.rain;
        layers[0].level=listening?.76*mix.water*cover.water:0;
        layers[1].level=listening?.64*mix.wind*cover.wind:0;
        mixLevels();
      }
      return;
    }
    const yaw=g&&typeof thirdPerson!=='undefined'&&thirdPerson.active(g)?thirdPerson.lens.yaw:0;
    const env=g?skyAt(g):{rain:.54,wind:1,night:true},r=g?.life;
    const t=ac.currentTime,free=!g||r.ambient;
    if(g?.district){
      const ridge=z< -135,waterZ=z< -240?-276:-205;
      const near=ridge?clamp(1-abs(z-waterZ)/27):z< -27?max(clamp(1-abs(z+68)/14),clamp(1-hypot(x-29,z+84)/16)):clamp((19-hypot(x/1.23,z+6))/10);
      wet=env.rain;
      if(direct)track.volume=master*rain*wet*mix.rain;
      else weatherGain.gain.setTargetAtTime(wet*mix.rain,t,.4);
      bed.gain.setTargetAtTime(rain,t,.18);
      const amounts=[near*.7*mix.water,(env.snow?.24:.53)*mix.wind];
      layers.forEach((layer,i)=>{
        if(direct){layer.level=amounts[i];layer.media.volume=master*rain*layer.level}
        else{layer.gain.gain.setTargetAtTime(amounts[i],t,.37);layer.pan.pan?.setTargetAtTime(i?ear(-16-x,(z< -27?-52:0)-z,yaw).pan*.65:ridge?ear(-x,waterZ-z,yaw).pan*.55:z< -27?ear(29-x,-84-z,yaw).pan*.72:ear(-x,-6-z,yaw).pan,t,.24)}
      });
      filter.frequency.setTargetAtTime(g.hero.swim?4300:14000,t,.25);
      if(!mute&&t>(next.reed||0)){
        next.reed=t+rand(.6,2.7);
        if(env.rain)cue('drop',rand(-.85,.85));
        else if(x<-10)cue('bamboo',rand(-4,4));
      }
      return;
    }
    const hush=!free&&t<silence?.045:1;
    bed.gain.setTargetAtTime(rain*hush*(free?1.48:1),t,.085);
    const has=i=>free||activeVoice(g,i);
    const spring=closest({x,z},springs),camp=closest({x,z},camps);
    const river=min(...bridges.map(b=>abs(z-b))),near=dist({x,z},spring);
    const lake=env.area?.kind==='lake',bamboo=env.area?.kind==='bamboo';
    const water=free||lake?1:clamp(1-min(river,near)/11);
    const exposure=House.exposure(g);
    const cover=shelterMix(exposure,15000);
    const pool=free&&r?.vista===4,frost=free&&r?.vista===5;
    const strength=listening?.95:.66;
    wet=(env.snow?.1:env.rain)*cover.rain*(.93+.049*sin(t*.186)+.021*sin(t*.423));
    if(g&&!free&&r.elapsed%77>67.8&&r.elapsed%77<68.05&&!g.arena)silence=t+.83;
    if(direct)track.volume=master*rain*wet*mix.rain;
    else weatherGain.gain.setTargetAtTime(wet*mix.rain,t,.55);
    const amounts=[has(2)?strength*water*mix.water*cover.water*(frost?.54:1):0,has(0)?strength*mix.wind*cover.wind*(pool?.57:1)*
      clamp((free||bamboo?.83:.3)+.23*env.wind):0];
    const pans=[pool?.28*sin(t*.22):lake?ear(-x,-44-z,yaw).pan:near<river?ear(spring.x-x,spring.z-z,yaw).pan:
      ear(0,bridges.reduce((a,b)=>abs(z-b)<abs(z-a)?b:a)-z,yaw).pan,.43*sin(t*.19+yaw)];
    layers.forEach((layer,i)=>{
      if(direct){
        layer.level+=(amounts[i]-layer.level)*.055;
        layer.media.volume=master*rain*layer.level;
      }else{
        layer.gain.gain.setTargetAtTime(amounts[i],t,.4);
        layer.pan.pan?.setTargetAtTime(pans[i],t,.3);
      }
    });
    const under=min(...shrines.map(b=>hypot(z-b.z,x-b.x)));
    const campExposure=free?1:clamp((dist(camp,{x,z})-2)/1.6);
    filter.frequency.setTargetAtTime(shelterMix(min(exposure,campExposure),4500+10500*clamp(under/4)).cutoff,t,.2);
    if(!g||mute||!rain)return;
    function chance(id,lo,hi,fn){
      if(next[id]===undefined)next[id]=t+Math.random()*lo;
      if(next[id]>t)return;
      next[id]=t+lo+Math.random()*(hi-lo);fn(Math.random()*1.6-.8);
    }
    output=sceneGain;
    const fire=free?(pool?.09:frost?.27:.64):r.camps.includes(camp.i)?clamp(1-dist(camp,{x,z})/9):0;
    if(fire&&has(1)&&mix.fire)chance('fire',.064,.28,p=>{
      const pan=free?-.38:ear(camp.x-x,camp.z-z,yaw).pan;
      voice(420,83,.062*mix.fire*fire,.46,pan,0,true);
      voice(1350+p*640,486,.043*mix.fire*fire,.078,pan,.028,true);
    });
    if(has(3)&&mix.chimes)chance('chimes',6,13,p=>{
      const gain=.021*mix.chimes;
      voice(611,610,gain,2.6,p);voice(1556,1554,gain*.38,1.47,p,.02);
      voice(840,839,gain*.55,1.68,p,.32);
    });
    if(has(4)&&mix.wild){
      if(!env.night||free)chance('birds',2,6,p=>{
        for(let i=0;i<3;i++)voice(1770+i*173,2810-i*220,.014*mix.wild,.19,p,i*.18);
      });
      if(env.night||free)chance('crickets',1.3,3.3,p=>{
        for(let i=0;i<5;i++)voice(3980,4270,.006*mix.wild,.075,p,i*.089);
      });
      if(lake||water>.43)chance('frogs',4,8,p=>{
        for(let i=0;i<2;i++)voice(246,111,.036*mix.wild,.23,p,.24*i);
      });
    }
    if(env.storm&&mix.thunder&&r.elapsed%17<.28)chance('thunder',14,15,p=>{
      voice(138,41,.33*mix.thunder,5,p,.87,true);
      voice(83,44,.065*mix.thunder,4,-p,1.25);
    });
    const region=env.area?.kind;
    if(region==='maple'&&has(0))chance('leaf',1.8,4,p=>voice(2600,870,.057*mix.wind,.61,p,0,true));
    if(region==='snow'&&has(0))chance('pass',3,6,p=>voice(550,179,.084*mix.wind,2.9,p,0,true));
    if(region==='ash'&&has(1))chance('ember',1,3,p=>voice(780,350,.046*mix.fire,.32,p,0,true));
    if(region==='garden'&&has(3))chance('spirit',5,10,p=>voice(1180,1175,.011*mix.chimes,2.1,p));
    if(region==='gothic'&&has(3))chance('vault',7,14,p=>{
      for(let i=0;i<4;i++)voice(217,215,.034*mix.chimes/(i+1),3.2,p*(-1)**i,.27*i);
    });
    if(env.area?.kind==='village'&&has(0)&&mix.wind)chance('whisper',4,9,p=>voice(1180,425,.027*mix.wind,1.6,p,0,true));
    if(env.area?.kind==='cave'&&has(2)&&mix.water)chance('drip',1,3,p=>{
      for(let i=0;i<3;i++)voice(835,1160,.022*mix.water/(i+1),.19,p*(i===1?-1:1),.22*i);
    });
    if((bamboo||free)&&has(0)&&mix.wind)chance('reeds',1.7,4.6,p=>{
      voice(409,390,.043*mix.wind,.35,p);voice(810,729,.018*mix.wind,.21,p,.076);
    });
    if(wet&&mix.rain&&exposure>.01)chance('drop',.48,2.2,p=>voice(670,1220,.022*wet*mix.rain*exposure,.17,p));
    output=fx;
  }
  function voice(f,stop,level,span,pan=0,delay=0,wind=false,bus=output){
    if(level<.00002)return;
    let src=wind?ac.createBufferSource():ac.createOscillator(),tone=src;
    if(wind){
      src.buffer=noise;src.loop=span>3;tone=ac.createBiquadFilter();tone.type='bandpass';tone.Q.value=.77;
      src.connect(tone);
    }
    const now=ac.currentTime+delay,env=ac.createGain(),p=stereo();
    if(p.pan)p.pan.value=clamp(pan,-1,1);
    tone.frequency.setValueAtTime(f,now);
    tone.frequency.exponentialRampToValueAtTime(stop,now+span);
    env.gain.setValueAtTime(0,now);
    env.gain.linearRampToValueAtTime(level,now+min(.004,span*.14));
    env.gain.exponentialRampToValueAtTime(.000015,now+span);
    tone.connect(env).connect(p).connect(bus);
    src.start(now);src.stop(now+span+.03);return src;
  }
  const playVoice=voice;
  function cue(type,x=0,info,z=0,yaw=0){
    if(!ac||mute)return;
    const {pan,gain,rear}=ear(x,z,yaw);
    // Keep positional filtering local to a single event. The bed and UI
    // continue through their own mixer channels.
    const voice=(f,end,k,span,side=pan,delay=0,noise=false)=>{
      const rolloff=noise?1-.29*rear:1;
      playVoice(f*rolloff,end*rolloff,k*gain*(1-.18*rear),span,side,delay,noise);
    };
    const tap=(f,k,d)=>voice(f,f*.35,k,d,pan,0,true);
    switch(type){
      case 'hook':
        voice(1520,810,.042,.19);voice(2800,1250,.018,.23,pan,.022);
        voice(670,132,.032,.72,pan,.04,true);break;
      case 'shoji':
        voice(710,265,.032,.27,pan,0,true);voice(181,121,.026,.16,pan,.202);break;
      case 'paper':case 'leafFold':
        for(let j=0;j<6;j++)voice(1650+j*280,780,.027,.29,pan+(j-3)*.085,.049*j,true);
        break;
      case 'twoTaps':case 'woodTap':
        for(let i=0;i<(type==='twoTaps'?2:1);i++){
          voice(275,168,.062,.19,pan,.34*i);voice(1780,311,.042,.107,pan,.34*i,true);
        }break;
      case 'breathPair':
        voice(1210,381,.044,1.56,pan-.23,0,true);voice(1680,590,.042,1.21,pan+.24,.43,true);break;
      case 'coal':
        for(let i=0;i<5;i++)voice(1640+i*350,438,.039,.12+i*.035,pan+.23*cos(i*3),i*i*.045,true);
        break;
      case 'hull':
        voice(230,109,.051,.93,pan,0,true);voice(1480,470,.029,1.62,pan+.3,.22,true);break;
      case 'attuned':case 'porcelain':case 'tinyBell':{
        const hz=type==='tinyBell'?1870:type==='attuned'?849:1346;
        const k=type==='tinyBell'?.011:.044;
        voice(hz,hz*.995,k,.94);voice(hz*2.26,hz*2.23,k*.33,.46);break;
      }
      case 'whistle':
        voice(847,1420,.031,.38,pan);voice(1132,914,.021,.3,pan,.19);break;
      case 'paw':
        if(info==='wood'){voice(570,210,.019,.085,pan,0,true);voice(330,135,.009,.075,pan,.038);break}
        voice(info==='snow'?2800:1230,361,.029,.102,pan,0,true);
        voice(info==='wet'?1490:612,280,.018,.093,pan,.068,true);break;
      case 'snuffle':case 'foxBreath':
        voice(1870,590,.045,.38,pan,0,true);
        voice(650,1480,.023,.28,pan,.17,true);break;
      case 'yip':
        voice(610,950,.036,.16,pan);voice(950,403,.029,.16,pan,.082);
        voice(1604,840,.028,.19,pan,.012,true);break;
      case 'fur':case 'nibble':
        for(let j=0;j<3;j++)voice(type==='fur'?1740:3230,620,.039,type==='fur'?.45:.12,pan,j*(type==='fur'?.36:.16),true);
        break;
      case 'scratch':case 'toss':case 'coneLand':
        tap(type==='coneLand'?413:1740,.067,.22);
        voice(1240,403,.036,.17,pan,.074,true);break;
      case 'flutter':case 'hoof':
        for(let j=0;j<5;j++)voice(type==='hoof'?371:1630,201,.053/(1+j*.29),.24,pan,j*.12,true);
        break;
      case 'keepsake':{
        const hz=[441,926,1220,1739,782,547][info];
        voice(hz,hz*(info===2?1.39:.97),.069,info===3?2.41:.87,pan);
        voice(hz*2.04,hz*1.98,.023,1.23,pan,.03);
        for(let i=0;i<4;i++)voice([2400,804,1260,3270,1608,551][info],360,
          .056/(1+i*.55),[.17,.66,.59,.09,.33,.21][info],pan,i*.15,true);
        break;
      }
      case 'echo':{
        const level=.075/(1+info.d*.14);
        if(info.kind==='Whisper')voice(2200,645,.085,.77,pan,0,true);
        else if(info.kind==='Paw')voice(510,279,.052,.41,pan);
        else if(info.kind==='Wind')voice(1240,460,.083,.59,pan,0,true);
        else for(let i=0;i<3;i++)voice(730,689,level/(1+i),.18,pan,i*(.05+.021*info.d));
        break;
      }
      case 'read':case 'engage':voice(135,71,.12,.34,pan,0,true);voice(89,61,.042,.32,pan);break;
      case 'snowStep':voice(2540,520,.12,.22,pan,0,true);break;
      case 'mud':voice(430,100,.19,.21,pan,0,true);voice(374,677,.033,.083,pan,.08);break;
      case 'heavy':voice(790,98,.15,.35,pan,0,true);break;
      case 'crush':tap(360,.31,.24);break;
      case 'phase':silence=ac.currentTime+.65;tap(154,.19,.75);break;
      case 'pitch':case 'choir':{
        const notes=type==='pitch'?[info]:verses[3];
        notes.forEach((idx,k)=>{const f=[300,460,710][idx];voice(f,f*.997,.073,.83,pan,k*.61);voice(f*2.17,f*2.16,.018,.41,pan,k*.61)});
        break;
      }
      case 'passage':case 'awaken':case 'hearth':case 'foundPage':case 'victory':tap(623,.084,.36);voice(408,407,.055,1.5,pan);break;
      case 'miss':tap(220,.07,.16);break;
      case 'tone':voice(710,713,.032,.86,pan);break;
      case 'splash':
        tap(525,.125,.29);voice(1220,3640,.047,.19,pan,.054,true);
        voice(860,307,.021,.17,pan,.088);break;
      case 'rushCloth':
        voice(590,175,.09,.24,pan,0,true);
        voice(137,74,.05,.12,pan,.02);break;
      case 'launch':
        voice(1260,328,.062,.32,pan,0,true);
        voice(4160,1230,.025,.21,pan,.034,true);break;
      case 'land':
        voice(139,56,.059,.21,pan);
        voice(920,410,.042,.25,pan,.029,true);break;
      case 'steelDrop':
        tap(2810,.083,.09);voice(1329,1275,.041,.43,pan);
        voice(1623,1590,.023,.32,pan,.097);break;
      case 'knee':
        voice(183,77,.061,.21,pan);voice(810,225,.074,.29,pan,.018,true);break;
      case 'steel':
        tap(2810,.11,.078);
        voice(1386,1360,.046,.45,pan);
        voice(2123,2119,.019,.71,pan,.014);break;
      case 'iceStep':
        voice(2450,570,.042,.087,pan,0,true);voice(1230,871,.017,.24,pan,.01);break;
      case 'foot':case 'wood':
        tap(790+Math.random()*490,.093,.16);
        voice(type==='wood'?204:110,79,.044,.113,pan);
        if(type==='foot')voice(2200,740,.039,.12,pan,.037,true);
        break;
      case 'split':
        tap(4100,.19,.064);
        voice(865,478,.082,.13,pan,.014);
        voice(390,273,.063,.22,pan,.033);
        voice(1960,680,.065,.52,pan,.11,true);
        break;
      case 'caneLand':
        voice(287,134,.062,.18,pan,0,true);
        voice(437,389,.037,.23,pan,.035);
        voice(2150,705,.044,.6,pan,.022,true);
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
      case 'warn':
        if(info==='tackle'){
          voice(213,105,.077,.32,pan);voice(218,92,.058,.28,pan,.138);
        }else if(info==='leap'){
          voice(743,1162,.041,.36,pan);voice(1580,3210,.054,.31,pan,.061,true);
        }else{
          voice(3050,840,.07,.22,pan,0,true);voice(154,271,.044,.56,pan);
        }
        break;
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
  function ripple(pan){
    if(!ac||mute||!rain||!mix.water)return;
    voice(670,1220,.014*mix.water,.17,pan,0,false,sceneGain);
    voice(1230,1330,.006*mix.water,.26,pan,.034,false,sceneGain);
  }
  function cancelTest(){
    if(!check)return;
    for(const node of check.nodes)node.stop();
    check=null;
    duck.gain.cancelScheduledValues(ac.currentTime);
    duck.gain.setTargetAtTime(1,ac.currentTime,.09);
    return true;
  }
  function testStereo(){
    if(mute||!master)return 'Turn sound on at a low volume first.';
    if(direct||!channels)return 'Stereo check needs the Web Audio edition.';
    if(check)return;
    start();
    const now=ac.currentTime;
    check={at:now,nodes:[],score:[0,0],wall:performance.now()};
    duck.gain.setTargetAtTime(.003,now,.025);
    duck.gain.setTargetAtTime(1,now+2,.16);
    for(let i=0;i<2;i++){
      const side=i?1:-1,at=.28+i;
      check.nodes.push(voice(825,540,.054,.55,side,at,false,stereoBus),
        voice(1660,1100,.017,.34,side,at+.084,false,stereoBus));
    }
  }
  function checkStatus(){
    if(!check)return null;
    if(blocked||performance.now()-check.wall>5500){
      cancelTest();return 'Playback interrupted. Tap to retry.';
    }
    const time=ac.currentTime-check.at;
    if(time>=2){
      const passed=check.score.every(x=>x>.0002);
      check=null;
      return passed?'Browser verified left → right. Did you hear the same order?':'Inconclusive. Keep this tab open and retry.';
    }
    const side=time<1?0:1;
    if(time%1>.28){
      const rms=channels.map(meter=>{
        meter.getFloatTimeDomainData(earSamples);
        let energy=0;
        for(const v of earSamples)energy+=v*v;
        return Math.sqrt(energy/earSamples.length);
      });
      check.score[side]=max(check.score[side],rms[side]-4*rms[1-side]);
    }
    return side?'Listen on the right…':'Listen on the left…';
  }
  return {start,cue,air,mix,signal,ripple,testStereo,checkStatus,cancelTest,stop(){cancelTest();track.pause();layers.forEach(l=>l.media.pause());playing=false;epoch++;if(ac)ac.suspend()?.catch(()=>{})},
    levels(a,b,c,d){master=a;rain=b;effects=c;mute=d;mixLevels()}};
})();
