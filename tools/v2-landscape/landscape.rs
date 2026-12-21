// One scratch allocation. The JS renderer copies each tree before generating the next one.
const N:usize=256;
mod highlands;
mod scenery;
mod starfx;
mod motion;
mod response;
mod patterns;
mod hands;
mod moonstone;
mod banks;
static mut ATLAS:[u8;N*N*4]=[0;N*N*4];
static mut TREE:[f32;12288*7]=[0.;12288*7];
extern "C" {fn grove(out:*mut f32,species:u32,detail:u32,seed:u32)->u32;}
extern "C" {fn silk(out:*mut f32,t:f32,lift:f32,turn:f32,gust:f32);}
static mut CLOTH:[f32;2*19*5*3]=[0.;2*19*5*3];
#[no_mangle]
pub extern "C" fn scarf(t:f32,lift:f32,turn:f32,gust:f32)->*mut f32 {
    let ptr=(&raw mut CLOTH).cast::<f32>();
    unsafe{silk(ptr,t,lift.clamp(0.,1.),turn.clamp(-0.8,0.8),gust.clamp(0.,1.))}
    ptr
}
#[no_mangle]
pub extern "C" fn wave(x:f32)->f32{x.sin()}
#[no_mangle]
pub extern "C" fn branches()->*mut f32{(&raw mut TREE).cast()}
#[no_mangle]
pub extern "C" fn tree(species:u32,detail:u32,seed:u32)->u32{
    if species>2 || detail>1{return 0}
    unsafe{grove(branches(),species,detail,seed)}
}
fn hash(x:i32,y:i32)->f32{
    let v=(x as u32).wrapping_mul(0x51c23435)^(y as u32).wrapping_mul(0x53ca7631);
    let v=(v^(v>>16)).wrapping_mul(0x7feb352d);
    let v=(v^(v>>15)).wrapping_mul(0x846ca68b);
    (v^(v>>16)) as f32 / u32::MAX as f32
}
fn curve(t:f32)->f32{t*t*(3.-2.*t)}
// Tile a crossed wave field. The GPU samples it at two drifting scales.
// Store signed slopes in RG, thin light bands in B and swell height in A.
static mut LAKE:[u8;N*N*4]=[0;N*N*4];
#[no_mangle]
pub extern "C" fn ripples()->*mut u8{
    let ptr=(&raw mut LAKE).cast::<u8>();
    for y in 0..N {for x in 0..N {
        let (u,v)=(x as f32/N as f32,y as f32/N as f32);
        let (mut dx,mut dy,mut h)=(0.,0.,0.);
        for (a,b,amp,phase) in [(2.,5.,0.39,0.),(-4.,7.,0.26,1.4),
             (7.,3.,0.18,2.2),(3.,-15.,0.09,3.8),(-9.,17.,0.08,5.3)]{
            let (s,c)=(std::f32::consts::TAU*(a*u+b*v)+phase).sin_cos();
            h+=s*amp; dx+=c*amp*a;dy+=c*amp*b;
        }
        let line=(1.-(h+0.1).abs()).max(0.).powi(12);
        let values=[0.5+dx*0.13,0.5+dy*0.079,line,0.5+h*0.5];
        for (i,c) in values.into_iter().enumerate(){
            unsafe{*ptr.add((y*N+x)*4+i)=(c*255.) as u8}
        }
    }}
    ptr
}
fn mix(a:f32,b:f32,t:f32)->f32{a+(b-a)*t}
fn noise(x:f32,y:f32,n:i32)->f32{
    let (x,y)=(x*n as f32,y*n as f32);
    let (i,j)=(x.floor() as i32,y.floor() as i32);
    let (u,v)=(curve(x-i as f32),curve(y-j as f32));
    let h=|a:i32,b:i32|hash(a.rem_euclid(n),b.rem_euclid(n));
    mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)
}
// Wrap both axes at each frequency. The four channels carry ice, stone,
// meadow and crystalline flecks. Values are linear, not sRGB.
#[no_mangle]
pub extern "C" fn surface()->*mut u8{
    let ptr=(&raw mut ATLAS).cast::<u8>();
    for y in 0..N {for x in 0..N {
        let (u,v)=(x as f32/N as f32,y as f32/N as f32);
        let a=noise(u,v,4);
        let b=noise(u+0.07*a,v,12);
        let c=noise(u,v,40);
        let d=noise(u,v,96);
        let grit=hash(x as i32,y as i32);
        let f=0.48*a+0.31*b+0.15*c+0.06*d;
        let vein=(1.-(f*2.-1.).abs()).powi(13);
        let strata=(6.2831853*(v*8.+a+b*0.47+c*0.08)).sin();
        let values=[
            0.55*f+0.21*c+0.12*grit+0.17*vein,
            0.62*f+0.12*strata+0.22*d+0.12*grit,
            0.33*f+0.33*c+0.26*d+0.08*grit,
            (grit*22.-20.7).max(0.)*b,
        ];
        for (channel,value) in values.into_iter().enumerate(){
            unsafe{*ptr.add((y*N+x)*4+channel)=(value*255.) as u8}
        }
    }}
    ptr
}
