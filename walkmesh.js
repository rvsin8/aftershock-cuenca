// Continuous ground collision for Explore Cuenca. Coordinates are in metres
// south (x) and east (d). Polygons from the geometry bake already include
// shoulder clearance. The map, path planner and collision solver share them.
import {streetHeight,westStops} from './extension-plan.js'
import graph from './walkmesh-links.json' with {type:'json'}
import baked from './walkmesh-data.json' with {type:'json'}
const {abs,min,max,sqrt,hypot,floor,atan2}=Math
const sat=x=>max(0,min(1,x))
const ease=u=>sat(u)**2*(3-2*sat(u))
const rings=baked.map(row=>{
 const loop=[]
 for(let i=0;i<row.length;i+=2)loop.push([row[i]/100,row[i+1]/100])
 loop.push(loop[0])
 return loop
})

// A safe standing position, a matching gallery view and its focal point.
// The latter is in [south, east, elevation] order (in metres).
export const walkStops=[
 ['sanctuary',3,0,0,0,-16,9.1],
 ['altar',42,0,-8.84,-.08,-10.32,2.15],
 ['votives',25,17.3,16.55,18.91,16.5,1.1],
 ['choir',27,-16.73,17.92,-17.81,17.91,1.16],
 ['dome',16,0,11.4,0,14.7,25],
 ['nave',4,1.2,28,0,-6,17.8],
 ['rose',5,0,45,0,66,18.7],
 ['portal',10,0,58,0,66,2.82],
 ['cathedral',2,-4.4,76.2,0,65,9.51],
 ['park',13,-19.6,99,-19.6,116.6,5.8],
 ['monument',13,-19.63,104.13,-19.63,116.6,6.27],
 ['fountain',20,22.6,117.8,17,117,1.44],
 ['gardens',23,-17.92,137.48,-14.84,135,.82],
 ['taxi',22,-6.4,163.21,-5.08,167.18,.89],
 ['sagrario',14,-11.6,162.1,7,174,9.3],
 ['bells',40,1.2,162.75,4.22,171.389,16.5],
 ['justice',19,29,160,55,188,11],
 ['bandstand',24,-48.51,117.65,-59.56,118,3.51],
 ['glorieta',24,-61.21,117.53,-19.63,116.6,5.8],
 ['government',17,-56,152,-74,153,6.8],
 ['market',18,-74.87,77.75,-77.67,76.43,1.14],
 ['weaving',33,-75.01,80.39,-77.53,79.68,1.49],
 ['seminary',11,-49.8,67,-49.8,60.78,2.3],
 ['courtyard',6,-51.25,48.6,-50,39,2.7],
 ['coffee',44,-55.76,41.03,-54.65,41.12,.983],
 ['benigno',12,-48,72,-11,67,7.8],
 ['corner',21,-20.3,74.34,-25.27,76.56,1.79],
 ['alley',30,-25.81,69,-25.81,21,6.1],
 ['print',39,-25.98,58.864,-24.44,57.4,1.411],
 ['kites',37,-25.8,41.29,-25.71,60.41,2.62],
 ['aguirre',1,-2.2,-41.1,0,-22,12.4],
 ['flowers',46,33.44,-22.49,48.52,-22.88,4.87],
 ['carmen',47,46.18,-25.31,51.4,-26.9,5.04],
 ['roses',48,42.4,-21.13,43.99,-17.51,1.09],
 ['sucre',1,30.49,21.89,0,11,32],
 ...westStops
].map(([id,view,x,d,a,b,c])=>{
 const {area,y,exterior}=ground(x,d,true)
 return {id,view,x,d,y,area,exterior,target:[a,b,c],yaw:atan2(x-a,b-d),pitch:atan2(c-y-1.64,hypot(a-x,b-d))}
})

// Smooth stair risers at a shoe's length. The column bases, chapel
// thresholds, carriageways and planters are separate collision boundaries.
function stairs(u,n,rise){
 let y=0
 for(let j=0;j<n;j++)y+=rise*ease(u-j+.5)
 return y
}
function ground(x,d,valid){
 let y=0,area='park',surface='stone'
 const exterior=abs(x)>22.85||d>65.72||d< -20.05
 if(!exterior){
   area='nave';surface='marble'
   if(abs(x)<8.28&&d< -5.12){
     const t=min((-d-5.31)/.28,(8.13-abs(x))/.2)
     y=stairs(t,4,.18)
     if(abs(x)<2.4&&d< -8.26){y+=.03;surface='carpet'}
   }
 }else if(x>21.22&&(d< -38.01+(x-29.481)*.01148||x>=60.76&&d< -30)){
   area=x<85.66?'aguirre':'francisco'
   y=streetHeight(x,d)
   if(x<60.76&&y<.045||x>=60.76)surface='cobbles'
 }else if(d< -35.08&&x<21.22){
   area='aguirre'
   const u=d+40.5-(x-26.75)*.012
   y=.011+.057*ease((u-2.55)/.186)
   if(u<2.643)surface='cobbles'
 }else if(x< -37&&d<60.94){
   area='courtyard';y=.149+.023*ease((d-53.91)/.26)
 }else if(x< -28&&d<64.31){
   area='seminary';y=.167*ease((62.97-(x+28.23)*.0225-d+.16)/.24)
 }else if(x< -22&&d<64.53){
   area='alley';y=.046*ease((64.53-d)/.56)
 }else if(d<0){
   const plaza=x>29.481+.04973*(d+38.01)
   const sidewalk=plaza||x<24.28+.05495*(d+38.084)
   area=d< -38.01+(x-29.481)*.01148?'aguirre':plaza?'flowers':'sucre'
   if(sidewalk&&area!=='aguirre')y=.06
   else{surface='cobbles';y=.003}
 }else if(x>22.86&&d<66.77){
   area='sucre'
   const u=abs(x-28.907-d*.0678)
   y=.012+.057*ease((u-2.55)/.186)
   if(u<2.643)surface='cobbles'
 }else if(x> -65.08&&x< -56.26&&abs(d-117.53)<3.84&&
    (abs(d-117.53)<1.43||abs(x+61.21)+abs(d-117.53)<5.03)){
   area='bandstand'
   y=.035+stairs((-x-56.474)/.277,4,.1575)
   if(y>.644)surface='wood'
 }else{
   y=.033
   const edgeN=-74.31+(d-69.91)*.0469
   const edgeS=d<93.27?34.19+(d-71.3)*.075:35.85+(d-93.27)*.072
   if(d<73.95+.013*x){area='benigno';y=.005;if(abs(d-70.86-x*.0128)<2.92)surface='cobbles'}
   else if(d>165.52+.012*x){area='cordero';y=.011;if(abs(d-168-x*.011)<2.31)surface='cobbles'}
   else if(x<edgeN+2.75){area='bolivar';y=.007;if(abs(x-edgeN)<2.575)surface='cobbles'}
   else if(x>edgeS-3.15){area='sucre';y=.009;if(abs(x-edgeS)<2.93)surface='cobbles'}
   if(x< -69&&d<86)area='market'
 }
 return {x,d,y,valid,exterior,area,surface}
}

function distance2(e,x,d){
 const s=sat(((x-e.x)*e.u+(d-e.d)*e.v)*e.inv)
 const dx=x-(e.x+e.u*s),dd=d-(e.d+e.v*s)
 return dx*dx+dd*dd
}

let shared
export function createWalkmesh(){
 if(shared)return shared
 const edges=[],bins=new Map(),rows=new Map()
 function push(m,key,e){
   const list=m.get(key)
   if(!list)m.set(key,[e]);else list.push(e)
 }
 // Short edges live in four-metre buckets. Each half-metre row has
 // a winding parity accelerator for point tests without a whole-map scan.
 for(const ring of rings)for(let k=1;k<ring.length;k++){
   const [x,d]=ring[k-1],[X,D]=ring[k]
   const u=X-x,v=D-d,l=hypot(u,v)
   const e={x,d,X,D,u,v,inv:1/(l*l),nx:-v/l,nd:u/l,stamp:0}
   edges.push(e)
   for(let i=floor(min(d,D)*2);i<=floor(max(d,D)*2);i++)if(v)push(rows,i,e)
   for(let i=floor(min(d,D)/4);i<=floor(max(d,D)/4);i++)
     for(let j=floor(min(x,X)/4);j<=floor(max(x,X)/4);j++)push(bins,i*128+j,e)
 }
 function contains(x,d){
   const row=rows.get(floor(d*2))
   if(!row||!Number.isFinite(x))return false
   let ok=false
   for(const e of row)if((e.d>d)!==(e.D>d)&&x<e.x+(d-e.d)*e.u/e.v)ok=!ok
   return ok
 }
 function sample(x,d){return ground(x,d,contains(x,d))}
 function clearance(x,d){
   let best=Infinity
   for(const e of edges){
     const g=distance2(e,x,d)
     if(g<best)best=g
   }
   return sqrt(best)*(contains(x,d)?1:-1)
 }
 function nearest(x,d){
   if(!Number.isFinite(x)||!Number.isFinite(d))return sample(0,0)
   if(contains(x,d))return ground(x,d,true)
   let best=Infinity,rx=0,rd=0
   for(const e of edges){
     const g=distance2(e,x,d)
     if(g>=best)continue
     const u=sat(((x-e.x)*e.u+(d-e.d)*e.v)*e.inv)
     const a=e.x+e.u*u,b=e.d+e.v*u
     // Nudge the projected point off the line. At an inside corner,
     // retry from the tangent before moving deeper onto the path.
     for(const bump of [.035,.005,.0001]){
       const k=u<.5?.5-u:-(u-.5)
       const t=bump*k*min(1,sqrt(e.inv))*3
       const px=a+t*e.u+bump*e.nx,pd=b+t*e.v+bump*e.nd
       if(contains(px,pd)){
         rx=px;rd=pd;best=g
         break
       }
     }
   }
   return ground(rx,rd,true)
 }

 // Swept point vs expanded segments, including a tangential response.
 // No frame-size or speed assumption: even a long step cannot jump a rail.
 let stamp=0
 function cast(x,d,dx,dd){
   const loX=floor(min(x,x+dx)/4),hiX=floor(max(x,x+dx)/4)
   const loD=floor(min(d,d+dd)/4),hiD=floor(max(d,d+dd)/4)
   let best=1.0000001,edge=null
   ++stamp
   for(let i=loD;i<=hiD;i++)for(let j=loX;j<=hiX;j++){
     const list=bins.get(i*128+j)
     if(!list)continue
     for(const e of list){
       if(e.stamp===stamp)continue
       e.stamp=stamp
       const den=dx*e.v-dd*e.u
       if(den<=1e-13)continue
       const a=e.x-x,b=e.d-d,t=(a*e.v-b*e.u)/den
       if(t< -1e-10||t>best)continue
       const u=(a*dd-b*dx)/den
       if(u< -1e-9||u>1.000000001)continue
       best=max(0,t);edge=e
     }
   }
   return edge?{edge,t:best}:null
 }
 function move(x,d,dx,dd){
   if(!contains(x,d))({x,d}=nearest(x,d))
   if(!Number.isFinite(dx)||!Number.isFinite(dd))return ground(x,d,true)
   const len=hypot(dx,dd)
   if(len>300){dx=dx/len*300;dd=dd/len*300}
   for(let iter=0;iter<8&&abs(dx)+abs(dd)>1e-7;iter++){
     const hit=cast(x,d,dx,dd)
     if(!hit){
       if(contains(x+dx,d+dd)){x+=dx;d+=dd}
       break
     }
     const {edge:e,t}=hit
     const u=max(0,t-1e-5/hypot(dx,dd))
     const a=x+u*dx,b=d+u*dd
     if(!contains(a,b))break
     x=a;d=b
     const along=(dx*e.u+dd*e.v)*e.inv*(1-t)
     dx=along*e.u;dd=along*e.v
   }
   return ground(x,d,true)
 }

 // Segment visibility is shared by route smoothing and ambient walkers.
 function visible(x,d,X,D){
   return contains(x,d)&&contains(X,D)&&!cast(x,d,X-x,D-d)
 }
 let planner
 function route(x,d,X,D){
   const a=nearest(x,d),b=nearest(X,D)
   if(visible(a.x,a.d,b.x,b.d))return [[a.x,a.d],[b.x,b.d]]
   planner??=makePlanner(visible)
   return planner(a.x,a.d,b.x,b.d)
 }
 return shared={sample,nearest,move,clearance,route,visible,contours:()=>rings}
}

// Lazy navigation graph, independent of the continuous movement solver.
// Each edge connects two mutually visible places to stand. A negative
// index indicates limited elbow room, with a small penalty in A*.
// Up to six links on either end keep the route from doubling back when
// starting next to a column or at the centre of a wide intersection.
function makePlanner(visible){
 const n=graph.length
 const nodes=graph.map(([x,d,c])=>({x:x/100,d:d/100,open:c/100,links:[]}))
 for(let i=0;i<n;i++){
   const row=graph[i],a=nodes[i]
   for(let k=3;k<row.length;k++){
     const j=abs(row[k]),b=nodes[j]
     const w=hypot(b.x-a.x,b.d-a.d)+(row[k]<0 ? .39 : 0)+
         .18/max(.23,b.open)+.18/max(.23,a.open)
     a.links.push({j,w});b.links.push({j:i,w})
   }
 }
 const queue=new Int32Array(n+1),positions=new Int32Array(n)
 const price=new Float32Array(n),f=new Float32Array(n),prev=new Int32Array(n)
 let count=0
 function push(id){
    let k=positions[id]
    if(k<1)k=++count
    const value=f[id]
    while(k>1){
      const parent=k>>1,j=queue[parent]
      if(f[j]<=value)break
      queue[k]=j;positions[j]=k;k=parent
    }
    queue[k]=id;positions[id]=k
 }
 function pop(){
    const first=queue[1],last=queue[count--]
    const value=f[last]
    let p=1
    while(p*2<=count){
      let a=2*p
      if(a<count&&f[queue[a+1]]<f[queue[a]])a++
      const other=queue[a]
      if(f[other]>=value)break
      queue[p]=other;positions[other]=p;p=a
    }
    queue[p]=last;positions[last]=p
    positions[first]=-1
    return first
 }
 function near(x,d,X,D){
   const result=[]
   for(let j=0;j<n;j++){
     const p=nodes[j],u=p.x-x,v=p.d-d,r=u*u+v*v
     if(r>100)continue
     const w=sqrt(r)+.14/max(.15,p.open)
     const score=w+.55*hypot(p.x-X,p.d-D)
     if(result.length>=6&&score>=result[5].score)continue
     if(!visible(x,d,p.x,p.d))continue
     let i=result.length
     while(i>0&&result[i-1].score>score)i--
     result.splice(i,0,{j,w,score})
     if(result.length>6)result.length=6
   }
   return result
 }
 function find(x,d,X,D){
    const src=near(x,d,X,D),dst=near(X,D,x,d)
    if(src.length===0||dst.length===0)return []
    positions.fill(0);count=0
    for(const {j,w} of src){
      const p=nodes[j];price[j]=w
      f[j]=w+hypot(p.x-X,p.d-D);prev[j]=-1;push(j)
    }
    let goal=-1,best=Infinity
    while(count){
       const i=pop()
       if(f[i]>best)break
       for(const {j,w} of dst)if(i===j&&price[i]+w<best){goal=i;best=price[i]+w}
       for(const {j,w} of nodes[i].links){
         if(positions[j]<0)continue
         const distance=price[i]+w
         if(positions[j]&&distance>=price[j])continue
         const p=nodes[j]
         price[j]=distance;prev[j]=i;f[j]=distance+hypot(p.x-X,p.d-D)
         push(j)
       }
    }
    if(goal<0)return []
    const path=[[X,D]]
    for(let i=goal;i>=0;i=prev[i])path.push([nodes[i].x,nodes[i].d])
    path.push([x,d]);path.reverse()
    // Pull taut while there is room to clear the turn comfortably.
    const result=[path[0]]
    for(let a=0;a<path.length-1;){
       let b=a+1
       const [px,pd]=path[a]
       for(let i=a+2;i<path.length;i++){
         const [qx,qd]=path[i],u=qx-px,v=qd-pd
         if(!visible(px,pd,qx,qd))break
         const k=min(.25,.17/(hypot(u,v)||1))
         if(!visible(px-v*k,pd+u*k,qx-v*k,qd+u*k)||!visible(px+v*k,pd-u*k,qx+v*k,qd-u*k))continue
         b=i;
       }
       if(!visible(px,pd,...path[b]))return []
       result.push(path[b]);a=b
    }
    return result
 }
 return find
}
