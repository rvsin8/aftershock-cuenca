import * as T from 'three'
import mapped from './mapped.json'

// Local coordinates [south, east, height] in metres. Paths and perimeter
// projected from the OpenStreetMap geometry. Garden edges are offset from
// those centre lines, with extra room at the two playable turns.
const pi=Math.PI, tau=pi*2
const center=[-19.63,116.61]
const way=n=>mapped.find(([id])=>String(id)===String(n))[2]
const move=(p,a,r)=>[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)]
const up=(p,y)=>[p[0],p[1],y]
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const angle=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])
const circle=(p,r,n=48)=>Array.from({length:n},(_,i)=>move(p,i*tau/n,r))
const rect=(p,w,d,a=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>move(move(p,a,w*u/2),a+pi/2,d*v/2))
const tint=(hex,f)=>new T.Color(hex).multiplyScalar(f)
const uv1=[0,0,1,0,1,1,0,1]
function clip(poly,test) {
  const out=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],u=test(a),v=test(b)
    if(u>=0)out.push(a)
    if((u<0)!=(v<0))out.push(mix(a,b,u/(u-v)))
  }
  return out
}
function inside([x,z],poly) {
  let yes=false
  for(let i=0;i<poly.length;i++) {
    const [u,v]=poly[i],[a,b]=poly[(i+1)%poly.length]
    if((z<v)!=(z<b)&&x<(a-u)*(z-v)/(b-v)+u)yes=!yes
  }
  return yes
}
function edgeDistance(p,poly) {
  let distance=1e9
  for(let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length]
    const t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/Math.max(.0001,len(a,b)**2)
    distance=Math.min(distance,len(p,mix(a,b,Math.min(1,Math.max(0,t)))))
  }
  return distance
}

function surface(w,h,draw,repeat=true) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'))
  const tex=new T.CanvasTexture(c)
  if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
function rng(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
// A family of repeating tile textures built here keeps the package offline.
// Draw every joint, spall and highlight in stone space so detail remains
// stable through a slide or a jump. The centreline grids align to the paths.
function grain(c,r,amount,spots=0){
  const {width:w,height:h}=c.canvas,img=c.getImageData(0,0,w,h),data=img.data
  for(let i=0;i<data.length;i+=4){
    let v=(r()+r()-1)*amount
    if(spots&&r()<spots)v*=3.8
    data[i]+=v;data[i+1]+=v;data[i+2]+=v
  }
  c.putImageData(img,0,0)
}
function paving(plaza) {
  const r=rng(plaza?143:91)
  const n=plaza?1536:1024,count=plaza?32:28,w=n/count,h=plaza?w:w*.5
  const tex=surface(n,n,c=>{
    c.fillStyle=plaza?'#736d64':'#413e40';c.fillRect(0,0,n,n)
    for(let j=0;j<n/h;j++) for(let i=plaza?0:-1;i<count;i++){
      const x=(i+(plaza?0:j%2*.5))*w,y=j*h
      const dx=Math.abs((i+8)%16-7.5),dy=Math.abs((j+8)%16-7.5)
      const ring=Math.max(dx,dy)
      const rose=plaza&&(ring===2.5||ring===5.5)
      const base=rose?[166,123,102]:plaza?[163,165,161]:[88,83,82]
      const value=r()*18-6+r()*7+(r()<.075?-14:0)
      const tone=r()*9-4
      c.save();c.translate(x,y);c.rotate((r()-.5)*.007)
      const points=[[.6+r()*.4,.5],[w-.5,.5+r()*.6],[w-.75,h-.81],[.68,h-.7]]
      c.beginPath()
      for(let k=0;k<4;k++){
        const a=points[k],b=points[(k+1)%4]
        c.lineTo(...mix(a,b,.012))
        if(r()<.36){
          const f=.12+.65*r(),p=mix(a,b,f)
          c.lineTo(p[0],p[1])
          c.lineTo(...mix(mix(a,b,f+.04),[w*.49,h*.46],.07+r()*.11))
          c.lineTo(...mix(a,b,f+.095))
        }
        c.lineTo(...mix(a,b,.987))
      }
      c.closePath()
      c.fillStyle='rgb('+[base[0]+value+tone,base[1]+value,base[2]+value-tone].join(',')+')';c.fill()
      c.clip()
      c.fillStyle='#fffae757';c.fillRect(0,0,w,1.6);c.fillRect(0,0,1.49,h)
      c.fillStyle='#1e150d4c';c.fillRect(0,h-1.86,w,2);c.fillRect(w-1.42,0,2,h)
      if(r()<.12){
        c.beginPath()
        let v=h*r()
        c.moveTo(0,v)
        for(let j=1;j<11;j++){
          v+=(r()-.5)*h*.34
          c.lineTo(j*w*.1,v)
        }
        c.lineWidth=.6+r()*.6;c.strokeStyle='#3d2c1e59';c.stroke()
      }
      if(r()<.35) {
        c.fillStyle='#382a1a0d'
        c.beginPath();c.ellipse(r()*w,r()*h,r()*w*.47,r()*h*.4,tau*r(),0,tau);c.fill()
      }
      c.restore()
    }
    for(let i=0;i<3600;i++){
      const x=r()*n,y=r()*n,R=.004*n+r()**4*n*.045
      const g=c.createRadialGradient(x,y,0,x,y,R)
      g.addColorStop(0,r()>.54?'rgba(66,48,33,.087)':'rgba(246,241,232,.095)')
      g.addColorStop(1,'rgba(114,104,93,0)')
      c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2)
    }
    grain(c,r,plaza?18:24,.048)
  })
  tex.anisotropy=4
  return tex
}

function barkMap(){
  const r=rng(274)
  const tex=surface(512,1024,c=>{
    c.fillStyle='#aca094';c.fillRect(0,0,512,1024)
    for(let i=0;i<4400;i++) {
      const x=r()*512,y=r()*1090-59,d=8+r()**2*115
      const light=r()>.54
      c.fillStyle=light?'#fff8db33':'#21150642'
      c.strokeStyle=light?'#4f38291c':'#241e1766'
      c.lineWidth=.8+r()*1.9
      c.beginPath();c.moveTo(x,y)
      for(let j=1;j<=7;j++)c.lineTo(x+Math.sin((j+y)*.92)*r()*4,y+j*d/7)
      c.lineTo(x+d*.065,y+d*.45);c.closePath();c.fill();c.stroke()
    }
    for(let i=0;i<100;i++){
      const x=r()*512,y=r()*1024,d=r()*42
      c.fillStyle=i%2?'#9dbe7239':'#d9e1bd41'
      for(let k=0;k<80;k++){
        const a=r()*tau,w=r()*d
        c.beginPath();c.arc(x+w*Math.cos(a),y+w*Math.sin(a),r()*5,0,tau);c.fill()
      }
    }
    grain(c,r,37,.04)
  })
  return tex
}

// Vary branch density, individual leaf colour and silhouette independently.
// The four sprites share an atlas for broadleaf, sparse twigs, shrubs and
// columnar evergreen sprays. Each grows upwards from a branch connection.
function crownAtlas(){
  const r=rng(14777)
  return surface(1280,1280,c=>{
    for(let k=0;k<4;k++){
      const pine=k===3,bush=k===2,sparse=k===1
      c.save();c.translate((k%2)*640,Math.floor(k/2)*640)
      c.beginPath();c.rect(8,8,624,624);c.clip()
      c.lineCap='round';c.lineJoin='round'
      const stems=[]
      function sprig(x,y,a,d,w,order){
        const b=a+(r()-.5)*.36
        const u=x+Math.sin(b)*d,v=y-Math.cos(b)*d
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(a)*d*.51,y-Math.cos(a)*d*.51,u,v)
        c.lineWidth=w
        c.strokeStyle=order>1?'#686450':'#727758';c.stroke()
        if(order<2)stems.push([u,v,b])
        if(!order)return
        for(let j=-1;j<=1;j++) {
          const t=j===0?1:.4+r()*.48
          sprig(x+(u-x)*t,y+(v-y)*t,b+j*(.45+r()*.8),d*(.48+.22*r()),w*.56,order-1)
        }
      }
      if(!bush)for(let j=-2;j<=2;j++){
        sprig(320,620,j*.43,(j===0?204:171)*(.9+r()*.18),9+r()*5,3)
      }
      const clouds=[]
      const count=bush?52:sparse?45:64
      for(let i=0;i<count;i++){
        const a=r()*tau,rad=Math.sqrt(r()),w=rad*(194+36*Math.sin(a*6)+27*Math.sin(11*a))
        let x=320+Math.cos(a)*w,y=313+Math.sin(a)*w*1.03
        if(pine){y=126+369*r();x=320+(r()-.5)*(y*.79+39)}
        const radius=(bush?42:sparse?28:34)+r()*(sparse?29:40)
        if(i<12&&!sparse&&!pine){
          x=320+Math.cos(i*2.4)*164;y=320+Math.sin(i*2.4)*170
        }
        clouds.push({x,y,a,s:radius,lum:.48+r()*.32+(1-y/640)*.25})
      }
      clouds.sort((a,b)=>b.y-a.y)
      if(!sparse)for(const q of clouds){
        if(q.x<155||q.x>485||q.y<177||q.y>510)continue
        c.fillStyle='hsl(84,22%,'+(q.lum*48)+'%)';c.beginPath()
        c.ellipse(q.x,q.y,q.s*.57,q.s*.53,q.a,0,tau);c.fill()
      }
      const palette=Array.from({length:64},(_,i)=>'hsl('+(68+i%7*4)+','+(6+i%6*2)+'%,'+(19+80*i/64)+'%)')
      function leaves(x,y,size,n,base,sun){
        for(let j=0;j<n;j++){
          const a=r()*tau,rad=Math.sqrt(r())*size
          const u=x+rad*Math.cos(a),v=y+rad*Math.sin(a)
          const h=(pine?10:bush?8:5)+r()*8
          const w=pine?2+r()*3:h*(.29+.33*r())
          const l=Math.min(63,Math.floor((base+j/n*.18)*(sun?24:18)+r()*(sun?34:23)))
          const t=pine?(u-320)*.002+r()*.7-.35:a+r()
          c.beginPath();c.ellipse(u,v,w,h,t,0,tau)
          c.fillStyle=palette[l];c.fill()
        }
      }
      if(!bush)for(let [x,y,a] of stems)if(y<574)leaves(x,y,10+r()*17,12,.61,true)
      for(let {x,y,s,lum} of clouds){
        leaves(x,y,s,82,lum,false)
        leaves(x,y-s*.23,s*.83,84,lum,true)
      }
      c.restore()
    }
  },false)
}
function grassMap() {
  const r=rng(932)
  return surface(512,512,c=>{
    c.fillStyle='#98926a';c.fillRect(0,0,512,512)
    for(let j=0;j<27000;j++){
      const x=r()*512,y=r()*512
      c.fillStyle='hsl('+(r()*37+59)+','+(17+30*r())+'%,'+(25+61*r())+'%)'
      c.beginPath();c.ellipse(x,y,.9+r()*1.5,1+4*r(),tau*r(),0,tau);c.fill()
    }
    grain(c,r,42)
  })
}

function araucaria() {
  const r=rng(77)
  return surface(640,256,c=>{
    const spine=x=>186+23*Math.sin(pi*x/640)-x*.127
    c.strokeStyle='#797362';c.lineWidth=7;c.beginPath()
    for(let x=0;x<=610;x+=4)c.lineTo(x,spine(x));c.stroke()
    c.lineCap='round'
    for(let j=0;j<36;j++) {
      const x=49+15*j+r()*16,y=spine(x),h=(.25+r()*.75)*(37+96*Math.sin((x-15)*.0044))
      const x1=x+Math.min(70*r(),609-x),y1=y-h
      const shade=36+r()*35
      c.strokeStyle='hsl(72,13%,'+shade+'%)'
      c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()
      for(let n=0;n<28;n++){
        const f=n/28,dx=x+(x1-x)*f,dy=y-h*f
        c.lineWidth=1.2+r()*2.3
        c.strokeStyle='hsl(81,16%,'+(shade+20*r())+'%)'
        c.beginPath();c.moveTo(dx-16*r(),dy-12*r());c.lineTo(dx,dy);c.lineTo(dx+20*r(),dy-15*r());c.stroke()
      }
    }
  },false)
}

function ironwork() {
  return surface(768,192,c=>{
    c.strokeStyle='#0c252a';c.fillStyle='#0f3339'
    for(let x=0;x<768;x+=96) {
      c.beginPath();c.lineWidth=7
      c.moveTo(x,192);c.lineTo(x,42);c.quadraticCurveTo(x+48,-20,x+96,42);c.lineTo(x+96,192);c.stroke()
      c.lineWidth=5
      for(let j of [-1,1]){
        c.save();c.translate(x+48,0);c.scale(j,1)
        c.beginPath();c.moveTo(0,168);c.lineTo(0,144);c.bezierCurveTo(0,114,39,121,32,98)
        c.bezierCurveTo(29,83,6,94,17,104);c.stroke()
        c.beginPath();c.moveTo(0,122);c.bezierCurveTo(5,147,44,131,39,158)
        c.bezierCurveTo(37,170,21,168,23,155);c.stroke()
        c.restore()
      }
      c.beginPath();c.arc(x+48,43,20,0,tau);c.stroke()
    }
    for(let y of [67,174]){c.fillRect(0,y,768,9);c.fillStyle='#607378';c.fillRect(0,y,768,2);c.fillStyle='#113436'}
  })
}

function palmLeaf(){
  const r=rng(118)
  return surface(512,128,c=>{
    c.lineCap='round'
    c.lineWidth=5;c.strokeStyle='#a5a971';c.beginPath();c.moveTo(0,126);c.lineTo(512,126);c.stroke()
    for(let i=0;i<170;i++){
      const u=.11+i/206,v=54+61*Math.sin(pi*u)
      const y=v*(.71+.29*r()),x=u*512
      c.strokeStyle='hsl(76,21%,'+(40+r()*52)+'%)'
      c.beginPath();c.lineWidth=1+r()*4;c.moveTo(x,128);c.quadraticCurveTo(x+7,128-y*.4,x+6+41*r(),128-y);c.stroke()
    }
  },false)
}

class Batch {
  constructor(mat){
    this.mat=mat;this.xyz=[];this.indices=[];this.color=[];this.uv=[]
  }
  face(ps,col,uv,f) {
    const n=this.xyz.length/3
    const c=typeof col==='number'?new T.Color(col):col
    for(let i=0;i<ps.length;i++) {
      const v=f?f[i]:1
      this.xyz.push(ps[i][0],ps[i][2],-ps[i][1]);this.color.push(c.r*v,c.g*v,c.b*v)
    }
    if(this.mat.map)this.uv.push(...(uv||uv1))
    this.indices.push(n,n+1,n+2)
    if(ps.length===4)this.indices.push(n,n+2,n+3)
  }
  add(group) {
    if(!this.indices.length)return
    const geo=new T.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
    if(this.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.computeVertexNormals()
    // Blend normals only across shallow dihedral angles on the cast figure.
    // Creases on the uniform and the edge of the standard stay crisp.
    if(this.mat.isMeshPhongMaterial){
      const vertices=geo.attributes.position,normal=geo.attributes.normal
      const buckets=new Map()
      for(let i=0;i<vertices.count;i++){
        const k=[vertices.getX(i),vertices.getY(i),vertices.getZ(i)].map(v=>Math.round(v*2000)).join(',')
        if(!buckets.has(k))buckets.set(k,[])
        buckets.get(k).push({i,n:new T.Vector3().fromBufferAttribute(normal,i)})
      }
      for(let a of buckets.values()){
        for(let {i,n} of a){
          const m=n.clone()
          for(let {n:d} of a)if(n.dot(d)>.59)m.addScaledVector(d,2)
          m.normalize()
          normal.setXYZ(i,m.x,m.y,m.z)
        }
      }
    }

    const mesh=new T.Mesh(geo,this.mat)
    mesh.name=this.mat.name
    group.add(mesh)
  }
}

export function park(scene) {
  const r=rng(51024),pick=a=>a[Math.floor(r()*a.length)]
  const group=new T.Group()
  group.name='Parque Abdón Calderón'
  const batches=[]
  const batch=(tex=null,opts={},name="Calderón")=>{
    const b=new Batch(new T.MeshLambertMaterial({map:tex,vertexColors:true,...opts}))
    b.mat.name=name
    batches.push(b)
    return b
  }
  // Grid the densest batches for frustum rejection as the camera advances.
  const fixtures=Array.from({length:9},(_,i)=>batch(null,{},'Park fixtures '+(i+1)))
  let solid={face(ps,col,uv,factors){
    const [x,d]=ps[0]
    fixtures[(x<-36?0:x<0?1:2)+3*(d<100?0:d<137?1:2)].face(ps,col,uv,factors)
  }}
  const pavers=batch(paving(true),{},'Rose and grey paving'),road=batch(paving(false),{},'Cobbled streets')
  const alpha={side:T.DoubleSide,alphaTest:.4}
  const leaves=batch(crownAtlas(),alpha,'Foliage'),pine=batch(araucaria(),alpha,'Araucaria'),palms=batch(palmLeaf(),alpha,'Palms')
  const bark=batch(barkMap(),{},'Wood'),turf=batch(grassMap(),{},'Gardens')
  const rail=batch(ironwork(),alpha,'Wrought iron')
  const cloth=batch(null,{side:T.DoubleSide},'Details')
  function slab(ps,h,co,b=solid,scale=1) {
    const uv=p=>[(p[0]-center[0])/scale+.5,(p[1]-center[1])/scale+.5]
    if(ps.length===4)b.face(ps.map(p=>up(p,h)),co,ps.flatMap(uv))
    else for(const tri of T.ShapeUtils.triangulateShape(ps.map(([x,d])=>new T.Vector2(x,d)),[])){
      const q=tri.map(i=>ps[i]);b.face(q.map(p=>up(p,h)),co,q.flatMap(uv))
    }
  }
  function prism(base,top,y,h,col,cap=true) {
    if(cap)slab(top,h+y,col)
    for(let i=0;i<base.length;i++){
      const j=(i+1)%base.length
      solid.face([up(base[i],y),up(base[j],y),up(top[j],y+h),up(top[i],y+h)],col,null,[.69,.69,1,1])
    }
  }
  function box(p,y,w,d,h,col,a=0) {
    const q=rect(p,w,d,a);prism(q,q,y,h,col)
  }
  function drum(p,y,r0,r1,h,col,n=10,cap=true){
    prism(circle(p,r0,n),circle(p,r1,n),y,h,col,cap)
  }
  function rod(a,b,r0,r1,col,n=5) {
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    const u=new T.Vector3(0,0,1)
    if(Math.abs(v.z)>.95)u.set(1,0,0)
    u.cross(v).normalize()
    const w=new T.Vector3().crossVectors(v,u)
    function point(p,r,k){
      const x=Math.cos(k*tau/n)*r,y=Math.sin(k*tau/n)*r
      return [p[0]+x*u.x+y*w.x,p[1]+x*u.y+y*w.y,p[2]+x*u.z+y*w.z]
    }
    for(let k=0;k<n;k++) solid.face([point(a,r0,k),point(a,r0,k+1),point(b,r1,k+1),point(b,r1,k)],col)
  }
  function oval(p,y,rx,rd,h,col,n=8,res=5){
    const ring=(t)=>circle(p,Math.max(.01,Math.cos(t)),n).map(q=>[p[0]+(q[0]-p[0])*rx,p[1]+(q[1]-p[1])*rd])
    for(let j=0;j<res;j++){
      const a=pi*(j/res-.5),b=a+pi/res
      prism(ring(a),ring(b),y+Math.sin(a)*h,(Math.sin(b)-Math.sin(a))*h,col,false)
    }
  }
  const dark=0x193d41,gold=0xe9b35b,stone=0xd2c4ab,ink=0x343331

  // Paint indirect shading and broken tree shadows once, at world scale.
  let ctx
  const shadows=surface(2048,2048,c=>{ctx=c},false)
  ctx.setTransform(16,0,0,-16,80*16,180*16)
  function cast(p,rx,rz,a=0,opacity=.34) {
    ctx.save();ctx.translate(...p.slice(0,2));ctx.rotate(a);ctx.scale(rx,rz)
    const g=ctx.createRadialGradient(0,0,.05,0,0,1)
    g.addColorStop(0,'rgba(22,25,42,'+opacity+')')
    g.addColorStop(.69,'rgba(22,25,42,'+opacity*.69+')')
    g.addColorStop(1,'rgba(22,25,42,0)')
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  function lineShadow(p,q,w,alpha=.27) {
    ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])
    ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle='rgba(32,30,42,'+alpha+')';ctx.stroke()
  }

  slab(rect([-16,82],460,522),-.026,0x908a7d,batch(null,{},'Ground'))
  // Surrounding pavements use smaller, unpatterned flags. Reserve the
  // double terracotta squares for Parque Calderón itself.
  const pavingOuter=batch(surface(768,768,c=>{
    const r=rng(240)
    c.fillStyle='#867b70';c.fillRect(0,0,768,768)
    for(let j=0;j<16;j++)for(let i=-1;i<12;i++){
      const x=i*64+(j%2)*32,y=j*48,v=151+Math.floor(r()*32)
      c.fillStyle='rgb('+[v+8,v+4,v-6].join(',')+')';c.fillRect(x+1,y+1,62,46)
      c.fillStyle='#fffcdf55';c.fillRect(x+1,y+1,62,1)
      c.fillStyle='#17182333';c.fillRect(x+2,y+45,61,1)
    }
    grain(c,r,23,.075)
  }),{},'Perimeter stone')
  slab(rect([-16,116],139,115),0,0xf1eada,pavingOuter,6.45)
  const streets=[[337277951,5.84],[337277970,5.15],[337277973,5.86],[337277981,4.62]]
  const crossing=[]
  const streetRand=rng(56813)
  const paint=batch(surface(768,128,c=>{
    const r=rng(116)
    c.fillStyle='#e7e2d4';c.fillRect(0,0,768,128)
    for(let k=0;k<1600;k++){
      c.fillStyle=r()<.52?'#67554350':'#fff4'
      const x=r()*768,y=r()*128
      c.fillRect(x,y,r()*14,r()*4)
    }
    grain(c,r,31,.03)
    c.globalCompositeOperation='destination-out'
    c.fillStyle='#000'
    for(let i=0;i<350;i++){
      const x=r()*768,y=r()*(r()<.55?128:8)+(r()<.32?119:0)
      c.fillRect(x,y,r()*8,r()*5)
    }
  }),{alphaTest:.3},'Weathered crosswalks')
  function stripe(p,q,width,h,color) {
    slab(rect(mix(p,q,.5),len(p,q),width,angle(p,q)),h,color)
  }
  function grate(p,a){
    slab(rect(p,.82,.268,a),.016,0x403d3c)
    slab(rect(p,.746,.197,a),.019,0x12171d)
    for(let i=-5;i<=5;i++)slab(rect(move(p,a,.067*i),.021,.207,a),.021,0x5f6564)
    cast(p,.83,.34,a,.54)
  }
  for(let k=0;k<streets.length;k++){
    const [id,w]=streets[k],ps=way(id)
    const a=angle(ps[0],ps.at(-1)),h=.005+k*.002
    const run=[move(ps[0],a,-26),...ps,move(ps.at(-1),a,26)]
    for(let j=1;j<run.length;j++){
      const p=run[j-1],q=run[j],s=angle(p,q)
      slab(rect(mix(p,q,.5),len(p,q)+.073,w,s),h,0xf9f7f1,road,6.1)
      for(const side of [-1,1]){
        if(j===1||j===run.length-1)continue
        const m=move(p,s+pi/2,side*(w/2-.214)),n=move(q,s+pi/2,side*(w/2-.214))
        const l=len(m,n),u0=j===2?3.6:0,u1=l-(j===run.length-2?3.6:0)
        if(u1<=u0)continue
        const A=move(m,s,u0),B=move(m,s,u1)
        stripe(A,B,.077,.017,0xd7ab5a)
        const U=move(A,s+pi/2,side*.225),V=move(B,s+pi/2,side*.225)
        lineShadow(U,V,.66,.23);lineShadow(U,V,.22,.33)
        // Two gently worn tire tracks along the street.
        lineShadow(move(A,s+pi/2,-side*(w*.5-.96)),move(B,s+pi/2,-side*(w*.5-.96)),.5,.119)
        const nSeg=Math.ceil((u1-u0)/1.42)
        for(let i=0;i<nSeg;i++){
          const t=(u1-u0)/nSeg
          const pos=move(move(U,s+pi/2,side*.129),s,t*(i+.5))
          const exposed=side*(k===0||k===2?1:-1)>0
          const y=exposed?.036:.031
          box(pos,.003,t-.017,.241,y,tint(0xafa28f,.81+streetRand()*.31),s)
          if(i%12===6)grate(move(pos,s+pi/2,-side*.54),s)
        }
      }
    }
  }
  for(const [id,t,p] of mapped) {
    if(t.footway!=='crossing')continue
    const q=p.at(-1),[roadId,width]=streets.reduce((a,b)=>edgeDistance(q,way(a[0]))<edgeDistance(q,way(b[0]))?a:b)
    const roadWay=way(roadId),a=angle(roadWay[0],roadWay.at(-1))
    crossing.push([q,a,width])
  }
  crossing.push([[-20.02,70.61],0,5.84],[[-3.6,70.82],0,5.84])
  for(const [p,a,w] of crossing){
    for(let j=-3;j<=3;j++){
      const b=move(p,a+pi/2,j*.633)
      const u=streetRand()
      paint.face(rect(b,2.61,.348,a).map(q=>up(q,.024)),tint(0xeae9e4,.87+streetRand()*.15),[u,0,u+1.1,0,u+1.1,1,u,1])
    }
  }
  // A pair of cast service covers make street scale legible during the turn.
  const covers=batch(surface(384,384,c=>{
    c.fillStyle='#31302f';c.fillRect(0,0,384,384)
    c.save();c.translate(192,192)
    for(let i=1;i<=8;i++){
      const n=i*7+7
      c.strokeStyle='#665e56';c.lineWidth=6
      c.beginPath();c.arc(0,0,22*i,0,tau);c.stroke()
      c.lineWidth=4
      for(let j=0;j<n;j++){
        c.rotate(tau/n);c.beginPath();c.moveTo(22*i,0);c.lineTo(22*(i-1),6.8);c.stroke()
      }
    }
    c.fillStyle='#393433';c.fillRect(-127,-36,254,72)
    c.fillStyle='#948b7b';c.textAlign='center';c.font='bold 48px serif';c.fillText('CUENCA',0,17,238)
    c.restore();grain(c,rng(178),48,.17)
  }),{},'Utility covers')
  for(let q of [[-2.83,69.8],[-16.34,71.8],[-22.43,168.34],[7.34,168]]){
    const ring=circle(q,.342,20)
    slab(circle(q,.386,20),.013,0x393632)
    for(let i=0;i<20;i++){
      const tri=[q,ring[i],ring[(i+1)%20]]
      covers.face(tri.map(p=>up(p,.015)),0xffffff,tri.flatMap(([x,d])=>[(x-q[0])/.693+.5,(d-q[1])/.693+.5]))
    }
  }

  const outline=way(302980838).slice(0,-1)
  const plaza=clip(clip(outline,p=>p[1]-(73.95+.013*p[0])),p=>165.52+.012*p[0]-p[1])
  slab(plaza,.033,0xffffff,pavers,11.97)

  // Fine aggregates settle in irregular patches over the plaza. This layer
  // is world anchored and independent of the repeating masonry grids.
  for(let i=0;i<440;i++){
    const q=[-65+94*streetRand(),74+90*streetRand()]
    const size=.23+streetRand()**3*2.44
    cast(q,size,size*(.24+.92*streetRand()),tau*streetRand(),.039+streetRand()*.075)
    ctx.fillStyle='rgba(60,42,30,.14)'
    for(let j=0;j<16;j++){
      const a=move(q,tau*streetRand(),size*streetRand())
      const w=.016+streetRand()**3*.114
      ctx.fillRect(a[0],a[1],w,w*.71)
    }
  }
  // Fallen leaves are folded into two facets rather than painted into the
  // paving. Clusters collect by the ironwork and at the base of each tree.
  const scatter=rng(91303)
  function windfall(p,n,radius){
    for(let i=0;i<n;i++){
      const u=move(p,scatter()*tau,scatter()*radius),a=tau*scatter()
      const w=.029+scatter()*.052,h=w*(.29+.18*scatter())
      const col=[0x77613e,0xae6634,0xcdb152,0x84792e,0xc69236,0x697236,0x917661][Math.floor(scatter()*7)]
      const A=move(u,a,w),B=move(u,a,-w),v=move(u,a,-.22*w)
      solid.face([up(A,.044),up(move(v,a+pi/2,h),.042),up(B,.052)],col,null,[1,.62,1.2])
      solid.face([up(A,.044),up(B,.052),up(move(v,a-pi/2,h),.042)],col,null,[1.1,1,1.4])
      ctx.fillStyle='rgba(49,36,20,.26)';ctx.fillRect(u[0]-.028,u[1]-.038,w,w)
    }
  }
  for(let i=0;i<147;i++){
    const d=77+82*scatter()
    const x=-20+Math.exp(-((d-116)**2)/110)*10+12*scatter()-6
    windfall([x,d],3+scatter()*9,.43+scatter()*2.84)
  }
  // Wooden slat benches with cast iron supports. Keep wood grain and hardware
  // at the same physical size on each of the seat and back rails.
  const wood=batch(surface(768,128,c=>{
    const r=rng(48)
    for(let i=0;i<4;i++){
      const g=c.createLinearGradient(0,i*32,0,32*(i+1))
      g.addColorStop(0,'#e39f56');g.addColorStop(.11,'#d38341')
      g.addColorStop(.79,'#b76b31');g.addColorStop(.93,'#9d5324');g.addColorStop(1,'#7d4427')
      c.fillStyle=g;c.fillRect(0,i*32,768,32)
      for(let k=0;k<358;k++){
        const p=r()*768,h=i*32+r()*31
        c.strokeStyle=r()>.45?'#733d222f':'#eec49f4a'
        c.lineWidth=.6+r()
        c.beginPath();c.moveTo(p,h);c.quadraticCurveTo(p+124,h+(r()-.5)*6,p+243*r(),h+.41);c.stroke()
      }
      for(let x of [50,718]){
        c.beginPath();c.arc(x,i*32+16,4.6,0,tau);c.fillStyle='#513019';c.fill()
        c.beginPath();c.arc(x,i*32+16,3.1,0,tau);c.fillStyle='#a59d8d';c.fill()
        c.beginPath();c.arc(x-.73,i*32+14,1.4,0,tau);c.fillStyle='#f9e6c7';c.fill()
      }
    }
    grain(c,r,16,.021)
  },false),{},'Bench slats')
  const closeToWalk=p=>p[0]>-32&&p[0]<7
  const blue=0x285052,dusk=0x0d2629
  // Profiles wrap around a vertical axis. Adjacent colour bands share a
  // perimeter, giving the metalwork a readable stepped silhouette.
  function lathe(p,profile,n=8){
    let y=profile[0][0],q=circle(p,profile[0][1],n)
    for(let k=1;k<profile.length;k++){
      const [ny,r,color]=profile[k],top=circle(p,r,n)
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        solid.face([up(q[i],y),up(q[j],y),up(top[j],ny),up(top[i],ny)],color)
      }
      q=top;y=ny
    }
    slab(q,y,profile.at(-1)[2])
  }
  function bench(p,a) {
    const local=(x,d)=>move(move(p,a,x),a+pi/2,d)
    const pt=(x,d,y)=>up(local(x,d),y)
    const shade=pick([0xffffff,0xffefd8,0xe7d9d4,0xeac7ac])
    const near=closeToWalk(p)
    const slats=near?5:4
    for(let k of [0,1])for(let i=0;i<slats;i++){
      const v=i/slats,d=k?.19+v*.114:-.267+v*.52,y=k?.5+v*.498:.44-.029*Math.sin(v*pi)
      const b=1.023,w=k?.498/slats-.011:.52/slats-.009,t=(i+k*2)%4*.25
      const board=(x,j,e)=>pt(x,d+(k?e+j*.023/slats:j*w),y+(k?w*j:-e))
      const face=[board(-b,0,0),board(b,0,0),board(b,1,0),board(-b,1,0)]
      wood.face(face,shade,[0,t,1,t,1,t+.25,0,t+.25])
      const back=face.map((_,n)=>board(n===0||n===3?-b:b,n>=2?1:0,.039))
      for(let j=0;j<4;j++){
        const l=(j+1)%4
        solid.face([face[j],back[j],back[l],face[l]],j%2?0x7d4e30:0x9f5d35)
      }
      if(k)solid.face([...back].reverse(),0x995729)
    }
    for(const s of [-1,1]) {
      const x=s*.89
      for(const t of [-1,1]){
        rod(pt(x,.21*t,.04),pt(x,.136*t,.39),.045,.036,dark)
        box(local(x,.21*t),.04,.11,.14,.032,dusk,a)
        cast(local(x,.21*t),.13,.116,a,.42)
      }
      rod(pt(x,.15,.315),pt(x,.337,.985),.05,.039,dark)
      box(local(x,0),.32,.091,.53,.068,dark,a)
      let last=pt(x,.24,.709)
      for(let j=1;j<=8;j++){
        const f=j/8
        const next=pt(x,.23-f*.421,.709-.162*f**7+.059*Math.sin(f*pi))
        rod(last,next,.028,.028,dark,4);last=next
      }
      rod(last,pt(x,-.136,.389),.031,.025,blue)
      if(near){
        // Scrolls on the arm and saddle supports.
        let q=pt(x,-.144,.18)
        for(let j=0;j<=11;j++){
          const f=j/11,a=f*tau*1.31+.09,R=.183-f*.147
          const t=pt(x-s*.007,-.02-R*Math.cos(a),.205+R*.54*Math.sin(a))
          rod(q,t,.019,.018,blue,4);q=t
        }
        rod(pt(x,.181,.34),pt(x,-.128,.085),.019,.016,blue,4)
      }
    }
    cast(p,1.39,.56,a,.68)
  }

  // Banners use a hand-built icon of the three domes and an Andean border.
  const banners=batch(surface(768,768,c=>{
    for(let j=0;j<3;j++){
      c.save();c.translate(256*j,0)
      const bg=['#59498e','#15586b','#b34335'][j],accent=['#ffb633','#ecce9c','#ffdc99'][j]
      c.fillStyle=bg;c.fillRect(0,0,256,768)
      c.fillStyle=accent;c.fillRect(0,0,256,12);c.fillRect(0,754,256,14)
      c.textAlign='center';c.font='bold 47px serif';c.fillStyle='#fffceb'
      c.fillText('Cuenca',128,92,227)
      c.font='bold 16px sans-serif';c.fillText('E C U A D O R',128,127)
      const lines=['CENTRO','PARQUE','PATRIMONIO']
      c.fillStyle=accent;c.font='bold 27px sans-serif';c.fillText(lines[j],128,558,229)
      c.fillStyle='#fffceb';c.font='bold 25px sans-serif'
      c.fillText(['HISTÓRICO','CALDERÓN','CULTURAL'][j],128,595,222)
      for(let [x,y,r] of [[54,357,38],[203,357,38],[128,297,55]]){
        c.fillStyle='#faf0de';c.fillRect(x-r,y,r*2,455-y)
        c.fillRect(x-7,y-r-14,14,23);c.fillRect(x-1,y-r-33,3,22);c.fillRect(x-7,y-r-27,15,3)
        c.fillStyle=accent;c.beginPath();c.arc(x,y,r,pi,tau);c.fill()
        for(let i=-1;i<=1;i++){
          c.fillStyle=bg;c.fillRect(x+i*r*.56-r*.124,y+26,r*.248,39)
          c.beginPath();c.arc(x+i*r*.56,y+26,r*.124,pi,tau);c.fill()
          c.strokeStyle=bg;c.lineWidth=2
          c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x+i*r*.58,y-r*.69,x+i*r*.63,y);c.stroke()
        }
      }
      c.fillStyle=accent;c.fillRect(13,455,230,11)
      for(let i=0;i<5;i++){
        c.save();c.translate(25+i*51,677);c.rotate(pi/4)
        c.fillStyle=accent;c.fillRect(-17,-17,34,34)
        c.fillStyle=bg;c.fillRect(-11,-11,22,22)
        c.fillStyle=accent;c.fillRect(-6,-6,12,12);c.restore()
      }
      c.restore()
    }
    grain(c,rng(63),12)
  },false),{side:T.FrontSide},'Heritage banners')
  function banner(p,theta,j){
    const e=(w,h)=>up(move(p,theta,w),h)
    const lo=1.38,hi=2.96
    for(let y of [lo-.016,hi+.018]){
      rod(e(0,y),e(.669,y),.021,.017,dark)
      drum(p,y-.035,.107,.107,.069,blue,8)
    }
    for(let k=0;k<3;k++){
      const f=k/3,h=(k+1)/3,t=(j+f)/3,v=(j+h)/3
      const panel=(s,y)=>up(move(move(p,theta,.106+.527*s),theta+pi/2,.025*Math.sin(s*pi)),y)
      banners.face([panel(f,lo),panel(h,lo),panel(h,hi),panel(f,hi)],0xffffff,[t,0,v,0,v,1,t,1])
      banners.face([panel(h,lo),panel(f,lo),panel(f,hi),panel(h,hi)],0xffffff,[2*j/3+1/3-v,0,2*j/3+1/3-t,0,2*j/3+1/3-t,1,2*j/3+1/3-v,1])
    }
  }
  const poles=[]
  function lamp(p){
    // Don't double a lamp where a radial walk joins the perimeter.
    if(poles.some(q=>len(p,q)<4.3))return
    poles.push(p)
    const near=closeToWalk(p),rand=seedAt(p)
    if(near){
      lathe(p,[[.035,.224],[.128,.224,dusk],[.16,.182,blue],[.89,.159,dark],[.918,.183,blue],[.979,.177,dark],[1.019,.131,blue],[1.151,.112,dark],[1.178,.141,blue],[1.226,.136,dark],[1.254,.088,blue],[4.27,.063,dark],[4.31,.106,blue],[4.40,.108,dusk],[4.48,.066,blue],[4.54,.105,dusk],[4.57,.097,blue]],8)
    }else lathe(p,[[.04,.201],[.94,.15,dark],[1.16,.086,blue],[4.27,.062,dark],[4.45,.107,blue]],6)
    for(let i=0;i<3;i++) {
      const a=i*tau/3+.15
      const q=move(p,a,.62)
      let last=up(p,3.893)
      const n=near?6:4
      for(let j=1;j<=n;j++){
        const next=up(move(p,a,j*.62/n),3.893-.186*Math.sin(pi*j/n)+.134*j/n)
        rod(last,next,.022,.024,blue,4);last=next
      }
      const col=0x3f6972
      if(near){
        rod(up(p,3.61),up(move(p,a,.38),3.81),.017,.013,dark,4)
        lathe(q,[[4.026,.043],[4.061,.085,blue],[4.215,.167,dark],[4.246,.195,blue],[4.39,.28,0xeadaba],[4.458,.29,0xffefc8],[4.468,.324,dusk],[4.502,.319,blue],[4.569,.209,col],[4.595,.12,0x618696],[4.611,.042,col]],9)
      }else lathe(q,[[4.026,.043],[4.22,.168,dark],[4.457,.278,0xf8edc4],[4.48,.302,blue],[4.578,.089,col]],6)
    }
    if(near&&((Math.abs(p[1]-99)<.05&&p[0]<-20)||(Math.abs(p[1]-147)<.2&&p[0]>-18)||Math.abs(p[0]+4.82)<.24||Math.abs(p[0]+27.98)<.1||rand()<.12)){
      const dir=p[0]>-19?.05:pi+.03
      banner(p,dir,Math.floor(rand()*3))
    }
    cast(p,.64,.56,0,.63)
  }
  function fence(a,b,base=.243,frame=true){
    const l=len(a,b),t=angle(a,b),p=mix(a,b,.5)
    if(l<.08)return
    if(frame){
      box(p,.032,l+.04,.196,base-.032,0xa19888,t)
      box(p,base-.033,l+.02,.209,.043,0xcecabd,t)
    }
    const arches=Math.max(1,Math.round(l/.2))
    rail.face([up(a,base),up(b,base),up(b,base+.41),up(a,base+.41)],0xffffff,[0,0,arches/8,0,arches/8,1,0,1])
    const n=Math.ceil(l/1.83)
    for(let j=0;j<n;j++){
      const q=mix(a,b,j/n)
      box(q,base,.046,.046,.46,dark,t)
      drum(q,base+.444,.055,.036,.084,gold,5)
      if(closeToWalk(q)){
        box(q,base+.014,.081,.081,.053,blue,t)
        box(q,base+.411,.075,.075,.038,dark,t)
      }
    }
    lineShadow(a,b,.58,.16);lineShadow(a,b,.34,.23)
    if(closeToWalk(p)&&frame)windfall(move(p,t-pi/2,.51),Math.min(13,Math.ceil(l*1.7)),.64)
  }
  // Keep the planting layout independent of the number of twigs or leaves.
  const seedAt=(p,salt=0)=>rng(Math.round(p[0]*349721+p[1]*1327777+salt*14923)>>>0)
  const leafUV=[0,1,2,3].map(k=>{
    const u=(k%2)*.5,v=.5-Math.floor(k/2)*.5,a=u+.003,b=v+.003,c=u+.497,d=v+.497
    return [a,b,c,b,c,d,a,d]
  })
  // Cutouts for clusters of tiny flowers. Work in grayscale so a single
  // texture can carry all the different colours around the flower beds.
  const blooms=batch(surface(384,384,c=>{
    const roll=rng(1031)
    for(let i=0;i<19;i++){
      const a=i*2.399,rad=Math.sqrt((i+.4)/19)
      const x=191+rad*136*Math.cos(a),y=166+rad*105*Math.sin(a)+21*roll()
      const size=16+19*roll()
      c.strokeStyle='#55503a';c.lineWidth=4
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,302,192,384);c.stroke()
      for(let j=0;j<5;j++){
        const t=a+j*tau/5,l=size*(.39+roll()*.21)
        const b=158+Math.floor(95*roll())
        c.fillStyle='rgb('+b+','+b+','+b+')'
        c.beginPath();c.ellipse(x+l*Math.cos(t),y+l*Math.sin(t),l,.34*size,t,0,tau);c.fill()
      }
      c.fillStyle='#f5d777';c.beginPath();c.arc(x,y,size*.302,0,tau);c.fill()
      c.fillStyle='#ffffe3';c.beginPath();c.arc(x-3,y-3,size*.139,0,tau);c.fill()
    }
  },false),alpha,'Blossoms')
  function bouquet(p,height=.87,w=.9,flowers=false) {
    const a=tau*r(),co=flowers?pick([0xf67648,0xffcc45,0xff77a9,0xfff9df]):pick([0x8fbd45,0x9dc557,0x5ca743,0xb7cd58,0x74a73f])
    const f=flowers?Math.max(.22,height-w):-.04
    const sprite=flowers?blooms:leaves,uv=flowers?uv1:leafUV[2]
    for(let j=0;j<2;j++){
      const t=a+j*pi/2,from=move(p,t,-w*.55),to=move(p,t,w*.55)
      sprite.face([up(from,f),up(to,f),up(to,height*1.18),up(from,height*1.18)],co,uv,[.35,.47,1.53,1.38])
    }
  }
  // Agaves with bent blades and a pale margin, mixed with highland ferns.
  function plant(p) {
    const rand=seedAt(p),f=.79+rand()*.52
    const n=13
    for(let i=0;i<n;i++){
      const v=i/n,a=i*2.4+f
      const l=(.09+.67*v+rand()*.132)*f,h=(.99-.64*v+rand()*.22)*f
      const co=pick([0x729239,0xa0b955,0x597a40,0x9eb64e])
      const tip=up(move(p,a,l),.22+h)
      const k=move(p,a,.057),m=move(p,a,l*.41)
      const foot=up(k,.19),L=up(move(m,a+pi/2,.071),.23+h*.63),R=up(move(m,a-pi/2,.071),.23+h*.63)
      const rib=up(move(m,a,l*.093),.185+h*.63)
      cloth.face([foot,L,tip,rib],co,null,[.28,1.2,1.63,.64])
      cloth.face([foot,rib,tip,R],co,null,[.24,.58,1.44,.82])
    }
  }
  function treeShadow(p,h,R) {
    cast(p,R*.82,R*.76,.51,.53)
    cast(p,1.34,1.21,.42,.55)
    // Soft sky occlusion under the foliage. The renderer supplies direct light.
    const q=move(p,.58,h*.28),rand=seedAt(p,71)
    cast(q,R*.96,R,.5,.18)
    for(let i=0;i<9;i++){
      const u=move(q,tau*rand(),rand()*R)
      cast(u,.29*R,.32*R,.5,.13)
    }
  }
  // Tapered bark tubes can bend in space. Keep a continuous UV seam and
  // alternate the radius for shallow trunk ridges and exposed buttresses.
  function bough(a,b,r0,r1,col,n=6,flute=0) {
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length=axis.length()
    axis.normalize()
    const ortho=Math.abs(axis.z)>.95?new T.Vector3(0,1,0):new T.Vector3(0,0,1)
    ortho.cross(axis).normalize()
    const side=new T.Vector3().crossVectors(axis,ortho)
    function ring(p,R){
      return Array.from({length:n},(_,i)=>{
        const f=(1+(i%2?0:flute))*R,dx=f*Math.cos(tau*i/n),dy=f*Math.sin(tau*i/n)
        return [p[0]+dx*ortho.x+dy*side.x,p[1]+dx*ortho.y+dy*side.y,p[2]+dx*ortho.z+dy*side.z]
      })
    }
    const base=ring(a,r0),top=ring(b,r1),width=Math.max(.44,r0*4.7)
    for(let i=0;i<n;i++){
      const j=(i+1)%n,u=width*i/n,u1=width*(i+1)/n,v=a[2]/3.8
      bark.face([base[i],base[j],top[j],top[i]],col,[u,v,u1,v,u1,v+length/3.8,u,v+length/3.8],[a[2]<.3?.51:.94,a[2]<.3?.56:1,.98,1.04])
    }
  }
  function foot(p,q,radius,color){
    const rand=seedAt(p,17)
    bough(up(p,.14),q,radius*1.26,radius,color,10,.14)
    for(let i=0;i<6;i++){
      const a=tau*i/6
      const tip=move(p,a,radius*(1.4+rand()*.9))
      if(len(p,center)<6&&len(tip,center)>5.584)continue
      bough(up(tip,.079),up(move(p,a,radius*.83),.67),radius*.189,.075,color,5)
    }
  }
  // The eight mature Araucarias around Calderón are visible over the rooftops.
  // Each whorl alternates between living, senescent and pruned branches.
  function araucariaTree(p,h) {
    const rand=seedAt(p,169)
    const central=len(p,center)<6
    const radius=central?.407+rand()*.168:.36
    const color=central?0x7e7769:0x998377
    const shift=move(p,tau*rand(),rand()*1.3)
    foot(p,up(p,1.29),radius,color)
    bough(up(p,1.13),up(shift,h),radius,.07,color,11)
    const n=Math.floor(h*.56)
    const hue=pick([0x6b874f,0x658a55,0x879954])
    const skirt=central?11.25+rand()*5.9:6.3
    const whorls=central&&rand()<.22?.28:.9
    for(let i=0;i<n;i++){
      const v=i/n,y=skirt+(h-skirt-.2)*v,base=mix(p,shift,(y-1.3)/(h-1.3))
      for(let j=0;j<6;j++){
        if(rand()<.13)continue
        const a=tau*j/6+1.7*i+.25*rand()
        const l=(.74+.42*rand())*Math.min(5.22,h*.21)*(1-Math.pow(v,2.75)*.96)
        const t=move(base,a,l),b=.35*l,u=y+.05*l*rand()
        const tintColor=tint(hue,1.13+rand()*.79)
        if(rand()<whorls*(.67+v*.31)){
          pine.face([up(base,y-.27*b),up(t,u-.27*b),up(t,u+.73*b),up(base,y+.73*b)],tintColor,uv1,[.52,.97,1.28,1.1])
          pine.face([up(move(base,a-pi/2,.47*b),y),up(move(t,a-pi/2,.47*b),u),up(move(t,a+pi/2,.53*b),u+.04),up(move(base,a+pi/2,.53*b),y+.04)],tintColor)
        }else if(central&&v<.85){
          const q=move(base,a,l*rand()*.73)
          rod(up(base,y),up(q,y+.17),.068,.026,0x4f4535,3)
        }
      }
    }
    treeShadow(p,h,h*.13)
  }
  // Phoenix palms occur at the ends of the radial paths.
  function palmTree(p,h){
    const rand=seedAt(p,15),top=move(p,rand()*tau,.4+rand()*.6)
    foot(p,up(p,1.13),.24,0x93887a)
    bough(up(p,1.02),up(top,h),.24,.158,0xa9927d,9)
    for(let j=0;j<12;j++) {
      const p2=move(top,j*2.4,.19)
      bough(up(top,h-.63),up(p2,h-.15+rand()*.29),.12,.092,0xaa885e,4)
    }
    for(let i=0;i<27;i++){
      const a=i*2.4,u=i/27,w=1.23+u*2.66+(rand()-.5)*.65
      const co=tint(i>22?0xb5a36b:pick([0x7ca544,0x9aae58,0x5c8b48]),.94+rand()*.38)
      function spine(f){
        const d=w*(1.36*f-.43*f*f),l=h+f*(2.61-2.92*u)+Math.sin(pi*f)*1.16-f*f*2.41*u
        return up(move(top,a,d),l)
      }
      // Fold the two leaf faces over a central spine.
      for(let side of [-1,1]){
        for(let j=0;j<4;j++){
          const f=j/4,g=(j+1)/4
          const edge=t=>{
            const q=spine(t)
            return up(move(q,a+side*pi/2,.39),q[2]-.39)
          }
          palms.face([spine(f),spine(g),edge(g),edge(f)],co,[f,0,g,0,g,1,f,1],[.82+f,.82+g,.7+g,.7+f])
        }
      }
    }
    treeShadow(p,h,3.7)
  }
  function tree(p,h,conifer=false) {
    const rand=seedAt(p,11)
    const col=conifer?pick([0x496d52,0x6e8a4c,0x598149]):pick([0x78954c,0x8faa53,0x779b4d,0x659249,0x759662,0x9eaa65])
    const w=h*(conifer?.205:.391),barkTint=pick([0x938273,0x997d69,0x968976])
    const radius=.132+h*.023
    function trim(q){
      if(q[2]<6.9&&p[0]<-21&&q[1]>129)q[0]=Math.min(q[0],-23.24)
      if(q[2]<4.6&&p[0]<-21&&q[1]>78&&q[1]<101)q[0]=Math.min(q[0],-23.62)
      if(q[2]<4.8&&p[0]>-14&&q[1]>74&&q[1]<98)q[0]=Math.max(q[0],-15.63)
      if(q[2]<6.9&&p[0]>-14&&q[1]>139)q[0]=Math.max(q[0],-15.52)
      return q
    }
    const waist=move(p,tau*rand(),.09),fork=move(p,tau*rand(),.37)
    const split=.18*h+.77
    foot(p,up(waist,1.08),radius,barkTint)
    bough(up(waist,.935),up(fork,split+.1),radius,.68*radius,barkTint,9)
    const top=move(fork,rand()*tau,.35)
    bough(up(fork,split),up(top,h*.91),radius*.76,.058,barkTint,7)
    if(conifer){
      const tiers=6
      for(let j=0;j<tiers;j++){
        const f=j/(tiers-1),rad=w*(1-.78*f)
        const y=split*.63+(h-split*.63)*f*.79
        const n=j===tiers-1?5:8
        for(let i=0;i<n;i++){
          const a=i*tau/n+f*1.53+.28*rand()
          const b=move(fork,a,rad*(.5+rand()*.47)),t=move(top,a,rad*.006)
          const size=(.84+rand()*.33)*(rad*.53+w*.61)
          const y0=y-.51*size, y1=y+h*(.19+.18*rand())
          leaves.face([up(move(b,a-pi/2,size),y0),up(move(b,a+pi/2,size),y0),up(move(t,a+pi/2,size*.75),y1),up(move(t,a-pi/2,size*.75),y1)].map(trim),tint(col,.96+rand()*.71),leafUV[3],[.44,.56,1.5,1.64])
        }
      }
    }else{
      // The forks reach into asymmetric clumps of leaves. Separate, sparse
      // sprigs break up the clean outline and catch the sky around each clump.
      const size=.78+rand()*.24,skirt=Math.max(4.75,h*.51)
      const count=8
      for(let i=0;i<count;i++){
        const f=i/(count-1),a=i*2.4+rand()*.41
        const spread=.43*rand()+.64-f*.51
        const b=move(fork,a,w*.48*spread),t=move(top,a+.15*rand(),w*spread)
        const y=skirt+(h-skirt)*(.78*f+.16*rand())
        const y0=split+f*h*.27,y1=mix([y0],[y],.43)[0]
        const pivot=mix(fork,top,f*.39)
        bough(trim(up(pivot,y0-.093)),trim(up(b,y1)),.45*radius,.071,barkTint,5)
        bough(trim(up(b,y1-.04)),trim(up(t,y)),.08,.032,barkTint,4)
        const pair=move(b,a+1,w*.34)
        bough(trim(up(b,y1)),trim(up(pair,y-.12)),.062,.023,barkTint,4)
        for(let j=0;j<4;j++){
          const corner=j===3?pair:t,dir=a+j*pi*.45+rand()*.21
          const shift=move(corner,dir,.32*rand()*w)
          const width=w*(j===3?.41:.53+rand()*.18)*size
          const lean=move(shift,dir-pi/2,width*(j===2?.78:.29))
          const low=Math.max(3.04,y-width*.61),high=y+width*(.52+rand()*.42)
          const kind=j===3||rand()<.21?1:0
          leaves.face([up(move(shift,dir,-width),low),up(move(shift,dir,width),low),up(move(lean,dir,width),high),up(move(lean,dir,-width),high)].map(trim),tint(col,.84+rand()*.75),leafUV[kind],[.55,.63,1.37,1.69])
        }
      }
    }
    treeShadow(p,h,w*1.21)
  }

  const ring=way(1081353722)
  const radius=Math.max(...ring.map(p=>len(p,center)))+4.65
  const spokes=[1296513963,1296513964,1296513965,1296513966,1296513967,1296513968,1296513969,1296513970].map(id=>{
    const p=way(id),a=p[0],b=p.at(-1)
    const inner=len(a,center)<len(b,center)?a:b,outer=inner===a?b:a
    const theta=angle(inner,outer)
    return {inner,outer,theta,width:id>=1296513969?4.98:id===1296513968||id===1296513963?3.84:3.15}
  }).sort((a,b)=>a.theta-b.theta)
  const boundary=plaza.map(p=>move(p,angle(p,center),5.05))
  function plantBed(poly) {
    slab(poly,.207,0x7c973e,turf,2.38)
    for(let i=0;i<poly.length;i++) {
      const a=poly[i],b=poly[(i+1)%poly.length],s=angle(a,b),l=len(a,b)
      fence(a,b)
      if(l<.2) continue
      const n=Math.ceil(l/.83)
      for(let j=0;j<n;j++){
        const q=move(mix(a,b,(j+.5)/n),s+pi/2,.57)
        bouquet(q,.67+r()*.35,1.35)
        if(r()<.19)bouquet(q,.77+r()*.18,.38,true)
        if(r()<.107)plant(move(q,s+pi/2,.58))
      }
      if(l>8) {
        const n=Math.floor(l/6.5)
        for(let j=0;j<n;j++) {
          const q=mix(a,b,(j+.51)/n)
          const p=move(q,s+pi/2,.73)
          const d=len(p,center)
          if(d>16 && d<47 && edgeDistance(p,poly)>.57) {
            if(j%3===1&&Math.abs(p[0]-center[0])>6.7)lamp(p)
            else if(j%3===0&&Math.abs(q[0]-center[0])>6.3&&q[1]>84)bench(move(q,s-pi/2,.62),s)
          }
        }
      }
    }
    const placed=[]
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
    const randomPoint=()=>[Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*r(),Math.min(...zs)+(Math.max(...zs)-Math.min(...zs))*r()]
    for(let j=0;j<145;j++) {
      const p=randomPoint()
      if(!inside(p,poly)||edgeDistance(p,poly)<1.56)continue
      if(placed.length<6&&placed.every(q=>len(q,p)>6.5)){
        placed.push(p)
        if(placed.length===1)palmTree(p,9+r()*4.7)
        else tree(p,7.13+r()*6.32,r()<.34)
      } else if(j%3===0)bouquet(p,1+r()*2.1,1.5+r()*1.7)
      else if(j%7===0)plant(p)
    }
  }
  function offset(ray,side) {
    const {theta,inner,width}=ray
    return p=>side*((p[1]-inner[1])*Math.cos(theta)-(p[0]-inner[0])*Math.sin(theta))-width
  }
  for(let i=0;i<spokes.length;i++) {
    const a=spokes[i],b=spokes[(i+1)%spokes.length]
    let poly=clip(clip(boundary,offset(a,1)),offset(b,-1))
    // Cut a crescent out of each garden, following the surveyed ring.
    const mid=a.theta+((b.theta-a.theta+tau)%tau)*.5
    const keep=p=>(p[0]-center[0])*Math.cos(mid)+(p[1]-center[1])*Math.sin(mid)
    poly=clip(poly,p=>keep(p)-radius*.87)
    if(Math.cos(mid)>0&&Math.sin(mid)<0)poly=clip(poly,p=>p[1]+.89*(p[0]+13)-83.34)
    // The Glorieta has its own semicircular walk.
    if(Math.cos(mid)<-.72)poly=clip(poly,p=>p[0]+54+Math.abs(p[1]-116.6)*.54)
    const out=[]
    for(let j=0;j<poly.length;j++){
      const p=poly[j],q=poly[(j+1)%poly.length]
      if(Math.abs(keep(p)-radius*.87)<.005&&Math.abs(keep(q)-radius*.87)<.005){
        for(let k=0;k<7;k++){
          const v=mix(p,q,k/7)
          out.push(move(center,angle(center,v),radius))
        }
      } else if(Math.abs(keep(p)-radius*.87)<.005) out.push(move(center,angle(center,p),radius))
      else out.push(p)
    }
    // The mapped boundary runs clockwise. Garden borders expect CCW.
    const signed=out.reduce((s,p,j)=>s+p[0]*out[(j+1)%out.length][1]-p[1]*out[(j+1)%out.length][0],0)
    if(signed<0)out.reverse()
    if(out.length>2)plantBed(out)
  }

  // The monument has eight Araucarias, veined cream stone, rose steps,
  // a seated bronze flag bearer and the dedication dated 24 May 1930.
  const bronze=0x414947,patina=0x577066
  const monumentStone=batch(surface(512,512,c=>{
    const rand=rng(757),field=Float32Array.from({length:16384},rand)
    function noise(x,y){
      const a=Math.floor(x),b=Math.floor(y)
      const sample=(i,j)=>field[(i&127)+(j&127)*128]
      const f=x-a,g=y-b
      return (sample(a,b)*(1-f)+sample(a+1,b)*f)*(1-g)+(sample(a,b+1)*(1-f)+sample(a+1,b+1)*f)*g
    }
    const image=c.createImageData(512,512)
    for(let i=0;i<512*512;i++){
      const x=(i%512)/512,y=Math.floor(i/512)/512
      let k=0
      for(let s=4,f=.41;s<=128;s*=2,f*=.53)k+=noise(x*s,y*s)*f
      const vein=Math.abs(Math.sin(tau*(x*2.6+y*.51+2*k)))
      const shade=229+41*(k-.32)-Math.exp(-vein*19)*41+rand()*8
      image.data.set([shade,shade-4,shade-9,255],4*i)
    }
    c.putImageData(image,0,0)
  }),{},'Travertine')
  const plaques=batch(surface(768,512,c=>{
    const black='#262a29'
    c.lineCap='round'
    // Dedication cast into an arched bronze cartouche.
    let g=c.createLinearGradient(0,0,290,512)
    g.addColorStop(0,'#424243');g.addColorStop(.5,'#283338');g.addColorStop(1,'#49514b')
    c.fillStyle=g;c.beginPath();c.moveTo(16,55);c.quadraticCurveTo(192,-35,368,55)
    c.lineTo(368,501);c.lineTo(292,501);c.quadraticCurveTo(283,452,192,453)
    c.quadraticCurveTo(101,452,92,501);c.lineTo(16,501);c.closePath();c.fill()
    c.strokeStyle='#636356';c.lineWidth=4;c.stroke()
    c.textAlign='center'
    for(let [i,t] of ['EL','ECUADOR','A','CALDERÓN','24 de Mayo','de','1930'].entries()){
      const sizes=[41,59,39,62,47,34,51],y=[82,152,205,276,342,385,438][i]
      c.font='bold '+sizes[i]+'px serif';c.fillStyle='#111718';c.fillText(t,195,y+4,311)
      c.fillStyle='#a4a18a';c.fillText(t,192,y,311)
    }
    // Relief panels on the lower pier. Leaves follow a wreath of laurel.
    c.save();c.translate(575,242)
    c.fillStyle=black;c.beginPath();c.moveTo(-122,-153);c.lineTo(122,-153);c.lineTo(122,25)
    c.quadraticCurveTo(126,119,0,158);c.quadraticCurveTo(-126,119,-122,25);c.closePath();c.fill()
    c.strokeStyle='#666359';c.lineWidth=9;c.stroke()
    for(let s of [-1,1]){
      c.save();c.scale(s,1)
      c.strokeStyle='#3f443e';c.beginPath();c.moveTo(0,223);c.bezierCurveTo(224,169,138,65,161,-168);c.stroke()
      c.fillStyle='#3e4943'
      for(let i=0;i<=18;i++){
        const a=Math.min(pi/2,i*pi/19),x=154*Math.sin(a),y=214-243*(1-Math.cos(a))-Math.max(0,i-9)*17
        c.beginPath();c.ellipse(x,y,25,10,pi*.21-a,0,tau);c.fill()
      }
      c.restore()
    }
    c.strokeStyle='#63655d';c.lineWidth=9
    c.beginPath();c.arc(0,-28,61,0,tau);c.stroke()
    for(let j=0;j<12;j++){
      const a=j*pi/6;c.beginPath();c.moveTo(23*Math.cos(a),23*Math.sin(a)-28);c.lineTo(47*Math.cos(a),47*Math.sin(a)-28);c.stroke()
    }
    c.strokeStyle='#878579';c.beginPath();c.moveTo(-89,65);c.quadraticCurveTo(0,30,89,65);c.stroke()
    c.restore()
    grain(c,rng(381),23)
  },false),{alphaTest:.49},'Bronze dedication')
  const alloy=new Batch(new T.MeshPhongMaterial({vertexColors:true,shininess:31,specular:0x62665e}))
  alloy.mat.name='Abdón Calderón'
  batches.push(alloy)
  function monument() {
    const p=center
    const spokes=circle(p,5.84,36)
    slab(spokes,.157,0x718137)
    for(let i=0;i<spokes.length;i++) {
      const a=spokes[i],b=spokes[(i+1)%spokes.length]
      fence(a,b)
      bouquet(move(p,angle(p,a),5.34),.63+.33*r(),1.41)
      if(i%3===1)plant(move(p,angle(p,a),4.94))
      if(i%4===0)bouquet(move(p,angle(p,a),5.12),1.05,.6,true)
    }
    for(let j=0;j<8;j++){
      const q=move(p,(j+.5)*tau/8,4.992)
      araucariaTree(q,18+r()*10)
    }
    cast(p,6,6,.65,.54)
    const plinth=0xfff6e4,pink=0xdfae93
    function marble(a,b,y,Y,col,grainScale=1.7) {
      const tone=seedAt([y,Y])
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length,w=len(a[i],a[j])/grainScale,h=(Y-y)/grainScale
        const u=tone(),v=tone()
        monumentStone.face([up(a[i],y),up(a[j],y),up(b[j],Y),up(b[i],Y)],tint(col,.90+tone()*.15),[u,v,u+w,v,u+w,v+h,u,v+h],[.82,.85,1,1])
      }
      slab(b,Y,col,monumentStone,grainScale)
      if(a.length===4)slab([...a].reverse(),y,tint(col,.79),monumentStone,grainScale)
    }
    function stepped(q,width,depth,top,dTop,y,Y,col,a=0){
      marble(rect(q,width,depth,a),rect(q,top,dTop,a),y,Y,col)
    }
    function square(w,t,y,Y,col){stepped(p,w,w,t,t,y,Y,col)}
    function tier(r,y,h,col){
      const ring=circle(p,r,16).map(q=>move(p,angle(p,q)+pi/16,r))
      const upper=ring.map(q=>move(q,angle(q,p),.012))
      marble(ring,upper,y,y+h,col)
    }
    tier(4.34,.16,.28,0xbcae9e)
    tier(3.74,.44,.48,0xd9bda1)
    for(let k=0;k<5;k++){
      const radius=3.31-k*.26,y=.92+k*.203
      tier(radius,y,.177,tint(pink,k%2?.87:1))
      tier(radius+.014,y+.177,.026,0xe9c6af)
    }
    square(3.28,3.28,1.92,2.15,pink)
    square(3.23,2.89,2.15,2.23,0xffeed1)
    square(2.89,2.87,2.23,2.812,plinth)
    square(3.02,3.02,2.81,2.894,0xfcdfbe)
    square(2.94,2.75,2.894,3.028,plinth)
    square(2.65,2.55,3.023,3.221,plinth)
    square(2.73,2.73,3.215,3.313,0xe1d7bc)
    square(2.69,2.57,3.31,3.43,plinth)
    square(2.46,2.1,3.42,5.682,plinth)
    square(2.147,2.212,5.68,5.778,stone)
    square(2.31,2.31,5.778,6.03,plinth)
    square(2.03,2.03,6.03,6.35,pink)
    for(let j=0;j<4;j++){
      const a=tau*j/4,base=move(p,a,2.86)
      const q=(u,z,y)=>up(move(move(p,a,z),a+pi/2,u),y)
      stepped(base,1,.86,.948,.82,.82,1.75,pink,a)
      stepped(base,1.118,1.035,1.124,1.035,1.75,1.874,stone,a)
      plaques.face([q(-.46,3.369,.734),q(.46,3.369,.734),q(.46,3.369,1.763),q(-.46,3.369,1.763)],0xffffff,[.501,0,1,0,1,1,.501,1])
      // Raised leaf flame and curled stone slippers on the buttresses.
      for(let i=0;i<5;i++){
        const u=(i-2)*.047
        rod(q(u,2.91,1.875),q(u*1.3+.019,2.872,2.091),.051,.048,bronze,5)
        rod(q(u*1.3+.019,2.872,2.091),q(u*.74-.055,2.89,2.267-.081*Math.abs(i-2)),.049,.004,patina,5)
      }
      stepped(move(p,a,1.86),1.112,.52,1.112,.49,1.712,2.112,stone,a)
      for(let s of [-1,1]){
        let last=q(.198*s,1.438,2.631)
        for(let i=1;i<=8;i++){
          const f=i/8,v=1.438+.814*f,y=2.172+.46*(1-f)-.084*Math.sin(f*pi)
          const t=q(.198*s,v,y)
          rod(last,t,.083,.072,pink,7)
          const k=q(-.198*s,v,y)
          const h=(u,y)=>[u[0],u[1],y]
          cloth.face([t,last,h(last,2.09),h(t,2.09)],0xd3b59f)
          if(s>0){
            const mirror=q(-.198,v-.814/8,last[2])
            cloth.face([t,last,mirror,k],0xe6cab1)
          }
          last=t
        }
        const axis=q(s*.249,2.228,2.151)
        rod(axis,q(0,2.228,2.151),.141,.141,0xc7a184,12)
        for(let k=0;k<12;k++){
          const disk=u=>q(s*.249,2.228+.141*Math.cos(tau*u/12),2.151+.141*Math.sin(tau*u/12))
          cloth.face([axis,disk(k),disk(k+1)],0xdeae8b)
        }
      }
      const h=(y)=>1.23-(y-3.42)*.18/2.262+.022
      plaques.face([q(-.515,h(3.945),3.945),q(.515,h(3.945),3.945),q(.515,h(5.536),5.536),q(-.515,h(5.536),5.536)],0xffffff,[0,0,.499,0,.499,1,0,1])
      for(let s of [-1,1]){
        let last=q(s*.46,h(5.19),5.19)
        for(let i=1;i<=9;i++){
          const u=.459+.708*i/9,y=5.19-.264*Math.sin(i*pi/16)
          const t=q(u*s,h(y),y)
          rod(last,t,.048,.041,bronze,5)
          if(i%2||i<3)rod(t,q(s*(u+.043),h(y)+.048,y-.098),.053,.015,patina,5)
          last=t
        }
        for(let i=0;i<3;i++){
          const y=5.23-.058*i,t=.526+i*.051
          rod(q(s*t,h(y),y),q(s*t,h(y)+.069,y),.042,.046,bronze,7)
        }
      }
      // Circular medallions on the crown and vertical stone eggs below.
      for(let i=-4;i<=4;i++){
        rod(q(i*.252,1.139,5.903),q(i*.252,1.21,5.903),.112,.108,plinth,11)
        const k=q(i*.252,1.211,5.903)
        const disk=[]
        for(let n=0;n<11;n++)disk.push(q(i*.252+.108*Math.cos(tau*n/11),1.212,5.903+.108*Math.sin(tau*n/11)))
        for(let n=0;n<11;n++)solid.face([k,disk[n],disk[(n+1)%11]],0xf1e6cb)
      }
      for(let i=-6;i<=6;i++){
        const t=i*.211
        rod(q(t,1.479,2.834),q(t,1.39,3.021),.052,.094,0xead9b8,6)
      }
    }
    // Cream stone posts bound by sagging iron links.
    for(let j=0;j<16;j++) {
      const a=move(p,j*tau/16,4.16)
      lathe(a,[[.44,.144],[.516,.127,stone],[.54,.095,plinth],[1.163,.078,stone],[1.192,.111,0xf4e6ce],[1.26,.076,bronze],[1.36,.019,plinth]],7)
      let prev=up(a,1.17)
      for(let k=1;k<=8;k++){
        const next=up(move(p,(j+k/8)*tau/16,4.16),1.17-.267*Math.sin(pi*k/8))
        rod(prev,next,.016,.016,ink,4);prev=next
      }
    }
    // Local figure coordinates use side, height above the plinth and depth.
    // Sweep tailored sections around the coat, torso, shins and arms.
    function v(x,y,d=0){return [p[0]+x*1.074,p[1]+d*1.074,6.35+y*1.074]}
    function link(a,b,w,t=w,co=bronze,n=7){rod(v(...a),v(...b),w,t,co,n)}
    function head(x,h,d,R,H,co=bronze,n=9){oval(v(x,h,d),6.35+h*1.074,R,R*.93,H,co,n,5)}
    function sculpt(rings,n=11,co=bronze){
      let last
      for(let [x,y,d,rx,rd,twist=0] of rings){
        const current=Array.from({length:n},(_,i)=>{
          const t=i*tau/n+twist
          return v(x+rx*Math.cos(t),y,d+rd*Math.sin(t))
        })
        if(last)for(let i=0;i<n;i++){
          const j=(i+1)%n
          alloy.face([last[i],last[j],current[j],current[i]],tint(co,.82+.175*Math.sin(i*37)+.09*Math.cos(i*182)))
        }
        last=current
      }
    }
    const plain=solid
    solid=alloy
    const darkMetal=0x303632
    sculpt([[0,.002,.098,.84,.66],[.038,.132,.083,.77,.54],[.179,.24,.072,.704,.487],[.247,.332,.087,.591,.466],[.189,.474,.059,.431,.357],[.202,.53,.073,.029,.031]],11,0x6a655b)
    sculpt([[.011,.218,.088,.528,.386],[.12,.57,.04,.391,.296],[.11,.742,.062,.284,.227],[.201,.873,.065,.244,.196],[.194,.921,.061,.263,.21],[.243,1.153,.059,.299,.224],[.311,1.342,.072,.353,.246],[.331,1.474,.063,.319,.199],[.349,1.53,.047,.154,.143]],13)
    sculpt([[.184,.828,.067,.261,.229],[.177,.893,.051,.291,.236],[.204,.974,.061,.26,.216]],12,darkMetal)
    link([.346,1.51,.059],[.373,1.69,.038],.143,.124,darkMetal)
    sculpt([[.334,1.435,.038,.205,.184],[.36,1.52,.049,.161,.162],[.36,1.587,.048,.175,.159]],11,patina)
    for(let i=0;i<4;i++){
      const y=.86+i*.038
      link([-.037,y,-.022],[.19,y-.018,-.16],.019,.014,0x627169)
      link([.19,y-.018,-.16],[.428,y,.042],.014,.011,bronze)
    }
    link([.174,.877,-.191],[.177,.958,-.182],.041,.047,patina)
    for(let s of [-1,1]){
      link([.171+s*.138,1.49,-.1],[.239,1.168,-.161],.015,.019,patina)
      link([.235+s*.179,1.498,-.111],[.241,1.273,-.168],.022,.013,darkMetal)
    }
    // Face, ear, ridge of the nose and clustered curls.
    sculpt([[.307,1.619,-.09,.079,.089],[.343,1.694,-.042,.136,.153],[.348,1.808,-.034,.167,.177],[.359,1.929,-.008,.173,.168],[.37,2.027,.002,.126,.137],[.371,2.046,.007,.012,.012]],12,0x545550)
    head(.364,1.954,.016,.19,.151,darkMetal)
    head(.313,1.641,-.121,.073,.048,0x484e45,8)
    link([.252,1.702,-.196],[.353,1.696,-.198],.011,.009,darkMetal)
    link([.274,1.685,-.187],[.344,1.687,-.186],.009,.011,patina)
    for(let j of [-1,1]){
      head(.326+.073*j,1.789,-.176,.027,.016,darkMetal,6)
      head(.336+.071*j,1.748,-.14,.058,.041,0x515a51,7)
    }
    for(let j=0;j<8;j++)head(.374+.145*Math.cos(tau*j/8),1.921+.046*Math.sin(tau*j/8),.036+.14*Math.sin(tau*j/8),.053,.077,darkMetal,6)
    link([.311,1.827,-.183],[.287,1.751,-.24],.034,.017,0x656963)
    for(let j of [-1,1]){
      const k=.18*j
      link([.312+.111*j,1.841,-.172],[.31+.02*j,1.82,-.211],.024,.015,darkMetal)
      head(.361+.16*j,1.764,-.036,.031,.06,bronze,5)
      // Pleated breeches, gaiters and worn boots.
      const knee=[j<0?-.486:-.611,j<0?.68:.412,k-.15]
      const heel=[j<0?-.727:-.466,.158,-.27+k]
      link([.02,.71,k],knee,.187,.137,bronze,10)
      head(...knee,.149,.146)
      const calf=knee.map((v,i)=>v*.76+heel[i]*.24)
      link(knee,calf,.116,.14,darkMetal)
      link(calf,heel,.142,.078,darkMetal)
      link([calf[0],calf[1]-.021,calf[2]],calf,.155,.156,patina)
      link(heel,[heel[0]-.163,.106,heel[2]-.085],.098,.069,darkMetal,8)
      head(.302+.334*j,1.408-.039*j,.055,.151,.091,0x56605d)
      for(let i=0;i<5;i++)link([.304+.328*j+.049*i-.071,1.405-.035*j,-.065],[.307+.349*j+.051*i-.084,1.294-.033*j,-.061],.015,.011,patina,4)
      for(let i=0;i<4;i++)head(.217+.019*i+j*.084,.993+.098*i,-.149-.008*i,.024,.021,patina,5)
    }
    // Bracing hand against the stone, arm raised to grasp the standard.
    link([.607,1.406,.061],[.738,.84,.035],.127,.095)
    head(.738,.84,.035,.105,.117)
    head(-.331,1.682,-.066,.113,.115)
    link([.738,.84,.035],[.588,.451,-.163],.112,.078)
    link([.648,.596,-.102],[.609,.493,-.139],.107,.107,darkMetal)
    head(.588,.45,-.19,.105,.114)
    for(let i=0;i<4;i++)link([.55+.034*i,.456,-.251],[.547+.031*i,.366,-.208],.021,.016,bronze,5)
    link([-.046,1.447,.046],[-.331,1.682,-.066],.136,.108)
    link([-.331,1.682,-.066],[-.489,2.054,-.101],.108,.084)
    link([-.428,1.931,-.091],[-.471,2.003,-.096],.111,.1,darkMetal)
    head(-.489,2.068,-.105,.09,.11)
    for(let i=0;i<4;i++)link([-.46,2.008+.032*i,-.172],[-.528,2.023+.032*i,-.163],.021,.016,patina,5)
    link([-.663,.287,-.101],[-.395,3.041,-.101],.032)
    link([-.395,3.035,-.101],[-.368,3.267,-.101],.059,.004)
    // Deep folds and ribbons on the draped standard.
    function fold(i,j){
      const x=-.39-.087*i-.028*j+.059*Math.sin(.53*j+i)
      const y=2.733-.18*j-.056*i
      const d=.159*Math.sin(i*1.768+j*.128)-.126
      return v(x,y,d)
    }
    for(let j=0;j<10;j++)for(let i=0;i<5;i++)cloth.face([fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1)],i%2?0x424b47:bronze)
    solid=plain
    // Pigeons shelter in the cornices.
    function pigeon(q,h,a,s){
      const body=tint(0x697075,s)
      oval(q,h+.095,.124,.087,.084,body,7,4)
      oval(move(q,a,.093),h+.174,.054,.054,.071,tint(0x4d6063,s),7,4)
      rod(up(move(q,a,.128),h+.187),up(move(q,a,.183),h+.17),.021,.006,0x494743,4)
      cloth.face([up(move(q,a+pi/2,.051),h+.135),up(move(q,a-pi/2,.051),h+.135),up(move(q,a,-.227),h+.063)],0x303841)
    }
    for(let i of [-1,1]) {
      pigeon(move(p,i*.69,1.533),3.313,i*1.41,i<0?.76:1)
      pigeon(move(p,i*.799,1.326),6.04,.1,.8)
    }
    pigeon(move(p,.423,.906),6.35,1.64,1)
    pigeon(move(p,-.198,.798),6.35,-1.13,.6)
  }
  monument()

  // Open bandstand. The four copper tiers, dark cast posts and steps follow
  // the Glorieta visible from the upper terrace of the cathedral.
  const pavilion=way(1271376411).slice(0,-1)
  const gl=pavilion.reduce(([x,d],[u,v])=>[x+u/pavilion.length,d+v/pavilion.length],[0,0])
  const octagon=w=>Array.from({length:8},(_,i)=>move(gl,tau*i/8+pi/8,w))
  const roof=octagon(4.26),posts=octagon(3.662)
  prism(octagon(4.09),octagon(4.086),.036,.489,0x998573)
  prism(octagon(4.18),octagon(4.162),.525,.14,0xdfcdb8)
  for(let i=0;i<4;i++){
    const q=move(gl,0,4.51-i*.277)
    box(q,i*.158+.035,.45,2.47,.162,0xe5dacc)
  }
  for(let i=0;i<8;i++){
    const p=posts[i],q=posts[(i+1)%8]
    lathe(p,[[.664,.172],[.86,.147,dusk],[1.37,.115,dark],[1.433,.146,blue],[1.51,.103,dark],[3.115,.089,dark],[3.287,.173,blue],[3.4,.19,dark]],8)
    for(let j of [-1,1]){
      const end=mix(p,posts[(i+j+8)%8],.203)
      rod(up(p,2.829),up(end,3.393),.056,.04,dark)
    }
    if(i!==7){
      const a=angle(p,q),size=len(p,q)
      rail.face([up(p,.675),up(q,.675),up(q,1.481),up(p,1.481)],0xffffff,[0,0,size/2,0,size/2,1,0,1])
      box(mix(p,q,.5),1.472,size,.107,.076,blue,a)
    }
    const v=roof[i]
    drum(v,3.534,.071,.063,.129,gold,7)
    drum(v,3.663,.079,.021,.064,gold,7)
  }
  const layers=[[4.29,3.332,2.87],[3.034,3.894,1.871],[2.009,4.347,.869],[1.026,4.723,.173]]
  for(let i=0;i<4;i++){
    const [R,y,r]=layers[i],ring=octagon(R),inner=octagon(r),height=[.393,.323,.259,.167][i]
    prism(ring,ring,y,.142,dusk,false)
    prism(ring,inner,y+.142,height-0.01,0x447374,false)
    slab([...ring].reverse(),y,0x173e43)
    for(let j=0;j<8;j++)rod(up(ring[j],y+.14),up(inner[j],y+.14+height),.03,.017,0x698789,5)
  }
  lathe(gl,[[4.976,.213],[5.123,.184,blue],[5.22,.101,gold],[5.419,.012,dark]])
  cast(gl,5,4.3,.48,.42)
  for(const q of way(1296513962).filter((_,j)=>j%4===1))lamp(move(q,angle(gl,q),1.56))

  // Low stone basin in the southern walk. The clipped hedges and spikes
  // follow the outside edge of the basin rather than intersecting the water.
  const fountain=[17,117]
  function basin(){
    const water=batch(surface(512,512,c=>{
      const r=rng(1728)
      const g=c.createRadialGradient(256,256,0,256,256,257)
      g.addColorStop(0,'#558e8a');g.addColorStop(.69,'#7eaaa5');g.addColorStop(.93,'#597c79');g.addColorStop(1,'#36595c')
      c.fillStyle=g;c.fillRect(0,0,512,512)
      c.lineWidth=1.4
      for(let i=0;i<1950;i++){
        const a=tau*r(),rad=249*Math.sqrt(r())
        c.strokeStyle=i%3?'#c5ebde66':'#0e42584a'
        c.beginPath();c.arc(256+8*r(),256+8*r(),rad,a,a+.071*r());c.stroke()
      }
      grain(c,r,11)
    },false),{},'Fountain water')
    const ring=(r)=>circle(fountain,r,12)
    function rim(y,outer,inner,col){
      const a=ring(outer),b=ring(inner)
      for(let j=0;j<12;j++){
        const k=(j+1)%12
        solid.face([up(a[j],y),up(a[k],y),up(b[k],y),up(b[j],y)],col)
      }
    }
    const low=ring(3.94)
    slab(low,.193,0xa9b591,turf,2.11)
    for(let k=0;k<12;k++)fence(low[k],low[(k+1)%12],.216)
    for(let k=0;k<32;k++){
      const a=tau*k/32,q=move(fountain,a,3.443)
      if(k%5===0)plant(q)
      else bouquet(q,.548,.87)
    }
    drum(fountain,.19,3.092,3.084,.379,0xbbae93,12,false)
    drum(fountain,.565,3.178,3.152,.128,0xd3c5af,12,false)
    rim(.695,3.152,2.865,0xece5d3)
    const points=ring(2.867)
    for(let i=0;i<12;i++){
      const q=points[i],r=points[(i+1)%12]
      solid.face([up(r,.512),up(q,.512),up(q,.695),up(r,.695)],0x877e6c)
      const tri=[fountain,q,r]
      water.face(tri.map(p=>up(p,.537)),0xffffff,tri.flatMap(([x,d])=>[.5+(x-17)/5.743,.5+(d-117)/5.743]))
    }
    lathe(fountain,[[.512,.601],[.668,.592,stone],[.717,.489,0xefdfc3],[.916,.406,stone],[.995,.272,0xab9373],[1.297,.221,stone],[1.376,.264,0xa08865],[1.494,.216,stone],[1.637,.342,plinthCream],[1.826,.689,stone],[1.894,.691,plinthCream],[1.961,.738,stone],[2.036,.739,plinthCream]],12)
  }
  const plinthCream=0xece1c9
  basin()
  for(const s of [-1,1]) {
    for(const d of [87.5,99,135,147,156]) {
      const p=[-19.6+s*4.76,d]
      if(d===87.5&&s>0)continue
      if(d===99||d===147||d===156)lamp(p)
      else bench(p,-pi*s/2)
    }
  }
  for(let i=0;i<8;i++)lamp(move(center,(i+.5)*pi/4,16.03))
  for(const x of [-61,-51,-39,-28,-13,3,18,27]){
    lamp([x,163.55+x*.012])
    if(x!==-13&&x!==-28)bench([x+1.51,162.85+x*.012],0)
  }
  function bollard(p){
    lathe(p,[[.041,.116],[.084,.126,dusk],[.121,.094,blue],[.63,.08,dark],[.671,.105,blue],[.721,.099,dark],[.748,.072,0x526666]],7)
    cast(p,.27,.29,.5,.51)
  }
  for(let x=-59;x<28;x+=2.11) {
    if(Math.abs(x+19.2)>4.75)bollard([x,164.75+x*.013])
    if(x<-26||x>4)bollard([x,74.31+x*.013])
  }
  for(let x=-64;x<25;x+=8) {
    if(x>-25&&x<7)continue
    lamp([x,74.84+x*.012])
  }
  function bin(p){
    const cap=0x1c3c37
    lathe(p,[[.039,.23],[.133,.22,cap],[.834,.263,dusk],[.867,.277,blue],[.912,.259,cap]],10)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      const q=move(p,a,.221),t=move(p,a,.266)
      rod(up(q,.119),up(t,.827),.018,.021,blue,4)
    }
    drum(p,.914,.217,.201,.003,0x1b1b1a,10)
    cast(p,.54,.518,.2,.54)
  }
  for(let p of [[-25.67,78.75],[-24.1,89.48],[-7.279,102.36],[-4.58,129.37],[-24.88,136.69],[-13.05,160.77],[11.239,162.62]])bin(p)
  // Civic wayfinding signs, type and borders rendered locally.
  const plaquesRoad=batch(surface(768,384,c=>{
    c.textAlign='center'
    for(let j=0;j<2;j++){
      const y=j*192
      c.fillStyle='#274a4b';c.fillRect(0,y,768,192)
      c.strokeStyle='#cfcaab';c.lineWidth=6;c.strokeRect(7,y+7,754,178)
      c.fillStyle='#ffcc3c';c.fillRect(26,y+26,31,76)
      c.fillStyle='#22599a';c.fillRect(26,y+102,31,35)
      c.fillStyle='#ee4034';c.fillRect(26,y+137,31,29)
      c.fillStyle='#eee6bd';c.font='bold 32px sans-serif';c.fillText('C U E N C A',406,y+53)
      c.fillStyle='#fff6de';c.font='bold 67px serif';c.fillText(j?'BENIGNO MALO':'PARQUE CALDERÓN',409,y+142,647)
    }
    grain(c,rng(247),13)
  },false),{},'Cuenca park plaques')
  function sign(p,a,street=false){
    const w=street?.756:1.088,h=w*.5,y=street?2.48:1.035
    const pos=(x,d,level)=>up(move(move(p,a,x),a+pi/2,d),level)
    for(let s of [-1,1]){
      const x=street?0:s*w*.822
      if(!street||s===1){
        const foot=move(p,a,x)
        drum(foot,.038,.042,.038,y+h+.008,dark,7)
        drum(foot,.035,.089,.061,.233,blue,7)
        cast(foot,.19,.171)
      }
      const v=street?0:.5
      plaquesRoad.face([pos(-s*w,-s*.064,y),pos(s*w,-s*.064,y),pos(s*w,-s*.064,y+h),pos(-s*w,-s*.064,y+h)],0xffffff,[0,v,1,v,1,v+.5,0,v+.5])
    }
    box(p,y,w*2,.121,h,dark,a)
    cast(p,w*1.43,.456,a,.46)
  }
  sign([-24.83,77.53],1.03)
  sign([-26.14,74.65],1.25,true)
  function flag(p) {
    lathe(p,[[.04,.184],[.089,.196,blue],[.28,.172,dark],[.406,.106,blue],[.438,.131,0x869196],[.476,.067,0x656f6f],[6.551,.047,0x899390],[6.584,.095,gold],[6.701,.037,0xecc26c]])
    const texture=(i,u)=>{
      const f=i/24
      return [p[0]+f*2.41,p[1]+(.16+.06*f)*Math.sin(f*11.7)+f*u*.097,6.462-u+.12*Math.sin(f*8.2)-.22*f]
    }
    for(const [top,h,col] of [[0,.72,0xffc808],[.72,.36,0x1955b2],[1.08,.36,0xdb3827]]){
      for(let i=0;i<24;i++){
        const g=i=>.84+.21*Math.sin(i*.56)
        cloth.face([texture(i,top+h),texture(i+1,top+h),texture(i+1,top),texture(i,top)],col,null,[g(i),g(i+1),g(i+1)*1.13,g(i)*1.13])
      }
    }
    cast(p,.303,.27,0,.52)
  }
  flag([-27,76.91]);flag([-11.53,83.1]);flag([-27.45,156]);flag([-13,156])

  // Compact saloons parked along the four roads. The body has a separate
  // shoulder, rocker, wheel arches and roof. Reflections are local artwork
  // laid into the glazing so they remain inexpensive on a phone.
  const glazing=batch(surface(768,384,c=>{
    const r=rng(24),sky=c.createLinearGradient(0,0,0,384)
    sky.addColorStop(0,'#a6bfc9');sky.addColorStop(.49,'#516f7c');sky.addColorStop(1,'#212f39')
    c.fillStyle=sky;c.fillRect(0,0,768,384)
    for(let i=0;i<11;i++){
      const x=i*74,y=154+r()*69
      c.fillStyle='#27383a';c.fillRect(x,y,74,384-y)
      for(let j=0;j<9;j++){
        c.fillStyle=r()<.5?'#32484a':'#354b4d'
        c.fillRect(x+5+(j%3)*24,y+13+Math.floor(j/3)*52,13,32)
      }
    }
    for(let i=0;i<12;i++){
      const x=r()*768,y=r()*154+81,w=r()*41+22
      c.fillStyle='#243538';c.fillRect(x-3,y,9,384)
      for(let k=0;k<97;k++){
        const a=r()*tau,R=r()*w
        c.beginPath();c.ellipse(x+Math.sin(a)*R,y+Math.cos(a)*R,r()*14,r()*16,a,0,tau);c.fill()
      }
    }
    const shade=c.createLinearGradient(0,0,768,268)
    shade.addColorStop(0,'#4f7b9855');shade.addColorStop(.52,'#4f8da425');shade.addColorStop(.53,'#fefbfb3b');shade.addColorStop(1,'#485e8505')
    c.fillStyle=shade;c.fillRect(0,0,768,384);grain(c,r,7)
  }),{side:T.DoubleSide},'Glazing')
  const carMarks=batch(surface(512,256,c=>{
    c.fillStyle='#fff4b1';c.fillRect(0,0,512,125)
    c.fillStyle='#171823';c.textAlign='center';c.font='bold 111px sans-serif'
    c.fillText('TAXI',256,104,407)
    c.fillStyle='#e8e7cb';c.fillRect(0,128,512,128)
    c.fillStyle='#f69523';c.fillRect(0,128,512,31)
    c.fillStyle='#241d1b';c.font='bold 26px sans-serif';c.fillText('ECUADOR',256,155)
    c.font='bold 88px sans-serif';c.fillText('AZUAY',256,239,393)
  },false),{side:T.DoubleSide},'Vehicle emblems')
  function taxi(p,a,body,variant=0) {
    const local=(x,d)=>move(move(p,a,x),a+pi/2,d)
    const v=(x,d,y)=>up(local(x,d),y)
    const part=(x,d,y,w,l,h,c)=>box(local(x,d),y,w,l,h,c,a)
    const tire=0x242425,rim=0xb8bdbe,trim=0x303338,glass=0x29333b
    const yellow=body===0xf7b01e
    const near=(p[0]>-34&&p[0]<10)
    const wb=1.36
    const hull=[[-2.184,.674,.827,.285],[-2.125,.837,.866,.208],[-1.893,.878,.884,.166]]
    for(let side of [-1,1]) {
      for(let j=0;j<=8;j++){
        const f=pi*j/8
        hull.push([side*wb-.357*Math.cos(f),.89,.894-.034*side,.318+Math.sin(f)*.37])
      }
      if(side===-1)hull.push([-.956,.877,.925,.158],[.956,.877,.871,.158])
    }
    hull.push([1.835,.873,.799,.158],[2.038,.821,.735,.214],[2.13,.685,.68,.254])
    const section=(i,s)=>{
      const [x,d,y,b]=hull[i]
      return [v(x,s*(d-.037),b),v(x,s*d,b+.18*(y-b)),v(x,d*s,y-.082),v(x,d*s*.891,y),v(x,0,y+.048)]
    }
    const colors=[.51,.89,1,.99]
    for(let s of [-1,1]){
      for(let i=1;i<hull.length;i++){
        const A=section(i-1,s),B=section(i,s)
        for(let j=0;j<4;j++){
          const vertices=[A[j],B[j],B[j+1],A[j+1]]
          if(s===1)vertices.reverse()
          solid.face(vertices,tint(body,colors[j]),null,[.89,.89,1,1])
        }
      }
      const i=s<0?0:hull.length-1,F=section(i,1),G=section(i,-1)
      for(let j=0;j<3;j++){
        const u=[G[j],F[j],F[j+1],G[j+1]]
        if(s<0)u.reverse()
        solid.face(u,tint(body,colors[j]))
      }
      const face=[G[3],F[3],G[4]]
      solid.face(s<0?face.reverse():face,body)
    }
    const post=variant===1?-1.124:-.886,end=variant===1?-1.78:-1.596
    const roofY=variant===1?1.523:1.435
    for(let s of [-1,1]){
      const window=[v(end,s*.779,.902),v(1.01,s*.778,.874),v(.289,s*.663,roofY),v(post,s*.68,roofY)]
      const [A,B,C,D]=window
      cloth.face(window,trim)
      const point=(x,t)=>mix(mix(A,B,x),mix(D,C,x),t)
      for(let [l,b] of [[.043,.474],[.522,.96]]){
        const cut=(x,t)=>{const q=point(x,t);q[0]+=Math.cos(a+pi/2)*s*.007;q[1]+=Math.sin(a+pi/2)*s*.007;return q}
        glazing.face([cut(l,.092),cut(b,.092),cut(b,.938),cut(l,.938)],0xffffff,[l,0,b,0,b,1,l,1])
      }
      for(let [P,Q,w] of [[B,C,.044],[A,D,.078],[C,D,.04],[A,B,.029]])rod(P,Q,w,w,body,4)
      rod(v(.783,s*.757,.984),v(.726,s*.936,.996),.024,.041,trim)
      part(.692,s*.956,.979,.129,.183,.088,body)
      part(.633,s*.946,.989,.008,.161,.061,0x51717b)
      part(-.08,s*.89,.242,1.82,.021,.032,trim)
      const pillar=(end+1.01)*.5
      rod(v(pillar,s*.88,.269),v(pillar,s*.88,.812),.005,.006,trim,4)
      for(let x of [-.76,.02]){
        part(x,s*.891,.744,.178,.023,.033,trim)
        part(x,s*.903,.753,.156,.022,.022,rim)
      }
      for(let side of [-1,1]){
        const x=wb*side,d=.816*s,y=.34
        const n=near?18:12
        const point=(k,r,offset)=>v(x+r*Math.cos(k*tau/n),d+offset*s,y+r*Math.sin(k*tau/n))
        rod(v(x,.683*s,y),v(x,.909*s,y),.325,.325,tire,n)
        for(let k=0;k<n;k++) {
          const ring=(k,r)=>point(k,r,.095)
          cloth.face([ring(k,.328),ring(k+1,.328),ring(k+1,.223),ring(k,.223)],tire,null,[.81,.87,1,1])
          cloth.face([ring(k,.226),ring(k+1,.226),v(x,d+.093*s,y)],near?0x454849:rim)
          if(near){
            cloth.face([point(k,.216,.101),point(k+1,.216,.101),point(k+1,.189,.105),point(k,.189,.105)],rim)
            if(k%3===0)cloth.face([point(k,.196,.105),point(k+1,.196,.105),point(k+2,.048,.11),point(k-.47,.048,.11)],0xcccdca)
            cloth.face([point(k,.063,.116),point(k+1,.063,.116),v(x,d+s*.116,y)],0x9b9f9e)
          }
        }
        cast(local(x,d),.42,.27,a,.86)
      }
      // Headlight bezels, corner markers and wraparound brake lights.
      for(let [x,d,y,w,b,h,col] of [[2.124,.531,.517,.03,.31,.132,0xdddad0],[2.136,.659,.523,.021,.068,.115,0xedb341],[-2.186,.497,.584,.03,.343,.174,0xab2a1c],[-2.198,.475,.629,.016,.222,.055,0xfbb970],[-2.119,.819,.606,.122,.032,.112,0x941c12]]){
        part(x,d*s,y,w,b,h,col)
      }
      const X=s<0?end:1.008,T=s<0?post:.291,Y=s<0?.91:.879
      glazing.face([v(X,-.771,Y),v(X,.771,Y),v(T,.658,roofY),v(T,-.658,roofY)],0xffffff)
      const plate=s===1?2.158:-2.206
      carMarks.face([v(plate,-.214,.364),v(plate,.214,.364),v(plate,.214,.509),v(plate,-.214,.509)],0xffffff,s===1?[0,0,1,0,1,.487,0,.487]:[1,0,0,0,0,.487,1,.487])
      if(yellow){
        const x=s*.13-.225
        carMarks.face([v(x,-.256,roofY+.083),v(x,.256,roofY+.083),v(x,.256,roofY+.201),v(x,-.256,roofY+.201)],0xffffff,s===1?[0,.526,1,.526,1,1,0,1]:[1,.526,0,.526,0,1,1,1])
      }
    }
    for(let s of [-1,1]){
      const x=s>0?.289:post,y=roofY
      cloth.face([v(x,-.66,y),v(x,.66,y),v(-.24,.63,y+.054),v(-.24,-.63,y+.054)],body)
    }
    part(2.128,0,.39,.041,.731,.202,trim)
    part(2.132,0,.295,.029,1.083,.073,0x323434)
    part(-2.179,0,.338,.04,1.28,.061,trim)
    if(yellow)part(-.225,0,roofY+.044,.251,.524,.169,0xffca48)
    if(near){
      part(2.15,0,.555,.008,.72,.029,rim)
      part(-2.186,0,.564,.012,.598,.023,rim)
      for(let i=0;i<4;i++)part(2.15,0,.407+i*.036,.007,.696,.01,0x888e94)
      part(-.24,0,.143,3.7,1.41,.115,tire)
    }
    cast(p,3.22,1.4,a,.82)
    cast(p,2.69,1.18,a,.76)
  }
  taxi([8.9,71.2],pi,0xf7b01e)
  taxi([-31.4,70.56],pi,0xf7b01e)
  taxi([-46.8,69.32],pi,0x8e3c2e,1)
  taxi([-52.55,69.6],pi,0xe3ded5)
  taxi([-5,168],0,0xf7b01e)
  taxi([-40,167.36],0,0x436375,1)
  taxi([22,168.32],0,0xbcbcae)
  taxi([-72,136],pi/2,0xf7b01e)
  taxi([37.52,128],-pi/2,0x7e3939,1)
  taxi([36,98],-pi/2,0xf7b01e)
  const shade=new Batch(new T.MeshBasicMaterial({map:shadows,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
  shade.face(rect([-16,116],128,128).map(p=>up(p,.039)),0xffffff)
  batches.push(shade)
  batches.forEach(b=>b.add(group))
  scene.add(group)
  return group
}
