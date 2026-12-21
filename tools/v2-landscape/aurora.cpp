// One transparent triangle stream shared with the player's effects.
namespace aurora {
struct Plan {
 float kind,seconds,split,x,z,inner,radius,length,dx,dz,fromX,fromZ;
};
static_assert(sizeof(Plan)==12*sizeof(float));
constexpr P gold{1,.63f,.085f},pearl{1,.97f,.74f},rose{1,.09f,.38f},
    danger{1,.044f,.026f},mint{.055f,1,.74f},iris{.39f,.095f,1},ice{.22f,.74f,1};
constexpr float tau=6.2831853f;
struct Paint:ContactInk {
 void fadeTri(P a,P b,P c,P ca,P cb,P cc,float x,float y,float z){
   if(n+3>room)return;
   dst[n++]={a,ca,x};dst[n++]={b,cb,y};dst[n++]={c,cc,z};
 }
 void panel(P a,P b,P c,P d,P low,P high,float l,float h){
   fadeTri(a,b,c,low,low,high,l,l,h);fadeTri(a,c,d,low,high,high,l,h,h);
 }
 void band(P o,float inner,float outer,P c,float alpha,int steps=56,float arc=tau){
   P prev=radial(0);
   for(int i=1;i<=steps;i++){
     const P dir=radial(arc*i/steps);
     panel(o+prev*inner,o+dir*inner,o+dir*outer,o+prev*outer,c,c,alpha,alpha);
     prev=dir;
   }
 }
 void moth(P o,P right,float r,float flap,float alpha){
   const P forward{-right.z,0,right.x};
   for(int s=-1;s<=1;s+=2){
     const P a=right*(r*s*(.74f+.23f*flap))+forward*(r*(.39f-.36f*flap)),b=up*r;
     const P tip=o+a*1.18f+b*.98f,mid=o+a*.77f+b*.06f,low=o+a*.66f-b*.59f;
     fadeTri(o,tip,mid,iris,pearl,rose,alpha,alpha,alpha);
     fadeTri(o,mid,low,iris,rose,ice,alpha,alpha,alpha);
     tri(o,tip,o+b*.36f,gold,alpha,alpha*.36f);
     glint(o+a*.68f+b*.43f,b*.29f,a*.14f,pearl,alpha);
   }
   glint(o,up*(r*.74f),right*(r*.11f),gold,alpha);
 }
 void crown(P boss,P right,float t,float power,bool quiet){
   // A fan of pleated polar light on the far side of Lumira.
   const P back{right.z,0,-right.x};
   for(int layer=0;layer<(quiet?1:2);layer++){
     P prev{},top{};
     for(int i=0;i<=84;i++){
       const float u=i/84.f,v=2*u-1,arch=i==84?0:wave(u*tau*.5f);
       const float w=wave(t*5+v*7+layer*2.5f);
       P foot=boss+right*(v*(8.7f+layer*1.6f))+back*(1.5f+2.4f*arch)+
          up*(1.47f+layer*.94f+.83f*w+2.45f*v*v);
       P end=foot+up*(2.8f+1.24f*w+.6f*wave(i*.9f+t*3))+right*(.45f*v);
       float a=power*arch*(quiet?.24f:.74f)*(1+.29f*wave(i*2.f));
       if(i){
         panel(prev,foot,end,top,layer?iris:mint,layer?rose:ice,a,0);
         panel(prev,foot,foot+up*.06f,prev+up*.06f,pearl,mint,a,a*.3f);
       }
       prev=foot;top=end;
     }
   }
   // Open halo, behind the wings. A compass star on each cardinal axis.
   const P o=boss+back*1.02f+up*3.18f;
   for(int i=0;i<64;i++){
     const float a=i*tau/64+t*.39f;
     const P radialA=right*wave(a)+up*wave(a+tau*.25f);
     const P radialB=right*wave(a+tau/64)+up*wave(a+tau*(.25f+1.f/64));
     if(i%8!=7)panel(o+radialA*3.25f,o+radialB*3.25f,o+radialB*3.29f,o+radialA*3.29f,gold,pearl,power,power);
     if(i%4==0)glint(o+radialA*3.27f,up*(i%16?.23f:.43f),right*.14f,pearl,power);
   }
 }
};
}
extern "C" U draw_pattern(Vertex *out,U room,const aurora::Plan *plan,const float *pose,
                          float age,U second,float y,float yaw,U quiet){
 using namespace aurora;
 Paint ink{{out,room}};
 const Plan &p=*plan;
 const P o{p.x,y+.074f,p.z},boss{p.fromX,y,p.fromZ},right=radial(yaw);
 const int kind=int(p.kind);
 const bool wind=age<0,ultimate=kind==7;
 const float t=pose[0],r=p.radius,h=p.inner;
 const float fade=wind?1:1-age;
 const float clock=quiet?0:(second?1.f:0)+t+(wind?0:age*.35f);
 const float opacity=quiet?.47f:1;
 const P color=kind==1?gold:kind==2?mint:kind==6?rose:ultimate?iris:ice;
 if(p.length>0){
   const P direction{p.dx,0,p.dz},side{p.dz,0,-p.dx};
   const P end=o+direction*p.length,span=side*r;
   if(wind){
     ink.panel(o-span,o+span,end+span,end-span,danger,danger,.32f,.23f);
     const P line=o+direction*(p.length*t);
     ink.panel(line-span,line+span,line+span+direction*.11f,line-span+direction*.11f,pearl,gold,1,1);
     for(int i=0;i<6;i++){
       const P mid=o+direction*(p.length*(i+.5f)/6.f);
       for(int s=-1;s<=1;s+=2)
         ink.tri(mid,mid-direction*.13f,mid+span*(s*.47f)-direction*.42f,gold,.87f,.34f);
     }
   }
   for(int s=-1;s<=1;s+=2){
     const P a=o+span*s,b=end+span*s;
     ink.panel(a,b,b-side*(s*.086f),a-side*(s*.086f),wind?danger:color,pearl,fade,fade);
     const float height=wind?.21f*t:fade*1.63f;
     ink.panel(a,b,b+up*height,a+up*height,color,pearl,fade*opacity*.83f,0);
   }
   if(!wind){
     for(int i=0;i<19;i++){
       const P at=o+direction*(p.length*(i+.3f)/19)+side*(.71f*wave(i*23.f));
       const float size=(.95f+.52f*wave(i*3.74f))*fade;
       ink.glint(at+up*size*.51f,up*size+direction*.34f,side*.21f,color,fade*opacity);
     }
     ink.panel(o-span,o+span,end+span,end-span,pearl,color,fade*opacity*.61f,fade*.23f);
   }
   return ink.n;
 }
 if(wind){
   // Match the annular hit test. Subdivide the meadow fill for sloping ground.
   const int rings=kind==1||kind==2||kind==4?4:1;
   for(int i=0;i<rings;i++)ink.band(o,h+(r-h)*i/rings,h+(r-h)*(i+1)/rings,danger,.22f+.12f*t,48);
   ink.band(o,r-.09f,r,danger,.97f);
   ink.band(o,r-.14f,r-.066f,pearl,.99f,64,tau*t);
   if(h>0){
     ink.band(o,h,h+.084f,mint,1);
     ink.band(o,0,h,mint,.11f,40);
   }
   const float timer=r-(r-h)*t;
   ink.band(o,timer,timer+.052f,gold,.93f);
   for(int i=0;i<12;i++){
     const P axis=radial(i*tau/12),cross{-axis.z,0,axis.x};
     const P tip=o+axis*(h>0?h+.18f:r-.18f);
     for(int s=-1;s<=1;s+=2){
       ink.tri(tip,tip+axis*(h>0?.14f:-.14f),tip+axis*(h>0?.32f:-.32f)+cross*(s*.2f),h>0?mint:gold,.99f,.71f);
     }
   }
   if(kind==1){
     const P center=boss+(o-boss)*t+up*((1-t)*1.1f+wave(t*tau*.5f)*1.52f);
     for(int i=0;i<6;i++){
       const float a=i*tau/6+clock*3;
       const P ray=right*wave(a)+up*wave(a+tau*.25f);
       ink.glint(center+ray*.165f,ray*.24f,(up*wave(a)-right*wave(a+tau*.25f))*.128f,pearl,1);
     }
     ink.glint(center,up*.184f,right*.134f,gold,1);
   }
   if(h>0||ultimate){
     for(int i=0;i<44;i++){
       const P dir=radial(tau*i/44+clock*.62f);
       float height=(.5f+.48f*wave(i*21.54f))*(.17f+.68f*t);
       ink.glint(o+dir*r+up*height,up*.16f,right*.054f,color,opacity*.92f);
     }
   }
 }
 if(ultimate){
   ink.crown(boss,right,clock,pose[3],quiet);
   const int n=quiet?4:10;
   // Falling butterfly constellation. First land on the rim, then converge.
   for(int i=0;i<n;i++){
     float a=i*tau/n+clock*(second?1.81f:1.12f);
     P dir=radial(a);
     float orbit=second?(3.7f-3.38f*t*t):(2.64f+.75f*t);
     float height=wind?(.2f+(1-t*t)*(3.7f+.83f*wave(i*12.34f))):.24f+age*2.58f;
     P center=o+dir*(orbit+(wind?0:age*2.84f))+up*height;
     const float size=(.26f+.06f*wave(i*53.f))*fade;
     ink.moth(center,right,size,wave(clock*19.f+i),opacity*fade);
     if(wind&&!quiet){
       for(int j=1;j<=6;j++){
         float d=j*.085f;
         ink.glint(center+up*(d*2.f)+P{dir.z,0,-dir.x}*d,up*(.17f-d*.24f),right*.044f,(j%2)?mint:pearl,.85f-d);
       }
     }
   }
   if(second&&wind&&t<.39f){
     const float k=t/.39f;
     ink.band(o,1.88f+3.55f*k,2.07f+3.55f*k,pearl,1-k);
     for(int i=0;i<52;i++){
       P axis=radial(i*tau/52);
       ink.glint(o+axis*(2.4f+2.72f*k)+up*(1.4f*k),up*((1-k)*1.22f),right*.095f,rose,(1-k)*opacity);
     }
   }
   if(!wind&&!quiet){
     // The centre opens like a flower, then scatters into the snow.
     const float reach=1-fade*fade,alpha=fade*fade;
     for(int i=0;i<12;i++){
       const P axis=radial(tau*i/12+age*.53f),across{-axis.z,0,axis.x};
       P prev=o,span{};
       for(int k=1;k<=14;k++){
         const float u=k/14.f,arch=wave(tau*.5f*u);
         const P p=o+axis*(u*(1.16f+2.82f*reach))+
                 up*((arch*(1.35f+reach)+u*(i%2?.56f:2.35f))*fade);
         const P w=across*(arch*.43f);
         ink.panel(prev-span,prev+span,p+w,p-w,i%2?iris:rose,ice,alpha*.54f,alpha*.44f);
         ink.panel(prev+span,prev+span*.85f,p+w*.85f,p+w,pearl,mint,fade,fade);
         prev=p;span=w;
       }
       ink.glint(prev,up*.42f,right*.122f,pearl,fade);
     }
     for(int i=0;i<22;i++){
       const P axis=radial(tau*i/22+age*2);
       const P base=o+axis*(.49f+reach*.49f);
       ink.tri(base,base+axis*.32f,o+axis*1.14f+up*(fade*(5.82f+1.49f*wave(i*7.f))),i%2?mint:pearl,alpha*.63f,0);
     }
   }
 }
 if(!wind){
   const float radius=h+(r-h)*(1-fade*fade);
   ink.band(o,radius,radius+.16f*fade,pearl,fade);
   ink.band(o,h,r,color,fade*fade*.29f);
   const int n=quiet?12:ultimate?78:34;
   for(int i=0;i<n;i++){
     P axis=radial(i*tau/n);
     const float size=fade*(.77f+.39f*wave(i*15.71f));
     P at=o+axis*(h+(r-h)*(.54f+.4f*wave(i*19.7f))*age)+up*(age*(2.4f+wave(i*16.f))*fade*2);
     ink.glint(at,(up+axis*.47f)*(size*(ultimate?1.48f:.63f)),right*(size*.12f),i%3?color:pearl,opacity*fade);
   }
 }
 return ink.n;
}
