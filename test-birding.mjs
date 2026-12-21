import {strict as assert} from 'node:assert'
import {Walker} from './walker.js'
import {birding} from './birding.js'
import {birdSites,birdAt} from './bird-path.js'
import {stops} from './postcards.js'
let frames=0,lo=999,hi=0
for(const site of birdSites)for(const clock of [0,1,2]){
 const p={clock,quality:'ultra'}
 const anchor=stops.find(s=>s.id===site.stop)
 assert(anchor)
 const w=new Walker(anchor)
 assert(w.tile.exterior)
 const book=birding({p})
 book.assign({...site,anchor})
 for(const aspect of [9/16,1,16/9,2.3]){
  globalThis.innerWidth=720*aspect;globalThis.innerHeight=720
  for(const state of [{jump:0,crouch:0},{jump:.57,crouch:0},{jump:0,crouch:1}]){
    Object.assign(w,state)
    for(let n=0;n<340;n++){
       w.t=n/24
       const focus=book.focus(w,clock)
       w.aim(focus.point,true)
       const pose=w.pose(p,aspect,0,focus.fov)
       const subject=book.frame(pose)
       assert(subject?.inside,JSON.stringify([clock,site,aspect,pose]))
       assert(Math.hypot(subject.point.u-.5,subject.point.v-.5)<1e-6)
       lo=Math.min(lo,focus.fov);hi=Math.max(hi,focus.fov)
       w.yaw+=Math.PI
       assert(!book.frame(w.pose(p,aspect,0,focus.fov))?.inside)
       frames++
    }
  }
 }
}
console.log('Passed',frames,'bird tracking and framing tests with FOV',lo.toFixed(1),'to',hi.toFixed(1))

