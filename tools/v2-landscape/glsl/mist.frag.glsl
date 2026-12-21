varying vec2 v;varying vec3 w;varying float density;
     uniform float seconds;uniform sampler2D pigment;
     void main(){
       vec2 drift=w.xy*vec2(.018,.036)+vec2(seconds*.008+w.z*.1,-seconds*.014);
       vec4 a=texture2D(pigment,drift);
       float n=a.r*.79+.21*texture2D(pigment,drift*2.7+seconds*.004).r;
       float rim=length((v-.5)*2.);
       float alpha=(1.-smoothstep(.25,1.,rim))*smoothstep(.22,.72,n-rim*.17+.094);
       gl_FragColor=vec4(mix(vec3(.56,.79,.95),vec3(1.,.995,.947),v.y),alpha*density);
       #include <colorspace_fragment>
     }
