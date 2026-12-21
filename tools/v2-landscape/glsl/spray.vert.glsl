attribute vec3 origin;
attribute vec3 launch;
uniform float seconds;
varying float opacity;
void main(){
  float age=fract(launch.x+seconds*launch.y);
  float crest=4.*age*(1.-age);
  float radius=(.024+.059*launch.x)*sqrt(crest);
  vec3 p=origin+position*radius*vec3(1.,2.4-1.4*crest,1.);
  p.y+=crest*launch.z;
  p.z+=age*(1.+launch.z*.42);
  p.x+=age*(launch.x-.5)*3.;
  opacity=crest;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
