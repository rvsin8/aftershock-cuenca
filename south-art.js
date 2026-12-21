import {courtyards} from './south-court.js'
import {rescue} from './south-rescue.js'
import {impact} from './south-impact.js'
import {hazards} from './south-hazards.js'
import * as T from 'three'
import {surfaces,irradiance} from './south-shade.js'
import {kit} from './south-kit.js'
import {walkway} from './south-deck.js'
import {rigs} from './south-rig.js'

// All route-specific fabrication lives under this node, so a switch to
// either of the other missions or the walking mode is a constant-time hide.
export function createSouth(scene,{compact=false,analytic=false}={}){
  const root=new T.Group()
  root.name='Vuelo sobre Las Flores'
  root.visible=false
  scene.add(root)
  let update
  return p=>{
    root.visible=!!p.south
    if(!root.visible)return
    if(!update){
      const skin=surfaces(compact),k=kit(root,skin,compact)
      walkway(k);courtyards(k)
      const rig=rigs(k,analytic),hazard=hazards(k),dust=impact(root,compact),station=rescue(k)
      irradiance(k.finish(),skin,compact)
      update=q=>{
        skin.clock.value=q.t
        k.cull(q)
        rig(q);hazard(q);dust(q);station(q)
      }
    }
    update(p)
  }
}
