import * as T from 'three'
import {smooth} from './life-rig.js'

// Low-cost analytic contact patches. The light-facing silhouette follows
// the actual skinned joints, including lifted feet, elbows and seated poses.
// All residents contribute to one dynamic vertex buffer and one draw.
export function contactLayer(root,count){
 const capacity=count*21
 const geometry=new T.BufferGeometry(),index=[]
 for(let i=0;i<capacity;i++){
    const k=i*4
    index.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 const positions=new T.BufferAttribute(new Float32Array(capacity*12),3)
 const field=new T.BufferAttribute(new Float32Array(capacity*16),4)
 positions.setUsage(T.DynamicDrawUsage)
 field.setUsage(T.DynamicDrawUsage)
 geometry.setIndex(index);geometry.setAttribute('position',positions);geometry.setAttribute('field',field)
 const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec4 field;
      varying vec4 capsule;
      void main(){
        capsule=field;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 capsule;
      void main(){
        vec2 v=vec2(max(abs(capsule.x)-capsule.z,0.0),capsule.y);
        float f=(1.-smoothstep(.18,1.,length(v)))*capsule.w;
        gl_FragColor = vec4(.045,.026,.023,f);
      }`
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.name='Grounded footsteps'
 mesh.frustumCulled=false
 mesh.renderOrder=3
 root.add(mesh)
 let used=0,level,dirX,dirZ,strength,soften
 function start(p){
    used=0
    if(p.sky===1){dirX=-.45;dirZ=-1.36;strength=.54;soften=1.18}
    else if(p.sky===2){dirX=.65;dirZ=-.59;strength=.45;soften=1.32}
    else{dirX=.769;dirZ=-.548;strength=1;soften=1}
 }
 function shadow(ax,az,bx,bz,r,f){
    if(f<.007)return
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    const nx=len<1e-6?0:-dz*r/len,nz=len<1e-6?r:dx*r/len
    const a=len/(2*r),u=a+1
    for(let i=0;i<4;i++){
       const k=used++,s=i&1?1:-1,w=i&2?1:-1
       positions.setXYZ(k,(s>0?bx:ax)+s*nz+w*nx,level,(s>0?bz:az)-s*nx+w*nz)
       field.setXYZW(k,s*u,w,a,f)
    }
 }
 function project(a,b,r,f,amount){
   const p=a.matrixWorld.elements,q=b.matrixWorld.elements
   shadow(p[12]+dirX*(p[13]-level),p[14]+dirZ*(p[13]-level),
     q[12]+dirX*(q[13]-level),q[14]+dirZ*(q[13]-level),r*soften,f*amount)
 }
 function carried(prop,axis,low,high,r,alpha){
   const m=prop.matrixWorld.elements
   const x=m[12]+dirX*(m[13]-level),z=m[14]+dirZ*(m[13]-level)
   const dx=m[axis]+dirX*m[axis+1],dz=m[axis+2]+dirZ*m[axis+1]
   shadow(x+low*dx,z+low*dz,x+high*dx,z+high*dz,r*soften,alpha)
 }
 function resident(a){
   const {x,d,y,yaw,s,rig,distance}=a
   const {mesh:m,pelvis,head,limbs}=rig
   level=y+.006
   const c=Math.sin(yaw),l=Math.cos(yaw),size=s.scale
   const zone=s.seated?.41:s.skirt||s.prop==='basket'?.74:1
   const factor=strength*zone*smooth(54,43,distance)*(s.quiet||s.apron?.32:1)
   shadow(x,-d,x+.11*dirX,-d+.11*dirZ,.54*size,.24)
   if(distance>32){
     shadow(x,-d,x+1.5*dirX,-d+1.5*dirZ,.28*size,.32*factor)
     return
   }
   // Root is the identity transform. The object matrices are needed
   // before the renderer's normal scene update for the foot positions.
   m.updateWorldMatrix(false,true)
   for(let i=0;i<2;i++){
     const {foot,calf,thigh,arm,fore,wrist}=limbs[i]
     const p=foot.matrixWorld.elements,k=smooth(.239,.072,p[13]-level)
     const toe=.189*size
     shadow(p[12],p[14],p[12]-toe*c,p[14]-toe*l,.147*size,.55*k)
     project(foot,calf,.104,.27,factor)
     project(calf,thigh,s.skirt?.265:.147,.27,factor)
     project(arm,fore,.108,.22,factor)
     project(fore,wrist,.093,.21,factor)
   }
   project(pelvis,head,.283*size,.29,factor)
   if(rig.prop){
     if(s.prop==='basket'){
       carried(rig.prop,4,-346,-238,.189*size,.31*factor)
       carried(rig.prop,4,-250,0,.057*size,.14*factor)
     }else if(s.prop==='book'||s.prop==='folded')carried(rig.prop,0,-108,108,.122*size,.23*factor)
     else if(s.prop==='bouquet')carried(rig.prop,4,48,201,.11*size,.22*factor)
     else if(s.prop==='camera')carried(rig.prop,8,-94,0,.092*size,.21*factor)
   }
   const e=head.matrixWorld.elements,h=e[13]-level
   shadow(e[12]+h*dirX,e[14]+h*dirZ,e[12]+(h+.15)*dirX,e[14]+(h+.15)*dirZ,(s.hat?.19:.132)*soften,.27*factor)
 }
 function end(){
   mesh.visible=used>0
   geometry.setDrawRange(0,used*1.5)
   if(used){
     positions.clearUpdateRanges();field.clearUpdateRanges()
     positions.addUpdateRange(0,used*3);field.addUpdateRange(0,used*4)
     positions.needsUpdate=field.needsUpdate=true
   }
 }
 return {start,resident,end}
}
