varying vec3 world,n;
    uniform float stratum;
    void main(){
      vec3 flatN=normalize(cross(dFdx(world),dFdy(world)));
      vec3 norm=normalize(mix(n,flatN,.56));
      vec2 rock=world.xy+world.z*vec2(.31,.29);
      vec4 fleck=texture2D(pigment,rock*vec2(.047,.023));
      vec4 vein=texture2D(pigment,rock*vec2(.018,.042)+fleck.b*.007);
      float brush=(fleck.b-.5)*.32+(vein.r-.5)*.49;
      float crest=norm.y+.28*brush;
      vec3 c;
      if(stratum<.5){
        float cut=world.y+12.5*crest+fleck.r*9.+vein.r*6.-fleck.g*4.;
        float snow=smoothstep(54.,55.3,cut);
        vec3 stone=mix(vec3(.044,.089,.169),vec3(.25,.397,.53),vein.r);
        vec3 ice=mix(vec3(.079,.269,.53),vec3(.93,1.04,1.14),smoothstep(.34,.82,crest+brush+.19*flatN.z));
        c=mix(stone,ice,snow)*(.97+brush-.14*vein.g);
        c=mix(c,vec3(.23,.44,.65),.45*(1.-smoothstep(19.,39.,world.y)));
      }else{
        float moss=smoothstep(.29,.48,crest+.57*(vein.r-.5)+.11*fleck.g);
        float bedding=fract(.31*world.y+.12*world.x+.54*vein.r);
        float face=dot(norm,vec3(-.87,.16,.24));
        vec3 slate=mix(vec3(.072,.127,.213),vec3(.51,.408,.315),smoothstep(.24,.41,face+brush));
        slate*=.91-.27*fleck.g-.21*smoothstep(.84,1.,bedding)+brush;
        vec3 sod=mix(vec3(.064,.218,.065),vec3(.63,.75,.094),smoothstep(.19,.74,fleck.r+brush));
        c=mix(slate,sod,moss);
        c*=.71+.29*smoothstep(.5,5.,world.y);
      }
      c*=sunlight(world,norm);
      gl_FragColor=vec4(air(c,world),1.);
      #include <colorspace_fragment>
    }
