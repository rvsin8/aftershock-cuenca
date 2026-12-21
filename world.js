import * as T from 'three'
import {architecture,sunlight} from './set.js'
import {mountainSky} from './sun-sky.js'
import {createHands} from './hands.js'
import background from './art/sky.webp'
import {coworkers} from './coworkers.js'
import {debris} from './effects.js'
import {flock} from './flock.js'
import {parkMotion} from './park-motion.js'
import {swingMotion} from './sim.js'
import {votives} from './votives.js'
import {cantoral} from './cantoral.js'
import {marketDetail} from './market-detail.js'
import {taxiDetail} from './taxi-detail.js'
import {santaAna} from './santa-ana.js'
import {campana} from './campana.js'
import {sacristy} from './sacristy.js'
import {cafeteria} from './cafeteria.js'
import {florPlaza} from './flor-plaza.js'
import {flores} from './flores.js'
import {lighting,readLighting,installLighting} from './lighting.js'

export async function world(canvas,fast=false,options={}){
 const renderer=new T.WebGLRenderer({canvas,antialias:!fast,powerPreference:'high-performance',alpha:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,16/9,.025,950)
 scene.add(camera)
 scene.background=new T.Color(0x94ccea)
 scene.fog=new T.FogExp2(0xf4dec4,.0056)
 const lightLimit=Math.min(options.lightLimit||8192,renderer.capabilities.maxTextureSize)
 const atlas=options.noBake?null:readLighting(lightLimit)
 const sky=mountainSky(scene,await new T.TextureLoader().loadAsync(options.sky||background),sunlight)
 options.progress?.(9)
 const light=lighting(renderer,scene,sunlight)
 const set=architecture(scene,options.progress)
 options.progress?.(68)
 const baked=installLighting(set.groups,await atlas,lightLimit)
 const aniso=fast?1:Math.min(8,renderer.capabilities.getMaxAnisotropy())
 scene.traverse(o=>{if(o.material?.map)o.material.map.anisotropy=aniso})
 options.progress?.(79)
 const people=coworkers(scene)
 const hands=createHands(camera),effects=debris(scene),birds=flock(scene),greenery=parkMotion(scene)
 const candles=votives(scene),music=cantoral(scene),market=marketDetail(scene),cab=taxiDetail(scene)
 const alley=santaAna(scene),bell=campana(scene),altar=sacristy(scene)
 const plaza=florPlaza(scene),flowerMarket=flores(scene),cafe=cafeteria(scene)
 const resize=(w,h)=>{renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}

 const enrich=options.extras?.({renderer,scene,camera,set,sky,fast})
 // A first frame at sunset (including a photo or a mission replay)
 // must already have the western shadow map. No frame polling needed.
 if(enrich?.ready)await enrich.ready
 function draw(p){
   const {t,d,x,y,pitch,yaw,roll,fov,quake,phase,run,slide,jump,typing,lean,hidden,qtime}=p
   camera.position.set(x,y,-d)
   camera.rotation.set(pitch,yaw,roll,'YXZ')
   camera.fov=fov;camera.updateProjectionMatrix()
   sky.position.copy(camera.position)
   light(p)
   set.update(p.inspection&&p.props?{...p,bar:swingMotion(t)}:p)
   people(qtime,p.inspection?999:(p.distance??d),quake)
   birds(p)
   greenery(p)
   candles(p)
   music(p)
   market(p)
   cab(p)
   alley(p)
   bell(p)
   altar(p)
   plaza(p);flowerMarket(p);cafe(p)
   effects(p)
   hands({time:t,roof:p.roof||p.south,zip:p.zip,landing:p.landing,run,slide,jump,typing,phase,lean,hidden,grab:p.grab,pull:p.pull,swinging:p.swinging,bar:p.bar,release:p.release??-1})
   enrich?.(p)
   renderer.render(scene,camera)
   return renderer.info.render
 }
 return {draw,resize,renderer,camera,scene,set,baked}
}
