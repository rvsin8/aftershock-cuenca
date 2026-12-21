import {Group} from 'three'
import {birdAt,birdSites} from './bird-path.js'
import {makeBird} from './bird-model.js'
import {sprig} from './bird-flowers.js'

// The three little habitats are well apart. Reuse the same bird rig and
// show only the nearest site's plants, keeping this layer to two draws.
export function createHummingbirds(scene){
 const root=new Group(),plants=new Map()
 root.name='Colibríes de Cuenca'
 root.userData.dynamic=true
 root.visible=false
 scene.add(root)
 let bird,active
 return function update(p){
   let site
   if(p.walk&&p.exterior!==false&&!p.aerial&&(p.y??1.64)<8){
      for(const h of birdSites){
         if((h.x-p.x)**2+(h.d-p.d)**2<17**2){site=h;break}
      }
   }
   if(!site){
      if(active){
         // Keep all visited habitats reachable during device restoration.
         active.visible=bird.mesh.visible=root.visible=false
         active=null
      }
      return
   }
   if(!bird){
      bird=makeBird()
      root.add(bird.mesh)
   }
   if(!plants.has(site)){
      const plant=sprig(site,bird.mesh.material)
      plants.set(site,plant)
      root.add(plant)
   }
   const plant=plants.get(site)
   if(active!==plant){
      if(active)active.visible=false
      active=plant
      active.visible=bird.mesh.visible=root.visible=true
   }
   bird.pose(birdAt(site,p.t,p.sky),p.sky||0)
 }
}
