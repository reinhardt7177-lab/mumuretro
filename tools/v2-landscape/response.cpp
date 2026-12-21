// Write directly into the shared star stream. No draw calls per fragment.
namespace {
struct ContactInk {
 Vertex *dst;
 U room,n=0;
 void tri(P a,P b,P c,P rgb,float alpha,float end){
   if(n+3>room)return;
   dst[n++]={a,rgb,alpha};dst[n++]={b,rgb,alpha};dst[n++]={c,rgb,end};
 }
 void glint(P p,P along,P width,P color,float alpha){
   tri(p-width,p+width,p+along,color,alpha,alpha*.24f);
   tri(p-width,p+width,p-along*.42f,color,alpha,alpha*.62f);
 }
};
}
extern "C" U paint_contact(Vertex *dst,U room,U kind,float t,float yaw,
                          float x,float y,float z,float dx,float dy,float dz,U quiet){
 ContactInk ink{dst,room};
 const P origin{x,y,z},white{1,.99f,.79f},aqua{.11f,.92f,1};
 const float fade=1-t;
 if(kind==5){
   // Slipstream follows measured displacement, so a blocked dodge stays short.
   const float length=__builtin_sqrtf(dx*dx+dz*dz);
   if(length<.08f)return 0;
   const P side{dz/length,0,-dx/length},path{dx,dy,dz};
   const float power=wave(t*3.14159f)*(quiet?.24f:.86f);
   for(int j=0;j<(quiet?1:3);++j){
     const float sign=j==1?-1.f:1.f;
     const P edge=up*(.049f+.012f*j)+side*(sign*.054f);
     P last{},prev{};
     for(int i=0;i<=14;i++){
       float u=i/14.f,v=1-(1-u)*(.94f-.63f*t),curve=wave(u*3.14159f);
       P mid=origin+path*v+side*(sign*(.23f+curve*.15f))+
             up*(.12f+j*.19f+curve*(j==2?.15f:-.055f)+.13f*(1-u));
       P span=edge*(curve*power);
       if(i){
         const P color=j==1?white:aqua;
         ink.tri(last-prev,last+prev,mid+span,color,power*(u-1.f/14),power*u);
         ink.tri(mid+span,mid-span,last-prev,color,power*u,power*(u-1.f/14));
         ink.tri(last+prev,last+prev*.77f,mid+span,white,power*u,power*u);
         ink.tri(mid+span,mid+span*.77f,last+prev*.77f,white,power*u,power*u);
       }
       last=mid;prev=span;
     }
   }
   return ink.n;
 }
 const bool hurt=kind==3,heavy=kind==2;
 const float size=(heavy?1.3f:hurt?.85f:1.f)*(quiet?.68f:1.f);
 const P right=radial(yaw),front=radial(yaw+1.5707963f);
 const P tint=hurt?P{1,.13f,.07f}:P{1,.51f,.038f};
 const P center=origin+front*(hurt?.3f:.12f);
 const float alpha=(quiet?.41f:1.f)*fade;
 // A taper of moonlight between the animated tip and the struck surface.
 // It vanishes before the hand starts its return.
 if(!hurt&&t<.34f&&dx*dx+dy*dy+dz*dz>.008f){
   const float glow=(1-t/.34f)*(quiet?.3f:.92f);
   const P path{dx,dy,dz},edge=up*(.093f*glow)+right*(.048f*glow);
   P last=center,prev{};
   for(int i=1;i<=12;i++){
     const float u=i/12.f,curve=4*u*(1-u);
     P mid=origin+path*u+front*(.12f*(1-u))+up*(.12f*curve);
     P span=edge*curve;
     ink.tri(last-prev,last+prev,mid+span,aqua,glow,glow);
     ink.tri(mid+span,mid-span,last-prev,aqua,glow,glow);
     ink.tri(last,last+prev*.32f,mid,white,glow,glow);
     ink.tri(mid,mid+span*.32f,last+prev*.32f,white,glow,glow);
     prev=span;last=mid;
   }
 }
 // Asymmetric faceted rays with a short pearl core and detached embers.
 for(int i=0;i<(quiet?5:heavy?19:13);i++){
   float a=i*2.39996f+(hurt?-.32f:.28f),s=wave(a),c=wave(a+1.5707963f);
   P ray=right*c+up*s,across=up*c-right*s;
   float f=.72f+.28f*wave(i*51.72f);
   P col=(hurt||i%3)?tint:aqua;
   P at=center+ray*(size*f*(.18f+1.36f*(1-fade*fade)))-up*(.55f*t*t);
   ink.glint(at,ray*(size*fade*(.1f+.24f*f)),across*(.048f*size*fade),col,alpha);
   if(t<.44f&&i<8){
     float core=(1-t/.44f)*size;
     ink.glint(center,ray*(core*f*(i%2?.68f:1.13f)),across*(.076f*core),i%2?col:white,alpha);
   }
 }
 return ink.n;
}
