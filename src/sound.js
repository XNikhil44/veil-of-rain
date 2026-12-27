// The rain bed plays even when file:// prevents fetch(). All incidental
// sounds are synthesized at the moment of contact, with independent levels.
const sound=(()=>{
  let ac,out,fx,bed,noise,filter,master=.75,rain=.8,effects=.64,mute=false;
  let silence=0,weatherGain,sceneGain,output,wet=.7;
  const mix={rain:1,wind:.85,water:.8,fire:.8,chimes:.65,wild:.8,thunder:.48};
  const next={};
  const track=document.getElementById('rain');
  const layers=['brook','grove'].map(id=>({media:document.getElementById(id),level:0}));
  // Local file media may be opaque to Web Audio. Let the browser play it
  // directly when opening the unpacked sources via file://.
  const direct=location.protocol==='file:'&&!track.src.startsWith('data:');
  function mixLevels(){
    if(!ac)return;
    const now=ac.currentTime;
    if(direct){track.muted=mute;track.volume=master*rain*wet*mix.rain}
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
      weatherGain=ac.createGain();weatherGain.gain.value=0;
      if(!direct)ac.createMediaElementSource(track).connect(filter).connect(weatherGain).connect(bed);
      sceneGain=ac.createGain();sceneGain.connect(bed);output=fx;
      noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
      const ch=noise.getChannelData(0);
      for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
      for(let layer of layers)if(!direct){
        layer.gain=ac.createGain();layer.gain.gain.value=0;
        layer.pan=ac.createStereoPanner();
        ac.createMediaElementSource(layer.media).connect(layer.gain).connect(layer.pan).connect(bed);
      }
      mixLevels();
    }
    ac.resume().catch(()=>{});
    for(let m of [track,...layers.map(l=>l.media)])m.play().catch(()=>{});
  }
  function air(x,z,listening=false,g=null){
    if(!ac)return;
    const env=g?skyAt(g):{rain:.54,wind:1,night:true},r=g?.life;
    const t=ac.currentTime,free=!g||r.ambient;
    if(g?.district){
      const near=clamp((19-hypot(x/1.23,z+6))/10);
      wet=env.rain*mix.rain;
      if(direct)track.volume=master*rain*wet;
      else weatherGain.gain.setTargetAtTime(wet,t,.4);
      bed.gain.setTargetAtTime(rain,t,.18);
      const amounts=[near*.7*mix.water,(env.snow?.24:.53)*mix.wind];
      layers.forEach((layer,i)=>{
        if(direct){layer.level=amounts[i];layer.media.volume=master*rain*layer.level}
        else{layer.gain.gain.setTargetAtTime(amounts[i],t,.37);layer.pan.pan.setTargetAtTime(i?.4*sin(t*.17):clamp(-x/15,-.8,.8),t,.24)}
      });
      filter.frequency.setTargetAtTime(g.hero.swim?4300:14000,t,.25);
      if(!mute&&t>(next.reed||0)){
        next.reed=t+rand(.6,2.7);
        if(env.rain)cue('drop',rand(-.85,.85));
        else if(x<-10)cue('bamboo',rand(-4,4));
      }
      return;
    }
    const hush=t<silence?.045:1;
    bed.gain.setTargetAtTime(rain*hush,t,.085);
    const has=i=>free||activeVoice(g,i);
    const spring=closest({x,z},springs),camp=closest({x,z},camps);
    const river=min(...bridges.map(b=>abs(z-b))),near=dist({x,z},spring);
    const lake=env.area?.kind==='lake',bamboo=env.area?.kind==='bamboo';
    const water=free||lake?1:clamp(1-min(river,near)/11);
    const sheltered=dist(camp,{x,z})<3;
    const strength=listening?.95:.66;
    wet=(env.snow?.1:env.rain)*(.93+.049*sin(t*.186)+.021*sin(t*.423));
    if(g&&r.elapsed%77>67.8&&r.elapsed%77<68.05&&!g.arena)silence=t+.83;
    if(direct)track.volume=master*rain*wet*mix.rain;
    else weatherGain.gain.setTargetAtTime(wet*mix.rain,t,.55);
    const amounts=[has(2)?strength*water*mix.water:0,has(0)?strength*mix.wind*
      clamp((free||bamboo?.83:.3)+.23*env.wind):0];
    const pans=[lake?.21:near<river?clamp((spring.x-x)/7,-.8,.8):.27*sin(t*.12),.43*sin(t*.19)];
    layers.forEach((layer,i)=>{
      if(direct){
        layer.level+=(amounts[i]-layer.level)*.055;
        layer.media.volume=master*rain*layer.level;
      }else{
        layer.gain.gain.setTargetAtTime(amounts[i],t,.4);
        layer.pan.pan.setTargetAtTime(pans[i],t,.3);
      }
    });
    const under=min(...shrines.map(b=>hypot(z-b.z,x-b.x)));
    filter.frequency.setTargetAtTime(sheltered?3200:4500+10500*clamp(under/4),t,.2);
    if(!g||mute||!rain)return;
    function chance(id,lo,hi,fn){
      if(next[id]===undefined)next[id]=t+Math.random()*lo;
      if(next[id]>t)return;
      next[id]=t+lo+Math.random()*(hi-lo);fn(Math.random()*1.6-.8);
    }
    output=sceneGain;
    const fire=free?.64:r.camps.includes(camp.i)?clamp(1-dist(camp,{x,z})/9):0;
    if(fire&&has(1)&&mix.fire)chance('fire',.064,.28,p=>{
      const pan=free?-.38:clamp((camp.x-x)/6,-.85,.85);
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
    if(wet&&mix.rain)chance('drop',.48,2.2,p=>voice(670,1220,.022*wet*mix.rain,.17,p));
    output=fx;
  }
  function voice(f,stop,level,span,pan=0,delay=0,wind=false){
    if(level<.00002)return;
    let src=wind?ac.createBufferSource():ac.createOscillator(),tone=src;
    if(wind){
      src.buffer=noise;src.loop=span>3;tone=ac.createBiquadFilter();tone.type='bandpass';tone.Q.value=.77;
      src.connect(tone);
    }
    const now=ac.currentTime+delay,env=ac.createGain(),p=ac.createStereoPanner();
    p.pan.value=clamp(pan,-1,1);
    tone.frequency.setValueAtTime(f,now);
    tone.frequency.exponentialRampToValueAtTime(stop,now+span);
    env.gain.setValueAtTime(0,now);
    env.gain.linearRampToValueAtTime(level,now+min(.004,span*.14));
    env.gain.exponentialRampToValueAtTime(.000015,now+span);
    tone.connect(env).connect(p).connect(output);
    src.start(now);src.stop(now+span+.03);
  }
  function cue(type,x=0,info){
    if(!ac||mute)return;
    let pan=clamp(x/6,-.9,.9);
    const tap=(f,k,d)=>voice(f,f*.35,k,d,pan,0,true);
    switch(type){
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
        voice(287,134,.062,.18,pan,.78,true);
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
      case 'warn':voice(3050,840,.07,.22,pan,0,true);voice(154,271,.044,.56,pan);break;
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
  return {start,cue,air,mix,stop(){track.pause();layers.forEach(l=>l.media.pause());if(ac)ac.suspend()},
    levels(a,b,c,d){master=a;rain=b;effects=c;mute=d;mixLevels()}};
})();
