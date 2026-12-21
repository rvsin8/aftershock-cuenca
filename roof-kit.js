import * as T from 'three'
import {path} from './roof-path.js'

// Small construction kit for local x, y, distance. Apply the building
// transform as faces are packed. All parts then share a material, including
// nails, artwork, safety mesh and worn tread boards.
const {cos,sin,PI,hypot}=Math
export const side=[-1,1]
export const steel=0xabb3b8,iron=0x54595c,brass=0xce9a51,white=0xffffff
export const ink=0x31313a,teal=0x367076,primer=0xad4029,pale=0xffefd2,yellow=0xffbd29
export const raw=(x,y,z)=>[x,y,z]
export const world=(s,x=0,y=0)=>{
  const p=path(s,x)
  return [p.x,p.y+y,p.d]
}
const colors=new Map()
const rgb=col=>{
  if(!colors.has(col))colors.set(col,new T.Color(col))
  return colors.get(col)
}
function data(){return {position:[],color:[],uv:[],index:[]}}
function axes(f,x,y,z,a=0,b=0,c=0){
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c)
  return (i,j,k)=>{
    const u=ca*i-sa*j,H=sa*i+ca*j,V=H*sb+cb*k
    return f(x+cc*u+sc*V,y+cb*H-sb*k,z+cc*V-sc*u)
  }
}
export function kit(skin){
 let tr=raw
 // Opaque faces and their soft contact shadows share eight spatial bins.
 // Within each bin the original construction order keeps neighboring faces
 // together for the scene culler. Moving parts always get their own mesh.
 const cells=new Map(),dynamic=new Map()
 let motion=false
 const moving=()=>{motion=true}
 function surface(poly,tint,tile='solid',light=1,flip=false,mode='solid'){
    const a=poly[0],b=poly[2]
    const X=(a[0]+b[0])*.5,D=(a[2]+b[2])*.5
    const zone=(X< -32?4:0)+(D<12?0:D<38?1:D<65?2:3)
    const key=zone*2+(mode==='shade'?1:0)
    const target=motion?dynamic:cells
    let o=target.get(motion?mode:key)
    if(!o){
      o=data();o.mode=mode;target.set(motion?mode:key,o)
    }
    const idx=o.position.length/3,co=rgb(tint)
    const [x,y,w,h]=skin.uv[tile]
    for(let j=0;j<poly.length;j++){
      const [a,b,c]=poly[j],l=typeof light==='number'?light:light[j]
      o.position.push(a,b,-c)
      o.color.push(co.r*l,co.g*l,co.b*l)
      o.uv.push(x+w*((j===1||j===2)!==flip?1:0),y+h*(j>=2?1:0))
    }
    o.index.push(idx,idx+1,idx+2)
    if(poly.length>3)o.index.push(idx,idx+2,idx+3)
 }
 function flush(batches,root,title){
    // Concatenate adjacent cells in construction order. Keep all indices
    // below the WebGL primitive-restart marker, including on the park ramps.
    for(const mode of ['solid','shade']){
       const groups=[]
       let current
       for(const b of batches.values()){
          if(b.mode!==mode)continue
          const n=b.position.length/3
          if(!current||current.n+n>65535){
             current={n:0,size:0,rows:[]};groups.push(current)
          }
          current.rows.push(b);current.n+=n;current.size+=b.index.length
       }
       for(const [id,{n,size,rows}] of groups.entries()){
          const g=new T.BufferGeometry()
          const pos=new Float32Array(n*3),uv=new Uint16Array(n*2),index=new Uint16Array(size)
          // Half floats preserve overbright marker colors. Unsigned UVs
          // have a maximum texture error of 1/64 pixel in the 2K atlas.
          const color=new T.Float16BufferAttribute(n*3,3)
          const half=T.DataUtils.toHalfFloat
          let v=0,h=0
          for(const b of rows){
             pos.set(b.position,v*3)
             for(let i=0;i<b.uv.length;i++)uv[i+v*2]=Math.round(65535*b.uv[i])
             for(let i=0;i<b.color.length;i++)color.array[i+v*3]=half(b.color[i])
             for(const j of b.index)index[h++]=v+j
             v+=b.position.length/3
          }
          g.setAttribute('position',new T.BufferAttribute(pos,3))
          g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
          g.setAttribute('color',color)
          g.setIndex(new T.BufferAttribute(index,1))
          if(mode==='solid'){
             g.computeVertexNormals()
             const src=g.attributes.normal.array,packed=new Int16Array(src.length)
             for(let i=0;i<src.length;i++)packed[i]=Math.round(32767*src[i])
             g.setAttribute('normal',new T.BufferAttribute(packed,3,true))
          }
          g.computeBoundingSphere()
          const obj=new T.Mesh(g,skin[mode])
          obj.name=(title||'Santa Ana · sector '+(id+1))+' · '+mode
          if(motion)obj.userData.moving=true
          if(mode==='shade')obj.renderOrder=1
          root.add(obj)
       }
    }
    batches.clear()
 }
 function finish(root,title){
    if(motion)flush(dynamic,root,title)
    tr=raw;motion=false
 }
 function seal(root){
    flush(cells,root)
 }
 function at(s,offset=0){
   const p=path(s,offset),a=cos(p.yaw),b=sin(p.yaw)
   tr=(x,y,z)=>[p.x+a*x-b*z,p.y+y,p.d+b*x+a*z]
 }
 function worldSpace(){tr=raw}
 function place(x,y,z,roll,pitch,yaw,fn){
   const prev=tr
   tr=axes(tr,x,y,z,roll,pitch,yaw)
   fn()
   tr=prev
 }
 function quad(a,b,c,d,col,tile,light,flip,mode){
   surface([tr(...a),tr(...b),tr(...c),tr(...d)],col,tile,light,flip,mode)
 }
 function front(x,y,z,w,h,col,tile,flip=false,gain=1){
   const u=w/2,v=h/2
   surface([tr(x-u,y-v,z),tr(x+u,y-v,z),tr(x+u,y+v,z),tr(x-u,y+v,z)],col,tile,gain,flip)
 }
 function flat(x,y,z,w,l,col,tile,shade=false,gain=1){
   const u=w/2,v=l/2
   surface([tr(x-u,y,z-v),tr(x+u,y,z-v),tr(x+u,y,z+v),tr(x-u,y,z+v)],col,tile,gain,false,shade?'shade':'solid')
 }
 function box(x,y,z,w,h,l,col,tile='metal',roll=0,pitch=0,yaw=0){
   let f=tr
   if(roll||pitch||yaw){f=axes(tr,x,y,z,roll,pitch,yaw);x=y=z=0}
   const u=w/2,v=h/2,t=l/2
   const a=f(x-u,y-v,z-t),b=f(x+u,y-v,z-t),c=f(x+u,y+v,z-t),d=f(x-u,y+v,z-t)
   const A=f(x-u,y-v,z+t),B=f(x+u,y-v,z+t),C=f(x+u,y+v,z+t),D=f(x-u,y+v,z+t)
   const shaded=h>.45?[.74,.74,.98,.98]:.94
   surface([a,b,c,d],col,tile,shaded)
   surface([B,A,D,C],col,tile,.89)
   surface([A,a,d,D],col,tile,.8)
   surface([b,B,C,c],col,tile,.8)
   surface([d,c,C,D],col,tile,1)
   surface([A,B,b,a],col,tile,.53)
 }
 function rod(a,b,r,col=steel,tile='metal',n=6,R=r,caps=false){
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],length=hypot(ux,uy,uz)
   if(length<1e-6)return
   const L=hypot(ux,uz)
   const vx=L?uz/L:1,vz=L?-ux/L:0
   const wx=uy*vz/length,wy=(uz*vx-ux*vz)/length,wz=-uy*vx/length
   const arc=(j,p,R)=>{
     const a=PI*2*j/n,t=cos(a)*R,s=sin(a)*R
     return tr(p[0]+vx*t+wx*s,p[1]+wy*s,p[2]+vz*t+wz*s)
   }
   let p=arc(0,a,r),q=arc(0,b,R)
   const oa=caps?tr(...a):null,ob=caps?tr(...b):null
   for(let i=1;i<=n;i++){
     const u=arc(i,a,r),v=arc(i,b,R)
     surface([p,q,v,u],col,tile)
     if(caps){surface([oa,p,u],col,tile,.77);surface([ob,v,q],col,tile,.79)}
     p=u;q=v
   }
 }
 function shaft(x,y,z,profile,col,n=8,tile='metal'){
   for(let j=1;j<profile.length;j++){
     const [a,r]=profile[j-1],[b,R,c]=profile[j]
     rod([x,y+a,z],[x,y+b,z],r,c??col,tile,n,R)
   }
 }
 function shadow(x,y,z,w,l,col=0x452d22){
   flat(x,y+.005,z,w,l,col,'shade',true)
 }
 return {finish,moving,seal,at,worldSpace,place,surface,quad,front,flat,box,rod,shaft,shadow}
}
