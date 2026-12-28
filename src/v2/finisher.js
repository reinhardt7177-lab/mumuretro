import {Vector3,Color,MathUtils} from 'three';
import {SWING} from './duel.js';

const {sin,cos,PI}=Math,TAU=2*PI;
const V=()=>new Vector3(),ease=MathUtils.smoothstep;
const cool=new Color(0x298bcf),blue=new Color(0x164391),saffron=new Color(0xff7937);
const floorX=new Vector3(1,0,0),floorZ=new Vector3(0,0,1);

// Each coat changes both the blade and the power it leaves in the world.
// Wind-up follows the simulated swing. The release only commits on contact.
// Everything below shares the streaming vertex buffer of the other weapons.
export function finisher({v,stroke,arc,chip,ellipse,flare,x,y,view,snow,butter,gold,water,ice,violet,rose,petal}){
 const from=V(),to=V(),side=V(),ahead=V(),heart=V(),seat=V();
 const a=V(),b=V(),c=V(),d=V(),last=V(),joint=V(),pole=V(),peak=V();
 let combo=0,foe=null,after=-1,angle=0,size=1;
 function start(id,p,e){
   combo=id;foe=e;after=-1;size=e.boss?1.34:1;
   from.set(p.x,p.y,p.z);to.set(e.x,e.y,e.z);
   angle=Math.atan2(e.x-p.x,e.z-p.z);
   ahead.set(sin(angle),0,cos(angle));side.set(cos(angle),0,-sin(angle));
 }
 function hit(e,id){
   if(!combo||combo!==id||e!==foe||after>=0)return;
   after=0;to.set(e.x,e.y,e.z);
 }
 function reset(){combo=0;foe=null;after=-1}
 // Two opposed crests coil upward. The lower edge spreads out as it lifts.
 function swell(p,t,quiet){
   const f=ease(t,.14,.84),life=ease(t,.13,.34)*(1-ease(t,.56,.93));
   if(life<.01)return;
   const theta=angle+(quiet?1.9:f*9.6);
   for(let s=-1;s<=1;s+=2){
     for(let i=0;i<=38;i++){
       const u=i/38,yaw=theta+(s<0?PI:0)+u*3.74;
       const curl=sin(u*PI),span=curl*(.17+.29*u);
       const r=1.11+f*1.35+u*.44+.13*sin(PI*2*u);
       const high=.16+u*u*(1.07+.48*f)+.18*s;
       a.set(p.x+sin(yaw)*r,p.y+high,p.z+cos(yaw)*r);
       b.set(p.x+sin(yaw)*(r-span),a.y+span*.44,p.z+cos(yaw)*(r-span));
       if(i){
         v(c,water,.72*life);v(d,cool,0);v(b,cool,0);v(a,water,.72*life);
         stroke(c,a,view,.026*curl,.026*curl,ice,snow,life);
       }
       if(!quiet&&i%5===3)chip(a,x,y,.08*curl,.025*curl,yaw,butter,life);
       c.copy(a);d.copy(b);
     }
   }
   if(after>=0&&after<.39){
     const q=ease(after,0,.43),r=1.9+q*1.27;
     pole.set(p.x,p.y+.085,p.z);
     for(let i=0;i<3;i++)arc(pole,floorX,floorZ,r,.058*(1-q),theta+i*TAU/3,1.83,butter,1-q,26,true);
   }
 }
 // Each lance has a dark foot, a hexagonal shoulder and a cut glass tip.
 function shard(site,h,r,yaw,fade){
   peak.copy(site);peak.y+=h;
   peak.x+=sin(yaw)*h*.26;peak.z+=cos(yaw)*h*.26;
   joint.lerpVectors(site,peak,.68);
   for(let i=0;i<=5;i++){
     const u=yaw+i*TAU/5,dx=r*sin(u),dz=r*cos(u);
     a.set(site.x+dx*.55,site.y,site.z+dz*.55);
     b.set(joint.x+dx,joint.y,joint.z+dz);
     if(i){
       const tint=i===3?ice:i%2?cool:water;
       v(c,blue,fade*.29);v(d,tint,fade*.87);v(b,tint,fade*.93);v(a,cool,fade*.21);
       v(d,tint,fade);v(peak,snow,fade);v(peak,snow,fade);v(b,i%2?ice:tint,fade);
       if(i===3)stroke(b,peak,view,.019,.007,snow,snow,fade);
     }
     c.copy(a);d.copy(b);
   }
 }
 function glacier(t,floor,quiet){
   const f=ease(t,.24,.51);
   const span=Math.max(.1,Math.hypot(to.x-from.x,to.z-from.z)-size*.63);
   for(let i=0;i<6;i++){
     const u=(i+.6)/6,k=ease(f,u-.17,u+.05),fade=k*(1-ease(after,.12,.56));
     if(fade<=.01)continue;
     pole.copy(from).addScaledVector(ahead,span*u).addScaledVector(side,i%2?.12:-.12);
     pole.y=floor(pole.x,pole.z)+.04;
     if(i)stroke(last,pole,view,.075,.123,cool,ice,fade);
     last.copy(pole);
     if(!quiet)shard(pole,fade*(.31+u*.53),.163,angle+.32,fade);
   }
   if(after<0)return;
   const life=1-ease(after,.51,1.06);
   seat.copy(to);seat.y=floor(to.x,to.z)+.033;
   for(let i=0;i<10;i++){
     const yaw=angle+i*TAU/10;
     const j=after-.042*Math.abs(5-i),g=ease(j,0,.096);
     if(!g)continue;
     const k=g*life,reach=size*(.89+.13*sin(3.14*i+.71));
     pole.copy(seat);pole.x+=sin(yaw)*reach;pole.z+=cos(yaw)*reach;
     pole.y=floor(pole.x,pole.z)-.04;
     const h=size*(i%2?.93:1.36)*k*(quiet?.68:1);
     shard(pole,h,.229*size*life,yaw,life);
     if(i%2===0&&!quiet)flare(peak,.17*k,ice,life,-.42);
   }
   arc(seat,floorX,floorZ,size*(.74+.88*ease(after,0,.51)),.061*life,0,TAU,ice,.77*life,48);
 }
 // Quills trail the actual displacement, including short lunges near a wall.
 function wings(p,t,quiet){
   const life=ease(t,.13,.37)*(1-ease(t,.57,.91));
   if(!life)return;
   const length=Math.min(6.8,1.09+Math.hypot(p.x-from.x,p.z-from.z));
   const spread=ease(t,.21,.56)*(quiet?.65:1);
   heart.copy(p);heart.y+=1.12;heart.addScaledVector(ahead,.73);
   for(let s=-1;s<=1;s+=2){
     for(let i=0;i<8;i++){
       const u=i/7,wing=s*(1-.84*u),sweep=length*(.62+.47*u);
       a.copy(heart).addScaledVector(ahead,-.45*u).addScaledVector(side,wing*.46);
       b.copy(heart).addScaledVector(ahead,-sweep).addScaledVector(side,wing*(.8+1.31*spread));
       b.y+=.085+1.04*(1-u)*spread+.19*sin(4*u);
       c.lerpVectors(a,b,.54).addScaledVector(side,.28*wing);
       d.lerpVectors(a,b,.44).addScaledVector(side,-.14*wing);
       c.y+=.145;d.y-=.054;
       v(a,snow,life);v(c,i%2?gold:saffron,.71*life);v(b,gold,.03);v(d,gold,.23*life);
       stroke(c,b,view,.027,.002,butter,snow,.91*life,.32*life);
     }
   }
   flare(heart,.41*life,butter,life,-.24);
 }
 function shower(t,quiet){
   const power=ease(t,.088,.41);
   const halo=power*(1-ease(after,.04,.57));
   if(!halo)return;
   heart.copy(to);heart.y+=.89*size;
   pole.copy(heart);pole.y+=1.73;
   const radius=size*(1.36-.51*ease(t,.34,.69));
   for(let j=0;j<2;j++){
     arc(pole,floorX,floorZ,radius+.146*j,.026-.011*j,0,TAU,j?rose:petal,.85*halo,48);
   }
   for(let i=0;i<7;i++){
     const u=angle+i*TAU/7+(quiet?0:t*.67);
     const progress=after>=0?after:t*SWING[7].long-SWING[7].long*SWING[7].hit;
     const drop=ease(progress,-.24+.033*i,.033*i);
     const shrink=1-ease(progress,.036*i,.21+.036*i);
     if(!shrink)continue;
     const r=radius*(1-drop*.65),h=drop*drop;
     a.copy(heart);a.y+=(1.73+.53*sin(i*3.77))*(1-h)-.72*h;
     a.x+=sin(u)*r;a.z+=cos(u)*r;
     const scale=power*shrink;
     if(!quiet){
       b.copy(a);b.y+=drop*1.57;b.x+=sin(u)*h*.48;b.z+=cos(u)*h*.48;
       stroke(a,b,view,.144*scale,.011,rose,violet,.83*scale,0);
       stroke(a,b,view,.051*scale,.003,snow,rose,.91*scale,.23*scale);
     }
     ellipse(a,x,y,.43,.43,violet,scale*.89);
     chip(a,x,y,.2*scale,.083*scale,.25,butter,scale,rose);
     chip(a,x,y,.33*scale,.069*scale,1.82,snow,scale,petal);
   }
 }
 function draw(state,p,dt,floor,quiet){
   if(!combo)return;
   const cut=SWING[combo],active=state.combo===combo&&state.swing>0&&state.hp&&!state.dash;
   if(after>=0)after+=state.stopped>0?dt*.15:dt;
   else if(!active||state.foe!==foe){reset();return}
   else to.set(foe.x,foe.y,foe.z);
   const t=active?1-state.swing/cut.long:1;
   if(!active&&after>1.13){reset();return}
   if(combo===4)swell(p,t,quiet);
   if(combo===5)glacier(t,floor,quiet);
   if(combo===6)wings(p,t,quiet);
   if(combo===7)shower(t,quiet);
 }
 return {start,hit,draw,reset};
}
