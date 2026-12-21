import {flags} from './roof-wind.js'
import {fragments} from './roof-break.js'
import * as T from 'three'
import {daylight} from './roof-shading.js'
import {hazards} from './roof-hazards.js'
import {bridges} from './roof-bridges.js'
import {kit} from './roof-kit.js'
import {swatches} from './roof-surface.js'
import {works} from './roof-field.js'
import {scaffold} from './roof-deck.js'

export function createRoof(scene,{compact=false}={}){
 const root=new T.Group()
 root.name='Sobre Santa Ana'
 root.visible=false
 scene.add(root)
 let update
 return p=>{
   root.visible=!!p.roof
   if(!root.visible)return
   if(!update){
     const skin=swatches(),k=kit(skin)
     scaffold(root,k)
     works(root,k)
     const site=hazards(root,k),gantries=bridges(root,k)
     const wind=flags(root,k),chips=fragments(root)
     update=pose=>{site(pose);gantries(pose);wind(pose);chips(pose)}
     k.seal(root)
     daylight(root,skin,compact)
   }
   update(p)
 }
}
