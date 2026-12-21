// Faceted, unlit fantasy ornaments. Palette values are in linear RGB.
namespace constellation {
struct Facet { P pos, colour; };
constexpr P enamel{.016f,.029f,.113f}, azure{.018f,.25f,.53f};
constexpr P jade{.017f,.82f,.92f}, pearl{.83f,1.34f,1.48f};
constexpr P bronze{.49f,.143f,.019f}, gold{1.16f,.615f,.072f}, sun{1.34f,1.11f,.51f};
constexpr P orchid{.85f,.19f,1.5f}, iris{.22f,.062f,.99f};
constexpr float tau=6.2831853f;
struct Artist {
 Facet *dst;
 unsigned capacity, count=0;
 void tri(P a,P b,P c,P colour){
   if(count+3>capacity)return;
   dst[count++]={a,colour};dst[count++]={b,colour};dst[count++]={c,colour};
 }
 void crystal(P o,float w,float h,float depth,P bright,P deep){
   P line[4]={{w,0,0},{0,h,0},{-w,0,0},{0,-h,0}};
   for(int j=-1;j<=1;j+=2)for(int i=0;i<4;i++)
     tri(o+line[i],o+line[(i+1)%4],o+P{0,0,j*depth},
         i==0?bright:i==1?bright*.72f:i==2?deep:deep*1.38f);
 }
 // A continuous folded ribbon with contrasting edges.
 void strip(P a,P b,P l,P r,P base,P light){
   P front{0,0,-.019f};
   tri(a-l,b-r,b+front,base);
   tri(a-l,b+front,a+front,base*.89f);
   tri(a+front,b+front,b+r,light);
   tri(a+front,b+r,a+l,light*.81f);
   tri(a-l,b-r,a+l,base);
   tri(a+l,b-r,b+r,light);
 }
 void wing(float sign){
   P last{},edge{};
   for(int i=0;i<=32;i++){
     float u=i/32.f;
     float x=-.055f+.32f*wave(u*3.43f)+.067f*wave(u*6.3f);
     float neck= u<.075f?0.f:(u<.23f?(u-.075f)/.155f:1.f);
     P p{(x+.055f)*neck,sign*u*1.02f,-.155f*u*u};
     P n{.012f+neck*(.023f+.06f*wave(u*3.14f)),0,0};
     if(i){
       strip(last,p,edge,n,enamel,azure);
       for(int side=-1;side<=1;side+=2){
         strip(last+edge*side,p+n*side,{.013f,0,0},{.013f,0,0},gold,sun);
       }
       P glow{0,0,-.023f};
       strip(last+glow,p+glow,{.017f,0,0},{.017f,0,0},jade,pearl);
     }
     edge=n;last=p;
   }
   P mid{.05f,0,-.27f};
   strip(mid,last,{.009f,0,0},{.009f,0,0},jade,pearl);
   for(int k=0;k<3;k++){
     P root{.245f-.043f*k,sign*(.235f+.164f*k),-.056f};
     P tip=root+P{.375f-.043f*k,sign*(.245f+.068f*k),-.025f};
     P ridge=root+(tip-root)*.49f+P{0,0,-.054f};
     P low=ridge+P{.061f,-sign*.076f,.042f};
     P high=ridge+P{-.062f,sign*.058f,.039f};
     tri(root,ridge,high,azure);tri(root,ridge,low,jade);
     tri(tip,ridge,high,jade);tri(tip,ridge,low,pearl);
     strip(root,low,{.018f,0,0},{.015f,0,0},bronze,gold);
     strip(low,tip,{.015f,0,0},{.004f,0,0},gold,sun);
   }
   crystal(last,.061f,.108f,.061f,sun,gold);
   crystal(last+P{0,0,-.05f},.041f,.072f,.047f,pearl,jade);
   P brooch{.29f,.37f*sign,-.113f};
   crystal(brooch,.15f,.198f,.055f,sun,bronze);
   crystal(brooch+P{0,0,-.04f},.117f,.159f,.049f,enamel,azure);
   crystal(brooch+P{0,0,-.081f},.076f,.12f,.061f,pearl,jade);
 }
 void crescent(){
   wing(1);wing(-1);
   for(float s=-1.f;s<=1.f;s+=2.f)
     crystal({0,s*.106f,0},.043f,.037f,.038f,sun,bronze);
 }
 void comet(){
   // A floating four-point star with a second, smaller pair of feathers.
   for(int i=0;i<8;i++){
     float u=i*tau/8.f;
     P d{wave(u+tau/4),wave(u),0},s{-d.y,d.x,0};
     P tip{0,0,.58f},end{0,0,-.68f};
     P a=d*.069f+P{0,0,.12f},b=a+s*.063f;
     tri(a,b,tip,i%2?sun:pearl);tri(a,b,end,i%2?jade:gold);
     if(i%2==0){
       P outside=d*.236f+P{0,0,.025f};
       P inner=d*.036f+P{0,0,.22f};
       tri(tip,outside,inner,sun);tri(outside,inner,d*.06f,azure);
       P f=d*.197f+P{0,0,-.86f};
       tri(end,f,P{0,0,-.21f},jade);tri(f,end,d*.088f+P{0,0,-.87f},pearl);
     }
   }
   crystal({0,0,-.55f},.092f,.093f,.21f,sun,gold);
 }
 void nova(){
   crystal({0,0,0},.298f,.448f,.29f,pearl,iris);
   for(int i=0;i<6;i++){
     float a=tau*i/6.f;
     P axis{wave(a+tau/4),0,wave(a)},ortho{-axis.z,0,axis.x};
     P tip=axis*.45f+P{0,(i%2?.39f:-.33f),0};
     P o=axis*.19f,b=o+ortho*.109f,c=o-ortho*.109f;
     tri(b,tip,o+up*.158f,iris);tri(c,tip,o+up*.158f,orchid);
     tri(c,tip,o-up*.133f,pearl);tri(b,tip,o-up*.133f,gold);
     P crest=axis*.431f+up*(i%2?.082f:-.068f);
     tri(b,tip,crest,enamel);tri(c,tip,crest,iris);
     tri(b,o-up*.133f,crest,orchid);tri(c,o-up*.133f,crest,azure);
     strip(crest,tip,ortho*.024f,ortho*.005f,gold,sun);
     crystal(axis*.491f,.052f,.105f,.065f,sun,orchid);
   }
 }
};
}
extern "C" unsigned constellation_mesh(constellation::Facet* out,unsigned capacity,unsigned id){
 constellation::Artist artist{out,capacity};
 if(id==9)artist.crescent();
 if(id==10)artist.comet();
 if(id==11)artist.nova();
 return artist.count;
}
