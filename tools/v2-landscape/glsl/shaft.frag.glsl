varying vec2 local;varying float power;uniform sampler2D sky;uniform float clock;
    void main(){
      float column=(local.x-.5)*(.78+.5*local.y);
      float rim=1.-smoothstep(.09,.44,abs(column));
      float end=smoothstep(0.,.36,local.y)*(1.-smoothstep(.62,1.,local.y));
      float threads=texture2D(sky,vec2(column*.74+clock*.004,local.y*.07)).a;
      gl_FragColor=vec4(1.,.851,.47,rim*end*power*(.43+.89*threads));
      #include <colorspace_fragment>
    }
