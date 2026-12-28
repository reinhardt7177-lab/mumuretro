// Reflected light on authored stone, metal and glass. Choose by material
// name to avoid modifying texts, switches and puzzle feedback colours.
const surfaces={
  water:/^Water courts (?:floor|pale|stone|recess|ice)$/,
  balance:/^Balance (?:paving|wall|vault)|^(Carved|Ivory) limestone$/,
  fire:/^(Floor stone|Fire coursed basalt|Fire recessed mortar|Ash stone)/,
  shadow:/^Courts (?:pale|stone|recess|floor)$/,
  strata:/^(Inlay|Shaft) (?:stone|floor)/,
  sift:/^Atelier (?:stone|floor)/
};
export function reflectedLight(id,name){
 if(!name)return '';
 if(/^(?:Aged brass|Water courts brass|Courts brass|Atelier brass|Bronze • forged warm|Weathered bronze handrail)/.test(name))return 'metal';
 return surfaces[id]?.test(name)?id:'';
}

// vViewPosition is the negated view-space point. Multiplying by the
// transposed camera rotation gives world coordinates even for instances.
export const response={
 metal:`
   vec3 halfAngle=normalize(normalize(vViewPosition)+mat3(viewMatrix)*normalize(vec3(-.53,.77,.4)));
   float flash=pow(max(0.,dot(normal,halfAngle)),25.);
   float glint=pow(1.-abs(clamp(dot(normal,normalize(vViewPosition)),-1.,1.)),3.);
   outgoingLight+=vec3(.38,.25,.089)*(flash+glint*.27);`,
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
   outgoingLight+=vec3(.023,.05,.102)*(.42+.58*ray)*glint;`,
 strata:`
   float edge=smoothstep(2.1,5.6,abs(point.x));
   outgoingLight*=mix(vec3(1.04,1.,.94),vec3(.78,.79,.87),edge*.64);
   outgoingLight+=vec3(.023,.016,.003)*(1.-upward);`,
 sift:`
   float pool=1.-smoothstep(1.,5.9,abs(point.x));
   outgoingLight*=mix(vec3(.73,.8,.89),vec3(1.09,1.04,.94),pool);
   outgoingLight+=vec3(.025,.012,.005)*upward;`
};
export function glaze(surface){
 if(!surface)return '';
 return `{
   vec3 point=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   float upward=clamp((vec4(normal,0.)*viewMatrix).y,0.,1.);
   ${response[surface]}
 }`;
}
