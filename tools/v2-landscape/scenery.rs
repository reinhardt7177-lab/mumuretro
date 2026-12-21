//! Native meshes use six floats per vertex: XYZ and either linear RGB or UV0.
use crate::highlands::ridge;
use std::f32::consts::TAU;
extern "C" {
    fn constellation_mesh(out: *mut f32, capacity:u32, id:u32)->u32;
}
type Point = [f32; 3];
pub const LIMIT: usize = 98304;
static mut MESH: [[f32; 6]; LIMIT] = [[0.; 6]; LIMIT];
static mut CAMERA: [f32; 4] = [0.; 4];
static mut QUADS: [u16; 320*72*6] = [0; 320*72*6];

#[no_mangle]
pub extern "C" fn grid(cols: usize, rows: usize) -> *mut u16 {
    if cols > 320 || rows > 72 || cols == 0 || rows == 0 {return std::ptr::null_mut()}
    let ptr = (&raw mut QUADS).cast::<u16>();
    for j in 0..rows {
        for i in 0..cols {
            let a = (j*(cols+1)+i) as u16;
            let b = a+cols as u16+1;
            let quad = [a,a+1,b,b,a+1,b+1];
            unsafe {ptr.add(6*(j*cols+i)).copy_from_nonoverlapping(quad.as_ptr(),6)}
        }
    }
    ptr
}

fn ramp(a: f32,b: f32,x: f32)->f32 {
    crate::curve(((x-a)/(b-a)).clamp(0.,1.))
}

// Distance adjustment, look height, lateral framing and pitch in radians.
#[no_mangle]
pub extern "C" fn overlook(x:f32,z:f32,forward:f32,aspect:f32,field:f32,flight:f32)->*mut f32 {
    let hill=ramp(66.,54.,z)*ramp(39.,49.,z)*ramp(12.,4.,x.abs());
    let view=hill*field*ramp(0.64,0.99,forward);
    let offset=if aspect<0.8 {1.32} else {3.18};
    let out=[2.16*field-view*offset,1.52+hill*0.46+0.18*flight-0.39*field+0.17*view,
             view*1.44*ramp(0.69,1.61,aspect),flight*0.115-0.083*hill-0.061*view-0.13*ramp(73.,91.,z)];
    unsafe{ CAMERA=out; }
    (&raw mut CAMERA).cast()
}

pub struct Batch { pub count: usize, seed: u32 }
impl Batch {
    pub fn rand(&mut self)->f32 {
        self.seed=self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (self.seed>>8) as f32 / 16777216.
    }
    pub fn vertex(&mut self,p:Point,c:Point){
        if self.count>=LIMIT {return}
        unsafe { MESH[self.count]=[p[0],p[1],p[2],c[0],c[1],c[2]]; }
        self.count+=1;
    }
    pub fn tri(&mut self,a:Point,b:Point,c:Point,colour:Point){
        for p in [a,b,c] { self.vertex(p,colour); }
    }
    fn forest(&mut self){
        for layer in 1..=2 {
            let base=ridge(layer,276,34);
            let point=|i:usize| unsafe{ *base.cast::<Point>().add(i) };
            for j in 2..=34 { for i in 1..276 {
                let k=j*277+i;
                let [x,y,z]=point(k);
                if y<1.8 || (x+6.).abs()<13. {continue}
                let [_,y0,z0]=point(k-277);
                let [_,y1,z1]=point(k+if j==34 {0} else {277});
                if z0-z1 < 0.55*(y1-y0).abs() {continue}
                if self.rand()>0.32+(x*0.49+y*0.17).sin()*0.29 {continue}
                let h=0.81+self.rand().powi(2)*2.76;
                let v=self.rand();
                for tier in [0.,1.] { for side in 0..5 {
                    let a=TAU*side as f32/5.+v;
                    let r=h*(0.211-tier*0.063);
                    let edge=|angle:f32| [x+r*angle.cos(),y-0.16+tier*0.32*h,z+r*angle.sin()];
                    let shade=0.7+0.29*v+0.14*a.cos();
                    let tint=|c:Point| c.map(|x| x*shade);
                    self.vertex(edge(a),tint([0.021,0.1,0.093]));
                    self.vertex([x+0.04*h,y-0.16+(0.75+0.25*tier)*h,z],tint([0.115,0.307,0.171]));
                    self.vertex(edge(a+TAU/5.),tint([0.04,0.165,0.119]));
                }}
            }}
        }
    }
    fn arch(&mut self) {
        for i in 0..=62 {
            let u=i as f32/62.;
            let x=-27.+42.*u;
            let rise=(std::f32::consts::PI*u).sin().max(0.);
            let y=26.+15.2*rise.powf(0.58);
            let z=-67.+rise*3.;
            let tilt=(1.-2.*u)*1.03;
            let start=self.count;
            for k in 0..=14 {
                if k==14 {unsafe{MESH[self.count]=MESH[start]};self.count+=1;continue}
                let a=k as f32*TAU/14.;
                let s=0.81+0.35*self.rand();
                let d=2.54*s*a.cos();
                self.vertex([x-d*tilt.sin(),y+d*tilt.cos(),z+4.31*s*a.sin()],[0.;3]);
            }
        }
    }
    fn falls(&mut self) {
        for (x,w,z,reach) in FALLS {
            for j in 0..32 { for i in 0..34 {
                for (a,b) in [(0,0),(0,1),(1,0),(1,0),(0,1),(1,1)] {
                    let u=(i+a) as f32/34.;
                    let t=(j+b) as f32/32.;
                    let s=(u-0.5)*w;
                    let channel=(7.*s+x).sin()+0.47*(15.*s+t*6.).sin();
                    self.vertex([x+s*(1.-0.17*t+0.16*t.powi(5))+0.21*(12.*t+x).sin()*t,
                        35.39+0.13*channel-35.89*t*t,z+reach*t+0.43*channel+0.8*(s*0.86).sin()],
                        [u,1.-t,0.]);
                }
            }}
        }
    }
    fn mist(&mut self) {
        for [x,y,z,w,h,d] in [[-54.,18.,-46.,51.,8.,0.76],[45.,19.,-42.,60.,9.,0.79],
            [-14.,27.,-77.,53.,7.,0.68],[28.,32.,-78.,47.,6.,0.83],
            [-42.,7.,-23.,39.,6.,0.54],[16.,11.,-24.,21.,4.,0.53]] {
            self.vertex([x,y,z],[w,h,d]);
        }
        for _ in 0..20 {
            let p=[-6.+(self.rand()-0.5)*31.,6.+self.rand()*7.,-36.+self.rand()*7.];
            let size=[8.+self.rand()*14.,6.+11.*self.rand(),0.68];
            self.vertex(p,size);
        }
    }
    fn plumes(&mut self){
        for (x,w,z,reach) in FALLS {
            for _ in 0..if w>5. {80} else {21} {
                let p=[x+(self.rand()-0.5)*w,0.3,z+reach+1.+self.rand()];
                let launch=[self.rand(),1.2+self.rand()*1.41,1.+self.rand()*6.4];
                self.vertex(p,launch);
            }
        }
    }
}
const FALLS:[(f32,f32,f32,f32);4]=[(-12.6,9.9,-58.8,22.8),(-0.1,9.1,-59.1,23.9),
                                     (-18.8,1.32,-59.,24.9),(5.5,1.67,-58.5,24.4)];

// Embed GPU code in the existing module to avoid a request per shader.
macro_rules! shaders {
    ($($name:literal),*) => {
        concat!($( $name, "\n", include_str!(concat!("glsl/", $name, ".glsl")), "\0", )*)
    }
}
const SHADERS: &str = shaders!("weather","range.vert","range.frag","ice.vert","ice.frag",
    "light-position","light-paint","shaft.vert","shaft.frag","falls.vert","falls.frag",
    "mist.vert","mist.frag","spray.vert","spray.frag");
#[no_mangle]
pub extern "C" fn shaders()->*const u8 {SHADERS.as_ptr()}
#[no_mangle]
pub extern "C" fn shader_size()->usize {SHADERS.len()}

#[no_mangle]
pub extern "C" fn vertices()->*mut f32 {(&raw mut MESH).cast()}
#[no_mangle]
pub extern "C" fn scenery(id:u32)->usize {
    let mut batch=Batch{count:0,seed:3158};
    match id {
        0=>batch.forest(), 1=>batch.arch(), 2=>batch.falls(),
        3=>batch.mist(), 4=>batch.plumes(), 5=>crate::moonstone::ornament(&mut batch),
        6=>for [x,y,z,w,h,d] in [[-41.,32.,-23.,21.,71.,0.114],[-33.,31.,-22.,3.6,68.,0.104],
            [-28.,31.,-21.,7.,72.,0.093],[-18.,24.,-13.,13.,57.,0.083],
            [-25.,21.,6.,5.,56.,0.059],[17.,29.,-33.,20.,74.,0.068]] {
            batch.vertex([x,y,z],[w,h,d]);
        },
        7=>crate::banks::verge(&mut batch),
        8=>crate::banks::moraine(&mut batch),
        9..=11=>return unsafe {constellation_mesh(vertices(), LIMIT as u32, id) as usize},
        _=>return 0,
    }
    batch.count
}
