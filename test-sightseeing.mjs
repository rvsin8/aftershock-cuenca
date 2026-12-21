// A full walking tour advances via the same camera clock as free motion.
import assert from 'node:assert/strict'
import {Walker,turn,movement,project} from './walker.js'
import {GuidedWalk} from './guided.js'
import {stops,subjects,match,defaultFov} from './postcards.js'
import {preset} from './preferences.js'
const {abs,hypot}=Math
let pairs=0,samples=0,distance=0,doorways=0
const testAll=process.argv.includes('--all')
const inputs=movement({},null,null)
for(let from of stops){
 for(let to of stops){
   if(from===to||!testAll&&from.index!==0&&from.index!==34&&to.index!==17)continue
   const w=new Walker(from)
   const g=new GuidedWalk(w,to)
   let done=false,started=w.tile.exterior
   const rough=(from.index+to.index)%2===1
   let prev=null
   while(!done){
     const step=rough?.12:1/30
     const was={x:w.x,d:w.d}
     done=g.step(step,rough,(from.index+to.index)%3===1)
     if(w.tile.exterior!==started){doorways++;started=w.tile.exterior}
     assert(w.tile.valid)
     assert(hypot(w.x-was.x,w.d-was.d)<step*4.72)
     assert(!g.lost,JSON.stringify({from:from.id,to:to.id,at:g.s,total:g.length}))
     assert(Number.isFinite(w.yaw+w.pitch))
     samples++
     if(prev&&Math.abs(w.yaw-prev.yaw)>step*2.65)throw Error('Turn speed')
     prev={yaw:w.yaw}
   }
   pairs++
   distance+=g.length
   assert(hypot(w.x-to.x,w.d-to.d)<.0012)
   w.advance(.86,inputs,preset)
   if(to.number>=0){
     for(const ratio of [16/9,4/3,.46]){
       const pose=w.pose(preset,ratio,0,defaultFov(to))
       const s=match(pose,to)
       assert(s?.inside,'Automatic view '+to.id)
       assert.equal(s.subject.id,to.id)
     }
   }
 }
}
console.log({pairs,samples,walkedMetres:Math.round(distance),doorways})

