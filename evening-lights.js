import * as T from 'three'
import {walkLamps} from './walkmesh-lamps.js'
import {plazaLamps,plazaUplights,portalesBlocks} from './extension-lamps.js'
import {poolX,poolD} from './extension-plan.js'
import district from './district.json' with {type:'json'}

// Positions of the iron standards in Parque Calderón. These are the centres
// of the three-head fittings in park.js. Coordinates throughout are [x,d,h]
// in projected metres south, east, up.
const standards=[
 [-36.881,96.138],[-28.481,77.814],[4.748,78.306],[7.257,84.81],[-8.534,99.908],[1.841,101.569],[15.697,87.729],
 [15.799,112.162],[8.288,121.783],[7.765,134.936],[-2.705,136.903],[12.497,149.888],[-10.53,159.741],[-36.145,159.577],
 [-49.911,151.798],[-35.331,137.823],[-45.723,121.481],[-41.235,131.871],[-55.422,146.043],[-57.398,124.428],
 [-45.831,111.791],[-60.695,102.665],[-42.378,102.467],[-69.246,128.8],[-71.27,102.812],[-24.36,99],[-24.36,147],
 [-24.36,156],[-14.84,99],[-14.84,147],[-14.84,156],[-4.82,122.744],[-13.496,131.42],[-25.764,131.42],[-34.44,122.744],
 [-34.44,110.476],[-4.82,110.476],[-61,162.818],[-51,162.938],[-39,163.082],[-28,163.214],[-13,163.394],[3,163.586],
 [18,163.766],[27,163.874],[-64,74.072],[-56,74.168],[-48,74.264],[-40,74.36],[-32,74.456],[8,74.936],[16,75.032],[24,75.128]
]
const brackets=[[-26.194,169.325,5.529],[-34.208,64.787,6.868],[-42.83,64.981,6.868],[-57.2,65.304,6.868],
 [-65.822,65.498,6.868],[-73.44,56.549,6.868],[-73.845,45.975,6.868],[-74.518,28.351,6.868],
 [-74.923,17.777,6.868],[-14.354,169.298,6.053]]
const convent=[[52.226,-10.431,3.297],[42.086,-4.085,2.511],[51.6,-23.266,5.133],[51.245,-30.497,5.133]]

// The pendent fittings hang 95.3 cm out from the wall at the midpoint
// of each bay. Reuse the exact lengths and angles of the five arcades.
function arcades(install){
 for(const [[x,d],[u,v],count] of portalesBlocks){
   const length=Math.hypot(u-x,v-d)
   for(let i=0;i<count;i++){
     const t=(i+.5)/count
     install(x+t*(u-x)+.953*(v-d)/length,d+t*(v-d)-.953*(u-x)/length,2.996)
   }
 }
}

// CPU splats each lamp only inside its local footprint once. One trilinear
// lookup then lights all objects, including walking characters. The height
// samples get coarser above the street. RGB stores sqrt of amber, cream and
// blue contributions, A gives the signed vertical component of incident light.
function volume(w,h,left,west){
 // Build one horizontal slice at a time. Even a dense, full-height scene
 // only needs a 704 KiB scratch area while the texture is assembled.
 const grid=new Float32Array(w*h*4),emitters=[]
 const bright=[]
 function splat(x,d,y,radius,below,above,power,colour,shape){
   const ix=x-left,id=d-west
   const x0=Math.max(0,Math.floor(ix-radius)),x1=Math.min(w-1,Math.ceil(ix+radius))
   const d0=Math.max(0,Math.floor(id-radius)),d1=Math.min(h-1,Math.ceil(id+radius))
   if(x1<x0||d1<d0)return
   emitters.push(level=>{
     const z=level-y
     if(z< -below||z>above)return
     let angle=0,intensity=1,range=radius
     if(shape===1){
       // Elliptical cone throw, widening toward the cornice.
       const f=Math.max(0,z/above)
       range=.94+radius*(.08+.86*f)
       intensity=(1-f*f)**2/(1+1.59*f)
       if(z<0)intensity*=Math.max(0,1+z/below)
       angle=-.85
     }else if(shape===2){
       // A soft, broad pool aimed at a wall or canopy.
       const f=z/(z<0?below:above)
       intensity=(1-f*f)**2
       angle=-.58
     }
     const rad2=range*range
     for(let k=d0;k<=d1;k++){
       const vz=(k-id)**2
       if(vz>=rad2)continue
       let q=(k*w+x0)*4
       for(let i=x0;i<=x1;i++,q+=4){
         const l2=vz+(i-ix)**2
         if(l2>=rad2)continue
         let v
         if(shape===0){
           const r2=l2+z*z*(z>0?3.5:1)
           if(r2>=rad2)continue
           v=(1-r2/rad2)**2/(1+r2*.326)
           angle=-z/Math.sqrt(l2+z*z+1)
         }else v=(1-l2/rad2)**2*intensity
         grid[q+colour]+=power*v
         grid[q+3]+=angle*power*v
       }
     }
   })
 }
 function lamp(x,d,y,power,radius=9,colour=0){
   splat(x,d,y,radius,radius,radius*.54,power,colour,0)
 }
 function cone(x,d,y,power,reach,radius=6,colour=0){
   splat(x,d,y,radius+.8,2,reach,power,colour,1)
 }
 function pool(x,d,y,power,radius,fall,colour=0){
   splat(x,d,y,radius,fall,fall,power,colour,2)
 }
 function glow(x,d,y,offset,radius,intensity,kind=0,owner=0){
   bright.push([x,y,-d,offset,radius,intensity,kind+3*owner])
 }
 function finish(){
   const bytes=new Uint8Array(grid.length*32)
   for(let j=0,k=0;j<32;j++){
     grid.fill(0)
     const y=j*(.71+.03*j)
     for(const emitter of emitters)emitter(y)
     for(let i=0;i<grid.length;i+=4,k+=4){
       const total=grid[i]+grid[i+1]+grid[i+2]
       bytes[k+3]=127
       if(!total)continue
       bytes[k]=Math.min(255,Math.round(Math.sqrt(grid[i])*127.5))
       bytes[k+1]=Math.min(255,Math.round(Math.sqrt(grid[i+1])*127.5))
       bytes[k+2]=Math.min(255,Math.round(Math.sqrt(grid[i+2])*127.5))
       bytes[k+3]=127+Math.round(126*grid[i+3]/Math.max(.12,total))
     }
   }
   const map=new T.Data3DTexture(bytes,w,h,32)
   map.magFilter=map.minFilter=T.LinearFilter
   map.needsUpdate=true
   const align=new T.Vector4(.5-left,.5-west,1/w,1/h)
   return {map,align,bright}
 }
 return {lamp,cone,pool,glow,finish}
}

// The polished granite can catch a broad, moving specular highlight. Encode
// the vector to the dominant lamp at each point once, suppressing the lobe
// when two nearby sources would pull the reflection in opposite directions.
function polishedStone(w,h,left,west,lights){
 const data=new Uint8Array(w*h*4)
 const best=new Float32Array(w*h),second=new Float32Array(w*h)
 for(const [sx,sd,y,power,radius] of lights){
    const x=sx-left,d=sd-west,r=Math.min(radius*1.18,12.5)
    const x0=Math.max(0,Math.floor(x-r)),x1=Math.min(w-1,Math.ceil(x+r))
    const d0=Math.max(0,Math.floor(d-r)),d1=Math.min(h-1,Math.ceil(d+r))
    for(let j=d0;j<=d1;j++)for(let i=x0;i<=x1;i++){
       const k=i+j*w,l=(x-i)**2+(d-j)**2
       if(l>=r*r)continue
       const f=power*(1-l/(r*r))/(l+y*y+1)
       if(f<=best[k]){second[k]=Math.max(second[k],f);continue}
       second[k]=best[k]
       best[k]=f
       data[4*k]=128+Math.round((x-i)*10)
       data[4*k+1]=128+Math.round((d-j)*10)
       data[4*k+2]=Math.round(y*255/8)
    }
 }
 for(let k=0;k<best.length;k++){
   const energy=Math.min(1,9*best[k],23*(best[k]-second[k]))
   data[4*k+3]=Math.round(energy*255)
 }
 const map=new T.DataTexture(data,w,h)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

function outdoor(){
 const bounds=[176,256,-90,-45]
 const {lamp:addLamp,cone,pool,glow,finish}=volume(...bounds)
 const lights=[]
 function lamp(x,d,y,power,radius,colour){
   addLamp(x,d,y,power,radius,colour)
   if(y>.9&&y<8)lights.push([x,d,y,power,radius||9])
 }
 const {sin,cos,PI}=Math
 for(const [x,d] of standards){
   lamp(x,d,4.27,4.61,10.44)
   for(let i=0;i<3;i++){
     const a=i*2*PI/3+.15
     glow(x+.62*cos(a),d+.62*sin(a),4.349,.293,2.16,.849)
   }
 }
 for(const [x,d,y] of brackets){
   lamp(x,d,y-.46,2.18,10.93,1)
   glow(x,d,y,.156,1.59,.82,1)
 }
 for(const [x,d,y] of convent){
   lamp(x,d,y,2.46,8.17)
   glow(x,d,y,.165,1.3,1.1,0,1)
 }
 for(const [x,d,y] of walkLamps){
   lamp(x,d,y,3.17,9.4)
   glow(x,d,y,.21,1.48,1,0,x< -40?2:d<0?3:4)
 }
 // The pair of down-facing LEDs meet the depth buffer just below
 // the two heads. Their owner can be hidden by a gallery view.
 for(const [i,[x,d,y,power,radius,colour]] of plazaLamps.entries()){
   lamp(x,d,y,power,radius,colour)
   for(const s of [-.575,.575])glow(x+(i<8?s:0),d+(i<8?0:s),y+.106,.123,1.58,.84,1,6)
 }
 arcades((x,d,y)=>glow(x,d,y,.129,1.042,.68,0,7))
 // Taxi bonnet beams. Only waiting cabs on the two cross streets have
 // their lamps on. Both the halos and the pools follow their actual yaw.
 for(const [x,d,a] of [[8.9,71.2,PI],[-31.4,70.56,PI],[-5,168,0]]){
   const dir=cos(a)
   for(const s of [-1,1]){
     const z=s*dir
     glow(x+(d===168?2.248:2.15)*dir,d+.51*z,.58,.082,.876,1.253,1)
     glow(x-(d===168?2.28:2.217)*dir,d+.479*z,.62,.076,.64,1,2)
     pool(x+3.7*dir,d+.53*z,.14,.38,2.37,1.13,1)
   }
 }

 // Monument, fountain and gazebo. Narrow uplights reach the statue but
 // leave the tall tree trunks dark above the plinth.
 for(let j=0;j<4;j++){
   let a=(j+.5)*PI/2
   cone(-19.63+2.34*cos(a),116.61+2.34*sin(a),.6,1.056,10.1,3.5,1)
   glow(-19.63+2.54*cos(a),116.61+2.54*sin(a),.8,.13,.9,.4,1)
 }
 pool(-19.63,116.61,8.41,1.89,3.82,4.41,1)
 pool(-19.63,116.61,4.4,.259,8.85,5.54)
 pool(17,117,1,.693,5,3.35,2)
 pool(-59.56,118,3.65,.721,6.56,5.86)
 for(const [x,d] of [[-27,76.91],[-11.53,83.1],[-27.45,156],[-13,156]]){
   cone(x+1.28,d,.36,1.682,9.842,4.228,1)
 }
 for(const d of [76.6,79.65]){
    lamp(-77.34,d,2.69,1.36,4.93,1)
    glow(-77.34,d,2.69,.041,.89,.59,0,5)
 }
 pool(-74.41,153.61,7.32,.72,8.09,4.39,1)
 for(const x of [-69,-54,-33,-3,26])pool(x,72.1,.1,.154,9.2,5,1)
 // Warm backlighting in the portales and a separate cool reflection
 // around the central basin in the Seminario San Luis courtyard.
 pool(-50.74,40.84,1.3,0.681,4.64,3.5,2)
 for(const [x,d] of [[-55,41],[-47,40.73]]){
   lamp(x,d,2.41,.781,4.56,1)
 }
 for(const x of [-60.12,-41.1])for(const d of [31,35,39,43,47,51]){
   cone(x,d,.421,1.01,11.1,3.316)
   pool(x,d,7.97,.56,3.213,3.76)
 }
 for(const d of [29.3,52.39])for(const x of [-58,-54,-50,-46,-42]){
   cone(x,d,.4,1.25,12.6,3.56)
   pool(x,d,7.92,.531,3.69,3.19)
 }
 for(let x=-69;x<=-30;x+=5.1){
   lamp(x,62.707,3.89,1.48,6.29)
   cone(x,63.15,5.3,.763,6.3,3)
 }
 for(const x of [-30.77,-49.93,-69.19]){
   const d=61.16-.023*(x+30.77)
   pool(x,d+2.72,12.68,.893,5.01,3.81,1)
   pool(x,d,15.88,.741,4.91,3.78,2)
 }
 // The strings of paper kites along Calle Santa Ana sag under the bulb
 // load. Use identical anchor positions to santa-ana.js in the light map.
 for(let j=0;j<16;j++){
   const d=60.211-j*3.317,h=4.178+.164*cos(j*1.715)
   lamp(-25.84,d,h-.38,1.57,8.035)
 }
 // Bracket spotlights on the north wall.
 for(const d of [63.809,57.514,50.37,43.306,34.776,26.263,18.61,11.037,1.446,-8.751]){
   const x=d>52?-24.549:-23.609
   cone(x,d,d>52?2.69:2.34,1.088,18,4.4)
 }
 // Flower market and El Carmen.
 for(const d of [-30.61,-27.03,-23.4])cone(51.87,d,.8,.91,15.6,4.92,1)
 for(const d of [-17.64,-12.2,-6.7])pool(43.84,d,2.51,.786,6.08,4.03)
 for(const d of [-16.3,-11,-5.8])pool(36.27,d,1.63,.69,5.24,3.1,1)
 // El Sagrario and the courthouse.
 for(const x of [-21,-14.33,-7,1.34,7.62,16.9,25.7]){
   cone(x,170.71,.47,1.025,14.33,5.751,1)
   pool(x,181.4,10.97,.82,5.441,3.72)
 }
 pool(4.22,173.51,15.78,.719,7.102,10.44,1)
 pool(4.22,173.91,23.36,.32,5.711,5.28,2)
 for(const y of [.51,9.84]){
   for(let j=0;j<8;j++){
     cone(48.84,187.126+j*4.83,y,1.784,12.16,5.326,1)
     cone(54.563+j*4.58,179.56,y,1.612,12.04,5.24,1)
   }
   cone(51.23,183.04,y,1.947,13.11,6.62)
 }
 pool(52.1,184.39,17.91,1.772,6.03,4.75,2)
 for(let x=-64;x< -30;x+=6.25)cone(x,171.5,.43,1,11.58,4.17)
 for(let d=78;d<168;d+=6.8){
   cone(d>144?-74.468:-76.63,d,.37,.741,14.58,4.77,1)
   cone(43.89,d,.49,.987,14.53,5.36,1)
 }

 // Catedral Nueva. Each storey has its own wash. The wide amber facade
 // gives way to cooler porcelain light on the glazed roofs.
 for(const s of [-1,1]){
   for(const x of [4.95,9.51,12.12,22.41]){
      cone(x*s,65.91,.64,1.86,15.47,5.991)
      cone(x*s,65.91,12.64,1.16,13.94,4.621)
   }
   pool(s*17.32,64.9,6.5,.623,6.1,8.4,1)
   for(const d of [53.93,64.42]){
      cone(s*24.35,d,.73,2.1,17.1,4.988)
      cone(s*24.35,d,12.91,1.86,15.2,5.131)
   }
   for(const d of [53.1,65.12])for(const x of [12.2,22.433]){
      cone(x*s,d,25.011,3.47,14.52,5.39,1)
   }
   // Each open belfry has a warm interior light, bracket lights at the
   // sill and a cooler rim along the top plate.
   lamp(s*17.32,59.11,27.373,3.11,8.46)
   pool(s*17.32,59.11,33.1,.267,9.856,4.683,2)
   for(const k of [-1,1]){
     const d=59.11+6.81*k
     cone(s*17.32,d,25.137,1.793,11.964,4.64)
     cone(s*(17.32+6.812*k),59.11,25.137,1.694,11.734,4.08)
   }
   pool(17.32*s,59.11,17.1,.907,7.46,6.3)
   pool(17.32*s,59.11,27.43,.85,7.73,8.1)
   for(let j=0;j<=6;j++){
      const d=-34.34+j*14.465
      cone(s*23.57,d,1.131,1.81,20.28,6.6)
      cone(s*23.57,d,12.75,1.126,10.638,5.341)
      pool(s*23.2,d+6.88,13.19,.49,9.51,12.75,1)
   }
 }
 for(let j=-4;j<=4;j++)cone(j*5.78,-34.541,.679,1.392,24,5.37)
 pool(0,65.93,10.44,.734,8.42,8.73,1)
 lamp(0,62.19,3.74,2.1,8.85)
 // Inside the open arch the colonnade is a separate reduced-depth model.
 // Light its sconces, carved bronze doors, and gilded altar in perspective.
 for(const s of [-1,1]){
   for(let i=0;i<6;i++){
     if(i===4)continue
     const d=57.929-i*4.477
     lamp(s*3.383,d,3.374,4.15,8.48)
     glow(s*3.383,d,3.374,.11,.87,1.14)
   }
   lamp(s*2.637,60.632,5.639,2.618,7.18,1)
 }
 pool(0,36.1,4.32,2.776,6.079,5.614,1)
 pool(0,57.19,6.21,.549,6.714,7.397)
 pool(0,66.42,12.62,.649,4.27,3.194,1)
 for(const x of [-17.3,17.3])lamp(x,64.194,3.74,1.615,8.21)
 pool(0,64.81,20.11,.517,8.91,6.06,1)
 pool(0,65.57,26.43,1.247,3.91,5.67,1)
 for(const d of [-26.764,1.814,30.737]){
   const main=d>0&&d<15
   const r=main?8.223:7.15,base=main?34.24:31.01
   for(let j=0;j<8;j++){
      const a=PI*j/4
      cone(r*cos(a),d+r*sin(a),24.48,1.339,9.48,5.35,1)
      pool(r*cos(a),d+r*sin(a),base+1.766,.418,4.95,6.39,2)
   }
   pool(0,d,base+4.71,.199,10.143,6.73,2)
   pool(0,d,base+9.04,.589,4.67,6.338,1)
 }
 const field=finish()
 field.specular=polishedStone(...bounds,lights)
 return field
}

// The western district occupies a second island in plan. Allocate it
// on its first dusk visit, so the main lighting grid can retain its metre
// spacing on GPUs whose largest 3D texture dimension is 256. The two grids
// overlap around Padre Aguirre and share the same fixture positions.
export function plazaField(){
 const bounds=[160,144,30,-163]
 const {lamp,cone,pool,finish}=volume(...bounds)
 for(const light of plazaLamps)lamp(...light)
 for(const light of plazaUplights)cone(...light)
 arcades((x,d,y)=>lamp(x,d,y,1.841,5.138))
 for(const [x,d,h] of convent)lamp(x,d,h,2.46,8.17)
 // The woven goods are sheltered behind the eaves. Small fittings
 // along the inside of each canopy warm alternate bays of the nine
 // market islands, without spilling onto the roofs.
 for(const [id,,corners] of district.blocks){
   if(id<1188758461||id>1188758469)continue
   for(let j=0;j<4;j++){
     const [x,d]=corners[j],[u,v]=corners[(j+1)%4]
     const span=Math.hypot(u-x,v-d),bays=Math.round(span/2.71)
     for(let i=0;i<bays;i++){
       if((i+2*j+id)%7===1)continue
       const t=(i+.5)/bays
       const power=.94+.253*Math.cos((id%10)*1.94+i*3.16+j)
       const X=x+(u-x)*t+.31*(v-d)/span,D=d+(v-d)*t-.31*(u-x)/span
       lamp(X,D,2.33,power,3.42,(i+j)%3?1:0)
     }
   }
 }
 // Low reflected light on the front of the scarlet lettering.
 for(let i=0;i<6;i++)lamp(107.08+i*1.719,-72.76,.84,.446,2.514,1)
 // Reflected amber under the cornice, and a cooler wash across
 // the clay-tiled clerestory below the tower.
 for(let i=0;i<6;i++){
   const d=-60.48-i*7.75
   pool(160.22-i*.474,d,11.96,.433,5.48,4.79,1)
   pool(155.68-i*.474,d,7.24,.293,6.89,5.94)
 }
 pool(166.12,-59.74,26.2,.507,8.04,6.49,1)
 pool(166.12,-59.74,29.51,.214,4.93,4.79,2)
 // Light from the underwater fittings grazes the three stone risers.
 pool(poolX,poolD,.24,.83,6.49,3.65,2)
 for(let j=0;j<8;j++){
   const a=j*Math.PI/4
   pool(poolX+3.27*Math.cos(a),poolD+3.27*Math.sin(a),.159,.516,2.47,1.28,1)
 }
 const field=finish()
 field.specular=polishedStone(...bounds,plazaLamps)
 return field
}

function indoor(){
 const {lamp,cone,pool,finish}=volume(56,108,-28,-35)
 // Light at the brass lanterns and a secondary bounce on the marble.
 for(let j=0;j<7;j++)for(const s of [-1,1]){
    const d=-21+j*14
    lamp(s*6.984,d,4.57,3.061,11.21)
    cone(s*8.651,d,10.993,1.021,11.34,5.789)
    pool(s*4.579,d,.611,.334,6.34,5.59)
    if(j<6){
       pool(s*18.8,d+7,8.64,.61,6.77,10.23,2)
       pool(s*15.66,d+7,1.4,.221,6.1,5.67)
       pool(0,d+7,26.47,.497,9.46,10.68,2)
    }
 }
 lamp(18.84,16.58,1.23,1.024,4.36)
 lamp(-17.76,17.83,2.32,1.045,5.116,1)
 for(const s of [-1,1]){
   lamp(4.588*s,-10.38,1.47,1.736,6.92)
   lamp(3.219*s,-19.31,1.36,1.804,6.35)
   cone(4.58*s,-15.12,2.401,1.325,15.47,6.42)
   pool(6.65*s,-11.73,11.02,.49,9.375,11.15,1)
 }
 pool(0,-15.51,3.21,.671,8.79,6.7,1)
 pool(0,-14.92,11.727,.75,7.61,7.52)
 pool(0,64.623,11.91,.591,10.49,14.12,1)
 return finish()
}

// One draw call for the glass halos. Each quad meets the depth buffer at
// the near rim of its fixture so street lamps don't shine through masonry.
export function lightField(scene,hour){
 const street=outdoor(),church=indoor(),lamps=street.bright
 const positions=[],corners=[],params=[],index=[]
 for(const [x,y,z,w,r,g,c] of lamps){
    const id=positions.length/3
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       positions.push(x,y,z)
       corners.push(u,v)
       params.push(w,r,g,c)
    }
    index.push(id,id+1,id+2,id,id+2,id+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('corner',new T.Float32BufferAttribute(corners,2))
 geo.setAttribute('flare',new T.Float32BufferAttribute(params,4))
 geo.setIndex(index)
 const mat=new T.ShaderMaterial({
   uniforms:{hour,activeSets:{value:new Float32Array([1,0,0,0,0,0,0,0])}},blending:T.AdditiveBlending,depthWrite:false,
   transparent:true,fog:false,toneMapped:false,
   vertexShader:`
    attribute vec2 corner;
    attribute vec4 flare;
    varying vec2 point;
    varying vec4 chroma;
    uniform float hour;
    uniform float activeSets[8];
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      int layer=int(floor(flare.w/3.));
      if(activeSets[layer]<.5){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float d=length(p.xyz);
      float extent=flare.y+.003*d;
      float tint=mod(flare.w,3.);
      vec3 warm=tint<.5?vec3(1.,.553,.188):tint<1.5?vec3(1.,.839,.61):vec3(1.,.076,.027);
      float gain=smoothstep(.58,1.91,d)*(1.-smoothstep(93.,177.,d));
      gain*=.28+.72*smoothstep(-.18,.63,(position.y-cameraPosition.y)/d);
      chroma=vec4(warm,flare.z*gain*(hour<1.5?.55:1.));
      p.xyz-=normalize(p.xyz)*flare.x;
      p.xy+=extent*corner;
      point=corner;
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec2 point;
    varying vec4 chroma;
    void main(){
       float q=dot(point,point);
       if(q>1.)discard;
       float r=sqrt(q);
       vec2 f=abs(point);
       float core=exp(-q*109.);
       float star=.143*exp(-min(f.x,f.y)*103.)*exp(-r*4.6);
       float bloom=(.29*exp(-r*4.7)+.31*exp(-r*13.))*(1.-q);
       gl_FragColor=vec4(mix(chroma.rgb,vec3(1.),core*.23),chroma.a*(bloom+star+core*.91));
    }`
 })
 const halo=new T.Mesh(geo,mat)
 halo.frustumCulled=false
 halo.name='Luces de Cuenca'
 halo.renderOrder=4
 scene.add(halo)
 return {street,church,halo}
}
