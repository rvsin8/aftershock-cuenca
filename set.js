import * as T from 'three'
import {route} from './route.js'
import {nave} from './nave.js'
import {cathedral} from './cathedral.js'
import {surrounds} from './surrounds.js'
import {park} from './park.js'
import {horizon} from './horizon.js'

// Both the path tracer and the live renderer use this assembly. Indices name
// the six lighting groups so a changed model can fall back independently.
export const sunlight=[-80,104,57]
export function architecture(scene,progress){
 const groups=[]
 const gather=(layer,f)=>{
   const first=scene.children.length
   const value=f()
   let i=0
   for(const root of scene.children.slice(first)){
     root.updateWorldMatrix(true,true)
     root.traverse(obj=>{
       const {material:m,geometry:g}=obj
       if(!obj.isMesh||!g?.attributes?.normal||m?.transparent||m?.isMeshBasicMaterial||Array.isArray(m)||obj.isInstancedMesh||obj.userData.dynamic)return
       if(!m?.isMeshLambertMaterial&&!m?.isMeshPhongMaterial&&!m?.isMeshStandardMaterial)return
       groups.push({obj,layer,id:layer*10000+i++})
     })
   }
   progress?.([16,25,44,46,53,66][layer])
   return value
 }
 const course=new T.Group();scene.add(course)
 const offset=scene.children.length
 const road=gather(0,()=>route(scene))
 for(const node of scene.children.slice(offset))course.add(node)
 const town=gather(1,()=>surrounds(scene))
 const parkland=gather(2,()=>park(scene))
 const distant=gather(3,()=>horizon(scene))
 const landmark=gather(4,()=>{
    const church=cathedral()
    church.rotation.y=Math.PI
    church.scale.set(48.1/40,1,100.8/80)
    church.position.set(0,0,-15.6)
    scene.add(church)
    return church
 })
 const room=gather(5,()=>nave(scene))
 function update(p){
   const {exterior,inspection,d,t}=p
   room.visible=!exterior&&d<70
   if(room.userData.sanctuary)room.userData.sanctuary.visible=d<0||Math.abs(p.yaw)>1||!!inspection
   landmark.visible=!!exterior
   distant.visible=!!exterior
   town.visible=!!exterior||d>47
   parkland.visible=!!exterior||d>0||t>4||!!inspection
   course.visible=!p.inspection||!!p.props
   road(p)
 }
 return {groups,course,road,town,parkland,distant,landmark,room,update}
}
