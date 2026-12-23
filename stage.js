// Each optional layer is constructed on first use. Original static geometry and its
// baked UV seams remain valid, including the separate course shadow masks.
import {squall} from './storm/squall.js'
import {packGeometry} from './cull-pack.js'
import {optimize} from './cull.js'
import {createHummingbirds} from './hummingbirds.js'
import {createLife} from './life.js'
import {createEvening} from './evening.js'
import {installWalkways} from './walkmesh-scene.js'
import {createSouth} from './south-art.js'
import {createRoof} from './roof-art.js'
import {loadDescent,createDescent,gradeDescent} from './descent.js'

export function additions(parts, {compact=false, optimizeScene=true}={}){
  const {scene,camera,set,renderer,fast}=parts
  const budget=compact ? 1024 : 0
  // Limit the large canvas maps when the graphics memory budget is small.
  // Thin rectangular sign atlases keep their aspect ratio and UV layout.
  const known=new WeakSet()
  // A few handcrafted surfaces, notably overlapping petal cards,
  // sample three or more maps from custom uniforms. The hardware
  // anisotropic filter is very costly on software rasterizers. Cap
  // those late-created textures before the first upload as well.
  function budgetMap(map){
      if(!map?.isTexture||known.has(map)||map.isRenderTargetTexture)return
      const image=map.image
      if(!image?.width)return
      known.add(map)
      if(fast)map.anisotropy=Math.min(map.anisotropy,compact?2:1)
      if(!budget||!map.isCanvasTexture||image.width*image.height<=budget*budget)return
      const factor=Math.sqrt((budget*budget)/(image.width*image.height))
      const c=document.createElement('canvas')
      c.width=Math.ceil(image.width*factor)
      c.height=Math.ceil(image.height*factor)
      const brush=c.getContext('2d')
      brush.imageSmoothingQuality='high'
      brush.drawImage(image,0,0,c.width,c.height)
      map.image=c;map.needsUpdate=true
      map.anisotropy=Math.min(map.anisotropy,2)
  }
  const touched=new WeakSet()
  function shrinkMaterial(m){
     if(!m||touched.has(m))return
     touched.add(m)
     budgetMap(m.map)
     budgetMap(m.normalMap)
     if(m.uniforms)for(const prop of Object.values(m.uniforms))if(prop?.value?.isTexture){
       const map=prop.value
       // Atlases sampled by fixed pixel coordinates retain their resolution.
       if(fast)map.anisotropy=Math.min(map.anisotropy,compact?2:1)
     }
  }
  function reduce(){
    scene.traverseVisible(o=>{
      const m=o.material
      if(Array.isArray(m))for(const el of m)shrinkMaterial(el)
      else shrinkMaterial(m)
    })
  }
  if(optimizeScene)packGeometry(set)
  const occlusion=optimizeScene?optimize(set,scene,renderer):null
  const evening=createEvening(parts)
  // The scanned set is for desktop budgets. Any decode failure leaves the
  // original drawn materials in place.
  let maps=null,descent
  const surfaces=compact?null:loadDescent(fast?1:Math.min(8,renderer.capabilities.getMaxAnisotropy()))
    .then(m=>{descent=createDescent(scene,set,m,fast);maps=m})
    .catch(e=>console.warn('Descent surfaces',e?.message||'decode failed'))
  let rain,life,birds,route,south,walk,lastZone=''
  const update=p=>{
     if(p.walk){
       life??=createLife(scene)
       birds??=createHummingbirds(scene)
     }
     if(p.walk||p.south||p.francisco)walk??=installWalkways(scene)
     if(p.roof)route??=createRoof(scene,{compact,maps})
     if(p.south)south??=createSouth(scene,{compact,analytic:!renderer.getContext().getContextAttributes()?.antialias})
     walk?.(p)
     life?.(p)
     birds?.(p)
     route?.(p)
     descent?.(p)
     south?.(p)
     evening(p)
     if(descent)gradeDescent(scene,p)
     if(p.storm)rain??=squall(scene,compact||fast)
     rain?.(p)
     if(budget||fast){
       const zone=(p.south?'s':p.francisco?'f':p.roof?'r':p.walk?'w':p.inspection?'i':'e')+Math.floor(p.x/8)+','+Math.floor(p.d/8)
       if(lastZone!==zone){lastZone=zone;reduce()}
     }
     occlusion?.update(camera,p,p.quality||'ultra')
  }
  update.ready=Promise.all([evening.ready,surfaces])
  return update
}
