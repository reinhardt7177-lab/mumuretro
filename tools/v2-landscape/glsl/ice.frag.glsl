varying vec3 w;
    void main(){
      vec3 n=normalize(cross(dFdx(w),dFdy(w)));
      vec4 tex=texture2D(pigment,w.xy*vec2(.059,.036));
      vec3 c=mix(vec3(.005,.205,.373),vec3(.083,.879,.92),.54+.46*n.y);
      c=mix(c,vec3(.9,1.,1.),max(.48*tex.g,smoothstep(.37,.62,n.y+tex.r*.31)));
      gl_FragColor=vec4(air(c*sunlight(w,n),w),1.);
      #include <colorspace_fragment>
    }
