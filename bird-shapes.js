// Small skinned surfaces for the hummingbird and its nectar plants.
// The drawings use millimetres. Each surface is described in one joint's
// bind coordinates, even when its far edge spans two other moving joints.
import * as T from 'three'

const tau=Math.PI*2
export const mix=(a,b,t)=>a+(b-a)*t
export const sat=x=>Math.min(1,Math.max(0,x))
const vec=p=>new T.Vector3(p[0],p[1],p[2])
export function shapes(){
 const xyz=[],ink=[],plume=[],index=[],joints=[],weights=[],bones=[]
 const colors=new Map()
 function bone(parent,x=0,y=0,z=0){
    const b=new T.Bone()
    b.slot=bones.length
    b.position.set(x,y,z)
    b.origin=b.position.clone()
    if(parent){parent.add(b);b.origin.add(parent.origin)}
    bones.push(b)
    return b
 }
 // The first fields are xyz, linear color multiplier and material class.
 // The final fields carry feather-space coordinates and skin influences.
 function grid(base,m,n,draw,wrap=false){
   const offset=xyz.length/3,w=wrap?m:m+1
   const {x:ox,y:oy,z:oz}=base.origin
   for(let j=0;j<=n;j++)for(let i=0;i<w;i++){
     const [x,y,z,hex,tint=1,kind=0,u=0,v=0,weight=0,
        b=base,a=base]=draw(i/m,j/n,i,j)
     if(!colors.has(hex))colors.set(hex,new T.Color(hex))
     const c=colors.get(hex)
     xyz.push(x+ox,y+oy,z+oz)
     ink.push(c.r*tint,c.g*tint,c.b*tint)
     plume.push(u,v,kind)
     joints.push(a.slot,b.slot,0,0)
     weights.push(1-weight,weight,0,0)
     if(!j||(!wrap&&i===m))continue
     const p=offset+(j-1)*w+i,q=offset+(j-1)*w+(i+1)%w
     index.push(p,q,q+w,p,q+w,p+w)
   }
 }
 function oval(base,x,y,z,rx,ry,rz,hex,kind=0,m=9,n=6){
   grid(base,m,n,(u,v)=>{
     const a=u*tau,b=(v-.5)*3.126
     return [x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.sin(b),z+rz*Math.cos(a)*Math.cos(b),
       hex,.55+.57*v,kind,u,v]
   },true)
 }
 // Sweep an oriented, tapered shaft. Propagate the tangent frame across
 // bends so there are no twists at the joints or around a curling claw.
 function pipe(base,list,hex,m=5,kind=0){
   const p=list.map(vec),k=list.length-1
   const axis=new T.Vector3(),up=new T.Vector3(),side=new T.Vector3()
   grid(base,m,k,(u,v,i,j)=>{
     if(i===0){
       axis.subVectors(p[Math.min(k,j+1)],p[Math.max(0,j-1)]).normalize()
       if(j===0){
          if(Math.abs(axis.y)>.86)up.set(0,0,1)
          else up.set(0,1,0)
       }
       side.crossVectors(up,axis).normalize()
       up.crossVectors(axis,side)
     }
     const [x,y,z,r,s=1]=list[j],a=u*tau
     const w=Math.cos(a)*r,h=Math.sin(a)*r
     return [x+side.x*w+up.x*h,y+side.y*w+up.y*h,z+side.z*w+up.z*h,hex,s,kind,u,v]
   },true)
 }
 function finish(material,name,detail=false){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
   if(detail)g.setAttribute('plume',new T.Float32BufferAttribute(plume,3))
   g.setAttribute('skinIndex',new T.Uint8BufferAttribute(joints,4))
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
   g.setIndex(index)
   g.computeVertexNormals()
   const mesh=new T.SkinnedMesh(g,material)
   mesh.name=name
   mesh.userData.dynamic=true
   mesh.add(bones[0])
   mesh.bind(new T.Skeleton(bones))
   mesh.scale.setScalar(.001)
   g.computeBoundingSphere()
   mesh.boundingSphere=g.boundingSphere.clone()
   mesh.boundingSphere.radius+=detail?115:43
   return mesh
 }
 return {bone,grid,pipe,oval,finish}
}
