import assert from 'node:assert/strict'
import * as T from 'three'
import {Race} from './race.js'
import {squall} from './storm/squall.js'
import {weatherTime} from './roof-shading.js'
import {traffic} from './storm/traffic.js'

// Lighting is independent of the simulation, the grip clock and the camera.
const scene=new T.Scene()
const setWeather=squall(scene,false)
const rain=scene.getObjectByName('Aguacero')
const prefs={quality:'balanced',shake:100}
const nested=new T.Group()
scene.add(nested)
assert.equal(weatherTime(nested),weatherTime(scene))
let poses=0
for(let route=0;route<3;route++){
 const race=new Race({demo:true,route})
 let interior=0,exterior=0
 for(let tick=0;tick<90*60&&race.m.status!=='win';tick++){
   race.play(1/60,{})
   if(tick%8)continue
   const night=race.pose({...prefs,storm:true})
   const dry=race.pose(prefs)
   const {sky,storm,softRain,...camera}=night
   const {sky:daytime,...before}=dry
   assert.equal(storm,true)
   assert.equal(sky,2)
   assert.equal(softRain,false)
   assert.equal(daytime,route===2?1:undefined)
   assert.deepEqual(camera,before)
   setWeather(night)
   if(route===0&&!night.exterior&&night.d<=52){
     assert(!rain.visible)
     interior++
   }else{
     assert(rain.visible)
     exterior++
     const count=rain.geometry.instanceCount
     setWeather({...night,softRain:true})
     assert(rain.geometry.instanceCount<count)
   }
   setWeather(dry)
   assert(!rain.visible)
   poses++
 }
 assert(exterior>0)
 assert.equal(interior>0,route===0)
 assert.equal(race.m.status,'win')
}
const city=new T.Scene(),trafficAt=traffic(city)
const groups=city.children.length
for(let i=0;i<=900;i++){
 trafficAt(i/3)
 assert.equal(city.children.length,groups)
 const cars=city.children[0].children
 assert.equal(cars.length,5)
 for(const {position:a} of cars){
   assert(a.z>=-62&&a.z<6&&Number.isFinite(a.y))
   assert(a.x===.6||a.x===3.8)
   for(const {position:b} of cars)if(a!==b&&a.x===b.x)assert(Math.abs(a.z-b.z)>6)
 }
}
console.log('Passed',poses,'paired camera checks across three rainy and clear escapes, nave shelter, reduced effects and five minutes of traffic.')

