//! Fixed, separate streams per wrist. Only rebuild a glove while its gesture changes.
const VERTICES: usize = 1200;
const INDICES: usize = VERTICES * 6;
// Five curls, spread, compass glow, thumb opposition.
type Pose = [f32;8];
const REST: Pose = [0.16,0.21,0.26,0.32,0.22,0.23,0.,0.];
struct Hand {
    vertices: [[f32;9];VERTICES],
    indices: [u16;INDICES],
    pose: Pose,
    count: usize,
    revision: u32,
}
extern "C" {
    fn glove_mesh(dst:*mut f32, indices:*mut u16, side:u32, pose:*const f32)->usize;
}
impl Hand {
    const NEW:Self=Self{vertices:[[0.;9];VERTICES],indices:[0;INDICES],pose:REST,count:0,revision:0};
    fn animate(&mut self, side:u32, target:Pose, dt:f32, reset:bool) {
        if dt==0. && !reset && self.count!=0 {return}
        let mut changed=self.count==0;
        for (j,(value,goal)) in self.pose.iter_mut().zip(target).enumerate() {
            let rate=[46.,42.,38.,34.,37.,32.,34.,41.][j];
            let next=if reset || (*value-goal).abs()<0.001 {goal}
                else {goal+(*value-goal)*(-dt*rate).exp()};
            changed |= next!=*value;
            *value=next;
        }
        if !changed {return}
        let index=if self.count==0 {self.indices.as_mut_ptr()} else {std::ptr::null_mut()};
        self.count=unsafe {glove_mesh(self.vertices.as_mut_ptr().cast(),index,side,self.pose.as_ptr())};
        self.revision=self.revision.wrapping_add(1);
    }
}
static mut HANDS:[Hand;2]=[Hand::NEW,Hand::NEW];

// Project the requested wrist direction onto a cone around the forearm.
// Work in glove space, preserving the roll from the gesture. Return the
// shortest correction as XYZW, shared by the wrist and its attachment.
static mut CORRECTION:[f32;4]=[0.,0.,0.,1.];
#[no_mangle]
pub extern "C" fn wrist(x:f32,y:f32,z:f32,hold:f32)->*mut f32 {
    let r=x.hypot(y);
    let limit=0.56+0.36*hold.clamp(0.,1.);
    let over=r.atan2(z)-limit;
    let q=if over<=0. { [0.,0.,0.,1.] } else {
        let (s,c)=(over*0.5).sin_cos();
        if r<0.00001 { [s,0.,0.,c] } else { [-y*s/r,x*s/r,0.,c] }
    };
    unsafe { CORRECTION=q; }
    (&raw mut CORRECTION).cast()
}

#[no_mangle]
pub extern "C" fn glove_vertices(side:usize)->*mut f32 {
    unsafe { (&raw mut HANDS[side.min(1)].vertices).cast() }
}
#[no_mangle]
pub extern "C" fn glove_indices(side:usize)->*mut u16 {
    unsafe { (&raw mut HANDS[side.min(1)].indices).cast() }
}
#[no_mangle]
pub extern "C" fn glove_count(side:usize)->usize {unsafe {HANDS[side.min(1)].count}}
#[no_mangle]
pub extern "C" fn glove_revision(side:usize)->u32 {unsafe {HANDS[side.min(1)].revision}}
#[no_mangle]
pub extern "C" fn glove_capacity()->usize {VERTICES}

pub fn update(mode:u32, dt:f32, load:f32, release:f32, evade:f32, swing:f32, stroke:f32,
              (style,amount,transition):(u32,f32,f32)){
    let mut right=REST;
    let mut left=REST;
    match mode {
        1=>{
            right=[0.92,0.98,1.,1.,0.99,0.,0.,0.];
            let c=0.18+0.23*swing;
            left=[c,c+0.08,c+0.12,c+0.18,0.33,0.27,0.,0.];
        }
        2=>{
            left=[0.88,0.98,1.,1.,0.96,0.,0.,0.];
            right=[0.21+0.69*load,0.25+0.65*load,0.43+0.25*load,0.58,0.36+0.53*load,0.17,0.,0.];
            for digit in &mut right[..4] { *digit*=1.-0.86*release; }
            right[5]+=0.46*release;
        }
        3=>{
            let fold=load*(1.-release);
            right=[0.13+0.56*fold,0.17+0.6*fold,0.23+0.57*fold,0.29+0.52*fold,
                   0.23+0.42*fold,0.41+0.59*release,release,0.];
            left=[0.19,0.25,0.29,0.35,0.22,0.33+0.6*release,release*0.44,0.];
            for digit in &mut right[..5] { *digit*=1.-0.94*release; }
        }
        4=>{
            right=[0.09+0.06*stroke,0.1,0.12,0.16,0.14,0.14,0.,0.];
            left=right;
        }
        _=>{}
    }
    // Input for one motion sample only. Never share mutable hand state
    // with a different move, a paused photo or a second pilot instance.
    let intent = if amount.is_finite() {amount.clamp(0.,1.)} else {0.};
    let follow = if transition.is_finite() {transition.clamp(0.,1.)} else {0.};
    if mode==1 && style==1 && swing==0. {
        // The trigger finger slides towards the stock on recoil. The
        // three gripping fingers and the saddle of the thumb stay put.
        let pull=intent*(1.-follow);
        right=[0.54+0.26*pull-0.17*follow,0.97,0.92,0.69,0.88,0.087,0.,1.];
        // Open the cradle as the cylinder turns, then take its weight again.
        left=[0.43-0.23*follow,0.53-0.31*follow,0.57-0.24*follow,
              0.63-0.18*follow,0.43-0.11*follow,0.18+0.39*follow,0.,0.];
    } else if mode==1 && style==3 {
        // Keep the short fifth finger on the near face of the wrapped hilt.
        right=[0.925,0.975,0.945,0.73,0.99,0.,0.,1.];
    } else if mode==3 && style==2 {
        // Gather a bud between the hands. The fingertips curl in sequence
        // and then the casting hand fans open, palm out, ahead of the wrist.
        let p=intent;
        let cup=(1.-follow)*p;
        let reach=1.-0.89*follow;
        right=[0.15*reach+0.31*cup,0.19*reach+0.27*cup,
               0.24*reach+0.31*cup,0.3*reach+0.33*cup,
               0.19*reach+0.24*cup,0.47-0.27*cup+0.5*follow,0.61*cup+follow,0.];
        left=[0.19+0.19*cup,0.24+0.28*cup,0.31+0.32*cup,0.35+0.37*cup,
              0.29+0.19*cup,0.32+0.26*follow,0.34*cup+0.51*follow,0.];
    }
    if evade>0. {
        for digit in &mut right[..5] { *digit=(*digit).max(0.62*evade); }
        for digit in &mut left[..5] { *digit=(*digit).max(0.62*evade); }
    }
    unsafe {
        HANDS[0].animate(0,right,dt,mode==5);
        HANDS[1].animate(1,left,dt,mode==5);
    }
}
