// Geometry regression tests. Run with node walkmesh-test.mjs from demo/.
import assert from 'node:assert/strict'
import {createWalkmesh,walkStops} from './walkmesh.js'
import links from './walkmesh-links.json' with {type:'json'}
const nav=createWalkmesh()
const {sample,move,visible,route,nearest,clearance}=nav
const {abs,hypot,ceil}=Math
function distance(a,b){return hypot(a.x-b.x,a.d-b.d)}
function approx(a,b,epsilon=1e-5){assert(abs(a-b)<epsilon,a+' vs '+b)}
function report(where,x,d){return where+' ('+x+', '+d+')'}
const start=sample(0,0)
assert.deepEqual(nearest(NaN,Infinity),start)
assert.deepEqual(move(0,0,NaN,-1),start)
assert(sample(0,65).valid&&!sample(0,65).exterior)
assert(sample(0,66).valid&&sample(0,66).exterior)
assert.equal(sample(0,-8.91).surface,'carpet')
assert.equal(sample(0,-1).surface,'marble')
assert.equal(sample(0,71).surface,'cobbles')
assert.equal(sample(-61.21,117.53).surface,'wood')
approx(sample(0,-8.91).y,.75)
approx(sample(-61.21,117.53).y,.665)
approx(sample(-50,55).y,.172)
approx(sample(-50,49).y,.149)
approx(sample(30,19).y,.012)
approx(sample(28,48).y,.069)
for(const [x,d] of [
   [0,-10],[-18,42],[17,117],[-19,116],[-55,41],[-61,114],
   [40.72,-18.82],[39.55,-19.17],[-76.35,81.68],[-14.46,106.8],[12.2,116.75],[12.4,118.31],
   [70,-44.5],[111,-72],[110.1,-136.94],[118.2,-62],[100,-84.4],[161,-66],
   [102,-53],[118,-53],[111,-142],[131,-108],[127,-91],[90,-133],[93,-115],[93,-93],[95,-68],
   [890,-9331],[-90,201]
]){
  assert(!sample(x,d).valid,report('Blocker missing',x,d))
  const q=nearest(x,d)
  assert(q.valid&&sample(q.x,q.d).valid)
  approx(distance(q,{x,d}),-clearance(x,d),.086)
}
// No tunnelling at extreme speed, tangential slide along the central pews.
for(const s of [-1,1]){
  const stop=move(0,0,s*200,0)
  assert(stop.x*s>=3.8&&stop.x*s<4)
  assert(!visible(0,0,s*9,0))
  const slide=move(3.6*s,0,2*s,5)
  approx(slide.d,5,.0001)
  approx(slide.x,stop.x,.0001)
}
assert(visible(0,-8,0,75))
assert(visible(-50,55,-50,63))
assert(visible(-51,117.53,-61,117.53))
assert(!visible(-61,119,-61,135))
// Cross the approach, descend all three fountain steps, and pass through
// the market to the far end of the covered Pasaje León.
assert(visible(26,-40.5,134,-41))
assert(visible(138.36,-126.3,177.6,-129.01))
assert.deepEqual(walkStops.slice(35,41).map(p=>p.id),['ironwork','letters','pileta','ceramics','portales','francisco'])
for(let j=35;j<=40;j++){
   assert.equal(walkStops[j].area,j===35?'aguirre':'francisco')
   assert.equal(walkStops[j].view,j+15)
}
assert.equal(sample(69.6,-42.54).area,'aguirre')
assert.equal(sample(110.97,-96.72).area,'francisco')
approx(sample(110.97,-96.72).y,.014)
approx(sample(102.7,-96.72).y,.21)
const strobes=[
  [54,-40.3,86,-40.1],[104,-96.72,117,-96.72],[138.36,-126.3,177.6,-129.01],
  [0,-4,0,-8.9],[-55,117.54,-61,117.54],[-50,63.55,-50.2,53.1]
]
for(const [x,d,X,D] of strobes){
  const steps=ceil(hypot(x-X,d-D)/.036)
  let q=sample(x,d)
  for(let j=0;j<steps;j++){
    const next=move(q.x,q.d,(X-x)/steps,(D-d)/steps)
    assert(abs(next.y-q.y)<.061,report('Stair discontinuity',q.x,q.d))
    q=next
  }
  approx(distance(q,{x:X,d:D}),0)
}
// Check signed contours on both sides of every segment and reverse a
// collision to verify no concave edge has become a one-way barrier.
let edges=0,area=0
for(const ring of nav.contours()){
  assert.deepEqual(ring[0],ring.at(-1))
  for(let k=1;k<ring.length;k++){
    const [a,b]=ring[k-1],[c,e]=ring[k]
    const x=(a+c)*.5,d=(b+e)*.5,r=hypot(c-a,e-b)
    const u=(b-e)/r*.0001,v=(c-a)/r*.0001
    assert(r>.004)
    assert(sample(x+u,d+v).valid&&!sample(x-u,d-v).valid,report('Winding',x,d))
    const q=move(x+u,d+v,-2*u,-2*v)
    assert(sample(q.x,q.d).valid&&distance(q,{x,d})<.00002,report('Sweep',x,d))
    edges++
    area+=(a*e-b*c)/2
  }
}
assert(area>17750&&area<18100)
let verifiedLinks=0,routes=0,steps=0
for(const [x,d,,...ids] of links){
  assert(sample(x/100,d/100).valid)
  for(const id of ids){
     const [a,b]=links[abs(id)]
     assert(visible(x/100,d/100,a/100,b/100),report('Invalid graph link',x/100,d/100))
     verifiedLinks++
  }
}
function checkRoute(a,b,walk=false){
  const path=route(a.x,a.d,b.x,b.d)
  assert(path.length>1,'No route between '+JSON.stringify([a,b]))
  assert.deepEqual(path[0],[a.x,a.d])
  assert.deepEqual(path.at(-1),[b.x,b.d])
  for(let k=1;k<path.length;k++){
    const [x,d]=path[k-1],[X,D]=path[k]
    assert(visible(x,d,X,D),'Invalid waypoint '+JSON.stringify(path))
    let q={x,d}
    const n=walk?Math.max(1,ceil(hypot(X-x,D-d)/.052)):1
    for(let j=0;j<n;j++){
      q=move(q.x,q.d,(X-x)/n,(D-d)/n)
      steps++
    }
    approx(distance(q,{x:X,d:D}),0)
  }
  routes++
}
const startTime=performance.now()
for(const spot of walkStops){
   assert(sample(spot.x,spot.d).valid,'Unsafe '+spot.id)
   assert(clearance(spot.x,spot.d)>.4,'Obstructed '+spot.id)
   for(const other of walkStops)if(spot!==other)checkRoute(spot,other,spot.id==='sanctuary')
}
let rng=10731
function random(){rng=Math.imul(rng,1664525)+1013904223|0;return (rng>>>0)/4294967296}
for(let i=0;i<600;i++){
  let q=i<450?nearest(-79+random()*132,-42+random()*213):nearest(52+random()*128,-150+random()*115)
  for(let j=0;j<100;j++){
     const dx=(random()-.5)*.58,dd=(random()-.5)*.58
     const next=move(q.x,q.d,dx,dd)
     assert(sample(next.x,next.d).valid,'Invalid move '+JSON.stringify([q,dx,dd,next]))
     assert(distance(next,q)<=hypot(dx,dd)+.00002)
     q=next
  }
  checkRoute(q,walkStops[Math.floor(random()*walkStops.length)])
}
console.log({area:Math.round(area),edges,verifiedLinks,routes,steps,randomMoves:60000,ms:Math.round(performance.now()-startTime)})
