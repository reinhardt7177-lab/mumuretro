// Reflected light on authored stone, metal and glass. Choose by material
// name to avoid modifying texts, switches and puzzle feedback colours.
const surfaces={
  water:/^Water courts (?:floor|pale|stone|recess|ice)$/,
  balance:/^Balance (?:paving|wall|vault)|^(Carved|Ivory) limestone$/,
  fire:/^(Floor stone|Fire coursed basalt|Fire recessed mortar|Ash stone)/,
  shadow:/^(?:Lunar|Courts) (?:pale|stone|recess|floor)$/,
  strata:/^(Inlay|Shaft|Archive) (?:stone|floor)/,
  sift:/^Atelier (?:stone|floor)/
};
export function reflectedLight(id,name){
 if(!name)return '';
 if(/^(?:Chronicle (aged bronze|worn bronze edge)|Guardian .*bronze|Deity .*gold|Lunar brass|Aged brass|Water courts brass|Courts brass|Atelier brass|Bronze • forged warm|Weathered bronze handrail)/.test(name))return 'metal';
 if(id==='strata'&&/^Chronicle (?:violet basalt|sandstone strata|dark basalt)/.test(name))return 'night';
 if(id==='balance'&&/^Deity (?:ivory stone|deep jade)/.test(name))return 'jade';
 if(id==='fire'&&/^Guardian (?:basalt skin|carved hair|charcoal robe)/.test(name))return 'cinder';
 if(id==='water'&&name==='Material_0')return 'foam';
 return surfaces[id]?.test(name)?id:'';
}

// vViewPosition is the negated view-space point. Multiplying by the
// transposed camera rotation gives world coordinates even for instances.
export const response={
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
 balance:`
   float corridor=step(6.,point.z)+step(abs(point.z+14.),2.)+step(abs(point.z+34.),2.);
   float w=mix(7.,point.z>6.?3.:2.5,clamp(corridor,0.,1.));
   float edge=max(0.,w-abs(point.x));
   float low=1.-smoothstep(0.,1.36,max(edge,point.y));
   float glow=1.-smoothstep(.04,4.1,edge);
   float pattern=.5+.5*cos((point.z+.2)*1.571);
   outgoingLight*=1.-.37*low;
   outgoingLight+=vec3(.074,.037,.01)*glow*(.4+.6*pattern)*(1.-smoothstep(2.,5.,point.y));
   outgoingLight+=vec3(.021,.035,.033)*exp(-point.y*point.y*.8);`,
 fire:`
   float gate=1.-smoothstep(0.,5.2,abs(point.z-19.1));
   float rim=smoothstep(1.,4.4,abs(point.x))*gate;
   float pulse=.92+.06*sin(4.*phase)+.02*cos(phase*9.3);
   float heat=max(rim,1.-smoothstep(-2.8,.23,point.y));
   outgoingLight+=vec3(.45,.083,.01)*heat*pulse;
   outgoingLight*=mix(.78,1.,smoothstep(.02,.94,point.y)+.78*upward);`,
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
   outgoingLight+=vec3(.01,.043,.105)*pow(.5+.5*cos(8.*swirl),4.)*(1.-smoothstep(2.,6.,r));`,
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
   ${['water','strata','sift','balance','fire','shadow'].includes(surface)?stoneFinish:''}
 }`;
}
