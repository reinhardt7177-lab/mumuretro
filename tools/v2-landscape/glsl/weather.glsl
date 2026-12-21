uniform sampler2D pigment;
 uniform float seconds;
 float shadowField(vec3 world){
   vec2 uv=(world.xz+world.y*vec2(.68,-.51))*.0069+seconds*vec2(.0027,-.0013);
   return smoothstep(.46,.71,texture2D(pigment,uv).r);
 }
 vec3 sunlight(vec3 p,vec3 n){
   float k=dot(n,normalize(vec3(-.65,1.,.5)));
   float ramp=.32*smoothstep(-.22,-.13,k)+.33*smoothstep(.12,.22,k)+.35*smoothstep(.54,.62,k);
   vec3 light=mix(vec3(.43,.56,.78),vec3(1.24,1.13,.89),ramp);
   return light*mix(vec3(1.),vec3(.61,.74,.94),shadowField(p));
 }
 vec3 air(vec3 c,vec3 world){
   float d=distance(cameraPosition,world);
   float valley=1.-smoothstep(12.,46.,world.y);
   float veil=(.12+.22*valley)*smoothstep(39.,160.,d);
   return mix(c,vec3(.48,.76,.96),veil);
 }
