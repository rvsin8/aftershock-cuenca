import {strict as assert} from 'node:assert'
import {Race,moveCue,bestRun} from './race.js'
import {Player,step,validate} from './replay.js'
import {storage,getRecord} from './preferences.js'
import {Mission} from './sim.js'
import {RoofMission} from './roof.js'
import {SouthMission} from './south.js'
let runs=0,total=0,maximum=0,rollbacks=0
const types=[Mission,RoofMission,SouthMission]
let seed=7013
function random(){seed=48271*seed%2147483647;return seed/2147483647}
function run(route,pace,dt,miss,skip){
  const id='record.'+route+'.'+pace
  storage.put(id,null)
  const Type=types[route]
  const race=new Race({route,pace}),course=race.course
  if(skip)race.restart()
  let previous='',wait=0,fall=miss,frame=0
  let signature=[]
  while(++frame<50000){
    const m=race.m
    if(m.status==='fail'){
      assert(fall>=0,JSON.stringify({route,pace,dt,miss,reason:m.reason,obstacle:m.next,d:m.d}))
      fall=-1
      race.retry()
      rollbacks++
      signature=signature.filter(x=>x.t<=race.m.elapsed)
      previous='';wait=0
      continue
    }
    const t=dt?dt:1/(22+random()*87)
    const cue=moveCue(m)
    const act=cue?.active&&cue.action
    if(act!==previous){wait=.074+.114*random();previous=act}
    const k={run:true}
    if(act&&act!=='run'&&wait<=0&&m.next!==fall){
       if(act==='left'||act==='right')k[act]=true
       else{m[act]();wait=100}
    }
    wait-=t
    race.play(t,k)
    if(m.status==='run')signature.push({t:m.elapsed,d:m.d,x:m.x,hold:m.hold,air:m.air,duck:m.duck})
    if(m.status==='win')break
  }
  assert.equal(race.m.status,'win')
  const record=getRecord(route,pace)
  const result=bestRun(route,pace,record)
  assert(result,'no replay for '+JSON.stringify({route,pace,dt,miss,skip}))
  assert.equal(record.runs,1)
  assert.equal(record.flawless,+!(miss>=0))
  const bytes=JSON.stringify(record.replay).length
  total+=bytes;maximum=Math.max(maximum,bytes)
  const check=new Type(()=>{},false,0,true)
  const player=new Player(Type,course,result.file)
  for(const state of signature){
     while(check.elapsed<state.t-1e-6)player.advance(check)
     for(const prop of ['x','d','air','hold','duck'])assert(Math.abs(state[prop]-check[prop])<1e-9,JSON.stringify({prop,miss,t:state.t,route,pace,before:state[prop],after:check[prop]}))
  }
  const replay=new Race({route,pace,replay:true})
  assert(replay.demo&&replay.replay)
  for(let n=0;n<10000&&replay.m.status!=='win';n++)replay.play(.025+random()*.024,{left:true,jump:true})
  assert.equal(replay.m.status,'win')
  assert.deepEqual(replay.splits,race.splits)
  assert.equal(replay.m.elapsed,race.m.elapsed)
  assert.equal(getRecord(route,pace).runs,1)
  assert(!replay.summary)
  race.restart()
  race.play(1.03,{run:true})
  assert.equal(race.delta(),0)
  const corrupt=structuredClone(record)
  corrupt.replay.commands.splice(1)
  assert.equal(validate(Type,course,corrupt),null)
  for(const bad of [null,{},'test',{v:1,frames:10,commands:[1,-1000]},{v:1,frames:99e12,commands:[0]}, {v:1,frames:999,commands:[1,1]}]){
    assert.equal(validate(Type,course,{best:999*step,replay:bad}),null)
  }
  runs++
}
for(const route of [0,1,2])for(const pace of ['guided','standard','expert']){
 for(const t of [1/30,1/60,1/144,0]){
   for(const skip of [true,false])run(route,pace,t,-1,skip)
 }
 const course=new Race({route,pace}).course
 for(const [i,[s,type]] of course.hurdles.entries()){
   if(['left','right'].includes(type))continue
   run(route,pace,0,i,true)
 }
}
console.log('Verified',runs,'runs across all difficulties and routes,',rollbacks,'checkpoint rewinds. Replay bytes',Math.round(total/runs),'average and',maximum,'max.')

