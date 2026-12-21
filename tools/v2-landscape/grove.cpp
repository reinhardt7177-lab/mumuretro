#include "range.cpp"
// Render one reference tree per species and density. Three.js instances
// the same triangles at the original gameplay coordinates.
extern "C" float wave(float);
namespace {
using U = unsigned;
struct P {
 float x,y,z;
 P operator+(P b)const{return {x+b.x,y+b.y,z+b.z};}
 P operator-(P b)const{return {x-b.x,y-b.y,z-b.z};}
 P operator*(float f)const{return {x*f,y*f,z*f};}
};
constexpr P up{0,1,0};
P radial(float a){return {wave(a+1.5707963f),0,wave(a)};}
struct Vertex {P p,rgb; float flex;};
struct Writer {
 Vertex* out;
 U seed,count=0;
 float rand(){seed=1664525u*seed+1013904223u;return float(seed>>8)/16777216.f;}
 void tri(P a,P b,P c,P tint,float sway=0){
   if(count+3>12288)return;
   out[count++]={a,tint,sway};out[count++]={b,tint,sway};out[count++]={c,tint,sway};
 }
 void stem(P a,P b,float r,float tip,int sides){
   const P bark{.155f,.066f,.032f};
   for(int k=0;k<sides;k++){
     auto u=radial(6.2831853f*k/sides),v=radial(6.2831853f*(k+1)/sides);
     P c=bark*(.76f+.35f*rand());
     tri(a+u*r,b+u*tip,b+v*tip,c);tri(a+u*r,b+v*tip,a+v*r,c);
   }
 }
 void fir(bool snow,bool near){
   stem({0,-.03f,0},up*.96f,.045f,.008f,8);
   const int rows=near?10:7;
   for(int y=0;y<rows;y++){
     const float v=float(y)/rows;
     int n=near?10-y/2:6-y/3;
     const float base=.25f+.69f*v;
     for(int i=0;i<n;i++){
       const float a=i*6.2831853f/n+y*2.4f;
       const P dir=radial(a),side=radial(a+1.5707963f);
       const float r=(.25f-.218f*v)*(.79f+.36f*rand());
       const P p=up*(base+.04f*rand()),q=p+dir*r-up*(r*.37f);
       P c=(snow?P{.025f,.135f,.15f}:P{.055f,.21f,.083f})*(.52f+v*.88f+rand()*.36f);
       const P ridge=p+up*(.11f-v*.024f);
       const P l=q-side*(r*.49f),h=q+side*(r*.49f),mid=q+dir*(r*.16f);
       tri(ridge,h,mid,c,1);tri(ridge,mid,l,c*.76f,1);
       tri(l,mid,p,c*.62f,1);tri(h,p,mid,c*.63f,1);
       const P top=snow?P{.74f,.885f,1.f}*(.79f+.23f*rand()):c*1.29f;
       auto apex=ridge+up*.014f;
       auto end=mid+up*.026f-dir*(.09f*r);
       tri(apex,h+up*.024f,end,top,1);tri(apex,end,l+up*.024f,top*.89f,1);
       if(near){
         for(int s=-1;s<=1;s+=2){
           const P bud=p+dir*(r*.61f)+side*(r*.3f*s);
           const P finger=q+side*(r*.29f*s)-up*(r*.21f);
           tri(bud,finger-side*(r*.17f),finger+side*(r*.17f),c,.92f);
           tri(bud,mid,finger,c*.7f,.92f);
         }
       }
     }
   }
 }
 void oak(bool near){
   stem({0,-.02f,0},{.019f,.76f,.016f},.046f,.014f,9);
   for(int k=0;k<12;k++){
     P u=radial(k*2.4f);
     float h=.49f+.035f*k;
     P centre=up*h+u*((.29f-.018f*k)*(.69f+rand()*.52f));
     stem(up*(h-.26f),centre,.018f,.006f,4);
     const int n=near?39:13;
     for(int i=0;i<n;i++){
       P d=radial(i*2.4f),side={-d.z,0,d.x};
       float v=2*rand()-1;
       const float r=.107f+.082f*rand();
       const P p=centre+d*(r*(1-v*v*.47f))+up*(v*.114f);
       P c=P{.135f,.326f,.043f}*(.68f+.66f*rand()+.22f*v);
       c.x*=.77f+.69f*rand()+.38f*v;
       float w=(near?.054f:.126f)*(.67f+.54f*rand());
       const P tip=p+d*w-up*(w*.46f),base=p-d*(w*.92f)+up*w;
       const P l=p-side*w,h=p+side*w;
       tri(base,h,tip,c,1);tri(base,tip,l,c*.86f,1);
       if(near){
         tri(p+up*(w*.24f),l,tip-side*w*.69f,c*1.2f,1);
         tri(p+up*(w*.24f),tip+side*w*.69f,h,c*.94f,1);
       }
     }
   }
 }
};
}
#include "constellation.cpp"
#include "hands.cpp"
#include "response.cpp"
#include "aurora.cpp"
extern "C" unsigned grove(Vertex* dst,unsigned species,unsigned detail,unsigned seed){
 Writer w{dst,seed};
 if(species==0)w.oak(detail!=0);else w.fir(species==2,detail!=0);
 return w.count;
}

// In the clasp frame, local -Z points back. Integrate a unit tangent so
// neither gusts nor sudden turns can stretch the two bias-cut tails.
extern "C" void silk(P* dst,float seconds,float lift,float turn,float gust){
 for(int tail=0;tail<2;++tail){
   const float side=tail?1.f:-1.f,len=tail?.43f:.62f;
   P pivot{side*.014f,0,0};
   for(int i=0;i<=18;i++){
     const float u=float(i)/18,lag=seconds*4.9f-u*7.5f+side*.64f;
     const float free=u<.25f?4*u:1.f;
     const float yaw=.48f+side*.27f+turn*u+free*(gust*.21f*wave(lag*.71f)-lift*.37f);
     const float pitch=.15f+u*(1.63f-1.46f*lift)+free*gust*.36f*wave(lag);
     const float sy=wave(yaw),cy=wave(yaw+1.5707963f),sp=wave(pitch),cp=wave(pitch+1.5707963f);
     P forward{sy*cp,-sp,-cy*cp}, across{cy,0,sy}, normal{sy*sp,cp,-cy*sp};
     if(i)pivot=pivot+forward*(len/18);
     const float roll=side*.38f+.51f*free*gust*wave(lag-.8f);
     const P width=across*wave(roll+1.5707963f)+normal*wave(roll);
     for(int j=0;j<5;j++){
       const float s=(j-2)*.5f;
       *dst++=pivot+width*(s*(tail?.039f:.055f)*(.71f+.43f*u))+
              normal*((1-s*s)*.009f)+forward*(i==18?.032f*s*side:0.f);
     }
   }
 }
}
