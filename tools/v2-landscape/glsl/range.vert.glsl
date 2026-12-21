varying vec3 world,n;
    void main(){
     world=position;n=normal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
