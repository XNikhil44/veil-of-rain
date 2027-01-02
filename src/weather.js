// The scenery's depth map masks the water, including the bridge deck.
function reflections(g,cam,t){
  const {w,h,z,data,x:ox,y:oy}=frame;
  for(const river of bridges){
    const top=round(oy+(river-4)*P*S);
    if(top>=h||top+149<0)continue;
    for(let v=max(0,top);v<min(h,top+146);v++){
      const d=v-top,sy=top-d-1;if(sy<0)continue;
      const shift=round(3*sin(t*2+d*.64)+1.8*sin(t*4+d*.35));
      for(let i=v*w,u=0;u<w;u++,i++){
        if(abs(z[i]-(v-oy)*C/(P*S))>.115)continue;
        const j=u+shift;if(j<0||j>=w)continue;
        const src=data[sy*w+j],dst=data[i];
        data[i]=(((src>>>2)&0x3f3f3f)+((dst>>>2)&0x3f3f3f)*3)|0xff000000;
      }
    }
  }
}
function windMeshes(g,t,cam,w,h,env,still){
  const wind=still?0:env.wind,season=g.life.season;
  for(const [x,z] of trees){
    if(abs(x-cam.x)>w/P/2+3||abs(z-cam.z)>h/P+6)continue;
    for(let i=0;i<32;i++){
      let a=2.4*i,u=x+1.98*cos(a),v=z+1.91*sin(a),y=3+.7*sin(i*7);
      let dx=.31*wind*sin(t*2+u+v);
      tri([u,y,v],[u+.19,y+.29,v],[u+dx+.43,y+.11,v+.15],[0xf25d2a,0xe9f7ff,0xf7afca,0x5bb477][season]);
    }
  }
  for(let i=-11;i<12;i++)for(let j=-12;j<=12;j++){
    const x=floor(cam.x)+i+.4*sin(j*128),z=floor(cam.z)+j+.4*cos(x*56);
    if(House.built(g)&&x>1.9&&x<11.2&&z> -9.1&&z<.3)continue;
    if(crossing(z)||abs(x-clamp(round(x/18),-1,1)*18)<2.4||sin(x*2+z)<.1)continue;
    const dx=wind*.32*sin(t*2+x+z);
    for(let b=0;b<3;b++)tri([x+b*.12,0,z],[x+b*.12+.07,0,z],[x+b*.18+dx,.33+.13*sin(x*b),z],season===1?0xa4c2d7:0x699961);
  }
}
function weatherPaint(ctx,g,t,still,env,at,glow,ellipse,w,h){
  const r=g.life,p=g.hero,calm=still?0:t;
  const cover=(c,k)=>{ctx.globalAlpha=clamp(k);ctx.fillStyle=c;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1};
  ctx.globalCompositeOperation='multiply';
  cover(env.area?.kind==='cave'?'#515478':'#5480ae',env.area?.kind==='cave'?.68:.39*(1-env.daylight)+.14*env.storm);
  ctx.globalCompositeOperation='screen';
  cover(['#ffc681','#b7ddfa','#ffaccc','#a4f9c4'][r.season],env.daylight*.135+env.dawn*.14);
  if(env.snow)cover('#c4defb',.17);
  ctx.globalCompositeOperation='source-over';
  let fog=ctx.createLinearGradient(0,0,0,h);
  fog.addColorStop(0,'#bbd7e8');fog.addColorStop(.56,'#b8cddc55');fog.addColorStop(1,'#62869755');
  cover(fog,min(g.arena?.28:.77,.14+env.mist));
  if(env.mist>.12)for(let i=0;i<6;i++)glow(((i+.5)*w/6+sin(calm*.21+i)*88),h*(.16+.19*cos(i*3+calm*.1)),w*.39,'#c6d6ea',min(.2,.27*env.mist));
  if(env.area?.kind==='lake'){
    ctx.globalCompositeOperation='lighter';
    for(let j=0;j<6;j++){
      const o=floatingLight(j,calm),[x,y]=at(o.x,o.y+.16,o.z);
      glow(x,y,29,'#ffae59',.85);
      for(let i=0;i<15;i++){
        const v=round(y+11+2*i),u=round(x+3*sin(i*37+calm*2)),k=v*w+u;
        if(v<0||v>=h||u<0||u>=w||abs(frame.z[k]-((v-frame.y)/P+.104*C)*C/S-.104*S)>.12)continue;
        ctx.fillStyle='rgba(255,167,47,'+(.36-i*.022)+')';
        ctx.fillRect(u-4,v,8+4*sin(i+calm),1);
      }
    }
    ctx.globalCompositeOperation='source-over';
  }
  for(let o of camps){
    const [x,y]=at(o.x,.64,o.z);
    if(x< -120||x>w+120||y< -120||y>h+120)continue;
    if(r.camps.includes(o.i)){
      ctx.globalCompositeOperation='lighter';glow(x,y,85+4*sin(calm*7),'#ff6726',.77);
      for(let i=0;i<14;i++){
        const k=(calm*.52+.721*i)%1;
        ctx.fillStyle='#ffbe47';ctx.fillRect(x+sin(i*65+k*4)*k*17,y-k*49,1,2);
      }
      ctx.globalCompositeOperation='source-over';
    }else ellipse(x,y+16,19,'#ffaa68');
  }
  const fox=r.fox,[fx,fy]=at(fox.x,height(fox.z)+.43,fox.z);
  glow(fx,fy,21+g.stage*3,fox.alert?'#ff6122':fox.find?'#ffe86c':'#bafcef',.49);
  if(fox.alert||fox.find||fox.sleep){ctx.fillStyle='#ffebbd';ctx.font='bold 13px Georgia';ctx.fillText(fox.sleep?'z':fox.alert?'!':'◆',fx-3,fy-19)}
  for(const a of sites){
    const [x,y]=at(a.x,1.8,a.z);
    if(!g.arena&&x>0&&x<w&&y>0&&y<h)glow(x,y,12,'#ffb465',.91);
  }
  if(g.waypoint&&!g.arena){
    const [x,y]=at(g.waypoint.x,0,g.waypoint.z);
    ellipse(x,y,26+sin(calm*4)*3,'#ffedac',0,tau,1.6);
  }
  for(const [x,y,z] of waterSpots){
    if(abs(x-p.x)>18||abs(z-p.z)>21)continue;
    const [u,v]=at(x,y,z),q=(calm*.85+abs(x*3+z))%1;
    if(u>0&&u<w&&q<.34&&abs(frame.z[round(v)*w+round(u)]-z*C)<.12)ellipse(u,v,q*15,'#acdbe74d');
  }
  if(!still){
    for(const o of r.ripples||[]){
      const [x,y]=at(o.x,height(o.z)+.09,o.z),d=r.elapsed-o.t;
      if(d<.55)ellipse(x,y,d*29,'rgba(180,224,241,'+(.44-d*.8)+')');
    }
  }
  if(r.choice==='free'||['garden','ash'].includes(env.area?.kind)){
    const hue=env.area?.kind==='ash'?'#ff9941':'#8bf5ff';
    for(let i=0;i<11;i++){
      const a=i*37+calm*.15,x=w*(.5+.47*cos(a)),y=h*(.45+.39*sin(a*1.5)+.04*cos(calm+i));
      glow(x,y,17,hue,.57);ctx.fillStyle=hue;ctx.fillRect(x-1,y-2,2,4);
    }
  }
  const wind=env.wind,night=1-env.daylight;
  for(let i=0;i<65;i++){
    let x=(.5+.49*sin(i*43.52+calm*.086))*w,y=h*(.5+.49*sin(i*7.48+calm*.13));
    if(i%3===0&&night>.25){
      glow(x,y,11,'#acffb9',night*.66);ctx.fillStyle='#eeffc7';ctx.fillRect(x,y,2,2);
    }else if(i%7===0&&night<=.5&&!env.snow){
      const b=1+abs(sin(calm*13+i))*3;
      ctx.fillStyle='#ffdf79';ctx.fillRect(x-b,y,b,3);ctx.fillRect(x+1,y-1,b,3);
    }else if(!still&&!env.snow&&activeVoice(g,0)){
      ctx.fillStyle=['#e75719','#fff','#ffafd0','#8bb943'][r.season];
      ctx.fillRect((x-calm*12%w+w+wind*9)%w,(i*187+calm*34)%h,3,1.7);
    }
  }
}
function precipitationPaint(ctx,g,t,still,env,w,h){
  const outside=House.exposure(g);
  if(still||outside<=.005)return;
  const calm=t,wind=env.wind,r=g.life;
  ctx.save();ctx.globalAlpha=outside;
  if(env.snow){
    ctx.fillStyle='#eefaffc9';
    for(let i=0;i<185;i++)ctx.fillRect((w+i*187+19*sin(calm+i))%w,(i*72.17+calm*(21+i%19))%h,2,2);
  }else if(env.rain){
    ctx.beginPath();ctx.lineWidth=.72;
    for(let i=0;i<720*env.rain;i++){
      let x=(i*233.657-calm*52%w+w)%w,y=(i*74.923+calm*(226+i%7*16))%h;
      ctx.moveTo(x,y);ctx.lineTo(x-1.4-wind*2,y+6+i%7);
    }
    ctx.strokeStyle='#b5dcf948';ctx.stroke();
    const pulse=r.elapsed%17;
    if(env.storm&&pulse<.8){ctx.globalAlpha=outside*.26*(1-pulse/.8)**2;ctx.fillStyle='#d7eeff';ctx.fillRect(0,0,w,h)}
  }
  ctx.restore();
}

function listenPaint(ctx,g,t,still,env,at,glow,ellipse,w,h){
  const r=g.life,p=g.hero,now=still?0:t;
  ctx.save();
  for(const a of r.prints)if(env.snow){
    const [u,v]=at(a.x,0,a.z);ctx.fillStyle='#123047aa';ctx.fillRect(u-2,v,3,2);ctx.fillRect(u+3,v-3,2,2);
  }
  if(!env.snow&&r.rainwater>.05)for(let j=0;j<13;j++){
    const x=floor(p.x/9)*9+sin(j*4)*11,z=floor(p.z/9)*9+cos(j*7)*11;
    if(crossing(z)||House.underRoof(g,x,z))continue;
    const [u,v]=at(x,0,z);
    ctx.fillStyle='#91bbcf40';ctx.beginPath();ctx.ellipse(u,v,24*r.rainwater,6*r.rainwater,0,0,tau);ctx.fill();
    ellipse(u,v,7*r.rainwater*((j*.43+now)%1),'#adc9f180');
  }
  if(r.birds<3.2&&!env.snow)for(let j=0;j<6;j++){
    const flight=r.birds,x=w*(.2+.107*j)+sin(now*.54+j)*35+flight*55,y=h*(.23+.1*cos(j*3+now*.39))-flight*95;
    ctx.fillStyle='#0b1423';for(let k of [-1,1])ctx.fillRect(x+k*2,y+sin(now*10+j)*1.3,4,2);
  }
  if(r.elapsed%77>68&&!g.arena){
    const x=w*(r.elapsed%77-68)/9,y=h*.55+12*sin(now);
    glow(x,y,39,'#75f9ec',.8);ctx.fillStyle='#ecfff7';ctx.fillRect(x-2,y-4,5,9);
  }
  if(r.mood>0){
    const [x,y]=at(r.fox.x,1.37,r.fox.z);ctx.fillStyle='#ffcd98';ctx.font='18px Georgia';ctx.fillText(r.emotion,x,y);
  }
  if(!g.arena){
    ctx.textAlign='center';ctx.font='bold 13px sans-serif';
    for(const a of stones){
      const {i,j}=a;
      if(dist(p,a)>10||r.solved.includes(i)||(!g.quiet&&i<5))continue;
      const [x,y]=at(a.x,1.19,a.z),value=r.tiles[i][j],active=verses[i][r.puzzle[i]]===j;
      const label=[active?'➤':'·',value?'Lit':'Cold',arrows[value]+' / '+arrows[j+1],pitches[j],active?'◆':'·',arrows[value],active&&r.sense?'◎':'○',j===1?'Home':value?'✧':'Soul',['Night','Dawn','Dusk'][j]][i];
      if([0,4].includes(i)&&active){
        for(let n=1;n<11;n++){
          const s=(n+(still?0:now*1.6)%1)/11;
          const [u,v]=at(sites[i].x+(a.x-sites[i].x)*s+.12*(n%2),.1,sites[i].z+(a.z-sites[i].z)*s);
          ctx.fillStyle=i===4?'#29384e':'#fac675';ctx.fillRect(u,v,i===4?4:6,3);
        }
      }
      ctx.lineWidth=3;ctx.strokeStyle='#0e1a23';ctx.strokeText(label,x,y);ctx.fillStyle='#ffe6b2';ctx.fillText(label,x,y);
    }
  }
  if(g.foes[0]?.kind==='fox'&&g.foes[0].stage===3){
    const grad=ctx.createRadialGradient(w/2,h/2,h*.22,w/2,h/2,h*.93);
    grad.addColorStop(0,'transparent');grad.addColorStop(1,'#170915ed');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  }
  for(const o of r.zones){
    const [x,y]=at(o.x,0,o.z);
    ellipse(x,y,P*o.radius,o.color,0,tau,2);ellipse(x,y,P*o.radius*(1-o.life/o.duration),'#fff7d9',0,tau,2);
    glow(x,y,39,o.color,.65);
  }
  if(r.sense){
    ctx.globalCompositeOperation='saturation';ctx.fillStyle='#777';ctx.globalAlpha=.86;ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    for(const a of audible(g)){
      const [u,v]=at(a.x,.54,a.z),x=clamp(u,48,w-48),y=clamp(v,58,h-48);
      glow(x,y,38,'#54e9df',.45);
      for(let j=0;j<3;j++)ellipse(x,y,11+j*11+(still?0:r.pulse*14),'#b2fff4',0,tau,1.7);
      ctx.fillStyle='#fff9dc';ctx.font='bold 13px sans-serif';ctx.textAlign='center';
      ctx.fillText(a.kind+' · '+round(dist(a,p))+' m',x,y-26);
    }
  }
  ctx.restore();
}
