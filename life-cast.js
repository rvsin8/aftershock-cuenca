// South and east in metres. Each pair shares an arc-length clock and has
// its own footfall phase, cadence, side of the path and conversation beats.
import {CatmullRomCurve3,Vector3} from 'three'
const PI=Math.PI
const routes={
 Sunday:[[-19.67,81.2],[-19.48,97],[-21,103.5],[-25.6,105.7],[-30.7,104.97],[-44,93.85],[-60.8,79.92],[-63.6,76.2],[-59.4,75.52],[-47,75.57],[-32.8,75.78],[-25,75.75],[-21.3,76.5]],
 Eastern:[[-19.4,135.5],[-19.7,151],[-18.7,161.4],[-14,165.62],[-3,165.97],[11,166.1],[26,166.25],[31,164.74],[30.13,159.67],[22.47,152.4],[5.77,137.93],[-6.6,126.6],[-12.8,126.99],[-17.6,129.05]],
 South:[[-18,82.3],[-13,77.14],[-6.2,75.42],[7,76.01],[14,75.59],[18,77.2],[15.4,81.97],[5.23,91.63],[-6.85,103.4],[-11.31,105.49],[-16.3,102.74],[-18.4,97.8]],
 Fountain:[[-9.6,116.6],[-10.8,111.6],[-14.6,108.4],[-19.63,106.7],[-24.7,108.4],[-28,111.4],[-29.15,116.61],[-27.7,121.58],[-24.6,125.03],[-19.63,126.1],[-14.7,125.1],[-11.2,121.2]],
 Passage:[[-31,66.26],[-50,66.2],[-67.6,66.1],[-71.65,68.24],[-71,71.3],[-66,72.4],[-54.7,72.02],[-31.3,72.64],[-22.54,71.06],[-23.75,67.5]],
 Market:[[35.35,-24],[36.6,-21.42],[42,-21.15],[48.5,-21.82],[48.87,-25.42],[46.27,-28.73],[39.4,-28.72],[35.84,-27.93]],
 Sucre:[[28.62,3],[28.98,27],[30.9,54],[33.15,61.5],[35.63,60.1],[35.9,55],[33.2,44],[32.51,32],[31.29,3.51],[30.37,-2],[28.54,-1]],
 Garden:[[28.95,88.5],[28.9,95],[30.04,110],[31.2,126],[33,145],[33.71,152],[35.64,155.2],[37.38,152],[34.61,132],[32.69,106],[31.84,92],[30.65,87.78]],
 Atrium:[[-51.4,46],[-51,44.7],[-49.67,44.67],[-48.38,43.6],[-46.86,42.38],[-46.81,40.45],[-46.9,39.01],[-48.53,37.57],[-49.61,36.35],[-49.75,31.9],[-50.73,29.92],[-51.89,31.6],[-51.81,35.78],[-50.48,37.08],[-48.2,37.76],[-46.59,39.37],[-46.6,40.83],[-46.95,42.77],[-49.36,44.31],[-49.72,47.8],[-49.9,50.86],[-50.85,51.51],[-51.61,50.33]],
 Nave:[[-11.6,19.61],[-11.68,26.75],[-11.7,42.1],[-11.6,55.01],[-10.25,57.75],[-6.85,58.12],[-4.4,57.11],[-3.16,54.38],[-2.92,41.1],[-2.88,22.34],[-4.67,17.71],[-7.31,17.62],[-10.14,17.68]],
 Northern:[[-69.16,90.38],[-69,110],[-68.2,131],[-66.43,153],[-63.7,157.4],[-58.25,157],[-48,146],[-33.7,131.6],[-31.3,126.5],[-34.37,120.48],[-46.11,117.48],[-53.54,116.74],[-55.07,114.44],[-57.83,112.77],[-60.31,111.09],[-62.36,107.63],[-66.59,97.25],[-68.56,88.2]],
 Cordero:[[-53,165.27],[-39.42,165.42],[-26.4,165.55],[-18,165.94],[-13,167.27],[-15.51,169.36],[-33.31,169.63],[-47.21,169.35],[-53.2,168.77],[-55.76,167.27]],
}
const descriptions=[
 // Six stationary residents, with individual clearances in the walk mesh.
 ['Luz',0,.934,0xfdf0cf,0x962a41,0x174b55,{hat:2,braid:true,skirt:true,shawl:true,blouse:true,prop:'bouquet',talk:true,bulk:1.065},[40.72,-18.82,1.91,.06]],
 ['Gabriela',9,.973,0x3e807e,0x29384c,0xe8ac45,{bun:true,scarf:true,rolled:true,talk:true,response:true,boots:true,hello:true,prop:'basket'},[39.55,-19.17,-1.36,.06]],
 ['Teresa',2,.915,0xf8ebd6,0x354564,0xa64436,{glasses:2,braid:true,hat:2,skirt:true,shawl:true,blouse:true,prop:'folded',bulk:1.06},[-76.35,81.68,-1.97,.007]],
 ['Mateo',4,1.027,0x648e9c,0x594d3f,0xd2a34d,{short:true,rolled:true,watch:true,prop:'camera',boots:true,pack:true},[-14.46,106.8,-2.808,.033]],
 ['Manuel',7,1.008,0xede6d6,0x2c3545,0x533938,{glasses:1,jacket:true,leather:true,talk:true,bulk:1.06},[12.2,116.75,-.16,.033]],
 ['Carmen',3,.937,0x7b293f,0x3f2c2c,0x34605d,{bob:true,purse:true,scarf:true,talk:true,response:true,hello:true,leather:true},[12.4,118.31,2.95,.033]],
 // Seated residents on the existing cast-iron benches.
 ['Jorge',6,1.018,0xe0d6c4,0x353841,0x513931,{glasses:2,jacket:true,prop:'book',seated:true,leather:true,bulk:1.045},[-24.36,87.5,-PI/2,.033]],
 ['Alegría',8,.972,0xca732f,0x2c465d,0xd5ece1,{curls:true,rolled:true,prop:'phone',seated:true},[-24.36,135,-PI/2,.033]],
 ['Elena',1,.967,0xf2ebda,0x2b3957,0xba5942,{bob:true,puffer:true,prop:'book',seated:true},[4.52,162.88,PI,.033]],
 // The route tuple contains name, initial distance, speed, lane offset.
 ['Juan',5,1.045,0x325665,0x322d2e,0x283844,{cap:true,rolled:true,partner:1,watch:true,talk:true},['Sunday',7,1.15,-.415]],
 ['María',1,.965,0xffedcc,0x31405b,0xb6583b,{bob:true,jacket:true,purse:true,boots:true,partner:-1,talk:true,response:true},['Sunday',7.24,1.15,.415]],
 ['Pedro',10,1.02,0xe5d8bd,0x2e303e,0x4d9995,{hood:true,curls:true,hello:true},['Eastern',9,1.42,0]],
 ['Clara',8,.991,0x29545d,0x4b3932,0xd87c3c,{cap:true,tshirt:true,pack:true,hello:true},['South',10,1.23,0]],
 ['Mario',11,1.041,0xede5d4,0x2b2829,0x425365,{short:true,puffer:true,watch:true,leather:true,bulk:1.02},['Fountain',28.5,.93,0]],
 ['Inés',3,.961,0x892d49,0x33313c,0xd9ad71,{rolled:true,bun:true,scarf:true,boots:true,hello:true},['Passage',14.6,1.39,0]],
 ['Luis',5,1.033,0xf1dcc2,0x453129,0x4f3427,{prop:'phone',short:true,rolled:true,hat:1},['Market',7.5,1.06,0]],
 ['Paola',1,.975,0x7c8a64,0x3a362f,0xc44f45,{cap:true,pack:true,hood:true,hello:true},['Sucre',31.5,1.49,0]],
 ['Carlos',4,.998,0xa6452c,0x243541,0x763f22,{rolled:true,glasses:1,watch:true,hello:true},['Garden',23.42,1.35,0]],
 ['Mónica',9,.989,0xe3dcba,0x2d3538,0x31605b,{bun:true,apron:true},['Atrium',16.24,.92,0]],
 ['Valeria',3,.934,0xc48f44,0x3e414a,0x833136,{bun:true,shawl:true,leather:true,quiet:true},['Nave',24.13,.69,0]],
 ['Edwin',10,1.025,0x496971,0x28333f,0xd4ad62,{cap:true,pack:true,rolled:true,boots:true},['Northern',29.53,1.28,0]],
 ['Diego',11,.993,0x315269,0x352923,0xe5a657,{short:true,rolled:true,prop:'phone'},['Cordero',18.73,1.41,0]],
]
export const cast=descriptions.map(([name,face,scale,shirt,pants,trim,style,station],index)=>({
 name,face,scale,shirt,pants,trim,index,bulk:1,feminine:face<4||face===8||face===9,
 ...style,station,walking:typeof station[0]==='string'
}))
// Centripetal closed curves are re-sampled once at 10 cm intervals.
// A world frame lookup subsequently only requires three table reads.
const tables=new Map()
function table(name){
 if(tables.has(name))return tables.get(name)
 const curve=new CatmullRomCurve3(routes[name].map(([x,d])=>new Vector3(x,0,d)),true)
 // Integrate each centripetal cubic with a fixed number of samples per
 // control interval, then remap the resulting polyline by distance. No
 // binary search or spline allocation is needed at runtime.
 const p=new Vector3(),sub=routes[name].length*28
 const points=new Float64Array((sub+1)*3)
 let length=0
 for(let i=0;i<=sub;i++){
   curve.getPoint(i/sub,p)
   const k=i*3
   if(i)length+=Math.hypot(p.x-points[k-3],p.z-points[k-2])
   points[k]=p.x;points[k+1]=p.z;points[k+2]=length
 }
 const n=Math.ceil(length*10),samples=new Float32Array((n+1)*2)
 for(let i=0,k=0;i<=n;i++){
   const u=length*i/n
   while(k+6<points.length&&points[k+5]<u)k+=3
   const q=(u-points[k+2])/(points[k+5]-points[k+2])
   samples[2*i]=points[k]+q*(points[k+3]-points[k])
   samples[2*i+1]=points[k+1]+q*(points[k+4]-points[k+1])
 }
 const route={length,n,samples}
 tables.set(name,route)
 return route
}
function component(path,u,axis){
 const {n,samples,length}=path
 const f=((u/length)%1+1)%1*n,i=Math.min(n-1,Math.floor(f)),a=(f-i)
 return samples[2*i+axis]*(1-a)+samples[2*i+axis+2]*a
}
export function locate(name,u,offset,target={}){
 const path=table(name)
 const dx=component(path,u+.28,0)-component(path,u-.28,0)
 const dd=component(path,u+.28,1)-component(path,u-.28,1)
 const yaw=Math.atan2(-dx,dd)
 target.x=component(path,u,0)+Math.cos(yaw)*offset
 target.d=component(path,u,1)+Math.sin(yaw)*offset
 target.yaw=yaw
 target.length=path.length
 return target
}
