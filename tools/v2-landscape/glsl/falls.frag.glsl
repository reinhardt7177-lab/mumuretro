uniform float seconds;uniform sampler2D pigment;
     varying vec2 v;varying vec3 spot;
     void main(){
       float t=1.-v.y;
       vec2 p=vec2(v.x*.65,t*.98-seconds*.31);
       vec4 jet=texture2D(pigment,p+spot.x*.083);
       vec4 spray=texture2D(pigment,vec2(v.x*1.6,t*2.5-seconds*.76));
       float band=texture2D(pigment,vec2(v.x*.42,t*.12)).a;
       float edge=abs(v.x-.5)*2.;
       float breaks=smoothstep(.48,1.,t);
       if(edge>.91+.15*jet.r+.038*jet.a||jet.a+spray.r<.37*breaks)discard;
       float foam=jet.a*.4+band*.35+.19*spray.a+.21*breaks+.18*edge;
       vec3 water=mix(vec3(.009,.169,.32),vec3(.22,.722,.815),smoothstep(.27,.64,foam));
       water=mix(water,vec3(.92,1.,1.),smoothstep(.56,.81,foam)+.14*jet.g);
       water*=(.73+.27*band)*(.79+.21*smoothstep(.15,.34,t));
       water=mix(water,vec3(.76,.976,1.),.86*(1.-smoothstep(.08,.22,t))+.49*smoothstep(.79,1.,t));
       water+=vec3(.13)*smoothstep(.77,.92,spray.a);
       gl_FragColor=vec4(water,1.);
       #include <colorspace_fragment>
     }
