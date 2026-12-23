import {flags} from './roof-wind.js'
import {fragments} from './roof-break.js'
import * as T from 'three'
import {daylight,weatherTime} from './roof-shading.js'
import {stone,stoneMaterial} from './descent.js'
import {hazards} from './roof-hazards.js'
import {bridges} from './roof-bridges.js'
import {kit} from './roof-kit.js'
import {swatches} from './roof-surface.js'
import {works} from './roof-field.js'
import {scaffold} from './roof-deck.js'

export function createRoof(scene,{compact=false,maps=null}={}){
 const root=new T.Group()
 root.name='Sobre Santa Ana'
 root.visible=false
 scene.add(root)
 let update
 return p=>{
   root.visible=!!p.roof
   if(!root.visible)return
   if(!update){
     const skin=swatches(maps),k=kit(skin)
     scaffold(root,k)
     works(root,k)
     const site=hazards(root,k),gantries=bridges(root,k)
     const wind=flags(root,k),chips=fragments(root,maps&&stoneMaterial(maps,{value:1},weatherTime(scene),2.6),maps&&stone(1,11))
     update=pose=>{site(pose);gantries(pose);wind(pose);chips(pose)}
     k.seal(root)
     daylight(root,skin,compact)
     // The walkway hides a large part of the city below it. Draw it first,
     // so the depth test rejects those pixels before they are shaded.
     if(maps)root.traverse(o=>{if(o.material===skin.solid)o.renderOrder=-1})
   }
   update(p)
 }
}
