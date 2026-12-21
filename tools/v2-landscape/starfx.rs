//! One triangle stream for trails, casting marks and fading impact petals.
//! Time and coordinates come from the duel, never from a frame counter.
use std::f32::consts::{PI, TAU};
use std::ops::{Add, Sub, Mul};

const LIMIT: usize = 16384;
static mut BUFFER: [[f32; 7]; LIMIT] = [[0.; 7]; LIMIT];
static mut POSE: [f32; 9] = [0.; 9];

#[no_mangle]
pub extern "C" fn fx_vertices() -> *mut f32 { (&raw mut BUFFER).cast() }
#[no_mangle]
pub extern "C" fn fx_capacity() -> usize { LIMIT }
#[no_mangle]
pub extern "C" fn fx_pose() -> *mut f32 { (&raw mut POSE).cast() }

#[derive(Clone, Copy)]
struct V(f32, f32, f32);
impl Add for V {
    type Output = Self;
    fn add(self, r: Self) -> Self { V(self.0+r.0, self.1+r.1, self.2+r.2) }
}
impl Sub for V {
    type Output = Self;
    fn sub(self, r: Self) -> Self { self + r * -1. }
}
impl Mul<f32> for V {
    type Output = Self;
    fn mul(self, s: f32) -> Self { V(self.0*s, self.1*s, self.2*s) }
}
const UP: V = V(0.,1.,0.);
const GOLD: V = V(1.,0.56,0.043);
const ICE: V = V(0.05,0.96,1.);
const PEARL: V = V(1.,1.,0.82);
const IRIS: V = V(0.32,0.083,1.);
const PINK: V = V(1.,0.43,0.96);

#[derive(Clone, Copy)]
struct Plane(V,V);
impl Plane {
    fn axis(self, a: f32) -> V { self.0*a.cos() + self.1*a.sin() }
}

struct Ink {
    count: usize,
    face: Plane,
    quiet: bool,
}
impl Ink {
    fn tri(&mut self, a: V, b: V, c: V, color: V, alpha: [f32;3]) {
        if self.count+3 > LIMIT { return }
        for (p,f) in [a,b,c].into_iter().zip(alpha) {
            // The renderer reads this fixed buffer only after star_frame returns.
            unsafe { BUFFER[self.count] = [p.0,p.1,p.2,color.0,color.1,color.2,f] }
            self.count += 1;
        }
    }
    fn band(&mut self, from: V, to: V, w: V, next: V, color: V, alpha: f32) {
        self.tri(from-w,from+w,to-next,color,[alpha;3]);
        self.tri(to-next,from+w,to+next,color,[alpha;3]);
    }
    fn halo(&mut self, o: V, r: f32, color: V, alpha: f32) {
        if self.quiet { return }
        let mut prev = o+self.face.0*r;
        for i in 1..=24 {
            let end = o+self.face.axis(i as f32*TAU/24.)*r;
            self.tri(o,prev,end,color,[alpha,0.,0.]);
            prev=end;
        }
    }
    fn star(&mut self, o: V, r: f32, color: V, alpha: f32) {
        let x=self.face.0*r;
        let y=self.face.1*(r*1.36);
        for (u,v) in [(x,y),(y,x*-1.),(x*-1.,y*-1.),(y*-1.,x)] {
            let mid=o+(u+v)*0.17;
            self.tri(o,mid,o+u,color,[alpha,alpha,alpha*0.45]);
            self.tri(o,mid,o+v,color,[alpha,alpha,alpha*0.45]);
        }
    }
    // Six open arcs, with a lozenge in each gap and two-tone petals inside.
    fn seal(&mut self, o: V, plane: Plane, r: f32, angle: f32, tint: V, alpha: f32) {
        for n in 0..6 {
            let a=angle+n as f32*TAU/6.;
            let ray=plane.axis(a)*r;
            let side=plane.axis(a+PI/2.)*r;
            for (size,w,color) in [(1.,0.014,tint),(0.90,0.008,PEARL)] {
                let mut prev=plane.axis(a+0.085)*r;
                for j in 1..=9 {
                    let d=plane.axis(a+0.085+(TAU/6.-0.17)*j as f32/9.)*r;
                    self.band(o+prev*size,o+d*size,prev*w,d*w,color,alpha);
                    prev=d;
                }
            }
            let base=o+ray*0.94;
            self.tri(base,o+ray*1.15,o+ray+side*0.058,GOLD,[alpha;3]);
            self.tri(base,o+ray*1.15,o+ray-side*0.058,PEARL,[alpha;3]);
            let root=o+ray*0.36;
            let tip=o+ray*0.84;
            for sign in [-1.,1.] {
                let middle=o+ray*0.62+side*(sign*0.13);
                self.tri(root,middle,tip,tint,[0.,alpha*0.44,alpha*0.1]);
                self.band(middle,tip,side*0.014,side*0.005,PEARL,alpha*0.86);
            }
        }
    }
    fn flight(&mut self, start: V, end: V, f: f32, magic: bool) {
        let (tint,rim)=if magic {(IRIS,PINK)} else {(ICE,GOLD)};
        let side=self.face.0;
        let bend=if magic {side*0.98+UP*0.63} else {side*(-0.42)+UP*0.44};
        let point=|u:f32| start+(end-start)*u+bend*(4.*u*(1.-u));
        let head=point(f);
        let look=point(f+0.012);
        let scale=if magic {0.62+0.38*(PI*f).sin()} else {1.};
        let spin=if self.quiet {0.} else {f*4.6};
        let recoil=if self.quiet {0.} else {(TAU*f).sin()*(1.-f).powi(2)*0.22};
        unsafe { POSE=[head.0,head.1,head.2,look.0,look.1,look.2,spin,scale,recoil] }
        let phase=if self.quiet {0.} else {f};
        let radius=if magic {0.77} else {0.45};
        self.halo(start,radius*1.34,tint,0.66*(1.-f));
        if magic && !self.quiet {
            self.seal(start+side*0.27,self.face,0.47+f*0.34,0.26+phase*0.61,PINK,1.-f*f);
        }
        // The tapered tail is sampled along the same curve as the jewel.
        let step=f.min(0.78)/32.;
        let width=if magic {0.135} else {0.074};
        for k in 0..4 {
            if k>1 && self.quiet { break }
            let mut last=head;
            let mut edge=side*0.;
            for i in 0..=32 {
                let u=i as f32/32.;
                let angle=phase*4.8-u*9.4+if k==2 {PI} else {0.};
                let axis=self.face.axis(angle);
                let mut p=point(f-step*i as f32);
                let (w,color,alpha)=match k {
                    0 => (side*(width*1.95),tint,0.72),
                    1 => (side*(width*0.48),PEARL,0.94),
                    _ => {
                        p=p+axis*(width*2.65*(u*PI).sin());
                        (axis*(width*0.26),if k==2 {rim} else {PEARL},0.96)
                    }
                };
                let next=w*(1.-u);
                if i>0 { self.band(last,p,edge,next,color,alpha*(1.-u*u)); }
                if k>1 && i%7==3 {
                    self.star(p+axis*0.094,width*0.92,PEARL,1.-u);
                }
                last=p;
                edge=next;
            }
        }
        self.halo(head,radius*1.27,tint,0.78);
        self.halo(head,radius*0.76,rim,0.58);
        self.star(head,radius,PEARL,0.96);
        if magic {
            for i in 0..6 {
                let a=i as f32*TAU/6.+spin*0.48;
                let o=head+self.face.axis(a)*(0.68*scale);
                self.star(o,if i%2==0 {0.146} else {0.081},PEARL,0.97);
            }
        }
    }
    // Fragments start at the rim of Lumira's ward, outside her opaque body.
    fn shatter(&mut self, center: V, spread: f32, u: f32) {
        for j in 0..18 {
            let i=j as f32;
            let a=i*TAU/18.+0.08;
            let dir=self.face.axis(a);
            let tangent=self.face.axis(a+PI/2.);
            let p=center+dir*(1.81+spread*(0.9+0.44*(i*4.3).sin()))-UP*(u*u*0.75);
            let axis=self.face.axis(a+u*(i*7.2).cos()*3.);
            let h=(0.23+0.086*(i*1.7).sin())*(1.-u);
            let tip=p+axis*h;
            let base=p-axis*(h*0.8);
            let left=p+tangent*(h*0.39);
            let right=p-tangent*(h*0.39);
            let alpha=1.-u;
            self.halo(p,h*2.3,IRIS,alpha*0.74);
            self.tri(tip,left,base,if j%2==0 {ICE} else {PINK},[alpha;3]);
            self.tri(tip,right,base,PEARL,[alpha,alpha,0.3*alpha]);
            self.band(left,tip,tangent*0.018,tangent*0.009,PEARL,alpha);
            self.star(tip,h*0.64,PEARL,alpha);
        }
    }
    fn burst(&mut self, o: V, floor: f32, age: f32, hit: u32) {
        let magic=hit>=2;
        let u=age / if magic {0.72} else {0.39};
        if !(0.0..1.).contains(&u) { return }
        let alpha=1.-u*u;
        let spread=1.-(1.-u).powi(3);
        let (color,rim,size)=if magic {(IRIS,PINK,1.96)} else {(ICE,GOLD,1.21)};
        let r=size*(0.51+0.57*spread);
        let g=V(o.0,floor+0.09,o.2);
        if magic {
            let angle=if self.quiet {0.} else {0.46*spread};
            self.seal(g,Plane(V(1.,0.,0.),V(0.,0.,1.)),r*1.64,angle,IRIS,alpha);
        }
        if self.quiet { self.star(o,r*0.65,rim,alpha); return }
        if hit==3 { self.shatter(o,spread,u); }
        self.halo(o,size*1.09,color,(1.-spread)*0.83);
        self.star(o,size*(1.-spread),PEARL,1.-spread);
        let count=if magic {24} else {14};
        for j in 0..count {
            let i=j as f32;
            let a=i*TAU/count as f32+0.12;
            let d=self.face.axis(a);
            let side=self.face.axis(a+PI/2.);
            let length=r*(1.+0.23*(i*3.71).sin());
            let p=o+d*length-UP*(u*u*0.48);
            let tail=p-d*(size*(0.45-0.4*u));
            let width=side*(size*0.049*(1.-u));
            self.tri(tail,p+width,p+d*0.21,color,[0.,alpha,alpha*0.46]);
            self.tri(tail,p-width,p+d*0.21,rim,[0.,alpha,alpha*0.64]);
            if j%2==0 {
                self.halo(p,0.29,rim,alpha*0.67);
                self.star(p,0.21*(1.-u),PEARL,alpha);
            }
            if magic {
                let mote=g+V(a.cos(),0.,a.sin())*(r*1.52)+UP*(0.16+u*(1.9+(i*7.).sin()));
                self.star(mote,0.105,if j%2==0 {PINK} else {PEARL},alpha);
            }
        }
    }
}

// Sample the rendered hand socket after IK. A new swing always begins
// with an empty trail, even if the previous one ended between frames.
#[derive(Clone,Copy)]
struct Edge { root: V, tip: V, progress:f32 }
impl Edge {
    // Interpolate direction on a sphere to keep wide arcs round at low FPS.
    fn between(self, other:Edge, u:f32)->Edge {
        let root=self.root+(other.root-self.root)*u;
        let axis=self.tip-self.root;
        let d=axis+(other.tip-other.root-axis)*u;
        let sq=|v:V| v.0*v.0+v.1*v.1+v.2*v.2;
        let tip=root+d*(sq(axis)/sq(d).max(0.00001)).sqrt();
        Edge{root,tip,progress:self.progress+u*(other.progress-self.progress)}
    }
}
const EMPTY:Edge=Edge{root:V(0.,0.,0.),tip:V(0.,0.,0.),progress:-1.};
static mut EDGES:[Edge;24]=[EMPTY;24];
#[no_mangle]
pub extern "C" fn sweep(count:usize,progress:f32,x:f32,y:f32,z:f32,
    tx:f32,ty:f32,tz:f32,quiet:u32)->usize {
    let history=unsafe { &mut *(&raw mut EDGES) };
    if progress<=history[0].progress || progress<0.12 { history.fill(EMPTY); }
    let root=V(x,y,z);
    let tip=V(tx,ty,tz);
    history.rotate_right(1);
    history[0]=Edge{root,tip,progress};
    if !(0.16..0.86).contains(&progress) {return count}
    let mut ink=Ink{count,face:Plane(V(1.,0.,0.),UP),quiet:quiet!=0};
    let fade=((0.86-progress)*5.).clamp(0.,1.)*if ink.quiet {0.36} else {1.};
    for pair in history.windows(2) {
        let [a,b]=[pair[0],pair[1]];
        if b.progress<0.1 || progress-a.progress>0.34 {break}
        let alpha=|p:f32| fade*(1.-(progress-p)/0.34).max(0.).powi(2);
        let mut prev=a;
        let steps=((a.progress-b.progress)*64.).ceil().clamp(1.,16.) as usize;
        for i in 1..=steps {
            let next=a.between(b,i as f32/steps as f32);
            let l=alpha(prev.progress);
            let r=alpha(next.progress);
            let aa=prev.root+(prev.tip-prev.root)*0.40;
            let bb=next.root+(next.tip-next.root)*0.40;
            ink.tri(prev.tip,next.tip,aa,ICE,[l*0.76,r*0.76,0.]);
            ink.tri(aa,bb,next.tip,ICE,[0.,0.,r*0.76]);
            ink.band(prev.tip,next.tip,(prev.tip-prev.root)*(0.021*l),(next.tip-next.root)*(0.021*r),PEARL,l);
            prev=next;
        }
    }
    ink.count
}

// Kinds: 0 idle, 1 star arrow, 2 crystal bloom, 3 ward break (impact only).
#[no_mangle]
pub extern "C" fn star_frame(kind: u32, f: f32, x: f32, y: f32, z: f32,
    tx: f32, ty: f32, tz: f32, hit: u32, age: f32,
    ix: f32, iy: f32, iz: f32, floor: f32, yaw: f32, quiet: u32) -> usize {
    let face=Plane(V(yaw.cos(),0.,-yaw.sin()),UP);
    let mut ink=Ink { count:0, face, quiet:quiet!=0 };
    if hit!=0 { ink.burst(V(ix,iy,iz),floor,age,hit); }
    if kind!=0 { ink.flight(V(x,y,z),V(tx,ty,tz),f.clamp(0.,1.),kind==2); }
    ink.count
}
