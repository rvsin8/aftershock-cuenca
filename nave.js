import * as T from 'three'
import {surface,marble,aisle,walnut,gilding,glass,lancets,ornaments,tileUV,fresco} from './nave-detail.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The northern and southern side chapels flank the central aisle. Coordinates
// use the game origin, with the presbytery to +Z and Parque Calderón to -Z.
const PI=Math.PI, tau=2*PI
export function nave(scene) {
  const root=new T.Group(); root.name='Catedral Nueva · Nave central'; scene.add(root)
  let seed=460
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const pastel=marble(rand),marbleFloor=aisle(pastel.image,rand),trim=ornaments(rand),planks=walnut(rand)
  const reflection=gilding();reflection.mapping=T.EquirectangularReflectionMapping
  const soft=surface(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#ffffff');g.addColorStop(.29,'#ffffff9f');g.addColorStop(.73,'#ffffff1d');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const strip=surface(256,256,c=>{
    const g=c.createLinearGradient(0,0,256,0)
    for(const [x,a] of [[0,0],[.07,.4],[.16,.82],[.39,.29],[.46,.7],[.5,.63],[.53,.19],[.66,.2],[.71,.6],[.91,.24],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    c.globalCompositeOperation='destination-in'
    const f=c.createLinearGradient(0,0,0,256);f.addColorStop(0,'white');f.addColorStop(.8,'#ffffffe0');f.addColorStop(1,'#ffffff00')
    c.fillStyle=f;c.fillRect(0,0,256,256)
  })
  const basic=(params={})=>new T.MeshBasicMaterial({vertexColors:true,...params})
  const lit=(params={})=>new T.MeshLambertMaterial({vertexColors:true,...params})
  const illumination={depthWrite:false,transparent:true,blending:T.AdditiveBlending,fog:false}
  const mat={
    stone:new T.MeshPhongMaterial({map:pastel,color:0xdacbc3,vertexColors:true,specular:0x52453e,shininess:33}),
    solid:lit({color:0xd7d5d5}),flat:basic(),
    motif:new T.MeshPhongMaterial({map:trim,alphaTest:.45,vertexColors:true,specular:0x684f2d,shininess:35}),
    wood:new T.MeshPhongMaterial({map:planks,vertexColors:true,specular:0x7d6357,shininess:54}),
    gold:new T.MeshPhongMaterial({vertexColors:true,specular:0xffe5b2,shininess:44,envMap:reflection,combine:T.MixOperation,reflectivity:.56}),
    fresco:basic({map:fresco(rand),side:T.DoubleSide}),
    rose:basic({map:glass(rand),alphaTest:.36}), panes:basic({map:lancets(rand),alphaTest:.4}),
    floor:new T.MeshPhongMaterial({map:marbleFloor,color:0xd4d8dd,vertexColors:true,specular:0x574332,shininess:25}),
    glow:basic({map:soft,...illumination}), mist:basic({map:strip,...illumination,side:T.DoubleSide,forceSinglePass:true}),
    shadow:basic({transparent:true,map:soft,depthWrite:false,opacity:.69})
  }
  const batches=()=>new Map(Object.keys(mat).map(k=>[k,[]]))
  const room=batches(),chancel=batches()
  const sanctuary=new T.Group();sanctuary.name='Catedral Nueva · Presbiterio'
  Object.defineProperty(root.userData,'sanctuary',{value:sanctuary})
  root.add(sanctuary)
  let parts=room
  const gold=0xe4ab52,bright=0xffda84,bronze=0x865127,ivory=0xffead0,bone=0xd6b890,umber=0x704630,oxblood=0x562618,
        dark=0x321c19,cream=0xf3dcb8,white=0xffffff
  let frame=new T.Matrix4()
  function local(x,y,z,yaw,fn){
    const prev=frame; frame=prev.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));fn();frame=prev
  }
  function add(g,m,col,x,y,z,shade=0){
    const v=g.attributes.position
    const base=new T.Color(col)
    const warm=m==='stone'||m==='solid'||m==='gold'||m==='wood'||m==='motif'
    const colors=new Float32Array(v.count*3)
    for(let i=0;i<v.count;i++){
      let l=(1+v.getY(i)*shade)*(m==='wood'?.62:1)
      if(warm){
        const h=v.getY(i)+y
        l*=.66+.34*Math.min(1,Math.max(0,h)*.66)
        if(h>=13&&m!=='gold')l*=.93
      }
      colors[3*i]=base.r*l;colors[3*i+1]=base.g*l;colors[3*i+2]=base.b*l
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.translate(x,y,z);g.applyMatrix4(frame)
    if(!g.index)g.setIndex(Array.from({length:v.count},(_,i)=>i))
    // Keep the candle flames, rosettes and contact shadows in the existing
    // unlit batches, while allowing the heavier sanctuary to be culled.
    const batch=(m==='flat'||m==='shadow'||m==='rose')?room:parts
    batch.get(m).push(g)
  }
  function box(x,y,z,w,h,d,col,m='solid'){
    const g=new T.BoxGeometry(w,h,d)
    if(m==='stone'){
      const uv=g.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/4.5+x*.253+z*.116,uv.getY(i)*(i>=8&&i<16?d:h)/4.5+(y-h*.5)/4.5)
    }
    if(m==='wood'){
      const uv=g.attributes.uv,offset=x*.8+z*.117
      for(let i=0;i<uv.count;i++){
        const u=uv.getX(i),v=uv.getY(i)
        if(h>.27&&w<.24)uv.setXY(i,v*h*.77+offset,u*(i<8?d:w)*1.12+offset)
        else uv.setXY(i,u*(i<8?d:w)*.6+offset,v*(i>=8&&i<16?d:h)*.95+offset)
      }
    }
    add(g,m,col,x,y,z,.3/h)
  }
  function cyl(x,y,z,r,h,col,m='solid',top=r,n=12) {
    const g=new T.CylinderGeometry(top,r,h,n)
    if(m==='stone'){
      const uv=g.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*r*1.75+x*.165,uv.getY(i)*h/4.5+(y-h*.5)/4.5)
    }
    add(g,m,col,x,y,z,.3/h)
  }
  function panel(x,y,z,w,h,col,m='solid',rx=0,ry=0) {
    const g=new T.PlaneGeometry(w,h)
    if(rx)g.rotateX(rx);if(ry)g.rotateY(ry)
    add(g,m,col,x,y,z)
  }
  function plaster(g,id,col,x=0,y=0,z=0){
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(id%2+.005+.99*uv.getX(i))*.5,(1-(id>>1)+.005+.99*uv.getY(i))*.5)
    }
    g.computeVertexNormals()
    add(g,'fresco',col,x,y,z)
  }
  function relief(key,x,y,z,w,h,col=0xffffff,rx=0,ry=0){
    const g=tileUV(new T.PlaneGeometry(w,h),key)
    if(rx)g.rotateX(rx);if(ry)g.rotateY(ry)
    add(g,'motif',col,x,y,z)
  }
  function wrap(key,x,y,z,r,h,top=r,col=0xffffff,n=24){
    const g=tileUV(new T.CylinderGeometry(top,r,h,n,1,true),key)
    add(g,'motif',col,x,y,z,.16/h)
  }
  function rolled(x,y,z,r,t,col=bright,n=28){
    const g=new T.TorusGeometry(r,t,4,n);g.rotateX(PI/2);add(g,'gold',col,x,y,z)
  }
  function border(key,x,y,z,r,t,angle=PI,n=48){
    const strip=tileUV(new T.PlaneGeometry(1,1,n,1),key)
    const pos=strip.attributes.position
    for(let i=0;i<pos.count;i++){
      const a=(.5-pos.getX(i))*angle,rad=r+t*pos.getY(i)
      pos.setXYZ(i,rad*Math.cos(a),rad*Math.sin(a),0)
    }
    add(strip,'motif',white,x,y,z)
  }
  const pool=(x,y,z,w,h,col,m='glow')=>panel(x,y,z,w,h,col,m,-PI/2)
  function arc(x,y,z,r,t,col,m='solid',a=PI,n=24) {
    add(new T.RingGeometry(r-t,r,n,1,0,a),m,col,x,y,z)
  }
  // Raking light catches the polished upper and lower bevels of the lecterns,
  // pew backs and cornices. Profiles use (depth,height) in local space.
  function mould(x,y,z,w,profile,col,m='wood',slope=0){
    const verts=[],uv=[],ix=[],n=profile.length
    const bias=x*.19+z*.39
    for(let i=0;i<n;i++){
      const [a,b]=profile[i],[c,d]=profile[(i+1)%n],v=verts.length/3
      for(const [side,u,h] of [[-1,a,b],[1,a,b],[1,c,d],[-1,c,d]]){
        verts.push(side*w*.5,h,u+slope*h)
        uv.push(side*w*.21+bias,.41+bias+h*1.38+u*.42)
      }
      ix.push(v,v+1,v+2,v,v+2,v+3)
    }
    for(const side of [-1,1]){
      const o=verts.length/3
      for(let i=0;i<n;i++){
        const [a,b]=profile[i];verts.push(side*w*.5,b,a+slope*b);uv.push(.5+a,b)
        if(i>=2){if(side===-1)ix.push(o,o+i-1,o+i);else ix.push(o,o+i,o+i-1)}
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(ix);g.computeVertexNormals();add(g,m,col,x,y,z,.4)
  }
  function cable(points,r,col=gold,n=9,segments=5,m='gold'){
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),n,r,segments)
    add(g,m,col,0,0,0)
  }
  function orb(x,y,z,a,b,d,col,m='gold',detail=0){
    const g=new T.IcosahedronGeometry(1,detail)
    g.scale(a,b,d);add(g,m,col,x,y,z)
  }
  function insetBand(x,y,z,r,depth,key,col=white,angle=PI,n=32){
    // Intrados in the local XY plane, oriented toward the centre of the arch.
    const strip=new T.PlaneGeometry(1,1,n,1)
    const pos=strip.attributes.position
    for(let i=0;i<pos.count;i++){
      const a=(.5-pos.getX(i))*angle
      pos.setXYZ(i,r*Math.cos(a),r*Math.sin(a),pos.getY(i)*depth)
    }
    let m='motif'
    if(key==='stone'){
      m='stone'
      const uv=strip.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*depth/5,uv.getX(i)*r*angle/5.2)
    } else tileUV(strip,key)
    strip.computeVertexNormals()
    add(strip,m,col,x,y,z)
  }
  function braidedColumn(x,y,z,r,h){
    wrap('leaf',x,y,z,r,h,r*1.57,0xffe3b5,20)
    cyl(x,y-h*.48,z,r*1.12,.11,bronze,'gold',r*1.27,14)
    cyl(x,y+h*.48,z,r*1.48,.11,bright,'gold',r*1.71,14)
  }
  function arch(x,y,z,r,top,depth,col,ornate=true) {
    // Extruded spandrel, open through the full depth of its pier.
    const shape=new T.Shape()
    shape.moveTo(-r,top);shape.lineTo(-r,0)
    shape.absarc(0,0,r,PI,0,true)
    shape.lineTo(r,top);shape.closePath()
    const g=new T.ExtrudeGeometry(shape,{depth,steps:1,curveSegments:12,bevelEnabled:false})
    add(g,'solid',col,x,y,z-depth/2)
    if(r>2){
      insetBand(x,y,z,r-.019,depth,'stone',0xfff5da)
      for(const sign of [-1,1]){
        insetBand(x,y,z+sign*(depth*.5-.14),r-.039,.18,'medal')
      }
      if(ornate)insetBand(x,y,z,r-.027,.189,'medal')
    }
    for(const sign of [-1,1]){
      local(x,y,z+sign*(depth/2+.018),sign<0?PI:0,()=>{
        arc(0,0,0,r+.58,.58,umber)
        arc(0,0,.012,r+.5,.43,ivory)
        arc(0,0,.027,r+.34,.2,oxblood)
        arc(0,0,.042,r+.15,.08,bright,'gold')
        if(ornate){
          border('medal',0,0,.063,r+.256,.219)
          arc(0,0,.052,r+.565,.062,bright,'gold')
          arc(0,0,.028,r+.633,.073,0x633823)
          box(0,r+.34,.066,.53,.585,.149,cream)
          relief('leaf',0,r+.312,.196,.492,.54)
        }
      })
    }
  }
  function lightWindow(x,y,z,width,height,alternate=0) {
    const g=new T.PlaneGeometry(width,height),uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,(alternate%2+uv.getX(i))*.5,(1-(alternate>>1)+uv.getY(i))*.5)
    add(g,'panes',white,x,y,z)
    panel(x,y,z+.044,width*1.75,height*1.56,0x201912,'glow')
  }
  function roseWindow(x,y,z,r) {
    panel(x,y,z,r*2,r*2,white,'rose')
    arc(x,y,z+.02,r+.33,.38,umber,'solid',tau,48)
    arc(x,y,z+.04,r+.22,.12,bright,'gold',tau,48)
    arc(x,y,z+.03,r+.46,.14,bone,'solid',tau,48)
    const bead=new T.TorusGeometry(r+.355,.074,5,44)
    add(bead,'solid',0x927455,x,y,z+.085)
    panel(x,y,z+.07,r*3.25,r*3.25,0x191714,'glow')
  }
  // Marble and onyx aisle, with a broad band of decorative inlay between the pews.
  box(0,-.12,-15.55,47,.22,100.9,0xbca99e,'stone')
  const aislePlane=new T.PlaneGeometry(8.6,100.8),auv=aislePlane.attributes.uv
  for(let i=0;i<4;i++)auv.setY(i,auv.getY(i)*9.8)
  aislePlane.rotateX(-PI/2)
  add(aislePlane,'floor',0xfbf1e4,0,0,-15.6)
  for(const sign of [-1,1]){
    box(sign*11.6,-.02,-15.55,2.7,.04,100.9,bone)
    for(const a of [10.47,12.73])box(sign*a,.006,-15.55,.16,.012,100.9,umber)
    for(let i=0;i<44;i++){
      const z=4.1-i*1.45
      if((z< -15&&z> -20.7)||(z< -35&&z> -38.8)||z< -56)continue
      for(const lateral of [false,true]){
        const w=lateral?6.1:2.9,x=sign*(lateral?16.15:5.72)
        const wood=[0xc8aaa1,0xbfab9e,0xe0c3af][i%3]
        if(lateral){
          box(x,.48,z,w,.125,.51,wood,'wood')
          box(x,.74,z-.272,w,.58,.105,wood,'wood')
          box(x,1.065,z-.25,w+.09,.08,.146,0xeab089,'wood')
        }else{
          mould(x,.47,z,w,[[.265,-.018],[.265,.012],[.22,.048],[-.26,.048],[-.26,-.046],[.22,-.046]],wood)
          mould(x,.773,z-.27,w,[[.05,-.239],[.05,.245],[-.046,.245],[-.046,-.239]],wood,'wood',-.146)
          mould(x,1.05,z-.32,w+.08,[[.081,-.021],[.072,.046],[.047,.057],[-.069,.057],[-.092,.027],[-.084,-.047],[.059,-.047]],0xe4c9bb)
          box(x,.48,z-.41,w*.87,.087,.172,0x906750,'wood')
          box(x,.688,z-.375,w*.87,.098,.061,0xba8a72,'wood')
          box(x,.196,z-.185,w,.092,.071,0x764634,'wood')
        }
        for(const end of [-1,1]){
          const a=x+end*(w*.5-.067)
          if(lateral){
            box(a,.44,z,.14,.88,.56,wood,'wood')
            box(a,.9,z,.179,.086,.64,wood,'wood')
          }else{
            box(a,.33,z-.209,.147,.66,.15,wood,'wood')
            box(a,.31,z+.158,.147,.62,.151,wood,'wood')
            box(a,.67,z-.02,.141,.31,.55,wood,'wood')
            box(a,.67,z-.03,.15,.202,.42,0x927665,'wood')
            mould(a,.868,z-.02,.174,[[.335,-.032],[.335,.04],[.31,.069],[-.328,.069],[-.351,.023],[-.351,-.055],[.31,-.055]],0xfbd5c3)
            const side=end>0?PI/2:-PI/2
            if(a*sign<5){
              local(a,.67,z-.03,side,()=>{
                panel(0,0,.081,.033,.136,0xc4844b,'gold')
                panel(0,.018,.082,.088,.026,0xc4844b,'gold')
              })
            }
          }
          box(a,.075,z,.19,.15,.671,0x744942,'wood')
          if(!lateral)pool(a,.018,z,.72,1.49,0x150f08,'shadow')
        }
        pool(x,.013,z,w*1.61,2.32,0x210f0b,'shadow')
      }
    }
  }
  function pier(x,z) {
    pool(x,.015,z,8.55,7.1,0x1a0e09,'shadow')
    box(x,6.43,z,2.63,12.86,2.27,0xc1a496,'stone')
    box(x,6.43,z,1.75,12.86,2.89,0xe9d2c2,'stone')
    for(const sign of [-1,1])for(const end of [-1,1]){
      const a=x+sign*1.13,b=z+end*1.04
      cyl(a,6.43,b,.371,12.55,0xd4b7a7,'stone',.318,10)
      wrap('leaf',a,12.46,b,.39,.83,.58,white,12)
      cyl(a,12.09,b,.4,.15,bright,'gold',.4,8)
      cyl(a,.64,b,.47,.19,ivory)
    }
    for(const [y,w,h,d,col,m] of [
      [.24,3.34,.48,3.24,umber,'solid'],[.53,3.16,.15,3.1,bone,'solid'],
      [12.89,3.14,.29,3.12,bronze,'gold'],[13.12,3.36,.18,3.24,bright,'gold'],
      [13.27,3.24,.16,3.14,umber,'solid'],[13.46,3.52,.25,3.38,cream,'solid']
    ])box(x,y,z,w,h,d,col,m)
    // Four dressed faces with egg-and-dart trim and gilded volutes.
    for(let k=0;k<4;k++){
      local(x,0,z,k*PI/2,()=>{
        box(0,12.454,1.537,2.94,.69,.082,0x57351e)
        relief('leaf',0,12.445,1.591,2.89,.69)
        relief('medal',0,13.265,1.586,3.16,.124)
        box(0,12.078,1.527,2.88,.087,.144,bright,'gold')
        for(const a of [-1.13,1.13]){
          const g=new T.TorusGeometry(.117,.044,4,8)
          add(g,'gold',gold,a,12.573,1.6)
        }
      })
    }
    // Brass lantern anchored to a carved backing plate.
    const side=Math.sign(x)
    local(x,4.56,z,-side*PI/2,()=>{
      box(0,0,1.405,.44,1.04,.18,umber)
      relief('leaf',0,0,1.499,.39,.98,0xf5cc9f)
      cyl(0,-.36,1.816,.111,.24,bronze,'gold',.308,8)
      cyl(0,.014,1.816,.255,.577,0xffefb6,'flat',.188,8)
      cyl(0,.393,1.816,.31,.21,bronze,'gold',.093,8)
      cyl(0,.512,1.816,.086,.14,gold,'gold',.014,8)
      cyl(0,-.277,1.816,.302,.075,bright,'gold',.302,8)
      for(let k=0;k<6;k++){
        const a=k*PI/3
        const rib=new T.CylinderGeometry(.011,.021,.64,4)
        rib.rotateX(-.099);rib.rotateY(a)
        add(rib,'solid',bronze,.232*Math.sin(a),.02,1.816+.232*Math.cos(a))
      }
      box(0,-.419,1.636,.138,.13,.41,gold,'gold')
      cable([[0,-.64,1.44],[0,-.56,1.735],[0,-.429,1.787]],.036,bronze,5,4)
      for(const a of [0,-1.14,1.14])panel(0,.012,1.825,2.38,2.38,0xb6762d,'glow',0,a)
    })
  }
  // Six nave bays alternate high lantern drums and low plaster domes.
  const pierSpacing=14
  for(let i=0;i<7;i++) {
    const z=21-pierSpacing*i
    for(const s of [-1,1])pier(s*8.8,z)
    arch(0,13.56,z,7.26,9.28,2.94,0xd8ad8c)
    for(const s of [-1,1]){
      arch(s*16,13.5,z,5.86,8.92,2.28,bone,false)
      box(s*22.5,7,z,1.91,14,2.45,0xe7d8c1,'stone')
      box(s*22.5,13.33,z,2.13,.51,2.87,gold,'gold')
    }
  }
  for(let i=0;i<6;i++){
    const z=14-i*pierSpacing,high=i%2===0
    for(const s of [-1,1]) {
      local(s*8.8,0,z,s*PI/2,()=>{
        arch(0,13.5,0,5.64,9.34,2.6,0xebcaa3)
        box(0,22.6,0,14,.43,3.07,umber)
        box(0,22.35,0,14,.18,3.16,ivory)
      })
      local(s*22.99,0,z,-s*PI/2,()=>{
        box(0,11.6,-.2,14,23.2,.4,0xdbbb96)
        box(0,.93,.05,14,1.86,.41,0xb29383,'stone')
        box(0,2.05,.23,14,.31,.66,bronze)
        // Round-headed lancets and a deep splayed stone surround.
        for(const j of [-1,1]){
          lightWindow(j*1.74,10.2,.18,4.9,6.03,2*(i%2)+(1+j)/2)
          arc(j*1.74,11.181,.316,1.932,.225,0x755140)
          arc(j*1.74,11.181,.364,1.854,.123,ivory)
          arc(j*1.74,11.181,.391,1.719,.056,gold,'gold')
          cyl(j*4.574,7.75,.44,.391,15.5,0xf5e2d0,'stone',.361,8)
          wrap('leaf',j*4.57,15.52,.44,.413,.641,.596)
          for(const k of [-1,1]){
            const u=j*1.74+k*1.682
            cyl(u,9.133,.34,.092,4.19,cream,'solid',.087,6)
            cyl(u,11.203,.34,.093,.221,bone,'solid',.176,6)
          }
          relief('medal',j*4.56,11.306,.843,.304,8.619,white)
          box(j*3.898,3.278,.244,.584,6.556,.456,0xdac5b5,'stone')
          wrap('leaf',j*3.898,6.628,.332,.3,.622,.451)
        }
        roseWindow(0,16.639,.277,3.348)
        arc(0,15.8,.7,5.188,.41,0x865f48)
        arc(0,15.8,.727,5.107,.278,cream)
        arc(0,15.8,.75,4.89,.269,ivory)
        border('medal',0,15.8,.777,4.556,.269)
        arc(0,15.8,.789,4.36,.137,bone)
        box(0,6.98,.366,10.378,.127,.823,ivory)
        box(0,6.857,.348,10.05,.125,.768,umber)
        // Smaller devotional chapels occupy the sides. A tripartite altar,
        // starburst and twin columns repeat the motifs around the high altar.
        const accent=[0x4c665f,0x734537,0x72708c][(i+(s>0?1:0))%3]
        box(0,1.208,.958,6.12,2.42,1.81,0xe4dfd5,'stone')
        arc(0,3.436,.41,3.91,.264,0x955b36)
        border('medal',0,3.436,.436,3.759,.191)
        arc(0,3.436,.462,3.539,.117,ivory)
        for(const j of [-1,1]){
          cyl(j*3.531,1.77,1.104,.233,3.54,0xf5d6bb,'stone',.203,8)
          wrap('leaf',j*3.531,3.426,1.105,.213,.483,.397)
          box(j*3.533,3.746,1.1,.867,.175,.743,ivory)
        }
        box(0,2.496,1.07,6.178,.161,2.04,ivory)
        // Marble predella with small arches, then an arched central niche.
        box(0,3.124,1.313,4.977,1.166,.77,0x9d8567)
        for(let k=-2;k<=2;k++){
          const u=k*.909
          panel(u,2.925,1.731,.789,.678,accent)
          arc(u,3.232,1.735,.396,.396,accent,'solid',PI,8)
          arc(u,3.232,1.754,.469,.066,ivory,'solid',PI,8)
          cyl(u-.447,2.922,1.756,.058,.727,cream,'solid',.051,5)
        }
        box(0,3.782,1.32,5.093,.186,1.144,cream)
        relief('medal',0,3.765,1.906,5.04,.152)
        panel(0,4.515,1.316,2.927,1.304,0xd1a274)
        arc(0,5.159,1.327,1.488,1.488,0xcfaa79)
        for(const [r,t,v,col] of [[2.02,.246,1.418,0x946043],[1.944,.252,1.508,ivory],[1.696,.111,1.54,0xc39f74],[1.585,.072,1.597,cream]]){
          arc(0,5.156,v,r,t,col)
        }
        for(const j of [-1,1]){
          for(let k=0;k<3;k++){
            const a=j*(1.481+k*.214)
            cyl(a,4.543,1.574,.087,1.34,ivory,'solid',.081,6)
            cyl(a,5.114,1.574,.077,.186,gold,'gold',.143,6)
          }
          box(j*1.689,5.238,1.586,.726,.1,.49,ivory)
          cyl(j*.541,4.037,1.535,.337,.192,cream,'stone',.328,8)
          cyl(j*.541,4.538,1.562,.328,.837,accent,'solid',.152,7)
          orb(j*.541,5.054,1.569,.162,.197,.147,0xdfb780,'solid')
          arc(j*.541,5.092,1.435,.268,.043,bright,'gold',tau,14)
          const shawl=new T.OctahedronGeometry(.25)
          shawl.scale(.43,1.497,.382);shawl.rotateZ(-j*.653)
          add(shawl,'gold',gold,j*.541,4.645,1.754)
        }
        for(let k=0;k<12;k++){
          const g=new T.PlaneGeometry(.812,.044)
          g.rotateZ(k*PI/12);add(g,'gold',bright,0,5.857,1.541+k*.003)
        }
        orb(0,5.857,1.65,.157,.157,.109,bright)
        // Lectern, embroidered front and screen facing the visitor.
        box(0,1.202,1.984,5.264,1.815,.34,cream)
        box(0,.389,2.121,5.519,.273,.47,0xbfa18e,'stone')
        relief('medal',0,1.612,2.181,4.918,.514)
        box(0,1.647,2.246,.913,1.942,.269,0x4b3024)
        relief(i%2?'door':'doorB',0,1.854,2.392,.824,1.207)
        box(0,1.241,2.486,3.047,.133,.636,white)
        for(const j of [-1,1]){
          box(j*1.128,.787,2.497,.146,.936,.356,cream)
          cyl(j*2.12,2.331,1.941,.113,.458,bronze,'gold',.169,7)
          for(let k=0;k<8;k++){
            const a=k*2.399
            orb(j*2.12+.253*Math.cos(a),2.569+k*.046,2.017+.166*Math.sin(a),.147,.127,.138,[0x788039,0xffeb8f,0xfffaf2][k%3],'solid')
          }
        }
        relief('baluster',0,.738,3.109,7.243,.91,0xc5ac8f)
        box(0,1.197,3.094,7.352,.091,.099,dark)
        for(const x of [-3.615,-1.2,1.2,3.615])box(x,.629,3.076,.089,1.253,.101,dark)
        panel(0,6.73,2.047,8.648,7.415,0x301708,'glow')
        panel(0,13.6,1,16,20,0x14120d,'glow')
      })
      box(s*16.37,22.78,z,13.8,.74,14,0xc3a889)
      const sideVault=new T.PlaneGeometry(1,1,12,10),sv=sideVault.attributes.position
      for(let j=0;j<sv.count;j++){
        const a=sv.getX(j)*PI,b=sv.getY(j)*PI
        const y=13.539+5.846*Math.cos(a)+6.744*Math.cos(b)-4.19*Math.cos(a)*Math.cos(b)
        sv.setXYZ(j,s*16.11+5.948*Math.sin(a),y,z+5.89*Math.sin(b))
      }
      plaster(sideVault,3,0xd2c2b3)
    }
    local(0,0,z,0,()=>{
      for(let k=0;k<4;k++){
        local(0,0,0,k*PI/2,()=>{
          box(0,22.49,6.64,14,.81,1.4,0xb89471)
          box(0,22.18,6.82,14,.16,1.37,bright,'gold')
        })
      }
      if(!high){
        // The blue-white crossing is the intersection of a broad main arch
        // and the shallower arch over the side aisle. It has no lantern drum.
        const vault=new T.PlaneGeometry(1,1,18,16),p=vault.attributes.position
        for(let k=0;k<p.count;k++){
          const u=p.getX(k)*PI,v=p.getY(k)*PI,a=Math.cos(u),b=Math.cos(v)
          const y=13.5+7.31*a+5.654*b-5.56*a*b
          p.setXYZ(k,7.43*Math.sin(u),y,5.644*Math.sin(v))
        }
        plaster(vault,2,0xe5e8ee)
        for(const [r,y,col] of [[1.19,20.65,ivory],[1.068,20.598,umber],[.947,20.535,bright]]){
          const g=new T.RingGeometry(.72,r,32);g.rotateX(PI/2)
          add(g,'solid',col,0,y,0)
        }
        const cap=new T.CircleGeometry(.798,32)
        cap.rotateX(PI/2);add(cap,'flat',0x7f8190,0,20.541,0)
        const oculus=new T.CircleGeometry(.158,16)
        oculus.rotateX(PI/2);add(oculus,'flat',0xf0faff,0,20.512,0)
        panel(0,20.447,0,2.679,2.683,0x6b6d77,'glow',PI/2)
        panel(0,20.116,0,12.67,10.438,0x414245,'glow',PI/2)
        return
      }
      // Four curved fresco surfaces bridge the corners of the crossing to
      // the circular drum. Each follows the outline of its two adjacent arches.
      for(const s of [-1,1])for(const k of [-1,1]){
        const sail=new T.PlaneGeometry(1,1,20,7),p=sail.attributes.position
        for(let j=0;j<p.count;j++){
          const u=p.getX(j)+.5,v=p.getY(j)+.5,a=u*PI/2
          let x,z,y
          if(u<.5){x=7.258*Math.sin(u*PI);z=5.486;y=13.56+7.26*Math.cos(u*PI)}
          else{x=7.258;z=5.486*Math.sin(u*PI);y=13.56-5.62*Math.cos(u*PI)}
          const f=1-(1-v)**1.28
          const dx=(1-f)*x+f*5.411*Math.sin(a),dz=(1-f)*z+f*5.411*Math.cos(a)
          p.setXYZ(j,s*dx,y+(22.083-y)*v,k*dz)
        }
        plaster(sail,s===k?0:1,0xedebeb)
      }
      const throat=new T.RingGeometry(5.356,6.798,48)
      throat.rotateX(PI/2);add(throat,'solid',ivory,0,22.092,0)
      rolled(0,22.109,0,5.434,.115,gold,40)
      rolled(0,22.149,0,5.853,.094,bronze,40)
      const spring=28.9,r=6.64,h=7.81
      const g=new T.CylinderGeometry(r,r,6.732,32,1,true)
      g.scale(-1,1,1);g.computeVertexNormals()
      add(g,'flat',0xb08865,0,25.558,0)
      for(let j=0;j<16;j++){
        local(0,0,0,j*tau/16,()=>{
          lightWindow(0,25.7,-6.31,2.39,4.34,j%4)
          cyl(1.28,25.72,-6.34,.154,5.88,cream,'solid',.14,8)
          wrap('leaf',1.28,28.48,-6.34,.154,.472,.264,0xf8d2ac,10)
          arc(0,27.255,-6.236,1.128,.123,ivory,'solid',PI,12)
          arc(0,27.259,-6.182,.972,.071,bronze,'gold',PI,12)
          relief('medal',0,23.188,-6.331,2.59,.251)
        })
      }
      for(const [y,thick,col] of [[22.45,.21,bronze],[22.82,.11,ivory],[spring-.13,.17,gold]])rolled(0,y,0,6.4,thick,col,40)
      const cup=new T.SphereGeometry(1,32,11,0,tau,0,PI/2)
      cup.scale(-r,h,r);cup.computeVertexNormals()
      plaster(cup,3,0xf6e6cc,0,spring,0)
      for(let j=0;j<12;j++){
        const a=j*tau/12
        const rib=new T.PlaneGeometry(.17,1,1,12)
        const pos=rib.attributes.position
        for(let k=0;k<pos.count;k++){
          const t=(pos.getY(k)+.5)*PI/2
          pos.setXYZ(k,(r-.095)*Math.cos(t),(h-.092)*Math.sin(t),pos.getX(k))
        }
        rib.rotateY(a)
        add(rib,'flat',0x8c5f30,0,spring,0)
      }
      cyl(0,spring+h-.19,0,1.03,.35,bronze,'gold',1.08,24)
      cyl(0,spring+h-.4,0,.84,.12,0xfff7d7,'flat',.85,24)
      panel(0,spring+h-.67,0,7.45,7.45,0xe5c990,'glow',PI/2)
    })
  }
  for(const s of [-1,1])box(s*22.74,11.3,-64.5,.56,22.6,3.1,bone)
  parts=chancel
  // The semicircular apse, altar steps, ambulatory and choir stalls.
  box(0,13,34.54,46.6,26,.44,bone)
  box(0,24,27,46.6,2.5,14,bone)
  for(const s of [-1,1]){
    box(s*22.74,11.3,27.75,.56,22.6,13.5,bone)

  }
  for(let i=0;i<4;i++){
    box(0,.092+i*.179,13.4+i*.28,16.2-i*.4,.184,16,0xffe6c9,'stone')
    box(0,.156+i*.179,5.37+i*.28,16.26-i*.4,.068,.18,0xe2c392,'stone')
    box(0,.105+i*.179,5.373+i*.28,16.21-i*.4,.051,.096,0x744033,'wood')
    box(0,.181+i*.179,5.494+i*.28,16.24-i*.4,.016,.015,0xc79e72,'gold')
  }
  box(0,.34,27,26,.68,14,bone)
  box(0,.736,15.06,4.82,.027,13.6,0x611c19)
  for(const s of [-1,1])box(s*2.31,.751,15.06,.047,.013,13.58,0xdda76a)
  pool(0,.027,5.399,16.473,2.37,0x40271d,'shadow')
  for(let k=-5;k<=5;k++){
    local(0,0,21,k*PI/11,()=>{
      local(0,0,12.13,PI,()=>{
        box(0,11.5,-.29,3.74,23,.58,0xe4bb90)
        lightWindow(0,16.23,.09,3.94,6.75,Math.abs(k)%2)
        if(k%2===0)lightWindow(0,5.82,.09,2.7,4.5,Math.abs(k)%2)
        box(0,2.43,.43,3.63,3.12,.94,oxblood)
      })
      cyl(1.36,3.43,9.6,.26,5.68,white,'stone')
      braidedColumn(1.36,6.15,9.6,.32,.57)
      arch(0,6.38,9.61,1.14,1.89,.64,cream,false)
      box(0,8.43,9.63,3.01,.35,.94,umber)
      box(0,8.76,9.63,3.01,.22,.98,cream)
      for(const p of [-1.323,0,1.323])box(p,9.54,9.6,.042,1.36,.042,dark)
      relief('baluster',0,9.54,9.576,2.838,1.396,white,0,PI)
      relief('medal',0,8.382,9.145,2.94,.212,0xf9d696,0,PI)
      box(0,10.25,9.6,2.98,.09,.1,dark)
    })
  }
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const z=9.03+i*4.27
      cyl(9.94*s,3.08,z,.39,6.08,white,'stone')
      braidedColumn(9.94*s,6.05,z,.461,.67)
      local(9.94*s,0,z+2.12,s*PI/2,()=>arch(0,6.3,0,1.95,2.68,.82,cream,false))
    }
    // The choir stalls sit behind the smaller arcade. Discrete carved
    // dividers break up the line of polished walnut below the stained glass.
    local(s*12.92,0,16.325,-s*PI/2,()=>{
      box(0,.358,-.47,14.91,.715,4.072,0x782a1d)
      box(0,1.863,-1.054,14.654,2.349,.252,0x894d39,'wood')
      box(0,3.064,-1.029,14.791,.146,.478,0xc2976f,'wood')
      for(let k=-6;k<=6;k++){
        const q=k*1.121
        box(q,2.146,-.896,.921,1.451,.134,0xc39c7e,'wood')
        box(q,2.185,-.81,.738,1.173,.065,0x58302b,'wood')
        box(q,1.244,-.379,1.064,.133,.871,0x864539,'wood')
        box(q,1.321,-.351,1.041,.073,.77,0x863428)
        box(q-.52,1.285,-.387,.104,1.133,.962,0xa97343,'wood')
        orb(q-.52,1.903,.028,.083,.102,.087,bronze)
        arc(q,2.364,-.753,.381,.048,bone,'solid',PI,10)
        panel(q,2.198,-.746,.064,.684,bright,'gold')
        panel(q,2.327,-.745,.331,.049,bright,'gold')
      }
      box(0,.782,1.388,14.44,.143,.201,0xd0ab81,'stone')
      relief('baluster',0,1.223,1.454,14.393,.825,0x917054)
      box(0,1.661,1.433,14.44,.071,.072,dark)
    })
    local(s*22.247,0,27.07,-s*PI/2,()=>{
      box(0,5.803,.034,12.36,.347,.85,cream)
      box(0,5.481,.034,12.36,.245,.7,umber)
      roseWindow(0,15.92,.203,2.852)
      for(const j of [-1,1]){
        lightWindow(j*1.653,9.379,.102,4.42,6.33,j===1?1:2)
        cyl(j*4.065,7.376,.251,.342,14.752,0xe5cebc,'stone',.3,9)
      }
      arc(0,15.124,.41,4.326,.217,ivory)
      border('medal',0,15.124,.443,4,.196)
    })
    local(s*15.846,0,24.543,PI,()=>{
      box(0,2.314,0,12.241,4.628,.829,0xb6a893,'stone')
      box(0,4.641,.021,12.434,.123,1.032,cream)
      box(0,13.612,-.273,12.241,17.97,.455,bone)
      arc(0,10.831,.419,4.339,.283,cream)
      border('medal',0,10.831,.449,4.027,.183)
      for(const j of [-1,1]){
        lightWindow(j*1.779,8.038,.178,4.63,6.46,(j+1)/2)
        arc(j*1.779,8.861,.301,1.847,.174,ivory,'solid',PI,16)
        cyl(j*3.96,5.372,.293,.355,10.744,0xe5cebc,'stone',.328,9)
      }
    })
    box(s*9.96,9.02,15.42,1.02,.22,12.99,umber)
    box(s*9.96,9.32,15.42,1.33,.38,12.99,cream)
    box(s*9.96,10.38,15.42,.12,.12,12.99,dark)
    for(let k=0;k<=3;k++){
      relief('baluster',s*9.91,9.934,10.556+k*3.24,3.245,.89,white,0,-s*PI/2)
      relief('medal',s*9.44,9.031,10.556+k*3.24,3.245,.15,0xe8d8cd,0,-s*PI/2)
    }
  }
  // Cuenca's gilded baldachin with four spiralling Solomonic columns.
  function canopyColumn(x,z){
    pool(x,.731,z,3.74,3.94,0x33160b,'shadow')
    box(x,1.61,z,1.74,1.81,1.74,0xdac4b5,'stone')
    box(x,.859,z,1.96,.23,1.96,0x51301e,'wood')
    box(x,2.38,z,1.91,.206,1.91,umber,'wood')
    box(x,2.53,z,1.92,.159,1.92,ivory)
    cyl(x,2.787,z,.817,.384,bronze,'gold',.55,16)
    for(const k of [-1,1]){
      relief('vine',x,2.03,z+.891*k,1.62,.321,0xffdea3,0,k===1?0:PI)
      relief('vine',x+k*.891,2.03,z,1.62,.321,0xffdea3,0,k*PI/2)
    }
    // The bottom third is helical fluting. Above it grape vines wind in
    // relief around a tapered column, picked out against darker gilding.
    cyl(x,4.37,z,.557,2.91,bronze,'gold',.53,24)
    for(let i=0;i<2;i++){
      const y=5.94+i*2.477
      for(let j=0;j<3;j++)
        wrap('vine',x,y+.423+j*.827,z,.495-.033*i-j*.011,.847,.485-.033*i-j*.011,0xe5bd8b)
    }
    for(let j=0;j<4;j++){
      const pts=[]
      for(let k=0;k<=32;k++){
        const a=k*1.82*tau/32+j*tau/4,r=.527-k*.00075
        pts.push([x+Math.sin(a)*r,2.947+k*2.82/32,z+Math.cos(a)*r])
      }
      cable(pts,.104,bright,32,6)
    }
    for(let j=0;j<2;j++){
      const pts=[]
      for(let k=0;k<=49;k++){
        const t=k/49,a=t*tau*2.46+j*PI,r=.486-t*.057
        pts.push([x+Math.sin(a)*r,5.95+4.91*t,z+Math.cos(a)*r])
        if(k>0&&k<48&&k%3===0){
          const sprig=new T.OctahedronGeometry(.135)
          sprig.scale(.69,1.66,.58);sprig.rotateZ(k%2?.19:-.97);sprig.rotateY(a)
          add(sprig,'gold',k%2?bright:gold,x+Math.sin(a)*(r+.062),6.05+4.91*t,z+Math.cos(a)*(r+.062))
          orb(x+Math.sin(a)*(r+.065),5.94+4.91*t,z+Math.cos(a)*(r+.052),.092,.091,.092,bright)
        }
      }
      cable(pts,.048,bright,48,4)
    }
    for(const [y,r] of [[2.71,.756],[2.93,.647],[5.79,.596],[5.95,.561],[8.407,.527],[10.86,.503]]){
      cyl(x,y,z,r,.141,bronze,'gold',r+.041,16)
      rolled(x,y+.069,z,r+.046,.036,bright,18)
    }
    braidedColumn(x,11.447,z,.576,1.04)
    for(let k=0;k<8;k++){
      const a=k*tau/8,g=new T.OctahedronGeometry(.24)
      g.scale(.58,1.79,.51);g.rotateX(.34);g.rotateY(a)
      add(g,'gold',gold,x+Math.sin(a)*.81,11.48,z+Math.cos(a)*.81)
      const spiral=new T.TorusGeometry(.143,.048,4,10)
      spiral.rotateY(a)
      add(spiral,'gold',bright,x+Math.sin(a)*.94,11.83,z+Math.cos(a)*.94)
    }
    box(x,12.05,z,1.97,.27,1.97,bright,'gold')
    box(x,12.47,z,1.71,.64,1.71,gold,'gold')
    box(x,12.88,z,2.15,.23,2.15,bright,'gold')
    for(let k=0;k<4;k++){
      local(x,12.46,z,k*PI/2,()=>{
        relief('vine',0,0,.865,1.7,.56)
        relief('medal',0,-.321,.994,1.94,.132)
        box(0,.297,.92,1.98,.113,.23,bronze,'gold')
      })
    }
  }
  for(const s of [-1,1])for(const k of [-1,1])canopyColumn(s*4.37,18.4+k*3.92)
  local(0,0,18.4,0,()=>{
    // Rear horseshoe of the baldachin. A light arcade lets the presbytery
    // windows show through beneath the gilded vault.
    for(let j=0;j<14;j++){
      const a=((j+.5)/14-.5)*PI
      local(0,0,0,a,()=>{
        local(0,0,4.26,PI,()=>{
          box(0,11.61,0,1.036,1.05,.477,bronze,'gold')
          relief('vine',0,11.627,.253,1,.527)
          relief('medal',0,11.257,.296,1.014,.127)
          for(const y of [11.073,11.37,11.9,12.144,13.204]){
            box(0,y,.023,1.083,.083,.59,y===11.37?bronze:bright,'gold')
          }
          cyl(.47,12.629,0,.062,1.019,gold,'gold',.05,6)
          arc(0,12.735,.129,.521,.09,bright,'gold',PI,12)
        })
      })
    }
    for(const s of [-1,1]){
      box(s*4.37,12.25,-1.932,1.24,1.19,4.23,bronze,'gold')
      box(s*4.37,12.93,-1.932,1.68,.25,4.23,bright,'gold')
      box(s*4.37,11.65,-1.932,1.48,.26,4.23,gold,'gold')
      relief('vine',s*3.732,12.25,-1.932,4.11,.8,white,0,-s*PI/2)
      relief('vine',s*4.37,11.508,-1.933,1.423,3.97,0xc6955a,PI/2)
      relief('medal',s*3.614,11.642,-1.932,4.09,.226,white,0,-s*PI/2)
    }
    // Continuous barrel intrados joins the front arch to the half dome.
    for(let i=0;i<5;i++){
      const z=-3.495+.8*i
      insetBand(0,12.793,z,3.617,.812,i%2?'medal':'vine',i%2?0xbb8653:0xb77c4a,PI,36)
      const ridge=new T.TorusGeometry(3.56,.068,4,32,PI)
      add(ridge,'gold',i%2?gold:bronze,0,12.796,z-.4)
    }
    const g=new T.SphereGeometry(1,32,14,0,PI,0,PI/2)
    g.scale(4.49,4.34,4.35)
    add(g,'gold',gold,0,12.92,0)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      const shell=tileUV(new T.PlaneGeometry(1,1,4,10),'vine'),pos=shell.attributes.position
      for(let k=0;k<pos.count;k++){
        const t=(pos.getY(k)+.5)*PI/2,phi=a+(.5+pos.getX(k))*PI/6,r=4.31*Math.cos(t)
        pos.setXYZ(k,r*Math.cos(phi),4.24*Math.sin(t),r*Math.sin(phi))
      }
      shell.computeVertexNormals()
      add(shell,'motif',i%2?0xb48354:0xc89465,0,12.909,0)
      const pts=[]
      for(let k=0;k<=9;k++){
        const t=k*PI/18
        pts.push(new T.Vector3(4.21*Math.cos(t),4.12*Math.sin(t),0))
      }
      const rib=new T.TubeGeometry(new T.CatmullRomCurve3(pts),9,.063,4)
      rib.rotateY(a);add(rib,'gold',gold,0,12.88,0)
    }
    for(const [ry,rr] of [[12.98,4.26],[13.25,4.26],[15.39,3.37],[16.73,1.55]])rolled(0,ry,0,rr,.073,bright)
    cyl(0,16.85,0,.75,.49,bronze,'gold',.84,18)
    cyl(0,16.41,0,.08,.81,bright,'gold',.56,12)
    panel(0,16.2,0,1.6,1.6,0xffc24c,'glow',PI/2)
    for(const s of [-1,1]){
      local(0,12.83,s*3.95,s<0?PI:0,()=>{
        for(const [r,t,col,z] of [[4.85,1.25,bronze,0],[4.72,.85,gold,.1],[4.61,.15,bright,.17],[4.36,.21,bronze,.22],[3.9,.17,bright,.27],[3.69,.08,gold,.31]]){
          arc(0,0,z,r,t,col,'gold',PI,36)
        }
        border('vine',0,0,.208,4.443,.342)
        border('medal',0,0,.308,3.766,.134)
        for(const r of [3.691,4.239,4.682]){
          add(new T.TorusGeometry(r,.052,4,48,PI),'gold',bright,0,0,.327)
        }
        for(let k=0;k<38;k++){
          const a=(k+.5)*PI/38
          const tooth=new T.BoxGeometry(.227,.209,.26)
          tooth.rotateZ(a);add(tooth,'gold',bright,4.038*Math.cos(a),4.038*Math.sin(a),.289)
          if(k%2===0)orb(4.415*Math.cos(a),4.415*Math.sin(a),.229,.127,.127,.089,gold)
        }
        orb(0,5.084,.219,.271,.435,.171,bright,'gold',1)
        cyl(0,5.64,.197,.316,.219,gold,'gold',.187,12)
        for(const j of [-1,1]){
          cable([[j*2.73,3.936,.177],[j*1.97,4.93,.189],[j*.652,5.34,.192],[0,5.66,.192]],.085,bright,14,6)
          cable([[j*2.71,3.965,.102],[j*2.325,4.529,.158],[j*1.303,4.476,.165],[j*.927,4.956,.17],[j*1.373,5.178,.146],[j*1.608,4.883,.184],[j*1.399,4.752,.159]],.061,gold,21,5)
          for(let k=0;k<8;k++)orb(j*(.36+k*.264),5.391-k*.059-.012*k*k,.21,.078,.089,.065,bright)
          // Small gilded winged figures on the corner pedestals.
          const pivot=j*4.29
          orb(pivot,.385,0,.317,.331,.291,bright)
          cyl(pivot,1.207,0,.261,1.354,bright,'gold',.138,12)
          orb(pivot,1.768,0,.232,.348,.164,gold,'gold',1)
          orb(pivot,2.138,0,.142,.169,.149,bright,'gold',1)
          for(const wing of [-1,1]){
            for(let f=0;f<4;f++){
              const span=new T.OctahedronGeometry(1)
              span.scale(.49-.063*f,.068,.057);span.rotateZ(wing*(.547-.119*f))
              add(span,'gold',f%2?bright:gold,pivot+wing*(.496-f*.055),2.037-f*.103,-.091)
            }
            cable([[pivot+wing*.13,1.816,0],[pivot+.27*j+wing*.069,1.747,.13],[pivot+.32*j,2.001,.19]],.055,gold,4,4)
          }
        }
      })
    }
  })
  // Finial and the cross at the peak of the canopy.
  box(0,19.79,14.37,.14,2.54,.14,bright,'gold')
  box(0,20.21,14.37,1.72,.148,.148,bright,'gold')
  for(const [x,y] of [[-.84,20.21],[.84,20.21],[0,21.01],[0,20.21]]){
    orb(x,y,14.37,.149,.148,.134,bright,'gold',1)
    orb(x,y,14.281,.062,.062,.066,bronze)
  }
  // Carved wood and the sculpted folds of the ivory drapery in the sanctuary.
  box(0,7.36,17.88,.281,5.64,.28,0x835935,'wood')
  box(0,8.54,17.88,3.3,.273,.28,0x835935,'wood')
  box(0,9.344,17.733,.54,.216,.078,ivory)
  for(let k=0;k<4;k++)box(-.165+.112*k,9.34,17.684,.026,.128,.026,umber)
  const figure=0x926044
  function segment(a,b,r,top,col,m='solid',n=8){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),delta=v.clone().sub(u)
    const g=new T.CylinderGeometry(top,r,delta.length(),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()))
    const mid=u.lerp(v,.5)
    add(g,m,col,mid.x,mid.y,mid.z)
  }
  local(0,0,17.53,0,()=>{
    orb(-.096,8.087,-.121,.203,.256,.195,0xc19368,'solid',2)
    orb(-.094,8.153,-.082,.238,.255,.234,dark,'solid',1)
    orb(-.114,7.944,-.25,.119,.132,.059,0x492f25,'solid',1)
    for(const s of [-1,1]){
      orb(-.079+.2*s,8.014,-.145,.056,.196,.107,dark,'solid',1)
      orb(-.097+.067*s,8.091,-.308,.036,.023,.021,dark,'solid')
    }
    cyl(0,7.939,0,.151,.417,figure,'solid',.134,11)
    const torso=new T.LatheGeometry([[.142,7.03],[.24,7.18],[.23,7.385],[.354,7.68],[.39,7.82],[.298,7.879],[.135,7.959]].map(([r,y])=>new T.Vector2(r,y)),14)
    torso.scale(1,1,.646);add(torso,'solid',figure,0,0,0)
    const cloth=new T.CylinderGeometry(.25,.346,.422,20,4,true),p=cloth.attributes.position
    for(let k=0;k<p.count;k++){
      const u=k%21*PI/10,fold=1+.072*Math.sin(9*u+p.getY(k)*6)
      p.setXYZ(k,p.getX(k)*fold,p.getY(k)+.103*p.getX(k)-.074*Math.cos(u*2),p.getZ(k)*fold*.766)
    }
    cloth.computeVertexNormals()
    add(cloth,'solid',ivory,0,7.019,-.034)
    const drape=new T.OctahedronGeometry(.183)
    drape.scale(.584,1.873,.444);drape.rotateZ(-.33)
    add(drape,'solid',cream,.251,6.962,-.203)
    for(const s of [-1,1]){
      orb(s*.353,7.835,0,.136,.124,.136,figure,'solid',1)
      segment([s*.329,7.828,0],[s*.865,8.133,.029],.117,.083,figure)
      segment([s*.865,8.133,.029],[s*1.098,8.27,.061],.087,.095,figure)
      segment([s*1.098,8.27,.061],[s*1.409,8.507,.114],.091,.052,figure)
      orb(s*1.448,8.543,.114,.111,.079,.057,figure,'solid',1)
      segment([s*.155,6.917,0],[s*.135,6.12,-.135],.143,.094,figure)
      orb(s*.135,6.121,-.134,.105,.112,.1,figure,'solid',1)
      segment([s*.135,6.112,-.13],[.039*s,5.466,.055],.098,.057,figure)
      orb(s*.049,5.409,.034,.093,.154,.133,figure,'solid',1)
    }
  })
  for(let i=0;i<4;i++){
    box(0,.83+i*.22,17+i*.57,7.2-i*.6,.24,6.92-i*.48,0x8b5748,'wood')
    box(0,.934+i*.22,13.56+i*.81,7.26-i*.6,.055,.154,0xbc815c,'wood')
  }
  box(0,2.56,17.25,3.92,2.04,1.94,bronze,'gold')
  for(const y of [1.74,3.58]){
    box(0,y,17.25,4.28,.23,2.22,bright,'gold')
    relief('medal',0,y,16.128,4.22,.177,white,0,PI)
  }
  box(0,4.13,17.24,1.23,1.14,1.26,gold,'gold')
  relief('door',0,4.13,16.593,1.12,1.123,white,0,PI)
  cyl(0,4.88,17.24,.889,.39,bright,'gold',.4,8)
  rolled(0,4.741,17.24,.801,.049)
  orb(0,5.131,17.24,.116,.132,.116,bright)
  for(const x of [-1.22,0,1.22]){
    box(x,2.391,16.14,.84,1.08,.11,0x251613)
    local(x,2.939,16.082,PI,()=>{
      arc(0,0,0,.42,.42,0x231207)
      arc(0,0,.039,.507,.092,bright,'gold',PI,18)
      for(const j of [-1,1]){
        cyl(j*.475,-.52,.051,.056,1.035,gold,'gold',.047,8)
        cyl(j*.475,-.031,.051,.061,.13,bright,'gold',.096,8)
        cyl(j*.475,-1.052,.051,.087,.08,bright,'gold',.054,8)
      }
      cyl(0,-.673,.054,.245,.648,bright,'gold',.149)
      orb(0,-.216,.054,.127,.144,.116,bright,'gold',1)
      for(let k=0;k<6;k++){
        const a=k*tau/6
        segment([Math.sin(a)*.146,-.383,.061+Math.cos(a)*.146],[Math.sin(a+.406)*.216,-.99,.061+Math.cos(a+.406)*.216],.031,.046,gold,'gold',5)
      }
    })
  }
  // Linen covers the altar mensa. A folded edge hangs down on three sides.
  pool(0,.762,10.6,8.6,3.6,0x1b0e12,'shadow')
  box(0,1.836,10.6,4.772,.154,1.687,0x926d56,'wood')
  box(0,1.953,10.6,4.886,.077,1.76,0xfbf7f3)
  for(const s of [-1,1]){
    box(s*1.85,1.22,10.6,.18,1.09,1.26,0xeadbd0)
    for(const k of [-1,1]){
      cyl(s*1.68,1.256,10.6+k*.502,.063,1.062,bronze,'gold',.087,8)
      cyl(s*1.68,.783,10.6+k*.502,.113,.093,gold,'gold',.09,8)
    }
  }
  function linen(width,length,n){
    const g=new T.PlaneGeometry(width,length,n,6),p=g.attributes.position
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),t=Math.max(0,.5-p.getY(k)/length)
      const a=.5+Math.cos(x*21)*.21+.23*Math.sin(x*36.9)
      p.setXYZ(k,x+Math.sign(x)*t*.042,-length*t*(1+.112*a),a*.062*Math.sqrt(t))
    }
    g.computeVertexNormals();add(g,'solid',0xfffbfe,0,0,0)
  }
  local(0,1.986,9.717,PI,()=>linen(4.897,.268,68))
  for(const s of [-1,1])local(s*2.445,1.986,10.6,s*PI/2,()=>linen(1.763,.816,38))
  box(0,1.838,9.641,.046,.192,.01,bright,'gold')
  box(0,1.864,9.641,.164,.032,.01,bright,'gold')
  // Foliage is built from curved pointed ribbons. Flowers have five outer
  // petals, a second inner corolla and a contrasting pollen disk.
  function bouquet(x,y,z,size,full=true){
    local(x,y,z,0,()=>{
      const count=full?23:16
      function blade(a,r,start,reach,fall,w,col){
        const g=new T.PlaneGeometry(1,1,2,4),p=g.attributes.position
        for(let i=0;i<p.count;i++){
          const t=p.getY(i)+.5,v=p.getX(i)
          p.setXYZ(i,w*v*(.02+Math.sin(PI*t)),start+t*reach-t*t*fall-Math.abs(v)*w*.38,r*t)
        }
        g.rotateY(a);g.computeVertexNormals()
        add(g,'solid',col,0,0,0)
      }
      for(let j=0;j<count;j++){
        const a=j*2.399,r=(.48+rand()*.51)*size
        blade(a,r,-.03*size,(.4+rand()*.9)*size,(.678+rand()*.83)*size,(.096+rand()*.148)*size,[0x364d21,0x648538,0x899c4f][j%3])
        if(j%4===0)blade(a,r*.65,-size*.06,(1.41+rand()*.35)*size,size*.489,size*.056,0x788741)
      }
      for(let j=0;j<count;j++){
        const b=j*2.4,r=size*(.167+rand()*.63),h=size*(1.13-r/size*.81+rand()*.6)
        const u=Math.cos(b)*r,v=Math.sin(b)*r,rad=size*(.082+rand()*.076)
        segment([0,0,0],[u,h,v],.014,.008,0x6d842e,'solid',4)
        const petal=[0xfeca39,0xffe25c,0xfffae1,0xfff9d8][j%4]
        local(u,h,v,b*.26,()=>{
          for(let k=0;k<5;k++){
            const a=tau*k/5
            const g=new T.OctahedronGeometry(rad)
            g.scale(.463,.691,.301);g.rotateX(.24);g.rotateZ(a)
            add(g,'solid',petal,-Math.sin(a)*rad*.54,Math.cos(a)*rad*.54,0)
          }
          orb(0,0,-rad*.26,rad*.59,rad*.59,rad*.46,petal,'solid')
          orb(0,.02,-rad*.69,rad*.299,rad*.292,rad*.21,0xec9d21,'solid')
        })
      }
    })
  }
  for(const s of [-1,1]){
    const x=s*5.648
    pool(x,.74,10.107,3.762,3.12,0x261816,'shadow')
    box(x,1.58,10.107,1.474,1.711,1.299,0xf0d9ca,'stone')
    box(x,2.448,10.107,1.653,.131,1.437,cream)
    box(x,.866,10.107,1.612,.277,1.373,cream)
    box(x,1.579,9.434,.087,1.135,.035,bronze,'gold')
    box(x,1.758,9.434,.684,.099,.035,bronze,'gold')
    for(const [z,a,r] of [[8.058,4.021,.891],[11.65,3.716,.769],[16.01,2.348,.659]]){
      pool(a*s,.734,z,2.33,2.36,0x170e08,'shadow')
      cyl(a*s,.821,z,.392,.164,bronze,'gold',.35,12)
      cyl(a*s,1.129,z,.148,.536,gold,'gold',.11)
      cyl(a*s,1.606,z,.237,.55,bronze,'gold',.43,16)
      wrap('leaf',a*s,1.621,z,.251,.506,.441)
      rolled(a*s,1.861,z,.43,.03)
      bouquet(a*s,1.836,z,r,z<10)
    }
    for(const k of [-1,0,1]){
      const x=s*(2.601+.37*k),z=13.034+.381*k,y=3.337+.43*k
      cyl(x,(y+.72)/2,z,.038,y-.72,bronze,'gold',.053,8)
      cyl(x,y-.056,z,.098,.24,gold,'gold',.183,10)
      cyl(x,y+.026,z,.21,.071,bright,'gold',.212,10)
      cyl(x,y+.375,z,.083,.634,0xfff7e4)
      cyl(x,y+.824,z,.05,.24,0xfff8c8,'flat',.004,5)
      panel(x,y+.834,z-.052,.796,.961,0xe6a852,'glow',0,PI)
      panel(x,y+.83,z-.053,2.51,2.91,0x391d0f,'glow',0,PI)
    }
  }
  parts=room
  // East entrance, with the central bronze door leaves swung into the porch.
  local(0,0,-65.74,0,()=>{
    for(const s of [-1,1]){
      box(s*13.77,12.1,0,18.46,24.2,.46,0xe9cda9)
      box(s*5.24,4.62,.36,1.14,9.24,1.06,0xc6ae9b,'stone')
      for(const dx of [4.67,5.08,5.49]){
        cyl(s*dx,4.37,.94,.19,8.66,0xffdecf,'stone')
        cyl(s*dx,8.66,.94,.22,.32,gold,'gold',.29)
      }
      // Five chased panels on each leaf with a heavy hinge strap, studs,
      // a turned bronze pull and a cast ring. Interior width remains clear.
      local(s*4.55,0,2.62,-s*PI/2,()=>{
        const patina=0x35625f,edge=0x192f35
        box(0,4.27,0,4.41,8.54,.154,edge)
        for(let j=-1;j<5;j++){
          const y=.284+(j+1)*1.61
          box(0,y,.117,4.398,.116,.113,patina)
          box(0,y+.061,.153,4.246,.022,.077,0x805934,'gold')
        }
        box(0,4.27,.136,3.906,8.349,.091,patina)
        for(const u of [-1,1]){
          const x=1.997*u
          box(x,4.244,.162,.186,8.458,.139,0x294043)
          box(x,4.244,.259,.061,8.438,.055,bronze,'gold')
          for(let i=0;i<5;i++){
            const y=1.063+i*1.612
            box(u*.93,y,.187,1.732,1.518,.109,edge)
            box(u*.93,y,.237,1.527,1.438,.151,bronze,'gold')
            relief((i+(u>0?1:0)+(s>0?1:0))%2?'door':'doorB',u*.93,y,.322,1.581,1.469,0xd2bcaa)
            for(const dir of [-1,1]){
              box(u*.93+dir*.796,y,.281,.031,1.41,.053,patina)
              box(u*.93,y+dir*.745,.281,1.61,.028,.053,patina)
              orb(x,y+dir*.451,.309,.059,.059,.054,bright)
            }
            if(i%2===0)orb(u*.93,y,.336,.075,.075,.048,gold,'gold',1)
          }
        }
        box(0,4.27,.248,.122,8.374,.094,edge)
        for(const u of [-1,1])box(u*.044,4.27,.301,.021,8.283,.019,gold,'gold')
        for(let k=0;k<7;k++)orb(0,.423+1.263*k,.349,.057,.057,.037,gold)
        const handle=s*1.999
        box(handle,1.937,.306,.204,1.296,.044,edge)
        for(const y of [1.416,2.387])cyl(handle,y,.381,.078,.101,bronze,'gold',.083,8)
        cable([[handle,1.416,.314],[handle,1.428,.487],[handle,1.619,.526],[handle,2.239,.526],[handle,2.387,.49],[handle,2.387,.317]],.047,bright,11,7)
        for(const y of [1.641,2.212])rolled(handle,y,.526,.055,.013,gold,9)
        const ring=new T.TorusGeometry(.154,.024,5,17)
        add(ring,'gold',gold,handle,2.642,.39)
        for(const y of [.843,3.477,6.32,8.039]){
          box(-s*1.82,y,.299,.629,.109,.113,edge)
          cyl(-s*2.153,y,.288,.088,.519,bronze,'gold',.092,8)
        }
      })
      lightWindow(s*15,14.4,.28,6.7,10.16,s>0?1:0)
    }
    arch(0,8.65,0,4.55,15.55,1.47,0xd8b995)
    roseWindow(0,17.54,.85,3.86)
    for(const [r,t,z,col] of [[5.56,.72,.83,umber],[5.38,.38,.88,ivory],[5.06,.19,.93,bright]])arc(0,8.65,z,r,t,col)
    border('medal',0,8.65,.946,5.251,.261)
    border('medal',0,17.54,.985,4.402,.421,tau,64)
    for(const s of [-1,1]){
      for(const dx of [4.67,5.08,5.49])wrap('leaf',s*dx,8.526,.939,.234,.514,.386,white,12)
      box(s*5.121,8.855,.923,1.734,.189,1.013,ivory)
      box(s*5.121,.31,.92,1.611,.624,1.244,bone,'stone')
      box(s*7.18,4.236,.68,2.593,8.491,.819,0xcea390,'stone')
      box(s*7.18,8.591,.68,2.772,.279,1.117,cream)
      box(s*7.18,1.217,.68,2.689,2.439,1.201,umber,'wood')
      relief('vine',s*7.18,2.185,1.296,2.482,.382)
    }
    box(0,23.28,1.48,47,.92,3.07,ivory)
    panel(0,7.9,1.27,18.6,18.6,0x443421,'glow')
  })
  // Shafts of light and the elongated projections of the window mullions.
  function shaft(x,z,length,angle) {
    const g=new T.PlaneGeometry(1,1),p=g.attributes.position
    for(let i=0;i<4;i++){
      const h=i<2?1:0,side=i%2===0?-1:1
      p.setXYZ(i,x-h*length+side*.41,h*length+.06,z+h*angle+(2.25-h*.84)*side)
    }
    add(g,'mist',0x392b1e,0,0,0)
    local(x,.021,z,Math.atan2(angle,length),()=>{
      pool(0,0,0,21.72,8.1,0x634932)
      for(let j=-1;j<=1;j++){
        for(const k of [-1,1]){
          panel(k*3.31,0,j*1.159,6.29,1.01,0x261d18,'glow',-PI/2)
        }
      }
      pool(1.6,0,2.04,6.68,.56,0x381d1c)
      pool(-1.1,0,-1.79,9.54,.72,0x1e2044)
    })
  }
  for(const z of [-53,-38.5,-24.1,-9.35,3.4,14.8]){
    shaft(.39,z,22.6,9.36)
  }
  pool(0,.033,-63.2,13.5,21.1,0xb69467)
  // Reuse the material batches, with higher-cost chancel meshes separated
  // so the batched scene can omit everything behind the run camera.
  for(const [group,collection] of [[root,room],[sanctuary,chancel]])for(const [name,pieces] of collection){
    if(!pieces.length) continue
    const mesh=new T.Mesh(mergeGeometries(pieces),mat[name])
    mesh.name=(group===root?'Nave':'Apse')+' · '+name
    if(name==='shadow')mesh.renderOrder=1
    if(name==='mist'||name==='glow')mesh.renderOrder=2
    group.add(mesh)
    for(const g of pieces)g.dispose()
  }
  return root
}
