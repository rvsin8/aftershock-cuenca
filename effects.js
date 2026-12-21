import * as T from 'three'
import {random,tex} from './route.js'
const sat=x=>Math.min(1,Math.max(x,0)),{sin,cos}=Math
import {path,hits} from './path.js'
export {hits}
export function debris(scene){
 const r=random(12)
 // Fractal variations in density and light within each plume.
 const cloud=tex(192,192,(c,w,h)=>{
  const img=c.createImageData(w,h), data=img.data, a=Float32Array.from({length:65536},r)
  const n=(x,y)=>a[(x&255)+((y&255)<<8)]
  function noise(x,y){
   let u=Math.floor(x),v=Math.floor(y),i=x-u,j=y-v
   i=i*i*(3-2*i);j=j*j*(3-2*j)
   return (n(u,v)*(1-i)+n(u+1,v)*i)*(1-j)+(n(u,v+1)*(1-i)+n(u+1,v+1)*i)*j
  }
  function f(x,y){return noise(x*4,y*4)*.41+noise(x*9,y*9)*.25+noise(x*19,y*19)*.16+noise(x*41,y*41)*.09+noise(x*96,y*96)*.09}
  for(let i=0;i<w*h;i++){
   let x=i%w/w,y=Math.floor(i/w)/h,l=f(x,y),v=1-Math.hypot(x-.5,y-.5)*2
   let b=180+72*(1-y)+96*(l-.5)+(l-f(x-.024,y-.025))*290
   data.set([b,b*.92,b*.81,sat((v*.93+(l-.52)*1.64-.09)*1.8)*sat(v*5)*255],4*i)
  }
  c.putImageData(img,0,0)
 })
 // A single alpha-blended batch keeps the dust cheap even when several
 // columns of masonry are falling in view at once.
 const countMax=128
 const g=new T.BufferGeometry(),coords=new Float32Array(12*countMax),rgb=new Float32Array(16*countMax)
 const uv=[],idx=[]
 for(let i=0;i<countMax;i++){
   const k=4*i;idx.push(k,k+1,k+2,k,k+2,k+3)
   uv.push(0,0,1,0,1,1,0,1)
 }
 g.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('color',new T.BufferAttribute(rgb,4).setUsage(T.DynamicDrawUsage))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 const plumes=new T.Mesh(g,new T.MeshBasicMaterial({map:cloud,vertexColors:true,transparent:true,depthWrite:false}))
 plumes.renderOrder=3;plumes.frustumCulled=false;scene.add(plumes)
 const smoke=[]
 const right=new T.Vector3(),up=new T.Vector3(),rotation=new T.Euler()
 function drawDust(p){
   rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
   right.set(1,0,0).applyEuler(rotation)
   up.set(0,1,0).applyEuler(rotation)
   smoke.sort((a,b)=>b.distance-a.distance)
   let n=0
   for(let z of smoke){
     const {x,y,d,w,h,a,f,c}=z
     const opacity=f*sat((Math.sqrt(z.distance)-.15)*.9)
     if(opacity<.005||n>=countMax)continue
     const u=cos(a),v=sin(a)
     for(let i=0;i<4;i++){
       const dx=(i===1||i===2?.5:-.5)*w,dy=(i<2?-.5:.5)*h
       const vx=u*dx-v*dy,vy=v*dx+u*dy
       const k=n*4+i
       coords[3*k]=x+vx*right.x+vy*up.x
       coords[3*k+1]=y+vx*right.y+vy*up.y
       coords[3*k+2]=-d+vx*right.z+vy*up.z
       const s=c*(i<2?.77:1.08)
       rgb[4*k]=s;rgb[4*k+1]=s*.975;rgb[4*k+2]=s*.928;rgb[4*k+3]=opacity
     }
     n++
   }
   g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true
   g.setDrawRange(0,n*6)
   plumes.visible=n>0
 }
 function rockGeometry(kind){
   const geo=kind===0?new T.DodecahedronGeometry(1):kind===1?new T.IcosahedronGeometry(1):new T.OctahedronGeometry(1)
   const pos=geo.attributes.position,col=[]
   for(let j=0;j<pos.count;j++){
     let x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
     const s=.81+.193*cos(x*11+y*5+z*13+kind)
     pos.setXYZ(j,(x*s+.19*z)*.61,y*(s+.12*x)*.65,z*(s-.09*y)*.73)
     const f=.62+.27*(1+y)+.12*r()
     col.push(f,f*.99,f*.97)
   }
   geo.computeVertexNormals()
   geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
   return geo
 }
 const grain=tex(128,128,(c,w,h)=>{
   c.fillStyle='#ebebe6';c.fillRect(0,0,w,h)
   for(let i=0;i<3200;i++){c.fillStyle=r()<.52?'#21170727':'#fff7e2ce';c.fillRect(r()*128,r()*128,.3+r()*3,.5+r()*.92)}
 })
 const metal=new T.MeshPhongMaterial({map:grain,vertexColors:true,specular:0x796244,shininess:38})
 const matte=new T.MeshLambertMaterial({map:grain,vertexColors:true})
 const batches=[128,185,310].map((k,i)=>{
   const o=new T.InstancedMesh(rockGeometry(i),i===2?metal:matte,k)
   o.setColorAt(0,new T.Color(0xffffff));o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.frustumCulled=false;scene.add(o);o.count=0
   return o
 })
 const patina=[0x8e4c31,0xdcc49d,0xaa5630,0x665349,0x4f4031,0xecdbbf,0x987653,0xb39f89,0xa69982,0xf3d395,0xbe7349,0x86776a,0x63452e,0x8e907b].map(c=>new T.Color(c))
 const shade=tex(64,64,c=>{
   let s=c.createRadialGradient(32,32,0,32,32,32)
   s.addColorStop(0,'rgba(17,10,6,.58)');s.addColorStop(.55,'rgba(24,19,17,.27)');s.addColorStop(1,'rgba(31,25,22,0)')
   c.fillStyle=s;c.fillRect(0,0,64,64)
 })
 const shadowMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shade,depthWrite:false,transparent:true}),145)
 shadowMesh.frustumCulled=false;shadowMesh.count=0
 scene.add(shadowMesh)
 const a=new T.Object3D()
 function rock(kind,color,x,y,z,s,sy,sz,phi,psi,rho){
    const batch=batches[kind]
    if(batch.count>=batch.instanceMatrix.count)return
    a.position.set(x,y,-z);a.scale.set(s,sy,sz);a.rotation.set(phi,psi,rho);a.updateMatrix()
    batch.setColorAt(batch.count,color)
    batch.setMatrixAt(batch.count++,a.matrix)
 }
 function shadow(x,y,d,w){
    if(shadowMesh.count>=145)return
    a.position.set(x,y,-d);a.scale.set(w,1,w);a.rotation.set(0,0,0);a.updateMatrix()
    shadowMesh.setMatrixAt(shadowMesh.count++,a.matrix)
 }
 const bits=Array.from({length:1024},()=>Array.from({length:12},()=>r()))
 const far=[[34,7,41,.12],[-46,7,42,.14],[-48,10,169,.92],[45,12,107,.9],[-76,8,124,.25],[24,9,175,.42],[-10,8,200,1.3]]
 const sites=hits.map(([start,side,s])=>({start,side,s,...path(s,side),h:s<64?0:(s<82?.021:.052)}))
 // Two restitution phases followed by friction. Animation follows mission
 // time independently of the runner, including during a ledge hold.
 function trajectory(t,h,v){
   const g=9.81,vel=Math.sqrt(v*v+2*g*h),t0=(v+vel)/g
   if(t<t0)return {dy:h+t*(v-g*t*.5),along:t,spin:t}
   let dt=t-t0
   const kick=.238*vel,bounce=2*kick/g
   if(dt<bounce)return {dy:dt*(kick-g*dt*.5),along:t0+dt*.53,spin:t0+dt*.7}
   dt-=bounce
   const hop=kick*.28
   return {dy:Math.max(0,dt*(hop-g*dt*.5)),along:t0+bounce*.53+.058*(1-Math.exp(-dt*5)),spin:t0+bounce*.7+.114*(1-Math.exp(-dt*4))}
 }
 return (p)=>{
   const {x:cx,y:cy,d,t,qtime,quake,distance=d,hero=false,exterior=false,impacts}=p
   smoke.length=0
   for(let q of batches)q.count=0
   shadowMesh.count=0
   function puff(x,y,z,w,angle,opacity,h=w,tone=1){
    if(opacity<.005||w<=0)return
    const distance=(x-cx)**2+(y-cy)**2+(z-d)**2
    smoke.push({x,y,d:z,w,h,a:angle,f:opacity,c:tone,distance})
   }
   if(quake>0){
     for(let f=0;f<far.length;f++){
       const [x,y,z,delay]=far[f]
       if(!exterior&&(z<d-38||z>d+145||d<42))continue
       const age=hero?4:Math.max(0,qtime-delay)
       for(let i=0;i<8;i++){
         const [a,b,c,u,v]=bits[i+f*8],amount=sat((age-i*.056)*(1.1-a*.34))
         const size=(14+18*a)*amount*((p.roof||p.south)?.55:1)
         const drift=(hero?0:Math.min(18,age*.8))
         puff(x+(b-.5)*14*amount+sin(t*.36+i)*2+drift,y+amount*(.7+i*1.91+age*.33+sin(i*.8+t*.67)),z+c*7,size,.6-u*1.2+t*.049,amount*(hero?.54:(p.roof||p.south)?.39:.71),size*(1+.3*v),.76+.37*b)
       }
     }
     if(!exterior&&d<32){
       for(let i=0;i<13;i++){
         const u=sat((qtime-.83-i*.055)*1.3),[b,c,v]=bits[i]
         puff((i%2?-4:4)+sin(t*.38+i)*1.1,1+4*c+sin(i+t*.19),b*22+7,u*6,.5*sin(i+t*.43),u*.37,6,.95+.24*v)
       }
     }
     if(!exterior)for(let site=0;site<sites.length;site++){
       const {start,side,s,x,d:z,h}=sites[site]
       const age=impacts?.[site]>=0?t-impacts[site]:-1
       if(age<0||age>4.8||distance>s+6)continue
       const sign=Math.sign(side),out=z>64
       for(let i=0;i<16;i++){
         const [b,c,v,f,a,l]=bits[site*15+i],u=Math.max(age-i*.024,0)
         const w=(out?1:.86)*(2.6+f*3.2)*Math.sqrt(u)
         puff(x-sign*c*u*1.9,h+.22+u*(b*3.1+.81),z+(v-.5)*5.6,w,b+u*(.17+l*.32),sat(u*7)*sat((2.86-u)*.87)*(.29+.38*a),w*(.8+l*.4),.77+b*.43)
       }
       for(let i=0;i<135;i++){
         const [b,c,v,f,g0,delay,k,j,rx,rz0,rh,tone]=bits[(site*149+i)%795]
         const u=age-.24*delay
         if(u<0)continue
         const l=.027+b**4.8*(out?.457:.322)
         const shape=l>.22?0:l>.074?1:2
         const impulse=out?7.86:5.95
         const {dy,along,spin}=trajectory(u,.09+c*1.71,impulse*(v-.13))
         const wide=l*(.54+j*.76),thick=l*(.39+rx*.3)
         const px=x-sign*(along*(.78+f*(out?3.83:2.93))+(g0-.5)*2.56)
         const pz=z+(rz0-.5)*(2.2+5.39*along),py=h+dy+thick*.55
         const range=hypot3(px-cx,py-cy,pz-d)
         if(range<.48||pz<d-2)continue
         const fade=sat((range-.48)*2)*sat((4.72-age)*2.5)
         if(fade<=0)continue
         const a=l*fade
         rock(shape,patina[Math.floor(tone*patina.length)],px,py,pz,a,thick*fade,wide*fade,spin*(k*11+2),spin*(j*9-1.5),spin*rh*5.67)
         if(l>.116&&dy<1.52)shadow(px+dy*.41,h+.012,pz+dy*.16,l*2.75*fade*sat(1-dy*.58))
       }
     }
     // Fine spalls hang in the shafts of light and settle past the camera.
     if(!exterior){
       for(let i=0;i<182;i++){
         const [b,c,v,f,g0,h,k,j]=bits[i+826],x=(b-.5)*23,dz=(f*40-distance%40+40)%40
         let y=((v*15-t*(1.45+c*1.9)+15000)%15),size=.009+g0**5*.113
         if(dz<1.68)continue
         const pt=path(distance+dz,x+sin(t+c*3))
         rock(2,patina[i%patina.length],pt.x,y,pt.d,size,size*.19,size*1.19,t*k*5,j*7+t,t*.8)
       }
     }
   }
   for(let batch of batches){
     batch.visible=batch.count>0
     if(batch.visible){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true}
   }
   shadowMesh.visible=shadowMesh.count>0
   if(shadowMesh.visible)shadowMesh.instanceMatrix.needsUpdate=true
   drawDust(p)
 }
}
const hypot3=(x,y,z)=>Math.sqrt(x*x+y*y+z*z)
