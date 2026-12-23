import assert from 'node:assert/strict'
import {Race,courses} from './race.js'

// Jump at the last moment before every ledge, bar and cable. The grab must
// still land, and the view must travel to it instead of cutting there.
const reach={climb:[1.2,1.8,2.6],swing:[.4,1,1.8],zip:[.4,1,1.8]}
let grabs=0,peak=0
for(let route=0;route<3;route++)for(const shake of [0,75])for(let i=0;i<3;i++){
  const race=new Race({route}),m=race.m,keys={run:true}
  let before,air=-1
  for(let k=0;k<120*110&&m.status!=='win';k++){
    const [at,type]=courses[route].hurdles[m.next]||[1e4,''],left=at-m.d
    keys.left=type==='left'&&left<11&&m.x>-1.6
    keys.right=type==='right'&&left<11&&m.x<1.6
    keys.grab=m.air>=0
    if(m.action==='hang'){if(m.hold>.3)m.jump()}
    else if(m.action==='swing'){if(m.launchReady&&(!m.zip||m.hold>m.pivot.duration*.93))m.jump()}
    else if(m.air<0&&m.duck<0){
      if(left<(reach[type]?.[i]??{jump:4.6,gap:3,slide:4.8}[type]))type==='slide'?m.slide():m.jump()
    }
    race.play(1/120,keys)
    assert.notEqual(m.status,'fail',m.reason+' at '+m.d)
    for(const {name} of race.eventList())if(['grab','swing','zip'].includes(name))grabs++
    const pose=race.pose({shake,reduced:!shake})
    if(before&&reach[type]&&m.air>=0){
      const where=[route,type,m.d.toFixed(2),m.air.toFixed(3)].join(' ')
      for(const [prop,limit] of [['y',.25],['pitch',.05],['yaw',.05],['fov',.95],['grab',.3]]){
        const step=Math.abs(pose[prop]-before[prop])
        assert(step<limit,prop+' cut of '+step.toFixed(3)+' on route '+where)
        if(prop==='y')peak=Math.max(peak,step)
      }
    }
    before=pose
  }
  assert.equal(m.status,'win')
}
assert.equal(grabs,6*courses.flatMap(c=>c.hurdles).filter(([,type])=>reach[type]).length)

// A key held through a crash or a pause is still down when play resumes.
const hooks={}
const listen=(type,fn)=>(hooks[type]??=[]).push(fn)
const fire=(type,e={})=>hooks[type].forEach(fn=>fn(e))
globalThis.document={addEventListener:listen,hidden:false}
globalThis.addEventListener=listen
const {heldKeys}=await import('./controls.js')
const held=heldKeys()
fire('keydown',{code:'KeyW'});fire('keydown',{code:'KeyA'});fire('keyup',{code:'KeyA'})
assert.deepEqual([...held],['KeyW'])
fire('blur');assert.equal(held.size,0)
fire('keydown',{code:'KeyD'});fire('keyup',{code:'MetaLeft',key:'Meta'})
assert.equal(held.size,0)
fire('keydown',{code:'KeyW'});document.hidden=true;fire('visibilitychange')
assert.equal(held.size,0)
console.log('Passed',grabs,'late grabs on three routes, largest camera step '+peak.toFixed(2)+' m, and held-key recovery.')
