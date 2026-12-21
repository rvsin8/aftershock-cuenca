// Catedral de la Inmaculada Concepción, Cuenca. The park faces the +Z end.
// Model in metres, then fit the game's existing local (40 x 80) transform.
import * as T from 'three'
import {clay,stone,glaze,tracery,atlasRects} from './cathedral-detail.js'

const pi=Math.PI, tau=2*pi, {sin,cos,min,max,sqrt}=Math
const white=0xffffff, cream=0xfffdf4, buff=0xd9be9c, biscuit=0xe8cfaa, edge=0xa87b60,
      umber=0x724332, deep=0x47261e, rose=0xd99b8b, red=0xb86f52, basalt=0x423936,
      plum=0x685149, gilt=0xb18143, moss=0x615845, verdigris=0x28393b, iron=0x372b26
const full=[0,0,1,0,1,1,0,1]
function repeat(w,h,x=0,y=0){return [x,y,x+w,y,x+w,y+h,x,y+h]}
const cache=new Map()
function color(value){
  if(value.isColor)return value
  if(!cache.has(value))cache.set(value,new T.Color(value))
  return cache.get(value)
}

// Emit only the visible faces for mouldings, dentil courses and voussoirs.
// Per-corner multipliers model soft occlusion under projections and in niches.
class Surface {
  constructor(name,material) {
    this.name=name
    this.mat=material
    this.points=[];this.uv=[];this.rgb=[];this.faces=[]
  }
  face(a,b,c,d,col,uv=full,gain=1){
    let start=this.points.length/3
    const rgb=color(col)
    for(let i=0;i<(d?4:3);i++){
      const p=i===0?a:i===1?b:i===2?c:d, k=typeof gain==='number'?gain:gain[i]
      this.points.push(p[0],p[1],p[2])
      this.uv.push(uv[i*2],uv[i*2+1])
      this.rgb.push(rgb.r*k,rgb.g*k,rgb.b*k)
    }
    this.faces.push(start,start+1,start+2)
    if(d)this.faces.push(start,start+2,start+3)
  }
  finish(root){
    if(!this.faces.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.faces);g.computeVertexNormals()
    g.scale(40/48.1,1,80/100.8)
    const m=new T.Mesh(g,this.mat)
    m.name='Catedral Nueva · '+this.name
    m.receiveShadow=true;m.castShadow=!this.mat.alphaTest
    root.add(m)
  }
}
export function cathedral(){
  const root=new T.Group();root.name='Catedral Nueva'
  let seed=43563
  const rand=()=>(seed=seed*48271%2147483647)/2147483647
  const tex=clay(), tile=glaze(), mineral=stone()
  const mat=o=>new T.MeshLambertMaterial({vertexColors:true,...o})
  const brick=new Surface('Ladrillo',mat({map:tex}))
  const stucco=new Surface('Piedra y estuco',mat({map:mineral}))
  const metal=new Surface('Bronce',new T.MeshPhongMaterial({vertexColors:true,specular:0x534537,shininess:18}))
  const art=new Surface('Tracería',mat({map:tracery(),alphaTest:.43,side:T.DoubleSide}))
  const ceramic=new Surface('Azulejos',new T.MeshPhongMaterial({map:tile,vertexColors:true,specular:0x7a97b0,shininess:38}))
  const opaque=[brick,stucco,metal,art,ceramic]

  let X=0,Z=0,A=0,C=1,S=0
  function local(x,z,a,fn){
    const px=X,pz=Z,pa=A
    X+=x*C+z*S;Z+=z*C-x*S;A+=a;C=cos(A);S=sin(A)
    fn();X=px;Z=pz;A=pa;C=cos(A);S=sin(A)
  }
  const v=(x,y,z)=>[X+x*C+z*S,y,Z+z*C-x*S]
  function ring(n,r,fn,offset=0){
    for(let i=0;i<n;i++){
      const a=offset+tau*i/n
      local(r*sin(a),r*cos(a),a,()=>fn(i))
    }
  }
  const step=m=>m===brick?9.86:3.7
  function panel(x,y,z,w,h,col,m=stucco,gain=1){
    const a=x-w*.5,b=x+w*.5,l=step(m)
    m.face(v(a,y,z),v(b,y,z),v(b,y+h,z),v(a,y+h,z),col,repeat(w/l,h/l,a/l,y/l),gain)
  }
  function trimPanel(name,x,y,z,w,h,col=white,gain=1,flipped=false){
    const [u,t,a,b]=atlasRects[name],p=flipped?u+a-2:u+2,q=flipped?u+2:u+a-2
    const l=x-w*.5,r=x+w*.5,lo=1-(t+b-2)/1024,hi=1-(t+2)/1024
    art.face(v(l,y,z),v(r,y,z),v(r,y+h,z),v(l,y+h,z),col,[p/2048,lo,q/2048,lo,q/2048,hi,p/2048,hi],gain)
  }
  // Dimensions use the lower edge of the block for y. Back and bottom faces
  // can be suppressed for sunk relief work on a single facade.
  function block(x,y,z,w,h,d,col,m=stucco,gain=1,relief=false){
    const a=x-.5*w,b=x+.5*w,l=z-.5*d,f=z+.5*d,T=y+h
    const aa=v(a,y,f),bb=v(b,y,f),cc=v(b,T,f),dd=v(a,T,f),
      ee=v(a,y,l),ff=v(b,y,l),gg=v(b,T,l),hh=v(a,T,l)
    const s=step(m),uv=repeat(w/s,h/s,a/s,y/s),side=repeat(d/s,h/s,l/s,y/s)
    m.face(aa,bb,cc,dd,col,uv,gain)
    m.face(bb,ff,gg,cc,col,side,gain)
    m.face(ee,aa,dd,hh,col,side,gain)
    m.face(dd,cc,gg,hh,col,repeat(w/s,d/s),gain)
    if(!relief){
      m.face(ff,ee,hh,gg,col,uv,gain)
      m.face(ee,ff,bb,aa,col,repeat(w/s,d/s),gain)
    }
  }
  function raised(x,y,z,w,h,d,col,m=stucco,gain=1){block(x,y,z-d*.5,w,h,d,col,m,gain,true)}
  function plank(x,y,z,x1,y1,z1,w,d,col,m=metal){
    const length=Math.hypot(x1-x,y1-y,z1-z),dx=(x1-x)/length,dy=(y1-y)/length,dz=(z1-z)/length
    if(!length)return
    const l=Math.hypot(dx,dz),u=l?dz/l:1,f=l?-dx/l:0
    const pt=(a,b,c)=>v(x+a*length*dx+u*b*w+dy*f*c*d,y+a*length*dy+l*c*d,z+a*length*dz+f*b*w-dy*u*c*d)
    const a=pt(0,-.5,.5),b=pt(0,.5,.5),c=pt(1,.5,.5),e=pt(1,-.5,.5),
          g=pt(0,-.5,-.5),h=pt(0,.5,-.5),j=pt(1,.5,-.5),k=pt(1,-.5,-.5)
    m.face(a,e,c,b,col);m.face(b,c,j,h,col);m.face(h,j,k,g,col);m.face(g,k,e,a,col)
    m.face(a,b,h,g,col);m.face(k,j,c,e,col)
  }

  // Revolve a series of radial sections around the vertical axis. A local
  // profile may step outward to form a tapered course, hood, or shadow line.
  function lathe(x,y,z,rows,n=24,m=stucco,offset=0,repeats=0){
    const s=step(m),freq=repeats||tau*rows[0][1]/s
    let prev
    for(let row=0;row<rows.length;row++){
      const [h,r,col,gain=1,ty=h/s]=rows[row],curr=[]
      for(let i=0;i<n;i++){
        const a=tau*i/n+offset
        curr.push(v(x+r*sin(a),y+h,z+r*cos(a)))
      }
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n,ly=rows[row-1][4]??rows[row-1][0]/s
        const uv=repeat(freq/n,ty-ly,freq*i/n,ly)
        if(r===0)m.face(prev[i],prev[j],curr[j],null,col,uv,gain)
        else m.face(prev[i],prev[j],curr[j],curr[i],col,uv,gain)
      }
      prev=curr
    }
  }
  function drum(x,y,z,r,h,col,r1=r,n=16,m=stucco,cap=false){
    const rows=[[0,r],[h,r1,col]]
    if(cap&&r1)rows.push([h,0,col])
    lathe(x,y,z,rows,n,m)
  }
  function globe(x,y,z,r,h,col,n=10,m=metal){
    const p=[]
    for(let i=0;i<=5;i++)p.push([-h*cos(i*pi/5),Math.max(.001,r*sin(i*pi/5)),col])
    lathe(x,y,z,p,n,m)
  }

  // Traceried opening and order of mouldings. A pair (radius,projection)
  // generates either a ring, a reveal, or a splayed transition. Side jambs
  // follow the same profile, keeping solid profiles visible at oblique angles.
  function order(x,cy,base,sections,n=18,span=pi,fy=1){
    const h=cy-base
    let prev
    for(let k=0;k<sections.length;k++){
      const [r,z,col,m=stucco,light=1]=sections[k],curr=[]
      for(let i=0;i<=n;i++){
        const a=span*i/n;curr.push(v(x+r*cos(a),cy+r*fy*sin(a),z))
      }
      if(prev){
        const [pr,pz]=sections[k-1],t=Math.hypot(r-pr,z-pz)/step(m)
        const f=span*r/(step(m)*n)
        for(let i=0;i<n;i++){
          const uv=repeat(t,f,0,i*f)
          if(pr<.001)m.face(prev[i],curr[i],curr[i+1],null,col,uv,light)
          else m.face(prev[i],curr[i],curr[i+1],prev[i+1],col,uv,light)
        }
        if(h>0){
          const L=typeof light==='number'?light:[light[0],light[1],light[1],light[0]],uv=repeat(t,h/step(m))
          m.face(v(x+pr,base,pz),v(x+r,base,z),curr[0],prev[0],col,uv,L)
          m.face(prev[n],curr[n],v(x-r,base,z),v(x-pr,base,pz),col,uv,L)
        }
      }
      prev=curr
    }
  }
  function ringFace(x,y,z,inner,outer,col,depth=0,n=24,m=stucco,gain=1){
    const profile=[[inner,z,col,m,.72],[outer,z,col,m,gain]]
    if(depth){
      if(inner>0)profile.unshift([inner,z-depth])
      profile.push([outer,z-depth,col,m,.74])
    }
    order(x,y,y,profile,n,tau)
  }
  function apertureFill(x,cy,base,z,r,col,m=stucco,n=18){
    panel(x,base,z,2*r,cy-base,col,m,[1,1,.64,.64])
    order(x,cy,cy,[[0,z],[r,z,col,m,[.71,.45,.45,.71]]],n)
  }
  // A rectangular masonry wall with a real through opening, including soffit
  // and inward-facing jambs. The tower voids show the sky through other bays.
  function pierced(x,y,z,w,top,r,cy,depth,tone=white,n=20,shadow=.52,back=true){
    const pz=z-depth
    function face(f,reverse){
      function q(x1,y1,x2,y2,x3,y3,x4,y4,shade){
        const ax=[x1,x2,x3,x4],ay=[y1,y2,y3,y4],uv=[]
        if(reverse){ax.reverse();ay.reverse();shade.reverse()}
        const points=ax.map((u,i)=>{uv.push(u/9.86,ay[i]/9.86);return v(x+u,ay[i],f)})
        brick.face(...points,tone,uv,shade.map(g=>reverse?.17:g))
      }
      q(-w/2,y,-r,y,-r,top,-w/2,top,[.76,.92,.79,.6])
      q(r,y,w/2,y,w/2,top,r,top,[.92,.76,.6,.79])
      for(let i=0;i<n;i++){
        const u=i*pi/n,a=r*cos(u),b=cy+r*sin(u),c=r*cos(u+pi/n),d=cy+r*sin(u+pi/n)
        q(c,d,a,b,a,top,c,top,[.85,.85,.69,.69])
      }
    }
    face(z,false)
    if(back)face(pz,true)
    order(x,cy,y,[[r,pz],[r,z,white,brick,[shadow*.29,shadow,shadow,shadow*.29]]],n)
  }
  function sunburst(x,y,z,r,b,n,col,m=brick,fy=1){
    for(let i=0;i<n;i++){
      const a=i*pi/n+.0026,p=(i+1)*pi/n-.0026
      const pt=(t,d)=>v(x+d*cos(t),y+d*fy*sin(t),z)
      m.face(pt(a,r),pt(a,r+b),pt(p,r+b),pt(p,r),col,
        repeat(b/step(m),r*pi/n/step(m),i*.027,i*.043),.69+rand()*.32)
    }
  }

  function bowl(y,r,h,count,segments=8,layers=12,m=ceramic,col=white){
    const n=count*segments,stride=n+1,start=m.points.length/3,base=color(col)
    for(let j=0;j<=layers;j++){
      const p=1.55*j/layers,d=cos(p)
      for(let i=0;i<=n;i++){
        const a=tau*i/n,k=(i%segments===0&&m===ceramic?.048:0),radius=d*(r+k)
        const loc=v(radius*sin(a),y+h*sin(p)+k*.35,radius*cos(a))
        const gain=.79+.2*sin(p)+.04*sin(a*3+.28)
        m.points.push(...loc);m.uv.push(i/segments,j/layers)
        m.rgb.push(base.r*gain,base.g*gain,base.b*gain)
        if(i<n&&j<layers){
          let ix=start+j*stride+i
          m.faces.push(ix,ix+1,ix+stride+1,ix,ix+stride+1,ix+stride)
        }
      }
    }
  }
  function acroterion(x,y,z,s){
    lathe(x,y,z,[[0,.197*s],[.16*s,.197*s,edge],[.31*s,.154*s,biscuit],
      [.46*s,.085*s,cream],[.58*s,0,buff]],7)
  }
  function lantern(y,r,h,high,main){
    const s=h/5.9,n=high?40:24
    lathe(0,y,0,[
      [0,r*1.05],[.12*s,r*1.13,buff],[.37*s,r*.98,cream],
      [.5*s,r*1.08,edge],[.59*s,r*1.13,cream],[.72*s,r*1.13,buff],
      [.8*s,r,cream],[.94*s,r,buff],[3.61*s,r,cream],[3.72*s,r*1.07,edge],
      [3.91*s,r*1.11,cream],[4.07*s,r*1.15,buff],[4.16*s,r*1.19,cream],
      [4.24*s,r*1.06,biscuit],[4.45*s,r*1.08,edge],[4.51*s,r*1.11,cream]
    ],n)
    ring(high?10:8,r,()=>{
      trimPanel('arch',0,y+.78*s,.025,r*.53,2.9*s)
      const d=r*(high?.31:.39)
      raised(d,y+.76*s,.081,.114*r,2.6*s,.18*r,biscuit)
      raised(d,y+2.91*s,.081,.182*r,.16*s,.24*r,cream)
    })
    if(high)ring(32,r*1.08,()=>raised(0,y+3.72*s,.052,.143*r,.18*s,.11*r,buff))
    bowl(y+4.51*s,r*1.06,1.28*s,8,4,5)
    const cap=y+5.7*s
    lathe(0,cap,0,[[0,.29*r],[.11*s,.33*r,biscuit],[.21*s,.26*r,cream],
      [.71*s,.21*r,cream],[.79*s,.32*r,edge],[.89*s,.33*r,biscuit],
      [.98*s,.28*r,cream],[1.39*s,.11*r,buff],[1.5*s,.16*r,plum]],10)
    const peak=cap+1.5*s
    drum(0,peak,0,.069*s,main?3.15:.95*s,iron,.026*s,7,metal)
    globe(0,peak+.15*s,0,.185*r,.164*s,gilt,8)
    if(main){
      block(0,peak+2.12,0,1.32,.071,.061,iron,metal)
      block(0,peak+2.12,0,.07,.071,1.3,iron,metal)
      for(let side of [-1,1]){
        for(let a of [0,pi/2])local(0,0,a,()=>{
          ringFace(.58*side,peak+2.15,.028,.071,.108,gilt,.04,10,metal)
          plank(0,peak+.29,0,side*.55,peak+.39,0,.18,.108,gilt)
        })
      }
      globe(0,peak+3.13,0,.067,.109,gilt,7)
    }else{
      globe(0,peak+.71*s,0,.085*r,.127*s,iron,6)
    }
  }
  function colonnade(r,y,count,balusters){
    // Between the pilasters are white, perforated rails and the moulded
    // panels of the central cupola. Offset each segment to the chord.
    if(balusters)count*=2
    const step=pi/count,x=r*cos(step),width=2*r*sin(step)
    ring(count,x,()=>{
      if(balusters){
        for(let i of [-1,1])trimPanel('baluster',width*i/4,y,.037,width/2,.66,cream)
      }else{
        for(let i=-1;i<=1;i++)trimPanel('rail',width*i/3,y,-.023,width/3,.64,cream)
      }
    },step)
  }
  function cupola(z,main=false){
    const n=main?16:8,r=main?8.06:7.07,base=main?34.24:31.01,h=main?8.1:7.1
    local(0,z,0,()=>{
      const low=23.4,ent=main?30.03:29.07
      lathe(0,0,0,[
        [low,r+.14],[23.65,r+.14,plum],[23.84,r+.23,buff],
        [24.01,r+.17,biscuit],[24.27,r+.17,cream],[24.41,r,edge],
        [ent-.76,r,cream,[.72,.72,.94,.94]],[ent-.51,r,cream,[.94,.94,.63,.63]],
        [ent-.4,r+.21,buff],[ent-.24,r+.24,cream],
        [ent-.22,r+.13,edge],[ent+.04,r+.16,buff],[ent+.09,r+.27,cream],
        [ent+.21,r+.31,biscuit],[ent+.34,r+.49,cream],[ent+.51,r+.49,cream],
        [ent+.58,r+.22,edge],[base-.89,r+.22,biscuit],[base-.76,r+.32,buff],
        [base-.68,r+.43,cream],[base-.57,r-.07,plum],[base-.24,r-.12,basalt],
        [base,r-.19,cream]
      ],n*6)
      ring(n,r,()=>{
        if(main){
          const b=24.77,cy=27.57
          apertureFill(0,cy,b,.025,.75,0x14161a)
          trimPanel('lancet',0,b+.03,.045,1.44,3.52,0xa69e98)
          order(0,cy,b,[[.73,.04],[.82,.17,edge],[.94,.19,cream],
            [1.03,.09,buff],[1.18,.12,biscuit],[1.24,.065,cream]],10)
          raised(0,b-.14,.19,1.86,.15,.33,buff)
          raised(0,b-.04,.26,2,.079,.39,cream)
          for(let k of [-1,1])raised(k*.932,cy-.16,.21,.33,.135,.26,biscuit)
          raised(0,ent+.7,.318,2.58,2.13,.28,0xdac5a6)
          raised(0,ent+.82,.356,2.39,1.87,.053,cream)
          for(let h of [1.134,2.335])raised(0,ent+h,.374,2.154,.108,.158,buff)
          for(let j of [-1,1])raised(j*1.026,ent+1.179,.382,.091,1.179,.175,0xe4d4b3)
        }else{
          trimPanel('oculus',0,25.33,.065,2.25,2.25)
          ringFace(0,26.455,.11,1.01,1.092,buff,.14,19)
          raised(0,24.96,.075,3.17,.046,.22,biscuit)
        }
      },pi/n)
      ring(n,r,()=>{
        if(main){
          raised(0,24.36,.145,1.02,3.08,.27,buff)
          for(let j of [-1,0,1])raised(j*.326,24.39,.241,.284,3.02,.14,cream)
          raised(0,27.35,.31,1.13,.21,.39,biscuit)
          trimPanel('medallion',0,28.43,.092,.62,.62,0xd3a452)
          raised(0,ent+.27,.49,.51,2.98,.46,biscuit)
          raised(0,ent+.67,.546,.32,2.21,.08,cream)
        }else{
          raised(0,24,.216,.61,5,.34,cream)
          raised(0,28.85,.414,.86,.32,.61,biscuit)
        }
        raised(0,base-.82,.49,.54,.91,.48,cream)
        raised(0,base+.06,.53,.67,.17,.54,buff)
        acroterion(0,base+.195,.23,1.22)
        if(main)drum(0,base+.85,.23,.052,.29,iron,.022,5,metal)
      })
      ring(96,r+.14,()=>raised(0,ent-.23,.057,.196,.28,.124,biscuit))
      colonnade(r+.395,base-.665,n,!main)
      lathe(0,0,0,[[base-.075,r+.51],[base+.018,r+.53,cream],[base+.086,r+.36,biscuit],[base+.086,r-.14,buff]],n*5)
      bowl(base,r-.07,h,n,10,14)
      lantern(base+h-.33,main?1.73:1.56,main?6.351:5.29,true,main)
      // Access ladder up the meridian of the principal dome.
      if(main)local(0,0,.06,()=>{
        const pt=(a,x=0)=>v(x,base+(h+.068)*sin(a),(r+.04)*cos(a))
        for(let i=0;i<22;i++){
          const a=i*.061+.018,b=a+.061
          for(let x of [-.16,.16])metal.face(pt(a,x-.014),pt(a,x+.014),pt(b,x+.014),pt(b,x-.014),iron)
          metal.face(pt(a,-.17),pt(a,.17),pt(a+.006,.17),pt(a+.006,-.17),plum)
        }
      })
    })
  }

  // Slender octagonal pinnacles project past the roofline between bays.
  function pinnacle(x,y,z,s=1){
    local(x,z,pi/8,()=>{
      const stack=rows=>rows.map(([h,r,t,g])=>[h*s,r*s,t,g])
      lathe(0,y,0,stack([[0,.79],[.15,.86,white],[.32,.73,white],
        [2.56,.73,white,[.89,.89,.64,.64]],[2.71,.86,white]]),8,brick)
      lathe(0,y,0,stack([[.19,.81],[.36,.84,edge],[.41,.73,buff],[.48,.72,umber]]),8)
      lathe(0,y,0,stack([[2.48,.74],[2.59,.83,umber],[2.72,.88,edge],[2.84,.8,deep]]),8)
      ring(4,.677*s,()=>{
        raised(0,y+.49*s,.076*s,.22*s,1.96*s,.13*s,0xe8dac7,brick)
        raised(0,y+1.97*s,.102*s,.135*s,.203*s,.05*s,basalt)
      },pi/8)
      lathe(0,y,0,stack([[2.81,.832],[4.77,.069,0xb85b3e]]),8,brick)
      ring(8,0,()=>plank(0,y+2.865*s,.816*s,0,y+4.74*s,.078*s,.041*s,.045*s,0xcca283,stucco))
      drum(0,y+4.67*s,0,.066*s,.38*s,iron,.026*s,6,metal)
      drum(0,y+4.88*s,0,.126*s,.123*s,plum,.045*s,6,metal)
    })
  }

  function dentils(y,w,n,col=0xd9b391,deep=.31){
    raised(0,y,.04,w,.35,.07,deep>.22?0x59382b:0x925838)
    for(let j=0;j<n;j++){
      const x=((j+.5)/n-.5)*w,t=w/n
      raised(x,y+.025,deep,.53*t,.309,deep+.04,col,stucco,[.92,.92,.68,.68])
    }
  }
  function cornice(y,r,upper=false){
    const row=(q,h,d,k)=>block(0,y+q,0,2*(r+d),h,2*(r+d),k)
    row(-.45,.191,.057,umber)
    row(-.28,.11,.15,0xe3bfa3)
    row(-.17,.156,.24,edge)
    row(-.04,.11,.36,buff)
    row(.054,.37,.19,umber)
    ring(4,r+.205,()=>dentils(y+.062,2*r+.46,Math.round((2*r+.46)/.49),upper?biscuit:0xe4bf9f,.223))
    row(.401,.158,.442,0xdebc9e)
    row(.528,.089,.514,0xf5dbc4)
    row(.614,.078,.568,0x7e5946)
    row(.68,.136,.49,0xd7b7a1)
    row(.805,.053,.31,plum)
  }
  function pilaster(x,y,w,h,z=.31,levels=2){
    // A moulded shaft with paired concave ends and a rosette between them.
    raised(x,y,z-.065,w,h,.32,0xf0dccf,brick,[.79,.79,.75,.75])
    const t=.098*w
    for(const s of [-1,1]){
      raised(x+s*(w-t)*.5,y,z,t,h,.207,0xfff8ed,brick)
      raised(x+s*(w-t*1.34)*.5,y,z+.024,t*.205,h,.09,0xd49b7d)
    }
    const start=y+.28,span=(h-.56)/levels
    for(let j=0;j<levels;j++){
      trimPanel('panel',x,start+j*span-.12,z-.042,w*.9,span+.24,0xf4e6dc)
      if(j>0)trimPanel('quatrefoil',x,start+j*span-w*.405,z-.018,w*.81,w*.81,0xf6e8dd)
    }
    for(let k of [y,y+h-.22]){
      raised(x,k,z+.125,w+.12,.22,.36,edge)
      raised(x,k+.136,z+.16,w+.17,.11,.42,0xd1a78e)
    }
  }
  function twinWindow(x,y,z,r,stem,bay,top,depth,wealth=true){
    // Arcuated bifora with a slim central column and deeply recessed returns.
    local(x,z,0,()=>{
      const cy=y+stem,d=r+.138,width=4*r+.55
      if(depth){
        for(const s of [-1,1]){
          pierced(s*d,y,0,2*d,top,r,cy,depth,white,12,.41)
          panel(s*(bay+width)/4,y,0,(bay-width)*.5,top-y,white,brick,
            s<0?[.63,.91,.86,.54]:[.91,.63,.54,.86])
          local(0,-depth,pi,()=>{
            panel(s*(bay+width)/4,y,0,(bay-width)*.5,top-y,white,brick,.165)
          })
        }
      }
      for(const s of [-1,1]){
        if(!depth)apertureFill(s*d,cy,y,.046,r,0x19191a)
        order(s*d,cy,y,[
          [r-.028,depth?-.65:.056],[r,.108,0x846a5a],
          [r+.027,.176,buff],[r+.083,.194,biscuit],[r+.123,.07,edge]
        ],12)
        if(depth)block(s*d,cy-.68,-.122,r*2+.082,.061,.094,plum,metal)
      }
      drum(0,y,.155,.124,stem,0xead0bd,.101,10)
      for(let j of [-1,0,1]){
        const x=j*d*2
        raised(x,y-.03,.319,.343,.12,.32,buff)
        raised(x,cy-.18,.317,.39,.16,.33,0xc19476)
        raised(x,cy-.043,.327,.448,.082,.39,cream)
      }
      const R=2*d+.052
      if(wealth){
        order(0,cy,y-1.72,[[R,.045],[R+.084,.142,umber],[R+.18,.214,edge],
          [R+.284,.114,deep],[R+.422,.19,0xc1886e],[R+.482,.232,buff],
          [R+.558,.181,umber],[R+.64,.15,0xd3a17f],[R+.752,.26,edge],[R+.801,.043,umber]],16)
        order(0,cy,y-1.72,[[R+.82,.055],[R+1.25,.091,white,brick,.75],[R+1.3,.15,edge],[R+1.38,.06,umber]],18)
        sunburst(0,cy,.114,R+.816,.39,27,white)
        raised(0,y-1.73,.184,2*R,1.55,.27,0xd59c83,stucco,[.74,.74,.62,.62])
        for(let k of [-1,1])trimPanel('frieze',k*R*.43,y-1.46,.211,R*.94,1.128)
        for(let j of [-1,1])trimPanel('spandrel',j*(R+.71),cy+R-.18,.038,1.41,1.421,0xeeb78c,1,j<0)
        trimPanel('medallion',0,cy+.458,.049,.603,.603)
      }else{
        for(let s of [-1,1]){
          order(s*d,cy,y,[[r+.117,.106],[r+.206,.082,umber],[r+.328,.173,0xe8dacc,brick],[r+.381,.04,edge]],11)
          sunburst(s*d,cy,.206,r+.153,.291,13,0xfccdb2)
        }
        trimPanel('medallion',0,cy+r+.12,.046,.73,.73,0xe4b48b)
      }
      raised(0,y-.21,.312,width+.17,.198,.422,edge)
      raised(0,y-.109,.36,width+.23,.097,.49,0xc0987b)
      if(wealth)for(let i of [-1,1]){
        for(let j=0;j<4;j++)panel(i*(R+1.003),y+.19+j*1.48,.171,.125,.155,basalt)
      }
    })
  }

  function roseWindow(x,y,z,r){
    local(x,z,0,()=>{
      ringFace(0,y,.019,0,r*.99,0x261f21,0,48)
      trimPanel('rose',0,y-r,.049,2*r,2*r)
      order(0,y,y,[
        [r*.93,.039],[r*.945,.108,biscuit],[r*.98,.159,cream],[r*1.02,.11,edge],
        [r*1.055,.185,deep],[r*1.08,.264,0xb88266],[r*1.13,.276,0xd59577],
        [r*1.15,.206,umber],[r*1.19,.297,0xc29274],[r*1.24,.196,edge],
        [r*1.28,.313,0xd09e7f],[r*1.35,.139,umber],[r*1.363,.057,deep]
      ],48,tau)
      for(let i=0;i<64;i++){
        const a=tau*i/64,x=sin(a)*r*1.317,y1=y+cos(a)*r*1.317
        panel(x,y1-.064,.294,.096,.12,0x8e573c)
      }
    })
  }

  function saint(x,y,z,height,pose=0){
    // Santa Ana and the young Mary on the parapet. In the lower relief,
    // two kneeling angels turn towards the central figure.
    const s=height/3.4
    local(x,z,pose*.71,()=>{
      const green=0x40524d,coat=0x303c3c,skin=0x765d45,patina=0x64736a
      const pt=(a,b,c)=>v(a*s,y+b*s,c*s)
      const ball=(a,b,c,r,h,col,n=8)=>globe(a*s,y+b*s,c*s,r*s,h*s,col,n)
      // Hem, knees, hips, waist and shoulders. The pleats spiral with the
      // fall of the fabric, deepening towards the lower edge of the robe.
      function cloth(rows,n=20) {
        function point(i,j){
          const [h,x,z,w,d,fold=.12]=rows[j],u=i*tau/n+j*.054
          const b=i%2?1-fold:1
          return pt(x+w*b*sin(u),h+fold*.33*cos(u*3),z+d*b*cos(u))
        }
        for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
          metal.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),i%4?green:coat,full,
            [.66,.93,1,.71])
        }
        for(let j of [0,rows.length-1]){
          const [h,x,z]=rows[j],center=pt(x,h,z)
          for(let i=0;i<n;i++){
            const a=point(i,j),b=point(i+1,j)
            metal.face(center,j?a:b,j?b:a,null,coat)
          }
        }
      }
      function sleeve(a,b,r,r1,col=green){
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz),e=Math.hypot(dx,dz)
        const u=dz/e,f=-dx/e
        const q=(d,i,rad)=>{
          const k=i*tau/8,t=rad*cos(k),h=rad*sin(k)
          return pt(d[0]+u*t+dy*f*h/l,d[1]+e*h/l,d[2]+f*t-dy*u*h/l)
        }
        for(let i=0;i<8;i++){
          const near=q(a,i,r),far=q(b,i,r1),end=q(b,i+1,r1)
          metal.face(near,q(a,i+1,r),end,far,col)
          metal.face(far,end,pt(...b),null,coat)
        }
      }
      function face(a,b,c,s=1){
        ball(a,b+.07*s,c-.135*s,.294*s,.37*s,coat,10)
        ball(a,b,c,.233*s,.321*s,skin,10)
        ball(a,b-.013*s,c+.216*s,.041*s,.076*s,skin,5)
      }
      if(pose){
        cloth([[0,0,-.036,.681,.83,.193],[.214,0,-.023,.647,.851,.192],
          [.531,0,.182,.558,.768],[.77,0,.031,.525,.634],[1.13,0,-.245,.501,.384],
          [1.399,0,-.15,.391,.297],[1.911,0,.062,.545,.402],[2.124,0,.145,.44,.316],
          [2.29,0,.219,.193,.201]])
        face(0,2.515,.383)
        for(let i of [-1,1]){
          const hand=[i*.091,2.011,.855]
          sleeve([i*.361,2.011,.102],[i*.53,1.407,.412],.216,.181)
          sleeve([i*.53,1.407,.412],hand,.238,.135,coat)
          ball(...hand,.105,.231,skin,6)
          // Overlapping bronze feathers rise in ordered ranks from the back.
          for(let k=0;k<9;k++){
            const h=k/8
            const a=[i*(.279+.138*h),1.437+.686*h,-.117]
            const b=[i*(.455+.462*h),1.539+.938*h,-.423-.211*h]
            const c=[i*(.623+.566*h),.614+.811*h,-.531-.331*h]
            sleeve(a,b,.164,.132,k%3?coat:green)
            sleeve(b,c,.132,.047,k%3?green:patina)
          }
        }
        return
      }
      cloth([[0,.052,0,.632,.469,.193],[.18,.026,.046,.531,.443,.181],
        [.57,0,.032,.513,.418],[1.168,-.063,.072,.45,.377],[1.67,-.122,-.074,.484,.357],
        [1.94,-.113,-.063,.406,.304],[2.314,-.11,-.107,.513,.406],
        [2.486,-.115,-.123,.516,.377],[2.627,-.083,-.07,.428,.261],
        [2.798,-.028,.031,.207,.216]])
      face(.013,2.937,.154)
      ball(-.061,2.789,-.118,.352,.613,green,11)
      for(let i of [-1,1]){
        let shoulder=[-.097+i*.364,2.409,-.078],elbow=[-.116+i*.557,1.84,.011]
        const hand=height<3?[i*.318,2.003,.549]:i===1?[.538,1.643,.504]:[-.196,2.122,.459]
        sleeve(shoulder,elbow,.188,.221)
        ball(...elbow,.22,.222,green)
        sleeve(elbow,hand,.253,.137,coat)
        ball(...hand,.119,.168,skin,7)
      }
      if(height<3){
        // Bronze devotional tablet between the palms in the lower group.
        raised(.047*s,y+1.66*s,.515*s,.84*s,.727*s,.131*s,0x4d4437,metal)
        raised(.047*s,y+1.732*s,.529*s,.71*s,.579*s,.031*s,green,metal)
        raised(.047*s,y+1.811*s,.55*s,.053*s,.439*s,.029*s,0x907349,metal)
        raised(.047*s,y+2.078*s,.55*s,.34*s,.048*s,.029*s,0x907349,metal)
        return
      }
      cloth([[0,.482,.3,.357,.274],[.19,.458,.348,.325,.243],[.813,.517,.462,.237,.19],
        [1.105,.471,.474,.308,.239],[1.29,.467,.463,.145,.17]],14)
      face(.413,1.445,.581,.65)
      sleeve([.623,1.133,.511],[.394,.806,.769],.13,.074)
      sleeve([.253,1.082,.531],[.158,1.413,.674],.129,.068)
      ball(.16,1.432,.667,.07,.129,skin,6)
    })
  }

  // Through the open doors. The main playable nave has a broad running
  // lane, while the exterior needs a narrow vaulted vestibule seen in
  // perspective from Benigno Malo. Converging colonnades give real parallax
  // in the portal view without rendering the entire interior a second time.
  function vestibule(d,y,back,r){
    const h=back+3.16
    const mahogany=0x44281b, marble=0x7f5034, copper=0x9a6a3a
    local(0,d,0,()=>{
      // Top leaf of the bronze portal, cropped at the arch springing line.
      const z=.095,t=.735
      art.face(v(-r,back,z),v(r,back,z),v(r,back+r,z),v(-r,back+r,z),white,
        [.251,t,.498,t,.498,.992,.251,.992])
      block(0,.002,-.38,2*r+.13,y-.003,1.33,0x886652)
      const end=-27.7
      block(0,y-.14,end*.5,12.62,.127,-end,0x45291f)
      block(0,h,end*.5,12.62,.218,-end,0x3b2a21)
      panel(0,y,end,12.84,h,0x24191a)
      trimPanel('nave',0,y+.062,end+.045,8.49,h-.23,0xf9bc7e)
      // Inlaid marble slabs of the central aisle.
      for(let i=0;i<18;i++){
        const a=.184-i*1.534,b=a-1.495,k=.86-i*.019
        for(let j=-2;j<=2;j++){
          const l=j*.756-.369,R=j*.756+.369
          const col=j%2?0x6a3822:i%2?0x915940:0x966a4b
          stucco.face(v(l,y,a),v(R,y,a),v(R,y,b),v(l,y,b),col,
            repeat(.51,.69,j*.151,i*.686),k)
        }
      }
      for(let s of [-1,1]){
        block(6.13*s,y-.051,end/2,.127,h,-end+.133,0x412618)
        block(2.12*s,y-.022,end/2,.108,.028,-end,0x916447)
        block(2.246*s,.991,.059,.145,back-y,.35,copper,metal)
        for(let i=0;i<6;i++){
          const x=4.169*s,f=-1.51-i*4.477
          block(x,y,f,.852,.68,.874,0x463122)
          drum(x,y+.654,f,.46,h-y-.65,marble,.416,10,stucco)
          for(let p of [y+.671,6.285,6.571]){
            drum(x,p,f,.533,.119,copper,.527,10,metal)
          }
          raised(x,6.662,f+.592,1.06,.144,.995,0x84502e)
          trimPanel('frieze',x,6.37,f+.541,.927,.325,0xc39549)
          local(6.039*s,f-1.742,-s*pi/2,()=>{
            trimPanel('lancet',0,3.141,.06,1.596,4.77)
          })
          if(i===4)continue
          // Small gilded sconces mark the bays.
          block(s*3.763,3.167,f+.123,.716,.078,.127,0x855d31,metal)
          drum(s*3.383,3.217,f+.123,.103,.255,0xf8b350,.084,8)
          drum(s*3.383,3.455,f+.123,.105,.139,0xc7904b,.014,8)
          for(let k=0;k<3;k++){
            const pos=f-.354-1.386*k
            block(s*3.942,y+.247,pos,3.67,.204,.493,mahogany)
            block(s*3.942,y+.41,pos+.254,3.67,.646,.092,mahogany)
            block(s*3.942,y+1.012,pos+.254,3.704,.086,.168,copper)
            block(s*2.141,y,pos+.11,.132,1.037,.768,mahogany)
          }
        }
      }
      for(let i=0;i<5;i++){
        const f=-1.51-i*4.477
        order(0,6.61,6.61,[[3.375,f-.38],[3.375,f+.25,mahogany],[3.445,f+.363,copper],[3.603,f+.221,marble],[3.834,f+.212,mahogany]],16)
      }
      // A warm baldachin, host table and gilded spandrels at the far end.
      const a=-23.26
      block(0,y,a,5.788,.366,3.905,mahogany)
      block(0,y+.369,a,4.969,.242,3.208,0x9b603d)
      for(let side of [-1,1])for(let i of [0,1]){
        const x=side*1.91,f=a-.11-i*1.55
        drum(x,y+.61,f,.181,4.48,0xb27b38,.148,8,metal)
        for(let j of [y+.626,y+4.891])drum(x,j,f,.22,.17,0xe9b461,.253,8,metal)
      }
      order(0,y+5.09,y+5.09,[[1.628,a-.1],[1.782,a+.003,gilt],[1.846,a+.112,0xe8aa4e],[1.927,a+.011,0xa26a34],[2.153,a+.124,copper]],16)
      block(0,y+2.41,a-.148,.098,3.521,.082,0xefbc6d,metal)
      block(0,y+4.911,a-.127,1.491,.119,.11,0xefbc6d,metal)
      block(0,y+.601,a+1.11,3.081,1.043,.824,copper)
      block(0,y+1.591,a+1.11,3.232,.355,.881,0xf3d9a8)
    })
  }

  function portal(x,z,baseR,cy,wall,top,depth,main=false){
    local(x,z,0,()=>{
      const s=main?1:.64,r=baseR
      pierced(0,0,0,wall,top,r,cy,depth,white,28,.74,false)
      order(0,cy,cy,[
        [r-.041,-depth],[r-.041,-.14,0xb16c58,brick,[.29,.7,.7,.29]],
        [r-.064,.11,plum],[r-.022,.21,biscuit],[r+.038,.2,cream],
        [r+.133,.075,deep],[r+.161,.079,0xb07a69],[r+.631*s,.107,rose],
        [r+.712*s,.178,umber],[r+.811*s,.204,0xd59e80],[r+.85*s,.04,edge]
      ],36)
      sunburst(0,cy,.126,r+.14,.457*s,35,main?0xf3b4ab:0xd3957b,stucco)
      for(const side of [-1,1]){
        const x=side*(r+.388*s)
        block(x,0,-depth*.5,.83*s,cy,depth+.132,0xc9a284,stucco,[.52,.6,.81,.75])
        if(main)for(let j=0;j<7;j++){
          const y=.378+j*.572
          panel(x,y,.077,.82,.559,j%2?0xd4b295:0xd9bd96,stucco,[.73,.82,.76,.78])
        }
        block(x,.02,-depth*.5,1*s,.319,depth+.361,0x916f5d)
        block(x,cy-.48*s,-depth*.5,1.055*s,.46*s,depth+.382,0xb0876d)
        trimPanel('frieze',x,cy-.398*s,.221,.94*s,.358*s,0xe9c6a8)
        block(x,cy-.09*s,-depth*.5,1.155*s,.11*s,depth+.412,biscuit)
        if(!main)for(let j=1;j<4;j++)raised(x,cy*.217*j,.112,.763*s,.033,.194,0x927159)
      }
      const d=-depth+.026,floor=.98*s,rad=main?2.474:1.667,back=main?6.946:5.12
      const wide=2*r,h=cy+r
      if(main){
        panel(0,back,d,wide,h-back,0x412b26)
        for(let k of [-1,1])panel(k*(baseR+rad*.88)*.5,0,d,baseR-rad*.88,back,0x5f3627)
      }else panel(0,0,d,wide,h,0x412b26)
      // Splayed inner doorway with successive orders of archivolts and
      // paired stone capitals. Keep the dark threshold between open leaves.
      const steps=main?6:3
      block(0,floor-.153,d+.146,2*r-.06,.153,.329,0x8c6b52)
      for(let j=0;j<steps;j++){
        const rise=floor/steps
        block(0,j*rise,d+(steps-j)*.36,2*r-.07,rise,.36,j%2?0x806b5e:0x99816c)
      }
      const outer=r*.947
      // Shade inside the marble portal. Courses taper away from the doors.
      const width=2*r
      for(let j=0;j<7;j++){
        const a=d+steps*.36+.19+(depth-steps*.36-.156)*j/7,b=d+steps*.36+.19+(depth-steps*.36-.156)*(j+1)/7
        for(let i=-5;i<5;i++){
          const l=width*i/10+.009,u=width*(i+1)/10-.009
          const warm=(j+i)%2?0xd7bda4:0xe6c8ae,g=.42+.05*j
          stucco.face(v(l,.058,b-.01),v(u,.058,b-.01),v(u,.058,a+.01),v(l,.058,a+.01),
            warm,repeat(.296,.195,i*.297,j*.195),[g+.08,g+.08,g,g])
        }
      }
      for(let side of [-1,1]){
        const px=(r-.036)*side
        local(px,-depth*.43,-side*pi/2,()=>{
          const w=depth*.814
          for(let j=0;j<5;j++){
            for(let i=0;i<5;i++){
              const lw=w/5-.02,lh=(cy-.892)/5-.017
              const q=-w/2+(i+.5)*w/5
              panel(q,.34+j*(lh+.017),.062,lw,lh,0xd1b498,stucco,.49+.22*rand())
            }
          }
          if(main){
            order(0,1.741,.136,[[.623,.089],[.676,.154,umber],[.776,.121,0xe2c7a5]],12)
            apertureFill(0,1.741,.186,.074,.625,0x7f6752,brick)
            trimPanel('frieze',0,2.671,.107,1.01,.345)
          }
          for(let i of [-1,1])trimPanel('frieze',i*depth*.234,cy-.426*s,.116,depth*.406,.374*s)
        })
      }
      for(let j=0;j<5;j++){
        const k=(outer-rad)/5,t=rad+k*j,dz=d+.12+j*.11
        order(0,back,back,[[t,dz-.12],[t+.035,dz,0x98765f],[t+k*.39,dz+.1,0xdbc2a5],[t+k*.67,dz+.11,0xb79d86],[t+k*.98,dz+.053,0x8d705d]],20)
        if(main&&j!==3){
          const count=30+j*6,u=.168+j*.022
          for(let l=0;l<count;l++){
            const a=(l+.5)*pi/count
            trimPanel('medallion',cos(a)*(t+k*.51),back+sin(a)*(t+k*.51)-u*.5,dz+.126,u,u,0xddc5b0)
          }
        }
        for(let side of [-1,1]){
          const p=(t+.21*k)*side
          const shaft=[0xd5bd9e,0xcdbaa0,0xbaa98f,0xc5a98e,0xceb498][j]
          drum(p,floor,dz,k*.373,back-floor,shaft,k*.325,12)
          if(main) {
            // Paired inverted bells beneath the carved capitals.
            lathe(p,back-.523,dz,[[0,k*.347],[.047,k*.446,edge],
              [.115,k*.39,buff],[.249,k*.448,biscuit],[.288,k*.493,cream]],10)
            for(let l of [-1,1])trimPanel('medallion',p+l*k*.277,back-.336,dz+k*.485,k*.31,.188)
          }
          block(p,back-.37,dz,k*.883,.29,k*.902,0xa07c63)
          block(p,back-.097,dz,k*.998,.13,k*1.14,biscuit)
          if(main){
            trimPanel('medallion',p,back-.374,dz+k*.49,k*.52,.26)
            drum(p,floor,dz,k*.406,.186,0x826446,k*.395,8)
            drum(p,floor+.188,dz,k*.395,.09,0xe7ccb0,k*.319,8)
            drum(p,back-.473,dz,k*.311,.13,0xe4ccae,k*.465,8)
          }
        }
      }
      if(!main){
        apertureFill(0,back,floor,d+.037,rad,0x111717)
        trimPanel('door',0,floor,d+.061,2*rad,back+rad-floor,0xf3dfbb)
      }else{
        vestibule(d,floor,back,rad)
        for(let side of [-1,1]){
          local(side*rad*.88,d+.201,-side*1.3,()=>{
            block(side*1.087,floor,0,2.171,back-floor,.13,verdigris,metal)
            const low=side<0?.26:.375,high=side<0?.375:.49
            const lo=min(0,side*2.17),hi=max(0,side*2.17)
            art.face(v(lo,floor,.099),v(hi,floor,.099),v(hi,back,.099),v(lo,back,.099),white,
              [low,.006,high,.006,high,.735,low,.735])
            for(let k of [-1,1]){
              const a=side*1.087+side*k*1.05
              raised(a,floor,.104,.036,back-floor,.065,k<0?verdigris:gilt,metal)
              for(let j=0;j<10;j++)raised(a,floor+.074+(back-floor-.16)*j/9,.117,.052,.048,.044,gilt,metal)
            }
            for(let k=0;k<5;k++){
              const h=floor+.62+1.128*k
              for(let a of [-1,1])raised(side*1.087,h+.393*a,.119,1.233,.02,.031,a>0?0xc89c5e:0x463020,metal)
            }
            ringFace(side*1.881,floor+1.245,.19,.147,.202,0xaa7336,.092,14,metal)
          })
        }
      }
      for(let side of [-1,1]){
        local(side*(r-.057),-depth*.44,-side*pi/2,()=>{
          trimPanel('frieze',0,cy-.42*s,.084,depth*.73,.391*s,0xffd8bd)
          if(main){
            ringFace(0,3.62,.147,0,.362,biscuit,.11,16)
            ringFace(0,3.62,.143,.324,.393,0xb89578,.109,16)
            for(let i of [-1,1]){
              raised(i*.524,.33,.177,.128,3.634,.109,0xa78b74)
              raised(i*.524,3.849,.226,.161,.198,.187,biscuit)
            }
            trimPanel('medallion',0,3.33,.154,.58,.58)
            panel(-1.477,1.207,.162,.364,.54,0x363835)
          }
        })
      }
    })
  }
  // East facade. The silhouette of Santa Ana stands above two unfinished,
  // flat-capped belfries, with the sculpted portal below the central rose.
  const width=21.28,front=49.57,tower=17.32,towerZ=43.51,toe=6.68,dew=5.598
  local(0,front,0,()=>{
    portal(0,0,5.43,4.861,width,24.56,5.88,true)
    roseWindow(0,17.84,.037,2.863)
    const R=7.375,cy=14.931
    order(0,cy,.21,[[R,.02],[R+.103,.179,edge],[R+.178,.254,0xd69b7a],
      [R+.268,.076,umber],[R+.631,.106,white,brick,.89],
      [R+.836,.307,0xce987d],[R+.94,.072,umber],[R+1.241,.222,0xe5b398]],32)
    sunburst(0,cy,.278,R+.93,.331,41,white)
    for(const s of [-1,1]){
      pilaster(s*9.58,.24,1.67,11.75,.374)
      pilaster(s*9.58,12.106,1.67,11.806,.374)
      trimPanel('spandrel',s*6.67,19.99,.092,3.646,3.693,0xffebce,1,s<0)
      for(let j=0;j<5;j++)panel(s*6.89,9.784+j*1.613,.046,.116,.158,deep)
      for(let j=0;j<3;j++)panel(s*5.503,14.356+j*1.97,.048,.116,.158,deep)
    }
    for(let i=0;i<16;i++){
      const t=(i+.43)*pi/16
      panel(cos(t)*6.95,cy+6.95*sin(t),.04,.158,.162,deep)
    }
    // The curved rose-marble tympanum carries three separate bronzes.
    function rail(x,t,d){
      return v(x,t?17.84-sqrt(17.39-x*x):4.861+sqrt(42.25-x*x),d)
    }
    for(let i=-16;i<16;i++){
      const x=i*.235,e=x+.235
      stucco.face(rail(x,0,.135),rail(e,0,.135),rail(e,1,.135),rail(x,1,.135),
        0xcc8982,repeat(.147,1,i*.147,0),[.895,.899,.809,.811])
      for(let t of [0,1]){
        const a=rail(x,t,.259),b=rail(e,t,.259)
        stucco.face(a,b,[b[0],b[1]+.126,b[2]],[a[0],a[1]+.126,a[2]],biscuit)
      }
    }
    for(let s of [-1,1])raised(s*3.78,10.212,.255,.174,5.921,.23,biscuit)
    for(const k of [-1,0,1]){
      const x=k*2.12,y=4.861+sqrt(42.25-x*x)
      for(let j=-3;j<=3;j++){
        const high=.042*Math.abs(j)
        globe(x+j*.191,y+.031+high,.507,.224,.169,0x34413d,6)
      }
      raised(x,y+.091,.747,1.246,.097,.674,0x43463f,metal)
      saint(x,y+.17,.543,k?2.536:2.19,-k)
    }
    raised(0,23.938,.194,width,.131,.341,umber)
    raised(0,24.069,.363,width,.236,.481,edge)
    dentils(24.273,width,42,0xdbb896,.355)
    raised(0,24.636,.533,width,.175,.735,0xf0ccb1)
    raised(0,24.809,.57,width,.075,.924,moss)
    block(0,24.877,-.07,width,.197,.73,0xb7896d)
    for(let i=-7;i<=7;i++)trimPanel('rail',i*1.414,25.036,.15,1.414,.615,0xcc9868)
    block(0,25.62,.07,width,.14,.482,0x91533a)
    block(0,25.76,.121,width,.094,.361,0xc78564)
    block(0,24.96,-.275,2.822,2.119,2.43,0xf6e9d9)
    block(0,26.971,-.275,3.052,.197,2.57,umber)
    block(0,27.162,-.275,2.59,.139,2.053,0xd6b696)
    trimPanel('medallion',0,25.279,.955,.861,.824,0xd6b790)
    saint(0,27.281,-.387,3.54)
  })
  block(0,23.843,43.091,width+.047,1.06,12.97,0xab8470)
  block(0,24.901,43.091,width+.047,.12,12.97,0x846857)
  // Aged roof paving with expansion joints and two maintenance hatches.
  for(let k=-5;k<=5;k++)block(k*1.912,25.021,43.166,1.885,.06,12.762,k%2?0xb29586:0xb2978b)
  for(let s of [-1,1]){
    block(s*6.12,25.08,40.125,2.18,.201,3.163,0x6f5440)
    block(s*6.12,25.28,40.125,2.33,.11,3.27,0x817361)
  }
  function towerFace(side,a){
    const front=a===0,outside=a===(side===1?1:3)
    // The lower storey has a pair of narrow windows above each side portal.
    local(0,toe,0,()=>{
      const w=toe*2
      if(front){
        portal(0,0,3.031,4.224,w,12.336,3.47)
        twinWindow(0,8.159,.02,.731,2.272,4.67,12.022,0,false)
      }else{
        panel(0,0,0,w,12.42,white,brick,[.65,.65,.9,.86])
        if(outside){
          raised(0,.036,.21,w,1.79,.33,0x967766)
          for(let j of [-1,0,1]){
            trimPanel('niche',j*3.217,.144,.224,2.14,3.246)
            order(3.217*j,2.305,.11,[[.842,.108],[.956,.263,umber],[1.051,.137,0xb47a5e]],12)
          }
          twinWindow(0,6.144,.04,1.01,3.775,6.73,12.47,0,false)
        }
      }
      if(front||outside){
        for(let k of [-1,1]){
          pilaster(k*5.092,.239,1.811,11.654,.262)
          for(let j=0;j<5;j++)panel(k*3.703,4.46+j*1.751,.049,.158,.155,basalt)
        }
      }
      // True biforate openings in the first tier. There is a dark masonry
      // return to each bay rather than a black silhouette pasted on the wall.
      panel(0,12.36,0,w,2.292,white,brick)
      twinWindow(0,14.642,0,1.172,4.859,w,24.321,1.315,true)
      // Stone sill and the nave-facing walls inside the unfinished tower.
      local(0,-1.315,pi,()=>{
        panel(0,13.91,0,w,.754,white,brick,.21)
        if(!outside&&!front){
          panel(0,14.507,.063,6.74,7.025,white,brick,.138)
        }
      })
      block(0,14.499,-.676,5.423,.143,1.368,0x765040)
      block(0,14.589,-1.511,5.846,.132,.381,0x6c4635)
      for(let k of [-1,1])pilaster(k*5.242,12.732,1.891,11.163,.334)
      for(let j=0;j<4;j++)for(let k of [-1,1])panel(k*4.034,13.61+j*2.591,.064,.114,.125,basalt)
    })
    local(0,dew,0,()=>{
      const w=dew*2,cy=29.45,r=1.965
      pierced(0,25.041,0,w,34.673,r,cy,1.173,0xf2e4dd,20,.492)
      order(0,cy,25.045,[[r-.059,-.42],[r-.073,-.072,0x806e5c],[r-.083,.109,biscuit],
        [r+.05,.164,cream],[r+.193,.051,0xcb9880],[r+.275,.164,0xd6b495],[r+.31,.025,plum]],22)
      sunburst(0,cy,.195,r+.035,.18,21,0xdba998,stucco)
      for(let s of [-1,1]){
        pilaster(s*4.567,25.121,1.644,8.925,.215)
        for(let i=0;i<3;i++)panel(s*2.632,26.378+i*1.556,.033,.148,.137,deep)
      }
      for(let j=-2;j<=2;j++){
        const x=j*1.226
        ringFace(x,33.18,.103,.294,.386,edge,.145,16)
        ringFace(x,33.18,.036,0,.307,0xdbcbb0,0,16)
        if(j<2){
          for(let t of [x,x+1.226])plank(x+.612,32.486,.062,t,32.908,.072,.065,.057,buff,stucco)
          trimPanel('medallion',x+.614,32.212,.094,.48,.48,0xe1c3ab)
        }
      }
      raised(0,25.071,.136,4.898,.139,1.351,buff)
      for(let side of [-1,1]){
        panel(side*2.634,30.536,.043,.141,.143,iron)
        panel(side*2.643,33.531,.041,.138,.141,iron)
      }
      block(0,29.615,-.386,4.211,.086,.098,iron,metal)
      raised(0,34.042,.32,w,.211,.46,0xd1a288)
      if(front||outside){
        block(0,25.121,.718,8.64,.09,.362,umber)
        for(let i=-3;i<=3;i++)trimPanel('rail',i*1.12,25.161,.878,1.12,.633,0xc98f62)
        block(0,25.758,.815,8.62,.119,.341,0x955639)
        block(0,25.866,.812,8.89,.056,.375,0xd1956d)
      }
    })
  }
  for(let s of [-1,1])local(tower*s,towerZ,0,()=>{
    for(let a=0;a<4;a++)local(0,0,a*pi/2,()=>towerFace(s,a))
    block(0,12.041,0,toe*2+.257,.22,toe*2+.257,0x885741)
    block(0,12.232,0,toe*2+.437,.15,toe*2+.437,0xc79474)
    block(0,12.342,0,toe*2+.652,.132,toe*2+.652,0x925c40)
    block(0,12.42,0,toe*2+.83,.16,toe*2+.83,0xcf9c7b)
    block(0,13.748,0,11.33,.856,11.33,0x39251f)
    for(let j of [-1,1]){
      block(3.87*j,20.372,0,.33,.32,10.82,0x36211d)
      block(0,20.662,3.87*j,10.82,.341,.314,0x3b2921)
      block(4.84*j,14.615,0,.218,9.34,.224,0x4a322a)
    }
    cornice(24.238,toe)
    cornice(34.535,dew,true)
    for(let j of [-1,1])for(let k of [-1,1]){
      pinnacle(5.826*j,25.095,5.794*k,.936)
      block(4.74*j,35.338,4.74*k,1.749,.212,1.749,0xa27c6d)
    }
    block(0,35.315,0,10.782,.08,10.782,0x846455)
    for(let j=-4;j<=4;j++)block(j*1.153,35.4,0,1.118,.053,10.549,j%2?0x9a7663:0x977969)
    for(let i of [-1,1]){
      block(i*5.453,35.341,0,.273,.22,10.91,0x9e7260)
      block(0,35.341,i*5.453,10.91,.22,.273,0x9e7260)
    }
    block(s*2.952,35.421,-2.389,2.07,.13,2.658,0x5b4c40)
    block(s*2.952,35.543,-2.389,2.211,.086,2.774,0x716c5e)
    for(let k of [-1,1])drum(4.72*k,35.538,4.722*s,.038,.954,iron,.014,6,metal)
    // Cross beams inside the uncompleted upper tower.
    for(let k of [-1,1]){
      block(k*3.16,30.061,0,.164,.216,9.154,0x423023)
      block(0,30.242,k*3.16,9.154,.216,.164,0x49362b)
    }
  })

  // The north wall faces Calle Santa Ana. Each bay of the nave has its own
  // curved roof, brick archivolts and groups of three narrow windows.
  const west=-49.94,east=towerZ-toe,bay=(east-west)/6,sideWall=23.121,roof=18.47,rise=4.919
  const centers=Array.from({length:6},(_,i)=>west+(i+.5)*bay)
  const radius=bay*.5
  function curvedRoof(z,i){
    const n=28,b=sideWall-.24
    const vault=(x,a,delta=0)=>v(x,roof+(rise+delta)*cos(a),z+(radius+delta)*sin(a))
    const curve=k=>k*pi/n-pi/2
    for(let j=0;j<n;j++){
      const p=curve(j),q=curve(j+1)
      for(let side of [-1,1]){
        const u=side<0?-1:7.83,t=side<0?-7.83:1
        const x=side<0?-b:t,y=side<0?t:b
        const k=.68+.22*cos(p)+.023*rand()
        const tint=i%2?i===1?0xb69881:0xa8a088:0xb89d87
        stucco.face(vault(x,p),vault(x,q),vault(y,q),vault(y,p),tint,repeat(6/n,3.226,j*6/n),
          side===-1?[k,k,k*.52,k*.52]:[k*.52,k*.52,k,k])
        for(let a of [.49,4.18,8.26]){
          const l=side*(b-a)
          stucco.face(vault(l,p,.032),vault(l,q,.032),vault(l+.105,q,.032),vault(l+.105,p,.032),0x886954,full,.81)
        }
      }
    }
  }
  function bayExterior(x,i){
    local(x,0,0,()=>{
      panel(0,0,0,bay,roof+.003,white,brick,[.62,.61,.92,.92])
      raised(0,0,.103,bay,1.64,.27,0x9a7965)
      raised(0,1.58,.196,bay,.172,.301,0x785542)
      raised(0,1.743,.218,bay,.098,.33,0xd4a887)
      const n=28,f=rise/radius
      for(let j=0;j<n;j++){
        const a=j*pi/n,b=(j+1)*pi/n
        const x1=radius*cos(a),y1=roof+rise*sin(a),x2=radius*cos(b),y2=roof+rise*sin(b)
        // Full brick spandrel. Map UV in elevation to keep horizontal courses.
        brick.face(v(0,roof-.015,0),v(x1,y1,0),v(x2,y2,0),null,white,
          [0,roof/9.86,x1/9.86,y1/9.86,x2/9.86,y2/9.86],[.98,.81,.81])
      }
      order(0,roof,roof,[
        [radius-1.342,.028],[radius-1.23,.119,edge],[radius-1.084,.269,0xbe886c],
        [radius-1,.112,umber],[radius-.855,.225,0xb9815e],
        [radius-.456,.216,white,brick],[radius-.344,.349,edge],
        [radius-.25,.44,0xcc9571],[radius-.161,.312,umber],
        [radius,.347,0xac7154],[radius,-.396,0x755344]
      ],n,pi,f)
      sunburst(0,roof,.298,radius-.88,.454,32,0xe6c3a9,brick,f)
      for(let j=0;j<10;j++){
        const a=pi*(j+.47)/10
        panel(cos(a)*(radius-1.622),roof+sin(a)*(rise-1.275),.045,.148,.141,deep)
      }
      if(i===2){
        // Transverse chapel of the central dome.
        const cy=15.55
        order(0,cy,2.149,[[4.512,.018],[4.626,.132,umber],[4.821,.228,0xd9a17b],
          [4.973,.12,deep],[5.137,.216,edge],[5.236,.26,buff],[5.341,.059,umber],
          [5.748,.089,0xe2c4ac,brick],[5.903,.182,edge],[6.084,.091,0xb08463]],23)
        sunburst(0,cy,.104,5.364,.392,31,white)
        roseWindow(0,15.717,.062,2.786)
        for(let s of [-1,1]){
          trimPanel('lancet',1.671*s,4.514,.104,3.048,7.856)
          order(1.671*s,10.834,4.458,[[1.491,.108],[1.546,.249,0xbe9a78],[1.682,.108,umber]],14)
        }
        raised(0,4.299,.391,7.532,.266,.443,0x875032)
        raised(0,4.222,.472,7.816,.118,.477,0xbe9571)
        raised(0,2.018,.201,9.345,.239,.276,0x795541)
        trimPanel('frieze',0,20.512,.06,2.11,.79)
      }else{
        // Lower groups sit in large blind arches. The clerestory lights
        // above are grouped in threes just below the copper vaults.
        order(0,6.525,1.796,[
          [5.023,.037],[5.119,.151,edge],[5.308,.21,0xd49978],
          [5.41,.116,umber],[5.56,.163,edge],[5.73,.211,0xe8b495],
          [5.829,.044,deep],[6.035,.091,red]
        ],22)
        sunburst(0,6.525,.159,5.822,.314,23,0xfde3c7)
        trimPanel('lancets',0,13.641,.041,5.224,6.46)
        for(let j of [-1,0,1]){
          const x=j*1.774,cy=j?17.719:19.107
          order(x,cy,13.86,[[.555,.049],[.608,.099,umber],[.695,.129,0xca8865],[.756,.039,edge]],8)
        }
        raised(0,13.693,.234,5.866,.122,.297,0xa76e50)
        raised(0,12.533,.225,bay,.331,.349,0x915735)
        raised(0,12.834,.328,bay,.099,.462,0xcc9974)
        trimPanel('lancets',0,2.542,.061,6.479,8.403)
        raised(0,2.53,.234,6.712,.192,.297,0xa76e50)
        for(let j=0;j<8;j++){
          let a=(j+.5)*pi/8
          panel(4.556*cos(a),6.525+4.41*sin(a),.054,.154,.147,deep)
        }
      }
    })
  }
  for(let i=0;i<6;i++)curvedRoof(centers[i],i)
  for(let s of [-1,1])local(sideWall*s,0,s*pi/2,()=>{
    for(let j=0;j<6;j++)bayExterior(-s*centers[j],j)
    for(let j=0;j<7;j++){
      const x=-s*(west+j*bay)
      raised(x,0,.347,1.823,21.953,1.66,0xf4e7d9,brick)
      for(let [y,h] of [[1.906,10.531],[12.889,8.34]])pilaster(x,y,1.755,h,.555)
      for(let y of [1.706,12.458,21.272,21.707]){
        raised(x,y,.734,2.181,.239,1.048,umber)
        raised(x,y+.178,.813,2.397,.101,1.166,0xd09d77)
      }
      for(let k=-1;k<=1;k++)raised(x+.579*k,21.571,.802,.284,.359,1.115,0xd1a87d)
      if(j<6)pinnacle(x,21.966,-.17,j===2||j===3?1.11:.923)
    }
  })
  // Entrance on Calle Padre Aguirre with its decorative brick parapet.
  local(0,west,pi,()=>{
    panel(0,0,0,sideWall*2,19.139,white,brick,[.81,.81,.69,.69])
    for(let i=0;i<=8;i++){
      const x=-sideWall+i*sideWall/4
      raised(x,.069,.323,1.39,19.137,.683,0xe9d6c0,brick)
      pilaster(x,1.243,1.212,9.613,.514)
      if(i===8)continue
      trimPanel('lancet',x+sideWall/8,4.941,.082,2.383,4.86)
      order(x+sideWall/8,8.613,4.96,[[1.193,.077],[1.289,.196,umber],[1.413,.11,buff]],12)
      trimPanel('oculus',x+sideWall/8,13.817,.081,2.922,2.922)
      if(i%3===0)trimPanel('niche',x+sideWall/8,.069,.065,2.907,4.361)
    }
    for(let k of [10.84,18.43]){
      raised(0,k,.439,46.442,.373,.779,edge)
      raised(0,k+.321,.614,46.638,.119,.986,buff)
    }
    for(let i=-17;i<=17;i++)trimPanel('rail',1.291*i,19.101,.186,1.291,.636,0xc49069)
    raised(0,19.716,.463,46.512,.238,.736,0xb88065)
    block(0,18.974,-3.746,45.351,.112,7.493,0xae8d73)
  })
  block(0,18.921,(west+east)/2,17.453,4.531,east-west,0xf3ddd0,brick)
  block(0,23.106,(west+east)/2,17.981,.189,east-west+.04,umber)
  block(0,23.262,(west+east)/2,18.044,.193,east-west+.059,red)
  block(0,23.43,(west+east)/2,18.178,.089,east-west+.112,buff)
  for(let i=0;i<6;i++){
    const z=centers[i]
    if(i%2===0)cupola(z+(i===0?.343:0),i===2)
    else local(0,z-.132,0,()=>{
      bowl(23.46,6.711,3.072,8,5,8,stucco,i===1?0xbe8e71:0xb6a68d)
      lantern(26.412,1.492,5.113,false,false)
    })
  }
  for(let s of [-1,1]){
    local(8.702*s,(west+east)/2,s*pi/2,()=>{
      for(let j=0;j<6;j++){
        const x=(j-2.5)*bay
        for(let k of [-1,1]){
          raised(x+k*5.83,23.526,.163,.432,.758,.369,0xb6876a)
          raised(x+k*5.83,24.28,.213,.526,.122,.439,buff)
        }
        for(let i=-4;i<=4;i++)trimPanel('rail',x+1.284*i,23.51,.089,1.285,.641,0xb28765)
        raised(x,24.14,.18,11.856,.122,.49,0xb98562)
      }
    })
  }
  for(const batch of opaque)batch.finish(root)
  return root
}
