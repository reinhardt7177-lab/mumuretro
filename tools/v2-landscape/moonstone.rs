//! The navigator's luminous moonstone. Local origin is the existing palm socket.
//! Colours are scene-linear, with a bright vein and two wing-shaped ornaments.
use crate::scenery::Batch;
type Colour = [f32;3];
const GOLD: Colour = [1.,0.49,0.043];
const GLOW: Colour = [0.77,1.15,1.35];
const BLUE: Colour = [0.015,0.235,0.64];
const CYAN: Colour = [0.034,0.91,1.17];
const INDIGO: Colour = [0.028,0.047,0.22];

fn gem(out:&mut Batch,x:f32,z:f32,width:f32,height:f32,depth:f32,c:Colour) {
    let rim=[[x-width,0.,z],[x,0.,z+height],[x+width,0.,z],[x,0.,z-height]];
    for side in [-1.,1.] {
        for i in 0..4 {
            let k=[1.,0.8,0.51,0.67][i];
            out.tri(rim[i],rim[(i+1)%4],[x,depth*side,z],c.map(|v| v*k));
        }
    }
}

pub fn ornament(out:&mut Batch) {
    gem(out,0.,0.,0.024,0.258,0.023,INDIGO);
    gem(out,0.,-0.18,0.078,0.11,0.071,GOLD);
    gem(out,0.,-0.18,0.059,0.087,0.1,CYAN);
    let rings=[(0.16,0.043),(0.37,0.134),(0.46,0.106),(1.15,0.072),(1.48,0.)];
    for face in [-1.,1.] {
        for half in [-1.,1.] {
            for pair in rings.windows(2) {
                let vertex=|row: (f32,f32),u:f32| {
                    let (z,w)=row;
                    [half*w*u,face*w*0.56*(1.-u),z]
                };
                for (u,v,col) in [(0.,0.11,GLOW),(0.11,0.39,CYAN),(0.39,0.78,BLUE),(0.78,1.,GLOW)] {
                    let a=vertex(pair[0],u);
                    let b=vertex(pair[1],u);
                    let c=vertex(pair[0],v);
                    let d=vertex(pair[1],v);
                    if pair[0].1>0. {out.tri(a,b,c,col)}
                    if pair[1].1>0. {out.tri(c,b,d,col)}
                }
            }
            let point=|x:f32,y:f32,z:f32|[x*half,y*face,z];
            let root=point(0.,0.064,0.21);
            let tip=point(0.325,0.,0.389);
            let fold=point(0.18,0.057,0.216);
            for (a,b,c,col) in [(root,point(0.075,0.,0.117),fold,GOLD),
                (fold,point(0.075,0.,0.117),point(0.25,0.,0.19),GOLD),
                (root,fold,point(0.131,0.,0.29),INDIGO),
                (fold,tip,point(0.131,0.,0.29),CYAN),
                (fold,tip,point(0.25,0.,0.19),GOLD)] {
                out.tri(a,b,c,col);
            }
        }
    }
    gem(out,0.,0.217,0.147,0.182,0.108,GOLD);
    gem(out,0.,0.217,0.103,0.131,0.149,INDIGO);
    gem(out,0.,0.217,0.067,0.096,0.213,CYAN);
}
