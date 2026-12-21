import assert from 'node:assert/strict'
import {Race,courses,difficulties,moveCue} from './race.js'
import {getRecord} from './preferences.js'

let total=0,min=1e3,max=0
const prompts=new Set()
for(const [route,course] of courses.entries()){
  for(let practice=0;practice<course.zones.length;practice++){
     let reference
     const p0=course.checkpoints[practice],p1=course.checkpoints[practice+1]??course.length
     for(const pace of difficulties)for(const rate of [8,30,48,60,75,120,144]){
       const record=JSON.stringify(getRecord(route,pace))
       const r=new Race({route,practice,pace,demo:true})
       let time=0,m=r.m
       assert(r.preview&&!r.replay&&!r.recorder)
       assert.equal(m.d,p0)
       const events=[]
       while(time<28&&!r.previewDone){
          const dt=1/rate
          r.play(dt,{jump:true,run:true,left:true,slide:true})
          time+=dt
          assert(m.status!=='fail')
          assert(m.d>=p0-.01&&m.d<=p1+.12)
          assert(r.slowdown>=.3&&r.slowdown<=1)
          const cue=moveCue(m)
          if(cue?.active)prompts.add(cue.tip)
          for(const e of r.eventList())events.push(e.name)
       }
       assert(r.previewDone&&m.d>=p1-.01)
       const end=m.elapsed
       assert(time>end+.25)
       min=Math.min(min,time);max=Math.max(max,time)
       assert.equal(r.summary,null)
       const trace=[m.d,m.elapsed,m.section,m.next,m.status,events]
       if(!reference)reference=trace
       assert.deepEqual(trace,reference)
       r.play(.125,{})
       assert.equal(m.elapsed,end)
       r.restart()
       assert(!r.previewDone&&r.m.d===p0)
       assert.equal(JSON.stringify(getRecord(route,pace)),record)
       const play=new Race({route,practice,pace})
       assert(!play.demo&&!play.preview&&!play.recorder&&play.practice===practice)
       assert.equal(play.pace,pace)
       assert.equal(play.m.d,p0)
       total++
     }
  }
}
for(const tip of ['Launch now','Release now','Grab the cable','Grab the ledge','Grab the bar','Pull up','Move left','Move right','Slide now','Jump now'])assert(prompts.has(tip),tip)
console.log(total+' previews across 19 practice sections, '+min.toFixed(1)+'–'+max.toFixed(1)+' s. Matching traces and records untouched.')

