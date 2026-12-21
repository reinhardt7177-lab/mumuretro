//! Instance commands for the shared village palette. Positions for the
//! verge are relative to the existing walkable ground at each (x,z).
use crate::scenery::Batch;
const STONE:f32=0.;
const STEM:f32=1.;
const FLOWER:f32=2.;
const BED:f32=3.;
const FIR:f32=4.;

fn place(out:&mut Batch, kind:f32, color:u32, pos:[f32;3], scale:[f32;3], turn:f32) {
    out.vertex([kind,color as f32,turn],pos);
    out.vertex(scale,[0.;3]);
}

pub fn verge(out:&mut Batch) {
    let colors=[0x6445bf,0x966ae3,0xff792f,0xffc724,0xfe6b3b];
    for i in 0..111 {
        let z=48.42+out.rand()*4.13;
        let x=if i%2==0 {-1.} else {1.}*(2.12+out.rand()*3.35);
        let h=0.24+out.rand()*0.49;
        if (x-1.15*((z-49.)*0.17).sin()).abs()<1.94 {continue}
        if i%6==0 {
            let w=0.37+out.rand()*0.82;
            let rot=out.rand()*4.;
            place(out,STONE,if i%3==0 {0xe9c891} else {0xac9978},[x,-0.07,z],[w,w*0.52,w*0.9],rot);
        } else {
            place(out,STEM,0x5a8619,[x,0.39*h,z],[0.043,1.28*h,0.04],0.);
            for j in 0..5 {
                let k=j as f32;
                let w=0.139-k*0.012;
                let p=[x+0.043*(2.4*k).sin(),h*(0.47+0.119*k),z+0.034*(2.4*k).cos()];
                place(out,FLOWER,if j==4 {0xffe3ac} else {colors[i%5]},p,[w,0.118,w],0.);
            }
        }
    }
}

pub fn moraine(out:&mut Batch) {
    for i in 0..102 {
        let x=-32.-out.rand()*21.;
        let z=-9.-out.rand()*17.;
        let w=1.2+out.rand()*5.;
        let h=(0.24+out.rand()*0.8)*8f32.min((-x-30.)*0.65).min((-z-7.)*0.56);
        let rot=out.rand()*5.;
        place(out,BED,if i%2==0 {0x596775} else {0x857b72},[x,h*0.38,z],[w,h*1.2,w*0.85],rot);
        place(out,STONE,if i%3==0 {0x92b64b} else {0x799f3e},[x,h*0.94,z],[w*0.77,w*0.27,w*0.78],rot);
        if h>2. {
            let size=w*(0.48+out.rand()*0.46);
            for (j,tint) in [0x194b49,0x236556,0x548342].iter().enumerate(){
                let r=size*(0.63-0.13*j as f32);
                place(out,FIR,*tint,[x,h+size*(0.22+0.24*j as f32),z],[r,size*0.67,r],0.);
            }
        }
    }
}
