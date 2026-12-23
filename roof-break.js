import * as T from 'three'
import {random,tex} from './route.js'
import {quakes,swings,path,grade,clamp,smooth} from './roof-path.js'

// Fragments of slate, copper and fired brick thrown from either edge of
// the catwalk. Simulation is analytical so scrubbing a replay and jumping
// back to a checkpoint never leaves a cloud or a bouncing brick behind.
export function fragments(root,material,geometry){
 const r=random(93821)
 const {min,sin,cos,sqrt,exp}=Math
 const chip=geometry||new T.IcosahedronGeometry(.643)
 const points=chip.attributes.position
 if(geometry)chip.scale(.7,.7,.7)
 else for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
    const scale=.8+.26*sin(7*x+3*y+8*z)
    points.setXYZ(i,(x+y*.235)*scale,y*scale,z*scale)
 }
 if(!geometry)chip.computeVertexNormals()
 const debris=new T.InstancedMesh(chip,material||new T.MeshLambertMaterial(),232)
 debris.instanceMatrix.setUsage(T.DynamicDrawUsage)
 debris.frustumCulled=false;debris.name='Ceramic spalls and falling plaster'
 root.add(debris)
 const dust=tex(128,128,(ctx,w,h)=>{
   const pixels=ctx.createImageData(w,h)
   const sample=Float32Array.from({length:128*128},r)
   function noise(x,y){
      const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
      const read=(x,y)=>sample[(x&127)+((y&127)<<7)]
      return (read(a,b)*(1-u)+read(a+1,b)*u)*(1-v)+(read(a,b+1)*(1-u)+read(a+1,b+1)*u)*v
   }
   for(let x=0;x<w;x++)for(let y=0;y<h;y++){
      const f=.52*noise(x/25,y/25)+.27*noise(x/12,y/12)+.15*noise(x/5,y/5)+.06*r()
      const k=201+(f-.5)*94-28*(y/h-.5),d=1-Math.hypot(x/w-.5,y/h-.5)*2.05
      const opacity=clamp(1.2*d+.98*f-.49)*smooth(0,.36,d)
      pixels.data.set([k*1.06,k*.943,k*.803,opacity*255],4*(y*w+x))
   }
   ctx.putImageData(pixels,0,0)
 })
 const count=72,smoke=new T.BufferGeometry(),coord=new T.BufferAttribute(new Float32Array(count*12),3).setUsage(T.DynamicDrawUsage)
 const rgba=new T.BufferAttribute(new Float32Array(count*16),4).setUsage(T.DynamicDrawUsage)
 const uv=[],index=[]
 for(let j=0;j<count;j++){
   const u=4*j
   index.push(u,u+1,u+2,u+2,u+3,u)
   uv.push(0,0,1,0,1,1,0,1)
 }
 smoke.setIndex(index)
 smoke.setAttribute('position',coord);smoke.setAttribute('color',rgba)
 smoke.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const plumes=new T.Mesh(smoke,new T.MeshBasicMaterial({map:dust,transparent:true,depthWrite:false,vertexColors:true}))
 plumes.frustumCulled=false;plumes.renderOrder=4;plumes.name='Lime dust'
 root.add(plumes)
 const course=quakes.map(({sign,site:marker,kind},i)=>{
   const gate=kind==='hoist',gap=kind==='gap'
   const point=path(marker)
   const palette=(gate?[0xa9774f,0xa8956a,0x864529,0xc17f52,0x443a33]:i<5?
      [0xaa7857,0xb78d6b,0x7b715c,0xc1a47b,0xd6b896,0x986744]:
      [0xba663c,0x693622,0x8a462d,0xe6bb92,0xbd7548,0x642b13]).map(c=>new T.Color(c))
   return {point,marker,i,delay:gate?.346:gap?.182:0,yaw:cos(point.yaw),cross:sin(point.yaw),
    particles:Array.from({length:47},(_,j)=>{
      const hand=(gate||gap)&&j%2===0?-sign:sign
      const spread=gate?1.54:gap?2.31:2.78
      const y=gate?.8+r()*.42:.13+r()*(gap?.46:1.65)
      const vy=(gate?3.38:gap?4.6:6.3)*r()-.41
      const t=(vy+sqrt(vy*vy+2*9.81*y))/9.81
      return {vx:-(.274+spread*r())*hand,vz:(r()-.734)*2.91,vy,
           x:hand*(r()*.59+(gate?2.06:2.53)),z:(r()-.5)*1.92,
           y,t,bounce:.226*(9.81*t-vy),spin:(r()-.49)*14.7,
           size:.031+(gate?.177:.342)*r()**4,ratio:.3+r()*.69,
           start:r()*.237,color:palette[Math.floor(palette.length*r())]}
    }),
    wisps:Array.from({length:11},(_,j)=>{
      const hand=(gate||gap)&&j%2===0?-sign:sign
      return {x:hand*(1.98+r()*1.36),z:(r()-.54)*2.92,start:r()*.214,vx:-hand*(.25+.772*r()),
              lift:r()*1.58,y:r()*(gate?.29:.889),rot:(r()-.47)*1.43,
              size:(gate?.71:gap?.861:1.05)*(2.38+r()*1.71),tone:r()*.303+.69}
    })}
 })
 const dummy=new T.Object3D(),right=new T.Vector3(),up=new T.Vector3(),orientation=new T.Euler()
 const clouds=[]
 const slope=course.map(e=>grade(e.marker))
 const solid=s=>!swings.some(b=>s>b.s&&s<b.s+b.deck)&&!(s>148&&s<151.42||s>279&&s<282.42)
 return p=>{
    debris.count=0
    clouds.length=0
    orientation.set(p.pitch,p.yaw,p.roll,'YXZ')
    right.set(1,0,0).applyEuler(orientation);up.set(0,1,0).applyEuler(orientation)
    for(const {i,marker,point,delay,particles,wisps,yaw,cross} of course){
       const stamp=p.impacts?.[i]??-1
       const age=stamp>=0?p.t-stamp-delay:-1
       if(age<0||age>4.52||p.distance>marker+6.25)continue
       for(const q of particles){
          const t=age-q.start
          if(t<0||debris.count>=debris.instanceMatrix.count)continue
          const fly=min(t,q.t),hop=t-fly
          const bounce=min(hop,q.bounce*2/9.81)
          const flight=fly+bounce*.454+.136*(1-exp(-hop*6.8))
          const a=q.x+q.vx*flight,b=q.z+q.vz*flight
          const x=point.x+a*yaw-b*cross,d=point.d+a*cross+b*yaw
          const board=solid(marker+b)&&Math.abs(a)<2.964
          const height=board?q.y+fly*(q.vy-4.905*fly)+bounce*(q.bounce-4.905*bounce):
            q.y+t*(q.vy-4.905*t)
          const y=point.y+height+slope[i]*b+q.size*.208
          const range=(x-p.x)**2+(y-p.y)**2+(d-p.d)**2
          if(range<.36||height< -9)continue
          const size=q.size*smooth(.36,1.2,range)*smooth(4.52,3.28,age)
          const roll=(flight+.11)*q.spin
          dummy.position.set(x,y,-d)
          dummy.scale.set(size,size*.466,size*q.ratio)
          dummy.rotation.set(roll,roll*1.78,roll*.361)
          dummy.updateMatrix()
          debris.setMatrixAt(debris.count,dummy.matrix)
          debris.setColorAt(debris.count++,q.color)
       }
       if(age>2.71)continue
       for(const v of wisps){
          const t=age-v.start
          if(t<=0||t>=2.41)continue
          const a=v.x+v.vx*t,b=v.z-.514*t
          const x=point.x+a*yaw-b*cross,d=point.d+a*cross+b*yaw
          const y=point.y+v.y+v.lift*t+t*.36
          const range=(x-p.x)**2+(y-p.y)**2+(d-p.d)**2
          const opacity=.28*smooth(0,.18,t)*smooth(2.41,.935,t)*smooth(.71,7,range)
          if(opacity<.01)continue
          clouds.push({x,y,d,range,opacity,tone:v.tone,width:v.size*sqrt(t)*.707,a:v.rot+t*.364})
       }
    }
    debris.visible=debris.count>0
    if(debris.count){
      debris.instanceMatrix.needsUpdate=true;debris.instanceColor.needsUpdate=true
    }
    plumes.visible=clouds.length!==0
    if(!plumes.visible)return
    clouds.sort((a,b)=>b.range-a.range)
    const n=min(count,clouds.length)
    for(let i=0;i<n;i++){
       const q=clouds[i],ca=cos(q.a)*q.width,sa=sin(q.a)*q.width
       for(let k=0;k<4;k++){
          const m=k===0||k===3?-1:1,l=k<2?-1:1
          const u=m*ca-l*sa,v=m*sa+l*ca
          coord.setXYZ(i*4+k,q.x+right.x*u+up.x*v,q.y+right.y*u+up.y*v,-q.d+right.z*u+up.z*v)
          rgba.setXYZW(i*4+k,q.tone,q.tone,q.tone,q.opacity)
       }
    }
    coord.needsUpdate=rgba.needsUpdate=true
    smoke.setDrawRange(0,n*6)
 }
}
