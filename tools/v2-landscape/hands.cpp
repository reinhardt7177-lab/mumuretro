// Navigator glove in wrist coordinates. The bind frame is +Z towards
// the fingertips, +Y towards the back of the hand. Dimensions in mm.
namespace hands {
using Index = unsigned short;
struct Vertex { P position, normal, color; };
constexpr P hide{.095f,.046f,.031f}, seam{.043f,.020f,.018f};
constexpr P piping{.41f,.223f,.083f}, brass{.91f,.51f,.14f};
constexpr P skin{.712f,.465f,.367f}, blush{.653f,.367f,.285f}, nail{.84f,.59f,.482f};
constexpr P cloth{.025f,.056f,.106f}, stone{.045f,.76f,.79f};
constexpr P x{1,0,0},y{0,1,0},z{0,0,1};
P blend(P a,P b,float f){return a+(b-a)*f;}
P norm(P v){return v*(1.f/__builtin_sqrtf(v.x*v.x+v.y*v.y+v.z*v.z+1e-12f));}
P cross(P a,P b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
constexpr int sides=12;
constexpr float cs[]={1,.8660254f,.5f,0,-.5f,-.8660254f,-1,-.8660254f,-.5f,0,.5f,.8660254f};

struct Glove {
 Vertex* vertices;
 Index* indices;
 float mirror;
 unsigned n=0,m=0;
 bool first=true;

 void vertex(P p,P normal,P c){
   p.x*=mirror;normal.x*=mirror;
   vertices[n++]={p*.001f,normal,c};
 }
 void tri(unsigned a,unsigned b,unsigned c){
   if(indices){
     indices[m]=a;
     indices[m+1]=mirror>0?b:c;
     indices[m+2]=mirror>0?c:b;
   }
   m+=3;
 }
 // Elliptical cross sections with separate normals for the rolled hems.
 void ring(P center,P u,P v,float w,float h,P color,float slope=0){
   auto base=n;
   P forward=cross(u,v);
   for(int i=0;i<sides;++i){
     float a=cs[i],b=cs[(i+9)%sides];
     P normal=norm(u*a+v*(b*w/h)+forward*slope);
     vertex(center+u*(w*a)+v*(h*b),normal,color);
     if(!first){
       auto k=base+i,l=base+(i+1)%sides;
       tri(k-sides,l-sides,k);tri(k,l-sides,l);
     }
   }
   first=false;
 }
 void palm(float glow){
   first=true;
   auto row=[&](float d,float w,float h,P c,float slope=0){
      ring(z*d,x,y,w,h,c,slope);
   };
   row(-22,.01f,.01f,seam,-8.f);
   row(-22,26,23,seam,-1.4f);
   row(-15,39,36,hide,-.6f);
   row(-12,40,37,piping);
   row(-9,40,37,brass);
   row(-7,39,36,cloth);
   row(7,38,35,cloth);
   row(9,38,35,piping);
   row(11,38,35,brass);
   row(14,34,30,seam,.7f);
   row(25,36,27,hide);
   row(42,40,24,hide);
   row(57,42,21,hide);
   row(72,41,17,hide);
   row(81,38,13,seam,.55f);
   row(85,30,8,hide,1.4f);
   row(86,1,1,hide,6);
   // Layered brass compass inlay follows the curved glove back.
   for(int layer=0;layer<3;++layer){
     const float r=layer==0?14:layer==1?11:7;
     const P center{0,25.3f+layer*1.4f,43};
     P c=layer==0?brass:layer==1?cloth:stone*(.55f+glow*1.75f);
     unsigned base=n;
     vertex(center+y*2,y,c*1.4f);
     for(int i=0;i<8;i++){
       P axis=i%2==0?(i==0?x:i==2?z:i==4?x*-1:z*-1):P{(i==1||i==7)?.34f:-.34f,0,i<4?.34f:-.34f};
       vertex(center+axis*r+P{0,-axis.z*r*.2f,axis.z*r*.28f},norm(y+axis*.46f),c);
       tri(base,base+1+(i+1)%8,base+1+i);
     }
   }
 }
 void fingertip(P tip,P u,P dir,float r){
   P back=cross(dir,u);
   unsigned base=n;
   vertex(tip-dir*(r*.99f)+back*(r*.86f),back,nail);
   for(int i=0;i<sides;++i){
     float a=cs[i],b=cs[(i+9)%sides];
     P p=tip+u*(a*r*.51f)+dir*((b*.63f-.99f)*r)+back*((.70f-.09f*b-.13f*b*b)*r);
     vertex(p,norm(back+u*(a*.55f)+dir*(b*.26f)),blend(skin,nail,.59f));
     tri(base,base+1+(i+1)%sides,base+1+i);
   }
 }
 void digit(int i,float curl,float fan){
   // Independent phalanx lengths and a tapered tip, including the glove lip.
   constexpr float widths[]={9.5f,9.8f,9.1f,7.8f};
   constexpr float lengths[]={76,83,75,60};
   constexpr float centers[]={29.5f,9.5f,-10.5f,-28.4f};
   constexpr float spread[]={.22f,.037f,-.112f,-.32f};
   const float s=spread[i]*fan;
   P axis=norm(z+x*s),wide=norm(x-z*s);
   P start{centers[i],-1.f,76.f-(i==3?6.f:0.f)};
   float w=widths[i],len=lengths[i];
   const float a=.035f+curl*.71f,b=a+.018f+curl*1.19f,c=b+curl*.85f;
   auto dir=[&](float r){return axis*wave(r+1.57079633f)-y*wave(r);};
   P d1=dir(a),d2=dir(b),d3=dir(c);
   P k1=start+d1*(.44f*len),k2=k1+d2*(.31f*len),tip=k2+d3*(.25f*len);
   auto section=[&](P center,P tangent,float r,P tint,float cap=0){
      ring(center,wide,cross(tangent,wide),w*r,w*r*1.04f,tint,cap);
   };
   first=true;
   section(start-d1*6,d1,1.02f,hide);
   section(start+d1*7,d1,1.045f,hide);
   section(start+d1*12,d1,1.01f,piping);
   section(start+d1*14,d1,1.01f,seam);
   section(start+d1*15,d1,.88f,skin);
   section(k1-d1*5,d1,.88f,skin);
   section(k1,norm(d1+d2),.97f,blush);
   section(k1+d2*6,d2,.89f,skin);
   section(k2,norm(d2+d3),.84f,skin);
   section(tip-d3*7,d3,.776f,skin);
   section(tip-d3*3,d3,.626f,blush,.7f);
   section(tip,d3,.18f,skin,4);
   section(tip+d3*.24f,d3,.018f,skin,10);
   fingertip(tip,wide,d3,w);
 }
 void thumb(float curl,float fan,float opposition){
   first=true;
   P start{25,-7,29};
   P mid=blend({52+fan*8,-16,55},{42,-36,51},curl);
   P end=blend({60+fan*18,-30,87},{15,-57,76},curl);
   // Sweep the metacarpal across the palm before the pad comes down.
   // Leave the relaxed, swimming and casting curves untouched.
   if(opposition>0.f){
     mid=blend(mid,{25,-48,42},opposition);
     end=blend(end,{12,-61,67},opposition);
   }
   P a=norm(mid-start),b=norm(end-mid);
   auto row=[&](P o,P axis,float r,P tint,float cap=0){
     P u=norm(cross(y,axis));
     ring(o,u,cross(axis,u),r,r,tint,cap);
   };
   row(start,a,15,hide);
   row(blend(start,mid,.6f),a,14,hide);
   row(mid,norm(a+b),12.6f,hide);
   row(mid+b*5,b,12,piping);
   row(mid+b*7,b,11.7f,seam);
   row(mid+b*8,b,10.7f,skin);
   row(end-b*7,b,10,skin);
   row(end-b*3,b,8,blush,.65f);
   row(end,b,.1f,skin,6);
   fingertip(end,norm(cross(y,b)),b,12.f);
 }
};
constexpr unsigned capacity=1200;
static_assert((17+4*13+9)*sides+27+5*(sides+1)<=capacity);
}

extern "C" unsigned glove_mesh(hands::Vertex* out,hands::Index* indices,unsigned side,const float* pose){
 hands::Glove g{out,indices,side?-1.f:1.f};
 g.palm(pose[6]);
 for(int i=0;i<4;++i)g.digit(i,pose[i],pose[5]);
 g.thumb(pose[4],pose[5],pose[7]);
 return g.m;
}
