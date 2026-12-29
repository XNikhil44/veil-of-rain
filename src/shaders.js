const uniformSource=`
uniform vec3 eye,hero,rightV,forwardV,upV;
uniform vec2 wake;
uniform vec2 scaleV,sizeV;
uniform float T,mode,weather,day,district;
uniform vec3 companion;
uniform vec3 fog,lightDir;
uniform vec3 rings[6],warm[4];
`;
const worldVS=`#version 300 es
precision highp float;
precision highp int;
layout(location=0)in vec3 pos;
layout(location=1)in vec3 dye;
layout(location=2)in vec2 prop;
out vec3 color,P,shadowCoord;
out float thin;
flat out int kind;
`+uniformSource+`
void main(){
 vec3 p=pos;
 kind=int(prop.x);thin=prop.y;
 if(kind==2){
  float d=distance(hero.xz,p.xz);
  float wave=sin(p.x*.93+p.z*.82-T*2.1+sin(p.z*1.8-T))*.22+sin(p.x*2.-T*4.)*.068;
  float bend=prop.y*(.22+wave);
  p.x+=bend;
  p.y-=abs(bend)*.23;
  if(d<1. && abs(p.y-hero.y)<1.5){
   p.xz+=(p.xz-hero.xz-wake*.72)*prop.y*(1.-d)*2.2;
   p.y-=prop.y*(1.-d)*.72;
  }
 }else if(kind==3)p.x+=sin(T*1.7+p.y+p.z)*.074;
 color=dye;P=p;
 vec2 uv=(p.xz-lightDir.xz/lightDir.y*p.y+vec2(0.,hero.z< -135.?152.:0.))/(hero.z< -135.?205.:132.)+vec2(0.,.15);
 shadowCoord=vec3(uv+.5,.7-p.y*.025);
 if(mode==2.){
  gl_Position=vec4(uv*2.,shadowCoord.z*2.-1.,1.);
 }else{
  if(mode==1.)p.y=-p.y;
  vec3 d=p-eye;
  float z=dot(d,forwardV);
  gl_Position=vec4(vec2(dot(d,rightV),dot(d,upV))*scaleV,z*1.00175-.14,z);
 }
}`;
const common=`
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float field(vec2 p){
 return noise(p)*.5+noise(2.16*p)*.28+noise(4.38*p)*.15+noise(9.3*p)*.07;
}
`;
const worldFS=`#version 300 es
precision highp float;
precision highp int;
in vec3 color,P,shadowCoord;
in float thin;
flat in int kind;
out vec4 pixel;
uniform sampler2D reflection,depthTex;
`+uniformSource+common+`
float shadow(){
 vec2 v=shadowCoord.xy;
 if(any(greaterThan(abs(v-.5),vec2(.499))))return 1.;
 vec2 px=vec2(.00054,0);
 float z=shadowCoord.z-max(.00135,min(.004,1.3*fwidth(shadowCoord.z)));
 return .25*(step(z,texture(depthTex,v+px).r)+step(z,texture(depthTex,v-px).r)+step(z,texture(depthTex,v+px.yx).r)+step(z,texture(depthTex,v-px.yx).r));
}
void main(){
 if(mode==2.){pixel=vec4(1);return;}
 if(mode==1. && P.y<.015)discard;
 float D=length(P-eye);
 if(mode==0.&&kind!=4&&kind!=5&&kind!=6){
  float depth=dot(P-eye,forwardV);
  vec2 ndc=(gl_FragCoord.xy/sizeV-.5)*vec2(sizeV.x/sizeV.y,1.);
  float clearCone=length(ndc);
  if(kind==2 && depth<1.52)discard;
  if(kind!=1 && kind!=8 && depth<dot(hero+vec3(0.,.86,0.)-eye,forwardV)-.66 && clearCone<.31 && hash(gl_FragCoord.xy)>smoothstep(.19,.31,clearCone))discard;
 }
 
 float mist=1.-exp(-max(0.,D-3.)*(weather==0.?.017:weather==1.?.032:.026));
 float snow=step(1.5,weather);
 float night=step(.5,weather);
 vec3 c=color;
 vec3 V=normalize(eye-P),L=normalize(lightDir);
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 if(dot(N,V)<0.)N=-N;
 float towards=pow(max(dot(-V,L),0.),3.);
 vec3 haze=mix(fog,vec3(.99,.65,.43),towards*day*.68);
 float rough=kind==7?.5:kind==1?.8:kind==5?.66:.89;
 if(kind==5&&color.b>color.r&&color.b>.65)rough=.22;
 if(weather==1.&&(kind==1||kind==0||kind==8))rough=.42;
 if(kind==4){
  vec2 q=P.xz;
  if(snow>.5&&district>.5){
   float blown=smoothstep(.62,.81,field(q*vec2(.61,1.71)));
   float seam=abs(fract(q.x*.26+q.y*.13+noise(q*1.3)*.146+noise(q*7.)*.016)-.5);
   float crack=(1.-smoothstep(.001,.005,seam))*smoothstep(.38,.65,noise(q*.76));
   vec2 uv=gl_FragCoord.xy/sizeV;
   float r=mix(.08,.8,blown);
   vec2 dx=vec2(.014*r,0.);
   vec3 ref=(texture(reflection,uv+dx).rgb+texture(reflection,uv-dx).rgb+
     texture(reflection,uv+dx.yx).rgb+texture(reflection,uv-dx.yx).rgb)*.25;
   float edge=.045+.92*pow(clamp(1.-V.y,0.,1.),2.);
   vec3 ice=mix(vec3(.21,.38,.5),ref,edge);
   ice=mix(ice,vec3(.78,.83,.88),blown);
   ice+=vec3(.57,.44,.24)*pow(max(0.,dot(reflect(-L,vec3(0,1,0)),V)),135.)*(1.-blown);
   ice=mix(ice,vec3(.86,.92,.98),crack*.74);
   float occlusion=exp(-5.*dot(q-hero.xz,q-hero.xz))*max(0.,1.-hero.y);
   pixel=vec4(mix(ice*(.64+.36*shadow()-.39*occlusion),haze,mist),1.);return;
  }
  float wind=(field(q*vec2(1.8,8.)+T*.49)-.5);
  float line=noise(q*vec2(3.,37.)-T*1.2);
  float crest=0.;
  for(int i=0;i<6;i++){
   float age=T-rings[i].z;
   float dst=length(q-rings[i].xy)-age*1.82;
   if(age>0. && age<1.56)crest+=exp(-abs(dst)*29.)*(1.-age*.64);
  }
  vec2 uv=gl_FragCoord.xy/sizeV;
  vec3 ref=texture(reflection,uv+vec2(wind*.023,(wind+.22*(line-.5)+crest)*.089)).rgb;
  vec3 view=normalize(P-eye);
  float fres=pow(max(0.,1.+view.y),3.);
  vec3 sun=normalize(lightDir);
  float glitter=pow(max(0.,dot(normalize(view.xz),normalize(sun.xz))),120.);
  float shine=smoothstep(.47,.66,wind+line*.46)*glitter;
  c=mix(vec3(.033,.23,.24)*(1.-night*.46),ref,.43+.52*fres);
  c+=vec3(.63,.82,.89)*(crest*.56+smoothstep(.65,.8,wind+line*.39)*.44);
  c+=mix(vec3(1.,.79,.42),vec3(.68,.85,1.),night)*shine*1.6;
  pixel=vec4(c,.63+fres*.34);return;
 }
 float lit=shadow();
 float grain=hash(floor(gl_FragCoord.xy))-.5;
 if(kind==1){
  float detail=field(P.xz*2.2);
  c*=.81+detail*.38+grain*.081;
  if(P.y<0.)c=mix(c,vec3(.02,.21,.204),clamp(-P.y*.73,0.,1.));
  if(snow>.1){
    c=mix(vec3(.65,.72,.81),vec3(.97,.98,1.),detail);
    float path=abs(P.x-.85*sin((P.z-6.)*.48));
    float ice=step(.5,district)*step(5.,P.z)*(1.-smoothstep(.62,1.2,path))
      *smoothstep(.58,.74,noise(P.xz*vec2(1.72,.38)));
    rough=mix(.8,.08,ice);c=mix(c,vec3(.37,.55,.71),ice);
  }
 }
 if(kind==2){
  c*=.95+.21*sin(P.x*.71+P.z*1.13-T*1.12+sin(P.z*1.1));
  if(snow>.1)c=mix(c,vec3(.76,.84,.97),.73);
 }
 if((kind==0||kind==8)&&snow>.1&&P.y>2.8&&color.b>color.r*.96&&color.r>.12)c=mix(c,vec3(.8,.85,.95),.72);
 vec3 shaded=mix(c*vec3(.49,.55,.73),c*vec3(1.32,1.08,.84),lit);
 if(weather==1.)shaded=mix(c*vec3(.39,.56,.68),c*vec3(.86,1.,1.04),lit*.73);
 if(weather==2.)shaded=mix(c*vec3(.43,.56,.76),c*vec3(1.12,.9,.75),lit);
 if(kind==1&&snow>.5){
   shaded+=vec3(.42,.19,.052)*thin*towards+vec3(.033,.064,.107)*(1.-lit);
 }
 if(kind==7)shaded*=.76;
 if(kind!=6&&kind!=2){
   vec3 R=reflect(-V,N);
   float spec=pow(max(0.,dot(R,L)),mix(164.,6.,rough));
   float rim=pow(clamp(1.-dot(N,V),0.,1.),4.);
   vec3 env=mix(haze,vec3(.18,.33,.54),smoothstep(0.,.8,R.y));
   shaded+=(env*(.07+.36*rim)+vec3(1.,.66,.39)*spec*lit)*pow(1.-rough,2.);
 }
 shaded*=mix(vec3(.49,.62,.86),vec3(1.),day);
 if(kind==5)shaded=mix(shaded,c,.56)+vec3(.042,.05,.063)*(1.-smoothstep(.1,.55,c.g));
 if(kind==5&&P.y<-.14)shaded=mix(shaded,vec3(.01,.19,.2),min(1.,-P.y*1.55));
 if((color.r>.83&&color.g>.53&&color.b<.57&&(kind==0||kind==8))||kind==6)shaded=c*1.2;
 if(kind==1||kind==2){
  float r=length(P.xz-hero.xz);
  float fox=distance(P.xz,companion.xz);
  shaded*=1.-.48*exp(-r*r*4.)*max(0.,1.-abs(P.y-hero.y));
  shaded*=1.-.43*exp(-fox*fox*9.)*max(0.,1.-abs(P.y-companion.y));
 }
 if(D<16.){
  float warmth=0.;
  for(int i=0;i<4;i++){
   vec3 delta=P-warm[i];
   float dst=dot(delta,delta);
   warmth+=max(0.,1.-dst*.079)/(1.+dst*2.3);
  }
  shaded+=vec3(1.,.46,.116)*warmth*(.59+.021*sin(T*7.+P.z));
 }
 pixel=vec4(mix(shaded,haze,mist)+grain*.009,1.);
}`;
const skyVS=`#version 300 es
void main(){
 gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,1.,1.);
}`;
const skyFS=`#version 300 es
precision highp float;
precision highp int;
out vec4 pixel;
`+uniformSource+common+`
void main(){
 vec2 uv=gl_FragCoord.xy/sizeV*2.-1.;
 vec3 d=normalize(forwardV+rightV*uv.x/scaleV.x+upV*uv.y/scaleV.y);
 if(mode==1.)d.y=-d.y;
 float h=max(0.,d.y);
 float a=atan(d.x,-d.z);
 vec3 sun=normalize(lightDir);
 float radius=length(d-sun);
 float storm=step(.5,weather);
 vec3 upper=weather==0.?vec3(.14,.31,.50):weather==1.?vec3(.055,.14,.19):vec3(.144,.241,.427);
 vec3 horizon=weather==1.?fog*1.24:vec3(1.,.695,.446);
 upper=mix(vec3(.018,.044,.125),upper,day);
 horizon=mix(vec3(.23,.31,.47),horizon,day);
 vec3 sky=mix(horizon,upper,smoothstep(-.04,.73,h));
 vec2 uv2=d.xz/(h+.07)*vec2(.65,1.2)+T*.007;
 float cloud=field(uv2+field(uv2)*.55);
 sky=mix(sky,mix(vec3(.91,.53,.36),fog,storm),smoothstep(.41,.76,cloud)*(.17+.46*day));
 if(weather!=1.){
  vec3 glow=vec3(1.,.68,.27);
  glow=mix(vec3(.31,.5,.86),glow,day);
  sky+=glow*(exp(-radius*6.)*.72+exp(-radius*22.)*.46);
  sky=mix(sky,vec3(1.,1.,.93),1.-smoothstep(.048,.052,radius));
 }
 if((day<.27||weather==2.)&&hash(floor(d.xy*465.))>.998&&h>.18)sky+=.68;
 for(int i=0;i<3;i++){
  float j=float(i),m=field(vec2(d.x*3.7+j*5.,d.z*4.+7.*j));
  float hill=.035+m*(.44-.08*j)-.036*j-.15*exp(-abs(a-.34)*4.);
  if(d.y<hill)sky=mix(fog,upper*.49,.14+.23*j)+.046*m;
 }
 pixel=vec4(sky+(hash(gl_FragCoord.xy)-.5)*.022,1.);
}`;

// Depth is perspective, not linear distance. Reconstruct the same ray as
// the sky shader and stop at the first solid surface.
const postSource=`#version 300 es
precision highp float;
precision highp int;
out vec4 pixel;
uniform highp sampler2D zTex;
`+uniformSource+common+`
float metres(float z){return .07/(1.000875-z);}
`;
const volumeFS=postSource+`
uniform highp sampler2D depthTex;
void main(){
 vec2 uv=gl_FragCoord.xy/sizeV;
 vec2 q=(uv*2.-1.)/scaleV;
 vec3 ray=forwardV+rightV*q.x+upV*q.y;
 float stride=min(36.,metres(texture(zTex,uv).r))/30.;
 vec3 dp=ray*stride,p=eye+dp*hash(gl_FragCoord.xy);
 float sum=0.,sun=0.;
 for(int i=0;i<30;i++){
   float forest=1.-smoothstep(1.,5.,abs(p.x+16.));
   float density=exp(-max(0.,p.y)*.48)*(.38+.62*noise(p.xz*.24+T*.025))*(1.+forest);
   vec2 s=(p.xz-lightDir.xz/lightDir.y*p.y+vec2(0.,hero.z< -135.?152.:0.))/(hero.z< -135.?205.:132.)+vec2(.5,.65);
   float lit=step(.699-p.y*.025,texture(depthTex,s).r);
   sum+=density;sun+=density*lit;p+=dp;
 }
 float facing=pow(max(0.,dot(normalize(ray),normalize(lightDir))),4.);
 vec3 air=fog*sum*.002+vec3(1.,.65,.32)*sun*(.001+.015*facing)*day;
 pixel=vec4(air*stride,1.);
}`;
const finishFS=postSource+`
uniform sampler2D imageTex,mistTex;
uniform vec3 inkMarks[4],inkFade[2];
uniform float inkBase;
vec3 woodcut(vec3 colour,float clarity){
 vec2 p=gl_FragCoord.xy;
 float wet=inkBase;
 for(int i=0;i<4;i++){
   vec3 mark=inkMarks[i];
   vec2 delta=(p-mark.xy)/max(1.,mark.z);
   wet=max(wet,inkFade[i/2][i%2]*clamp((1.-dot(delta,delta))*2.25,0.,1.));
 }
 float l=dot(colour,vec3(.25,.5,.25));
 // Vary the density of the carved mark with luminance, preserving the
 // original red cloth, amber lanterns and cyan combat highlights.
 const int stamps[5]=int[5](${RainScript.stamps.join(',')});
 int scale=max(1,int(sizeV.y/470.));
 ivec2 cell=ivec2(p.x,sizeV.y-p.y)/scale;
 int stamp=stamps[clamp(4-int(l*8.),0,4)];
 int bit=(stamp>>((cell.y%6)*5+cell.x%5))&1;
 float v=pow(clamp(l,0.,1.),.84);
 v=mix(v,floor(v*9.)/9.,.06)+(bit==1?-.014:.0035);
 vec3 paper=mix(vec3(.102,.153,.208),vec3(.94,.922,.863),v);
 float red=smoothstep(.06,.2,colour.r-colour.g*1.14);
 float cyan=smoothstep(.12,.28,colour.g-colour.r)*smoothstep(.52,.7,colour.b);
 return mix(paper,colour,max(.65+.35*wet,max(clarity,max(red,cyan))));
}
vec3 curve(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 srgb(vec3 x){return mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));}
void main(){
 vec2 uv=gl_FragCoord.xy/sizeV,edge=uv-.5,px=1./sizeV;
 float z=texture(zTex,uv).r,d=metres(z),ao=0.;
 vec3 bloom=vec3(0.);
 for(int i=0;i<8;i++){
   float a=float(i)*.7853982;
   vec2 v=vec2(cos(a),sin(a));
   vec3 b=texture(imageTex,uv+px*v*3.4).rgb;
   bloom+=max(vec3(0.),b*b-.72);
   float tap=texture(zTex,uv+px*v*clamp(sizeV.y*.19/d,1.2,11.)).r;
   float dz=d-metres(tap);
   if(tap<1.&&z<1.)ao+=smoothstep(.04,.24,dz)*(1.-smoothstep(.3,1.5,dz));
 }
 ao*=.03*(1.-smoothstep(48.,80.,d));
 float r=dot(edge,edge);
 // Keep the channels registered at the edges of the frame. Sharpen
 // mid-contrast detail gently and soften only high contrast stair steps.
 vec3 c=texture(imageTex,uv).rgb;
 vec3 mean=.25*(texture(imageTex,uv+vec2(px.x,0.)).rgb+texture(imageTex,uv-vec2(px.x,0.)).rgb
              +texture(imageTex,uv+vec2(0.,px.y)).rgb+texture(imageTex,uv-vec2(0.,px.y)).rgb);
 vec3 detail=c-mean;
 c=max(vec3(0.),c+detail*mix(.19,-.17,smoothstep(.13,.38,length(detail))));
 vec3 mist=texture(mistTex,uv).rgb;
 // Lift the toe of the curve without flattening the lanterns or pale sky.
 vec3 base=pow(c,vec3(2.2))*(1.-ao);
 vec3 fill=vec3(.02,.027,.034)*(1.-smoothstep(.0,.24,base.g));
 vec3 rgb=curve((base+fill+mist*.44)*.92)+bloom*.009;
 rgb*=mix(vec3(.94,.98,1.04),vec3(1.045,1.006,.968),smoothstep(.08,.73,rgb.g));
 rgb*=1.-r*.12;
 rgb+=(hash(gl_FragCoord.xy+floor(T*29.))-.5)*.002;
 vec3 colour=srgb(max(rgb,vec3(0)));
 // Reduce the print on the actual nearby silhouette, not on a screen-space
 // hole. Opaque foreground geometry still occludes actors normally.
 vec2 q=(uv*2.-1.)/scaleV;
 vec3 pos=eye+(forwardV+rightV*q.x+upV*q.y)*d;
 float person=1.-smoothstep(.48,.85,length((pos-hero-vec3(0.,.98,0.))*vec3(1.,.48,1.)));
 float fox=1.-smoothstep(.48,.83,length(pos-companion-vec3(0.,.38,0.)));
 float clarity=z<1.?.83*max(person,fox):0.;
 pixel=vec4(inkBase<0.?colour:woodcut(colour,clarity),1.);
}`;
