// Area-weighted vertex normals for the animated scarf's packed XYZ buffers.
// Reuse the GPU attribute's array for both accumulation and output.
export function clothNormals(p,index,n){
 n.fill(0);
 for(let i=0;i<index.length;i+=3){
   const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
   const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
   const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
   n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
   n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
   n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
 }
 for(let i=0;i<n.length;i+=3){
   const x=n[i],y=n[i+1],z=n[i+2];
   const scale=1/(Math.sqrt(x*x+y*y+z*z)||1);
   n[i]=x*scale;n[i+1]=y*scale;n[i+2]=z*scale;
 }
}
