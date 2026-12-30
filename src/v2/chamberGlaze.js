// Reflected light on authored stone, metal and glass. Choose by material
// name to avoid modifying texts, switches and puzzle feedback colours.
const surfaces={
  water:/^Water courts (?:floor|pale|stone|recess|ice)$/,
  balance:/^Balance (?:paving|wall|vault)|^(Carved|Ivory) limestone$/,
  fire:/^(Floor stone|Quiet basalt|Ash stone)/,
  shadow:/^(?:Lunar|Courts) (?:pale|stone|recess|floor)$/,
  strata:/^(Inlay|Shaft|Archive) (?:stone|floor)/,
  sift:/^Atelier (?:stone|floor)/
};
export function reflectedLight(id,name){
 if(!name)return '';
 if(/^(?:Chronicle (aged bronze|worn bronze edge)|Guardian .*bronze|Deity .*gold|Lunar brass|Aged brass|Water courts brass|Courts brass|Atelier brass|Weathered bronze handrail)/.test(name))return 'metal';
 if(id==='fire'){
   if(name==='Bronze • forged warm')return 'forged';
   if(name==='Lamp • amber glass')return 'amber';
   if(name==='Recesses and grout')return 'ember';
   if(name==='Ash stone • warm trim')return 'coping';
   if(/^Fire (?:coursed basalt|recessed mortar)/.test(name))return 'firewall';
 }
 if(name==='Lamp mast')return 'mast';
 if(name==='Balance paving limestone')return 'paving';
 if(id==='strata'&&/^Chronicle (?:violet basalt|sandstone strata|dark basalt)/.test(name))return 'night';
 if(id==='balance'&&/^Deity (?:ivory stone|deep jade)/.test(name))return 'jade';
 if(id==='fire'&&/^Guardian (?:basalt skin|carved hair|charcoal robe)/.test(name))return 'cinder';
 if(id==='water'&&name==='Material_0')return 'foam';
 return surfaces[id]?.test(name)?id:'';
}

// vViewPosition is the negated view-space point. Multiplying by the
// transposed camera rotation gives world coordinates even for instances.
const hall=`
   float corridor=step(6.,point.z)+step(abs(point.z+14.),2.)+step(abs(point.z+34.),2.);
   float w=mix(7.,point.z>6.?3.:2.5,clamp(corridor,0.,1.));
   float edge=max(0.,w-abs(point.x));
   float low=1.-smoothstep(0.,1.36,max(edge,point.y));
   float glow=1.-smoothstep(.04,4.1,edge);
   float pattern=.5+.5*cos((point.z+.2)*1.571);
   outgoingLight*=1.-.37*low;
   outgoingLight+=vec3(.074,.037,.01)*glow*(.4+.6*pattern)*(1.-smoothstep(2.,5.,point.y));
   outgoingLight+=vec3(.021,.035,.033)*exp(-point.y*point.y*.8);`;
// 불의 벽은 돌빛 위에 띠를 하나 더 두른다.
const hearth=`
   float gate=1.-smoothstep(0.,5.2,abs(point.z-19.1));
   float rim=smoothstep(1.,4.4,abs(point.x))*gate;
   float pulse=.92+.06*sin(4.*phase)+.02*cos(phase*9.3);
   float heat=max(rim,1.-smoothstep(-2.8,.23,point.y));
   outgoingLight+=vec3(.45,.083,.01)*heat*pulse;
   outgoingLight*=mix(.78,1.,smoothstep(.02,.94,point.y)+.78*upward);
   // 발길이 뜸한 자리의 그을음. 넓은 바닥이 한 가지 갈색으로 보이지 않게 한다.
   float ash=sin(point.x*.61+1.3*sin(point.z*.43))+sin(point.z*.57+1.1*sin(point.x*.37+2.));
   outgoingLight*=mix(vec3(1.),mix(vec3(.76,.74,.88),vec3(1.2,1.12,1.06),smoothstep(-1.5,1.3,ash)),upward);`;
export const response={
 // 눈높이 위의 불꽃 띠. 세운 면에만 그린다.
 firewall:hearth+`
   vec3 side=abs((vec4(normal,0.)*viewMatrix).xyz);float px=max(length(dFdx(point)),length(dFdy(point)));
   if(upward<.2&&point.y>2.){
     float u=side.x>side.z?point.z:point.x,y=point.y-3.4;
     float inside=1.-smoothstep(.34,.34+px,abs(y)),line=1.-smoothstep(.03,.03+px,abs(abs(y)-.39));
     float sway=.05*sin(phase*2.1+floor(u/.9)*1.9),t=abs(fract(u/.9+sway*(y+.3))-.5)*2.;
     float tongue=-.24+.5*pow(1.-t,1.7)-y,flame=smoothstep(-px,px,tongue)*step(-.24,y);
     outgoingLight=mix(outgoingLight,outgoingLight*.42,inside);
     outgoingLight=mix(outgoingLight,mix(vec3(.62,.2,.02),vec3(.42,.035,.004),smoothstep(.03,.24,tongue))*(.8+.2*pulse),inside*flame);
     outgoingLight=mix(outgoingLight,vec3(.27,.12,.04),line*.85);}`,
 // 줄눈 속에서 천천히 옮겨 다니는 불씨.
 ember:`
   float drift=sin(point.x*.83+phase*.31)+sin(point.z*.71-phase*.23)+sin((point.x+point.z)*.37+1.7);
   outgoingLight*=.7;
   outgoingLight+=vec3(1.15,.17,.012)*step(.5,upward)*step(-.6,point.y)*smoothstep(-.1,1.7,drift)*(.7+.3*sin(phase*1.7+point.x));`,
 // 난간과 받침의 덮개돌. 살구색 한 가지이던 것을 그을린 돌로 가라앉힌다.
 coping:hearth+`
   float soot=.5+.5*sin(point.x*1.9+sin(point.z*2.3))*sin(point.z*1.7+point.y*2.1);
   outgoingLight*=mix(vec3(.4,.4,.5),vec3(.72,.7,.76),soot*.6+.4*upward);
   outgoingLight+=vec3(.3,.12,.03)*edgeLight;`,
 amber:`
   float core=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight=mix(vec3(.62,.13,.012),vec3(1.,.42,.08),core*core)*(.94+.06*sin(phase*3.1+point.x*2.+point.z));`,
 // 벼린 놋쇠. 밝은 주황 한 가지이던 것을 어두운 몸과 밝은 모서리로 나눈다.
 forged:`
   vec3 halfAngle=normalize(normalize(vViewPosition)+mat3(viewMatrix)*normalize(vec3(-.53,.77,.4)));
   float flash=pow(max(0.,dot(normal,halfAngle)),18.);
   float dint=.5+.5*sin(point.x*5.3+sin(point.y*6.1)*1.3)*sin(point.z*5.7+point.y*4.3);
   outgoingLight*=mix(vec3(.3,.24,.24),vec3(.62,.53,.47),.55*upward+.45*dint);
   outgoingLight+=vec3(.72,.46,.19)*(flash*.8+edgeLight*.3);`,
 // 등불을 매단 기둥. 골을 파고 놋쇠 고리를 두른다.
 mast:`
   vec3 side=abs((vec4(normal,0.)*viewMatrix).xyz);float px=max(length(dFdx(point)),length(dFdy(point)));
   float u=side.x>side.z?point.z:point.x,groove=abs(fract(u*5.2)-.5),ring=abs(fract(point.y/1.7+.32)-.5)*1.7;
   outgoingLight*=mix(vec3(.4,.47,.8),vec3(.66,.72,1.),smoothstep(0.,7.,point.y));
   outgoingLight*=1.-.4*(1.-upward)*(1.-smoothstep(.1,.1+px*5.2,groove));
   outgoingLight=mix(outgoingLight,vec3(.6,.45,.22)*(.7+.5*edgeLight),(1.-upward)*(1.-smoothstep(.06,.06+px,ring)));`,
 night:`
   float fall=1.-smoothstep(1.,11.,point.y);
   float pleat=sin(24.*atan(point.x,point.z+75.4));
   float stitch=pow(.5+.5*pleat,12.)*fall;
   outgoingLight*=mix(vec3(.29,.19,.67),vec3(.62,.48,1.04),1.-fall);
   outgoingLight+=stitch*vec3(.114,.049,.151);
   outgoingLight+=vec3(.077,.045,.19)*edgeLight+vec3(.016,.009,.044)*(.5+.5*pleat)*fall;`,
 jade:`
   float lower=1.-smoothstep(1.92,3.72,point.y);
   outgoingLight*=mix(vec3(.58,.81,.75),vec3(.14,.52,.55),lower);
   outgoingLight+=edgeLight*vec3(.07,.34,.29)+vec3(.078,.042,.004)*upward;`,
 foam:`
   float dress=1.-smoothstep(2.81,3.72,point.y);
   outgoingLight=mix(outgoingLight*vec3(.69,.83,1.),pow(max(outgoingLight,vec3(.0)),vec3(1.42))*vec3(.34,.61,.91),dress);
   outgoingLight+=vec3(.035,.15,.23)*edgeLight;`,
 cinder:`
   float hot=1.-smoothstep(.2,2.2,length(point-vec3(1.,6.,-52.)));
   float face=smoothstep(6.62,6.95,point.y)*(1.-smoothstep(7.23,7.52,point.y));
   float stitch=smoothstep(.955,.995,cos(32.*atan(point.x,point.z+53.)))*(1.-smoothstep(4.9,6.3,point.y));
   outgoingLight*=vec3(.71,.54,.59);
   outgoingLight+=face*vec3(.135,.054,.024)*(.48+.68*upward);
   outgoingLight+=stitch*vec3(.17,.05,.006);
   outgoingLight+=vec3(.54,.16,.042)*(edgeLight*.72+hot*.48)+vec3(.075,.018,.003)*upward;`,
 metal:`
   vec3 halfAngle=normalize(normalize(vViewPosition)+mat3(viewMatrix)*normalize(vec3(-.53,.77,.4)));
   float flash=pow(max(0.,dot(normal,halfAngle)),25.);
   float glint=pow(1.-abs(clamp(dot(normal,normalize(vViewPosition)),-1.,1.)),3.);
   outgoingLight*=vec3(.94,.79,.66);
   outgoingLight+=vec3(.62,.42,.139)*(flash+glint*.32);`,
 water:`
   vec2 uv=point.xz+point.y*vec2(.52,.89);
   float t=phase*.81;
   vec2 q=uv*3.26+.81*sin(uv.yx*2.17+vec2(t,-t))+.36*cos(uv*4.8-vec2(.7,.94)*t);
   float ripple=sin(q.x+.67*sin(q.y+t))+sin(q.y-t*.68)+.44*sin(q.x+q.y+t);
   float line=1.-smoothstep(.012,.26+fwidth(ripple),abs(ripple));
   float near=1.-smoothstep(8.,24.,length(vViewPosition));
   float reach=near*(1.-smoothstep(.2,2.83,point.y));
   float rim=smoothstep(4.,8.7,abs(point.x));
   outgoingLight*=mix(vec3(.82,1.,1.09),vec3(1.),smoothstep(.05,2.65,point.y));
   outgoingLight+=vec3(.096,.18,.185)*reach*(line+.22)*(.58+.51*rim);
   outgoingLight*=1.-.26*rim*(1.-smoothstep(.03,.78,point.y));`,
 balance:hall,
 // 바닥은 그늘에서도 돌빛이 남게 하고, 벽을 따라 상감 띠를 두른다.
 paving:hall+`
   float px=max(length(dFdx(point)),length(dFdy(point))),lit=smoothstep(.2,.5,dot(outgoingLight,vec3(.3,.59,.11)));
   outgoingLight*=mix(vec3(1.5,1.24,1.36),vec3(1.05,1.,.96),lit);
   float strip=(1.-smoothstep(.13,.13+px,abs(edge-.95)))*step(.5,upward),rule=(1.-smoothstep(.02,.02+px,abs(abs(edge-.95)-.17)))*step(.5,upward);
   float bead=abs(fract(point.z/.6)-.5)*.6+abs(edge-.95);
   outgoingLight=mix(outgoingLight,vec3(.05,.24,.25)*(.6+lit),strip*.85);
   outgoingLight=mix(outgoingLight,vec3(.6,.4,.13)*(.6+.6*lit),max(rule,strip*(1.-smoothstep(.07,.07+px,bead)))*.85);`,
 fire:hearth,
 shadow:`
   float ray=pow(.5+.5*cos(point.z*1.3+point.y*.47),6.);
   float glint=1.-smoothstep(.14,3.9,point.y);
   outgoingLight*=vec3(.59,.68,.99);
   outgoingLight+=vec3(.023,.05,.102)*(.42+.58*ray)*glint;
   vec2 v=point.xz+vec2(0.,63.);
   float r=length(v),swirl=atan(v.y,v.x);
   float tick=smoothstep(.93,.995,cos(48.*swirl))*(1.-smoothstep(.025,.076,abs(r-3.19)));
   float thin=1.-smoothstep(.009,.018+fwidth(r),abs(abs(r-3.19)-.095));
   float pad=1.-smoothstep(1.34,2.03,r);
   outgoingLight*=1.-pad*.62;
   outgoingLight+=upward*vec3(.038,.105,.17)*(thin+tick);
   outgoingLight+=vec3(.01,.043,.105)*pow(.5+.5*cos(8.*swirl),4.)*(1.-smoothstep(2.,6.,r));
   // 낮은 담과 기둥을 한 줄로 잇는 달 새김. 그림자를 재는 바닥에는 그리지 않는다.
   if(upward<.2){
     vec3 side=abs((vec4(normal,0.)*viewMatrix).xyz);float px=max(length(dFdx(point)),length(dFdy(point)));
     vec2 q=vec2((fract((side.x>side.z?point.z:point.x)/.62)-.5)*.62,point.y-.72);
     float moon=1.-smoothstep(-px,px,max(length(q)-.115,.1-length(q-vec2(.055,.02))));
     float rule=1.-smoothstep(.008,.008+px,abs(abs(q.y)-.19)),seen=1.-smoothstep(.03,.12,px);
     outgoingLight*=1.-.3*seen*(1.-smoothstep(.18,.18+px,abs(q.y)));
     outgoingLight+=vec3(.2,.5,.66)*seen*max(moon,rule*.6);}`,
 strata:`
   float edge=smoothstep(2.1,5.6,abs(point.x));
   outgoingLight*=mix(vec3(1.04,1.,.94),vec3(.78,.79,.87),edge*.64);
   outgoingLight+=vec3(.023,.016,.003)*(1.-upward);`,
 sift:`
   float pool=1.-smoothstep(1.,5.9,abs(point.x));
   outgoingLight*=mix(vec3(.73,.8,.89),vec3(1.09,1.04,.94),pool);
   outgoingLight+=vec3(.025,.012,.005)*upward;`
};
// A shallow mineral grain in world space. Fade every octave before it
// gets smaller than a pixel, including on the lower mobile render scale.
const stoneFinish=`
   float footprint=max(length(dFdx(point)),length(dFdy(point)));
   vec2 vein=point.xz+point.y*vec2(.64,1.15);
   float cut=sin(dot(vein,vec2(7.8,13.6))+.83*sin(vein.y*6.8)+.34*sin(vein.x*18.7));
   float fleck=sin(vein.x*71.+sin(vein.y*43.))*sin(vein.y*69.);
   float grain=cut*.036*(1.-smoothstep(.04,.14,footprint))+fleck*.056*(1.-smoothstep(.006,.034,footprint));
   float shade=.5+.5*sin(vein.x*.94-vein.y*.63+.45*cos(vein.x*1.7));
   outgoingLight=pow(max(vec3(0.),outgoingLight),vec3(1.105))*(.874+.192*shade+grain);
   outgoingLight+=.012*edgeLight;
`;
export function glaze(surface){
 if(!surface)return '';
 return `{
   vec3 point=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   float upward=clamp((vec4(normal,0.)*viewMatrix).y,0.,1.);
   float edgeLight=pow(1.-abs(clamp(dot(normal,normalize(vViewPosition)),-1.,1.)),2.6);
   ${response[surface]}
   ${['water','strata','sift','balance','fire','firewall','coping','paving','shadow'].includes(surface)?stoneFinish:''}
 }`;
}
