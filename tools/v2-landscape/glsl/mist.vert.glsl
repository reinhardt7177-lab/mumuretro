varying vec2 v;varying vec3 w;varying float density;
     void main(){
       vec4 p=instanceMatrix*vec4(position,1.);
       v=uv;w=p.xyz;density=instanceColor.r;
       gl_Position=projectionMatrix*modelViewMatrix*p;
     }
