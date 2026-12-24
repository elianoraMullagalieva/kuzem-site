// Свет, отражения и материалы кольца «Күзем». Единицы сцены: миллиметры.
export const COMMON = /* glsl */`
precision highp float; precision highp sampler3D;
uniform sampler3D uSdf; uniform vec3 uSdfMin, uSdfSize; uniform vec2 uSdfAB;
uniform mat4 uRingInv, uDropInv; uniform mat3 uRingRot;
uniform float uGround; uniform int uSteps; uniform float uIsDrop; uniform vec3 uCam;
const int NL=6;
uniform vec3 uLC[NL], uLU[NL], uLV[NL], uLE[NL]; // центр, полуоси, яркость софтбоксов
uniform float uM; // разрез глаза: -1 уже, 0 наш, 1 шире
vec3 warpD(vec3 p){ float h=p.y-(1.1-.045*p.x-.0105*p.x*p.x),w=smoothstep(2.,8.,p.z),g=exp(-h*h/25.);
  return vec3(-.035*p.x*exp(-h*h/6.25)*w,.80*(1.-.4*p.x*p.x/158.8)*tanh(clamp(h/1.6,-9.,9.))*(.5+.5*g)*w,0.); }
float gS=1.; // в стекле источник виден меньшим и чётким
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
// --- поле расстояний кольца (металл и глаз)
float ringD(vec3 p){
  if(uM!=0.){ vec3 a=clamp(p,uSdfMin+.15,uSdfMin+uSdfSize-.15); p-=uM*warpD(a-uM*warpD(a)); }
  vec3 q=clamp(p,uSdfMin+.15,uSdfMin+uSdfSize-.15);
  return mix(uSdfAB.x,uSdfAB.y,texture(uSdf,(q-uSdfMin)/uSdfSize).r)+length(p-q);
}
float dropD(vec3 p){ // капля как круглый конус
  p.y+=2.; float h=4.9,r1=.72,r2=1.72; vec2 q=vec2(length(p.xz),-p.y);
  float b=(r1-r2)/h,a=sqrt(1.-b*b),k=dot(q,vec2(-b,a));
  if(k<0.)return length(q)-r1; if(k>a*h)return length(q-vec2(0.,h))-r2; return dot(q,vec2(a,b))-r1;
}
float mapW(vec3 p,bool self){
  float d=ringD((uRingInv*vec4(p,1.)).xyz);
  if(!self) d=min(d,dropD((uDropInv*vec4(p,1.)).xyz));
  return d;
}
vec3 gradW(vec3 p){ vec3 q=(uRingInv*vec4(p,1.)).xyz; const vec2 e=vec2(.3,0.);
  vec3 g=vec3(ringD(q+e.xyy)-ringD(q-e.xyy),ringD(q+e.yxy)-ringD(q-e.yxy),ringD(q+e.yyx)-ringD(q-e.yyx));
  return normalize(uRingRot*g+1e-5); }
// луч по полю: x = сколько видно света, y = расстояние до ближайшей помехи
vec2 trace(vec3 ro,vec3 rd,float cone,float t0,float tmax,bool self){
  float t=t0,vis=1.,tb=0.;
  for(int i=0;i<40;i++){ if(i>=uSteps||t>tmax)break;
    float d=mapW(ro+rd*t,self); float v=.5+.5*d/min(cone*t+.02,5.);
    if(v<vis){vis=v;tb=t;} if(vis<=0.)break; t+=clamp(abs(d)*.9,.12,5.); }
  vis=sat(vis); return vec2(vis*vis*(3.-2.*vis),tb);
}
// --- студия: софтбоксы на конечном расстоянии, края мягче при большей шероховатости
float edge(float x,float w){ return smoothstep(-w,w,x); }
vec3 softbox(vec3 ro,vec3 rd,float rough){
  vec3 c=vec3(0.);
  for(int i=0;i<NL;i++){ vec3 n=normalize(cross(uLU[i],uLV[i])); float dn=dot(rd,n),k=dot(uLC[i]-ro,n); float t=k/dn;
    if(t<=0.||abs(dn)<1e-4)continue; vec3 p=ro+rd*t-uLC[i]; float lu=length(uLU[i])*gS,lv=length(uLV[i])*gS;
    float w=t*(rough*rough*1.7+.018)/max(.28,abs(dn)); vec2 q=vec2(dot(p,uLU[i])/lu,dot(p,uLV[i])/lv);
    float rr=.97*min(lu,lv); vec2 e=abs(q)-vec2(lu,lv)+rr; float sd=length(max(e,0.))+min(max(e.x,e.y),0.)-rr; float a=edge(-sd,w)*min(1.,lu/w*1.1)*min(1.,lv/w*1.1);
    // светлее в центре, как настоящий софтбокс
    float hot=mix(1.,.62+.6*exp(-dot(q/vec2(lu,lv),q/vec2(lu,lv))*1.3),1.-rough*.6);
    c+=uLE[i]*a*hot; }
  return c;
}
float pool(vec2 p){ return exp(-dot(p-vec2(-6.,8.),p-vec2(-6.,8.))/2600.); }
const vec3 OLIVE=vec3(.0762,.0843,.0423); // #4e523a, линейно
vec3 room(vec3 ro,vec3 rd,float rough){
  float w=.06+rough*.7; float up=smoothstep(-w,w,rd.y);
  // тёплая стена напротив, мягкое пятно сверху слева, по бокам темно
  vec3 k1=rd-vec3(-.30,.10,.95),k2=rd-vec3(-.45,.80,.40),k3=rd-vec3(.62,.35,.70); float so=.22+rough*.5;
  vec3 top=vec3(.105,.101,.098)+vec3(.21,.20,.194)*exp(-dot(k1,k1)/so)+vec3(.40,.39,.38)*exp(-dot(k2,k2)/so)+vec3(.13,.128,.13)*exp(-dot(k3,k3)/(so*.7));
  float t=(ro.y-uGround)/max(.05,-rd.y); vec2 g=ro.xz+rd.xz*min(t,120.);
  vec3 fl=mix(OLIVE,vec3(.076,.072,.066),.86)*(.42+.80*pool(g)); { float sw=rough*34.; float c1=smoothstep(6.-sw*.5,62.+sw,g.y)*exp(-rd.x*rd.x*1.6); float c2=smoothstep(30.,55.,-g.x)*exp(-rd.z*rd.z*2.5); fl+=vec3(.27,.258,.25)*c1+vec3(.34,.33,.31)*c2; }
  return mix(fl,top,up);
}
// в живой студии вокруг кольца не пустота: тёмные и светлые пятна комнаты
float blot(vec3 d){ return sin(d.x*3.1+1.3+1.4*sin(d.y*2.7+.4))*sin(d.y*3.7+.9+1.2*sin(d.z*2.3))*.6+sin(d.z*4.3+d.x*2.9+2.1)*sin(d.y*5.1-d.x*3.3)*.4; }
vec3 envL(vec3 ro,vec3 rd,float rough){ float b=blot(rd); float k=clamp(1.+b*mix(1.5,.75,rough),.12,2.6); return room(ro,rd,rough)*k+softbox(ro,rd,rough); }
// рассеянный свет
vec3 irr(vec3 p,vec3 n,float wrap){
  vec3 c=mix(OLIVE*.35,vec3(.115,.112,.10),n.y*.5+.5);
  for(int i=0;i<NL;i++){ vec3 L=uLC[i]-p; float d2=dot(L,L); L/=sqrt(d2); vec3 nn=cross(uLU[i],uLV[i]); float A=4.*length(nn);
    c+=uLE[i]*A*abs(dot(normalize(nn),L))*sat((dot(n,L)+wrap)/(1.+wrap))/(PI*d2+A*.4); }
  return c;
}
const vec3 SILVER=vec3(.94,.900,.875);
// отражённый луч с учётом того, что кольцо отражается само в себе
vec3 reflectScene(vec3 P,vec3 R,vec3 Rs,vec3 Ng,float rough,bool self){
  float up=max(dot(Rs,Ng),0.);
  vec2 h=trace(P+Ng*.10,Rs,min(.05+rough*.55,up*.75+.03),.32,34.,self);
  vec3 L=envL(P,R,rough);
  if(h.x<.995){
    vec3 Q=P+Rs*h.y; vec3 Nh=gradW(Q); vec3 q=(uRingInv*vec4(Q,1.)).xyz; vec3 R2=reflect(R,Nh);
    float occ=sat(mapW(Q+R2*2.2,false)/1.3)*.8+.2;
    vec3 L2=envL(Q,R2,max(rough,.42))*SILVER*.86*occ;
    vec2 e=vec2((q.x+.25)/8.2,(q.y-.45)/((3.3-.02*q.x*q.x)*(1.+.2*uM))); float ey=smoothstep(1.25,.7,dot(e,e))*smoothstep(6.,11.,q.z)*smoothstep(-.1,.5,(transpose(uRingRot)*Nh).z);
    if(ey>0.){ float ir=length(vec2(q.x+.25,q.y-.5)); vec3 ec=mix(vec3(.22,.25,.2),vec3(.55,.53,.5),smoothstep(3.6,4.,ir)); ec=mix(vec3(.10,.10,.09),ec,smoothstep(.6,2.2,ir)); L2=mix(L2,ec*irr(Q,uRingRot*vec3(0,0,1),.2)*.8,ey); }
    if(!self){ float dd=dropD((uDropInv*vec4(Q,1.)).xyz); L2=mix(L2,envL(Q,normalize(R+vec3(0.,.6,.4)),.55)*SILVER*.7,smoothstep(.9,.0,dd)); }
    L=mix(L2,L,h.x);
  }
  return L;
}
vec3 tone(vec3 c){ // плёночная кривая: плотные тени, мягкие света
  vec3 x=max(c*uExpo*.70,0.); vec3 r=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return clamp(r,0.,1.);
}
`;
export const VERT = /* glsl */`
uniform float uM; // разрез глаза: -1 уже, 0 наш, 1 шире
vec3 warpD(vec3 p){ float h=p.y-(1.1-.045*p.x-.0105*p.x*p.x),w=smoothstep(2.,8.,p.z),g=exp(-h*h/25.);
  return vec3(-.035*p.x*exp(-h*h/6.25)*w,.80*(1.-.4*p.x*p.x/158.8)*tanh(clamp(h/1.6,-9.,9.))*(.5+.5*g)*w,0.); }
attribute vec4 _bake; varying vec3 vP,vN,vO,vNo; varying vec4 vB;
uniform float uKind; uniform vec4 uEye; uniform vec2 uEyeR;
float ez(vec2 p){ float r=min(length(p-uEye.xy),9.3),R=uEyeR.x,C=uEyeR.y; float s=R-sqrt(R*R-r*r),c=-.62+C-sqrt(max(C*C-min(r,5.)*min(r,5.),0.)),q=clamp(.5+.5*(c-s)/.16,0.,1.); return uEye.w-(c+(s-c)*q-.16*q*(1.-q))+p.y*uEye.z; }
void main(){ vec3 p=position,n=normal; vO=p; vB=_bake;
  if(uM!=0.){ vec3 d=uM*warpD(p);
    if(uKind>.5){ vec3 q=p+d; if(uKind<1.5){ q.z+=ez(q.xy)-ez(p.xy); vec2 e=vec2(.03,0.); n=normalize(vec3(ez(q.xy-e.xy)-ez(q.xy+e.xy),ez(q.xy-e.yx)-ez(q.xy+e.yx),.06)); } p=q; vO=q; }
    else { const float e=.05; mat3 J=mat3(1.); for(int k=0;k<3;k++){ vec3 a=vec3(0.); a[k]=e; J[k]+=uM*(warpD(p+a)-warpD(p-a))/(2.*e); } n=normalize(transpose(inverse(J))*n); p+=d; } }
  vNo=n; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;

export const SILVER_FRAG = /* glsl */`
uniform float uExpo; ${COMMON}
uniform sampler2D uTex; uniform float uMicro, uSand;
varying vec3 vP,vN,vO,vNo; varying vec4 vB; out vec4 frag;
// тёмные пятна старого серебра там же, где на героине: слева внизу, островок справа внизу, крапины справа вверху
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float el(vec2 p,vec2 c,vec2 r,float a){ p-=c; p=vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a))/r; return exp(-dot(p,p)); }
float spots(vec3 o,float fine){
  if(o.z<4.)return 0.; vec2 p=o.xy; float a=ns(p*.85+3.1)*.55+ns(p*2.1+9.)*.29+ns(p*5.3)*.16, b=ns(p*vec2(6.5,9.)+20.)*.6+ns(p*15.)*.4;
  float l=max(el(p,vec2(-6.2,-4.1),vec2(3.3,1.5),-.45),.8*el(p,vec2(-10.,-1.7),vec2(1.9,.9),-.6)), r=el(p,vec2(5.3,-3.7),vec2(2.7,1.15),.42), u=el(p,vec2(8.1,3.2),vec2(2.4,1.2),-.75);
  float m=.85*smoothstep(.50,.78,l*.62+a*.5+(fine-.5)*.35)+.72*smoothstep(.36,.84,r*.72+(ns(p*.85+3.1)*.7+ns(p*2.6+4.)*.3)*.40+(b-.5)*.10+(fine-.5)*.16)+.62*smoothstep(.52,.88,u*.5+b*.55);
  return sat(m)*smoothstep(4.,7.,o.z); }
void main(){
  vec3 No=normalize(vNo), N=normalize(vN), V=normalize(uCam-vP);
  if(!gl_FrontFacing){ No=-No; N=-N; }
  // микрорельеф с трёх сторон, без швов
  vec3 w=pow(abs(No),vec3(6.)); w/=w.x+w.y+w.z;
  const float S=.2; vec3 tx=texture(uTex,vO.zy*S+.13).rgb, ty=texture(uTex,vO.xz*S+.47).rgb, tz=texture(uTex,vO.xy*S).rgb;
  // blue=шероховатость, red=x, green=y
  vec3 t2=(w.x>w.y&&w.x>w.z)?texture(uTex,vO.zy*S*.37+.61).rgb:(w.y>w.z?texture(uTex,vO.xz*S*.37+.21).rgb:texture(uTex,vO.xy*S*.37+.77).rgb); tx.rg=mix(tx.rg,t2.rg,.42); ty.rg=mix(ty.rg,t2.rg,.42); tz.rg=mix(tz.rg,t2.rg,.42);
  vec2 bx=tx.rg*2.-1., by=ty.rg*2.-1., bz=tz.rg*2.-1.;
  vec3 m=vec3(0.,bx.y,bx.x)*w.x+vec3(by.x,0.,by.y)*w.y+vec3(bz.x,bz.y,0.)*w.z;
  float rt=tx.b*w.x+ty.b*w.y+tz.b*w.z;
  // крупные разводы ношения
  vec3 ow=vO*S*.23; float wear=texture(uTex,ow.xy+.3).b*w.z+texture(uTex,ow.zy).b*w.x+texture(uTex,ow.xz).b*w.y; wear=(wear-.5)*2.; vec3 om=vO*S*.55; float smg=texture(uTex,om.xy+.71).b*w.z+texture(uTex,om.zy+.17).b*w.x+texture(uTex,om.xz+.43).b*w.y; smg=smoothstep(.25,.75,smg);
  float cav=vB.g, ao=vB.r, lid=vB.b;
  float ridge=smoothstep(.62,.84,cav), pit=smoothstep(.53,.40,cav);
  float sp=uIsDrop>.5?0.:spots(vO,rt);
  float amp=uMicro*mix(.42,1.1,lid)*(1.+.35*sp);
  vec3 no=normalize(No+m*amp-No*dot(No,m)*amp);
  // шлифовка: короткие риски в одну сторону, чуть разного наклона
  float px0=length(fwidth(vO)); vec2 sq=(w.x>w.y&&w.x>w.z)?vO.zy:(w.y>w.z?vO.xz:vO.xy); float sgr=0.;
  if(uSand>0.){ vec2 a1=vec2(sq.x*.94+sq.y*.34,sq.y*.94-sq.x*.34),a2=vec2(sq.x*.99+sq.y*.10,sq.y*.99-sq.x*.10);
    float g1=ns(a1*vec2(1.5,17.)),g2=ns(a2*vec2(2.3,31.)+7.); sgr=(g1*.6+g2*.4-.5)*uSand*smoothstep(.16,.03,px0);
    vec3 dir=(w.x>w.y&&w.x>w.z)?vec3(0.,.94,-.34):(w.y>w.z?vec3(-.34,0.,.94):vec3(-.34,.94,0.)); no=normalize(no+(dir-No*dot(No,dir))*sgr*.34); }
  vec3 Nn=normalize(uModelRot*no);
  // размытие микрорельефа вдали переводим в шероховатость
  float px=length(fwidth(vO)); float far=smoothstep(.004,.05,px);
  float rough=clamp(.35+.42*(rt-.5)+.09*wear+.17*pit-.12*ridge+far*.05+.10*sp+uSand*.15,.12,.82);
  vec3 R=reflect(-V,Nn); if(dot(R,N)<0.02) R=normalize(R+N*(.04-dot(R,N)));
  bool self=uIsDrop>.5; vec3 Rs=reflect(-V,N); Rs=normalize(mix(Rs,R,.25));
  vec3 A=reflectScene(vP,R,Rs,N,rough,self);
  // второй слой: матовая потёртость поверх полировки
  vec3 Rb=normalize(mix(R,Nn,.18)); vec3 B=envL(vP,Rb,.78)*mix(.35,1.,ao);
  float haze=clamp(.40+.16*wear+.40*(rt-.5)+.25*pit-.2*ridge+.18*sp+uSand*.24,.06,.92);
  vec3 L=mix(A,B,haze);
  float nv=sat(dot(Nn,V)); vec3 F=SILVER+(1.-SILVER)*pow(1.-nv,5.);
  // патина в углублениях, светлые рёбра
  float tar=sat(pit*.85+(1.-smoothstep(.25,.85,ao))*.75+.14*wear); vec3 pat=mix(vec3(1.),vec3(.27,.243,.22),tar);
  float so=mix(.06,1.,pow(smoothstep(.08,.86,ao),1.25));
  vec3 c=L*F*pat*so*(1.+.10*ridge)*mix(vec3(.90,.893,.886),vec3(1.03),smg);
  c*=1.+sgr*.42;
  c*=mix(vec3(1.),vec3(.45,.438,.428)*(.80+.55*smoothstep(.45,.75,rt)),sp);
  frag=vec4(tone(c),1.);
}`;

export const EYE_FRAG = /* glsl */`
uniform float uExpo; ${COMMON}
uniform sampler2D uIris,uIris2; uniform float uMix,uPup,uDive; uniform vec4 uEye; // EX,EY,T,YA
vec3 irisT(vec2 u){ vec3 a=texture(uIris,u).rgb; return uMix>0.?mix(a,texture(uIris2,u).rgb,uMix):a; }
varying vec3 vP,vN,vO,vNo; varying vec4 vB; out vec4 frag;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vP); mat3 toO=transpose(uRingRot);
  vec3 nO=normalize(vNo),vOo=toO*V;
  vec2 s=vO.xy-uEye.xy; float rs=length(s);
  float ao=vB.r; float lidSh=trace(vP+N*.12,normalize(uLC[0]-vP),.22,.3,22.,false).x;
  float shade=mix(.34,1.,lidSh)*pow(smoothstep(.06,.86,ao),1.35)*mix(1.,.72,smoothstep(1.,8.,s.x))*mix(1.,.10,smoothstep(5.4,7.4,abs(s.x)+.25*max(-s.y,0.)));
  // --- белок: молочное стекло с мягким тоном и едва заметными сосудами
  float v1=ns(s*vec2(1.1,3.2)+3.*ns(s*.9)); float vein=smoothstep(.035,.0,abs(v1-.5))*smoothstep(4.6,8.,rs)*.35;
  vec3 scl=mix(vec3(.56,.56,.585),vec3(.40,.33,.31),vein+.20*smoothstep(4.5,8.5,rs)); scl*=.92+.08*ns(s*1.7);
  vec3 body=scl*irr(vP,normalize(N+vec3(0,.15,0)),.35)*shade;
  // --- радужка в глубине: луч преломляется в роговице
  vec3 rd=refract(-vOo,nO,1./1.42); float T=uEye.z;
  // плоскость радужки: z - y*T = YA - глубина, лёгкая воронка к зрачку
  float dz=rd.z-rd.y*T; float D=1.30; float t=0.; vec2 q=s;
  for(int k=0;k<3;k++){ float r=length(q); float dep=D+.22*smoothstep(3.6,1.2,r); t=((uEye.w-dep)-(vO.z-vO.y*T))/dz; q=s+rd.xy*t; }
  float ri=length(q); const float R0=1.18; float rr=ri<uPup?ri*R0/uPup:R0+(ri-uPup)*(3.93-R0)/(3.93-uPup); vec2 uv=q*(rr/max(ri,1e-3))/3.93/1.04*.5+.5; // зрачок дышит
  vec3 ic=irisT(uv); ic*=ic; ic=mix(vec3(dot(ic,vec3(.3,.6,.1))),ic,mix(.80,1.,smoothstep(1.6,2.6,rr))); // ~ sRGB -> линейно
  // свет в радужке: линза роговицы собирает его напротив источника
  vec3 kl=normalize(toO*(uLC[0]-vP)); float ca=.80+.62*dot(q/3.9,-kl.xy)+.12*(1.-ri/3.9);
  vec3 P2=vP; vec3 il=irr(P2,normalize(uRingRot*vec3(0.,T*-.6,1.)),.25);
  float ish=mix(.42,1.,trace(vP+N*.12+uRingRot*vec3(q-s,0.)*.6,normalize(uLC[0]-vP),.35,.3,22.,false).x)*smoothstep(.12,.80,ao);
  vec3 iris=ic*il*max(ca,.25)*ish*.60;
  iris*=mix(1.,.62,smoothstep(2.9,3.8,ri))*mix(.72,1.,smoothstep(3.6,.8,s.y));
  iris=mix(iris,vec3(.012,.013,.012),smoothstep(3.72,4.02,ri)); // тёмная стенка ободка
  float win=1.-smoothstep(3.80,3.99,rs);
  float ringD_=smoothstep(4.35,3.95,rs);
  body*=mix(1.,.42,ringD_); // мягкий переход к ободку
  vec3 c=mix(body,iris,win);
  // --- влажный блик: чистое стекло
  vec3 R=reflect(-V,N); float nv=sat(dot(N,V)); float F=.043+.957*pow(1.-nv,5.);
  float wob=.02; vec3 Nw=normalize(N+wob*.12*vec3(ns(s*2.)-.5,ns(s*2.+7.)-.5,0.)); R=reflect(-V,Nw);
  gS=.74; vec3 sp=reflectScene(vP,R,R,N,mix(.2,.05,win)+.3*smoothstep(3.4,3.9,rs)*smoothstep(5.2,4.3,rs),false); gS=1.; sp*=(1.-uDive)*(1.-.86*smoothstep(1.3,2.15,uPup)*smoothstep(uPup+.25,uPup-.35,ri));
  c+=sp*F*smoothstep(.05,.5,ao)*mix(.55,1.35,win);
  frag=vec4(tone(c),1.);
}`;

export const BACK_FRAG = /* glsl */`
uniform float uExpo; ${COMMON}
uniform sampler2D uIris,uIris2; uniform float uMix; uniform vec4 uEye;
varying vec3 vP,vN,vO,vNo; varying vec4 vB; out vec4 frag;
void main(){ vec3 N=normalize(vN),V=normalize(uCam-vP); vec3 vo=transpose(uRingRot)*V; vec3 rd=refract(-vo,normalize(vNo),1./1.45);
  vec2 q=vO.xy-uEye.xy+rd.xy/max(rd.z,.2)*1.6; float r=length(q); vec3 ic=mix(texture(uIris,q/3.93/1.04*.5+.5).rgb,texture(uIris2,q/3.93/1.04*.5+.5).rgb,uMix); ic*=ic;
  vec3 c=mix(ic*.10,vec3(.045,.043,.038),smoothstep(3.7,4.1,r))*irr(vP,N,.4)*.9;
  vec3 R=reflect(-V,N); float F=.04+.96*pow(1.-sat(dot(N,V)),5.); c+=reflectScene(vP,R,R,N,.12,false)*F;
  frag=vec4(tone(c),1.); }`;

export const GEM_VERT = /* glsl */`
varying vec3 vP,vN,vO,vNo; void main(){ vO=position; vNo=normal; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const GEM_FRAG = /* glsl */`
uniform float uExpo; ${COMMON}
uniform vec4 uPl[NP]; uniform mat3 uGemRot; uniform float uGemR; uniform int uBounce;
varying vec3 vP,vN,vO,vNo; out vec4 frag;
// луч внутри выпуклого многогранника: ближайшая из граней
float hit(vec3 o,vec3 d,out vec3 n){ float tm=1e5; n=vec3(0.,0.,-1.);
  for(int i=0;i<NP;i++){ float dn=dot(uPl[i].xyz,d); if(dn>1e-4){ float t=-(dot(uPl[i].xyz,o)+uPl[i].w)/dn; if(t<tm){tm=t;n=uPl[i].xyz;} } }
  // рундист: цилиндр
  float a=dot(d.xy,d.xy),b=dot(o.xy,d.xy),c=dot(o.xy,o.xy)-uGemR*uGemR*.98; float s=b*b-a*c; if(s>0.&&a>1e-6){ float t=(-b+sqrt(s))/a; if(t>0.&&t<tm){tm=t;n=normalize(vec3(o.xy+d.xy*t,0.));} }
  return max(tm,0.); }
vec3 sky(vec3 d){ vec3 w=uGemRot*d; vec3 e=envL(vP,w,.10);
  // мелкие огни студии: дают камню искру
  float s=0.; for(int i=0;i<5;i++){ float a=float(i)*2.4+.6; vec3 l=normalize(vec3(cos(a)*.75,.55+.25*sin(a*1.7),sin(a)*.55+.55)); s+=smoothstep(.9925,.9975,dot(w,l)); }
  return e*1.15+s*vec3(9.); }
float chan(vec3 o,vec3 d0,vec3 n0,float ior,int ch){
  vec3 d=refract(d0,n0,1./ior); float e=1.,acc=0.; o-=n0*1e-3;
  for(int b=0;b<7;b++){ if(b>=uBounce)break; vec3 n; float t=hit(o,d,n); o+=d*t; float ci=dot(d,n); float k=1.-ior*ior*(1.-ci*ci);
    if(k>0.){ float ct=sqrt(k); float r0=(ior*ci-ct)/(ior*ci+ct),r1=(ci-ior*ct)/(ci+ior*ct); float F=.5*(r0*r0+r1*r1); vec3 od=normalize(d*ior-n*(ior*ci-ct));
      // выше рундиста свет уходит в студию, ниже упирается в стенку закрепки
      float L=(n.z>.05)?sky(od)[ch]:(.05+.10*sat(od.z+1.)); acc+=e*(1.-F)*L; e*=F; if(e<.02)break; }
    d=reflect(d,n); o-=n*1e-3; }
  return acc+e*.12; }
void main(){ vec3 n=normalize(vNo); vec3 V=transpose(uGemRot)*normalize(uCam-vP); vec3 d=-V;
  vec3 o=vO; vec3 c=vec3(chan(o,d,n,2.405,0),chan(o,d,n,2.426,1),chan(o,d,n,2.455,2));
  float nv=sat(dot(n,V)); float F=.172+.828*pow(1.-nv,5.); c=c*(1.-F)*.92+sky(reflect(d,n))*F*.8;
  float rim=length(vO.xy)/uGemR; c*=mix(1.,.55,smoothstep(.9,1.,rim));
  frag=vec4(tone(c),1.); }`;

export const GROUND_VERT = /* glsl */`varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
// мягкая тень живёт отдельным слоем на столе: в движении плавно догоняет кольцо, в покое сходится, цвет её не касается
export const SHADOW_FRAG = /* glsl */`
uniform float uExpo; ${COMMON}
varying vec2 u; out vec4 frag; uniform sampler2D uPrev; uniform float uTurn, uK;
const float uSpread=1.25;
// большой источник: несколько лучей по его площади, в покое они поворачиваются и тень становится студийной
// сфера вокруг кольца: лучи мимо неё не считаем вовсе
const vec3 BC=vec3(0.,.5,0.); const float BR=17.;
float ray(vec3 p,vec3 rd,float cone,float tmax){ vec3 o=BC-p; float b=dot(o,rd); float m=sqrt(max(dot(o,o)-b*b,0.)); float R=BR+cone*max(b,0.)*.5; if(m>R||b<-R)return 1.;
  float h=sqrt(R*R-m*m); return trace(p,rd,cone,max(.15,b-h),min(tmax,b+h),false).x; }
float area(vec3 p,int l,int cnt,float cone,float tmax){
  float s=0.; for(int i=0;i<12;i++){ if(i>=cnt)break; float a=(float(i)+uTurn)*6.28318/float(cnt)+.6; float r=cnt==1?0.:sqrt((mod(float(i)+uTurn*7.,float(cnt))+.5)/float(cnt))*.95;
    s+=ray(p+vec3(0,.05,0),normalize(uLC[l]+uLU[l]*cos(a)*r*uSpread+uLV[l]*sin(a)*r*uSpread-p),cone,tmax); } return s/float(cnt); }
void main(){ vec3 p=vec3((u.x-.5)*96.,uGround,(u.y-.5)*96.); float r=length(p.xz); vec2 s=vec2(1.);
  if(r<48.) s.x=mix(area(p,0,8,.22,60.),1.,smoothstep(22.,46.,r)); if(r<34.) s.y=mix(area(p,1,3,.34,45.),1.,smoothstep(16.,34.,r));
  frag=vec4(mix(texture(uPrev,u).rg,s,uK),0.,1.); }`;
export const GROUND_FRAG = /* glsl */`
uniform float uExpo; ${COMMON}
varying vec3 vP; out vec4 frag; uniform sampler2D uTex, uSh; uniform float uCard;
float gh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float gv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 p=vP; float r=length(p.xz); float sh=1.,ao=1.,sh2=1.;
  if(r<75.){ if(r<47.){ vec2 q=texture(uSh,p.xz/96.+.5).rg; sh=q.x; sh2=q.y; }
    float a=0.; if(r<30.) for(int i=1;i<=6;i++){ float h=float(i*i)*.32; a+=sat(1.-max(mapW(p+vec3(0.,h,0.),false),0.)/min(h+.1,5.4))/float(i+1); } ao=1.-sat(a*.74); }
  // отсвет серебра на столе
  float gr=texture(uTex,p.xz*.045).b-.5, g2=texture(uTex,p.zx*.21).r-.5; 
  float lit=.80+.34*pool(p.xz); vec3 c=OLIVE*lit; c*=1.+.05*gr+.10*g2*exp(-r/60.)+.10*(texture(uTex,p.xz*.31).b-.5)*exp(-r/70.);
  // зерно матовой бумаги, как под кольцом на фото; вдали гаснет, чтобы не рябило
  vec2 gp=p.xz*7.; float fw=length(fwidth(gp)); float gn=(gv(gp)+.6*gv(gp*2.3+9.)-.8)*smoothstep(1.6,.35,fw)+(gv(gp*.33+3.)-.5)*.5*smoothstep(3.5,.9,fw);
  c*=1.+.17*gn*exp(-r/80.);
  c*=mix(.17,1.,sh)*mix(.72,1.,sh2)*mix(.12,1.,ao);
  c=mix(c,OLIVE,smoothstep(60.,190.,r));
  // в карточке украшения фон как на фото: та же олива и её неровная фактура
  if(uCard>.5){ float m=gv(p.xz*.9+3.)*.5+gv(p.xz*2.1+7.)*.3+gv(p.xz*4.7)*.2-.5; float f2=(gv(gp*1.7+5.)-.5)*smoothstep(1.8,.4,fw*1.7); c*=vec3(.0545,.0578,.0319)/OLIVE*(1.+(.20*m+.20*f2)*exp(-r/90.)); }
  frag=vec4(c,1.);
}`;
