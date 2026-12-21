//! Four encounter slots in the same world as the navigator. The telegraph
//! and the hit test both read the geometry locked at the start of a cast.
use crate::starfx::{fx_capacity,fx_vertices};
use std::f32::consts::PI;

#[repr(C)]
#[derive(Clone,Copy,Default)]
struct Plan {
    kind:f32, seconds:f32, split:f32, x:f32, z:f32, inner:f32, radius:f32,
    length:f32, dx:f32, dz:f32, from_x:f32, from_z:f32,
}
const ZERO:Plan=Plan{kind:0.,seconds:0.,split:0.,x:0.,z:0.,inner:0.,radius:0.,
    length:0.,dx:0.,dz:0.,from_x:0.,from_z:0.};
static mut CAST:[Plan;4]=[ZERO;4];
static mut POSE:[f32;6]=[0.;6];
extern "C" {
    fn draw_pattern(dst:*mut f32,room:usize,p:*const Plan,pose:*const f32,
        impact:f32,second:u32,y:f32,yaw:f32,quiet:u32)->usize;
}

#[no_mangle]
pub extern "C" fn pattern_plan(id:usize,turn:u32,hp:u32,flags:u32,
    x:f32,z:f32,px:f32,pz:f32)->*const f32{
    if id>=4{return std::ptr::null()}
    let dx=px-x;
    let dz=pz-z;
    let d=dx.hypot(dz);
    let (dx,dz)=if d>0.0001 {(dx/d,dz/d)}else{(0.,1.)};
    let mut p=Plan{from_x:x,from_z:z,x,z,dx,dz,..ZERO};
    let enraged=hp<9;
    let phase2=flags&1!=0;
    // 1 seed, 2 ripple, 3 frost lane, 4 slam, 5 falling star,
    // 6 twin light rails, 7 double bloom, 8 hoarfrost ring.
    let (kind,seconds,radius)=match id {
        0 if turn%3==0=>(4,1.17,2.92),
        0=>{p.x=px;p.z=pz;(1,0.94,1.47)},
        1 if turn%2==1=>{p.inner=1.32;(2,1.14,3.48)},
        1=>{p.x=px;p.z=pz;(1,0.82,1.63)},
        2=>match turn%3 {
            1=>{p.length=6.55;(3,if enraged{0.79}else{0.94},1.14)},
            2=>(4,if enraged{0.86}else{1.08},4.22),
            _=>{p.inner=2.12;(8,if enraged{0.98}else{1.24},5.42)}
        },
        _ if flags&2!=0=>{
            p.x=px;p.z=pz;p.inner=1.88;p.split=1.34;
            (7,2.96,5.18)
        },
        _ if flags&4!=0=>(4,1.35,5.15),
        _ if turn%2==0=>{p.length=15.;(6,if phase2{1.06}else{1.26},1.36)},
        _=>{p.x=px;p.z=pz;(5,if phase2{1.05}else{1.35},if phase2{2.85}else{2.2})},
    };
    p.kind=kind as f32;p.seconds=seconds;p.radius=radius;
    unsafe{CAST[id]=p;(&raw const CAST[id]).cast()}
}
fn current(id:usize,second:u32)->Plan{
    let mut p=if id<4 {unsafe{CAST[id]}}else{ZERO};
    if p.kind==7. && second!=0 {p.inner=0.;p.radius=2.82;}
    p
}
#[no_mangle]
pub extern "C" fn pattern_hit(id:usize,second:u32,x:f32,z:f32)->u32{
    let p=current(id,second);
    let (x,z)=(x-p.x,z-p.z);
    let hit=if p.length>0. {
        let along=x*p.dx+z*p.dz;
        along>=0. && along<=p.length && (x*p.dz-z*p.dx).abs()<p.radius
    }else{
        let d2=x*x+z*z;
        d2>=p.inner*p.inner && d2<p.radius*p.radius
    };
    hit as u32
}
fn smooth(t:f32)->f32{
    let u=t.clamp(0.,1.);
    u*u*(3.-2.*u)
}
#[no_mangle]
pub extern "C" fn pattern_pose(id:usize,remaining:f32,impact:f32,second:u32)->*const f32{
    let p=current(id,second);
    let (length,end)=if second!=0 {(p.split,0.)}else{(p.seconds-p.split,p.split)};
    let t=if remaining>0. {1.-((remaining-end)/length.max(0.01)).clamp(0.,1.)}else{1.};
    let after=if remaining>0. {1.}else{smooth(impact/0.66)};
    let ultimate=p.kind==7.;
    let open=if !ultimate {0.}else if second==0 {smooth(t/0.82)}
        else {1.-smooth((t-0.62)/0.38)};
    let rise=if ultimate {1.31*open+0.33*after}else{0.};
    let power=if ultimate {after*(0.32+0.68*open)}else{0.};
    let spring=match p.kind as u32 {
        3|6=>0.74*smooth((t-0.77)/0.23)*after,
        1|4=>0.31*(PI*smooth((t-0.45)/0.55)).sin(),
        _=>0.
    };
    unsafe{
        POSE=[t,rise,open,power,spring,after];
        (&raw const POSE).cast()
    }
}
#[no_mangle]
pub extern "C" fn pattern_frame(count:usize,id:usize,remaining:f32,impact:f32,
    second:u32,y:f32,yaw:f32,quiet:u32)->usize{
    let p=current(id,second);
    if count>=fx_capacity() || p.kind==0. || (remaining<=0. && impact<=0.) {return count}
    let pose=pattern_pose(id,remaining,impact,second);
    let age=if remaining>0. {-1.}else{1.-(impact/0.66).clamp(0.,1.)};
    count+unsafe{draw_pattern(fx_vertices().add(count*7),fx_capacity()-count,&p,pose,age,second,y,yaw,quiet)}
}
