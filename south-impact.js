import * as T from 'three'
import {quakes,path,grade,sections,clamp,smooth} from './south-path.js'
import {random} from './south-kit.js'

const {PI,cos,sin,exp,abs,max,min,sqrt,floor}=Math

// A fractured ceramic scale. Duplicate the faces before displacing their
// common corners so highlights break at each chipped edge.
function fragment(){
  const g=new T.IcosahedronGeometry(.617),pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),s=1+.194*sin(4*x+8*y+7*z)
    pos.setXYZ(i,x*s+.21*y,y*s+.163*z,z*s)
  }
  g.computeVertexNormals()
  return g
}
function mist(r){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'),pixels=ctx.createImageData(128,128)
  const field=Float32Array.from({length:128*128},r)
  function noise(x,y){
    const u=floor(x),v=floor(y),i=smooth(u,u+1,x),j=smooth(v,v+1,y)
    const n=(a,b)=>field[(a&127)+(b&127)*128]
    return (n(u,v)*(1-i)+n(u+1,v)*i)*(1-j)+(n(u,v+1)*(1-i)+n(u+1,v+1)*i)*j
  }
  function grain(x,y){
    return noise(x/23,y/23)*.49+noise(x/11,y/11)*.29+noise(x/5,y/5)*.146+noise(x/2,y/2)*.074
  }
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const n=grain(x,y)
    const radius=1-Math.hypot(x-64,y-64)/63
    const light=226-y*.42+n*31+(n-grain(x-.9,y+1.6))*262
    const alpha=clamp(radius+(n-.49)*1.6)*smooth(0,.41,radius)
    pixels.data.set([light,light*.974,light*.923,255*alpha],(x+128*y)*4)
  }
  ctx.putImageData(pixels,0,0)
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

export function impact(root,compact){
  const r=random(739482)
  const chips=new T.InstancedMesh(fragment(),new T.MeshLambertMaterial(),216)
  const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:mist(r)})
  const mistMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,54)
  const fades=new T.InstancedBufferAttribute(new Float32Array(54),1).setUsage(T.DynamicDrawUsage)
  mistMesh.geometry.setAttribute('fade',fades)
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute float fade;varying float vFade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFade=fade;')
    s.fragmentShader='varying float vFade;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=vFade;\n#include <opaque_fragment>')
  }
  mistMesh.renderOrder=4
  for(const f of [chips,mistMesh]){
    f.name=f===chips?'Fragmentos y pétalos':'Polvareda'
    f.instanceMatrix.setUsage(T.DynamicDrawUsage)
    f.setColorAt(0,new T.Color())
    f.instanceColor.setUsage(T.DynamicDrawUsage)
    f.frustumCulled=false
    root.add(f)
  }
  const sites=quakes.map(({site,kind,sign},i)=>{
    const gate=kind==='hoist'||kind==='awning',gap=kind==='gap',petals=kind==='flowers',water=kind==='water'
    const wall=kind==='roof'||!kind
    const palette=(petals?[0xf63850,0xf14572,0xffdd25,0xff8722,0xececc7,0x73a746]:
      water?[0x91d8de,0xa9cfe2,0x4083ad,0xc9e9ee]:
      gate||gap?[0xad6839,0xd8914f,0xb3957e,0x857969,0x463832]:
      [0xa84b27,0xe5a572,0xdacfaf,0x814127,0xd77750,0xd7bc9a]).map(v=>new T.Color(v))
    const cloud=water?0xbedef4:petals?0xfaf0c8:0xe4c09d
    const dustCount=compact?8:14,count=compact?47:78
    const p=path(site)
    if(site===109)p.y=11.09
    if(site===271)p.y=2.02
    if(site===351)p.y=.09
    const gravity=petals?4.37:9.81
    const motes=Array.from({length:dustCount+count},(_,q)=>{
      const plume=q<dustCount
      const side=gate||gap||petals||kind==='pinnacle'?q%2?1:-1:sign
      const x=side*(wall||gate?2.671+rand(.614):.253+rand(2.191))
      const d=rand(2.48)-1.24
      const y=plume?.228+rand(.74):.094+rand(wall?2.69:gate?1.27:.96)
      const vy=plume?.52+rand(1.35):rand(petals?5.34:gap?3.61:6.811)-.29
      const vx=-side*(.233+rand(plume?.824:2.92))
      const vz=rand(plume?1.3:3.25)-(plume?.712:1.94)
      const stop=(vy+sqrt(vy*vy+2*y*gravity))/gravity
      const lift=(gravity*stop-vy)*.29
      const scale=plume?(water?1.76:2.92)+rand(1.85):petals?.078+rand(.113):water?.015+rand(.087):.032+r()**4*(gap?.386:gate?.186:.281)
      const tint=plume?new T.Color(cloud).multiplyScalar(.76+rand(.408)):palette[floor(rand(palette.length))]
      return {plume,x,d,y,vx,vy,vz,scale,tint,stop,lift,spin:rand(23)-11.5,delay:rand(.282),alpha:water?.166:petals?.128:.319}
    })
    return {i,site,p,gravity,motes,delay:gate?.403:gap?.188:water?.398:0,gap,petals,water}
    function rand(n){return r()*n}
  })
  const obj=new T.Object3D(),clouds=[]
  return state=>{
    chips.count=mistMesh.count=clouds.length=0
    const {t,x:cx,y:cy,d:cd,distance}=state
    for(const {i,p,site,gravity,delay,motes,gap,petals,water} of sites){
      const stamp=state.impacts[i],age=t-stamp-delay
      if(stamp<0||age<0||age>3.72||distance>site+7.4)continue
      for(const q of motes){
        const u=age-q.delay
        if(u<=0)continue
        const hop=max(0,u-q.stop)
        const fall=min(u,q.stop),up=min(hop,q.lift*2/gravity)
        const slide=fall+up*.613+.116*(1-exp(-hop*5))
        const spread=q.plume?u:slide
        const a=q.x+spread*q.vx,b=q.d+spread*q.vz
        const x=p.x+a*cos(p.yaw)-b*sin(p.yaw),d=p.d+a*sin(p.yaw)+b*cos(p.yaw)
        let y=p.y+q.y+u*q.vy
        if(!q.plume){
          const platform=!gap&&abs(a)<2.98&&sections.some(([l,r])=>site+b>=l&&site+b<=r)
          y=platform?p.y+grade(site+b)*b+q.y+fall*(q.vy-.5*gravity*fall)+up*(q.lift-.5*gravity*up)+q.scale*.183:y-.5*gravity*u*u
        }
        const r=(x-cx)**2+(y-cy)**2+(d-cd)**2
        if(r<.332||y<-.2)continue
        if(q.plume){
          const alpha=q.alpha*smooth(0,.152,u)*smooth(2.185,.619,u)*smooth(1.5,9,r)
          if(alpha>.011)clouds.push({x,y,d,r,alpha,q,u})
        }else if(chips.count<216){
          const scale=q.scale*smooth(.332,1.217,r)*smooth(3.72,2.518,age)
          const spin=q.spin*slide
          obj.position.set(x,y,-d)
          obj.scale.set(scale,scale*(petals?.191:.453),scale*(water?.57:.82))
          obj.rotation.set(spin,spin*1.421,spin*.842)
          obj.updateMatrix()
          chips.setMatrixAt(chips.count,obj.matrix)
          chips.setColorAt(chips.count++,q.tint)
        }
      }
    }
    clouds.sort((a,b)=>b.r-a.r)
    for(const {x,y,d,alpha,q,u} of clouds){
      if(mistMesh.count>=54)break
      obj.position.set(x,y,-d)
      obj.rotation.set(state.pitch,state.yaw,state.roll+q.spin*(.53+.037*u),'YXZ')
      obj.scale.setScalar(q.scale*sqrt(u))
      obj.updateMatrix()
      mistMesh.setMatrixAt(mistMesh.count,obj.matrix)
      fades.setX(mistMesh.count,alpha)
      mistMesh.setColorAt(mistMesh.count++,q.tint)
    }
    if(mistMesh.count)fades.needsUpdate=true
    for(const f of [chips,mistMesh]){
      f.visible=f.count>0
      if(f.visible)f.instanceMatrix.needsUpdate=f.instanceColor.needsUpdate=true
    }
  }
}
