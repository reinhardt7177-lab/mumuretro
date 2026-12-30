import * as T from 'three';
import {canReachCrown,crownPoint} from './crown.js';
import {envelopeOpen} from './dispatch.js';
import {BLOOM,CHAMBER,REFILL,RECOIL,heartHeight,wheelPosition} from './arsenal.js';

const TAU=Math.PI*2,clamp=T.MathUtils.clamp;
const smooth=(x,a=0,b=1)=>T.MathUtils.smoothstep(x,a,b);
// Pigment alpha in the opaque Blender kit stores the finish. Raised metal,
// translucent stone and dull leather respond differently to the same light.
// Keep the inlays in local model space so they travel with the blade and petals.
function enamel(shine,craft){
 return new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,extensions:{derivatives:true},
   uniforms:{shine:{value:shine},craft:{value:craft}},
   vertexShader:`
    varying vec3 pigment,face,eye,modelPoint;
    varying float glaze;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      modelPoint=position;
      eye=-p.xyz;
      face=normalMatrix*normal;
      pigment=color.rgb;
      #ifdef USE_COLOR_ALPHA
        glaze=color.a;
      #else
        glaze=.76;
      #endif
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    uniform float shine,craft;
    varying vec3 pigment,face,eye,modelPoint;
    varying float glaze;
    // Softly retire the fine work below pixel size. The silhouette
    // and the broader facets carry the weapon at gameplay distance.
    float lineInk(float d,float r,float pixel){
      return (1.-smoothstep(r-pixel,r+pixel,abs(d)))*(1.-smoothstep(r,4.*r,pixel));
    }
    float rune(vec3 p,float pixel){
      float engraving=0.;
      if(craft<1.5){
        // Line of soundings along the curved channel of the sabre.
        float x=p.x-.002-.023*max(0.,p.z-.37)-.151*max(0.,p.z-1.04);
        float z=clamp(p.z,.57,1.25);
        float q=(z-.57)*4.411765;
        float mark=abs(fract(q+.5)-.5);
        float inset=lineInk(abs(x)+.086*mark-.019,.0025,pixel);
        inset=max(inset,lineInk(x,.0017,pixel)*smoothstep(.19,.25,mark));
        engraving=inset*smoothstep(.55,.58,p.z)*(1.-smoothstep(1.22,1.27,p.z));
      }else if(craft<2.5){
        // Matched pairs of gold bands on the sliding muzzle.
        float strip=abs(abs(p.z-.478)-.061)-.005;
        engraving=lineInk(strip,.00205,pixel);
      }else{
        // A bifurcated glowing vein just inside each amethyst blade.
        float root=p.x-.022*p.y;
        float split=abs(root)-(.007+.043*smoothstep(.12,.208,p.y));
        float mark=max(lineInk(root,.00235,pixel),lineInk(split,.0018,pixel));
        engraving=mark*smoothstep(.091,.152,p.y)*(1.-smoothstep(.218,.276,p.y));
      }
      return engraving;
    }
    void main(){
      vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
      vec3 v=normalize(eye),ray=reflect(-v,n);
      vec3 key=normalize(vec3(-.49,.73,.58));
      float l=dot(n,key);
      float rim=1.-clamp(dot(n,v),0.,1.);
      float gloss=smoothstep(.19,.78,glaze);
      float brass=smoothstep(.82,.97,glaze);
      float jewel=gloss*(1.-brass);
      vec3 tone=mix(vec3(.39,.48,.66),vec3(1.11,1.008,.865),smoothstep(-.54,.75,l));
      vec3 colorant=pigment*tone*(.84+.16*n.y);
      float h=clamp(dot(n,normalize(key+v)),0.,1.);
      float hot=pow(h,18.+gloss*99.);
      // Sky and earth, with two narrow reflected streaks in the rolled edge.
      float sky=smoothstep(-.08,.105,ray.y);
      float arc=ray.y+.245*ray.x;
      float line=1.-smoothstep(.018,.083,abs(arc-.46));
      float bounce=1.-smoothstep(.03,.18,abs(arc+.58));
      vec3 panel=mix(vec3(.113,.056,.051),vec3(.19,.31,.39),sky);
      vec3 specTint=mix(vec3(.80,.925,1.),vec3(1.,.68,.26),brass);
      vec3 reflection=panel*(.24+.76*rim)+vec3(.31,.33,.38)*line+vec3(.24,.117,.07)*bounce;
      vec3 c=colorant*(.99-.26*gloss+.28*sky*gloss);
      c+=specTint*(reflection*gloss+hot*(.032+.84*gloss));
      c+=pow(rim,3.)*specTint*(.032+.29*gloss);
      c+=pigment*(shine*(.24+gloss)+jewel*(.12+.21*max(0.,-l)));
      float pixel=max(.0001,.56*max(length(dFdx(modelPoint)),length(dFdy(modelPoint))));
      float filigree=rune(modelPoint,pixel);
      vec3 wire=craft<1.5?vec3(.06,.38,.49):vec3(.96,.53,.157);
      if(craft>2.5)wire=vec3(1.,.65,.49);
      c=mix(c,wire*(.925+.87*shine),filigree*.88);
      c=min(c,.63)+.37*(1.-exp(-max(c-.63,0.)/.37));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 });
}
function simpleGun(){
 const unit=new T.Group();
 const rod=(radius,length,z,color)=>{
   const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,length,8),new T.MeshBasicMaterial({color}));
   mesh.rotation.x=Math.PI/2;mesh.position.set(0,.12,z);unit.add(mesh);
 };
 rod(.081,.66,.24,0x225878);rod(.12,.19,.15,0xe79628);rod(.109,.061,.59,0xffdb68);
 const grip=new T.Mesh(new T.BoxGeometry(.105,.31,.121),new T.MeshBasicMaterial({color:0x783531}));
 grip.rotation.x=.3;unit.add(grip);
 return unit;
}
export function treasures(models){
 const silver=enamel(.13,1),gold=enamel(.07,2),ruby=enamel(.5,3);
 function jewel(key,mat){
   const node=new T.Mesh(models[key],mat);node.name=key;
   return node;
 }
 const blade=models?jewel('TideSabre',silver):null;
 const gun=models?jewel('FlareStock',gold):simpleGun();
 const wheel=models?jewel('FlareWheel',gold):new T.Group();
 const barrel=models?jewel('FlareBarrel',gold):new T.Group();
 gun.name='해오름 별총';gun.add(wheel,barrel);
 const lever=models?.FlareTrigger?jewel('FlareTrigger',gold):null;
 if(lever){lever.position.set(0,.064,.037);gun.add(lever)}
 wheel.position.set(0,.125,.185);barrel.position.y=.125;
 gun.traverse(child=>{if(child.isMesh)child.castShadow=true});
 const flower=models?jewel('OrbitHeart',ruby):new T.Mesh(new T.OctahedronGeometry(.14),new T.MeshBasicMaterial({color:0xffd4fc}));
 flower.name='여섯잎 별꽃';
 const petals=[];
 for(let i=0;i<6;i++){
   const node=models?jewel('OrbitPetal',ruby):new T.Mesh(new T.OctahedronGeometry(.064),flower.material);
   flower.add(node);petals.push(node);
 }
 function open(power,t,quiet=false,fold=0){
   const p=clamp(power,0,1),ease=smooth(p);
   ruby.uniforms.shine.value=.09+ease*.28;
   const orbit=quiet?0:t*(.62+.33*ease);
   for(let i=0;i<petals.length;i++){
     const petal=petals[i],u=TAU*i/6+orbit;
     const d=.077+.086*ease+(i%2)*.015-.061*fold;
     petal.rotation.set(-1.19+1.36*ease+.16*(i%2)-(.41+.66*ease)*fold,0,u,'ZXY');
     petal.position.set(-d*Math.sin(u),d*Math.cos(u),.012*(i%2));
   }
 }
 function cycle(kick,index,spin){
   wheel.rotation.z=TAU*(index/CHAMBER+spin);
   barrel.position.z=-.082*kick;
   if(lever)lever.rotation.x=.36*clamp(kick,0,1);
 }
 open(1,0);
 return {blade,gun,flower,barrel,wheel,open,cycle};
}
// Recoil jumps back quickly, then the heel of the hand brings the sight level.
export function recoil(kick){
 const t=clamp(1-kick/RECOIL,0,1);
 return smooth(t,0,.13)*(1-smooth(t,.15,.93));
}
export function reloadPose(arm){
 return arm.reloading&&!(arm.ray?.wind&&arm.kick)?smooth(1-arm.refill/REFILL,.15,.46)*smooth(arm.refill/REFILL,.021,.28):0;
}
export function mountArms(scene,models){
 const props=treasures(models);
 const {blade,gun,barrel,wheel,flower}=props;
 const chamber=new T.Vector3();
 const spot=new T.Vector3(),axis=new T.Vector3(),aim=new T.Vector3();
 const pin=new T.Vector3(),stem=new T.Vector3();
 gun.visible=flower.visible=false;scene.add(gun,flower);
 const hand=new T.Vector3(),release=new T.Vector3();
 let carried=null;
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 return {blade,gun,flower,pin,stem,hand,chamber,
   // The elevated heart is already in world space at the end of a long cast.
   // Pin that position once. It cannot follow a hand moving into the next cut.
   from(shot){return shot&&shot===carried?release:null},
   // Keep the same six hinges, starting pose and spin while the star flies.
   // The petals stream back, then flare out just before impact.
   ride(shot,point,target){
     if(!shot||shot!==carried)return false;
     const f=shot.t/shot.duration,p=Math.min(1,shot.charge/BLOOM);
     const fold=smooth(f,0,.38)*(1-smooth(f,.63,.97));
     flower.visible=true;flower.position.copy(point);flower.lookAt(target);
     flower.scale.setScalar((.22+.73*smooth(p,0,.94))*(1+.37*smooth(f,.54,1)));
     props.open(p,shot.charge*2.45+f*(2.38+1.57*f),quiet.matches,fold);
     return true;
   },
   pose(a,p,t,avatar,active,master){
     const arm=a.arm,e=a.foe;
     const aiming=!!(arm.aim||arm.holding==='gun'||arm.sighting||arm.reloading);
     const gathering=arm.holding==='spell'&&!a.cast&&!a.shot;
     const equip=active&&avatar.visible&&a.hp&&!p.swim&&!a.dash&&!a.swing&&(p.grounded||a.trial);
     gun.visible=!!(equip&&aiming&&!gathering&&(a.art==='gun'||arm.sighting)&&(!a.cast||a.art==='gun'));
     if(a.shot!==carried)carried=null;
     // A wind blossom can be tapped and released entirely inside the roll.
     // Even without a prior gathering frame, render the six real hinges
     // from the release pose through the last point on the collision arc.
     if(!carried&&a.shot?.art==='spell'&&a.shot.charge>.12){
       carried=a.shot;release.copy(carried);
     }
     flower.visible=!!(equip&&(gathering||carried?.t===0));
     if(blade)blade.material.uniforms.shine.value=a.inTime||a.riposte?.78:a.beat?.45:.13;
     if(!gun.visible&&!flower.visible)return;
     const grip=avatar.userData.sockets?.right??avatar.userData.armR?.userData.lower;
     if(grip)grip.getWorldPosition(spot);
     else spot.set(p.x,p.y+1.21,p.z);
     if(gun.visible&&e?.tern&&arm.ray?.envelope&&arm.kick>.05)aim.copy(arm.ray);
     else if(e?.tern&&gun.visible&&envelopeOpen(e))aim.copy(e.letter);
     else if(master&&e?.tern&&gun.visible&&(e.guard==='dial'||arm.kick&&arm.ray?.socket>=0)){
       // Recoil starts on this lens. Lead the next as the barrel levels.
       const socket=arm.kick>.084?arm.ray?.socket:e.lights;
       master.lens(socket??e.lights,aim);
     }else if(e?.royal&&gun.visible&&arm.kick>.064&&arm.ray?.crown)aim.copy(arm.ray);
     else if(e&&canReachCrown(e,p))crownPoint(e,aim);
     else if(e)aim.set(e.x,heartHeight(e),e.z);
     else if(arm.ray)aim.copy(arm.ray);
     else aim.set(p.x+Math.sin(p.face),p.y+1.36,p.z+Math.cos(p.face));
     axis.subVectors(aim,spot).normalize();
     if(gun.visible){
       const kick=recoil(arm.kick)*(arm.ray?.wind?1.36:1),load=reloadPose(arm);
       const wind=arm.reloading&&!quiet.matches?smooth(1-arm.refill/REFILL,.31,.91):0;
       gun.position.copy(spot);
       gun.lookAt(aim.x,aim.y-.125,aim.z);
       gun.rotateX(-kick*.19-.69*load);gun.rotateZ(.082+kick*.11+.75*load);
       gun.rotateY(.29*load);
       props.cycle(kick,wheelPosition(arm.rounds,arm.ray?.wind?0:arm.kick),wind);
       wheel.getWorldPosition(chamber);
       barrel.localToWorld(pin.set(0,0,.65));
     }
     if(flower.visible){
       const charge=carried?.charge??arm.age,power=Math.min(1,charge/BLOOM);
       hand.copy(spot);
       if(a.trial&&p.gliding){
         stem.copy(spot).addScaledVector(axis,.21+.28*power);
         stem.x-=Math.cos(p.face)*.189;stem.z+=Math.sin(p.face)*.189;
       }else stem.copy(spot).addScaledVector(axis,.14-.35*power);
       stem.y+=.22+.42*power;
       flower.position.copy(stem);flower.lookAt(aim);
       flower.scale.setScalar(.22+.73*smooth(power,0,.94));
       props.open(power,charge*2.45,quiet.matches);
       if(carried)release.copy(stem);
     }
   }
 };
}
