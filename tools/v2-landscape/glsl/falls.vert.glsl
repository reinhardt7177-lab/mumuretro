varying vec2 v;
 varying vec3 spot;
 void main(){
   v=uv;spot=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
