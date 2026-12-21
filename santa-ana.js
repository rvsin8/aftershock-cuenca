// Calle Santa Ana, on the north flank of the Catedral Nueva. The alley uses
// the same projection as mapped.json and the Seminario San Luis relation.
// All local triples below are [south, east, elevation], in metres.
// Visual references on Wikimedia Commons
//   File:Cuenca_Calle_Santa_Ana_seen_from_the_west.jpg
//   File:Calle_Santa_Ana_.jpg
// The paving, prints, businesses and signs are original interpretations.
// Geometry and textures are built locally. No photographs are embedded.
import * as T from 'three'
import {Batch} from './city.js'

const {PI,sin,cos}=Math, tau=2*PI
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
function generator(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const streetWall=d=>-28.23+.48*(d-62.83)/72.8
const churchWall=d=>d>52.43?-24:-23.121
const drainLine=d=>streetWall(d)+.986
const pos=([x,d,y])=>[x,y,-d]

function paint(w,h,draw,tile=false){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d',{willReadFrequently:true}))
  const map=new T.CanvasTexture(c)
  map.anisotropy=8
  map.colorSpace=T.SRGBColorSpace
  if(tile)map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
function grain(c,seed,amount){
  const img=c.getImageData(0,0,c.canvas.width,c.canvas.height)
  const data=img.data
  for(let k=0;k<data.length;k+=4){
    seed=Math.imul(1664525,seed)+1013904223|0
    const q=amount*(seed/4294967296)
    data[k]+=q;data[k+1]+=q;data[k+2]+=q
  }
  c.putImageData(img,0,0)
}

// Fine pits and mineral patches on the plinths, steps and terracotta.
function cantera(){
  return paint(512,512,c=>{
    const r=generator(11538)
    c.fillStyle='#efefed';c.fillRect(0,0,512,512)
    for(let k=0;k<670;k++){
      const u=r()*512,v=r()*512,rad=5+r()*46
      const g=c.createRadialGradient(u,v,.1,u,v,rad)
      g.addColorStop(0,k%3?'#5e5b531d':'#fff6df60')
      g.addColorStop(1,'#9a938100')
      c.fillStyle=g;c.fillRect(u-rad,v-rad,2*rad,2*rad)
    }
    for(let k=0;k<7100;k++){
      const x=r()*512,y=r()*512,s=.31+r()**5*2.9
      c.fillStyle=k%5?'#41352845':'#574e4267'
      c.fillRect(x,y,s*.91,s)
      c.fillStyle='#fdfaf6a1';c.fillRect(x+.13,y+s,s,.73)
    }
    grain(c,51573,41)
  },true)
}

// Two adjacent strips of one atlas cover the length of the street. Ground
// shadows belong to this surface, including the footprints of each prop.
const west=-34.63,east=64.34,span=(east-west)/2,x0=-30.77
function paving(shadows){
  return paint(1024,4096,c=>{
    for(let part=0;part<2;part++){
      const r=generator(19852),sx=64,sy=4096/span
      c.save()
      c.beginPath();c.rect(part*512,0,512,4096);c.clip()
      c.setTransform(sx,0,0,-sy,part*512-x0*sx,(west+(part+1)*span)*sy)
      const rect=(x,d,w,h,col)=>{c.fillStyle=col;c.fillRect(x,d,w,h)}
      function shade(x,d,w,h,col){
        c.save();c.translate(x,d);c.scale(w,h)
        const g=c.createRadialGradient(0,0,.01,0,0,1)
        g.addColorStop(0,col);g.addColorStop(.52,col.slice(0,7)+'4b');g.addColorStop(1,'#15161d00')
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
      }
      rect(x0,west-1,8,102,'#423f40')
      const pitch=.733
      for(let j=0;j<139;j++){
        const d=east-j*pitch
        // Shallow coping bands are pale pink, ivory and faded ochre.
        for(let i=0;i<16;i++){
          const x=x0+i*.5
          rect(x,d,.496,.035,['#cbc0ad','#cdad9d','#b3917d','#dcd0c0'][Math.floor(r()*4)])
        }
        for(let k=0;k<2;k++){
          const y=d+.042+k*(pitch-.043)/2
          let x=x0-r()*.68
          while(x<x0+8){
            const w=.518+r()*.496,h=(pitch-.043)/2
            const shade=98+r()*24,shift=r()*10-5
            rect(x+.006,y+.004,w-.011,h-.008,'rgb('+(shade+shift)+','+(shade-1.8)+','+(shade-shift-3)+')')
            rect(x,y+.009,w,.009,'#f5e3be55')
            rect(x+w-.016,y+.009,.011,h-.021,'#fcf6dd42')
            rect(x,y+h-.018,w,.013,'#20171362')
            if(r()<.15)rect(x+w-.06,y+h-.026,.049,.028,'#38333583')
            x+=w
          }
        }
      }
      for(let i=0;i<5500;i++){
        const x=x0+r()*8,d=west+r()*100
        rect(x,d,.008+r()*.064,.009+r()*.033,r()<.5?'#fce6ca39':'#23191742')
      }
      // The channel runs along the storefronts, edged with narrow stone.
      c.save();c.translate(drainLine(0),0);c.transform(1,0,.48/72.8,1,0,0)
      rect(-.191,west-1,.382,103,'#342e30')
      for(let j=0;j<350;j++){
        const d=east-j*.291
        rect(-.129,d+.008,.258,.277,r()<.55?'#625b58':'#6a6465')
        rect(-.129,d+.008,.258,.016,'#d2c1a667')
        for(const s of [-1,1])rect(s*.161-.023,d,.046,.286,j%5?'#c0ad94':'#cbb6a4')
      }
      c.restore()
      // Water collects along the lips of the channel. Bits of moss
      // grow in the darker joints and fallen leaves gather near the pots.
      for(let i=0;i<1580;i++){
        const d=west+100*r(),x=drainLine(d)+(r()<.5?1:-1)*(.125+r()*.036)
        rect(x,d,.006+r()*.024,.017+r()**3*.208,i%3?'#53613a69':'#24292470')
      }
      for(let [x,d,w,h] of shadows)for(let j=0;j<6;j++){
        const a=tau*r(),s=.023+r()**3*.05
        c.save();c.translate(x+w*(r()*3-1),d+h*(r()*2-1));c.rotate(a)
        c.beginPath();c.ellipse(0,0,s,.391*s,0,0,tau)
        c.fillStyle=['#794426af','#d5984abd','#8f985fab','#344139a0'][j%4];c.fill()
        rect(-s,0,1.91*s,.006,'#362e2664')
        c.restore()
      }
      // Cool shadow on the shaded side, soft raking sunlight at the entrance.
      for(let i=0;i<136;i++){
        const d=west+i*.737,x=streetWall(d)
        const g=c.createLinearGradient(x,0,churchWall(d),0)
        g.addColorStop(0,'#171921b8');g.addColorStop(.17,'#1720325c')
        g.addColorStop(.57,'#25365a29');g.addColorStop(.8,'#28273824')
        g.addColorStop(1,'#120e17bc')
        rect(x0,d,8,.743,g)
      }
      for(let j=0;j<7;j++)shade(-23.68,52.43-j*14.462,1.32,2.03,'#271e1e99')
      for(let [x,d,w,h,opacity] of shadows){
        shade(x+.13*w,d+.16*h,w*1.49,h*1.64,'#24223587')
        shade(x,d,w,h,opacity||'#171821cd')
        if(w<.65)shade(x,d,.71*w,.77*h,'#171721bd')
      }
      const light=c.createLinearGradient(0,east-5,0,east)
      light.addColorStop(0,'#eac89d00');light.addColorStop(1,'#ecc4a21f')
      rect(x0,east-5,8,5,light)
      c.restore()
    }
    grain(c,64812,36)
  })
}

// Wood, shopfronts, the ceramic street plate and a set of miniature city
// illustrations occupy the same sheet. The illustrations are drawn here.
function artSheet(){
  const cells={},r=generator(4874)
  const map=paint(2048,2048,c=>{
    const rect=(x,y,w,h,s)=>{c.fillStyle=s;c.fillRect(x,y,w,h)}
    const stroke=(x,y,w,h,s,k)=>{c.lineWidth=k;c.strokeStyle=s;c.strokeRect(x,y,w,h)}
    function oval(x,y,a,b,s,line=0,angle=0){
      c.beginPath();c.ellipse(x,y,a,b,angle,0,tau)
      if(line){c.lineWidth=line;c.strokeStyle=s;c.stroke()}
      else{c.fillStyle=s;c.fill()}
    }
    function label(t,x,y,k,color,w=460,font='Georgia,serif'){
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font=k+'px '+font
      c.fillText(t,x,y,w)
    }
    function cell(name,x,y,w,h,fn){
      c.save();c.translate(x,y)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      fn(w,h);c.restore()
      const l=(x+2)/2048,b=1-(y+h-2)/2048,d=(x+w-2)/2048,t=1-(y+2)/2048
      cells[name]=[l,b,d,b,d,t,l,t]
    }
    function grad(y,h,s,t){
      const g=c.createLinearGradient(0,y,0,y+h)
      g.addColorStop(0,s);g.addColorStop(1,t);return g
    }
    for(let i=0;i<3;i++)cell('sign'+i,i*512,0,512,512,()=>{
      const edge='#d99e54',ivory='#fbe5b5',bg=['#162728','#6c2a23','#153152'][i]
      oval(256,256,254,254,'#151512')
      for(const [a,color] of [[242,edge],[232,bg]])oval(256,256,a,a,color)
      oval(256,256,219,219,ivory,2)
      for(let j=0;j<72;j++){
        const a=j*tau/72
        oval(256+224*cos(a),256+224*sin(a),2.4,2.4,edge)
      }
      label(['Café','Cerámica','Tejidos'][i],256,126,i?57:78,ivory,316)
      if(i===0){
        oval(324,263,37,31,edge,10)
        oval(256,332,104,13,ivory)
        oval(256,253,71,75,ivory)
        rect(159,179,176,61,bg)
        oval(256,239,71,13,edge);oval(256,239,63,9,'#5b3728')
        for(const x of [235,260,283]){
          c.beginPath();c.moveTo(x,218);c.bezierCurveTo(x+17,202,x-21,189,x-2,169)
          c.strokeStyle=ivory;c.lineWidth=5;c.stroke()
        }
      }else if(i===1){
        oval(256,273,77,74,ivory)
        rect(222,175,68,49,ivory);rect(210,164,92,13,edge)
        for(let j=0;j<5;j++)rect(187,247+j*9,137,4,bg)
        for(let j=-2;j<=2;j++)oval(256+j*27,265,7,7,edge)
      }else{
        for(let i=0;i<6;i++){
          c.lineWidth=6;c.strokeStyle=i%2?ivory:edge
          c.beginPath()
          for(let j=-4;j<=4;j++)c.lineTo(256+j*25,180+22*i+(j%2?32:0))
          c.stroke()
        }
      }
      label(['SANTA ANA','CUENCA','DEL AZUAY'][i],256,391,38,ivory,282,'Strong,sans-serif')
    })
    cell('menu',1536,0,512,512,()=>{
      rect(0,0,512,512,'#192525');stroke(18,19,476,474,'#d2c3a4',3)
      label('Café',256,83,88,'#f1c273')
      rect(89,139,334,3,'#dfcfae')
      for(const [i,t] of ['Café pasado','Chocolate','Humitas','Dulces de Cuenca'].entries()){
        label(t,256,201+i*74,44,'#efe9d9',412)
      }
    })
    const names=['CATEDRAL NUEVA','BARRANCO','EL SAGRARIO']
    for(let i=0;i<3;i++)cell('city'+i,i*512,512,512,352,()=>{
      const sky=['#8aafb0','#a9b9ba','#e0a763'][i]
      rect(0,0,512,352,'#e9e1d2')
      rect(16,17,480,271,grad(17,271,sky,'#fecc9e'))
      for(let k=0;k<28;k++)oval(78+r()*345,51+r()*75,22+r()*48,3+9*r(),'#f1ebde3e')
      for(let j=0;j<4;j++){
        c.beginPath();c.moveTo(16,276)
        for(let u=16;u<=496;u+=4)c.lineTo(u,99+j*29+28*sin(u*.021+3*j)+31*sin(u*.011+j)+r()*4)
        c.lineTo(496,275);c.closePath();c.fillStyle=['#778591','#676c7c','#6b7679','#394a49'][j];c.fill()
      }
      for(let j=0;j<14;j++){
        const x=17+34*j,h=27+49*r()
        rect(x,263-h,34,h,['#b35630','#d8a873','#c3894d','#fbe5be'][j%4])
        rect(x,263-h,35,6,'#814735')
        for(const a of [4,19])rect(x+a,272-h,7,12,'#303a43')
      }
      if(i!==1){
        const wall=i===0?'#ce845d':'#f7e8cb'
        const count=i===0?3:1
        for(let j=0;j<count;j++){
          let x=256+(j-(count-1)*.5)*87,y=j===1||i===2?87:116
          const radius=i===0?41:33
          oval(x,y,radius,radius,i===2?'#4b766a':'#3c738e')
          for(let k=-1;k<=1;k++)oval(x+k*8,y,11,34,'#d8ced3',2)
          rect(x-radius,y,radius*2,176-y,wall)
          rect(x-5,y-radius-12,10,16,wall)
          rect(x-1.4,y-radius-25,3,18,'#674331');rect(x-6.5,y-radius-20,13,3,'#674331')
          rect(x-radius,y,2*radius,6,'#503c2d')
          for(let k=-2;k<=2;k++)rect(x+12*k-3,y+11,7,26,'#422927')
        }
        rect(89,155,334,107,wall)
        for(let k=0;k<=7;k++){
          rect(96+k*42,155,6,107,'#663a29')
          oval(118+k*42,211,12,18,'#3b3332');rect(106+k*42,211,24,44,'#3b3332')
        }
        rect(85,151,342,7,'#874628')
      }else{
        for(let k=0;k<16;k++){
          const x=39+r()*389
          oval(x,232,10+r()*25,15+r()*21,'#45583f')
        }
        rect(16,256,480,32,'#6d979c')
        for(let k=0;k<62;k++)rect(29+r()*391,259+r()*23,14+r()*36,2,'#e5e2bc8d')
      }
      label(names[i],256,321,27,'#493830',391,'Strong,sans-serif')
    })
    cell('plaque',1536,512,512,192,()=>{
      rect(0,0,512,192,'#d5b193')
      stroke(9,9,494,174,'#66504a',2)
      label('CALLE',256,57,54,'#332823')
      label('SANTA ANA',256,132,77,'#281c17')
      for(const x of [23,489])for(const y of [25,167]){
        oval(x,y,9,9,'#493324');oval(x-2,y-2,5,6,'#e9c296')
      }
    })
    cell('drain',1536,704,512,176,()=>{
      rect(0,0,512,176,'#373233');stroke(7,8,498,159,'#85786c',10)
      for(let i=0;i<16;i++){
        const x=23+i*30
        rect(x,23,20,130,'#171416');rect(x+15,24,6,128,'#5a4d44')
        rect(x+21,21,3,134,'#a3957e')
      }
      rect(20,79,472,11,'#73685d')
    })
    // Cabinets of glazed earthenware, the pastry counter and panelled doors.
    for(let i=0;i<4;i++)cell('shop'+i,i*512,896,512,672,()=>{
      const wood=i===3?'#285054':'#56311d'
      rect(0,0,512,672,grad(0,672,'#170f10','#422a20'))
      if(i<3){
        for(let j=0;j<4;j++){
          const y=125+j*122
          rect(0,y-103,512,98,grad(y-103,100,'#ad7840','#422313'))
          for(let k=0;k<8;k++){
            const x=34+62*k
            if(i===0){
              const h=r()*51+34
              rect(x-23,y-h,43,h-9,['#e9d99c','#916b4e','#3d826b','#ae553f'][k%4])
              rect(x-24,y-h-8,46,11,'#543f26')
              rect(x-16,y-h*.63,29,h*.36,'#e9dbbf')
              oval(x-1,y-h*.44,8,5,'#754433')
            }else if(i===1){
              const col=['#236465','#c47242','#ffecb0','#608c85','#d59664'][Math.floor(5*r())]
              const h=r()*34+35
              oval(x,y-h/2-7,27,h/2,col);rect(x-12,y-h-19,24,21,col)
              rect(x-14,y-h-25,28,8,'#ddd0ac')
              oval(x-13,y-h/2-10,5,12,'#ffefd85a')
              for(let l=-1;l<=1;l++)rect(x-23,y-h/2-8+l*7,46,3,'#f7da84')
            }else for(let l=0;l<4;l++){
              rect(x-26,y-75+l*17,52,15,['#a4452c','#366661','#b28551','#813a4b'][(k+l)%4])
              rect(x-21,y-75+l*17,3,15,'#fbdeab')
            }
          }
          rect(0,y-8,512,16,wood);rect(0,y-9,512,4,'#d49750')
        }
        rect(0,0,512,504,grad(0,504,'#06142148','#130e1585'))
        c.beginPath();c.moveTo(0,0);c.lineTo(512,0);c.lineTo(512,175);c.lineTo(0,385);c.fillStyle='#becfdd21';c.fill()
      }
      for(let s of [0,256]){
        const n=i===3?4:1
        for(let j=0;j<n;j++){
          const y=504-167*j
          rect(s,y,256,167,wood);stroke(s+19,y+19,218,128,'#261e18',12)
          stroke(s+30,y+30,196,106,'#fcd69e57',7)
        }
        rect(s,0,14,672,'#291b12');rect(s+11,0,4,671,'#a1754b')
        rect(s+243,0,13,672,wood)
      }
    })
    cell('sash',0,1568,512,480,()=>{
      rect(0,0,512,480,grad(0,480,'#637e8d','#231d1b'))
      rect(19,17,474,445,'#0e142171')
      for(let i=0;i<=6;i++)rect(i*85-5,0,10,480,'#382720')
      for(let i=0;i<=4;i++)rect(0,i*120-6,512,12,'#36251b')
      stroke(8,9,496,462,'#442a20',16)
      for(let i=0;i<60;i++)rect(r()*512,r()*410,3+r()*12,37+r()*41,'#ffd5a213')
    })
    for(let j=0;j<2;j++)cell(j?'flowers':'leaves',512+512*j,1568,512,480,()=>{
      for(let k=0;k<191;k++){
        const a=r()*tau,rad=Math.sqrt(r())
        const x=256+193*rad*cos(a),y=240+192*rad*sin(a)
        const lum=21+19*r()-y*.023
        for(let a=0;a<22;a++){
          const u=x+r()*58-29,v=y+52*r()-26,t=r()*PI
          const color='hsl('+(73+r()*52)+',40%,'+(lum+r()*13)+'%)'
          oval(u,v,4+r()*8,2+r()*4,color,0,t)
          oval(u,v-1,5,1,'#dad67561',0,t)
        }
        if(j&&k>53){
          const col=['#cc2e47','#a62758','#f3625e','#e789a2','#ede4d7'][k%5]
          for(let t=0;t<5;t++)oval(x+sin(t*tau/5)*6,y+cos(t*tau/5)*6,5.1,4.6,col)
          oval(x,y,3,3,'#e5b444')
        }
      }
    })
    cell('vase',1536,1568,512,480,()=>{
      rect(0,0,512,480,'#cd764d')
      for(let k=0;k<1100;k++)rect(r()*512,r()*480,r()*36,1+r()*2,k%2?'#6f302444':'#ffdfa643')
      for(let y of [15,29,427,454])rect(0,y,512,3,'#fdc5979b')
      label('CUENCA',256,164,53,'#fff5df',292,'Strong,sans-serif')
      for(let s of [-1,1]){
        rect(256+s*132-18,162,36,4,'#f8e2c7')
      }
    })
    grain(c,17039,17)
  })
  return {map,cells}
}

function lampMap(){
  return paint(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    for(let [x,s] of [[0,'#fffbea'],[.1,'#fff6cd'],[.17,'#ffc867c9'],[.32,'#ff984248'],[1,'#ef6b0000']])g.addColorStop(x,s)
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
}

function decorate(group){
  const r=generator(44289),pick=list=>list[Math.floor(r()*list.length)]
  const mineral=cantera(),{map,cells}=artSheet(),shadows=[]
  const both={vertexColors:true,side:T.DoubleSide}
  const materials={
    floor:new T.MeshPhongMaterial({...both,map:mineral,specular:0x170f0a,shininess:9}),
    stone:new T.MeshPhongMaterial({...both,map:mineral,bumpMap:mineral,bumpScale:.021,specular:0x171512,shininess:17}),
    detail:new T.MeshPhongMaterial({...both,specular:0x2c2825,shininess:24}),
    painted:new T.MeshLambertMaterial({...both,map,alphaTest:.38}),
    fabric:new T.MeshLambertMaterial(both),
    lights:new T.MeshBasicMaterial({...both,map:lampMap(),blending:T.AdditiveBlending,transparent:true,
      opacity:.86,depthWrite:false,toneMapped:false,forceSinglePass:true})
  }
  const b=Object.fromEntries(Object.entries(materials).map(([name,m])=>[name,new Batch(m)]))
  const ink=0x292526,wood=0x482a21,oak=0x67412c,gold=0xc69953,iron=0x43454a
  const gray=0x827c73,white=0xeee6dc,cream=0xfef5e7
  const uv=[0,0,1,0,1,1,0,1]
  function face(key,verts,color,coords=null,shade=1){
    if(key==='stone'){
      const length=(a,q)=>Math.hypot(a[0]-q[0],a[1]-q[1],a[2]-q[2])
      const u=length(verts[0],verts[1])*.797,v=length(verts[0],verts.at(-1))*.797
      const x=r(),y=r()
      coords=[x,y,x+u,y,x+u,y+v,x,y+v]
      if(verts.length===3)coords.length=6
    }
    b[key].face(verts.map(pos),color,coords,typeof shade==='number'?[shade,shade,shade,shade]:shade)
  }
  function box(x,d,y,w,l,h,col,m='detail'){
    const layer=a=>[[x-w/2,d-l/2,a],[x+w/2,d-l/2,a],[x+w/2,d+l/2,a],[x-w/2,d+l/2,a]]
    const p=layer(y),q=layer(y+h)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(m,[p[i],p[j],q[j],q[i]],col,null,[.74,.74,1,1])
    }
    face(m,q,col)
    if(y>.11)face(m,p.reverse(),col,null,.56)
  }
  // Positive hand is the shop wall, negative hand is the cathedral wall.
  // A small slope follows the measured seminary wall.
  function wall(x,d,y,w,h,col,key='detail',image,hand=1,slope=0,gain=[.74,.74,1,1]){
    const p=(a,k)=>[x+slope*a*w,d+a*w,y+k*h]
    const s=hand*.5
    face(key,[p(-s,0),p(s,0),p(s,1),p(-s,1)],col,cells[image],gain)
  }
  function across(x,d,y,w,h,image,col=0xffffff,hand=1){
    const p=(a,k)=>[x-a*w,d,y+k*h]
    const s=hand*.5
    face('painted',[p(-s,0),p(s,0),p(s,1),p(-s,1)],col,cells[image])
  }
  function rod(a,q,r0,c,n=6,r1=r0,m='detail'){
    const x=q[0]-a[0],d=q[1]-a[1],y=q[2]-a[2]
    const L=Math.hypot(x,d,y),H=Math.hypot(x,d)
    const u=H>1e-5?[-d/H,x/H,0]:[1,0,0]
    const v=[-y*u[1]/L,y*u[0]/L,(x*u[1]-d*u[0])/L]
    const vertex=(p,s,i)=>p.map((l,k)=>l+s*(u[k]*cos(i*tau/n)+v[k]*sin(i*tau/n)))
    for(let i=0;i<n;i++)face(m,[vertex(a,r0,i),vertex(a,r0,i+1),vertex(q,r1,i+1),vertex(q,r1,i)],c)
  }
  function profile(x,d,y,points,n=12,m='detail'){
    const p=(i,r,h)=>[x-r*sin(i*tau/n),d+r*cos(i*tau/n),y+h]
    for(let j=1;j<points.length;j++){
      const [a,h]=points[j-1],[l,k,col]=points[j]
      for(let i=0;i<n;i++){
        const A=p(i,a,h),B=p(i+1,a,h),C=p(i+1,l,k),D=p(i,l,k)
        face(m,l?[A,B,C,D]:[A,B,C],col,null,[.77,.77,1,1])
      }
    }
  }
  function glow(x,d,y,r,co=0xffdfaa){
    face('lights',[[x+r,d,y-r],[x-r,d,y-r],[x-r,d,y+r],[x+r,d,y+r]],co,uv)
  }

  function floor(){
    const z=[west,-14.25,west+span,36,51.415,52.43,62.843,east-.45,east]
    for(let j=1;j<z.length;j++){
      const part=z[j-1]>=west+span?1:0
      function strip(d){
        const q=drainLine(d),H=d===east? .012:.043
        const north=d<62.84?x0:streetWall(d)-.033
        return [[north,H+.016],[q-.209,H+.011],[q-.132,H+.008],[q-.119,H-.009],
          [q+.119,H-.009],[q+.132,H+.003],[q+.209,H+.003],[x0+8,H]].map(([x,h])=>[x,d,h])
      }
      const a=strip(z[j-1]),l=strip(z[j])
      for(let k=1;k<a.length;k++){
        const vs=[a[k-1],a[k],l[k],l[k-1]]
        const coords=vs.flatMap(([x,d])=>[part*.5+.001+(x-x0)*.498/8,.001+.998*((d-west)/span-part)])
        face('floor',vs,0xf7f9ff,coords)
      }
    }
    // A shallow runnel, iron gratings and a flush threshold on Benigno Malo.
    for(const d of [62.83,56.7,49.4,42.2,34,27,17,6,-10,-24]){
      const x=drainLine(d),w=.111,l=.294
      face('painted',[[x-w,d+l,.056],[x-w,d-l,.056],[x+w,d-l,.056],[x+w,d+l,.056]],white,cells.drain)
      for(let s of [-1,1]){
        box(x+s*.118,d,.032,.012,.614,.029,iron)
        box(x,d+s*.301,.032,.246,.017,.029,iron)
      }
    }
    box(-26.19,east,.001,4.226,.081,.014,0x9d9486,'stone')
  }

  function bush(x,d,y,radius,h,floral=false,layers=5){
    for(let i=0;i<layers;i++){
      const a=i*PI/layers+.27,t=.51*sin(2*a+.19),u=cos(a),v=sin(a)
      const p=(s,l)=>[x+radius*(u*s+v*(l-.5)*t),d+radius*(v*s-u*(l-.5)*t),y+l*h]
      face('painted',[p(-1,0),p(1,0),p(1,1),p(-1,1)],floral?cream:0xe4edc2,
        floral?cells.flowers:cells.leaves,[.48,.48,1.04,1.04])
    }
  }
  function planter(x,d,size=1,topiary=false){
    const y=.043,s=size,h=.794*s
    shadows.push([x,d,.51*s,.47*s])
    if(topiary){
      profile(x,d,y,[[.219,0],[.291,.391,ink],[.332,.407,0x413934],[.322,.49,0x433c39],[0,.487,0x24190f]],8)
      rod([x,d,.477],[x,d,1.528],.041,wood,6,.023)
      for(let i=0;i<5;i++){
        const k=i*tau/5
        rod([x,d,1.056],[x+.191*sin(k),d+.191*cos(k),1.481],.017,wood,4,.011)
      }
      const waist=.19*cos(d*5.85),radius=.479-.048*sin(d*3.7)
      bush(x,d,1.23+waist,radius,.829)
      for(let k=0;k<6;k++)bush(x+.235*cos(k),d+.219*sin(k),1.317+waist+r()*.21,radius*.63,.616,false,3)
      return
    }
    const n=14
    const p=(i,v)=>[x-(.227+.036*v)*s*sin(i*tau/n),d+(.227+.036*v)*s*cos(i*tau/n),y+h*v]
    const [u,v,U,,,,,V]=cells.vase
    for(let j=0;j<n;j++){
      const i=j-n/2
      const a=u+(U-u)*j/n,b=u+(U-u)*(j+1)/n
      face('painted',[p(i,0),p(i+1,0),p(i+1,1),p(i,1)],white,[a,v,b,v,b,V,a,V],[.59,.59,1,1])
    }
    profile(x,d,y+h,[[.261*s,-.029],[.271*s,-.014,0xab6040],[.271*s,.014,0xd49365],
      [.233*s,.024,0xe5a46e],[0,.011,0x443429]],n)
    rod([x,d,h],[x,d,h+1.135*s],.028,wood,6,.013)
    bush(x,d,h-.065,.425*s,.983*s)
    for(let j=0;j<13;j++){
      const a=j*2.399,b=(j+.2)/13,R=.209*(1-b)+.056*cos(b*10+d)
      bush(x+s*cos(a)*R,d+s*sin(a)*R,h+s*(b*1.095-.042),s*(.299-.123*b),s*(.66-.178*b),false,3)
    }
  }
  function bracketPot(d,y){
    const x=streetWall(d)
    const tip=x+.648
    box(x+.204,d,y-.426,.124,.134,.558,iron)
    rod([x+.209,d,y],[tip,d,y],.022,ink)
    rod([x+.232,d,y-.31],[x+.489,d,y],.016,iron)
    for(let k=0;k<3;k++)rod([tip,d,y],[tip+.158*cos(k*tau/3),d+.158*sin(k*tau/3),y-.482],.006,ink,4)
    profile(tip,d,y-.696,[[.07,0],[.164,.099,0x925337],[.196,.189,0xcb7b52],[.219,.211,0xa86344]],10)
    bush(tip,d,y-.683,.422,.512,true,5)
    for(let j=0;j<4;j++){
      const u=.217*cos(j*1.54),v=.211*sin(j*1.54)
      bush(tip+u,d+v,y-.954-r()*.19,.154,.51,true,3)
    }
  }
  function exhibit(x,d,i){
    const ang=d>45? .233:-.159,dx=sin(ang),dd=cos(ang)
    const p=(u,h,z)=>[x+dx*u-dd*z,d+dd*u+dx*z,h]
    for(let s of [-1,1]){
      const u=.647*s,[X,D]=p(u,0,0)
      shadows.push([X,D,.449,.322])
      box(X,D,.04,.409,.34,.309,0x929596,'stone')
      box(X,D,.344,.139,.167,1.516,0xadb8bb)
      box(X,D,1.854,.158,.173,.042,0x7f8b8e)
      for(const [h,lo] of [[.491,.009],[1.698,.018]])rod([X-.088,D,h],[X-.067,D,h],lo,0x727575,5,lo+.003)
    }
    for(const y of [.831,1.776]){
      const panel=s=>[p(-.731,y-.063,s),p(.731,y-.063,s),p(.731,y+.063,s),p(-.731,y+.063,s)]
      const front=panel(.103),back=panel(-.103)
      face('detail',front,0xc1c9c8,null,[.76,.76,1,1])
      face('detail',back,0xb4c2bf)
      for(let i=0;i<4;i++){
        let j=(i+1)%4
        face('detail',[back[i],back[j],front[j],front[i]],0x919a97)
      }
    }
    for(const s of [-1,1]){
      const z=.069*s
      face('detail',[p(.595*s,.886,z),p(-.595*s,.886,z),p(-.595*s,1.725,z),p(.595*s,1.725,z)],0x39413f)
      face('painted',[p(.568*s,.916,z*1.05),p(-.568*s,.916,z*1.05),p(-.568*s,1.693,z*1.05),p(.568*s,1.693,z*1.05)],cream,cells['city'+i])
    }
  }
  // Uplights on the cathedral wall have louvred shields, a cast hinge,
  // power lead and the diagonally cut visor visible from the entrance.
  function uplight(d,y,hi=false){
    const x=churchWall(d)-(hi? .292:.231),u=x-.257
    box(x,d,y-.078,.293,.133,.154,iron)
    box(x-.203,d,y-.034,.283,.078,.075,0x4f5350)
    profile(u,d,y,[[.061,-.121],[.075,-.113,0x272c30],[.076,-.043,iron],[.052,-.034,ink],
      [.076,.043,iron],[.128,.186,0x4e5555],[.147,.192,ink],[.147,.212,0x6a6a65],[0,.204,0xe5dfb6]],10)
    const edge=(t,k)=>[u-.126*cos(t),d+.126*sin(t),y+.214+k*(.092+.085*cos(t))]
    for(let i=0;i<9;i++){
      const a=(i-4.5)*.381,q=a+.381
      face('detail',[edge(a,0),edge(q,0),edge(q,1),edge(a,1)],0x54565c)
    }
    rod([u,d-.086,y-.013],[u,d+.086,y-.013],.022,0x818689,6)
    for(let i=0;i<5;i++){
      const a=j=>[u+(x-u)*j/5,d,y-.106-.094*sin(j*PI/5)]
      rod(a(i),a(i+1),.008,ink,4)
    }
    box(x+.082,d,y-.103,.052,.208,.218,ink)
  }
  // Split-face ashlar with recessed joints and a projecting rounded drip
  // course. Only the outward-facing stone needs to cover the existing base.
  function plinth(x,d,w,a=1.47){
    const stone=[0xc7ae96,0xb5937d,0xb29a85,0xbaa697,0xb8a48c,0xad8d7e]
    for(let j=0;j<2;j++){
      const h=(a-.044)*.5,y=.046+h*j
      const n=Math.max(1,Math.round(w/(j? .896:1.141)))
      let start=d-w*.5
      for(let i=0;i<n;i++){
        const end=d-w*.5+w*(i+1)/n+(i<n-1?(r()-.5)*.207:0)
        const u=x-.024-r()*.013,q=pick(stone)
        const points=(a,b,rise,fall,z)=>[[z,b,rise],[z,a,rise],[z,a,fall],[z,b,fall]]
        const back=points(start,end,y,y+h,x+.005)
        const front=points(start+.009,end-.009,y+.009,y+h-.009,u)
        const L=.87+r()*.187,U=j? .663:.937
        face('stone',front,q,null,[L*.67,L*.68,U,U])
        for(let k=0;k<4;k++){
          const l=(k+1)%4
          face('stone',[back[k],back[l],front[l],front[k]],q,null,[.371,.369,.913,.914])
        }
        start=end
      }
    }
    const mold=[[0,-.066],[-.037,-.052],[-.072,-.029],[-.089,.002],[-.081,.031],[-.053,.054],
      [-.019,.067],[-.019,.107],[-.043,.125],[-.043,.153],[-.121,.186],[-.125,.22],[-.101,.247],
      [-.052,.269],[.109,.291]]
    const p=(i,s)=>[x+mold[i][0],d+s*(w*.5+.008),a+mold[i][1]]
    const back=(i,s)=>[x+.143,d+s*(w*.5+.008),a+mold[i][1]]
    for(let i=1;i<mold.length;i++){
      face('stone',[p(i-1,1),p(i-1,-1),p(i,-1),p(i,1)],0xc4ab93,null,[.769,.769,1,1])
      for(let s of [-1,1])face('stone',[back(i-1,s),p(i-1,s),p(i,s),back(i,s)],0xb9a390)
    }
  }
  // Fanlight with individual panes, brass pin heads and a turned handgrip.
  function fanlight(d){
    const at=(k,h,x=-24.238)=>[x,d+h*cos(PI*k/16),2.305+h*sin(PI*k/16)]
    const pane=0x42515a
    wall(-24.241,d,1.978,1.624,.326,pane,'detail',null,-1,0,[.27,.29,.67,.69])
    for(let k=0;k<16;k++){
      face('detail',[at(k,0),at(k,.818),at(k+1,.818)],pane,null,[.57,k%2? .96:.79,.907])
      for(const radius of [.234,.734]){
        rod(at(k,radius,-24.265),at(k+1,radius,-24.265),radius>.7? .022:.011,wood,6)
      }
      if(k&&k%2===0)rod(at(k,.047,-24.273),at(k,.775,-24.273),.015,0x764f31,5,.019)
    }
    rod([-24.26,d,2.305],[-24.32,d,2.305],.088,gold,10,.025)
    for(let k=0;k<9;k++){
      const z=d+(k-4)*.181
      box(-24.267,z,1.997,.042,.028,.307,wood)
    }
    box(-24.271,d,2.262,.063,1.618,.072,wood)
    box(-24.275,d,1.957,.078,1.632,.092,oak)
    for(let s of [-1,1]){
      const z=d+s*.132
      box(-24.327,z,.923,.032,.107,.326,0x77512d)
      for(let i of [0,1]){
        const y=.961+.242*i
        rod([-24.326,z,y],[-24.429,z,y],.036,gold,8,.028)
      }
      rod([-24.421,z,.914],[-24.421,z,1.244],.019,0xf7cf87,10,.022)
      for(let i of [0,1])box(-24.426,z,.926+.289*i,.053,.052,.027,gold)
      for(let i=0;i<4;i++){
        const y=.38+i*.491
        rod([-24.251,d+s*.675,y],[-24.292,d+s*.675,y],.022,0xd8b077,7,.009)
      }
    }
  }
  function cathedralBase(){
    // The three arched recesses at the foot of the east tower.
    for(const d of [55.893,59.11,62.327]){
      box(-24.39,d,.044,.767,2.214,.11,0x947c6d,'stone')
      box(-24.309,d,.153,.432,2.019,.086,0xc2a18c,'stone')
      box(-24.219,d,.242,.032,1.646,1.786,0x2d201b)
      for(let s of [-1,1]){
        const u=d+s*.391
        box(-24.248,u,.331,.047,.728,1.549,0x462f22)
        for(let k=0;k<2;k++){
          const y=.392+k*.734
          box(-24.282,u,y,.027,.552,.613,0x291b17)
          box(-24.301,u,y+.043,.019,.48,.531,0x55321f)
        }
      }
      fanlight(d)
      shadows.push([-24.382,d,.984,1.522])
    }
    for(const [d,w,x] of [[64.622,2.431,-24.379],[60.718,1.007,-24.239],[57.501,1.007,-24.239],[54.16,1.216,-24.379]]){
      box(x+.086,d,.006,.275,w,1.718,0x7f6456,'stone')
      plinth(x-.052,d,w)
    }
    for(let j=0;j<6;j++)plinth(-23.246,52.43-14.462*(j+.5),12.636,1.586)
    const z=64.563
    box(-24.324,z,2.235,.141,1.08,.471,0xb59079,'stone')
    wall(-24.403,z,2.251,1.039,.429,0xfff8e7,'painted','plaque',-1)
    uplight(63.809,2.497,true)
    uplight(57.514,2.456,true)
    // An alternating display of framed prints and tall terracotta planters.
    for(const [d,s] of [[60.722,1],[54.294,.89],[50.154,1.09],[43.621,1],[36.033,.882],[30.387,1.03],[21.829,.963],[12.026,1.097],[3.26,.976],[-8.94,.938]]){
      planter(churchWall(d)-(d>52? .665:.591),d,s)
    }
    for(let [i,d] of [57.53,47.1,40.23,33.48,26.9,16.2,6.4,-4,-13].entries()){
      exhibit(churchWall(d)-(d>52? .85:.584),d,i%3)
    }
    for(let d of [50.37,43.306,34.776,26.263,18.61,11.037,1.446,-8.751]){
      uplight(d,2.128)
    }
  }

  function hangingSign(d,y,k){
    const x=streetWall(d),u=x+.933,H=y+.716,R=k? .423:.48
    box(x+.184,d,H-.359,.124,.175,.548,iron)
    rod([x+.187,d,H],[u+.568,d,H],.031,ink,7)
    rod([x+.214,d,H-.282],[x+.517,d,H],.022,iron,6)
    rod([u+.529,d,H],[u+.618,d,H],.062,gold,8,.013)
    for(let s of [-1,1]){
      rod([u+s*R*.398,d,y+.883*R],[u+s*R*.398,d,H],.012,ink,5)
      box(u+s*R*.398,d,H-.039,.053,.092,.079,iron)
    }
    // A returning wrought-iron curl above the projecting rail.
    const p=t=>[x+.799+.556*t*cos(6.91*t-3.5),d,H+.145+.161*t*sin(6.91*t-3.5)]
    for(let i=0;i<16;i++)rod(p(i/16),p((i+1)/16),.014,iron,4)
    rod([u,d-.046,y],[u,d+.046,y],R,ink,24)
    for(let s of [-1,1])across(u,d+s*.047,y-R,R*2,R*2,'sign'+k,cream,s)
  }
  function blackboard(x,d){
    shadows.push([x,d,.559,.439])
    for(let s of [-1,1])for(let z of [-1,1]){
      const u=x+s*.311
      rod([u,d+z*.233,.055],[u,d+z*.007,.997],.034,oak,5)
    }
    for(let s of [-1,1]){
      const p=(u,h)=>[x-s*u,d+s*(.225-.195*h),h]
      face('painted',[p(-.289,.197),p(.289,.197),p(.289,.914),p(-.289,.914)],cream,cells.menu)
      for(const v of [.196,.908])rod(p(-.321,v),p(.321,v),.029,oak,6)
    }
    rod([x-.36,d,.999],[x+.36,d,.999],.031,0xd29e72,6)
  }
  function shops(){
    const slope=.48/72.8
    const bays=18,w=71.436/bays,D=61.466
    // Recessed windows in the whitewashed north wall, above painted timber
    // shopfronts. The baseline follows the mapped footprint of the seminary.
    const strip=(d,y,z,w,h,c,m='stone',pic,gain)=>wall(streetWall(d)+z,d,y,w,h,c,m,pic,1,slope,gain)
    for(let i=0;i<bays;i++){
      const d=D-(i+.5)*w,x=streetWall(d)
      const tone=pick([0xeae7dd,0xf0ede5,0xeee9df])
      const closed=[4,6,9,11,13,15,16,17].includes(i)
      const style=closed?3:[0,1,2,3,0,2,3,1,0,3,1,2,0,1,2,3,0,2][i]
      const width=closed?1.729:2.357
      const height=closed?3.413:3.75
      strip(d,.027,.039,w+.003,10.391,tone,'stone',null,[.76,.76,.979,.979])
      strip(d,.056,.064,w,.552,0xaa9b8c)
      strip(d,4.542,.058,w,.798,0xf1eee8,'stone',null,[.923,.923,.352,.352])
      strip(d,8.747,.059,w,1.592,tone,'stone',null,[.967,.967,.221,.221])
      strip(d,.173,.079,width,height,0xf9ebd7,'painted','shop'+style,[1.057,1.057,.721,.721])
      strip(d,6.214,.071,1.344,2.271,0xbcb8b4,'painted','sash')
      for(let s of [-1,1]){
        box(x+.127,d+s*width*.5,.145,.154,.098,height+.118,wood)
        if(i<8){
          box(x+.093,d+s*.721,6.098,.133,.089,2.486,wood)
          box(x+.146,d+s*.192,1.192,.069,.056,.337,0x9c7240)
          box(x+.163,d+s*(width*.5+.084),.084,.135,.164,.817,0x99806a,'stone')
        }
      }
      box(x+.124,d,height+.157,.179,width+.37,.169,oak)
      box(x+.163,d,.08,.372,width+.197,.093,0x9c8977,'stone')
      box(x+.141,d,6.063,.249,1.611,.141,0x9b8063,'stone')
      box(x+.099,d,8.492,.221,1.626,.097,oak)
      if(!closed){
        box(x+.117,d,.192,.107,.067,height-.002,wood)
        box(x+.113,d,2.972,.097,width,.083,wood)
        box(x+.121,d,.99,.093,width,.113,wood)
        if(i<8){
          box(x+.186,d,height+.268,.218,width+.59,.066,0x876147)
          box(x+.114,d,6.181,.064,.063,2.329,wood)
        }
      }
      shadows.push([x+.229,d,.319,width*.718])
    }
    // Exposed timber soffit, projecting rafters and rainwater leaders.
    strip(62.149,.044,.041,1.379,10.366,0xeee8de)
    for(let i=0;i<6;i++){
      const d=56.79-12.13*i,x=streetWall(d)
      box(x+.426,d,10.293,.944,12.139,.152,oak)
      box(x+.839,d,10.427,.236,12.139,.15,0xd9c8b3)
      for(let j=0;j<18;j++){
        const v=d+(j-8.5)*12.13/18
        box(streetWall(v)+.465,v,10.115,.914,.121,.186,wood)
      }
    }
    for(let d of [61.236,49.481,33.603,9.785,-5.913]){
      const x=streetWall(d)+.312
      rod([x,d,.119],[x,d,10.29],.053,0x776a58,8)
      rod([x,d,.116],[x,d,.317],.079,0x64594d,7)
      rod([x,d,10.101],[x+.447,d,10.37],.055,gray,7)
      for(let k=0;k<4;k++)box(x,d,.654+k*2.914,.172,.148,.067,iron)
    }
    for(const [d,h,k] of [[61.011,3.107,0],[53.58,3.236,1],[45.753,3.099,2],[25.412,3.151,0]])hangingSign(d,h,k)
    for(let d of [57.415,49.821,41.69,37.558,21.812])bracketPot(d,3.336)
    for(let d of [57.321,49.497,41.581,32.842,20.827,6.31])planter(streetWall(d)+.653,d,1,true)
    blackboard(streetWall(60.814)+.624,60.814)
  }

  // Strings hang between existing shop beams and brick buttresses. Colour
  // panels meet at the raised spine of each paper kite above the lamps.
  const ribbons=[]
  const dyes=[
    [0xe94d64,0xecaa51,0x26b6ac,0xe05275],
    [0x13938f,0x2289b8,0xeec357,0x51b5a6],
    [0x643574,0xbd4daf,0x714fb0,0xe56e9b],
    [0xfb9753,0xd94238,0xe75f49,0xffb43e],
    [0x3b8abb,0x75cabc,0x488c94,0x63cdc3],
    [0x98ac32,0xdcb738,0xe3c93b,0x83a936]
  ]
  function kite(x,d,y,k){
    const angle=(r()-.5)*.82,slant=.387+r()*.472,span=.423+r()*.26
    const palette=dyes[k%dyes.length]
    function p(a,b,ridge=0){
      let q=a*cos(angle)+b*sin(angle),v=b*cos(angle)-a*sin(angle)
      return [x+span*q,d+span*v*cos(slant)+ridge,y+span*v*sin(slant)-ridge*.47]
    }
    const corners=[[0,1.025],[-1,0],[0,-1.368],[1,0]],center=p(0,0,.089)
    for(let j=0;j<4;j++){
      const a=corners[j],q=corners[(j+1)%4]
      const pt=(s,t)=>p((a[0]+(q[0]-a[0])*t)*s,(a[1]+(q[1]-a[1])*t)*s,.093*(1-s))
      face('fabric',[center,pt(.841,0),pt(.841,1)],palette[j],null,[1.38,.86,1.035])
      face('fabric',[pt(.841,0),pt(.841,1),pt(.919,1),pt(.919,0)],palette[(j+2)%4])
      face('fabric',[pt(.919,0),pt(.919,1),pt(1,1),pt(1,0)],palette[j],null,1.18)
      rod(center,p(...a),.0073,0x785336,4)
    }
    ribbons.push([p(0,-1.368),palette])
  }
  function garlands(){
    for(let j=0;j<16;j++){
      const d=60.211-j*3.317,h=4.178+.164*cos(j*1.715)
      const northX=streetWall(d)+.113,southX=churchWall(d)-.105
      const point=(t,offset=0)=>[
        northX+(southX-northX)*t,
        d+(.5-t)*.743*sin(j*41.61),
        h-1.39*t*(1-t)+.077*t+offset
      ]
      for(let i=0;i<10;i++)rod(point(i/10),point((i+1)/10),.0115,ink,4)
      for(let i=1;i<9;i++){
        const [x,z,y]=point(i/9),H=y-.069
        rod([x,z,y+.013],[x,z,H],.027,ink,5,.032)
        profile(x,z,H,[[.029,0],[.04,-.065,0xffe6ac],[.029,-.092,0xffedb4],[0,-.099,0xf9cc7a]],5)
        glow(x,z+.019,H-.057,.267)
      }
      if(j===7||j>11&&j%2)continue
      for(let i=0;i<6;i++)rod(point(i/6,.994),point((i+1)/6,.994),.006,iron,3)
      const count=j%4===0?3:2
      for(let i=0;i<count;i++){
        const t=(i+.5)/count
        const [x,z,y]=point(t,.994)
        kite(x,z,y,i*2+j+1)
      }
    }
  }
  function tails(){
    const mask=[]
    for(let [[x,d,y],palette] of ribbons){
      const length=.673+r()*.491,seed=r()*8
      const p=(t,w)=>[x+w+.129*t*sin(seed+6*t),d+.131*t*cos(seed+7*t),y-t*length]
      function flap(coords,shade){
        const index=b.fabric.xyz.length/3
        for(let j=0;j<coords.length;j++)mask.push([index+j,coords[j][0],seed])
        face('fabric',coords.map(([t,w])=>p(t,w)),shade)
      }
      for(let j=0;j<10;j++){
        const t=j/10,q=(j+1)/10
        flap([[t,-.017],[t,.017],[q,.018],[q,-.018]],j%4?palette[2]:cream)
        if(j%3===2)for(let s of [-1,1])flap([[t,0],[t-.036,s*.078],[t+.058,s*.093]],palette[0])
      }
    }
    return mask
  }

  floor()
  cathedralBase()
  shops()
  garlands()
  const motion=tails()
  materials.floor.map=paving(shadows)
  materials.floor.bumpMap=mineral
  materials.floor.bumpScale=.017
  let vertices
  for(let [name,batch] of Object.entries(b)){
    batch.add(group)
    const mesh=group.children.at(-1)
    mesh.name='Santa Ana · '+name
    if(name==='fabric')vertices=mesh.geometry.attributes.position
  }
  // Keep the ribbons separate so temporary geometry buffers can be collected.
  return wind(vertices,motion)
}
function wind(vertices,motion){
  vertices.setUsage(T.DynamicDrawUsage)
  const origin=vertices.array.slice()
  let last
  return time=>{
    if(time===last)return
    last=time
    for(let [index,t,phase] of motion){
      const a=phase+time*1.67-t*5
      vertices.setXYZ(index,origin[3*index]+.079*t*sin(a),origin[3*index+1]+.018*t*cos(a),origin[3*index+2]+.081*t*sin(a*.77))
    }
    vertices.needsUpdate=true
  }
}

export function santaAna(scene){
  let group,move
  return p=>{
    // Include the entire Benigno Malo camera track and the end of the lane.
    // Allocating the textures is unnecessary in the mission or the film.
    const near=p.inspection&&p.exterior&&(p.y??0)<34&&
      Math.hypot(p.x-clamp(p.x,-28.6,-23),p.d-clamp(p.d,west,east))<27.5
    if(!near){if(group)group.visible=false;return}
    if(!group){
      group=new T.Group()
      group.name='Calle Santa Ana'
      move=decorate(group)
      scene.add(group)
    }
    group.visible=true
    move(p.t||0)
  }
}
