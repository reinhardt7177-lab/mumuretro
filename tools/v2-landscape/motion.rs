//! Local-space targets for one navigator per world. Timings follow the duel clock.
use std::f32::consts::PI;
// 28..30 grip weights, 30..32 wrist roll, 32..34 follow-through,
// 34..36 facing, 36..38 equipment appearance, 38..40 lateral footwork and neck.
const N:usize=40;
static mut POSE: [f32; N] = [0.;N];
fn ease(t:f32)->f32 {
    let u=t.clamp(0.,1.);
    u*u*(3.-2.*u)
}
fn pulse(t:f32,peak:f32)->f32 {
    ease(t/peak)*ease((1.-t)/(1.-peak))
}
fn mix(a:f32,b:f32,f:f32)->f32 { a+(b-a)*f }

#[no_mangle]
pub extern "C" fn motion(t:f32,dt:f32,mode:u32,speed:f32,combo:u32,
    swing:f32,cast:f32,dash:f32,hurt:f32,shot:f32,yaw:f32,dx:f32,dz:f32)->*mut f32 {
    motion_held(t,dt,mode,speed,combo,swing,cast,dash,hurt,shot,yaw,dx,dz,0,0.,0.)
}

// Preserve the original ABI and joint layout. Extra controls only drive
// the gloves; both the coast and the photo scene sample them per frame.
#[no_mangle]
pub extern "C" fn motion_held(t:f32,dt:f32,mode:u32,speed:f32,combo:u32,
    swing:f32,cast:f32,dash:f32,hurt:f32,shot:f32,yaw:f32,dx:f32,dz:f32,
    style:u32,amount:f32,transition:f32)->*mut f32 {
    // 0 locomotion, 1 melee, 2 star arrow, 3 bloom, 4 swimming, 5 hard reset
    let out=unsafe { &mut *(&raw mut POSE) };
    if mode==5 {
        out.fill(0.);
        crate::hands::update(mode,0.,0.,0.,0.,0.,0.,(0,0.,0.));
        return out.as_mut_ptr()
    }
    let dt=dt.clamp(0.,0.075);
    let swim=mode==4;
    let fight=(1..=3).contains(&mode);
    let moving=ease(speed/3.8);
    let blend=1.-(-dt*12.).exp();
    let heading=if yaw.is_finite() {yaw} else {0.};
    if out[35]>0. && (fight||out[1]>0.02) {
        let delta=heading-out[34];
        out[34]+=delta.sin().atan2(delta.cos())*(1.-(-dt*25.).exp());
    }else{out[34]=heading;}
    out[35]=1.;
    out[0]=mix(out[0],if swim {moving} else {0.},blend);
    out[1]=mix(out[1],if fight {1.} else {0.},1.-(-dt*23.).exp());
    out[2]=(out[2]+dt*(3.3+out[0]*2.38))%(2.*PI);
    let phase=out[2];
    let f=out[0];
    // Root pitch, shoulder height and roll. Rotate about the waterline.
    out[3]=0.22+0.79*f+0.054*phase.cos();
    out[4]=0.064+0.034*phase.sin()+0.050*f;
    out[5]=0.062*phase.sin();
    if swim {
        let reach=phase.cos();
        let spread=(phase-0.37).sin();
        // A breaststroke sweep followed by a narrow recovery. Local +Y
        // points along the inclined torso, +Z points down into the lake.
        let wide=mix(0.415+0.061*reach,0.305+0.214*spread,f);
        let along=mix(1.026+0.067*spread,1.202+0.303*reach,f);
        let under=mix(0.15+0.13*spread,0.155+0.155*reach-0.065*spread,f);
        out[6..12].copy_from_slice(&[-wide,along,under,wide,along,under]);
        let head=-out[3]*0.93;
        out[12..16].copy_from_slice(&[0.,0.,0.,head]);
        let kick=(phase+1.1).sin();
        out[16..20].copy_from_slice(&[0.21+0.26*kick,0.44+0.24*kick,0.21-0.26*kick,0.44-0.24*kick]);
        out[20..34].fill(0.);
        out[36..].fill(0.);
        crate::hands::update(mode,dt,0.,0.,0.,0.,reach,(0,0.,0.));
        return out.as_mut_ptr()
    }
    let stance=out[1];
    let brace=if dash>0. {1.} else {1.-ease(speed/2.4)};
    let breath=0.012*(t*3.8).sin();
    let heavy=combo==3;
    let strike=1.-swing/if heavy {0.51} else {0.33};
    let side=if combo==2 {-1.} else {1.};
    let u=1.-cast/0.36;
    let wind=pulse(u,0.24);
    let release=pulse((u-0.21)/0.79,0.27);
    let step=1.-dash/0.26;
    let evade=pulse(step,0.36);
    let land=pulse((step-0.54)/0.46,0.61);
    let flinch=if hurt>0. && dash<=0. {pulse(1.-hurt/0.4,0.13)}else{0.};
    let settle=if dash<=0. {pulse((0.3-hurt)/0.3,0.51)}else{0.};
    let (dx,dz)=if dx.is_finite()&&dz.is_finite(){(dx,dz)}else{(0.,0.)};
    let (sin,cos)=out[34].sin_cos();
    let lateral=dx*cos-dz*sin;
    let forward=dx*sin+dz*cos;
    let mut twist=-0.21;
    let mut lean=0.105;
    let mut roll=0.;
    let mut lower=0.047;
    let mut left=[0.25,0.99+breath,0.25];
    let mut right=[-0.335,0.909+breath,0.238];
    let mut grip=[-0.30,-0.65,0.];
    let mut cant=-0.48;
    let drive=if swing>0. {pulse(strike,0.48)} else {0.};
    crate::hands::update(mode,dt,wind,release,evade,drive,0.,(style,amount,transition));
    // Finish across the body, then relax to guard unless another swing
    // takes over. The second cut starts on the first cut's exit side.
    if mode==1 && swing>0. {
        out[32]=strike;
        out[33]=side;
    }else{
        out[32]+=dt/0.33;
        if mode!=1 {out[33]=0.;}
    }
    let carry=ease((out[32]-0.51)/0.39)*ease((1.55-out[32])/0.58)*out[33];
    twist+=0.26*carry;
    right[0]+=0.133*carry;
    right[2]+=0.056*carry.abs();
    grip[1]+=if carry>0. {1.34*carry} else {0.22*carry};
    if mode==1 && swing>0. {
        let load=pulse(strike,0.19);
        let cut=ease((strike-0.16)/0.39);
        let recover=ease((1.-strike)/0.41);
        let sweep=(2.*cut-1.)*side;
        twist+=ease(strike/0.17)*recover*(0.54*sweep+0.12);
        lean+=0.22*drive;
        lower+=drive*0.045;
        roll=-0.115*sweep*drive;
        let high=if heavy {0.235} else {0.11};
        right=[mix(right[0],-0.185+0.226*sweep,recover*ease(strike/0.17)),
               right[1]+high*load+(if heavy {0.12} else {0.053})*drive,
               right[2]+0.196*drive];
        left=[0.25+0.122*drive,0.99-0.12*drive,0.25-0.215*drive];
        let active=ease(strike/0.17)*recover;
        grip=[mix(grip[0],-high*3.2+cut*(if heavy {1.26} else {0.64}),active),
              mix(grip[1],sweep*1.24,active),-0.3*sweep*active];
    } else if mode==2 {
        let raise=pulse(u,0.29).max(0.76*pulse(u,0.54));
        twist=-0.26-0.34*wind+0.24*release;
        lean+=0.10*release-0.053*wind;
        left=[0.276,0.918+0.23*raise+breath,0.218+0.216*raise];
        right=[-0.222-0.117*wind,0.936+0.235*raise+breath,0.205-0.123*wind+0.076*release];
        cant=-0.57+0.46*raise-0.19*release;
    } else if mode==3 {
        twist=0.13-0.47*wind+0.43*release;
        lean+=0.18*release;
        lower+=0.045*wind;
        left=[0.272+0.189*release,0.924+0.164*wind+breath,0.192-0.162*release];
        right=[-0.22+0.102*wind,0.963+0.164*wind+0.13*release+breath,0.198+0.236*release];
    }
    // Lower on push-off, skim between steps, then absorb the landing.
    lower+=0.102*pulse(step/0.53,0.36)+0.084*land+0.069*settle;
    lean+=(0.23+0.29*forward)*evade+0.18*land+0.47*forward*flinch+0.19*settle;
    roll-=lateral*(0.54*evade-0.16*land+0.49*flinch);
    twist+=lateral*(0.32*evade-0.18*land)+(0.18-0.21*lateral)*flinch;
    let protect=flinch*(1.-drive);
    right[0]-=0.11*evade+0.074*lateral*evade;
    left[0]+=0.11*evade-0.074*lateral*evade-0.12*protect;
    right[1]+=0.12*protect-0.08*evade;
    left[1]+=0.15*protect+0.07*evade;
    right[2]-=0.19*evade+0.08*protect;
    left[2]+=0.11*evade;
    grip[1]-=0.49*evade;
    // Alternate the leading knee and trailing foot. On side steps the
    // trailing leg folds as the leading foot reaches for the ground.
    let crouch=lower*stance*brace;
    let knee=(1.-crouch/0.70).clamp(0.,1.).acos();
    let split=(0.184+0.29*forward*evade-0.12*forward*flinch)*stance*brace;
    let spread=(0.129+0.32*lateral.abs()*pulse(step,0.59))*stance*brace;
    let lead=pulse(step/0.68,0.53);
    let trail=pulse((step-0.29)/0.71,0.48);
    let bias=(lateral+forward).clamp(-1.,1.)*0.5+0.5;
    let r=0.59*mix(lead,trail,bias)*stance;
    let l=0.59*mix(trail,lead,bias)*stance;
    let weight=stance*(1.-0.12*evade);
    let next=[right[0],right[1],right[2],left[0],left[1],left[2],
              lean*stance,twist*stance,roll*stance,-0.67*lean*stance,
              knee-split+r*0.46,2.*knee+r,knee+split+l*0.46,2.*knee+l,
              grip[0],grip[1],grip[2],cant,crouch,spread];
    for (i,target) in next.into_iter().enumerate() {
        // Fast response around contact, softer recovery and foot planting.
        let rate=if dash>0. || hurt>0.31 {66.}
            else if (10..14).contains(&i)||i>=18 {29.}
            else if swing>0. && strike<0.62 {86.}
            else if cast>0. {47.} else {33.};
        let k=if stance<0.045 && i<6 {1.} else {1.-(-rate*dt).exp()};
        out[6+i]=mix(out[6+i],target,k);
    }
    // Reserve the first part of the existing flight time for anticipation.
    out[26]=((shot-0.23)/0.77).clamp(0.,1.);
    out[27]=weight;
    let join=1.-(-dt*29.).exp();
    out[28]=mix(out[28],if mode==1 {1.}else{0.},join);
    out[29]=mix(out[29],if mode==2 {1.}else{0.},join);
    out[30]=mix(out[30],if mode==3 {0.85-1.35*release} else {1.12},join);
    out[31]=mix(out[31],-1.05+release*0.58,join);
    out[36]=ease(out[28]);
    out[37]=ease(out[29]);
    let response=1.-(-dt*49.).exp();
    out[38]=mix(out[38],lateral*(0.22*lead-0.21*trail)*stance,response);
    out[39]=mix(out[39],-0.62*roll*stance,response);
    out.as_mut_ptr()
}
