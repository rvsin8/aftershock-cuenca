// Original ornaments for the Cuenca nave. Each texture is drawn once at load.
// The same foil, glass and wood details can then be reused by the entire nave.
import * as T from 'three'
const PI=Math.PI,tau=2*PI
export function surface(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
function circle(c,x,y,r,fill,stroke=null,line=1) {
  c.beginPath();c.arc(x,y,r,0,tau)
  c.fillStyle=fill;c.fill()
  if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function poly(c,points,fill,stroke=null,line=1){
  c.beginPath()
  for(let i=0;i<points.length;i+=2){
    if(!i)c.moveTo(points[i],points[i+1]);else c.lineTo(points[i],points[i+1])
  }
  if(fill){c.fillStyle=fill;c.fill();c.closePath()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function grad(c,x,y,w,h,stops){
  const g=c.createLinearGradient(x,y,x+w,y+h)
  for(const [p,k] of stops)g.addColorStop(p,k)
  return g
}
function grain(c,w,h,rand,amount){
  const raw=c.getImageData(0,0,w,h),a=raw.data
  for(let i=0;i<a.length;i+=4){
    if(a[i+3]===0)continue
    const d=(rand()-.5)*amount
    a[i]+=d;a[i+1]+=d;a[i+2]+=d
  }
  c.putImageData(raw,0,0)
}

export function marble(rand) {
  // Periodic veining. Two offset density fields define harder calcite seams
  // in the rose-coloured stone and a fine grain in the surrounding matrix.
  return surface(768,768,(c,n)=>{
    const vals=Float32Array.from({length:256*256},()=>rand()-.5)
    function noise(x,y,f){
      const a=x*f,b=y*f,i=Math.floor(a),j=Math.floor(b),k=f-1
      let u=a-i,v=b-j;u*=u*(3-2*u);v*=v*(3-2*v)
      const v0=vals[(i&k)+256*(j&k)],v1=vals[((i+1)&k)+256*(j&k)]
      const v2=vals[(i&k)+256*((j+1)&k)],v3=vals[((i+1)&k)+256*((j+1)&k)]
      return (v0+(v1-v0)*u)*(1-v)+(v2+(v3-v2)*u)*v
    }
    const img=c.createImageData(n,n)
    for(let i=0;i<n*n;i++){
      const x=(i%n)/n,y=Math.floor(i/n)/n
      const soft=noise(x,y,4),cut=noise(y,x,8)
      let w=0
      for(let f=8,g=.49;f<=256;f*=2,g*=.59)w+=g*noise(x,y,f)
      const lode=Math.sin(tau*(x+2*y+.56*soft+.35*cut+w*.63))
      const chalk=Math.max(0,1-Math.abs(lode+.42)*19)*76+Math.max(0,1-Math.abs(lode-.32)*12)*28
      const rust=Math.max(0,1-Math.abs(lode-.77)*8)*32
      const a=44*soft+21*cut+60*w+17*lode+26*(rand()-.5)-rust
      const b=chalk+18*Math.sin(11*w+3*cut)
      img.data[4*i]=211+a+b*.58
      img.data[4*i+1]=165+a*1.16+b*.93
      img.data[4*i+2]=139+a*1.1+b*1.23
      img.data[4*i+3]=255
    }
    c.putImageData(img,0,0)
    for(let j=0;j<4;j++){
      c.fillStyle='#46272286';c.fillRect(0,j*n/4,n,2)
      c.fillStyle='#ffefc4ad';c.fillRect(0,j*n/4+2,n,1)
      c.fillStyle=j%2?'#ffcf8d17':'#621b1613';c.fillRect(0,j*n/4,n,n/4)
    }
  })
}

export function aisle(stone,rand) {
  // Travertine, pale field stone and black onyx border slips.
  return surface(1024,1024,(c,n)=>{
    c.fillStyle='#bca68d';c.fillRect(0,0,n,n)
    c.lineWidth=2
    function slab(x,y,w,h,border){
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
      c.translate(x+w/2,y+h/2)
      c.rotate((rand()>.5?PI:0)+(rand()-.5)*.048)
      c.drawImage(stone,rand()*263,6+192*(rand()*4|0),394,173,-w*.58,-h*.59,w*1.16,h*1.18)
      c.fillStyle=border?'#0c1321d9':'#fffdf1a6'
      c.fillRect(-w,-h,w*2,h*2)
      c.restore()
      c.strokeStyle=border?'#201f22b8':'#64544363';c.strokeRect(x,y,w,h)
      c.strokeStyle='#ffffff52';c.strokeRect(x+1.5,y+1.5,w-3,h-3)
    }
    for(let y=0;y<n;y+=128)for(let x=0;x<n;x+=128)slab(x,y,128,128,false)
    for(let i=0;i<4;i++){
      for(const [x,w] of [[0,39],[92,199],[347,330],[733,199],[985,39]]){
        let y=i*256
        slab(x,y+17,w,222,true)
        if(w<50)continue
        const left=x+24,W=w-48
        slab(left,y+34,W,188,false)
        c.save();c.beginPath();c.rect(left,y+34,W,188);c.clip()
        c.fillStyle='#b9825fb4';c.fillRect(left,y+34,W,188)
        // Edge-on mineral bands in a separate slab for every inset.
        const off=rand()*64,f=.78+rand()*.81
        for(let u=-8;u<W+12;u++){
          const t=off+u*f
          const light=16*Math.cos(t*.131)+14*Math.sin(t*.078)+9*Math.sin(t*.035)+6*Math.sin(t*.8)+rand()*12
          c.strokeStyle='hsla('+(29+2*Math.sin(t*.11))+',40%,'+(59+light*.71)+'%,.36)'
          c.beginPath();c.moveTo(left+u,y+29)
          for(let j=0;j<14;j++){
            c.lineTo(left+u+Math.cos(t*.113+j*.42)*2.2+Math.sin(j*.36+t*.029)*6.5,y+33+j*15)
          }
          c.stroke()
        }
        c.restore()
      }
    }
    grain(c,n,n,rand,14)
    c.lineWidth=.86
    for(let i=0;i<840;i++){
      let x=rand()*n,y=rand()*n
      c.strokeStyle=i%2?'#ffefea41':'#47362d35'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*18-9,y+rand()*30-15);c.stroke()
    }
    c.fillStyle=grad(c,0,0,n,0,[[0,'#29171593'],[.16,'#63402825'],[.54,'#fffac817'],[.84,'#41221919'],[1,'#2b1912aa']])
    c.fillRect(0,0,n,n)
  })
}

export function walnut(rand){
  return surface(512,256,(c,w,h)=>{
    c.fillStyle='#b88153';c.fillRect(0,0,w,h)
    for(let j=-16;j<h+16;j++){
      let a=rand(),t=Math.sin(j*.081)+.6*Math.sin(j*.236)
      c.beginPath()
      for(let x=0;x<=w;x+=7){
        const y=j+4*Math.sin(x*.01227+j*.029)*Math.cos(j*.038)+Math.cos(x*.03682+t)
        if(x===0)c.moveTo(x,y);else c.lineTo(x,y)
      }
      c.lineWidth=.8+rand()*2.4
      c.strokeStyle='hsl('+(22+t*2)+',50%,'+(46+a*10+t*10)+'%)';c.stroke()
    }
    for(let i=0;i<580;i++){
      c.fillStyle=i%2?'#64291555':'#ffeda43e'
      c.fillRect(rand()*w,rand()*h,2+rand()*35,.7)
    }
    grain(c,w,h,rand,18)
  })
}

export function gilding() {
  // A small analytic reflection environment. Dark archways between the bands
  // of lancets supply narrow, moving specular highlights around the goldwork.
  return surface(512,256,(c,w,h)=>{
    c.fillStyle=grad(c,0,0,0,h,[[0,'#391b0c'],[.18,'#b36721'],[.27,'#64350e'],[.3,'#fbd782'],[.325,'#622807'],[.44,'#341b0e'],[.482,'#f4a73c'],[.497,'#fff2bc'],[.51,'#301409'],[.573,'#281308'],[.632,'#ffd789'],[.65,'#895110'],[.78,'#291207'],[1,'#5a2a0e']])
    c.fillRect(0,0,w,h)
    for(let i=0;i<16;i++){
      const x=32*i
      c.fillStyle='#1b0b058f';c.fillRect(x,82,11,76)
      c.fillStyle=i%3===0?'#fff9dc':'#ecad58';c.fillRect(x+17,86,6,34)
      c.fillStyle='#ffefb4';c.fillRect(x+26,89,1.5,32)
      c.fillStyle='#ffde8c';c.fillRect(x+12,135,2,21)
      c.fillStyle=i%2?'#e29532':'#fff8d3';c.fillRect(x+4,159,8,22)
    }
  })
}

const ink='#19182b',gilt='#ffcf4c',ivory='#fff9d7'
// Each picture is drawn in local coordinates, then overlaid with lead lines.
function figure(c,style){
  const gown=['#e69c28','#eda52d','#e7f4f6','#528dd3'][style]
  const robe=['#8a304b','#b5282f','#2350ae','#7b245b'][style]
  const beard=style<=1
  const panel=(p,t)=>poly(c,p,t,ink,2.65)
  // Gown, cloak, folds and hands.
  circle(c,0,-70,54,style%2?'#de2233':'#ffcc41',ink,4)
  circle(c,0,-70,47,'#ffc63a',ivory,3)
  for(let i=0;i<18;i++){
    const a=i*PI/9
    circle(c,43*Math.cos(a),43*Math.sin(a)-70,2.4,ivory)
  }
  panel([-28,-31,-44,-31,-69,-5,-52,41,-57,117,-77,148,-48,143,-31,152,4,143,13,152,57,143,80,151,56,95,50,18,61,-13,42,-31,19,-31],robe)
  panel([-24,-41,6,-24,30,-36,38,17,53,125,26,140,-23,139,-52,133,-34,62,-40,0],gown)
  panel([-23,34,-21,109,-45,137,-36,73],'#884324')
  panel([2,44,19,102,12,136,-8,136,4,93],ivory)
  panel([25,55,35,96,28,139,43,130,37,91],'#ad441d')
  panel([-33,-35,30,8,46,2,35,49,66,96,46,118,9,55,-21,19,-46,3],robe)
  poly(c,[-36,-31,-10,-8,31,18,26,55,51,102],null,'#ffca48',4)
  panel([-36,-26,-68,-9,-73,41,-64,66,-31,47,-49,35,-26,22],robe)
  panel([-68,8,-56,47,-33,20,-17,13,-42,4],ivory)
  panel([42,-31,71,-5,63,36,31,47,13,20,46,10],robe)
  panel([55,8,47,27,24,22,24,34,56,39,63,25],gown)
  panel([-39,10,-26,-4,-6,1,1,12,-10,17,-29,23],'#fdc491')
  panel([28,11,13,6,0,11,1,21,17,27,29,23],'#ffd2a6')
  panel([-31,10,27,-12,30,-4,-30,20],gilt)
  circle(c,-30,16,7,'#feed9c',ink,2)
  circle(c,30,-7,6,'#fff6a2',ink,2)
  // Face, locks and nimbus.
  circle(c,0,-62,32,beard?'#bd7741':'#582c2d',ink,3)
  panel([-23,-72,0,-84,21,-68,16,-44,4,-33,-10,-34,-22,-49],'#ffe5ba')
  if(beard)panel([-20,-53,-12,-44,10,-44,20,-55,14,-25,2,-9,-13,-26],style===0?'#fffaf2':'#9d5b39')
  for(const s of [-1,1]){
    poly(c,[s*4,-61,s*10,-64,s*16,-61],null,ink,2.2)
    circle(c,s*9,-58,2.45,ink)
    poly(c,[s*15,-75,s*22,-71,s*26,-58,s*23,-43],null,ivory,2.1)
  }
  poly(c,[0,-58,-3,-51,2,-50],null,ink,1.6);poly(c,[-6,-44,1,-43,7,-45],null,'#8e421a',2.2)
  if(!style){
    for(const s of [-1,1])panel([s*15,-89,s*34,-134,s*14,-109,s*9,-91],gilt)
  }
  for(const s of [-1,1])panel([s*32,139,s*30,149,s*45,157,s*15,157,s*11,140],'#f9bf8a')
}
function flower(c,x,y,r,n,color,other){
  c.save();c.translate(x,y);c.scale(r/60,r/60)
  for(let i=0;i<n;i++){
    c.rotate(tau/n)
    c.beginPath();c.ellipse(0,-34,96/n,24,0,0,tau)
    c.fillStyle=i%2?color:other;c.fill();c.lineWidth=2;c.strokeStyle=ink;c.stroke()
    poly(c,[0,-51,40/n,-34,0,-22,-40/n,-34],ivory)
  }
  circle(c,0,0,12,gilt,ivory,3);c.restore()
}
function handBlown(c,w,h,rand){
  // Small bright local variations from the irregular panes and their leads.
  c.save()
  c.globalCompositeOperation='source-atop'
  for(let i=0;i<14500;i++){
    const x=rand()*w,y=rand()*h,d=rand()*15+2
    c.fillStyle=i%3?'#ffffff29':'#07112647'
    c.fillRect(x,y,d*.71,d)
  }
  c.restore()
  grain(c,w,h,rand,35)
}
export function glass(rand) {
  return surface(1024,1024,c=>{
    c.save();c.translate(512,512)
    circle(c,0,0,508,'#121528','#352729',8)
    circle(c,0,0,486,ink,'#b78137',3)
    for(let i=0;i<16;i++){
      c.rotate(PI/8)
      circle(c,0,-405,72,'#153c8e',i%2?'#fc7326':ivory,6)
      flower(c,0,-405,67,i%2?8:6,i%2?'#ff593e':'#3166fb',i%2?'#ffd839':'#fb4031')
      circle(c,0,-405,13,'#ffd92c',ink,2)
      c.save();c.translate(0,-229)
      c.beginPath();c.ellipse(0,0,45,93,0,0,tau)
      c.fillStyle=i%2?'#2243a6':'#9c3525';c.fill();c.clip()
      c.scale(.49,.56)
      figure(c,i%4)
      for(let j=-3;j<=3;j++)poly(c,[-80,j*46,80,j*46],null,ink,3)
      c.restore()
      circle(c,0,-279,12,ivory,gilt,3)
      circle(c,0,-158,9,'#52d3f6',ivory,3)
      c.rotate(PI/16)
      flower(c,0,-332,30,4,'#f13224','#3c7bdf')
      poly(c,[0,-443,11,-381,0,-361,-11,-381],'#633371')
      circle(c,0,-316,7,'#fff5ac')
      c.rotate(-PI/16)
    }
    circle(c,0,0,120,'#3c50bf','#af682c',4)
    for(let i=0;i<20;i++){
      c.rotate(PI/10);circle(c,0,-103,11,i%2?'#ffe796':'#ee5038',ink,2)
    }
    circle(c,0,0,84,'#181d47',gilt,3)
    c.scale(.6,.56);figure(c,2);c.restore()
    handBlown(c,1024,1024,rand)
  })
}
export function lancets(rand) {
  // Four panels occupy quadrants. A tall window stretches its panel vertically.
  return surface(1024,1024,c=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(256+512*(i%2),256+(i>>1)*512)
      c.beginPath();c.moveTo(-180,250);c.arc(0,-66,180,PI,tau);c.lineTo(180,250);c.closePath()
      c.fillStyle='#1d2462';c.fill();c.clip()
      for(let k=-9;k<=9;k++)for(let j=-10;j<=10;j++){
        const x=k*24-(j%2)*12,y=j*25
        const border=Math.abs(x+6)>107||y>184||Math.hypot(x+6,Math.min(0,y+66))>111
        const hues=border?[35,9,1,44,29,215]:[222,230,226,198,232]
        const light=border?58:Math.abs(x)>73?48:33
        const fill='hsl('+hues[Math.floor(rand()*hues.length)]+',91%,'+(light+rand()*16)+'%)'
        poly(c,[x,y-11,x+12,y,x,y+13,x-12,y],fill,ink,1.3)
        if(rand()<.27)circle(c,x,y,3.4,border?ivory:'#4c7afc')
      }
      for(const [r,w,color] of [[168,6,ivory],[161,4,'#f53241'],[113,4,gilt],[107,5,'#ffeed4'],[101,4,ink]]){
        c.beginPath();c.moveTo(-r,227);c.arc(0,-66,r,PI,tau);c.lineTo(r,227)
        c.strokeStyle=color;c.lineWidth=w;c.stroke()
      }
      for(let j=0;j<11;j++){
        const a=PI+j*PI/10
        flower(c,138*Math.cos(a),-66+138*Math.sin(a),19,6,'#2355fb','#ef4939')
      }
      for(const s of [-1,1])for(let j=0;j<6;j++)flower(c,s*138,-20+j*45,19,6,'#2155cb','#c43e2c')
      c.save();c.translate(0,-6);c.scale(1.09,1.19)
      figure(c,i);c.restore()
      c.fillStyle='#291424';c.fillRect(-97,182,194,34)
      c.strokeStyle=gilt;c.lineWidth=2;c.strokeRect(-97,182,194,34)
      c.font='bold 28px serif';c.fillStyle=ivory;c.textAlign='center'
      c.fillText(['MOISES','S. PETRUS','MARIA','S. JOSEPH'][i],0,210)
      for(let k=-4;k<=4;k++){c.fillStyle='#170f27bb';c.fillRect(-180,k*55,360,4)}
      for(let k=-2;k<=2;k++)c.fillRect(k*55,-244,3,493)
      c.restore()
    }
    handBlown(c,1024,1024,rand)
  })
}

// The atlas packs an acanthus capital, a vine frieze, an iron balustrade,
// a coffer border and a pair of bas-reliefs into one material.
export const ornamentTiles = {
  leaf:[0,0,512,256],vine:[512,0,512,256],baluster:[0,256,1024,128],
  medal:[0,384,1024,128],door:[0,512,512,512],doorB:[512,512,512,512]
}
export function ornaments(rand){
  return surface(1024,1024,c=>{
    const antique='#5b3616',ruby='#5a2116',pale='#fff3b8',light='#e3ab54',deep='#3a2113'
    const strip=(x,y,w,h,stops,vert=true)=>{
      c.fillStyle=grad(c,x,y,vert?0:w,vert?h:0,stops)
      c.fillRect(x,y,w,h)
    }
    const edge=[[0,'#422517'],[.23,'#c8853b'],[.34,'#fff6b3'],[.6,'#b68133'],[.87,'#623011'],[1,'#29130b']]
    const stem=(path,w,p=pale,d=deep)=>{
      c.strokeStyle=d;c.lineWidth=w*1.37;c.stroke(path)
      c.strokeStyle=light;c.lineWidth=w;c.stroke(path)
      c.strokeStyle=p;c.lineWidth=w*.28;c.stroke(path)
    }
    function leaf(x,y,angle,size){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
      for(const s of [-1,1]){
        c.save();c.scale(s,1)
        const path=new Path2D('M 0 4 Q 0 -32 36 -44 L 29 -34 Q 57 -53 24 -76 Q 40 -51 13 -48 Q 43 -71 10 -95 Q 18 -77 0 -61 L 0 4 Z')
        const gradient=grad(c,0,0,48,0,[[0,antique],[.15,light],[.4,pale],[.61,light],[.9,'#75451f']])
        c.fillStyle=gradient;c.fill(path);c.strokeStyle=antique;c.lineWidth=2;c.stroke(path)
        poly(c,[1,1,10,-29,25,-48,31,-56],null,antique,2)
        poly(c,[1,1,8,-29,20,-48,26,-56],null,pale,2)
        c.restore()
      }
      const tip=new Path2D('M 0 -1 Q -32 -31 0 -111 Q 32 -31 0 -1 Z')
      c.fillStyle=light;c.fill(tip);c.lineWidth=2;c.strokeStyle=antique;c.stroke(tip)
      poly(c,[0,-10,-4,-40,0,-98,5,-42],pale)
      c.restore()
    }
    function boss(x,y,r){
      let g=c.createRadialGradient(x-r*.35,y-r*.38,1,x,y,r)
      g.addColorStop(0,'#fffbdc');g.addColorStop(.21,pale);g.addColorStop(.45,light);g.addColorStop(.82,antique);g.addColorStop(1,deep)
      circle(c,x,y,r,g,antique,1)
    }
    function sunburst(x,y,r,n){
      c.save();c.translate(x,y);c.scale(r/60,r/60)
      circle(c,0,0,59,deep,light,2)
      for(let k=0;k<n;k++){
        c.rotate(tau/n)
        poly(c,[0,-57,9,-26,0,-11,-9,-26],light,antique,1)
        poly(c,[0,-57,6,-26,0,-11],pale)
      }
      boss(0,0,21);c.restore()
    }
    strip(0,0,512,256,[[0,'#190f0c'],[.46,'#865420'],[.65,'#3f200c'],[1,light]])
    strip(512,0,512,256,[[0,'#ad7225'],[.22,'#573411'],[.49,'#87612f'],[.78,'#391c0e'],[1,'#a78741']])
    for(let i=0;i<4;i++){
      const x=i*128
      for(const s of [-1,1]){
        c.save();c.translate(x+64,0);c.scale(s,1)
        stem(new Path2D('M 6 132 Q 8 85 49 58 C 85 20 0 -6 6 51 C 8 85 61 61 37 36 Q 24 23 17 44'),12)
        boss(23,45,11);c.restore()
      }
      leaf(x+64,177,0,1.09)
      leaf(x+32,229,-.13,.69);leaf(x+96,229,.13,.69)
      boss(x+64,203,12)
    }
    for(let i=0;i<2;i++){
      let x=512+i*256
      c.save();c.translate(x,132)
      stem(new Path2D('M 0 0 C 129 -222 248 24 144 47 C 17 76 89 -84 131 -27 Q 150 -7 127 2'),14)
      stem(new Path2D('M 0 0 Q 126 182 256 0'),8)
      leaf(7,-7,1.11,.82);leaf(197,33,1.02,.55);leaf(144,84,1.54,.57)
      sunburst(114,-5,30,7);c.restore()
    }
    for(const y of [0,10,232,244])strip(0,y,1024,11,edge)
    // Iron scrollwork. The alpha cut-outs reveal the ambulatory behind it.
    for(let i=0;i<12;i++){
      const x=i*1024/12
      c.fillStyle='#161722';c.fillRect(x,256,5,128)
      for(const s of [-1,1]){
        c.save();c.translate(x+45,320);c.scale(s,1)
        const p=new Path2D('M 38 -58 C 27 -2 10 -18 3 19 C -1 61 51 21 20 14 L 22 24 M 5 -58 L 38 0 L 5 58')
        c.lineWidth=5;c.strokeStyle='#202021';c.stroke(p)
        c.lineWidth=1.2;c.strokeStyle='#805633';c.stroke(p)
        c.restore()
      }
      boss(x+45,319,7)
    }
    for(const y of [257,267,368,376]){
      c.fillStyle='#191817';c.fillRect(0,y,1024,6)
    }
    c.fillStyle=ruby;c.fillRect(0,384,1024,128)
    for(let n=0;n<8;n++){
      const x=64+n*128
      c.save();c.translate(x,448)
      for(let j=0;j<4;j++){
        c.rotate(PI/2);poly(c,[0,-54,31,-28,0,0,-31,-28],light,antique,1.75)
        circle(c,0,-37,10,pale,antique,2.8)
      }
      sunburst(0,0,39,8);c.restore()
    }
    for(const y of [385,393,495,503])strip(0,y,1024,8,edge)
    // Recessed bronze panels with radial sculpture and verdigris.
    for(let variant=0;variant<2;variant++){
      c.save();c.translate(variant*512,512)
      strip(0,0,512,512,[[0,'#263b3b'],[.54,'#467370'],[1,'#182b30']])
      for(let side=0;side<4;side++){
        strip(0,0,511,12,edge)
        for(let i=0;i<7;i++){
          const x=64+i*64
          c.save();c.translate(x,17);c.scale(.68,.37)
          stem(new Path2D('M -40 8 Q -36 83 17 41 C 75 -13 -12 -18 -8 27 Q -3 52 14 25'),8,'#86b4ac','#1c3533')
          c.restore()
        }
        c.translate(512,0);c.rotate(PI/2)
      }
      strip(49,49,414,414,[[0,'#3b291b'],[.46,'#b37b49'],[1,'#4e3322']])
      for(let k=0;k<4;k++){
        strip(47,47,418,18,edge)
        for(let i=0;i<18;i++)boss(75+i*21,73,6.6)
        c.translate(512,0);c.rotate(PI/2)
      }
      c.save();c.translate(256,256)
      for(let j=0;j<4;j++){
        c.rotate(PI/2)
        c.save();c.translate(-120,-120);c.rotate(-PI/4)
        leaf(0,41,0,1.07)
        for(const s of [-1,1]){
          c.save();c.scale(s,1)
          stem(new Path2D('M 8 49 C 136 111 105 3 80 5 C 43 -3 38 54 74 47 Q 90 40 73 21'),11)
          boss(71,26,11);c.restore()
        }
        c.restore()
        boss(0,-174,11)
      }
      for(let j=0;j<24;j++){
        c.rotate(tau/24);boss(0,-140,8.6)
      }
      circle(c,0,0,131,antique,light,5)
      if(variant){
        for(let j=0;j<8;j++){c.rotate(PI/4);leaf(0,-15,0,.93)}
        sunburst(0,0,46,8)
      }else{
        sunburst(0,0,128,28)
        circle(c,0,0,73,deep,light,6)
        strip(-12,-63,24,125,edge,false);strip(-49,-29,98,23,edge)
        boss(0,-18,17)
      }
      c.restore();c.restore()
    }
    grain(c,1024,1024,rand,26)
  })
}

// Offset local UVs into a packed rectangle without sampling neighboring tiles.
export function tileUV(g,key){
  const [l,t,w,h]=ornamentTiles[key],uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(l+2+(w-4)*uv.getX(i))/1024,1-(t+h-2-(h-4)*uv.getY(i))/1024)
  return g
}

// A small fresco for the pendentives over the nave. Lower quadrants are
// separate plaster washes for the shallow, softly lit groin vaults.
export function fresco(rand){
  return surface(1024,1024,c=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(i%2*512,(i>>1)*512)
      c.beginPath();c.rect(0,0,512,512);c.clip()
      if(i<2){
        c.fillStyle=grad(c,0,0,0,512,[[0,'#192338'],[.118,'#5586a0'],[.38,'#506d88'],[1,'#19152a']]);c.fillRect(0,0,512,512)
        for(let k=0;k<104;k++){
          const x=rand()*512,y=rand()*352,r=rand()*44
          circle(c,x,y,r,k%2?'#ffeadf36':'#fce7bb32')
        }
        for(let k=0;k<8;k++){
          const a=k*PI/4
          poly(c,[256,190,256+301*Math.cos(a),190+227*Math.sin(a),256+301*Math.cos(a+.036),190+227*Math.sin(a+.036)],'#ffe789b0')
        }
        for(const s of [-1,1]){
          c.save();c.translate(256+s*80,236);c.rotate(s*.379);c.scale(.686,.936);figure(c,i?2:3);c.restore()
        }
        c.save();c.translate(256,200);c.scale(.852,1.14);figure(c,1-i);c.restore()
        for(let j=0;j<41;j++){
          const x=rand()*512,y=rand()*246+361,r=rand()*51
          circle(c,x,y,r,j%2?'#f5d5a35c':'#1623256b')
        }
        for(let k=0;k<32;k++)circle(c,k*16+8,17,5.1,'#fae196')
        c.strokeStyle='#f9cf74';c.lineWidth=6;c.strokeRect(3,3,506,506)
      }else{
        c.fillStyle=i===2?'#d0d7dc':'#e5c699'
        c.fillRect(0,0,512,512)
        for(let k=0;k<1270;k++){
          const x=rand()*512,y=rand()*512
          circle(c,x,y,2+rand()*7,k%3?'#ffffff11':'#9b785319')
          if(k%11===0){
            c.beginPath();c.moveTo(x,y)
            for(let j=1;j<15;j++)c.lineTo(x+rand()*4-j*1.043,y+j*2)
            c.strokeStyle='#a381562e';c.lineWidth=.74;c.stroke()
          }
        }
      }
      const g=c.createRadialGradient(242,196,20,256,236,354)
      g.addColorStop(0,'#f8ead609');g.addColorStop(.44,'#fefeea13')
      g.addColorStop(.75,'#38221f38');g.addColorStop(1,'#271b236d')
      c.fillStyle=g;c.fillRect(0,0,512,512)
      c.restore()
    }
    grain(c,1024,1024,rand,15)
  })
}
