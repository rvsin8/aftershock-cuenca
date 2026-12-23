import assert from 'node:assert/strict'
import {qualityController} from './performance.js'
const results=[]
let counter
Object.assign(globalThis,{innerWidth:1920,innerHeight:1080,devicePixelRatio:1,document:{
  createElement:()=>({}),getElementById:()=>({appendChild(el){counter=el}})
}})
const p={limit:0,quality:'balanced',scale:100,frameTime:true}
const d={stats:{slow:false,compact:false,maxTexture:4096},
   resize(w,h){this.width=w;this.height=h;results.push([w,h])}}
const controller=qualityController(d,p)
let now=200
function sample(rate,steps){
 let count=0
 for(let f=0;f<steps;f++){
    const t=controller.frame(now+=1000/rate)
    if(t<0)continue
    assert(t<=(d.stats.slow?.125:.087))
    count++
 }
 return count
}
controller.reset('play')
assert.deepEqual(results.at(-1),[1920,1080])
sample(60,180)
assert.equal(results.length,1)
sample(23,350)
assert.equal(d.width,1114)
sample(60,650)
assert.equal(d.width,1920)
for(const [rate,limit] of [[60,30],[120,60],[120,30],[144,60],[90,90],[240,120]]){
 p.limit=limit
 controller.reset('walk')
 assert(Math.abs(sample(rate,rate*10)-limit*10)<=1)
}
p.limit=0
// The countdown after a pause draws nothing. Its idle frames must not raise
// the resolution that a struggling device settled on.
controller.reset('play')
sample(30,300)
const settled=d.width
assert(settled<1920)
controller.reset('play')
for(let i=0;i<268;i++)controller.frame(now+=1000/144,false)
assert.equal(d.width,settled)
sample(60,650)
assert.equal(d.width,1920)
p.limit=0
d.stats.slow=true
controller.reset('play')
const budget=d.width*d.height
assert(Math.abs(budget-335000)<2000)
sample(4,55)
assert(d.width*d.height<budget*.49)
assert(d.width*d.height>budget*.45)
controller.reset('camera')
assert(counter.hidden)
const size=d.width*d.height
assert(size>budget*3.7)
sample(2,400)
assert.equal(d.width*d.height,size)
controller.reset('walk');sample(48,145)
assert.equal(d.width*d.height,budget)
d.stats.slow=false
d.stats.maxTexture=2048
globalThis.innerWidth=5240
globalThis.innerHeight=1440
p.quality='ultra'
controller.reset('play')
assert.equal(d.width,2048)
assert(Math.abs(d.width/d.height-5240/1440)<.01)
globalThis.innerWidth=390
globalThis.innerHeight=844
globalThis.devicePixelRatio=3
d.stats.compact=true
p.quality='economy'
controller.reset('play')
assert(d.width*d.height<722000)
assert.equal(counter.hidden,false)
console.log('Frame pacing, six display caps, adaptation, recovery, device limits and photo quality passed.')

