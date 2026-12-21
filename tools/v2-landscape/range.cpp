// Parametric rock walls allow vertical, undercut faces without height-map stairs.
extern "C" float wave(float);
extern "C" float relief(float,float);
namespace {
float absf(float v){return __builtin_fabsf(v);}
float maxf(float a,float b){return a>b?a:b;}
float sat(float v){return __builtin_fminf(1.f,maxf(v,0.f));}
float ease(float v){v=sat(v);return v*v*(3.f-2.f*v);}
float summit(float x,float z,float cx,float cz,float height,float slope){
  float a=x-cx, b=z-cz;
  return height-slope*__builtin_sqrtf(a*a+.87f*b*b);
}
float alps(float x,float z){
  float a=relief(x*.044f,z*.052f), b=relief(x*.136f+4.f,z*.125f);
  float ridge=1.f-absf(2.f*a-1.f);
  float w=x+4.2f*(b-.5f)+3.f*wave(.19f*z+.04f*x);
  float y=18.f+wave(x*.097f)*6.f+3.f*a;
  y=maxf(y,summit(w,z,-32,-108,65,1.45f));
  y=maxf(y,summit(w,z,25,-102,60,1.49f));
  y=maxf(y,summit(w,z,33,-113,52,1.18f));
  y=maxf(y,summit(w,z,-43,-101,47,1.24f));
  y=maxf(y,summit(w,z,-13,-116,51,.98f));
  y=maxf(y,summit(w,z,75,-98,44,.74f));
  y=maxf(y,summit(w,z,-87,-118,48,.74f));
  return y+ridge*7.6f+6.f*b+4.f*relief(x*.38f,z*.31f)-9.5f;
}
}
extern "C" void escarpment(float *out,unsigned layer,unsigned columns,unsigned rows){
 for(unsigned j=0;j<=rows;j++)for(unsigned i=0;i<=columns;i++){
   float u=float(i)/columns,t=float(j)/rows;
   float x=(u-.5f)*(layer==0?350.f:248.f)-6.f;
   float y,z;
   if(layer==0){
     // Compress the grid near the pass, leaving more samples on the skyline.
     x*=.64f+1.44f*(u-.5f)*(u-.5f);
     z=-60.f-79.f*t;
     y=alps(x,z)*ease(t*4.f)-3.f*(1.f-ease(t*4.f));
   }else{
     float d=absf(x+6.f),opening=ease((d-10.f)/11.f);
     float a=relief(x*.046f,layer*8.f+t*.53f)-.5f;
     float b=relief(x*.182f+3.f,t*.97f)-.5f;
     float c=relief(x*.54f,9.f+t*4.f)-.5f;
     float h=layer==1?35.f+opening*(11.f*a+5.f*wave(.117f*x)-5.f)
                      :(16.f+12.f*a+4.f*wave(x*.14f))*ease((d-9.f)/16.f);
     // Three sloping benches separated by nearly upright slate.
     float step=ease((t-.25f)/.11f)+ease((t-.62f)/.09f)+ease((t-.87f)/.12f);
     float lift=t-.083f*step;
     y=-3.f+(h+3.f)*(lift/.751f)+(.54f*b+.54f*c)*opening;
     z=(layer==1?-42.f:-26.f)-4.6f*step-2.5f*t+
          (12.f*a+5.f*b+1.8f*c)*opening+(.86f*b+.44f*c);
     if(layer==2)z-=7.f*(1.f-opening);
     x+=.42f*wave(t*6.2f+u*27.f);
   }
   *out++=x;*out++=y;*out++=z;
 }
}
