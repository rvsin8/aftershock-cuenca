import * as T from 'three'
import {sculpt, shadowStamp, tau} from './closeup.js'

// The removable stalls share the surveyed facade frame used in surrounds.js.
// Local X runs along the arcade, Z points into the street. Detail geometry is
// made only if the viewer visits this end of the plaza.
const length = Math.hypot(1.43, 33.72)
const bay = (length - .602) / 11, width = bay*1.08
const hats = .301 + 1.31*bay, cloth = .301 + 2.43*bay
const {sin,cos,PI}=Math

function canvasMap(w,h,paint,repeat=false){
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  paint(c.getContext('2d'))
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

// A twill made from paired fibres. Rotate the warp and weft 45 degrees to
// follow the diagonals of the weave as it spreads out from the hat's centre.
function fibreMap(random){
  return canvasMap(384,384,c=>{
    const tex=c.createImageData(384,384), data=tex.data
    const grain=Array.from({length:32},()=>random()*21)
    let offset=0
    for(let y=0;y<384;y++)for(let x=0;x<384;x++){
      const u=(x+y)/12, v=(x-y)/12+32
      const i=Math.floor(u),j=Math.floor(v)
      const warp=(i-j+64)%4<2, across=warp?u-i:v-j
      const fibre=grain[(warp?i:j)%32]
      const strand=sin(PI*across)
      const glint=sin(4*PI*across)*8+sin(8*PI*across)*4
      const lum=171+59*Math.sqrt(strand)+glint+fibre+random()*12-(warp?12:0)
      data[offset++]=lum+7
      data[offset++]=lum
      data[offset++]=lum-13+fibre*.59
      data[offset++]=255
    }
    c.putImageData(tex,0,0)
  },true)
}

// Eight dye combinations, from indigo and raw cotton to cochineal and ochre.
// The first colour is also carried into the geometry of the knotted ends.
const dyes=[
  [0x193452,0xffefcb,0xc86a43,0x6eacb9],
  [0xac2636,0xffe4ac,0x411e38,0xe58d42],
  [0x106067,0xfde8aa,0xe37d41,0x22324b],
  [0xe09732,0x541f2a,0xffedb4,0x883025],
  [0x7d223c,0xf6aa50,0xf2dabe,0x261c37],
  [0xf7deae,0x172f48,0x9d3643,0xd7813b],
  [0x512f61,0xf6c5be,0xe36457,0x91abbd],
  [0xeadaaf,0x964130,0x243441,0xeba744]
]
const hex=c=>'#'+c.toString(16).padStart(6,'0')
function macanas(random){
  return canvasMap(1024,1024,c=>{
    dyes.forEach((palette,style)=>{
      c.save()
      c.translate(style%4*256,Math.floor(style/4)*512)
      c.beginPath(); c.rect(0,0,256,512); c.clip()
      const colors=palette.map(hex)
      function rect(x,y,w,h,k){
        c.fillStyle=colors[k]; c.fillRect(x,y,w,h)
      }
      function diamond(x,y,w,h,k){
        const rows=Math.max(1,Math.round(h/3))
        for(let i=-rows;i<=rows;i++){
          const span=Math.max(1,Math.round(w*(1-Math.abs(i)/(rows+.5))))
          rect(x-span,y+i*3-1,2*span,3,k)
        }
      }
      function rosette(x,y,r,k){
        diamond(x,y,r,r,k)
        diamond(x,y,r*.73,r*.73,0)
        for(const s of [-1,1])for(const j of [-1,1]){
          diamond(x+s*r*.55,y+j*r*.55,r*.32,r*.32,k)
          diamond(x+s*r*.55,y+j*r*.55,r*.13,r*.13,0)
        }
        diamond(x,y,r*.47,r*.47,2)
        diamond(x,y,r*.22,r*.22,1)
      }
      function stem(x,y,s){
        rect(x-2,y-22,4,50,1)
        for(let i=0;i<6;i++)for(const j of [-1,1]){
          rect(x+j*(i*2+3)-2,y-i*3,5,6,1)
          rect(x+j*(i*2+3)-2,y-i*3+18,5,6,1)
        }
        diamond(x,y-23,8,10,2)
        diamond(x,y-23,3,4,1)
        for(const j of [-1,1])diamond(x+13*j,y-15,4,6,s)
      }
      function band(y,k=1){
        rect(0,y-11,256,2,2);rect(0,y-7,256,14,k)
        rect(0,y+9,256,2,2)
        for(let x=0;x<256;x+=16){
          diamond(x,y,7,5,0);diamond(x,y,2,1,2)
        }
      }
      rect(0,0,256,512,0)
      if(style===7){
        for(let x=0;x<256;x+=64){
          rect(x,0,4,512,1);rect(x+8,0,2,512,1)
          rect(x+29,0,3,512,2);rect(x+36,0,1,512,2)
        }
      }else{
        for(const y of [27,485,91,421,194,318])band(y,y===91||y===421?3:1)
        for(const y of [59,453]){
          for(let x=0;x<256;x+=32){
            diamond(x,y,16,14,1);diamond(x,y,10,8,0);diamond(x,y,5,5,2)
          }
        }
        for(const y of [143,369]){
          for(let x=32;x<256;x+=64){
            if(style%3===2){
              stem(x-14,y,3);stem(x+14,y,3)
            }else{
              rosette(x,y,29,1)
              for(const s of [-1,1])diamond(x+32,y+s*27,7,10,2)
            }
          }
        }
        if(style%3===0){
          for(let x=0;x<256;x+=32)stem(x+16,256,3)
        }else if(style%3===1){
          for(let x=0;x<256;x+=84)rosette(x,256,42,1)
        }else{
          rect(0,221,256,68,3)
          for(let x=16;x<256;x+=32){
            diamond(x,256,16,30,1);diamond(x,256,10,22,3)
            diamond(x,256,6,11,2)
          }
        }
      }
      for(const x of [7,249]){
        rect(x-7,0,14,512,0);rect(x-3,0,6,512,2)
        rect(x-1,0,2,512,1)
      }
      c.restore()
    })
    // Ikat patterns are resist-dyed along bundles of warp before weaving.
    // Stagger adjacent bundles slightly, preserving edges at atlas gutters.
    const src=c.getImageData(0,0,1024,1024),pixels=src.data,copy=pixels.slice()
    for(let x=0;x<1024;x++){
      const shift=Math.round(4*(random()-.5)),vertical=random()*.12
      for(let y=0;y<1024;y++){
        const row=y%512
        const dy=Math.min(511-row,Math.max(-row,shift+Math.floor(random()*2)))
        const i=(y*1024+x)*4, j=i+4096*dy
        const light=.953+vertical+((x+y)&1)*.065-(y%3===1?.135:0)
        const grain=(random()-.56)*16
        for(let k=0;k<3;k++)pixels[i+k]=(.27*copy[i+k]+.73*copy[j+k])*light+grain
      }
    }
    c.putImageData(src,0,0)
  })
}
function signs(random){
  return canvasMap(1024,1024,c=>{
    const cream='#ffefc7', indigo='#193043', ochre='#f4b04e', rust='#982d2b'
    function leaf(x,y,a,r,col){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*.42,a,0,tau);c.fill()
    }
    function letters(text,y,w,font,color,curve){
      c.font=font;c.textAlign='center';c.textBaseline='middle'
      const dx=w/text.length
      const run=Array.from(text,ch=>Math.max(dx*.5,c.measureText(ch).width+6))
      const fit=w/run.reduce((a,b)=>a+b)
      let x=-w/2
      c.fillStyle=color
      for(let i=0;i<text.length;i++){
        const span=run[i]*fit
        x+=span*.5
        c.save();c.translate(x, y+curve*(x/w)**2)
        c.rotate((random()-.5)*.048+curve*2*x/(w*w));c.scale(fit,1)
        c.fillText(text[i],0,0);c.restore()
        x+=span*.5
      }
    }
    for(let j=0;j<4;j++){
      c.save()
      const h=j<2?256:128
      c.translate(512,j<2?j*h:512+(j-2)*h)
      const bg=[indigo,cream,cream,rust][j], ink=[cream,rust,indigo,cream][j], secondary=j===1?indigo:ochre
      c.fillStyle=bg; c.fillRect(-512,0,1024,h)
      c.strokeStyle=secondary
      for(const i of [8,16]){
        c.lineWidth=i===8?4:2;c.strokeRect(i-512,i,1024-2*i,h-i*2)
      }
      for(const s of [-1,1]){
        const x=442*s,y=h*.5
        const n=j<2?8:6
        for(let k=0;k<n;k++){
          const a=k*tau/n
          leaf(x+22*cos(a),y+22*sin(a),a,j<2?17:12,ink)
        }
        leaf(x,y,0,11,secondary);leaf(x,y,PI*.5,11,secondary)
        if(j<2)for(const d of [-1,1]){
          leaf(x-13,y+60*d,.94*d,15,secondary)
          leaf(x+13,y+60*d,-.94*d,15,secondary)
          leaf(x,y+81*d,PI*.5,11,ink)
        }
      }
      if(j===0){
        letters('PAJA TOQUILLA',104,782,'bold 98px serif',ink,34)
        letters('C U E N C A   •   E C U A D O R',191,585,'bold 30px sans-serif',ochre,0)
      }else if(j===1){
        letters('Macanas',100,678,'italic bold 148px serif',ink,21)
        letters('D E   G U A L A C E O',201,479,'bold 34px sans-serif',indigo,0)
      }else{
        letters(j===2?'Tejido a mano':'P A Ñ O S   D E   I K A T',68,704,j===2?'italic bold 88px serif':'bold 48px serif',ink,2)
      }
      for(let k=0;k<2200;k++){
        c.fillStyle=random()<.42?'#160d0320':'#f9d99618'
        c.fillRect(random()*1024-512,1+random()*(h-3),random()*66,.35+random()*.95)
      }
      c.restore()
    }
    // A few hand-marked paper size tags, with stitched tricolour edging.
    for(let i=0;i<4;i++){
      c.save()
      c.translate(256*i,768)
      c.fillStyle='#ffdd97';c.fillRect(0,0,256,128)
      c.fillStyle='#ffebc7';c.fillRect(6,6,244,116)
      c.fillStyle=indigo;c.font='italic bold 86px serif'
      c.fillText(['56','57','58','59'][i],44,92)
      c.fillStyle=rust;c.font='italic bold 40px serif';c.fillText('cm',145,91)
      c.fillStyle='#593324';c.beginPath();c.arc(23,64,11,0,tau);c.fill()
      c.fillStyle='#c9954f';c.beginPath();c.arc(23,64,6,0,tau);c.fill()
      for(const [y,h,color] of [[5,59,'#eca838'],[64,29,indigo],[93,30,rust]]){
        c.fillStyle=color;c.fillRect(217,y,27,h)
      }
      c.restore()
    }
    // Longitudinal grain for the slatted walnut counter and display board.
    c.translate(0,896)
    c.fillStyle='#bc8159';c.fillRect(0,0,1024,128)
    for(let i=0;i<1800;i++){
      const x=1024*random(),y=130*random()
      c.beginPath();c.lineWidth=.3+random()**4*1.85
      c.strokeStyle=random()<.52?'#ffd29329':'#260f082d'
      const a=random()**2*.36
      for(let j=-28;j<=28;j++){
        const X=x+j*a*34,dx=(X-334)*.016,dy=(y-89)*.126
        const Y=y+2.5*sin(X*.024+y*.057)+1.85*sin(X*.009+y*.064)
          +8*dy*Math.exp(-dx*dx-.382*dy*dy)+.28*random()
        c.lineTo(X,Y)
      }
      c.stroke()
    }
    const wash=c.createLinearGradient(0,0,0,128)
    for(const [t,col] of [[0,'#1c0705be'],[.024,'#2e160c60'],[.12,'#d7833200'],
      [.87,'#58331a00'],[.963,'#ffd18d41'],[1,'#360e085b']])wash.addColorStop(t,col)
    c.fillStyle=wash;c.fillRect(0,0,1024,128)
  })
}

// Indexed parametric patches keep the folds and pinches smooth while giving
// each material its own UV layout. All pieces of one finish are batched.
function patch(nx,ny,point,tex=(u,v)=>[u,1-v]){
  const xyz=[],uv=[],idx=[]
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    xyz.push(...point(i/nx,j/ny,i,j))
    uv.push(...tex(i/nx,j/ny,i,j))
    if(i<nx&&j<ny){
      const a=j*(nx+1)+i,b=a+nx+1
      idx.push(a,b,a+1,b,b+1,a+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  return geo
}
function pattern(k,u,v){
  return [(k%4*256+5+246*u)/1024,1-((k>>2)*512+5+502*v)/1024]
}
function shade(co,scale){
  return new T.Color(co).multiplyScalar(scale)
}
function fitMarket(group){
  let seed=0xacec01
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const diffuse=(map=null)=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  const {put,box,rod,sweep,panel,finish}=sculpt(group,{
    base:diffuse(), fibre:new T.MeshPhongMaterial({map:fibreMap(random),vertexColors:true,
      shininess:11,specular:0x16110b,side:T.DoubleSide}),
    ikat:diffuse(macanas(random)), paint:diffuse(signs(random)), shade:shadowStamp()
  })
  const AO=(x,y,z,w,h,up=false)=>panel(x,y,z,w,h,0x000000,'shade',up?-PI/2:0)
  const timber=0x734633, cane=0xbd854b, string=0xd7ad73, ink=0x221d21
  function label(x,y,z,w,k){
    const h=w/(k<2?4:8), offset=k<2?k*256:512+(k-2)*128
    const g=patch(1,1,(u,v)=>[x+(u-.5)*w,y+(.5-v)*h,z],
      (u,v)=>[.002+u*.996,1-(offset+2+v*((k<2?256:128)-4))/1024])
    box(x,y,z-.014,w+.013,h+.012,.026,0x644026)
    put(g,0xffffff,'paint')
  }
  function strap(a,b,width,col){
    const [x,y,z]=a,[X,Y,Z]=b
    put(patch(1,1,(u,v)=>[x+(X-x)*v+(u-.5)*width,y+(Y-y)*v,z+(Z-z)*v]),col)
  }
  function walnut(point,j,co,nx=1,ny=1){
    put(patch(nx,ny,point,(u,v)=>[.01+.113*(j%5)+.52*(j%2?u:1-u),.002+.121*(j%3?v:1-v)]),co,'paint')
  }

  // Brims curl upwards at the sides. A shallow longitudinal dent and two
  // thumb pinches give each crown a blocked shape. The table pieces sleeve
  // the fixed low-detail stock under them, preserving their contact points.
  function hat(x,y,z,straw,band,variant,scale=1,pitch=0,yaw=0,roll=0){
    const hung=!!pitch,n=hung?22:30
    const theta=u=>PI+tau*u
    const pose=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
    pose.scale(new T.Vector3(scale,hung?.86*scale:scale,scale))
    pose.setPosition(x,y,z)
    function place(g,co,m){
      g.applyMatrix4(pose)
      put(g,co,m)
    }
    const rim=variant%3===1, high=variant%4===0
    // radius, elevation, occlusion
    const profile=[
      [.147,.003,.08],[.271,.002,.08],[.291,.006,.091],
      [.304,.024,.077],[.305,.035,.169],[.305,.04,.95],
      [.301,.044,1],[.284,.045,.96],[.24,.035,.89],
      [.175,.035,.63],[.161,.043,.31],[.155,.105,.65],
      [.153,.157,.97],[.148,.199,1],[.139,.224,1],
      [.121,.241,1],[.091,.236,.98],[.044,.221,.86],[.00003,.202,.67]
    ]
    const travel=[0]
    for(let i=1;i<profile.length;i++){
      const [r,h]=profile[i],[R,H]=profile[i-1]
      travel[i]=travel[i-1]+Math.hypot(r-R,h-H)
    }
    function form(u,v,i,j){
      let [r,h]=profile[j]
      const a=theta(u),X=sin(a),Z=cos(a)
      if(j<10){
        const f=Math.max(0,(r-.175)/.13)
        const curl=.007*sin(2*a+variant)+X*X*(.017+.005*(variant%4))
        const nose=Math.max(0,Z)**4
        h+=f*f*(j<4?.21:1)*(.003+curl)
        // The front of the brim dips, while the undercut curves up sharply
        // enough to keep the nine-sided stock entirely in shadow.
        if(j>=3&&j<=6)h-=nose*[.02,.023,.023,.014][j-3]
        const ellipse=hung?1-.026*(variant%4):j<=3?.994:1-.035*f
        const axis=j>=3&&j<=6?1.096+.048*nose:1.087
        return [X*r*ellipse,h,Z*r*(axis+.011*sin(variant))]
      }
      const pinch=Math.exp(-((Math.abs(X)-.63)**2*13+(Z-.78)**2*8))
      const nearTop=Math.max(0,1-Math.abs(j-13)/2.72)
      r-=pinch*nearTop*(.019+.004*sin(variant))
      if(j>=12){
        const groove=Math.exp(-((X*r/.046)**2)-((Z*r/.142)**8))
        const crest=Math.max(0,1-Math.abs(j-15)/3)
        h+=crest*(X*X*.012+Z*(variant%2?-.004:.009))+(high?.013:.002)*nearTop
        h-=groove*[0,0,.009,.034,.039,.024,.006][j-12]*(hung?1.52:1)
        if(hung)h-=.02*Math.max(0,(j-14)/4)
      }
      return [X*r,h,Z*r*(1.022+.009*sin(variant)+.066*nearTop*Math.max(0,(j-11)/3))]
    }
    place(patch(n,profile.length-1,form,(u,v,i,j)=>[u*10,travel[j]*9]),
      (_,i)=>{
        const j=Math.floor(i/(n+1))
        const a=theta((i%(n+1))/n),x=sin(a)*profile[j][0]
        const dent=j<14?0:Math.exp(-((x/.038)**2))*Math.min(1,(j-14)/2)
        const ao=(.968+.032*cos(i*.75+variant))*(1-(hung?.43:.28)*dent)
        return shade(rim&&(j===4||j===5)?band:straw,profile[j][2]*ao)
      },'fibre')
    // Raised grosgrain ribbon with a folded upper selvage.
    const ribbon=[[.165,.047,.65],[.166,.051,1.26],[.161,.094,.91],[.161,.098,1.49],[.151,.1,.81]]
    place(patch(n,4,(u,v,i,j)=>{
      const [r,h]=ribbon[j],a=theta(u)
      return [sin(a)*r,h+.0017*cos(3*a+variant),cos(a)*r*1.045]
    },(u,v)=>[u*5,v*.5]),(_,i)=>shade(band,ribbon[Math.floor(i/(n+1))][2]*1.27),'fibre')
    const bow=(variant%2?-.55:.64)+.19*sin(variant*10)
    function curve(t,h,offset){
      const a=bow+t,r=.166+offset
      return [r*sin(a),h,1.045*r*cos(a)]
    }
    for(const s of [-1,1]){
      place(patch(4,3,(u,v)=>curve(s*(.011+u*.304),
        .074+(v-.5)*(.027+u*.019)+s*u*.002,
        .004+.013*sin(PI*u)+.006*sin(PI*2*v))),
        (_,i)=>shade(band,[.74,2.92,1.09,2.18][Math.floor(i/5)]))
    }
    place(patch(2,2,(u,v)=>curve((u-.5)*.116,.051+v*.044,.015+.003*sin(PI*u))),
      (_,i)=>shade(band,i%3===1?1.41:.87))
    if(variant%3!==2){
      place(patch(1,1,(u,v)=>curve((u-.5)*.036,.058+v*.03,.021)),0xf4b74f)
    }
    if(!hung&&variant%2===0){
      const number=[0,0,2,0,1][variant]
      const card=(u,v)=>curve((u-.16)*.309,.065-v*.03+.006*u,
        .024+.048*v-.002*sin(PI*u))
      place(patch(4,2,card,(u,v)=>[(number*256+3+u*250)/1024,1-(770+124*v)/1024]),0xfff9ee,'paint')
      for(const s of [-1,1]){
        const [a,b,c]=curve(s*.021,.079,.021),[A,B,C]=card(.093,.5)
        place(patch(1,2,(u,v)=>[a+(A-a)*v+(u-.5)*.0018+s*.006*sin(PI*v),
          b+(B-b)*v,c+(C-c)*v+.005*sin(PI*v)]),0xefcb93)
      }
    }
  }

  function frame(x,k){
    // Each collapsible stand rests on a low plank platform above the flags.
    box(x,.076,.95,3.22,.152,1.98,0x533326)
    for(let j=0;j<13;j++){
      const d=.1516*j+.045
      box(x,.166,d,3.23,.031,.148,shade(0x8f6451,.74+random()*.26))
      walnut((u,v)=>[x+(u-.5)*3.227,.1823,d+(v-.5)*.147],j,shade(0xd8c8c0,.72+random()*.25))
    }
    box(x,.098,1.956,3.24,.114,.045,timber)
    box(x,.147,1.962,3.25,.009,.043,cane)
    AO(x,.184,1.12,4.5,1.31,true)
    AO(x,.006,1.84,4.85,.89,true)
    for(const s of [-1,1]){
      const a=x+s*width*.47
      box(a,.215,1.492,.088,.068,.093,0x413832)
      box(a,.182,1.492,.136,.013,.136,ink)
      for(const h of [.93,2.209,2.303])box(a,h,1.492,.053,.042,.053,0xad9173)
      rod([a,2.205,-.087],[a,2.205,1.493],.016,.016,timber,'base',6)
      rod([a,1.956,1.49],[a,2.206,1.19],.012,.012,0x5b4f42,'base',5)
      AO(a,.185,1.484,.28,.33,true)
    }
    for(const z of [.312,1.489]){
      rod([x-1.58,2.231,z],[x+1.58,2.231,z],.023,.023,cane,'base',9)
      for(const side of [-1,1])rod([x+1.489*side,2.231,z],[x+1.554*side,2.231,z],.03,.03,timber,'base',8)
    }
    // Hand-painted boards hang from the front crossbar. Short strings of
    // stitched pennants bridge the gap between board and corner stanchions.
    label(x,2.169,1.595,1.011,k)
    for(const side of [-1,1]){
      box(x+side*.412,2.243,1.532,.022,.074,.075,timber)
      rod([x+side*.412,2.256,1.569],[x+side*.412,2.256,1.601],.007,.007,cane,'base',6)
      const point=t=>[x+side*(.442+t*1.088),2.273-.026*t-.102*sin(t*PI),1.541+.012*t]
      sweep([0,.24,.5,.76,1].map(point),.005,string,'base',4,9)
      for(let i=0;i<5;i++){
        const start=.054+i*.187,drop=.176+random()*.062
        put(patch(4,3,(u,v)=>{
          const [a,b,d]=point(start+u*.152)
          return [a,b-v*(drop-.064*Math.abs(u*2-1)),d+.011*sin(u*tau)+.021*v*sin(i)]
        },(u,v)=>pattern([1,3,2,4,0][(k*3+i)%5],u,v*.4)),0xffffff,'ikat')
      }
    }
    // Table edge, carved battens and dark finger joints.
    for(const s of [-1,1]){
      for(const o of [.875,1.369])box(x+s*1.442,.557,o,.057,.702,.048,timber)
      box(x+s*1.432,.883,1.365,.091,.057,.065,cane)
    }
    box(x,.924,1.409,3.043,.057,.024,0x935436)
    box(x,.943,1.421,3.038,.009,.007,0xd59d59)
    box(x,.904,1.413,3.038,.009,.019,0x3e211b)
    for(let j=0;j<6;j++){
      walnut((u,v)=>[x+(u-.5)*3.041,.955,.316+(j+v)*.181],j+1,
        shade(0xbba397,.73+random()*.24))
    }
    walnut((u,v)=>[x+(u-.5)*3.042,.952-v*.055,1.422],2,0xc4a790)
    for(let i=-1;i<=1;i++)AO(x+i,.885,1.341,1.66,.301)
  }

  frame(hats,0)
  frame(cloth,1)
  // The dowels, tension straps, hanging hats and their shadows sit against
  // dark walnut slats. The lowest board is shaded by the merchandise.
  for(let j=0;j<6;j++){
    walnut((u,v)=>[hats+(u-.5)*2.867,2.21-(j+v)*.218,.234],j,
      (_,i)=>shade(0xaf8d73,.48+.31*sin((i%13/12)*PI)-.18*(j/5)**2),12)
  }
  for(const s of [-1,1])box(hats+s*1.429,1.594,.263,.048,1.236,.046,timber)
  for(const h of [1.282,2.17]){
    box(hats,h,.268,2.91,.048,.065,timber)
    box(hats,h+.018,.301,2.921,.009,.008,cane)
  }
  const straw=[0xfff3db,0xf8ce89,0xffe7b7,0xe1ac6c,0xfff0cd]
  const bands=[0x25212a,0x772827,0x1a3149,0x492c24,0x254d4a]
  for(let i=0;i<5;i++){
    const a=hats+(i-2)*.181*width
    const x=hats+(i-2)*.537,y=[1.673,1.832,1.606,1.794,1.669][i]
    const size=[.81,.93,.95,.87,.83][i],h=y+.19
    for(const s of [-1,1])strap([x+s*.035,2.215,.321],[x+s*.075,h,.37],.009,string)
    rod([x,2.167,.266],[x,2.167,.344],.013,.012,0xc59c56,'base',6)
    AO(x+.053,y-.051,.249,1.07,.978)
    AO(x+.018,y-.014,.248,.735,.699)
    hat(x,y,.392,straw[(6-i)%5],bands[(i+2)%5],i+5,size,1.53+.07*sin(i),.14*cos(i),.46*sin(i*5))
    AO(a+.04,.957,.949,1.05,.964,true)
    AO(a,.957,.936,.812,.832,true)
    hat(a,.951,.926,straw[i],bands[i],i)
  }
  label(hats,.83,1.405,.719,2)

  // Macramé lattice: groups of warp threads are shared between neighbouring
  // knots, then gathered into uneven tassels below the last row.
  function fringe(edge,style,n,len){
    const tone=dyes[style][0]
    const thread=shade(tone,1.42)
    for(let i=0;i<n;i++){
      const a=edge(i/n),b=edge((i+1)/n),m=edge((i+.5)/n)
      const knot=[m[0],m[1]-len*.39,m[2]+.008]
      const end=[m[0]+.011*(random()-.5),m[1]-len*(.87+random()*.17),m[2]+.025*random()]
      const p=[a[0],a[1]-.029,a[2]+.009]
      const q=[b[0],b[1]-.029,b[2]+.009]
      strap(a,q,.0038,thread);strap(b,p,.0044,thread)
      strap(p,knot,.0047,thread);strap(q,knot,.0039,thread)
      const dye=i%5===1&&style===7?dyes[style][1]:tone
      put(patch(1,2,(u,v)=>{
        const r=v<.25?.011:v<.75?.008:.018
        return [knot[0]*(1-v)+end[0]*v+(u-.5)*r,knot[1]*(1-v)+end[1]*v,knot[2]*(1-v)+end[2]*v]
      }),(_,j)=>shade(dye,[.89,1.52,.99,1.46,.72,1.13][j]))
      strap(knot,[end[0]-.012,end[1]-.004,end[2]-.005],.0034,thread)
      strap(knot,[end[0]+.008,end[1]-.01,end[2]+.002],.0027,thread)
    }
  }
  function shawl(x,y,z,w,h,style,phase){
    const waves=(u,v)=>taut(u,v)+.31*sin(u*35+.61*v+phase)
    function taut(u,v){return sin(20.5*u+v*.73+phase)+.64*sin(10.6*u-v*.5)}
    function point(u,v){
      return [x+(u-.5)*w*(1-.06*sin(v*2.1))+.011*v*sin(v*6+phase),
        y-h*v+.012*cos(u*8+phase)*v-.009*sin(u*PI)*v,
        z+(.011+.023*v)*waves(u,v)-.018*sin(PI*v)]
    }
    put(patch(26,9,point,(u,v)=>pattern(style,u,v)),(_,i)=>{
      const u=i%27/26,v=Math.floor(i/27)/9
      return shade(0xffffff,.91+.19*waves(u,v)-.25*v+.084*sin(u*42))
    },'ikat')
    // Doubled hem wrapped around the rail.
    put(patch(18,5,(u,v)=>{
      const [a,b,d]=point(u,0)
      return [a,b+.043*sin(PI*v),d-.045*(1-cos(PI*v))]
    },(u,v)=>pattern(style,u,v*.098)),0xece3d5,'ikat')
    fringe(u=>point(u,1),style,17,.157)
  }
  for(let i=0;i<5;i++){
    const x=cloth+(i-2)*.567
    const size=[.481,.553,.546,.523,.517][i]
    const h=[.878,.719,1.052,.779,.907][i]
    shawl(x,2.231,.362,size,h,[4,5,0,3,2][i],i*23)
  }

  // A runner drapes first across the stock, then down over the lip of the
  // table. Its wave amplitude grows as the fabric loses its support.
  function runner(x,w,style,top,drop,phase){
    const rise=top-.954
    const rows=rise>.06?
      [[.635,top+.018],[1.219,top+.016],[1.246,top+.014],[1.269,top-.009],
       [1.267,top-rise*.69],[1.283,.98],[1.311,.968],[1.396,.966]]:
      [[1.265,.959],[1.407,.959]]
    rows.push([1.429,.955],[1.435,.938],[1.437,.897],[1.433,.887-drop*.29],
      [1.429,.903-drop*.62],[1.448,.901-drop])
    const uvs=[0]
    for(let i=1;i<rows.length;i++)
      uvs[i]=uvs[i-1]+Math.hypot(rows[i][0]-rows[i-1][0],rows[i][1]-rows[i-1][1])
    const m=rows.length-1
    function point(u,v,i,j){
      const [z,y]=rows[j],f=Math.max(0,(.954-y)/drop)
      return [x+(u-.5)*w+.011*sin(f*4+phase)*f,
        y+f*(.012*sin(u*7+phase)+.005*sin(u*28)),
        z+(.002+.015*f)*(sin(u*20+phase+v*.9)+.56*cos(u*31))]
    }
    put(patch(19,m,point,(u,v,i,j)=>pattern(style,u,uvs[j]/uvs[m])),
      (_,i)=>{
        const u=i%20/19,j=Math.floor(i/20)
        return shade(0xffffff,(.88+.138*sin(u*20+phase+j/m*.9))*(j===m-1?.87:1))
      },'ikat')
    fringe(u=>point(u,1,0,m),style,16,.118)
  }
  for(let i=0;i<5;i++){
    const x=cloth+(i-2)*.168*width
    const top=[1.143,1.143,1.143,1.208,1.078][i]
    const layers=[4,4,4,5,3][i]
    const fold=(top-.953)/layers
    for(let k=0;k<layers;k++){
      const style=[0,1,5,2,4,3,6][(i*3+k)%7]
      const y=.953+k*fold
      const u0=x+.005*sin(i*18+k)
      const rx=.247+.004*sin(k*7+i),front=1.241+.005*cos(k*8+i)
      const roll=(u,v)=>[
        u0+(u-.5)*rx*2,
        y+fold*v+.0025*sin(u*9+k*3),
        front+.012*sin(v*PI)+.003*sin(u*9+i*2)
      ]
      put(patch(6,4,roll,(u,v)=>pattern(style,u,.1+.068*v)),
        (_,j)=>shade(0xffffff,[.33,.76,.96,.98,.59][Math.floor(j/7)]),'ikat')
      for(const s of [-1,1]){
        put(patch(3,3,(u,v)=>{
          const [a,b,d]=roll(s===1?1:0,v)
          return [a+s*.004*sin(v*PI),b,d-(d-.558)*u]
        },(u,v)=>pattern(style,u,.427+.113*v)),
          (_,j)=>shade(0xffffff,[.44,.85,.78,.51][Math.floor(j/4)]),'ikat')
      }
      if(k===layers-1){
        put(patch(6,5,(u,v)=>{
          const [a,b,d]=roll(u,1)
          return [a,b+.006+.003*sin(u*12+v),d-(d-.554)*v]
        },(u,v)=>pattern(style,u,.168+v*.83)),0xe5d7c8,'ikat')
      }
    }
    AO(x,.957,.935,.897,1.143,true)
    if(i%2===0)runner(x,i===2?.449:.472,[0,0,1,0,5][i],top,[.327,0,.493,0,.408][i],i)
  }
  for(const side of [-1,1])runner(hats+side*.916,.451,side===1?4:2,.954,.411,side)
  label(cloth+.55,.818,1.408,.494,3)

  // Hand-coiled baskets with rolled rims and handles bound to opposite sides.
  function basket(x,y,z,r,h,co,kind){
    const profile=[[.62,.01,.55],[.69,.034,.71],[.75,.068,.78],[.903,.31,1],
      [.98,.615,1],[1,.806,1],[.984,.899,.8],[1.018,.935,1.2],[1.01,.977,1.21],
      [.991,1,1.12],[.915,1,.85],[.89,.966,.76],[.885,.921,.74],[.87,.73,.46],[.001,.66,.24]]
    const loop=(a,rad,v)=>[x+r*rad*cos(a),y+v*h,z+r*.912*rad*sin(a)]
    put(patch(24,profile.length-1,(u,v,i,j)=>loop(-u*tau,...profile[j]),
      (u,v,i,j)=>[u*6,profile[j][1]*2.3]),(_,i)=>{
        const j=Math.floor(i/25)
        return shade(j===6||j===2?0x7a4223:co,profile[j][2])
      },'fibre')
    for(let j=0;j<2;j++){
      put(patch(40,2,(u,v)=>{
        const wave=(1+cos(u*tau*10))*.043
        const row=(j?.673:.428)+wave+v*.039
        const radius=j?.98+.02*(row-.615)/.191:.903+.077*(row-.31)/.305
        return loop(-u*tau,radius+.012,row)
      },(u,v)=>[u*6,v*.12]),kind===0?0x9a3423:0x283844,'fibre')
    }
    for(const s of [-1,1]){
      const pts=[]
      for(let i=0;i<7;i++){
        const a=PI*i/6
        pts.push([x+.53*r*cos(a),y+.932*h+.672*r*sin(a),z+s*r*(.743+.048*sin(a))])
      }
      sweep(pts,.011,0x8c552d,'base',5,12)
    }
    AO(x,y+.003,z,3.27*r,3.27*r,true)
    if(kind===0){
      // Cut bundles of straw, bound with cochineal-dyed cord.
      for(const j of [-1,0,1]){
        const a=x+j*.096,d=z+.051*sin(j+2),tilt=j*.32
        const bot=y+h*.72,H=.45+random()*.23
        for(let n=0;n<23;n++){
          const dx=.076*(random()-.5),dz=.078*(random()-.5)
          const bend=.129*(random()-.5),L=H-.111*random(),fan=.14*(random()-.5)
          put(patch(1,3,(u,v)=>[a+dx+tilt*v*L+(u-.5)*(.008-.005*v**3)+bend*v**4,
            bot+L*v,d+dz*(1+.45*v)+fan*v**3]),
            shade(n%3===0?0xdfbf7d:0xffdb93,.48+.52*random()))
        }
        rod([a+.18*tilt,bot+.18,d],[a+.214*tilt,bot+.214,d],.054,.056,0x832631,'base',9)
        for(const dy of [.182,.209])
          rod([a+dy*tilt,bot+dy,d],[a+(dy+.004)*tilt,bot+dy+.004,d],.056,.057,0xfaad55,'base',8)
      }
    }else{
      for(let i=0;i<7;i++){
        const a=i*tau/6,R=i===6?0:r*.482
        const u=x+R*sin(a),v=z+R*cos(a),b=y+1.008*h+(i===6?.084:.018*sin(i))
        const body=new T.SphereGeometry(.084,10,6)
        body.scale(1,.993,1.078).rotateZ(a).translate(u,b,v)
        const tex=body.getAttribute('uv')
        for(let j=0;j<tex.count;j++)tex.setXY(j,tex.getX(j)*2,tex.getY(j)*1.9)
        put(body,dyes[[0,3,2,1,5,6,4][i]][0],'fibre')
      }
    }
  }
  basket(hats-1.206,.183,1.667,.242,.357,0xdf9d61,0)
  basket(cloth-1.228,.183,1.687,.232,.264,0xd3954d,1)

  // A market bag hangs by two plaited handles between the two canopies.
  // Follow the flared body with a strip of indigo weave and a short tassel.
  function shoulderBag(x){
    const z=1.663
    box(x,1.902,1.533,.393,.064,.045,timber)
    rod([x,1.902,1.531],[x,1.902,1.695],.017,.017,cane,'base',8)
    rod([x,1.902,1.684],[x,1.902,1.711],.026,.027,timber,'base',8)
    const body=(u,r,h)=>{
      const a=tau*(u-.5),s=sin(a),c=cos(a)
      return [x+.189*r*s-.015*(1-h),1.101+.337*h-.025*c*c*h**3,z+.09*r*c+.004*sin(4*a)]
    }
    const rings=[[.004,.019,.43],[.67,.026,.59],[.746,.065,.91],[.789,.185,.96],
      [.936,.55,1],[.982,.86,.89],[1,.974,1],[.978,1,1.24],[.921,1,.95],
      [.894,.956,.7],[.872,.76,.34],[.004,.618,.23]]
    put(patch(20,rings.length-1,(u,v,i,j)=>body(u,...rings[j]),
      (u,v,i,j)=>[5*u,2.25*rings[j][1]]),(_,i)=>{
        const j=Math.floor(i/21)
        return shade(j===6||j===8?0x62241c:0xf0b975,rings[j][2])
      },'fibre')
    for(const start of [.25,.75]){
      put(patch(10,2,(u,v)=>{
        const h=.32+.21*v
        return body(start+u*.5,.805+.147*(h-.185)/.365,h)
      },(u,v)=>pattern(0,u,.19+v*.176)),0xffffff,'ikat')
    }
    for(const side of [-1,1]){
      const a=z+.069*side
      const mid=z+.008*side
      sweep([[x-.105,1.385,a],[x-.071,1.65,a],[x-.03,1.88,mid],[x,1.923,mid],
        [x+.03,1.88,mid],[x+.071,1.65,a],[x+.105,1.385,a]],.009,
        side===1?0xcb8343:0x9d632e,'base',5,12)
    }
    strap([x-.105,1.445,z+.081],[x-.072,1.342,z+.105],.005,timber)
    for(let j=0;j<2;j++){
      const p=[x-.072,1.327+j*.017,z+.107]
      rod(p,[p[0],p[1]+.016,p[2]],.009,.009,j?0xe0a240:0x223645,'base',6)
    }
    for(let i=-4;i<=4;i++)strap([x-.072,1.33,z+.107],
      [x-.075+i*.005,1.254+.011*random(),z+.1+.015*random()],.0056,
      i%2?0xac1d2b:0xd94934)
  }
  shoulderBag((hats+cloth)/2)
  finish()
}

export function marketDetail(scene){
  let display
  return p=>{
    const visible=!!p.inspection&&!!p.exterior&&(p.y??2)<10&&Math.hypot(p.x+71,p.d-78)<(p.walk?30:12)
    if(visible&&!display){
      display=new T.Group()
      display.name='Cuenca · paja toquilla y paños de Gualaceo'
      display.position.set(-78.75,0,-72.13)
      display.rotation.y=Math.atan2(33.72,1.43)
      fitMarket(display)
      scene.add(display)
    }
    if(display)display.visible=visible
  }
}
