import * as T from 'three'
import {random,tex} from './route.js'

// Local forward is -Z. The primaries fold behind the shorter secondaries
// on the upstroke. Keeping the shoulders and wrists independent also lets
// the same feathers close on the back of a bird on the pavement.
const {sin,cos,PI,max,min}=Math
const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b)
function mesh(build){
 const xyz=[],rgb=[],tri=[]
 const color=new T.Color()
 function vertex(p,c,k=1){
    xyz.push(...p);color.set(c).multiplyScalar(k)
    rgb.push(color.r,color.g,color.b)
 }
 function face(a,b,c,d,col){
   const n=xyz.length/3
   vertex(a,col,.75);vertex(b,col,.93);vertex(c,col);vertex(d,col,1.12)
   tri.push(n,n+1,n+2,n+2,n+3,n)
 }
 function body(x,y,z,w,h,l,pitch,col,n=8,m=5){
   let prev
   for(let i=0;i<=m;i++){
     let s=PI*(i/m-.5),base=xyz.length/3
     for(let j=0;j<n;j++){
       let a=j*2*PI/n,u=sin(s)*h,v=sin(a)*cos(s)*l
       vertex([x+w*cos(a)*cos(s),y+u*cos(pitch)-v*sin(pitch),z+u*sin(pitch)+v*cos(pitch)],col,.84+.2*sin(s))
       if(i){
         let k=base+j,t=base+(j+1)%n
         if(i<m)tri.push(k,t,prev+j)
         if(i>1)tri.push(prev+j,t,prev+(j+1)%n)
       }
     }
     prev=base
   }
 }
 build(body,face)
 const g=new T.BufferGeometry()
 g.setIndex(tri)
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 return g
}
function breast(o,q){
 o(0,0,0,.055,.061,.119,.22,0x9297a2,11,7)
 o(0,.019,-.073,.045,.048,.077,.91,0x58666b,9,6)
 o(0,.044,-.089,.041,.041,.038,.7,0x505b68,8,5)
 o(0,.071,-.102,.031,.035,.039,.18,0x5a616f)
 o(0,.066,-.144,.012,.009,.025,-.23,0x383031,6,3)
 o(0,.074,-.136,.011,.008,.012,0,0xd2cbbf,6,3)
 for(let side of [-1,1]){
    o(side*.029,.075,-.11,.004,.007,.007,0,0xd86425,6,3)
    o(side*.032,.075,-.11,.003,.004,.004,0,0x15100a,5,3)
    o(side*.031,.049,-.084,.012,.012,.026,.81,0x43706b,6,4)
    o(side*.035,.026,-.077,.011,.012,.029,.81,0x694667,6,4)
 }
 for(let i=-3;i<=3;i++){
   const a=i*.011,b=i*.014,z=.21-.002*i*i
   q([a-.008,.004,.072],[b-.008,-.029,z],[b+.008,-.029,z],[a+.008,.004,.072],i%2?0x434856:0x4a505a)
   q([a-.009,-.025,.168],[b-.008,-.03,z-.014],[b+.008,-.03,z-.014],[a+.009,-.025,.168],0x222631)
 }
}
function feet(o){
 for(let s of [-1,1]){
    o(s*.018,-.076,-.002,.004,.031,.003,-.12,0xae5548,5,3)
    o(s*.018,-.105,-.014,.005,.004,.021,0,0xb95748,5,3)
 }
}
function innerWing(o,q){
 o(.058,0,.004,.076,.018,.045,.08,0x929bab,9,5)
 for(let i=0;i<8;i++){
   const x=.016*i,hi=i*.0012
   q([x,hi,-.025],[x-.022,.002,.105],[x+.008,.001,.104],[x+.024,hi,-.026],i%2?0x69737d:0x79828e)
   for(const z of [.039,.069])q([x,.014,z],[x-.004,.012,z+.017],[x+.021,.013,z+.017],[x+.022,.014,z],0x242934)
 }
}
function outerWing(o,q){
 for(let i=0;i<10;i++){
   const f=i/9,x=.08+.119*sin(f*PI*.62),z=.137-.18*f,u=.041*f-.02
   q([0,.004,u-.03],[x,-.008,z-.014],[x+.007,-.012,z+.012],[0,.009,u+.026],i%2?0x515968:0x626b78)
   q([.01,.01,u-.029],[x*.39,.005,z*.38],[x*.42,.005,z*.38+.037],[0,.01,u+.029],i%2?0x78808c:0x8c98a6)
 }
}
export function flock(scene){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const all=[]
 function part(g,m=material){
    const b=new T.InstancedMesh(g,m,56)
    b.frustumCulled=false;b.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(b);all.push(b);return b
 }
 const base=part(mesh(breast)),legs=part(mesh(feet)),cover=part(mesh(innerWing)),tips=part(mesh(outerWing))
 const shade=part(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({
    map:tex(64,64,c=>{
       let g=c.createRadialGradient(32,32,0,32,32,32)
       g.addColorStop(0,'#110b06af');g.addColorStop(.32,'#241d1060');g.addColorStop(1,'#21140700')
       c.fillStyle=g;c.fillRect(0,0,64,64)
    }),transparent:true,depthWrite:false
 }))
 const birds=[],r=random(4512)
 // Each wave takes flight in response to an impact. The same event
 // timestamps drive the falling rubble, even while the runner stands still.
 for(const [source,x,d,y,n] of [[5,-4,74.2,.04,7],[7,-19.6,95.3,.055,6],[12,-19.6,158.6,.057,5],[-1,-21,66,26.8,9]]){
   for(let i=0;i<n;i++){
     const side=i%2?1:-1
     const c=r()
     birds.push({x:x+side*(.24+.36*i),d:d+(r()-.5)*2.61,y,source,side,
       delay:source===-1?-.66+r()*.3:.39+r()*.53,
       tilt:r()*2*PI,amplitude:2.22+r()*1.68,freq:39.3+r()*7.4,scale:.91+r()*.19,
       spread:.58+r()*1.08,velocity:5.2+r()*2.44,
       tint:new T.Color().setScalar(c<.11?1.72:.58+.54*c)})
   }
 }
 const p0=new T.Matrix4(),p1=new T.Matrix4(),p2=new T.Matrix4(),q=new T.Euler()
 function place(part,m,b){
   part.setMatrixAt(part.count,m);part.setColorAt(part.count++,b.tint)
 }
 return p=>{
   for(let m of all)m.count=0
   if(p.exterior||p.d>=31)for(let b of birds){
     const high=b.source<0
     if(high&&(!p.exterior||p.inspection||p.hero))continue
     if(!high&&(b.d+9<p.d||b.d>p.d+53||p.y>19))continue
     const start=p.impacts?.[b.source]??-1
     if(!high&&start<0&&!p.inspection&&p.distance>b.d+7)continue
     const u=high?p.qtime-b.delay:start>=0?p.t-start-b.delay:-1
     if(u>3.9||high&&u<0)continue
     const age=max(u,0),flap=sin(age*b.freq+b.tilt)
     const fly=smooth(-.06,.117,u),fold=1-fly
     const azimuth=b.side*(b.spread+.26*age),travel=b.velocity*(age-.23*(1-Math.exp(-age/.23)))
     const x=b.x+travel*sin(azimuth),d=b.d+travel*cos(azimuth)
     const y=b.y+.108*b.scale+b.amplitude*age+.031*flap*fly+.094*sin(min(1,age*3)*PI)
     const size=b.scale*(1-smooth(3,3.9,u))
     const yaw=-azimuth+(b.tilt-PI)*fold
     const pitch=fold*(.14+.18*sin(p.t*6+b.tilt))+.27*fly+.044*flap*fly
     p0.makeRotationFromEuler(q.set(pitch,yaw,-.21*b.side*fly,'YXZ')).scale(tmp.setScalar(size)).setPosition(x,y,-d)
     place(base,p0,b)
     if(u<.12)place(legs,p0,b)
     for(let side of [-1,1]){
       const elevation=fly*(.17+flap*1.15)+fold*(-.75)
       p1.makeRotationFromEuler(q.set(0,-.53*fold*side,side*elevation,'YZX')).scale(tmp.set(side*(1-.63*fold),1,1))
       p1.setPosition(.037*side,.031,-.044).premultiply(p0)
       place(cover,p1,b)
       const flex=.53*cos(age*b.freq+b.tilt)-.158
       p2.makeRotationFromEuler(q.set(.1*fly,-.97*fold-.12,flex*fly))
       p2.setPosition(.116,0,0).premultiply(p1)
       place(tips,p2,b)
     }
     if(!high&&y<1.9){
        const span=.45*(1-smooth(.5,1.9,y))
        shade.setMatrixAt(shade.count++,p0.makeScale(span,1,span*.73).setPosition(x+.21*y,b.y+.007,-d-.16*y))
     }
   }
   for(let m of all){
      m.visible=!!m.count
      if(m.visible){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
   }
 }
}
const tmp=new T.Vector3()
