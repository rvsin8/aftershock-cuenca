import * as T from 'three'
import {hurdles,path,high,length} from './path.js'
export {hurdles} from './path.js'
export function random(seed=404){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function tex(w,h,paint){
 const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h
 paint(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace; map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return map
}
import {surfaces} from './obstacle-detail.js'
const {PI,cos,sin,pow,max,min,round}=Math
const half=PI/2,sides=[-1,1]
const steel=0xc3ced2,iron=0x48565b,ink=0x23282a,brass=0xd39844,yellow=0xffffff,ivory=0xe8debf
const ident=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0)
const loc=([x,y,d])=>new T.Vector3(x,y,-d)
function frame(x,y,d,rz=0,ry=0,rx=0){
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YZX')).setPosition(x,y,-d)
}
function pool(){
  const batches={}
  return {
    add(g,matrix,material,region,tint,ao,turn){
      const data=batches[material]??={v:[],n:[],uv:[],color:[],idx:[]}
      const {v,n,uv,color,idx}=data
      const start=v.length/3
      const {position:p,normal:no,uv:coords}=g.attributes
      const unit=new T.Vector3(),normalMatrix=new T.Matrix3().getNormalMatrix(matrix)
      const col=new T.Color(tint)
      for(let i=0;i<p.count;i++){
        unit.fromBufferAttribute(p,i).applyMatrix4(matrix)
        v.push(unit.x,unit.y,unit.z)
        unit.fromBufferAttribute(no,i).applyNormalMatrix(normalMatrix)
        n.push(unit.x,unit.y,unit.z)
        const shade=ao===0?1:1-ao*max(0,min(1,.5-p.getY(i)))
        color.push(col.r*shade,col.g*shade,col.b*shade)
        let u=coords.getX(i),t=coords.getY(i)
        if(turn){const a=u;u=t;t=1-a}
        uv.push(region[0]+region[2]*u,region[1]+region[3]*t)
      }
      if(g.index)for(const index of g.index.array)idx.push(start+index)
      else for(let i=0;i<p.count;i++)idx.push(start+i)
    },
    finish(materials,parent,name){
      const group=new T.Group();group.name=name;parent.add(group)
      for(const [key,b] of Object.entries(batches)){
        const g=new T.BufferGeometry()
        for(const [k,v,n] of [['position',b.v,3],['normal',b.n,3],['uv',b.uv,2],['color',b.color,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
        g.setIndex(b.idx);g.computeBoundingSphere()
        const mesh=new T.Mesh(g,materials[key])
        mesh.name=name+' · '+key
        group.add(mesh)
      }
      return group
    }
  }
}
export function route(scene){
  const r=random(933),patina=random(1357),pick=a=>a[Math.floor(a.length*r())],surf=surfaces(tex,random(77))
  const st=new T.BoxGeometry(),quad=new T.PlaneGeometry(),cylinders=new Map()
  const washer=new T.CircleGeometry(1,10),hex=new T.CircleGeometry(1,6)
  const gloss=new Set(['gold','metal','hazard','grip','bolt','safe'])
  const decals=new Set(['shadow','dust','tread','soot'])
  const zones=[]
  let base=new T.Matrix4(),batch=pool(),station=0,floor=0
  function at(s){
    station=s
    const p=path(s)
    floor=p.d<65?.002:p.d<73?.022:.042
    base=frame(p.x,0,p.d,0,p.yaw)
  }
  function place(matrix,fn){const prev=base;base=prev.clone().multiply(matrix);fn();base=prev}
  function flush(from,to,name){
    const group=batch.finish(surf,scene,name)
    zones.push({group,from,to})
    batch=pool()
  }
  function add(geo,matrix,color,tile='metal',ao=0,turn=false){
    const mat=gloss.has(tile)?'enamel':
      tile==='mesh'||tile==='arrow'?'cut':decals.has(tile)?'shade':'main'
    const region=surf.uv[tile]
    batch.add(geo,matrix.clone().premultiply(base),mat,region,color,ao,turn)
  }
  function part(g,x,y,d,w,h,l,color,tile,rz=0,ry=0,rx=0,ao=0,turn=false){
    add(g,frame(x,y,d,rz,ry,rx).scale(new T.Vector3(w,h,l)),color,tile,ao,turn)
  }
  function box(x,y,d,w,h,l,color,tile,rz=0,ry=0,rx=0,ao=.18){
    part(st,x,y,d,w,h,l,color,tile,rz,ry,rx,ao)
  }
  function panel(x,y,d,w,h,color,tile,rz=0,ry=0,rx=0,ao=0){
    part(quad,x,y,d,w,h,1,color,tile,rz,ry,rx,ao)
  }
  function flat(x,y,d,w,h,color,tile,a=0){panel(x,y,d,w,h,color,tile,0,a,-half)}
  function shadow(x,y,d,w,l,a=0,color=0x201c19){flat(x,y+.002,d,w,l,color,'shadow',a)}
  function cyl(n,open){
    const k=open?-n:n
    if(!cylinders.has(k))cylinders.set(k,new T.CylinderGeometry(1,1,1,n,1,open))
    return cylinders.get(k)
  }
  function rod(a,b,radius,color,tile='metal',n=7,open=true,turn=false){
    let u=loc(a),v=loc(b),t=v.clone().sub(u)
    if(t.lengthSq()<1e-10)return
    const q=new T.Quaternion().setFromUnitVectors(up,t.clone().normalize())
    const m=new T.Matrix4().compose(u.lerp(v,.5),q,new T.Vector3(radius,t.length(),radius))
    add(cyl(n,open),m,color,tile,.07,turn)
  }
  function bolt(x,y,d,size=.023,ry=0,angle=0){
    place(frame(x,y,d,angle,ry),()=>{
      part(washer,0,0,-.001,size*1.55,size*1.55,1,0xc7c6b8,'bolt')
      part(cyl(6,true),0,0,-.005,size,.008,size,0x8e8880,'metal',0,0,half)
      part(hex,0,0,-.009,size,size,1,0xe0dad0,'metal',half)
    })
  }
  // Baked local chips and fracture lines use irregular gravel, fired brick and stone shards.
  const chunks=[],grit=[]
  for(let i=0;i<16;i++){
    const ring=[],n=4+Math.floor(r()*3)
    for(let j=0;j<n;j++){
      const a=j*PI*2/n,l=.7+r()*.47
      ring.push([l*cos(a),0,l*sin(a)])
    }
    const pos=[],uv=[],peak=[r()*.73-.27,.8+r()*.45,r()*.63-.26]
    for(let j=0;j<n;j++){
      const x=ring[j],u=x.map((a,k)=>k===1?.17+r()*.56:a*(.6+.28*r()))
      x.push(u)
    }
    function tri(a,b,c){
      for(let p of [a,b,c]){
        pos.push(p[0],p[1],p[2]);uv.push(.5+p[0]*.38,.24+.19*p[2]+.42*p[1])
      }
    }
    function chunk(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
      return g
    }
    for(let j=0;j<n;j++){
      const a=ring[j],b=ring[(j+1)%n]
      tri(a,a[3],b);tri(a[3],b[3],b);tri(a[3],peak,b[3])
    }
    chunks.push(chunk())
    pos.length=0;uv.length=0
    for(let j=0;j<n;j++)tri(ring[j],peak,ring[(j+1)%n])
    grit.push(chunk())
  }
  const stone=[0x91765e,0x796555,0xb39f8b,0x776758,0xcab99f,0xd7c7b7,0x78422c,0xb16a49,0xe4d7c4,0xb5a190],brick=[0x9b4533,0xa4462a,0x984933,0xb86340]
  function chip(x,d,l,colors=stone,y=floor){
    const w=l*(.57+r()*.63),h=w*(.31+r()*.71),rot=r()*PI
    const col=pick(colors)
    if(l>.046&&r()<.17)
      box(x,y+h*.26,d,2*l,h,w*1.35,pick(brick),'stone',r()*.17,rot,r()*.22,.43)
    else part(pick(l<.075?grit:chunks),x,y-.001,d,l,h,w,col,'stone',0,rot,0,.59)
    if(l>.028)shadow(x+.2*h,y,d+.14*h,l*3.51,w*3.72,rot)
  }
  function rubble(x,d,count,size){
    flat(x,floor+.003,d,3.48,3.11,0x674330,'soot',patina()*PI)
    flat(x,floor+.004,d,3.07,2.72,0x533c25,'dust',patina()*PI)
    for(let i=0;i<count;i++){
      const l=.018+pow(r(),2.66)*size,u=x+(r()-.5)*2.39,v=d+(r()-.5)*2.24
      chip(u,v,l)
      if(l>.15)for(let k=0;k<3;k++)chip(u+(r()-.5)*.7,v+(r()-.5)*.71,.014+r()*.041)
    }
  }
  function cracks(d,sign=-1){
    const outerWidth=.102+r()*.082
    // Short connected faults feather into narrow branches with a lit, crumbled lip.
    function fissure(x,z,angle,n,width,branch){
      const axis=angle
      for(let i=0;i<n;i++){
        const w=width*(1-i/n)**.66*(r()*.58+.61),len=(.11+r()*.34)*(branch?.64:1)
        const dx=len*cos(angle),dz=len*sin(angle)
        const cx=x+dx/2,cz=z+dz/2
        if(!branch){
          flat(cx,floor+.003,cz,len*2.66,w*4+.16,0x534134,'soot',angle)
          if(i%2===1)flat(cx,floor+.004,cz,.97,.54,0x3b271b,'dust',angle)
        }else flat(cx,floor+.003,cz,len*2,w*4+.04,0x2b201a,'soot',angle)
        flat(cx,floor+.0055,cz,len+w*.56,w*1.35,0x725e51,'stone',angle)
        flat(cx,floor+.006,cz,len+w*.44,w,0x241d1b,'stone',angle)
        if(!branch&&w>.019){
          flat(cx-sin(angle)*w*.65,floor+.007,cz+cos(angle)*w*.65,len*.81,w*.27,0xcdbaa3,'stone',angle)
          for(let j=0;j<2;j++)chip(cx+(r()-.5)*.26,cz+(r()-.5)*.33,.013+r()**3*.119)
          if(patina()<.42&&w>.06){
            // Raised lip of a dislodged paving stone. Its back edge disappears
            // below the original walking plane while the fracture side catches sun.
            const width=.11+patina()*.18,u=patina()<.5?1:-1,offset=(width+w)*u*.43
            const x=cx-sin(angle)*offset,d=cz+cos(angle)*offset
            box(x,floor-.014,d,len*.93,.079,width,station<64?0xdcb998:0xccb199,
                'stone',.09*patina(),angle,-u*(.22+patina()*.39),.6)
            flat(x,floor+.004,d,len*1.9,width*2.26,0x50372d,'soot',angle)
          }
        }
        x+=dx;z+=dz
        if(!branch&&i>0&&r()<.23)fissure(x,z,axis+pick(sides)*(.48+r()*.9),3+Math.floor(r()*6),w*.54,true)
        angle=axis+(r()-.5)*1.86
      }
    }
    fissure(sign*4.27,d,sign>0?PI:0,23+Math.floor(10*r()),outerWidth,false)
  }
  function arrows(d,y){
    for(let i=0;i<2;i++)flat(0,y+.016,d-i,1.32,1.39,yellow,'arrow')
  }
  function strip(x,y,d,w,h,roll=0,tilt=0,seg=5){
    place(frame(x,y,d,roll,0,tilt),()=>{
      for(let i=0;i<seg;i++)panel(w*((i+.5)/seg-.5),0,0,w/seg+.001,h,yellow,'hazard')
    })
  }
  // A fallen carved pew retains its molding, turned trim and brass fixing plates.
  at(10)
  shadow(0,floor,0,10.66,2.05)
  place(frame(0,.45,0,.031,0,.116),()=>{
    box(0,0,0,7.56,.73,.16,0x88462b,'wood3',0,0,0,.33)
    for(let i=0;i<10;i++){
      const x=i*.749-3.37
      box(x,0,-.083,.696,.57,.023,0x562b1a,'wood6')
      box(x,0,-.097,.658,.51,.021,0x985032,'wood4')
      panel(x,0,-.109,.62,.47,0xa15a36,'wood5')
      for(let j of sides)box(x+j*.339,0,-.11,.017,.56,.018,0xb07848,'wood2')
    }
    for(let y of [-.347,.352])box(0,y,-.041,7.7,.074,.27,0xb06439,'wood4')
    box(0,.397,-.022,7.73,.072,.27,0x934a2a,'wood1')
    rod([-3.87,.412,-.154],[3.87,.412,-.154],.029,0xb47b53,'wood7',9,false,true)
    box(0,-.15,.29,7.56,.092,.54,0x9f5635,'wood2')
    for(let x of [-3.57,-1.45,1.45,3.57]){
      box(x,-.12,.11,.136,.71,.71,0x78381f,'wood4')
      box(x,-.415,.066,.207,.118,.941,0x6b3320,'wood1')
      box(x,-.159,-.25,.097,.314,.018,brass)
      for(let y of [-.05,-.264])bolt(x,y,-.26,.015)
      shadow(x,-.44,.06,.53,1.51)
    }
    // Tape is pinched at the supports, with a slight sag over the open spans.
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.954
      const a=.182+.049*cos(i*PI*.5),b=.182+.049*cos((i+1)*PI*.5)
      panel(x,(a+b)/2,-.268,.966,.183,yellow,'hazard',Math.atan2(b-a,.954))
    }
  })
  for(let i of sides){
    rubble(3.39*i,.14,24,.245)
    for(let j=0;j<5;j++)box(i*(2.83+r()),.047,.65-r()*2.3,.33+r()*.41,.069,.087,0x884327,'wood4',r()*.18,r()*2)
  }
  arrows(-1.52,floor)
  for(let x of [-2.23,2.23])shadow(x,floor,.04,5.4,1.52)
  for(let s of [5,15.4,22.9]){
    at(s);cracks(0,pick(sides))
    for(let side of sides)rubble(side*3.1,-.34,17,.19)
  }
  flush(0,25,'Nave · pew and masonry')
  const top=high+.04
  const woodTint=[0xdab17d,0xd3b998,0xedcca0,0xbfa58f,0xeaccb6,0xd9c09f,0xf8ce93]
  function tread(l){
    // Boards are laid in a staggered bond. A strip of end grain shows between them.
    box(0,-.091,l*.5+.015,6.46,.107,l-.031,0x372d28,'stone')
    const rows=round(l/.304),step=l/rows
    for(let i=0;i<rows;i++){
      const d=step*(i+.5),offset=(i%3-1)*.705
      for(let sign of sides){
        const x=1.61*sign+offset*.5,w=3.22-offset*sign
        box(x,-.022,d,w-.006,.044,step-.004,0x845e42,'wood1')
        flat(x,.0008,d,w-.006,step-.004,pick(woodTint),'wood'+Math.floor(r()*8),pick([0,PI]))
      }
      for(let k of sides){
        flat(k*3.12,.003,d,.17,step-.002,0x886d48,'wood7')
        if(i%4===0)shadow(k*2.94,.003,d,.98,2.11,0,0x483121)
      }
    }
    // Traces of wet boots and plaster dust on the timber.
    for(let i=0;i<l-.4;i+=.86){
      const a=patina()*.62-.31,x=.45*sin(i*.74)+.19
      flat(x,.004,.17+i,.219,.319,0x463023,'tread',a)
      flat(x,.0035,.17+i,.68,.77,0xcab492,'dust',a)
    }
    for(let k of sides)for(let i=0;i<l-.4;i+=.82){
      flat((2.31+patina()*.61)*k,.004,.19+i,1.13,1.3,0x35241d,'dust',patina()*PI)
    }
    for(let i=0;i<75;i++){
      const x=(r()<.69?2.24+.71*r():2.6*r())*pick(sides),d=l*r()
      chip(x,d,.009+pow(r(),3)*.049,stone,.002)
    }
  }
  function railing(l,slope=0){
    const n=Math.ceil(l/2.35)
    for(let sign of sides){
      const x=3.167*sign
      box(3.109*sign,.079,l/2,.096,.158,l,yellow,'gold')
      for(let i=0;i<=n;i++){
        const d=i*l/n
        rod([x,-.111,d],[x,1.036,d],.034,steel,'metal',8,false)
        box(x,.101,d,.13,.194,.126,iron)
        for(let y of [.502,.962]){
          box(x,y,d,.106,.116,.105,brass)
          box(x-.052*sign,y,d,.037,.076,.159,steel)
        }
        bolt(x-sign*.065,.1,d,.018,-half*sign)
        if(!slope){
          rod([x,floor-top,d],[x,-.12,d],.04,steel,'metal',7)
          box(x,floor-top+.052,d,.42,.101,.394,iron)
          box(x,floor-top+.154,d,.155,.187,.128,brass)
        }
        if(i===n)continue
        const next=(i+1)*l/n,len=next-d
        // Woven safety netting behind the rails, attached at each post.
        panel(x+.038*sign,.585,d+len/2,len-.07,.754,0x7d6953,'mesh',0,-half*sign,0,.16)
        for(let y of [.5,.967]){
          rod([x,y,d],[x,y,next],.036,yellow,'gold',9,true,true)
        }
        if(!slope){
          const bot=floor-top+.177
          for(let k of sides){
            rod([x+k*.032,bot,k<0?d:next],[x+k*.032,-.267,k<0?next:d],.029,steel,'metal',5)
          }
          rod([x,bot,d],[x,bot,next],.037,iron,'metal',6)
          rod([x,-.263,d],[x,-.263,next],.042,steel,'metal',6)
          if(sign===1)box(0,-.185,d+.078,6.5,.153,.096,ink)
        }
      }
    }
  }
  function ledge(entry){
    // Rounded yellow grab lip, with top exactly 2.94 m and front skin at d=0.
    box(0,-.139,.076,6.5,.235,.148,0x484335)
    box(0,-.024,.08,6.51,.04,.153,yellow,'gold')
    rod([-3.256,-.011,.012],[3.256,-.011,.012],.011,yellow,'gold',10,false,true)
    for(let j=0;j<8;j++){
      const x=(j-3.5)*.81
      panel(x,-.137,0,.81,.195,yellow,'hazard')
      panel(x,-.028,-.001,.81,.025,yellow,'gold')
      flat(x,.0036,.184,.81,.343,yellow,'hazard')
      for(let y of [-.061,-.207]){
        const u=x-.379
        bolt(u,y,-.001,.0105)
        panel(u,y+.001,-.0007,.057,.083,0x34281b,'soot')
      }
    }
    box(0,-.248,.025,6.53,.022,.070,steel)
    if(entry){
      // Reclaimed wood over vertical galvanized framing.
      box(0,-top/2,.3,6.39,top,.419,ink)
      const rowH=(top-.254-floor)/10
      for(let k=0;k<10;k++)for(let sign of sides){
        const x=1.59*sign,y=-.254-(k+.5)*rowH
        const shade=pick([0xcc946a,0xc68e5e,0xe3a572,0xffc58e,0xae8565])
        box(x,y,.09,3.18,rowH-.006,.062,shade,'wood'+Math.floor(r()*8),0,0,0,.1)
      }
      for(let x of [-2.75,-1.25,-.747,.747,1.25,2.75]){
        box(x,-top*.541,.032,.085,top-.236,.057,iron)
        for(let y of [-.294,-1.413,-2.72])bolt(x,y,.001,.017)
      }
      for(let x of [-2,0,2]){
        box(x,-1.475,-.026,1.326,1.165,.067,0x383d3e,'metal')
        panel(x,-1.475,-.064,1.265,1.236,yellow,'arrow')
        for(let s of sides)for(let k of sides)bolt(x+s*.589,-1.475+k*.498,-.059,.016)
      }
      for(let sign of sides){
        box(sign*3.091,-1.59,.036,.166,2.685,.207,iron)
        box(sign*3.091,-.62,.037,.173,.574,.214,yellow,'gold')
        box(sign*3.091,-2.47,.037,.173,.318,.214,yellow,'gold')
        box(sign*2.42,-2.392,.011,.611,.336,.034,iron)
        panel(sign*2.42,-2.392,-.008,.574,.31,yellow,sign<0?'plate':'grille')
      }
    }
  }
  function deck(start,end,entry=false){
    at(start)
    const a=path(start),b=path(end),l=end-start
    // Shear the frame to meet both anchors while keeping the grab lip on
    // the simulation's contact plane, even at the curved east approach.
    const drift=(b.x-a.x)*cos(a.yaw)+(b.d-a.d)*sin(a.yaw)
    const shift=frame(0,top,0)
    shift.elements[8]=-drift/l
    place(shift,()=>{
      box(0,-.153,l/2+.018,6.49,.163,l-.037,iron)
      tread(l)
      railing(l)
      ledge(entry)
      if(!entry){
        // Bracing on the receiving deck meets a concrete foot on the park side.
        const bottom=floor-top+.079
        for(let k=-1;k<=1;k++){
          const x=k*2.1
          box(x,bottom,.55,.554,.159,.45,0x8b8278,'stone')
          box(x,bottom+.098,.55,.283,.129,.239,iron)
          rod([x,bottom,.55],[x,-.147,.55],.083,iron,'metal',8)
          for(let y of [-.355,-1.6,bottom+.244])box(x,y,.55,.199,.121,.201,steel)
          for(let t of sides)rod([x,bottom+.57,.55],[x+1.022*t,-.261,.55],.048,steel)
        }
        for(let y of [-.416,-1.601])rod([-3.17,y,.492],[3.17,y,.492],.059,iron)
      }
      if(end===36||end===gap){
        strip(0,.006,l-.285,6.42,.478,0,-half,6)
        arrows(l-1.22,0)
      }
    })
    for(let d=.5;d<l;d+=2)shadow(0,floor,d,10.9,6.6)
    if(entry){
      for(let side of sides)rubble(side*3.25,.1,41,.38)
    }
  }
  function ramp(s,l){
    at(s)
    const len=Math.hypot(l,high),angle=-Math.atan2(high,l)
    place(frame(0,top,0,0,0,angle),()=>{
      tread(len);railing(len,true)
      for(let i of sides){
        for(let j=1;j<=6;j++){
          const d=len*j/7
          box(i*2.96,.009,d,.089,.021,1.09,0xc4ac77,'metal')
        }
      }
      strip(0,.007,len-.13,6.4,.211,0,-half,6)
    })
    for(let x of [-3.12,3.12]){
      for(let i=0;i<l;i+=1.92){
        const h=high*(1-i/l)
        rod([x,floor,i],[x,h,i],.042,steel)
        box(x,floor+.084,i,.23,.167,.237,iron)
      }
    }
    for(let i=0;i<l;i+=1.18)shadow(0,floor,i,10.1,6)
  }
  const outer=hurdles[8][0],gap=hurdles[9][0]
  function pit(s,l){
    at(s)
    cracks(.29,pick(sides))
    for(let k of sides)rubble(k*1.7,1.98,56,.31)
    for(let i=0;i<12;i++){
      const x=r()*2-1,y=.13+.045*i,d=.94+r()*(l-1.93),a=(r()-.5)*.7
      box(x,y,d,3.24+r()*2.4,.22,.34,pick([iron,steel,0x784630]),pick(['wood5','metal','metal']),r()*.25-.12,a)
      shadow(x,floor,d,8.4,1.1,a)
    }
    // Fallen deck joists and rubble beneath the landing. Leave a clear line
    // of sight to the striped landing edge and to the next warning panel.
    for(let k of sides){
      for(let j=0;j<17;j++){
        const x=(.13+patina()*2.4)*k,y=.03+patina()*.36,d=l-.42-patina()*1.79
        const n=.19+patina()*.65,mat=stone[Math.floor(patina()*stone.length)]
        part(chunks[j%16],x,y,d,n,.52+patina()*.79,n,mat,'stone',0,patina()*6,0,.5)
      }
      box(k*.92,1.01,l-.8,4.35,.212,.26,k>0?iron:0x9c6343,k>0?'metal':'wood5',k*.231,-k*.127)
      rod([k*3.04,2.524,l+.02],[k*1.52,.744,l-2.1],.061,steel)
      rod([k*1.52,.744,l-2.1],[k*.58,.42,l-2.24],.062,steel)
    }
    // A loose dark service cable dips between two of the exposed uprights.
    const cable=u=>[-3.19+6.36*u,2.54-1.12*sin(PI*u),l+.06-.12*sin(PI*u)]
    for(let j=0;j<22;j++)rod(cable(j/22),cable((j+1)/22),.023,ink,'metal',5)
  }
  deck(25,36,true);pit(36,9);deck(45,55);ramp(55,9)
  // Truss gantry and studded, pivoting handhold. Use a local hinge transform
  // rather than a moving texture, so the bar follows the simulated pendulum.
  at(40.6)
  const pivot=high+3.36+4.6*cos(.803)
  box(0,pivot,0,7.26,.278,.228,iron)
  for(let y of [-.136,.136])box(0,pivot+y,0,7.37,.045,.368,steel)
  for(let x=-3;x<=3;x++)box(x,pivot,-.111,.048,.25,.057,steel)
  for(let sign of sides){
    const x=3.36*sign
    for(let q of sides){
      const d=3.7*q
      shadow(x,floor,d,1.9,1.5)
      box(x,3.06,d,.217,6.12,.225,iron)
      box(x,.16,d,.478,.305,.49,ink)
      box(x,5.94,d,.281,.429,.283,yellow,'gold')
      for(let h of [3.24,4.87,6.01])bolt(x,h,d-.145,.024)
      rod([x,.24,d],[x,pivot-.096,0],.098,steel,'metal',10,false)
      rod([x,.27,0],[x,5.99,d],.05,iron)
      for(let y of [1.03,2.96,5.22]){
        box(x,y,d,.27,.17,.27,steel)
        box(x,y,0,.131,.124,7.32,iron)
      }
      // Hoist braces are anchored at the corner of each deck.
      rod([x,4.64,d],[x,6.66,d*.33],.053,steel)
      box(x,4.57,d,.249,.283,.254,yellow,'gold')
      if(q<0)panel(x,4.35,d-.115,.196,.195,yellow,'warning')
    }
    box(x,5.12,0,.159,.194,9.25,yellow,'gold')
    for(let y of [2.94,5.12,pivot]){
      box(x,y,0,.41,.43,.389,iron)
      for(let sx of sides)for(let sy of sides)bolt(x+sx*.135,y+sy*.132,-.196,.023)
    }
    rod([x,pivot,0],[x,pivot-3.96,0],.106,iron)
    rod([x,pivot,0],[x*.59,pivot,0],.181,iron)
    rod([x,pivot-.115,0],[x,0,0],.06,steel)
    box(sign*3,pivot,0,.396,.414,.562,yellow,'gold')
    bolt(sign*3,pivot,-.285,.093)
    for(let t of sides)rod([x+.22*t,2.59,0],[x+.22*t,7.92,0],.024,steel)
    for(let i=0;i<13;i++)rod([x-.235,2.74+i*.42,0],[x+.235,2.74+i*.42,0],.024,steel)
  }
  slideGate(55)
  flush(21,66,'Scaffold · truss and ramps')
  base=new T.Matrix4()
  for(let i=0;i<7;i++){
    const center=(i-3)*.876
    rod([center-.439,-4.6,0],[center+.439,-4.6,0],.0325,yellow,'grip',20,true,true)
    for(let x of [-.418,.418])
      rod([center+x-.01,-4.6,0],[center+x+.01,-4.6,0],.0329,ink,'metal',20)
  }
  for(let sign of sides){
    const x=sign*3
    rod([x,0,0],[x,-4.6,0],.029,iron,'metal',10)
    for(let y of [-.21,-4.36]){
      rod([x,y-.187,0],[x,y+.187,0],.047,yellow,'gold',9,false)
      for(let t of sides)rod([x,y+t*.124-.021,0],[x,y+t*.124+.021,0],.051,steel,'metal',9,false)
    }
    box(x,-4.57,0,.147,.193,.119,iron)
    rod([x-.104,-4.6,0],[x+.104,-4.6,0],.068,yellow,'gold',12,false)
    bolt(x,-4.566,-.068,.029)
    rod([x+sign*.1,-4.6,0],[x+sign*.128,-4.6,0],.056,ink,'metal',10,false)
  }
  const trapeze=batch.finish(surf,scene,'Suspended handhold')
  for(const mesh of trapeze.children){mesh.userData.dynamic=true;mesh.material=mesh.material.clone()}
  trapeze.position.set(0,pivot,-40.6)
  trapeze.rotation.x=-.803
  batch=pool()
  const beacons=[]
  function beacon(x,y,d,green=false){
    const glass=green?0x43f4bc:0xff7f16
    rod([x,y,d],[x,y+.074,d],.109,ink,'metal',10,false)
    rod([x,y+.07,d],[x,y+.208,d],.089,glass,'metal',12,false)
    rod([x,y+.203,d],[x,y+.226,d],.088,glass,'metal',12,false)
    // A rotating-flash effect is achieved by driving the light's emissive core.
    const mat=new T.MeshBasicMaterial({color:glass})
    const mesh=new T.Mesh(new T.CylinderGeometry(.091,.091,.071,12),mat)
    mesh.position.copy(loc([x,y+.144,d]).applyMatrix4(base))
    mesh.name='Marker light';scene.add(mesh)
    beacons.push({mesh,station,green,offset:r()*PI})
  }
  function slideGate(s){
    at(s)
    const inner=s<66,steelPaint=inner?iron:0x774532
    const h=inner?top:floor
    place(frame(0,h,0),()=>{
      for(let sign of sides){
        const x=sign*2.955
        if(!inner)shadow(x,0,0,1.71,2.72)
        for(let k of sides){
          const d=k*.403
          box(x,.749,d,.179,1.498,.168,steelPaint)
          box(x,.061,d,.286,.121,.309,ink)
          box(x,.585,d,.213,.729,.197,yellow,'gold')
          bolt(x,1.061,d-.09,.023)
        }
        rod([x-.057*sign,.18,-.397],[x-.057*sign,1.24,.399],.038,steel)
        box(x,.332,0,.194,.097,.914,iron)
        box(x,1.239,0,.235,.121,1.023,iron)
      }
      place(frame(0,1.785,0,.025),()=>{
        for(let dx of [-3.16,-1.023,1.023,3.16])box(dx,0,0,.079,1.177,1.026,steelPaint)
        for(let k of sides)for(let y of [-.516,.551]){
          box(0,y,k*.481,6.689,.146,.116,steelPaint)
          box(0,y-.07,k*.481,6.74,.024,.146,steel)
        }
        for(let i=0;i<9;i++){
          const x=(i-4)*.716
          rod([x-.36,-.478,.398],[x+.36,.55,.398],.048,steel)
          rod([x-.36,.55,.398],[x+.36,-.478,.398],.048,iron)
          rod([x-.33,-.48,-.439],[x+.33,-.48,.439],.047,iron)
        }
        for(let j of [-1,0,1]){
          const x=2.144*j
          box(x,.092,-.502,2.135,.81,.097,0x353b3f,'metal')
          box(x,.092,-.553,2.029,.701,.013,0x242728,'plain')
          panel(x,.119,-.569,1.205,.948,yellow,'arrow',PI)
          for(let k of sides){
            for(let y of [-.186,.376])bolt(x+k*.953,y,-.563,.019)
            box(x+k*.861,.014,-.561,.013,.314,.012,iron)
          }
        }
        box(0,.608,0,6.816,.145,1.255,inner?yellow:0x9c6853,inner?'gold':'wood3')
        box(0,-.401,-.497,6.655,.307,.119,ink)
        strip(0,-.399,-.559,6.636,.261)
        for(let k of sides){
          box(k*3.08,.56,0,.194,.286,1.293,iron)
          bolt(k*3.08,.562,-.651,.026)
        }
        if(!inner){
          for(let k=0;k<8;k++)box((r()-.5)*4.77,.721,r()-.43,.7+r()*.9,.135,.196,pick(stone),'stone',r()*.17-.086,r()*.5-.25,.35)
          rod([-3.147,.858,.28],[2.46,.68,-.29],.076,iron)
        }
      })
    })
    if(!inner){
      cracks(-1.03,1)
      for(let side of sides)rubble(side*3.29,-.35,25,.22)
    }
  }

  function barricade(s,sign){
    at(s)
    // Road-maintenance generator with skids, insulated doors, grille and flashers.
    const offset=-1.53*sign
    place(frame(offset,floor,0),()=>{
      for(let step of [-1.44,0,1.44])shadow(step,0,0,4.33,3.1)
      box(0,1.17,0,4.79,2.03,1.648,iron)
      box(0,.194,0,4.956,.236,1.748,ink)
      for(let k of sides){
        const x=k*2.29
        box(x,.103,0,.287,.204,1.801,0x494b4a)
        box(x,1.193,0,.216,1.983,1.724,steel)
        box(x,1.18,-.876,.162,1.949,.056,iron)
        for(let y of [.276,.632,1.369,1.981])bolt(x,y,-.912,.023)
        box(x,2.212,0,.298,.197,1.78,ink)
        beacon(x,2.288,-.56)
        // Side service access panel with latch, hinges, warning plate and vents.
        place(frame(k*2.405,0,0,0,k*half),()=>{
          box(0,1.24,0,1.598,1.855,.062,0x313b40)
          box(0,1.242,-.033,1.516,1.768,.031,0xa89369)
          panel(0,.614,-.051,1.358,.418,yellow,'grille')
          panel(0,1.743,-.051,1.358,.38,yellow,'grille')
          panel(.397,1.166,-.052,.338,.339,yellow,'warning')
          panel(-.246,1.263,-.052,.573,.293,yellow,'plate')
          box(-.568,.988,-.065,.065,.131,.039,ink)
          for(let j of sides){
            box(j*.676,1.155,-.054,.113,.234,.042,steel)
            for(let k of sides)bolt(j*.676,1.155+k*.077,-.081,.013)
          }
        })
      }
      box(0,2.248,0,4.887,.184,1.672,steel)
      for(let x of [-1.447,0,1.447]){
        panel(x,.514,-.827,1.363,.327,yellow,'grille')
        box(x,.207,-.889,1.221,.113,.039,steel)
        for(let k of sides)box(x+k*.419,.207,-.913,.273,.071,.013,0xdc5838,'plain')
      }
      box(0,1.328,-.889,4.432,1.212,.22,0x8c867c)
      panel(0,1.327,-1.004,4.35,1.151,yellow,'sign',sign>0?0:PI)
      for(let k of sides)for(let j of sides)bolt(k*2.066,1.328+j*.474,-1.008,.021)
      strip(0,2.108,-.873,4.36,.212)
      for(let i of [-1.63,.3,1.45])box(i,2.305,0,.058,.11,1.758,iron)
      for(let i of sides){
        const x=1.51*i
        box(x,2.362,.197,.245,.038,.27,iron)
        rod([x,2.38,.122],[x,2.524,.122],.047,ink,'metal',9,false)
        rod([x,2.38,.27],[x,2.524,.27],.047,ink,'metal',9,false)
        rod([x,2.519,.122],[x,2.519,.27],.048,ink,'metal',9,false)
      }
    })
    cracks(-.73,-sign)
    rubble(-1.61*sign,-1.037,61,.364)
    for(let k of sides)rubble(k*3.14,.4,21,.26)
  }
  function trunk(s){
    at(s)
    // Longitudinal ribs, bark fins and offset growth rings follow a tapered break.
    const low=[-4.25,.379,-.231],end=[4.35,.447,.308]
    const p=x=>[x,.413+.008*x,.063*x+.032]
    const trunk=new T.CylinderGeometry(.445,.315,8.61,17,7,true)
    const a=trunk.attributes.position
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
      const relief=1+sin(12*x+2*y)*.037+cos(3*y+8*z)*.047
      a.setXYZ(i,x*relief+.027*cos(4*y),y,z*relief+.017*sin(y*7))
    }
    trunk.computeVertexNormals()
    const axis=loc(end).sub(loc(low)),quat=new T.Quaternion().setFromUnitVectors(up,axis.normalize())
    const m=new T.Matrix4().compose(loc([.05,.413,.038]),quat,ident)
    add(trunk,m,0xe7dfd1,'bark')
    place(m,()=>{
      for(let k of sides){
        const len=4.29*k,rad=k>0?.434:.31
        part(new T.CircleGeometry(rad,16),0,len,0,1,1,1,0xd2ad8c,'end',0,0,-k*half)
        for(let j=0;j<10;j++){
          const t=r()*2*PI,x=cos(t)*rad*.93,z=sin(t)*rad*.93
          rod([x,len-.22*k,z],[x+r()*.049,len+k*r()*.31,z],.025,0xb78b55,'wood4',4,false)
        }
      }
      for(let j=0;j<135;j++){
        const angle=r()*PI*2,u=r()*7.77-4.07,rad=.361+u*.015
        const x=cos(angle)*rad,z=sin(angle)*rad
        rod([x,u,z],[x+.022,u+.045+r()*.41,z-.015],.015+r()*.024,pick([0xaa8f71,0xab9276,0x886e4d]),'stone',4,false)
      }
      for(let y of [-2.59,-.66,1.43,2.83]){
        const rad=.447+y*.015
        part(cyl(20,true),.027*cos(4*y),y,-.017*sin(y*7),rad,.153,rad,yellow,'gold')
        part(cyl(20,true),.027*cos(4*y),y+.065,-.017*sin(y*7),rad+.001,.017,rad+.001,0xead0a3,'plain')
      }
    })
    // Broken limb stumps face the approaching runner.
    for(let x of [-3.19,-1.91,.66,2.26]){
      const y=.48+patina()*.18,d=.063*x-.401
      const q=loc([x,y,d]),v=loc(p(x)),u=q.clone().sub(v).normalize()
      const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),u)
      const rad=.061+.054*patina()
      rod(p(x),[x,y,d],rad,0xc9a080,'bark',10,false)
      const cap=new T.Matrix4().compose(q.addScaledVector(u,.002),rot,new T.Vector3(rad*.84,rad*.84,1))
      add(washer,cap,0xf9d3a5,'end')
    }
    for(let x of [-3,-2,-1,0,1,2,3])shadow(x,floor,.069*x,4.83,1.71,.063)
    for(let i of sides){
      const x=i*2.8
      rod(p(x),[i*3.62,.44,-1.16],.126,0xd1c3b0,'bark',8,false)
      rod([i*3.44,.439,-.934],[i*3.72,1.101,-1.38],.063,ivory,'bark',6,false)
      rod([i*3.051,.403,-.344],[i*2.89,.566,-.741],.052,0xead9be,'bark',6,false)
      for(let j=0;j<39;j++){
        const u=x+(r()-.5)*2.18,v=-.75+(r()-.5)*2.81
        box(u,floor+.027,v,.055+r()*.32,.022,.012+r()*.048,pick([0x865b33,0x986542,0xcc9258]),'wood5',r()*.17,r()*2.47)
        flat(u+.023,floor+.011,v-.098,.064,.124,pick([0x454f17,0x93732a,0x697328]),'wood3',r()*PI)
      }
    }
    arrows(-1.53,floor)
    cracks(-.944,-1)
  }
  barricade(hurdles[4][0],1)
  trunk(hurdles[5][0])
  for(let s of [66,76,92,104]){
    at(s);cracks(0,pick(sides))
    for(let k of sides)rubble(k*3.33,-.8,19,.16)
  }
  flush(63,107,'Benigno Malo · roadworks and fallen tree')
  slideGate(hurdles[6][0])
  barricade(hurdles[7][0],-1)
  for(let s of [121,139,146]){
    at(s);cracks(0,pick(sides))
    for(let k of sides)rubble(k*3.22,-.64,17,.24)
  }
  flush(110,149,'Parque Calderón · service barricade')
  deck(outer,gap,true);pit(gap,4);deck(gap+4,length-8);ramp(length-8,7)
  at(length)
  for(let k of sides){
    const x=k*3.09
    shadow(x,floor,0,1.8,1.57)
    box(x,.294,0,.467,.539,.474,0x365c53)
    box(x,.582,0,.535,.081,.528,0x75aa91)
    box(x,.089,0,.59,.121,.59,ink)
    for(let t of sides)for(let y of [.143,.496])bolt(x+t*.178,y,-.237,.022)
    rod([x,.615,0],[x,4.34,0],.072,0x318877,'metal',10,false)
    for(let j=0;j<5;j++){
      const y=.821+j*.483
      rod([x,y,0],[x,y+.181,0],.076,0xe8f4e4,'metal',10)
    }
    box(x,3.199,0,.213,.191,.188,iron)
    box(x,4.127,0,.214,.191,.188,iron)
    beacon(x,4.281,0,true)
  }
  box(0,3.677,-.128,6.689,1.087,.105,0xa7b9b1)
  panel(0,3.677,-.187,6.606,1.013,yellow,'safe')
  for(let k of sides){
    box(0,3.677+k*.538,-.115,6.76,.047,.161,steel)
    for(let t of sides)bolt(3.135*k,3.677+t*.413,-.187,.022)
  }
  for(let j=0;j<2;j++)for(let i=0;i<6;i++)
    flat((i-2.5)*.982,floor+.01,-j*.304,.974,.152,0x1bbb8f,'metal')
  flush(147,181,'Luis Cordero · east crossing')
  return p=>{
    const dist=p.distance??p.d,free=p.inspection||p.distance===undefined
    for(const {group,from,to} of zones){
      group.visible=p.exterior?to>=68:free||(dist<to+13&&dist>from-64)
    }
    trapeze.visible=!p.exterior&&(free||dist<53)
    trapeze.rotation.x=p.bar?Math.asin((p.bar.s-40.6)/4.6):-.803
    for(let {mesh,station:s,green,offset}of beacons){
      mesh.visible=p.exterior||free||(dist<s+12&&dist>s-68)
      const pulse=.5+.5*cos((p.t??0)*6.3+offset)
      if(green)mesh.material.color.setRGB(.22,.9+.6*pulse,.36+.35*pulse)
      else mesh.material.color.setRGB(1.23+pulse,.23+pow(pulse,4)*.6,.048)
    }
  }
}
