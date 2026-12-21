// Elevations and ornament are modeled here. The footprint vertices and building tags
// in mapped.json are derived from OpenStreetMap contributors under the ODbL.
import * as T from 'three'
import {facades, tiles, balcony, Batch, historicAtlas, bellRail, mosaic, limewash} from './city.js'
import relations from './relations.json' with {type:'json'}
import mapped from './mapped.json' with {type:'json'}

const PI=Math.PI, white=0xfafafb, stone=0xe4e2dc, warm=0xdddcd6, trim=0xfffdfa,
  shadow=0xbdb9b1, black=0x1f262a, blue=0x597f88, dark=0x172832, iron=0x303133
const uv=[0,0,1,0,1,1,0,1]
const tint=(c,a)=>new T.Color(c).multiplyScalar(a)
function paint(w,h,fn){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  fn(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=2
  return map
}
function gardenMap(r){
  return paint(512,256,c=>{
    // Shrubs use crossed, alpha-tested layers, including openings between
    // the leaf clusters. The opaque half carries the basin reflection.
    for(let k=0;k<160;k++){
      const t=r()*2*PI,rad=102*Math.sqrt(r()),x=128+Math.sin(t)*rad,y=128+Math.cos(t)*rad
      const v=Math.floor(18+r()*17+14*(1-y/256))
      for(let i=0;i<19;i++){
        const u=x+r()*26-13,a=y+16*r()-8
        c.beginPath();c.ellipse(u,a,5+3*r(),2+3*r(),PI*r(),0,2*PI)
        c.fillStyle='hsl('+(69+r()*34)+',37%,'+(v+9*r())+'%)';c.fill()
        c.fillStyle='#e4f69242';c.fillRect(u,a-4,2.1,.9)
      }
    }
    const g=c.createRadialGradient(384,128,8,384,128,128)
    g.addColorStop(0,'#28483c');g.addColorStop(.43,'#67918d')
    g.addColorStop(.82,'#73a1a0');g.addColorStop(1,'#295652')
    c.fillStyle=g;c.fillRect(256,0,256,256)
    for(let i=0;i<610;i++){
      const u=r()*PI*2
      c.beginPath();c.arc(384,128,r()*123,u,u+.065+r()*.44)
      c.strokeStyle=r()<.6?'#152e351b':'#bfedeb4d';c.lineWidth=.3+2*r();c.stroke()
    }
    for(let i=0;i<8;i++){
      const x=384+77*Math.sin(i*PI/4),y=128+77*Math.cos(i*PI/4)
      for(let j=2;j<25;j+=4){
        c.beginPath();c.arc(x,y,j,0,2*PI)
        c.strokeStyle=j<16?'#dbfbf893':'#81bfba51';c.lineWidth=1.2;c.stroke()
      }
    }
  })
}
function fence(){
  return paint(512,320,c=>{
    c.fillStyle=c.strokeStyle='#383331'
    for(const y of [46,75,263,290])c.fillRect(0,y,512,5)
    c.lineWidth=4
    for(let i=0;i<=512;i+=32){
      c.fillRect(i-2,36,4,264)
      c.beginPath()
      c.moveTo(i-7,32);c.lineTo(i,14);c.lineTo(i+7,32);c.lineTo(i,41);c.fill()
      for(const y of [46,262]){
        c.beginPath()
        c.moveTo(i,y);c.lineTo(i+32,y+30);c.moveTo(i,y+30);c.lineTo(i+32,y);c.stroke()
      }
      c.beginPath(); c.arc(i+16,92,15,0,PI*2); c.stroke()
    }
    c.fillRect(0,2,9,316)
    c.fillRect(504,2,8,316)
  })
}
function tile(i,j) {
  const u=(i%8)*.125,v=.875-(j+4*(i>>3))*.125
  const a=u+.0013,c=v+.0013,d=u+.1237,e=v+.1237
  return [a,c,d,c,d,e,a,e]
}

export function surrounds(scene) {
  let seed=755513
  function r(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const pick=a=>a[Math.floor(r()*a.length)]
  const group=new T.Group()
  group.name='Parque Calderón · fachadas y Catedral Vieja'
  scene.add(group)
  const wallTexture=facades(r)
  const {map:atlas,cells}=historicAtlas(r)
  const decorativeLime=limewash(r)
  const material=(map=null,opts={})=>new T.MeshLambertMaterial({map,vertexColors:true,...opts})
  const mats={
    plain:material(), wall:material(wallTexture),tile:material(tiles(r),{side:T.DoubleSide}),
    rail:material(balcony(r),{alphaTest:.44,side:T.DoubleSide}),
    fence:material(fence(),{alphaTest:.39,side:T.DoubleSide}),
    iron:material(null,{side:T.DoubleSide}),
    dome:material(mosaic(r)),plaster:material(decorativeLime),
    scroll:material(bellRail(),{alphaTest:.27,side:T.DoubleSide}),
    ornament:material(atlas,{side:T.DoubleSide}),
    garden:material(gardenMap(r),{alphaTest:.41,side:T.DoubleSide}),
    bronze: new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x423921,side:T.DoubleSide})
  }
  const makeBatches=()=>Object.fromEntries(Object.entries(mats).map(([name,mat])=>[name,new Batch(mat)]))
  let b=makeBatches()
  function flush(label){
    for(const [key,batch] of Object.entries(b)){
      if(!batch.xyz.length)continue
      batch.add(group)
      group.children.at(-1).name=label+' · '+key
    }
    b=makeBatches()
  }

  // Each facade has an orthonormal local frame. Positive z faces into the street.
  function frame(x,z,dx=1,dz=0) {
    const v=(u,y,o=0)=>[x+dx*u-dz*o,y,z+dz*u+dx*o]
    function panel(x0,y0,x1,y1,o,c,surf=b.plain,tex=null,shade=[.86,.86,1,1]){
      surf.face([v(x0,y0,o),v(x1,y0,o),v(x1,y1,o),v(x0,y1,o)],c,tex,shade)
    }
    function block(cx,y,cz,w,h,d,col){
      const rect=(cy)=>[v(cx-w*.5,cy,cz+d*.5),v(cx+w*.5,cy,cz+d*.5),v(cx+w*.5,cy,cz-d*.5),v(cx-w*.5,cy,cz-d*.5)]
      const a=rect(y),m=rect(y+h)
      for(let k=0;k<4;k++){
        const j=(k+1)%4
        b.plain.face([a[k],a[j],m[j],m[k]],col,null,col===white?[.995,.995,1,1]:[.82,.82,1,1])
      }
      b.plain.face(m,col)
      b.plain.face(a.reverse(),tint(col,.7))
    }
    function drum(cx,y,z,a,d,h,col,n=10){
      for(let k=0;k<n;k++){
        const pt=(j,rad,e)=>v(cx+rad*Math.sin(j*2*PI/n),e,z+rad*Math.cos(j*2*PI/n))
        if(!d)b.plain.face([pt(k,a,y),pt(k+1,a,y),pt(k,0,y+h)],col,null,[.81,.81,1])
        else b.plain.face([pt(k,a,y),pt(k+1,a,y),pt(k+1,d,y+h),pt(k,d,y+h)],col,null,[.81,.81,1,1])
        if(d)b.plain.face([pt(k,d,y+h),pt(k+1,d,y+h),pt(k,0,y+h)],col)
      }
    }
    function bevel(x,y,z,ri,ro,h,c,angle=PI,n=16) {
      const p=(a,r,z)=>v(x+Math.cos(a)*r,y+Math.sin(a)*r,z)
      for(let i=0;i<n;i++) {
        const a=angle*i/n, q=angle*(i+1)/n
        if(!ri)b.plain.face([p(a,0,z),p(a,ro,z),p(q,ro,z)],c)
        else b.plain.face([p(a,ri,z),p(a,ro,z),p(q,ro,z),p(q,ri,z)],c)
        if(h>0){
          if(ri)b.plain.face([p(a,ri,z-h),p(a,ri,z),p(q,ri,z),p(q,ri,z-h)],tint(c,.74))
          b.plain.face([p(a,ro,z),p(a,ro,z-h),p(q,ro,z-h),p(q,ro,z)],c)
        }
      }
    }
    function decorate(x0,y0,x1,y1,o,name,color=0xffffff,shade=[.9,.9,1,1]){
      panel(x0,y0,x1,y1,o,color,b.ornament,cells[name],shade)
    }
    function plaster(x0,y0,x1,y1,o=0,col=white,a=.8,d=.994){
      const u=(x1-x0)/3.79,t=(y1-y0)/3.79
      panel(x0,y0,x1,y1,o,col,b.plaster,[0,0,u,0,u,t,0,t],[a,a,d,d])
    }
    function cove(x0,x1,y,o,h,col=white){
      decorate(x0,y-h,x1,y,o,'soffit',col,[.957,.957,1,1])
    }
    // Fill a segment down to the curve with a through-cut soffit. The inside
    // returns are visible through two opposite faces of the open belfry.
    function topSeal(x,cy,r,top,z,depth,col=white,n=14){
      for(let k=0;k<n;k++){
        const p=i=>[x-r*Math.cos(PI*i/n),cy+r*Math.sin(PI*i/n)]
        const [u,h]=p(k),[w,l]=p(k+1)
        const face=(d)=>[v(u,h,d),v(w,l,d),v(w,top,d),v(u,top,d)]
        b.iron.face(face(z),col)
        if(depth){
          const a=face(z-depth)
          b.iron.face(a,tint(col,.63))
          b.iron.face([v(u,h,z),a[0],a[1],v(w,l,z)],col,null,[.72,.38,.38,.72])
        }
      }
    }
    function archRim(x,y,r,z,w,d,col=trim,n=16){
      bevel(x,y,z,r,r+w,d,col,PI,n)
    }
    function rail(start,end,y,h,z){
      const n=Math.max(1,Math.round((end-start)/2.23))
      panel(start,y,end,y+h,z,0xd8c8bb,b.scroll,[0,0,n,0,n,1,0,1])
      for(let j of [0,1])block((start+end)*.5,y+j*h-.027,z,end-start,.054,.062,iron)
    }
    // A hollow street arcade with deep reveals. Each bay includes its left
    // support; the final one closes the colonnade with the right pilaster.
    function arcade(x,base,w,top,z,depth,last=false,col=white,rad=w*.391){
      const cy=top-rad-.48,l=w*.5-rad
      topSeal(x,cy,rad,top,z,depth,col,12)
      archRim(x,cy,rad,z+.054,.08,.067,stone,12)
      for(let s of [-1,1]){
        const u=x+s*w*.5
        if(s===1&&!last)break
        block(u,base,z-depth*.5,l*2,cy-base+.027,depth,col)
        block(u,base,z-depth*.5,l*2+.045,.396,depth+.066,0xa19b90)
        block(u,cy-.178,z-depth*.5,l*2+.15,.12,depth+.137,shadow)
        block(u,cy-.063,z-depth*.5,l*2+.23,.098,depth+.239,trim)
        block(u,cy+.012,z-.178,l*2,top-cy-.011,.348,col)
      }
    }
    function quoin(u,base,z,w,h,cycles){
      block(u,base,z,w,h,.21,stone)
      const n=cycles||Math.ceil(h/.524)
      for(let j=0;j<n;j++)block(u,base+j*h/n,z+.111,w,h/n-.033,.066,white)
    }
    function arch(cx,base,rad,cy,offset=0,fill=dark,door=false){
      // Intrados of the sash and shadows at each nested reveal.
      const blind=fill===0xe3dacb
      const wood=0x69422d,tone=blind?0xc8c5bb:door?wood:fill
      panel(cx-rad,base,cx+rad,cy,offset+.017,tone,b.plain,null,[.86,.86,.54,.54])
      bevel(cx,cy,offset+.017,0,rad,0,tint(tone,.69))
      if(!blind){
        const tex=cells[door?'door':'glass'+Math.floor(r()*4)]
        const H=cy+rad-base
        const quad=(pts)=>b.ornament.face(pts.map(([x,y])=>v(x,y,offset+.029)),0xffffff,pts.flatMap(([x,y])=>[
          tex[0]+(x-cx+rad)*(tex[2]-tex[0])/(2*rad),tex[1]+(y-base)*(tex[5]-tex[1])/H
        ]))
        quad([[cx-rad,base],[cx+rad,base],[cx+rad,cy],[cx-rad,cy]])
        const m=i=>[cx+Math.cos(i*PI/18)*rad,cy+Math.sin(i*PI/18)*rad]
        for(let k=0;k<18;k++)quad([[cx,cy],m(k),m(k+1)])
      }
      // A deep ashlar reveal, then three stepped mouldings.
      for(const [dr,w,h,col] of [[0,.044,.152,shadow],[.044,.062,.204,white],[.106,.078,.164,warm],[.184,.077,.231,trim]]){
        bevel(cx,cy,offset+h,rad+dr,rad+dr+w,h-.018,col,PI,18)
        for(let s of [-1,1])block(cx+s*(rad+dr+w*.5),base-.044,offset+h*.5,w,cy-base+.044,h,col)
      }
      for(const s of [-1,1]){
        block(cx+s*(rad+.105),cy-.086,offset+.144,.35,.103,.264,stone)
        block(cx+s*(rad+.111),cy+.022,offset+.14,.39,.058,.319,trim)
      }
      block(cx,cy+rad+.135,offset+.196,.198,.236,.16,stone)
      block(cx,cy+rad+.353,offset+.206,.239,.044,.234,trim)
      if(!door){
        block(cx,base-.164,offset+.156,2*rad+.57,.169,.313,stone)
        block(cx,base-.044,offset+.157,2*rad+.639,.058,.365,trim)
        if(blind)return
        // Light-blue iron sash and a radiating fanlight.
        for(let k=-1;k<=1;k++){
          const u=k*rad*.5
          block(cx+u,base,offset+.076,k?.037:.054,cy-base,.044,blue)
        }
        const n=Math.ceil((cy-base)/.58)
        for(let i=1;i<=n;i++){
          const y=base+(cy-base)*i/n
          block(cx,y-.019,offset+.075,rad*2,i===n?.089:.039,.049,blue)
        }
        bevel(cx,cy,offset+.095,rad*.45,rad*.51,0,blue,PI,14)
        for(let i=1;i<6;i++){
          const a=i*PI/6,p=(w,l)=>v(cx+l*Math.cos(a)+w*Math.sin(a),cy+l*Math.sin(a)-w*Math.cos(a),offset+.099)
          b.iron.face([p(-.019,rad*.5),p(.019,rad*.5),p(.019,rad),p(-.019,rad)],blue)
        }
      }else{
        block(cx,base,offset+.077,.082,cy-base+rad,.071,0x482519)
        for(let y of [base+(cy+rad-base)/3,base+2*(cy+rad-base)/3])block(cx,y-.044,offset+.069,rad*2,.089,.077,0x573020)
        for(const s of [-1,1]){
          block(cx+s*.169,base+1.09,offset+.079,.064,.492,.074,0x633d28)
          block(cx+s*.169,base+1.18,offset+.125,.044,.27,.045,0xaf8d4a)
          for(let k=0;k<3;k++){
            bevel(cx+s*rad*.5,base+(k+.5)*(cy+rad-base)/3,offset+.076,0,.135,.056,0x392114,PI*2,12)
          }
        }
      }
    }
    function band(cx,y,w,z=0){
      for(const [oy,h,o,c] of [[-.23,.19,.109,shadow],[-.062,.145,.192,stone],[.091,.093,.257,trim],[.187,.106,.361,stone],[.292,.075,.416,trim]])
        block(cx,y+oy,z+o*.5,w,h,o,c)
      const n=Math.ceil(w/.37)
      for(let k=0;k<n;k++)block(cx+(k+.5-n/2)*w/n,y-.175,z+.144,.147,.128,.128,white)
    }
    return {v,panel,block,drum,bevel,arch,band,decorate,plaster,arcade,rail,archRim,topSeal,cove,quoin}
  }
  const F=frame(0,0)
  // Short stacks of turned profiles for bells, finials and gateposts.
  function turned(f,x,y,z,profile,n=12,material=b.plain){
    for(let j=1;j<profile.length;j++){
      const [r0,h0]=profile[j-1],[r1,h1,c]=profile[j]
      const v=(i,r,h)=>f.v(x+r*Math.sin(2*PI*i/n),y+h,z+r*Math.cos(2*PI*i/n))
      for(let i=0;i<n;i++){
        const a=v(i,r0,h0),q=v(i+1,r1,h1)
        if(r0<.0001)material.face([a,q,v(i,r1,h1)],c)
        else if(r1<.0001)material.face([a,v(i+1,r0,h0),q],c)
        else material.face([a,v(i+1,r0,h0),q,v(i,r1,h1)],c,null,[.86,.86,1,1])
      }
    }
  }
  function cupola(f,x,y,z,w,h){
    const m=w>2?40:24,n=w>2?10:7
    for(let i=0;i<m;i++)for(let j=0;j<n;j++){
      const p=(i,j)=>{
        const a=i*PI*2/m,v=j*PI/(2*n),r=w*Math.cos(v)
        return f.v(x+Math.sin(a)*r,y+Math.sin(v)*h,z+Math.cos(a)*r)
      }
      const u=8*i/m,v=j/n
      if(j+1===n)b.dome.face([p(i,j),p(i+1,j),p(i+1,j+1)],0xffffff,[u,v,u+8/m,v,u+4/m,1])
      else b.dome.face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],0xffffff,[u,v,u+8/m,v,u+8/m,v+1/n,u,v+1/n])
    }
  }
  function rosettes(f,x0,x1,y,z,h,color=0xf9f0e3){
    const n=Math.max(1,Math.round((x1-x0)/h))
    for(let i=0;i<n;i++)f.decorate(x0+(x1-x0)*i/n,y,x0+(x1-x0)*(i+1)/n,y+h,z,'rosette',color)
  }
  function sign(f,id,x,y,z,w,h,c=trim){
    f.block(x,y-h*.5,z-.031,w+.046,h+.043,.071,0x6b5d4d)
    f.decorate(x-w*.5,y-h*.5,x+w*.5,y+h*.5,z+.008,'sign'+id,c)
  }
  function roofLine(f,x0,x1,y,z,depth,angleY,color,n=Math.ceil((x1-x0)/.231)){
    const seg=(x1-x0)/n
    for(let i=0;i<n;i++){
      const u=x0+(i+.5)*seg
      const point=(a,offset)=>f.v(u+seg*.465*Math.cos(a),y+seg*.392*Math.sin(a)+offset*angleY,z-depth*offset)
      const hue=tint(color,.63+r()*.54)
      for(let k=0;k<4;k++){
        const a=k*PI/4,d=a+PI/4
        b.iron.face([point(a,0),point(d,0),point(d,1),point(a,1)],hue)
      }
    }
  }
  function gridWindow(f,u,y,w,h,z=0,m=2,n=4,wood=0x5a3524,trimColor=trim){
    f.block(u,y-.076,z+.082,w+.28,h+.175,.173,trimColor)
    f.decorate(u-w*.5,y,u+w*.5,y+h,z+.174,'glass'+Math.floor(4*r()))
    for(let i=0;i<=m;i++)f.block(u-w*.5+w*i/m,y,z+.206,i%m?.033:.062,h,.044,wood)
    for(let i=0;i<=n;i++){
      if(!i||i===n)f.block(u,y+h*i/n-.025,z+.205,w,.083,.049,wood)
      else f.panel(u-w*.5,y+h*i/n-.025,u+w*.5,y+h*i/n+.02,z+.229,wood)
    }
    f.block(u,y-.141,z+.165,w+.403,.128,.386,stone)
    f.block(u,y+h+.06,z+.102,w+.28,.117,.254,trimColor)
    f.cove(u-w*.5,u+w*.5,y+h,z+.179,h*.11,0x525451)
  }
  function cable(f,start,finish,radius,color,curve=0,segments=1,round=5){
    const p=i=>{
      const t=i/segments
      return new T.Vector3(...f.v(...start.map((v,k)=>v+(finish[k]-v)*t-(k===1?curve*4*t*(1-t):0))))
    }
    for(let j=0;j<segments;j++){
      const a=p(j),v=p(j+1),d=v.clone().sub(a).normalize()
      const m=new T.Vector3().crossVectors(d,new T.Vector3(0,Math.abs(d.y)>.88?0:1,Math.abs(d.y)>.88?1:0)).normalize()
      const k=new T.Vector3().crossVectors(d,m)
      const vertex=(u,i)=>{
        let t=i*PI*2/round
        return u.clone().addScaledVector(m,Math.cos(t)*radius).addScaledVector(k,Math.sin(t)*radius).toArray()
      }
      for(let i=0;i<round;i++)b.iron.face([vertex(a,i),vertex(a,i+1),vertex(v,i+1),vertex(v,i)],color)
    }
  }
  function bracketLamp(f,u,y,z=.105){
    f.block(u,y-.36,z,.136,.498,.132,iron)
    cable(f,[u,y-.173,z],[u,y+.483,z+1.38],.034,iron)
    cable(f,[u,y-.269,z],[u,y+.157,z+.624],.019,iron)
    const d=z+1.481
    f.block(u,y+.437,d,.218,.112,.453,0x383d40)
    f.block(u,y+.408,d,.181,.052,.386,0xffefc8)
  }
  function downpipe(f,u,top,d=.13){
    for(const [y,h] of [[.19,top-.147],[.115,.264],[top-.15,.271]])f.drum(u,y,d,h>.3?.061:.084,h>.3?.061:.084,h,0x685e57,7)
    for(let y=.601;y<top;y+=2.47)f.block(u,y,d,.187,.078,.175,0x4f4b45)
    cable(f,[u,.21,d],[u,.106,d+.255],.069,0x594f44)
    cable(f,[u,top-.083,d],[u,top+.33,d+.32],.065,0x78726a)
  }
  function banner(f,u,y,z,front=1,height=2.53,width=1.48,colors=[0xf6c525,0x275698,0xbf3538]){
    f.drum(u,y,z,.037,.025,height+.41,0x524939,6)
    f.drum(u,y+height+.39,z,.059,0,.119,0xc7a362,6)
    const layers=colors.length===3?[0,.5,.75,1]:[0,.5,1]
    for(let i=0;i<10;i++){
      function vert(i,k){
        const t=i/10,drop=layers[k]
        return f.v(u+front*width*t,y+height+.35-.59*width*drop-.15*t+.068*Math.sin(t*6.28+u),z+t*.46+Math.sin(t*10.63+u+.44*drop)*.149)
      }
      for(let j=0;j<colors.length;j++)b.iron.face([vert(i,j),vert(i+1,j),vert(i+1,j+1),vert(i,j+1)],colors[j])
    }
  }

  function surface(points,h,batch,color,scale=4){
    const tris=T.ShapeUtils.triangulateShape(points.map(([x,d])=>new T.Vector2(x,d)),[])
    for(const indices of tris) {
      const pts=indices.map(i=>points[i])
      batch.face(pts.map(([x,d])=>[x,h,-d]),color,batch.material.map?pts.flatMap(([x,d])=>[x/scale,d/scale]):null)
    }
  }
  // Walk the surveyed outline counter-clockwise in map coordinates.
  function outer(q) {
    const pts=q.slice(0,-1)
    if(T.ShapeUtils.isClockWise(pts.map(([x,d])=>new T.Vector2(x,d))))pts.reverse()
    return pts.map(([x,d],i)=>{
      const [nx,nd]=pts[(i+1)%pts.length],w=Math.hypot(nx-x,nd-d)
      return {x,d,w,face:frame(x,-d,(nx-x)/w,(d-nd)/w)}
    })
  }
  // Small workshops along the north side of the park. Each removable canvas
  // canopy is held on a four-post frame, with a table of hats or woven goods.
  function stall(f,x,w,k){
    const base=.182, canvas=pick([0xece6d5,0xffffff,0xe9e1d6,0xf5ece4]),metal=0x686462
    const corners=[[-w/2,-.16],[w/2,-.16],[w/2,1.569],[-w/2,1.569]]
    for(let i=0;i<4;i++){
      const [u,v]=corners[i],[a,c]=corners[(i+1)%4]
      const p=f.v(x+u,2.471,v),q=f.v(x+a,2.471,c)
      b.iron.face([p,q,f.v(x,3.031,.734)],canvas,null,[.81,.89,1])
      b.iron.face([p,q,f.v(x+a,2.317,c),f.v(x+u,2.317,v)],canvas,null,[.86,.86,.66,.66])
      f.block(x+u*.94,base,.71+(v-.71)*.91,.038,2.31,.038,metal)
    }
    const color=pick([0x702b25,0x143650,0x5e2336,0xb36449,0xeee5d6]),oak=0x724933
    f.block(x,base,.848,w-.326,.768,.966,color)
    f.block(x,.908,.859,w-.207,.046,1.089,oak)
    for(const v of [.321,.377,.433,.812])f.panel(x-w*.5+.165,v,x+w*.5-.165,v+.024,1.338,0xd5a769)
    if(k%2===0){
      for(let i=-2;i<=2;i++){
        const u=x+.181*w*i
        const hue=pick([0xe1bd85,0xe7c993,0xe9d4b0,0xfdf3da])
        turned(f,u,.951,.926,[[.298,.035],[.279,0,hue],[.153,.026,hue],[.146,.089,0x332c28],[.118,.191,hue],[0,.187,hue]],9)
      }
    }else for(let i=-2;i<=2;i++){
      const y=.957+.065*Math.floor(r()*4)
      const u=x+.168*w*i
      f.block(u,.952,.892,.468,y-.936,.629,pick([0xe2b256,0x5d802c,0x9d3e46,0x387959]))
      f.block(u,y+.016,.906,.443,.074,.627,pick([0xc6732b,0xae2637,0x356f75,0x5478ab]))
      f.block(u,y+.09,.931,.449,.031,.617,pick([0xddb953,0xe66e42,0x4c2e53,0xd7e4cb]))
    }
  }
  // Recessed gallery shared by the civic buildings on Bolívar and Luis Cordero.
  function vitrine(f,x,y,z,w,h,style){
    f.decorate(x-.5*w,y,x+.5*w,y+h,z,'shop'+style)
    const wood=0x603522
    for(let s of [-1,1])f.block(x+s*w*.5,y,z+.039,.086,h,.101,wood)
    for(let v of [y,y+h*.818,y+h])f.block(x,v-.032,z+.041,w,.098,.121,wood)
    f.block(x,y,z+.041,.065,h,.128,wood)
    f.block(x,y-.056,z+.078,w+.441,.149,.274,0x9e8666)
  }
  function gallery(f,w,n,base,H,style,projection=0,depth=1.985,rate=.385){
    const bay=(w-.602)/n, v=f.v, z=projection
    f.block(w*.5,base-.133,z-depth*.5,w,.133,depth+.312,shadow)
    f.block(w*.5,base+H-.205,z-depth*.5,w,.211,depth+.034,0xb6a588)
    f.block(.041,base,z-depth*.5,.118,H,depth,0xac9789)
    f.block(w-.041,base,z-depth*.5,.118,H,depth,0xb59f8f)
    for(let i=0;i<n;i++){
      const a=.301+i*bay, x=a+bay*.5
      f.arcade(x,base,bay,base+H,z,Math.min(depth*.61,.86),i===n-1,white,bay*rate)
      f.panel(a,base,a+bay,base+H,z-depth,0x7e756a,b.wall,tile(style,base>.3?0:2))
      if(base<.3&&projection<.05&&i%3!==1)vitrine(f,x,base+.236,z-depth+.049,bay*.63,H*.697,i%2)
      b.ornament.face([v(a,base+.009,z+.138),v(a+bay,base+.009,z+.138),v(a+bay,base+.009,z-depth),v(a,base+.009,z-depth)],0xdbccc1,cells.paving,[.76,.76,.24,.24])
    }
  }
  function governor(f,w,h){
    const oak=0x583521
    gallery(f,w,4,.165,5.631,3,.096,2.61,.411)
    gallery(f,w,9,5.88,h-5.891,1,.794,2.948,.429)
    f.block(w*.5,5.834,1.779,w+.359,1.612,.224,white)
    f.block(w*.5,5.772,.899,w+.35,.197,2.124,stone)
    f.block(w*.5,7.41,1.798,w+.396,.104,.411,trim)
    f.decorate(w*.5-6.302,6.062,w*.5+6.302,7.237,1.907,'sign5',white)
    for(let i=0;i<=22;i++){
      const u=.128+(w-.256)*i/22
      f.block(u,5.483,.911,.153,.294,2.118,oak)
      f.block(u,h-.39,.866,.166,.259,2.173,oak)
    }
    f.block(w*.5,h-.175,.737,w+.327,.178,2.323,white)
    f.cove(.18,w-.18,h-.158,.802,.521,stone)
    roofLine(f,-.109,w+.107,h-.079,1.939,2.167,.38,0x7c4a34,63)
    for(const s of [-1,1]){
      f.block(w*.5+s*(w*.5-.019),5.885,.929,.177,1.571,1.71,white)
      banner(f,w*.5+s*5.267,7.384,1.713,1,3.677,2.409,s===-1?[0xbc3634,0xf5cc43]:[0xfdfdfc,0xeeeff2])
    }
    banner(f,w*.5,7.388,1.705,1,3.968,2.689)
  }
  function promenade(f,w,h,market){
    const n=Math.max(2,Math.round(w/(market?3.09:3.78)))
    const base=market?5.16:4.771,bay=(w-.602)/n
    gallery(f,w,n,.151,base-.149,market?3:0,.021,2.711)
    f.plaster(0,base,w,h,0,market?0xf7f8fc:0xfff4dd,.78,1.015)
    f.block(w*.5,base-.163,.024,w,.187,.373,stone)
    f.block(w*.5,h-.331,.224,w+.066,.329,.563,market?0x918378:0x795541)
    f.block(w*.5,h-.197,.291,w+.215,.168,.736,trim)
    f.cove(0,w,h-.313,.007,.854,stone)
    f.block(w*.5,h-.806,.065,w,.085,.164,stone)
    for(let i=0;i<n;i++){
      const u=.301+bay*(i+.5)
      gridWindow(f,u,base+.44,bay*.462,h-base-1.603,0,2,3,market?0x49302a:0x4a4b40,market?stone:0xd4c5aa)
      if(!market||i===1||i===2||i===6){
        const z=market?.594:.887,a=u-bay*.39,c=u+bay*.39
        f.block(u,base+.157,z*.456,c-a+.15,.159,z+.124,stone)
        f.panel(a,base+.316,c,base+1.474,z,white,b.rail,uv)
        for(const p of [a,c]){
          b.rail.face([f.v(p,base+.316),f.v(p,base+.316,z),f.v(p,base+1.474,z),f.v(p,base+1.474)],white,uv)
          f.block(p,base-.082,z*.36,.131,.256,z*.767,0x986c4e)
        }
      }else f.rail(u-bay*.297,u+bay*.297,base+.374,.823,.421)
      if(!market){
        for(let s of [-1,1]){
          const x=u+s*bay*.324
          f.block(x,base+.427,.082,.21*bay,h-base-1.556,.178,0x577269)
          for(let l=0;l<15;l++){
            const h0=base+.52+l*(h-base-1.827)/14
            f.panel(x-bay*.092,h0,x+bay*.092,h0+.047,.177,0x313834)
          }
        }
      }
    }
    if(market){
      for(let i=0;i<5;i++)stall(f,.301+bay*[1.31,2.43,5.52,6.647,9.536][i],bay*1.08,i)
      cable(f,[.325,4.822,.287],[w-.167,4.923,.331],.016,0x322b25,.625,11)
    }
    for(const u of [.261,w-.315])downpipe(f,u,h-.371,.284)
  }
  // One low stone frontage between Mansión Matilde and the cathedral.
  function archiveFront(f,w,h){
    const warmStone=0xf7eddb,plinth=0xb5987f,cedar=0x532f20
    const n=4,bay=w/n
    f.plaster(0,.013,w,h,0,warmStone,.64,1.008)
    f.block(w/2,4.555,.047,w,.417,.192,0xe1d4bd)
    f.block(w/2,4.873,.049,w,.129,.361,0xfff8e7)
    f.block(w/2,4.588,.092,w,.088,.189,warmStone)
    f.cove(0,w,4.593,.012,.353,0xe1d4bd)
    for(let i=0;i<n;i++){
      const u=bay*(i+.5),a=i*bay,door=i===1
      f.decorate(a,.082,a+bay,.747,.022,'foot',plinth)
      if(!door){
        f.block(u,.733,.085,bay,.11,.219,0xdcc9aa)
        f.arch(u,1.152,.811,3.149,.048,0x1e2831)
        f.panel(u-.824,1.17,u+.824,2.976,.344,0xe1dfe7,b.fence,uv)
        f.block(u,1.064,.296,1.954,.127,.293,0x95846d)
      }else{
        f.arch(u,.184,1.122,2.889,.071,0x21191a,true)
        f.block(u,.027,.432,2.687,.151,.926,0xb8a48b)
        for(let s of [-1,1])f.block(u+s*1.336,.111,.212,.273,.745,.227,plinth)
      }
      gridWindow(f,u,5.336,1.325,2.857,.016,2,4,cedar,0xf4eee1)
      f.block(u,8.364,.108,1.934,.092,.246,0xd6c7af)
      f.block(u,8.45,.115,2.112,.096,.335,0xfbf0d8)
      f.decorate(u-.292,8.564,u+.292,8.886,.055,'acanthus',warmStone)
      f.block(u,5.014,.318,2.363,.188,.781,0xe2d6bf)
      f.rail(u-1.138,u+1.138,5.199,.971,.65)
      for(let s of [-1,1]){
        f.block(u+s*1.132,5.205,.646,.059,.991,.059,iron)
        f.block(u+s*1.132,6.144,.334,.059,.066,.649,iron)
        f.block(u+s*.821,4.84,.29,.188,.187,.582,plinth)
      }
      if(i)f.block(a,5.05,.037,.201,3.975,.163,0xeee4d1)
    }
    f.band(w/2,h-.358,w)
    f.cove(0,w,h-.597,.018,.419,0xd8c8b0)
    for(const u of [.181,w-.201]){
      f.quoin(u,.142,.076,.362,h-.749)
      downpipe(f,u,h-.382,.274)
    }
    bracketLamp(f,w*.5,5.123,.209)
    cable(f,[.186,4.524,.283],[w-.201,4.507,.273],.022,0x493d33,.192,8)

  }
  function tribunal(f,w,h){
    const sandstone=0xc09f86, marble=0xf3dcc3,bronze=0x6e6356
    const corner=w<10,n=corner?1:Math.round(w/4.6),bay=w/n
    f.plaster(0,.02,w,h,0,sandstone,.61,.91)
    for(const k of [0,1,2]){
      const y=k*h/3,H=h/3
      f.block(w*.5,y+.093,.081,w,.326,.254,marble)
      f.block(w*.5,y+H-.263,.166,w,.153,.416,marble)
      for(let i=0;i<n;i++){
        const x=(i+.5)*bay,width=corner?2.62:1.611
        f.block(x,y+.745,.054,width+.492,H-1.388,.227,marble)
        f.decorate(x-width*.5,y+.928,x+width*.5,y+H-.804,.183,corner&&!k?'door':'glass'+((k+i)%4),0xe3ddd9)
        f.panel(x-.042,y+.928,x+.042,y+H-.8,.202,bronze)
        f.panel(x-width*.5,y+H-1.562,x+width*.5,y+H-1.476,.204,bronze)
        f.block(x,y+H-.591,.115,width+.821,.15,.34,marble)
        if(k===2){
          f.decorate(x-.312,y+H-.757,x+.312,y+H-.261,.294,'acanthus',marble)
          f.rail(x-width*.562,x+width*.562,y+.713,.641,.416)
        }
      }
    }
    for(let i=0;i<=n;i++){
      const x=.323+(w-.646)*i/n
      f.block(x,.02,.123,.635,h,.445,sandstone)
      f.block(x,5,.214,.453,h-5,.424,marble)
      if(corner)f.drum(x+(i?-.991:.991),4.823,.302,.43,.324,h-5.497,marble,9)
      f.block(x,h-.791,.18,.949,.621,.625,marble)
      f.decorate(x-.412,h-.842,x+.412,h-.199,.508,'acanthus',marble)
    }
    f.block(w*.5,h-.11,.142,w+.115,.329,.83,marble)
    f.block(w*.5,h+.216,-.015,w,.728,.436,sandstone)
    if(corner){
      // Segmented zinc dome and oval dormers over the diagonal entry.
      const x=w*.5,z=-5.596,rad=5.632
      f.drum(x,h+.004,z,rad+.221,rad+.217,1.203,marble,22)
      f.drum(x,h+1.204,z,rad+.245,rad+.075,.448,sandstone,22)
      const list=[]
      for(let j=0;j<=7;j++){
        const t=j*PI/14
        list.push([rad*Math.cos(t),Math.sin(t)*4.055,j===1?0x41454a:0x586673])
      }
      turned(f,x,h+1.646,z,list,30)
      for(let i=0;i<15;i++){
        const point=([d,y])=>[x+Math.sin(2*PI*i/15)*d,y+h+1.654,z+Math.cos(2*PI*i/15)*d]
        for(let j=0;j<7;j++)cable(f,point(list[j]),point(list[j+1]),.042,0x343c45)
      }
      f.block(x,h+.848,-.087,5.697,.668,.466,sandstone)
      f.bevel(x,h+2.29,.197,0,.552,0,0x29282c,2*PI,14)
      f.bevel(x,h+2.29,.357,.535,.821,.477,marble,2*PI,14)
      f.block(x,.111,.28,3.233,.393,1.616,sandstone)
      f.block(x,.494,.29,2.882,.431,.916,marble)
    }
  }
  function civic(id,t,q){
    const known={
      '552625880':[3,11.9],  // Gobernación
      '692006720':[11,16.9], '567060344':[15,19.9], // Municipio
      '467059627':[0,14.1], '1081357982':[6,15.47], '1081353732':[0,10],
      '1177257292':[9,15.7], '1431213862':[7,9.76], '1151354066':[3,10.7],
      '1168417904':[8,17], '1168417905':[3,10.5], '1168417906':[4,19.4],
      '1237912904':[14,20.4], '83674680':[1,21]
    }
    const floors=Number(t['building:levels'])||2,[style,h]=known[id]||[pick([0,1,2,3,4,5,6,7,8,9]),Number(t.height)||floors*(3.82+r()*.396)]
    const modern=style>9, H=h/floors, outline=q.slice(0,-1)
    const xs=outline.map(a=>a[0]),ds=outline.map(a=>a[1])
    const mx=(Math.min(...xs)+Math.max(...xs))/2,md=(Math.min(...ds)+Math.max(...ds))/2
    const tone=tint(id==='1177257292'?0xffb7bb:0xfffcf7,.92+r()*.13)
    const roofTint=pick([0xe4c0a1,0xfcddbe,0xfff5ef,0xffd2b0,0xe5aea0,0xeae3e1,0xefd9bc])
    const rise=Math.min(3.2,Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ds)-Math.min(...ds))*.16)
    surface(outline,h,modern?b.plain:b.tile,modern?0xc6bcab:roofTint)
    for(const {face:f,x,d,w} of outer(q)){
      const mid=f.v(w/2,0),outside=f.v(w/2,0,1)
      const front=(outside[0]-mid[0])*(-18-mid[0])+(outside[2]-mid[2])*(-115-mid[2])>0
      const detailed=front&&Math.abs(mid[0])<89&&mid[2]<-61&&mid[2]>-215
      const n=Math.max(1,Math.round(w/(modern?4.2:3.94)))
      if(id==='552625880'&&front&&w>19&&w<20)governor(f,w,h)
      else if(id==='1431213862'&&d<176&&w>12&&w<18)archiveFront(f,w,h)
      else if(id==='1151354066'&&w>33&&w<34)promenade(f,w,h,true)
      else if(id==='1081353732'&&d<173&&x< -39&&(w>24&&w<26||w>7&&w<8))promenade(f,w,h,false)
      else if(id==='1081357982'&&front&&(w>32||w>8&&w<9))tribunal(f,w,h)
      else{
        if(w<2||!front)f.panel(0,0,w,h,0,tone,b.wall,tile(style,3),[.49,.49,.94,.94])
        else for(let j=0;j<floors;j++){
          const bottom=H*j
          const bal=detailed&&!modern&&j===1
          for(let k=0;k<n;k++){
            const a=k*w/n,c=(k+1)*w/n
            const texture=tile(style,!j?2:bal?1:0)
            f.panel(a,bottom,c,bottom+H,0,tone,b.wall,texture,[j?.92:.59,j?.92:.59,.9,.9])
            if(bal){
              const l=a+.11*(c-a),r=c-.11*(c-a),y=bottom+H*.105
              f.block((l+r)/2,y-.185,.39,r-l,.185,.78,stone)
              f.panel(l,y,r,y+1.217,.78,0xffffff,b.rail,uv)
              for(const x of [l,r]) b.rail.face([f.v(x,y),f.v(x,y,.78),f.v(x,y+1.217,.78),f.v(x,y+1.217)],white,uv)
            }
            if(detailed&&j===0&&modern)f.block(a,.02,.123,.263,h-.02,.269,stone)
          }
          if(detailed&&j>0)f.block(w/2,bottom-.16,.092,w,.16,.194,modern?0xc5bbbb:stone)
        }
        f.block(w/2,h-.285,.125,w,.274,.262,modern?0xe8e0d2:0xac7655)
        if(detailed&&id==='692006720'&&w>39){
          f.block(w*.5,3.298,.413,w,.912,1.16,0x413f40)
          sign(f,6,w*.5,3.703,1.028,7.438,.722)
          for(let j=1;j<floors;j++){
            for(let k=0;k<3;k++)f.block(w*.5,H*(j+1)-.55-k*.287,.326,w,.098,.743,0xd5d7d5)
          }
          for(let u of [.238,w-.238])f.block(u,.009,.284,.714,h-.006,.718,0x967653)
        }
        if(id==='1168417904'&&w>9&&w<10){
          f.quoin(.359,.217,.119,.72,h-.669,22)
          f.quoin(w-.359,.217,.119,.72,h-.669,22)
          sign(f,7,w*.5,h-.953,.18,5.211,.537)
          f.block(w*.5,h-.12,.064,w,.583,.512,stone)
          for(let j=0;j<=6;j++)f.block(.371+(w-.742)*j/6,h+.24,.052,.325,.941,.364,trim)
          f.rail(.36,w-.36,h+.46,.611,.074)
        }
        if(detailed&&!modern){
          f.block(w/2,h-.47,.11,w,.179,.221,shadow)
          f.block(w/2,h-.302,.178,w,.139,.34,stone)
        }
      }
      if(!modern){
        const in0=f.v(0,h),in1=f.v(w,h)
        const near=([x,y,z])=>[x*.59+mx*.41,y+rise,z*.59-md*.41]
        const a=near(in0),c=near(in1),v=w/4,s=rise*.91
        b.tile.face([f.v(0,h,.312),f.v(w,h,.312),c,a],roofTint,[0,0,v,0,v*.793,s,v*.207,s],[.8,.8,1.13,1.13])
      }
    }
    if(!modern)surface(outline.map(([x,d])=>[x*.59+mx*.41,d*.59+md*.41]),h+rise,b.tile,roofTint)
    if(modern){
      F.block(mx,h,-md,4.86,1.94,3.66,0xbeb6ad)
      F.block(mx,h+1.94,-md,5.09,.22,3.95,white)
    }
  }
  for(const [id,t,q] of mapped){
    if(!t.building||['1081353723','252683990','1271376411'].includes(id))continue
    civic(id,t,q)
  }
  flush('Fachadas del parque')
  // Seminario San Luis. The long white arcade faces Benigno Malo, with
  // copper-green cupolas on the two end pavilions and a raised central bay.
  function seminaryArcade(f,w,h,side){
    const v=f.v
    f.block(w*.5,.009,-1.26,w,.147,2.73,0xc5ad8d)
    f.block(w*.5,.03,.235,w,.109,.281,0xa39384)
    f.plaster(0,.12,w,5.112,-2.627,0xb19480,.28,.58)
    f.plaster(0,5.072,w,h,0,white,.82,1.02)
    f.block(w*.5,4.929,-1.239,w,.23,2.625,white)
    // The shop doors and the floor of the arcade sit behind the outer arches.
    const n=side?19:15,bay=w/n
    for(let i=0;i<n;i++){
      const a=i*bay,x=a+bay*.5
      f.arcade(x,.127,bay,5.053,.047,1.36,i===n-1,white,bay*.395)
      f.panel(a,.169,a+bay,4.96,-2.59,0x696868,b.wall,tile(i%2?3:4,2))
      b.ornament.face([v(a,.167,.069),v(a+bay,.167,.069),v(a+bay,.167,-2.596),v(a,.167,-2.596)],0xe3d8cd,cells.paving,[.74,.74,.21,.21])
      if(i%4!==1)vitrine(f,x,.285,-2.554,bay*.664,3.527,i%2)
      const windowW=1.015+(i%7===0?.272:0)
      gridWindow(f,x,6.326,windowW,2.538,0,2,4,0x563323)
      f.block(x,5.348,.037,windowW+.43,.656,.111,trim)
      f.plaster(x-windowW*.494,5.47,x+windowW*.494,5.929,.096,0xe2dfd9)
      f.block(x,6.067,.129,windowW+.475,.079,.267,stone)
      f.block(x,9.031,.146,.12,.211,.154,trim)
      f.block(a,5.196,.011,.102,4.366,.165,stone)
      f.block(a,9.593,.084,.146,.381,.209,white)
    }
    f.block(w*.5,4.993,.089,w,.082,.161,shadow)
    f.block(w*.5,5.078,.102,w,.141,.25,white)
    f.block(w*.5,h-1.134,.128,w,.077,.214,stone)
    f.cove(0,w,h-.398,.043,.772,stone)
    rosettes(f,0,w,h-.966,.115,.421)
    f.band(w*.5,h-.353,w)
    for(let i=0;i<16;i++){
      const u=(i+.5)*w/16
      f.rail(u-w/32,u+w/32,h+.018,.627,.213)
      f.block(u-w/32,h,.206,.221,.757,.281,white)
    }
    f.block(w*.5,h+.641,.214,w,.107,.349,trim)
    for(const i of [0,3,6,9,12,15])f.block(i*bay,4.89,.067,.395,5.121,.302,white)
    if(!side)for(let i=0;i<3;i++){
      const u0=2.461+i*(w-4.922)*.5,central=i===1,L=central?5.001:4.396
      const top=h+(central?4.484:3.47)
      f.block(u0,h-.04,-1.936,L,top-h+.04,4.582,white)
      for(let j=0;j<4;j++){
        const a=j*PI*.5,dv=j%2?2.291:L*.5
        const p=v(u0,0,-1.936),t=v(u0+Math.cos(a),0,-1.936+Math.sin(a))
        const G=frame(p[0],p[2],t[0]-p[0],t[2]-p[2]),D=j%2===0?2.291:L*.5
        if(j===2){
          G.panel(-.787,h,.787,top-.948,D+.032,0x62321e,b.ornament,cells.door)
        }else gridWindow(G,0,h+.412,1.023,top-h-1.209,D,2,3)
        G.cove(-dv,dv,top-.302,D+.018,.329)
        G.block(0,top-.391,D+.104,2*dv,.106,.271,stone)
        G.block(0,top-.236,D+.172,2*dv+.184,.204,.386,trim)
        for(let s of [-1,1]){
          G.block(s*(dv-.189),h,D+.081,.287,top-h-.333,.225,white)
          G.block(s*(dv-.189),top-.583,D+.095,.412,.196,.362,stone)
        }
      }
      f.block(u0,top-.049,-1.936,L+.444,.225,4.94,stone)
      const radius=L*.412
      cupola(f,u0,top+.106,-1.936,radius,radius*.762)
      const base=top+radius*.729
      turned(f,u0,base,-1.936,[[.601,0],[.56,.226,trim],[.427,.287,stone],[.412,1.396,white],[.654,1.513,shadow],[.677,1.642,white],[.617,1.726,trim],[.073,2.128,0x456d63],[.044,2.361,iron]],14)
      for(let k=0;k<6;k++){
        const a=k*PI/3
        const p=(s,y)=>v(u0+.43*Math.sin(a)+s*Math.cos(a),base+y,-1.936+.43*Math.cos(a)-s*Math.sin(a))
        b.iron.face([p(-.072,.463),p(.072,.463),p(.072,1.13),p(-.072,1.13)],0x403630)
      }
      if(central){
        const p=(s,h)=>f.v(u0+s,h,.449)
        for(let side of [-1,1]){
          const x=t=>side*L*.523*(1-t),y=t=>top+.226+2.448*t*t+.472*t
          for(let k=0;k<9;k++){
            const a=k/9,d=a+1/9
            b.iron.face([p(x(a),top),p(x(d),top),p(x(d),y(d)),p(x(a),y(a))],white)
            b.iron.face([p(x(a),y(a)),p(x(d),y(d)),p(x(d),y(d)+.094),p(x(a),y(a)+.094)],shadow)
          }
        }
        f.bevel(u0,top+.978,.48,0,.343,0,dark,PI*2,18)
        f.bevel(u0,top+.978,.541,.343,.449,.126,stone,PI*2,18)
        f.block(u0,top+3.001,.437,.067,1.484,.074,iron)
        f.block(u0,top+3.927,.439,.912,.061,.092,iron)
        f.decorate(u0-2.012,h-.971,u0+2.012,h-.506,.394,'sign4')
      }
    }
    for(const u of [2*bay,5*bay,10*bay,13*bay]){
      downpipe(f,u,h-.541,.279)
      bracketLamp(f,u+.271,6.462,.341)
    }
    const pins=[.26,4*bay,9*bay,w-.334]
    for(let i=1;i<pins.length;i++){
      const a=pins[i-1],z=pins[i]
      cable(f,[a,5.325,.398],[z,5.301,.343],.018,0x353636,.296,9,4)
    }
    if(!side)sign(f,8,1.374,5.634,.343,1.783,.323)
  }

  function courtyard(f,w,h){
    const n=Math.max(1,Math.round(w/3.926))
    const bay=w/n
    for(let j=0;j<2;j++){
      const base=j===0?.13:h*.5,top=(j+1)*h*.5
      f.plaster(0,base,w,top,-1.674,0xb1855e,.31,.665)
      for(let i=0;i<n;i++){
        const u=bay*(i+.5)
        f.arcade(u,base,bay,top,0,.634,i===n-1,0xe9d5b2)
        f.panel(bay*i+.209,base+.07,bay*(i+1)-.209,top-.252,-1.652,0x917761,b.wall,tile(0,j?1:2))
        if(!j&&i%3!==0)vitrine(f,u,base+.201,-1.615,bay*.626,3.614,i%2)
        if(j){
          f.block(u,base-.182,-.831,bay,.178,1.882,stone)
          f.panel(u-bay*.5,base,u+bay*.5,base+1.197,.069,0xc2ac9b,b.rail,uv)
        }
      }
    }
    f.block(w*.5,h*.5,.116,w,.212,.253,white)
    f.block(w*.5,h-.411,.124,w,.247,.263,shadow)
    f.block(w*.5,h-.154,.187,w,.208,.429,0x855031)
  }
  // Two courtyard complexes are OSM multipolygon relations, separate from
  // the simple ways in mapped.json. Surveyed vertices use the same projection.
  function cloister(outline,holes,seminary){
    const h=seminary?10.72:9.27
    const poly=q=>q.slice(0,-1).map(([x,d])=>new T.Vector2(x,d))
    const vertices=[outline,...holes].flatMap(q=>q.slice(0,-1))
    for(const tri of T.ShapeUtils.triangulateShape(poly(outline),holes.map(poly))){
      const p=tri.map(i=>vertices[i])
      b.tile.face(p.map(([x,d])=>[x,h,-d]),0xccab90,p.flatMap(([x,d])=>[x/4,d/4]))
    }
    for(const q of [outline,...holes]){
      const inner=q!==outline
      for(const {x,d,w,face} of outer(q)){
        const far=face.v(w,0)
        const f=inner?frame(far[0],far[2],(x-far[0])/w,(-d-far[2])/w):face
        const n=Math.max(1,Math.round(w/3.927))
        const front=seminary&&d>62&&w>40
        if(front){seminaryArcade(f,w,h,w>60);continue}
        if(inner&&seminary){courtyard(f,w,h);continue}
        for(let j=0;j<2;j++)for(let k=0;k<n;k++){
          const a=k*w/n,c=(k+1)*w/n
          const y=j*h/2,top=(j+1)*h/2
          f.panel(a,y,c,top,0,seminary?0xffeecf:0xfff9ef,b.wall,tile(seminary?8:0,j?0:2),[.72,.72,.94,.94])
        }
        f.block(w*.5,h*.5,.116,w,.212,.253,white)
        f.block(w*.5,h-.411,.124,w,.247,.263,shadow)
        f.block(w*.5,h-.154,.187,w,.208,.429,0x855031)
      }
      if(inner)surface(q.slice(0,-1),.065,b.plain,0xbfae9e)
    }
    function pitch(x0,d0,x1,d1,w,t){
      const l=Math.hypot(x1-x0,d1-d0)
      const f=frame(x0,-d0,(x1-x0)/l,(d0-d1)/l)
      const e=h+.068,c=e+2.32
      for(let s of [-1,1]){
        b.tile.face([f.v(0,e,s*w),f.v(l,e,s*w),f.v(l-w*.41,c),f.v(w*.41,c)],t,[0,0,l/4,0,(l-w*.41)/4,w/4,w*.41/4,w/4],[.78,.78,1.17,1.17])
        const end=s===1?0:l
        b.tile.face([f.v(end,e,w),f.v(end,e,-w),f.v(end+s*w*.41,c)],t,[0,0,w/2,0,w/4,.93])
      }
      f.block(l*.5,c-.048,0,l-w*.82,.164,.233,0xbd6a43)
      if(seminary){
        const n=Math.ceil(l/.483)
        for(let i=1;i<n;i++){
          const x=w*.41+(l-w*.82)*i/n
          f.block(x,c+.026,0,.062,.109,.243,0x864a35)
        }
      }
    }
    if(seminary){
      pitch(-65.34,-17.41,-65.62,59.25,5.665,0xe6b697)
      pitch(-34.69,-15.76,-34.88,59.14,6.07,0xf7d6b0)
      pitch(-71.46,56.87,-28.25,56.128,3.594,0xffdebf)
      pitch(-69.93,20.785,-30.92,20.12,8.48,0xd0ab8a)
      pitch(-70.67,-10.74,-35.18,-10.43,5.88,0xe0ba9e)
      // Pale checkerboard brick gallery, darker radial paving in the patio.
      const gx=-50.74,gz=-40.84
      const G=frame(gx,gz)
      G.block(0,.071,0,18.2,.071,22.64,0x8c7460)
      for(let i=0;i<4;i++)for(let j=0;j<9;j++){
        const a=-9+i*4.5,d=-10.98+j*2.44
        b.ornament.face([G.v(a,.149,d+2.44),G.v(a+4.5,.149,d+2.44),G.v(a+4.5,.149,d),G.v(a,.149,d)],0xf4e3d5,cells.paving)
      }
      function shrub(x,y,z,r,n=6){
        for(let i=0;i<n;i++){
          const a=PI*(i/n+.015*r),sin=Math.sin(a),cos=Math.cos(a)
          const p=(s,h)=>G.v(x+r*(s*cos+h*sin*.43),y+h*r,z+r*(s*sin-h*cos*.43))
          b.garden.face([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],white,[.008,.008,.49,.008,.49,.992,.008,.992],[.44,.44,1.071,1.071])
        }
      }
      // Low garden beds and pairs of terracotta planters.
      for(const s of [-1,1])for(const t of [-1,1]){
        const x=4.779*s,d=6.469*t
        G.block(x,.15,d,4.224,.22,5.322,0xa68c71)
        G.block(x,.37,d,3.977,.082,5.061,0x6e863f)
        for(let j=0;j<4;j++){
          const px=x+(j%2?1.53:-1.53),pz=d+(j>1?2.172:-2.172)
          G.drum(px,.445,pz,.276,.377,.353,0xa55e3e,7)
          shrub(px,1.01,pz,.444,4)
        }
        G.drum(x,.427,d,.11,.136,1.882,0x533b2c,8)
        const base=1.35+r()*.51
        for(let i=0;i<13;i++){
          const a=i*2.414,R=.31+.601*r(),u=x+R*Math.cos(a),z=d+R*Math.sin(a)
          const h0=base+r()*.57,k=.67+Math.cos(a*3.5)*.26
          const c=pick([0x405c2b,0x39582e,0x536b31,0x568038,0x618243])
          shrub(u,h0+.856,z,k+.361,5)
          if(i<4)cable(G,[x,1.418,d],[u,h0+.976,z],.052,0x48331e)
          if(i<5)turned(G,u,h0+.271,z,[[.092,0],[k*.816,.59,c],[k*.672,1.012,c],[.013,1.393,c]],5)
        }
        G.drum(x,.445,d,1.69,1.421,.16,0x334620,8)
      }
      for(const s of [-1,1]){
        for(const t of [-1,1]){
          const u=6.192*s,d=1.547*t
          G.drum(u,.15,d,.079,.079,3.031,0x785036,6)
          G.drum(u,.831,d,.63,.63,.068,0x7a4a35,8)
          for(let i=0;i<8;i++){
            const p=k=>G.v(u+1.383*Math.cos(k*PI/4),2.77,d+1.383*Math.sin(k*PI/4))
            b.iron.face([p(i),p(i+1),G.v(u,3.367,d)],i%2?0xd5be9a:0xfff0cf)
          }
          for(let k of [-1,1]){
            G.block(u+k*.938,.184,d,.415,.379,.44,0x593f2c)
            G.block(u+k*1.121,.56,d,.087,.373,.47,0x78533b)
          }
        }
      }
      // Turned cantera basin, bronze central spout and visible water surface.
      G.drum(0,.15,0,2.743,2.743,.136,0x766052,24)
      G.drum(0,.284,0,2.408,2.452,.492,0xad9880,24)
      G.drum(0,.774,0,2.621,2.621,.162,0xd4b899,24)
      G.drum(0,.933,0,2.353,2.352,.017,0x376962,24)
      for(let k=0;k<24;k++){
        const p=t=>G.v(2.344*Math.sin(t),.972,2.344*Math.cos(t))
        const uv=t=>[.75+.24*Math.sin(t),.5+.48*Math.cos(t)]
        const a=k*PI/12,d=a+PI/12
        b.garden.face([G.v(0,.972,0),p(a),p(d)],trim,[.75,.5,...uv(a),...uv(d)])
      }
      for(let i=0;i<8;i++){
        const p=t=>G.v((1.119+t*.319)*Math.sin(i*PI/4),1.985+.226*t-1.24*t*t,(1.119+t*.319)*Math.cos(i*PI/4))
        for(let j=0;j<6;j++){
          const t=j/6,q=(j+1)/6
          const a=p(t),e=p(q)
          const w=.014+.005*Math.sin(i+j)
          b.iron.face([a,e,[e[0]+w,e[1],e[2]+.009],[a[0]+w,a[1],a[2]+.009]],j%3?0x8ac3b9:0xc4edd6)
        }
      }
      turned(G,0,.95,0,[[.413,0],[.367,.35,stone],[.227,.65,warm],[1.117,.984,stone],[1.16,1.109,trim],[1.008,1.126,warm],[.956,1.047,0x376962],[.173,1.047,0x376962],[.247,1.117,stone],[.231,1.238,warm],[.136,1.409,stone],[.17,1.46,0x60452b],[.137,1.621,0x805c38],[.058,1.733,0x95754f],[0,1.831,0xb08b53]],16)
    }else{
      pitch(39.1,-2.89,39.86,41.78,3.47,0xe4bdac)
      pitch(54.896,-17.76,56.34,48.56,4.12,0xffe4bc)
      pitch(58.91,-6.87,122,-6.09,11.49,0xe6c6a0)
      pitch(43.62,39.09,120.75,39.134,10.92,0xf0c3a9)
      pitch(43.72,58.41,70.732,58.403,7.794,0xe6c6a0)
    }
  }
  for(const [id,outline,holes] of relations)cloister(outline,holes,id==='14387891')
  flush('Seminario y convento')

  // El Sagrario. Frontage on Luis Cordero, longitudinal axis north–south.
  const outline=mapped.find(o=>o[0]==='252683990')[2]
  const H=8.42
  surface(outline.slice(0,-1),H,b.tile,0xe4bd9d)
  function balustrade(f,start,end,y,z,posts,col=warm,bronzeCap=true){
    const step=(end-start)/posts
    f.block((start+end)*.5,y,z,end-start,.156,.416,col)
    f.block((start+end)*.5,y+.823,z,end-start,.184,.52,stone)
    f.block((start+end)*.5,y+.98,z,end-start,.076,.59,trim)
    for(let i=0;i<=posts;i++){
      const u=start+i*step
      f.block(u,y-.109,z,.5,1.429,.557,white)
      f.block(u,y+1.29,z,.724,.113,.694,stone)
      f.block(u,y+1.402,z,.596,.082,.641,trim)
      if(i===posts)break
      if(bronzeCap&&i%2===0)f.drum(u,y+1.484,z,.157,.036,.239,0x975a34,8)
      const n=Math.max(3,Math.round((step-.78)/.365))
      for(let k=0;k<n;k++){
        const x=u+.37+(k+.5)/n*(step-.74)
        turned(f,x,y,z,[[.094,.155],[.12,.413,col],[.067,.62,col],[.093,.824,col]],5)
      }
    }
  }
  for(const {face:f,w,x,d} of outer(outline)){
    const west=f.v(0,0,1)[2]>-d+.89
    const south=f.v(0,0,1)[0]>x+.89
    f.plaster(0,0,w,H,0,white,.84,1.07)
    if(!west&&!south)continue
    const blocks=Math.ceil(w/3.52)
    for(let i=0;i<blocks;i++)f.decorate(w*i/blocks,.005,w*(i+1)/blocks,.516,.025,'foot')
    f.block(w*.5,.491,.052,w,.056,.116,stone)
    f.cove(0,w,1.751,.009,.206,stone)
    f.block(w/2,1.742,.088,w,.129,.198,stone)
    f.block(w/2,1.875,.053,w,.074,.105,trim)
    f.cove(0,w,7.988,.015,.4,stone)
    f.band(w*.5,8.12,w)
    f.block(w/2,7.065,.052,w,.082,.101,stone)
    if(west){
      const n=w>25?5:4,first=w>25?1:0
      if(w<25){
        // Small dedicatory and museum plaques on the street frontage.
        sign(f,9,2.469,2.272,.152,1.817,.329)
        bracketLamp(f,4.952,5.647,.132)
        sign(f,3,4.981,3.58,.142,1.749,.277)
        sign(f,1,4.981,3.985,.131,1.805,.296)
        f.quoin(.244,.538,.074,.49,7.37,14)
        f.block(.271,7.65,.207,.594,.251,.193,trim)
        // Interrupted ornamental parapet on the Gospel side chapel.
        const a=w*.201
        f.block(a,8.416,-.064,3.513,1.477,.47,white)
        f.bevel(a,9.684,.178,0,1.435,0,white,PI,24)
        f.bevel(a,9.684,.254,1.435,1.632,.152,stone,PI,24)
        // A carved rosette above the north chapel.
        f.decorate(a-.319,9.236,a+.319,9.874,.196,'rosette')
        f.bevel(a,9.555,.265,.325,.412,.089,stone,PI*2,20)
      }
      for(let i=first;i<n;i++){
        const u=(i+.5)*w/n
        f.arch(u,2.77,.851,5.774,.032)
        f.cove(u-1.155,u+1.155,2.618,.021,.169,stone)
        f.block(u,2.565,.079,2.302,.072,.17,trim)
        for(const s of [-1,1]){
          f.block(u+s*1.291,.642,.033,.067,.927,.076,trim)
          f.block(u,.641+(s+1)*.458,.034,2.649,.066,.076,trim)
        }
        // Narrow recessed panels between the cornice and string course.
        f.block(u,7.216,.039,w/n-.93,.421,.092,stone)
        f.cove(u-(w/n-1.19)*.5,u+(w/n-1.19)*.5,7.552,.089,.073,white)
        f.plaster(u-(w/n-1.19)*.5,7.266,u+(w/n-1.19)*.5,7.484,.09,white)
        f.block(u,8.459,-.063,w/n,.446,.53,stone)
      }
      balustrade(f,first*w/n+.238,w-.288,8.857,-.063,n-first)
    }
    if(west&&w>25){
      f.quoin(w-.355,.483,.071,.657,7.41)
      sign(f,1,w-2.021,4.2,.147,2.014,.304)
      f.block(w-.3,7.56,.114,.72,.358,.241,trim)
    }
  }
  // Windows arranged in groups of four along the pale blue clerestory.
  const nx=4.72,nz=-185.97
  F.block(nx,8.41,nz,53.77,5.27,8.98,0x9dbac4)
  for(const y of [8.68,12.97,13.24,13.46])F.block(nx,y,nz,54,.115,9.28,white)
  F.cove(-22,31.5,13.33,nz+4.516,.548,0x9cb5c5)
  for(let j=-4;j<=4;j++){
    const x=nx+5.84*j
    F.block(x,10.06,nz+4.526,3.86,2.16,.088,0xf2f7f7)
    F.block(x+2.92,8.63,nz+4.55,.539,4.302,.253,0xe2edf2)
    F.block(x+2.92,12.69,nz+4.608,.76,.244,.267,stone)
    for(let k=0;k<4;k++){
      const xx=x+(k-1.5)*.886
      F.decorate(xx-.368,10.24,xx+.368,11.697,nz+4.588,'glass'+k)
      F.bevel(xx,11.697,nz+4.589,0,.368,0,dark,PI,8)
      F.panel(xx-.021,10.24,xx+.021,12,nz+4.607,blue)
      for(const y of [10.74,11.43])F.panel(xx-.369,y,xx+.369,y+.05,nz+4.616,blue)
    }
  }
  for(const s of [-1,1]){
    const z=nz+s*5.18
    b.tile.face([[-22.17,13.625,z],[31.76,13.625,z],[31.76,16.116,nz],[-22.17,16.116,nz]],0xf6ceb4,[0,0,13,0,13,1.41,0,1.41])
    b.tile.face([[-19,8.453,nz+s*11.25],[31.40,8.453,nz+s*11.25],[31.40,9.862,nz+s*4.28],[-19,9.862,nz+s*4.28]],0xfad5be,[0,0,13,0,13,1.75,0,1.75])
  }
  roofLine(F,-22.17,31.76,13.596,nz+5.261,.483,.232,0xab5433)
  F.block(nx,16.04,nz,54.06,.17,.26,0xb3653f)
  function portal(f,cx,w=1.5,south=false){
    f.arch(cx,.192,w,4.044,.237,white,true)
    // Threshold built up from three individually laid stones.
    for(let i=-1;i<=1;i++)f.block(cx+i*1.407,.055,.547,1.403,.135,1.252,i?0xc6b6a7:0xbcae9f)
    f.block(cx,.011,1.191,4.455,.083,.243,0xab9b8d)
    const gap=w+.742
    for(let s of [-1,1]){
      const x=cx+s*gap
      f.block(x,.02,.254,.853,1.06,.701,shadow)
      f.decorate(x-.422,.08,x+.422,1.08,.607,'rubble',0xd9c7b7)
      for(let i=0;i<3;i++)f.block(x,1.055+i*.099,.319,1.03-i*.07,.094,.862-i*.062,i===1?white:stone)
      if(south){
        f.block(x,1.34,.395,.953,4.46,.654,trim)
        for(let j=-1;j<=1;j++){
          const xx=x+j*.194
          f.panel(xx-.051,1.47,xx+.051,5.69,.728,0xb5b3a8)
          f.bevel(xx,5.69,.728,0,.051,0,0xa9a9a2,PI,7)
        }
      }else f.drum(x,1.34,.395,.424,.366,4.46,trim,12)
      for(let j=0;j<3;j++)f.block(x,5.737+j*.205,.355,.952+j*.068,.207,.904+j*.069,stone)
      f.decorate(x-.557,5.785,x+.557,6.336,.883,'acanthus',trim)
      f.block(x,6.352,.404,1.183,.106,1.177,trim)
      f.block(x,6.461,.404,1.117,.448,1.096,white)
      f.block(x,6.903,.404,1.219,.123,1.23,stone)
    }
    f.block(cx,5.765,.16,gap*2,.661,.443,stone)
    rosettes(f,cx-gap+.509,cx+gap-.509,5.841,.392,.501)
    f.block(cx,6.415,.184,2*gap,.579,.431,white)
    f.decorate(cx-1.469,6.603,cx+1.469,6.862,.405,'sign0')
    f.block(cx,6.432,.258,2*gap,.072,.583,trim)
    f.block(cx,6.958,.256,2*gap,.113,.671,stone)
    // Cast bronze plaque and four round headed pins.
    f.block(cx,5.878,.423,.432,.341,.063,0x856032)
    for(const x of [-.17,.17])for(const y of [5.923,6.164])f.bevel(cx+x,y,.464,0,.019,0,0xcfa467,2*PI,6)
    f.band(cx,7.254,2*gap+1.258,.408)
  }
  const cx=4.22,z0=-170.236
  F.block(cx,.01,z0-2.84,5.835,8.907,5.68,white)
  portal(frame(cx,z0),0,1.52)
  for(const s of [-1,1]){
    const x=cx+s*3.81
    F.block(x,0,z0-1.113,1.758,2.23,2.244,white)
    F.block(x,2.24,z0-1.106,1.893,.177,2.47,stone)
    const q=[[x-s*.88,2.41,z0],[x+s*.88,2.41,z0],[x-s*.88,5.49,z0]]
    b.iron.face(q,white)
    b.iron.face([q[1],q[2],[q[2][0],5.49,z0-2.28],[q[1][0],2.41,z0-2.28]],stone)
    F.block(x,0,z0-.52,1.78,.479,1.12,0xb4aa9d)
  }
  const tz=z0-2.84
  function ring(y,w,h,col){F.block(cx,y,tz,w,h,w,col)}
  for(const params of [[8.331,6.19,.326,stone],[8.654,6.39,.199,trim],[8.847,5.74,.262,stone],
    [13.69,5.61,.206,shadow],[13.902,5.942,.195,stone],[14.087,6.33,.249,trim],[14.292,6.613,.229,stone],
    [20.937,4.96,.196,shadow],[21.133,5.174,.178,stone],[21.309,5.467,.241,trim],
    [21.537,5.756,.198,stone],[21.723,4.635,.264,white]])ring(...params)

  // Both tiers have open backs so the sky and the opposing arch remain
  // visible between the bells from the street and rooftop viewpoints.
  const copper=0x43594f,patina=0x557366,lip=0x8a7a55
  function bell(f,x,y,z,dia,h){
    const profile=[[0,.027],[.47,.027,0x1b221e],[.5,.062,lip],[.5,.116,patina],[.452,.152,lip],[.404,.202,copper],
      [.345,.406,copper],[.324,.66,copper],[.34,.689,lip],[.317,.73,patina],[.316,.784,copper],[.279,.882,copper],
      [.133,.938,patina],[.11,1,copper],[0,1,copper]].map(([u,v,c])=>[u*dia,v*h,c])
    turned(f,x,y,z,profile,16,b.bronze)
    turned(f,x,y,z,[[.042,-.204],[.073,-.162,lip],[.077,-.093,copper],[.039,-.057,copper],[.033,.031,copper]],8,b.bronze)
    f.block(x,y+h,z,1.39,.169,.192,0x523d2b)
    for(let k=-1;k<=1;k++)f.block(x+k*.092,y+h-.071,z,.042,.305,.234,0x45665d)
  }
  F.block(cx,17.738,tz,3.641,.173,.204,0x463523)
  F.block(cx,17.735,tz,.213,.183,3.913,0x563831)
  F.block(cx,11.991,tz,.174,.184,4.677,0x432c1e)
  for(let s of [-1,1]){
    const f=frame(cx,tz,s,0)
    bell(f,0,16.738,1.687,1.204,1.001)
    for(let k of [-1,1])bell(f,k*.891,11.038,1.986,.803,.956)
    const side=frame(cx,tz,0,s)
    bell(side,0,16.918,1.647,.878,.842)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2,dx=Math.cos(a),dz=Math.sin(a)
    const f=frame(cx,tz,dx,dz)
    f.band(0,8.063,5.873,2.868)
    const twin=i%2===0,n=twin?2:1,rad=twin?.568:.979,y=twin?12.073:11.887
    f.block(0,9.084,2.481,5.494,.619,.526,stone)
    for(let j=0;j<n;j++){
      const x=twin?(j-.5)*1.782:0
      f.topSeal(x,y,rad,13.714,2.75,.525,white,14)
      f.archRim(x,y,rad,2.861,.112,.15,trim)
      f.archRim(x,y,rad+.112,2.821,.088,.089,stone)
      for(const s of [-1,1]){
        f.block(x+s*(rad+.096),9.698,2.807,.151,y-9.689,.156,trim)
        f.block(x+s*(rad+.108),y-.093,2.758,.329,.144,.341,stone)
      }
    }
    if(twin)f.block(0,9.697,2.487,.649,4.014,.526,white)
    for(const s of [-1,1]){
      const start=twin?1.459:.978
      f.block(s*(start+2.741)*.5,9.697,2.48,2.742-start,4.018,.527,white)
      f.block(s*2.331,9.093,2.765,.453,4.593,.488,trim)
      f.block(s*2.331,13.194,2.796,.719,.389,.544,stone)
      f.decorate(s*2.331-.302,12.762,s*2.331+.302,13.223,3.018,'acanthus',0xffdfd4)
      f.block(s*2.305,14.491,2.982,.733,1.071,.534,white)
      f.block(s*2.305,15.471,3.012,.845,.155,.677,stone)
      f.block(s*2.305,15.626,3.012,.927,.128,.774,trim)
      f.block(s*2.989,14.511,2.987,.633,1.116,.597,white)
      f.block(s*2.989,15.543,2.987,.699,.116,.721,stone)
      f.block(s*1.896,14.498,2.397,.396,6.322,.428,trim)
      f.block(s*1.896,20.492,2.427,.734,.296,.58,stone)
      f.decorate(s*1.896-.262,20.049,s*1.896+.262,20.498,2.616,'acanthus',0xffdfdc)
      // A pair of swept returns frames each diagonal rib of the cupola.
      f.block(s*1.987,21.969,1.949,.887,.184,.482,stone)
      for(let k=0;k<10;k++){
        const q=(j,u,z)=>f.v(s*(2.256-u*Math.cos(j*PI/20)),22.145+u*Math.sin(j*PI/20),z)
        b.iron.face([q(0,0,2.135),q(k,.847,2.135),q(k+1,.847,2.135)],white)
        b.iron.face([q(k,.727,2.231),q(k,.856,2.231),q(k+1,.856,2.231),q(k+1,.727,2.231)],stone)
        b.iron.face([q(k,.856,1.943),q(k,.856,2.231),q(k+1,.856,2.231),q(k+1,.856,1.943)],trim)
      }
      f.block(s*2.237,22.108,2.113,.098,.898,.201,white)
      f.block(s*1.857,20.387,2.44,.626,.087,.548,stone)
      f.block(s*1.857,20.298,2.425,.593,.091,.455,trim)
    }
    for(let k=-3;k<=3;k++)f.block(k*.576,14.131,3.182,.173,.134,.253,white)
    f.rail(-1.997,1.997,14.554,1.023,3.117)
    f.block(0,14.51,2.152,4.776,1.186,.476,stone)
    for(let s of [-1,1]){
      f.block(s*1.586,15.69,2.143,1.609,3.711,.487,white)
      f.block(s*.874,15.683,2.421,.163,2.263,.202,trim)
      f.block(s*.867,17.78,2.404,.294,.119,.362,stone)
      f.block(s*.867,17.902,2.436,.373,.086,.414,white)
    }
    f.topSeal(0,17.968,.782,19.401,2.388,.481,white,16)
    f.archRim(0,17.968,.782,2.493,.11,.111,trim)
    f.archRim(0,17.968,.892,2.45,.104,.082,stone)
    f.block(0,18.798,2.433,.205,.31,.247,stone)
    // Pierced oculus with a cylindrical neck and two staggered mouldings.
    const cy=19.99,rad2=.423
    for(let j=0;j<24;j++){
      const a=j*PI/12,q=(j+1)*PI/12
      const u=t=>Math.min(.592/Math.max(.0001,Math.abs(Math.cos(t))),.592/Math.max(.0001,Math.abs(Math.sin(t))))
      const p=(t,s,z)=>f.v(Math.cos(t)*s,cy+Math.sin(t)*s,z)
      b.iron.face([p(a,rad2,2.388),p(a,u(a),2.388),p(q,u(q),2.388),p(q,rad2,2.388)],white)
      b.iron.face([p(a,rad2,1.912),p(a,rad2,2.388),p(q,rad2,2.388),p(q,rad2,1.912)],stone,null,[.33,.88,.88,.33])
    }
    for(const s of [-1,1])f.block(s*1.491,19.396,2.143,1.801,1.188,.488,white)
    f.block(0,20.576,2.143,4.78,.382,.488,white)
    f.bevel(0,cy,2.446,rad2,.545,.059,trim,PI*2,24)
    f.cove(-1.674,1.674,20.957,2.394,.27,white)
  }
  cupola(F,cx,21.954,tz,2.096,2.189)
  turned(F,cx,24.043,tz,[[.45,0],[.36,.429,trim],[.412,.546,stone],[.589,.579,shadow],[.646,.726,trim],[.094,.811,stone]],14)
  F.block(cx,24.858,tz,.087,1.789,.085,iron)
  F.block(cx,26.059,tz,1.037,.078,.091,iron)
  turned(F,cx,24.778,tz,[[.056,0],[.124,.239,iron],[.046,.46,iron]],7)

  // South porch. The small relief above the carved timber door reads
  // PORTA CŒLI. The rose and blind arches are recessed into stepped surrounds.
  const g=frame(31.694,nz,-.033764,-.99943)
  g.block(0,8.19,-.127,9.29,5.748,.45,white)
  b.iron.face([g.v(-4.645,13.923,.094),g.v(4.645,13.923,.094),g.v(0,16.59,.094)],trim)
  for(let s of [-1,1]){
    g.quoin(4.182*s,.513,.187,.981,13.151,25)
    g.block(s*4.182,13.653,.145,1.168,.285,.59,stone)
    g.decorate(s*4.182-.541,13.119,s*4.182+.541,13.637,.382,'acanthus')
    g.arch(s*.709,8.224,.436,9.317,.135)
    g.arch(s*6.893,2.737,1.044,5.577,.036,0xe3dacb)
    for(let k=0;k<3;k++){
      const y=13.85+.228*k
      b.iron.face([g.v(s*4.78,y,.36),g.v(0,y+2.71,.36),g.v(0,y+2.89,.36),g.v(s*4.78,y+.18,.36)],k===1?stone:trim)
    }
    for(let k=0;k<7;k++)g.block(s*(.392+k*.616),15.961-k*.349,.214,.192,.324,.31,stone)
    for(let k=0;k<3;k++){
      const radius=2.133+k*.212
      const p=(t,r)=>g.v(s*(.849+Math.cos(t)*r),8.151+Math.sin(t)*r,.276+k*.044)
      for(let j=0;j<14;j++){
        const t=j*1.411/14,q=(j+1)*1.411/14
        b.iron.face([p(t,radius),p(t,radius+.184),p(q,radius+.184),p(q,radius)],k===1?stone:trim)
      }
    }
  }
  sign(g,2,-8.971,4.211,.126,2.076,.32)
  g.bevel(0,12.139,.17,0,1.051,0,dark,2*PI,32)
  g.bevel(0,12.139,.226,.94,1.056,0,blue,2*PI,32)
  g.bevel(0,12.139,.291,1.061,1.262,.157,white,2*PI,32)
  g.bevel(0,12.139,.244,1.262,1.413,.113,stone,2*PI,32)
  g.bevel(0,12.139,.239,.329,.416,0,blue,2*PI,28)
  for(let j=0;j<12;j++){
    const a=j*PI/6,p=(u,r)=>g.v(Math.sin(u)*r,12.139+Math.cos(u)*r,.256)
    b.iron.face([p(a-.04,.411),p(a+.04,.411),p(a+.04,1.04),p(a-.04,1.04)],blue)
    g.bevel(Math.sin(a+PI/12)*.704,12.139+Math.cos(a+PI/12)*.704,.248,.143,.176,0,blue,2*PI,9)
  }
  g.block(0,16.071,-.026,.746,1.446,.652,white)
  g.block(0,17.466,-.026,.982,.169,.843,stone)
  g.block(0,17.649,-.026,.58,.111,.597,trim)
  for(const s of [-1,1])balustrade(g,s===1?5.268:-12.75,s===1?12.75:-5.268,8.333,-.019,2,shadow)
  portal(g,0,1.62,true)
  // Low wrought-iron enclosure of the Luis Cordero garden
  function enclosure(f,w){
    f.block(w*.5,.024,0,w,.194,.21,0x9c8673)
    const n=Math.max(2,Math.round(w/3.285))
    f.panel(0,.207,w,2.057,0,0xffffff,b.fence,[0,0,n,0,n,1,0,1])
    for(let i=0;i<=n;i++){
      const u=i*w/n
      f.block(u,.149,.006,.071,1.979,.076,iron)
      f.drum(u,2.119,.006,.085,0,.246,iron,6)
    }
  }
  enclosure(frame(7.006,-170.625,.999966,-.0082),25.347)
  enclosure(frame(32.35,-170.832,-.034,-.99942),12.151)
  flush('El Sagrario')
  return group
}
