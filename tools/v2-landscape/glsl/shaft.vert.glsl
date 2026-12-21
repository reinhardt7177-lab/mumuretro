varying vec2 local;varying float power;
    void main(){
      vec4 offset=instanceMatrix*vec4(position,1.);
      local=uv;power=instanceColor.r;
      gl_Position=projectionMatrix*modelViewMatrix*offset;
    }
