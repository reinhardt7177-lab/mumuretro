//! One feedback clock per game. Contacts run in real time, independently of
//! the short slowdown applied to movement, recovery and enemy timers.
use crate::starfx::{fx_capacity,fx_vertices};
extern "C" {
    fn paint_contact(dst:*mut f32, room:usize, kind:u32, life:f32, yaw:f32,
        x:f32,y:f32,z:f32, dx:f32,dy:f32,dz:f32, quiet:u32)->usize;
}

#[derive(Clone,Copy)]
struct Contact { kind:u32, age:f32, origin:[f32;3], strength:f32 }
const EMPTY:Contact=Contact{kind:0,age:1.,origin:[0.;3],strength:0.};
static mut CONTACTS:[Contact;3]=[EMPTY;3]; // outgoing, incoming and step
static mut HOLD:f32=0.;

// Integrate a smooth launch / glide / brake profile rather than sampling
// velocity. Even the last partial simulation step stops on the same spot.
#[no_mangle]
pub extern "C" fn dash_distance(remaining:f32)->f32 {
    let t=(1.-remaining/0.26).clamp(0.,1.);
    let ramp=|v:f32| v*v*v*(1.-v*0.5);
    let area=if t<0.22 {0.22*ramp(t/0.22)}
        else if t<0.63 {t-0.11}
        else {0.705-0.37*ramp((1.-t)/0.37)};
    3.76*area/0.705
}

// 0 reset, 1 regular, 2 finisher/counter, 3 hurt, 4 ranged, 5 dodge.
#[no_mangle]
pub extern "C" fn contact(kind:u32,x:f32,y:f32,z:f32){
    let events=unsafe{&mut *(&raw mut CONTACTS)};
    let (slot,strength,hold)=match kind {
        1=>(0,0.83,0.033),
        2=>(0,1.34,0.057),
        3=>(1,-1.,0.042),
        4=>(0,0.48,0.018),
        5=>(2,0.,0.),
        _=>{events.fill(EMPTY);unsafe{HOLD=0.};return}
    };
    events[slot]=Contact{kind,age:-1.,origin:[x,y,z],strength};
    unsafe{HOLD=HOLD.max(hold)}
}

#[no_mangle]
pub extern "C" fn tempo(dt:f32)->f32 {
    let held=unsafe{HOLD.min(dt)};
    unsafe{HOLD-=held}
    dt-held*0.84
}

// A single kick and a small return, with no periodic shake.
#[no_mangle]
pub extern "C" fn feedback_tick(dt:f32,quiet:u32)->f32 {
    let mut kick=0.;
    for e in unsafe{&mut *(&raw mut CONTACTS)} {
        if e.kind==0 {continue}
        // Always show the initial spark, even on a long render frame.
        e.age=if e.age<0. {0.}else{e.age+dt};
        let t=e.age/0.19;
        if t<1. && quiet==0 {
            kick+=e.strength*(1.-t).powi(2)*(t*6.5+0.65).sin();
        }
        if e.age>0.48 {*e=EMPTY}
    }
    kick.clamp(-1.35,1.35)
}

#[no_mangle]
pub extern "C" fn recoil(remaining:f32)->f32 {
    let t=(1.-remaining/0.2).clamp(0.,1.);
    (1.-t).powi(2)*(t*6.9+0.42).sin()*1.38
}

#[no_mangle]
pub extern "C" fn feedback_frame(mut count:usize,yaw:f32,px:f32,py:f32,pz:f32,dash:f32,quiet:u32,
    tx:f32,ty:f32,tz:f32)->usize{
    let capacity=fx_capacity();
    if count>=capacity{return count}
    for e in unsafe{&*(&raw const CONTACTS)} {
        if e.kind==0 || e.kind==4 {continue} // projectiles already have their own burst
        let [x,y,z]=e.origin;
        let life=if e.kind==5 {
            if dash<=0. {continue}
            (1.-dash/0.26).clamp(0.,1.)
        } else {e.age.max(0.)/if e.kind==2 {0.36}else{0.29}};
        if life>=1. {continue}
        let [dx,dy,dz]=if e.kind==5 {[px-x,py-y,pz-z]}
            else if tx.is_finite() && ty.is_finite() && tz.is_finite() {[tx-x,ty-y,tz-z]}
            else {[0.;3]};
        count+=unsafe{paint_contact(fx_vertices().add(count*7),capacity-count,
            e.kind,life,yaw,x,y,z,dx,dy,dz,quiet)};
    }
    count
}
