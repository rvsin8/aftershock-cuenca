// Draft geometry in a street's own frame. +u is to the viewer's right
// and +v goes into the building. Store the finished vertices in the city's
// frame so static views, collision baking and frustum tests all agree.
import * as T from 'three'
import {Batch} from './city.js'
import {sequence} from './walkmesh-craft.js'
import {packGeometry} from './cull-pack.js'

export const stone=0xd6bfa8,white=0xfffaf1,shell=0xf4e7ce,beige=0xd8ba96,ash=0x887671,
 shadow=0x573f39,wood=0x603b2e,oak=0x966047,slate=0x35343b,ink=0x1d2228,copper=0xa2664b,
 bronze=0x916137,gold=0xe0b269,jade=0x39706a,rust=0xb5593d,sienna=0xac6040,
 green=0x346654,maroon=0x722937,blue=0x285276,onyx=0x141920,pink=0xca795d,
 sides=[-1,1],tau=2*Math.PI
const {cos,sin,hypot,PI,abs}=Math
const span=([x,d,y],[u,v,z])=>hypot(x-u,d-v,y-z)
const full=[0,0,1,0,1,1,0,1]

export function artisan(name,materials,seed=1701){
 const r=sequence(seed),batches=new Map()
 const group=new T.Group()
 group.name='Plaza de San Francisco · '+name
 let at=([x,d,y])=>[x,y,-d]
 function transform(local,f){
   const old=at
   at=p=>old(local(p));f();at=old
 }
 function frame(x,d,a,b,f){
   const L=hypot(a,b),n=a/L,m=b/L
   transform(([u,v,y])=>[x+n*u-m*v,d+m*u+n*v,y],()=>f(L))
 }
 function edge([x,d],[X,D],f){frame(x,d,X-x,D-d,f)}
 function face(points,c,light=1,m='stone',uv){
   let batch=batches.get(m)
   if(!batch){batch=new Batch(materials[m]);batches.set(m,batch)}
   if(!uv&&batch.material.map){
     const u=r(),v=r(),f=m==='roof'?.27:m==='pavers'?.256:.82
     const w=span(points[0],points[1])*f,h=span(points[0],points.at(-1))*f
     uv=[u,v,u+w,v,u+w,v+h,u,v+h]
   }
   if(points.length===3&&uv?.length>6)uv=uv.slice(0,6)
   const gains=Array.isArray(light)?light:[light,light,light,light]
   batch.face(points.map(at),c,uv,gains)
 }
 function panel(x,d,y,w,h,c,light=1,art){
   const a=x-w/2,b=x+w/2
   const m=art==='glass'?'window':art?'atlas':'stone'
   face([[a,d,y],[b,d,y],[b,d,y+h],[a,d,y+h]],c,light,m,art==='glass'?full:materials.cells[art])
 }
 function flat(x,d,y,w,l,c,light=1,art){
   const a=x-w/2,b=x+w/2,p=d-l/2,q=d+l/2
   face([[a,p,y],[b,p,y],[b,q,y],[a,q,y]],c,light,art?'atlas':'stone',materials.cells[art])
 }
 // Omitting backs of flush mouldings saves several thousand hidden faces.
 function box(x,d,y,w,l,h,c,light=1,flush=false){
   const a=x-w/2,b=x+w/2,p=d-l/2,q=d+l/2
   const lo=[[a,p,y],[b,p,y],[b,q,y],[a,q,y]],hi=lo.map(([x,d])=>[x,d,y+h])
   const g=[light*.805,light*.805,light,light]
   for(let j=0;j<4;j++)if(!flush||j!==2){
     const i=(j+1)%4
     face([lo[j],lo[i],hi[i],hi[j]],c,g)
   }
   face(hi,c,light)
   face(lo,c,light*.588)
 }
 function trim(x,d,y,w,l,h,c,light=1){box(x,d+l/2,y,w,l,h,c,light,true)}
 function contact(x,d,y,w,l,a=1){
   const i=x-w/2,j=x+w/2,b=d-l/2,t=d+l/2
   face([[i,b,y],[j,b,y],[j,t,y],[i,t,y]],0xffffff,a,'ao',full)
 }
 // A continuous contour, turned about its vertical axis. Each [height,
 // radius,colour] colours the segment ending there. Radius 0 closes a cap.
 function turn(x,d,y,rows,n=10,start=0,finish=tau){
   const v=(i,k)=>[x+rows[k][1]*cos(start+(finish-start)*i/n),
     d+rows[k][1]*sin(start+(finish-start)*i/n),y+rows[k][0]]
   let prev=Array.from({length:n+1},(_,i)=>v(i,0))
   for(let k=1;k<rows.length;k++){
     const next=Array.from({length:n+1},(_,i)=>v(i,k))
     for(let i=0;i<n;i++){
       const pts=[prev[i],prev[i+1],next[i+1],next[i]]
       if(!rows[k-1][1])pts.shift()
       if(!rows[k][1])pts.pop()
       face(pts,rows[k][2],rows[k][3]??[.86,.86,1,1])
     }
     prev=next
   }
 }
 function rod(a,b,w,c,n=4,W=w){
   const [x,d,y]=a,u=b[0]-x,v=b[1]-d,z=b[2]-y,L=hypot(u,v,z)
   if(L<1e-6)return
   const D=hypot(u,v),nx=D?v/D:1,nd=D?-u/D:0
   const mx=-nd*z/L,md=nx*z/L,mh=-D/L
   const pt=(i,p,R)=>{
     const k=tau*(i+.5)/n,f=cos(k)*R,s=sin(k)*R
     return [p[0]+f*nx+s*mx,p[1]+f*nd+s*md,p[2]+s*mh]
   }
   let p=pt(0,a,w),q=pt(0,b,W)
   for(let k=1;k<=n;k++){
     const P=pt(k,a,w),Q=pt(k,b,W)
     face([p,P,Q,q],c,[.81,.81,1,1]);p=P;q=Q
   }
 }
 function arc(x,d,y,r,R,c,n=18,scale=1){
   const p=(i,q)=>[x+q*cos(PI*i/n),d,y+scale*q*sin(PI*i/n)]
   for(let i=0;i<n;i++)face(r
     ?[p(i,r),p(i,R),p(i+1,R),p(i+1,r)]:[[x,d,y],p(i,R),p(i+1,R)],c)
 }
 // Draw a run of mouldings around a doorway and down both reveals.
 function vault(x,d,y,base,r,profile,n=16,scale=1){
   const p=(i,k)=>[x+(r+profile[k][0])*cos(PI*i/n),d-profile[k][1],y+(r+profile[k][0])*scale*sin(PI*i/n)]
   for(let k=1;k<profile.length;k++){
     const c=profile[k][2]
     for(let i=0;i<n;i++)face([p(i,k-1),p(i,k),p(i+1,k),p(i+1,k-1)],c)
     if(y>base)for(const j of [0,n]){
       const a=p(j,k-1),b=p(j,k)
       face([a,b,[b[0],b[1],base],[a[0],a[1],base]],c,[1,1,.75,.75])
     }
   }
 }
 function band(x,d,y,width,profile,closed=false){
   const p=(k,s)=>[x+s*(width/2+(closed?0:profile[k][1])),d-profile[k][1],y+profile[k][0]]
   for(let i=1;i<profile.length;i++){
     const c=profile[i][2],a=p(i-1,-1),b=p(i-1,1),u=p(i,-1),v=p(i,1)
     face([a,b,v,u],c)
     if(!closed)for(const [m,n] of [[a,u],[b,v]]){
       face([m,n,[n[0],d,n[2]],[m[0],d,m[2]]],c,.91)
     }
   }
 }
 function plate(x,d,y,w,h,art,c=white){
   trim(x,d-.04,y-.02,w+.055,.046,h+.05,shadow)
   trim(x,d-.048,y-.01,w+.024,.012,h+.022,c)
   panel(x,d-.051,y,w,h,0xffffff,1,art)
 }
 function finish(){
   for(const [k,b] of batches){
     if(!b.xyz.length)continue
     b.add(group)
     const mesh=group.children.at(-1)
     mesh.name=group.name+' · '+k
     mesh.geometry.computeBoundingSphere()
   }
   packGeometry({groups:group.children.map(obj=>({obj}))})
   group.updateMatrixWorld(true)
   group.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false})
   return group
 }
 return {face,panel,flat,box,trim,contact,turn,rod,arc,vault,band,plate,frame,transform,edge,finish,r,
   art:name=>materials.cells[name]}
}
