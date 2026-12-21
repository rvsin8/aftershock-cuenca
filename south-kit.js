import * as T from 'three'
import {path} from './south-path.js'

const {cos,sin,PI,max,min,hypot,floor}=Math
export const side=[-1,1]
export const navy=0x223843,night=0x202833,iron=0x5d6570,steel=0xaebcc1,tin=0xe6ebeb
export const brass=0xdca15b,amber=0xffbd26,cream=0xffefd2,white=0xffffff
export const aqua=0x167173,sea=0x50b7a7,oxide=0xb84927,coral=0xe52c46,wood=0x9a542f
export const random=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>0)/4294967296

// Coordinates are x, height, east. Negate east once at pack time.
// The same tangent frame locates moving objects and stationary hardware.
export function point(s,x=0,h=0){
  const p=path(s,x)
  return [p.x,p.y+h,p.d]
}
export function align(obj,s,x=0,h=0){
  const p=path(s,x)
  obj.position.set(p.x,p.y+h,-p.d)
  obj.rotation.y=p.yaw
  return obj
}
const identity=(x,y,d)=>[x,y,d]
function transform(parent,x,y,d,roll=0,pitch=0,yaw=0){
  const a=cos(roll),b=sin(roll),c=cos(pitch),e=sin(pitch),u=cos(yaw),v=sin(yaw)
  return (i,j,k)=>{
    const X=a*i-b*j,Y=a*j+b*i,D=c*k+e*Y
    return parent(x+u*X-v*D,y+c*Y-e*k,d+v*X+u*D)
  }
}

function buffer(){return {xyz:[],uv:[],rgb:[],style:[],index:[]}}
function bake(b,material,name){
  if(!b.xyz.length)return null
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3))
  g.setAttribute('uv',new T.Uint16BufferAttribute(b.uv,2,true))
  g.setAttribute('color',new T.Float16BufferAttribute(b.rgb,3))
  g.setAttribute('trim',new T.Int8BufferAttribute(b.style,2,true))
  g.setIndex(b.index)
  g.computeVertexNormals()
  const normals=g.attributes.normal.array
  const bytes=new Int8Array(normals.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.round(normals[i]*127)
  g.setAttribute('normal',new T.BufferAttribute(bytes,3,true))
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  return mesh
}

export function kit(root,skin,compact){
  const cells=new Map(),chunks=[],casts=[],palette=new Map()
  const half=T.DataUtils.toHalfFloat
  let frame=identity,moving,detail=false
  const colors=c=>{
    let co=palette.get(c)
    if(!co){co=new T.Color(c);palette.set(c,co)}
    return co
  }
  function at(s,x=0,h=0){
    const p=path(s,x)
    frame=transform(identity,p.x,p.y+h,p.d,0,0,p.yaw)
  }
  function absolute(x=0,h=0,d=0,yaw=0){frame=transform(identity,x,h,d,0,0,yaw)}
  function world(){frame=identity}
  function place(x,h,d,roll,pitch,yaw,fn){
    const old=frame
    frame=transform(frame,x,h,d,roll,pitch,yaw)
    fn();frame=old
  }
  function near(fn){
    const prior=detail
    detail=true;fn();detail=prior
  }
  // Stationary objects are batched in horizontal cells. Small features
  // (rivets, wire ties, stitching) can disappear independently of the frame.
  function face(poly,col,tile='plain',light=1,flip=false,style=0,wind=0,uvs){
    const a=poly[0],c=poly[2]
    const isShade=tile==='shade'
    let b=moving
    if(!b){
      const depth=isShade?2:detail?1:0
      const cell=floor((a[0]+c[0])/40)+floor((a[2]+c[2])/40)*24
      const key=cell*3+depth
      b=cells.get(key)
      if(!b){b=buffer();b.depth=depth;b.cell=cell;cells.set(key,b)}
    }
    const ix=b.xyz.length/3,co=colors(col)
    const [x,y,w,h]=skin.uv[tile]
    for(let j=0;j<poly.length;j++){
      const [X,Y,D]=poly[j],gain=typeof light==='number'?light:light[j]
      b.xyz.push(X,Y,-D)
      b.rgb.push(half(co.r*gain),half(co.g*gain),half(co.b*gain))
      const u=uvs?uvs[j*2]:((j===1||j===2)!==flip?1:0)
      const v=uvs?uvs[j*2+1]:j>=2?1:0
      b.uv.push(Math.round(x+u*w),Math.round(y+v*h))
      const breeze=typeof wind==='number'?wind:wind[j]
      b.style.push(Math.round(style*127),Math.round(breeze*127))
    }
    b.index.push(ix,ix+1,ix+2)
    if(poly.length===4)b.index.push(ix,ix+2,ix+3)
  }
  const local=(poly,...rest)=>face(poly.map(v=>frame(...v)),...rest)
  function front(x,y,d,w,h,col,tile='plain',flip=false,light=1,style=0,wind=0){
    const u=w*.5,v=h*.5
    face([frame(x-u,y-v,d),frame(x+u,y-v,d),frame(x+u,y+v,d),frame(x-u,y+v,d)],col,tile,light,flip,style,wind)
  }
  function flat(x,y,d,w,l,col,tile='plain',flip=false,light=1,style=0){
    const u=w*.5,v=l*.5
    face([frame(x-u,y,d-v),frame(x+u,y,d-v),frame(x+u,y,d+v),frame(x-u,y,d+v)],col,tile,light,flip,style)
  }
  function shade(x,y,d,w,l,tint=0x241819){flat(x,y,d,w,l,tint,'shade')}
  function box(x,y,d,w,h,l,col,tile='plain',roll=0,pitch=0,yaw=0,style=0){
    const f=transform(frame,x,y,d,roll,pitch,yaw)
    const X=w*.5,Y=h*.5,D=l*.5
    const a=f(-X,-Y,-D),b=f(X,-Y,-D),c=f(X,Y,-D),e=f(-X,Y,-D)
    const A=f(-X,-Y,D),B=f(X,-Y,D),C=f(X,Y,D),E=f(-X,Y,D)
    const was=detail
    if(max(w,h,l)<.169)detail=true
    const t=(p,light)=>face(p,col,tile,light,false,style)
    t([a,b,c,e],.91);t([B,A,E,C],.83)
    t([e,c,C,E],1);t([A,B,b,a],.61)
    t([b,B,C,c],.81);t([A,a,e,E],.84)
    detail=was
  }
  function rod(a,b,r,col,tile='plain',n=6,R=r,caps=false,style=.37){
    const [x,y,d]=a
    const u=b[0]-x,v=b[1]-y,w=b[2]-d,L=hypot(u,v,w)
    if(L<1e-5)return
    const l=hypot(u,w),I=l?w/l:1,K=l?-u/l:0
    const A=-v*K/L,B=(u*K-w*I)/L,C=v*I/L
    const f=(k,O,t)=>{
      const s=k*2*PI/n,X=t*cos(s),Y=t*sin(s)
      return frame(O[0]+X*I+Y*A,O[1]+Y*B,O[2]+X*K+Y*C)
    }
    const was=detail
    if(r<.027&&L<1.32)detail=true
    let p=f(0,a,r),q=f(0,b,R)
    const ca=caps&&frame(...a),cb=caps&&frame(...b)
    for(let j=1;j<=n;j++){
      const P=f(j,a,r),Q=f(j,b,R)
      face([p,q,Q,P],col,tile,1,false,style)
      if(caps){
        face([ca,p,P],col,tile,.91,false,style)
        face([cb,Q,q],col,tile,.92,false,style)
      }
      p=P;q=Q
    }
    detail=was
  }
  function shaft(x,y,d,profile,col,n=8,tile='plain',style=.23){
    for(let i=1;i<profile.length;i++){
      const [h,r]=profile[i-1],[H,R,co=col]=profile[i]
      if(h!==H)rod([x,y+h,d],[x,y+H,d],r,co,tile,n,R,false,style)
      else if(r!==R){
        const ring=(a,t)=>frame(x+cos(a)*t,y+h,d+sin(a)*t)
        for(let j=0;j<n;j++){
          const a=2*PI*j/n,b=a+2*PI/n
          face([ring(a,r),ring(b,r),ring(b,R),ring(a,R)],co,tile,1,false,style)
        }
      }
    }
  }
  function cable(a,b,sag,r,col,segments=12,tile='plain'){
    let prior=a
    for(let k=1;k<=segments;k++){
      const t=k/segments
      const next=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t]
      rod(prior,next,r,col,tile,4)
      prior=next
    }
  }
  function machine(name,make,parent=root,material=skin.solid){
    const outer=moving,b=moving=buffer(),f=frame
    frame=identity;make()
    frame=f;moving=outer
    const mesh=bake(b,material,name)
    mesh.userData.dynamic=true
    parent.add(mesh)
    return mesh
  }
  // An independently switchable static part still casts its baked shadow.
  function fixed(name,make){
    const mesh=machine(name,make)
    mesh.userData.dynamic=false
    casts.push(mesh)
    return mesh
  }
  function finish(){
    for(const {depth,cell,...b} of cells.values()){
      const mesh=bake(b,depth===2?skin.shade:skin.solid,'Las Flores · '+cell+' / '+depth)
      root.add(mesh)
      if(depth===0)casts.push(mesh)
      const {center,radius}=mesh.geometry.boundingSphere
      chunks.push({mesh,center,radius,depth})
    }
    cells.clear()
    return casts
  }
  function cull(p){
    const reduced=compact||p.quality==='low'
    for(const {mesh,center:q,radius,depth} of chunks){
      const r=radius+(depth===1?(reduced?12:21):depth===2?43:reduced?67:116)
      mesh.visible=(q.x-p.x)**2+(q.z+p.d)**2+(q.y-p.y)**2<r*r
    }
  }
  return {at,absolute,world,place,near,face,local,front,flat,shade,box,rod,shaft,cable,machine,fixed,finish,cull,skin,root,compact}
}
