import * as T from 'three'
import {random} from './south-kit.js'

// All signs, woven bands, weathering, Pantile courses and inlays are
// original vector artwork. Allocate once, only on entering this mission.
export function atlas(compact){
  const rand=random(721744),c=document.createElement('canvas')
  const N=compact?1024:2048
  c.width=c.height=N
  const p=c.getContext('2d'),uv={}
  const {PI,sin,cos,floor}=Math
  const dark='#1b3036',gold='#ffbe29',cream='#fff1c9',sea='#12696c',pink='#bf3740'
  p.scale(N/2048,N/2048)
  function rect(x,y,w,h,col){p.fillStyle=col;p.fillRect(x,y,w,h)}
  function disc(x,y,w,h,col,angle=0){
    p.beginPath();p.ellipse(x,y,w,h,angle,0,PI*2)
    p.fillStyle=col;p.fill()
  }
  function poly(points,col){
    p.beginPath();for(let a of points)p.lineTo(...a);p.closePath()
    p.fillStyle=col;p.fill()
  }
  function stroke(points,t,col,close=false){
    p.beginPath();for(let a of points)p.lineTo(...a)
    if(close)p.closePath()
    p.lineWidth=t;p.strokeStyle=col;p.stroke()
  }
  function band(x,y,u,v,...colors){
    const b=p.createLinearGradient(x,y,u,v)
    colors.forEach((q,i)=>b.addColorStop(i/(colors.length-1),q))
    return b
  }
  function text(s,x,y,size,tint,w,font='sans-serif'){
    p.font='bold '+size+'px '+font
    p.textAlign='center';p.textBaseline='middle';p.fillStyle=tint
    p.fillText(s,x,y,w)
  }
  function patch(name,x,y,w,h,bg,draw){
    p.save();p.translate(x,y)
    p.beginPath();p.rect(0,0,w,h);p.clip()
    if(bg)rect(0,0,w,h,bg)
    draw?.(w,h)
    p.restore()
    const f=65535/2048,b=4
    uv[name]=[(x+b)*f,(2048-y-h+b)*f,(w-2*b)*f,(h-2*b)*f]
  }
  function age(w,h,n=1800){
    for(let i=0;i<n;i++){
      const x=rand()*w,y=i%3===0?h*rand():h*((i%2?1:0)+(i%2?-1:1)*rand()**2*.37)
      const s=.72+rand()**3*6
      rect(x,y,s,s*.41,i%4===3?'#fffae952':'#361c151e')
      if(s>5.4){
        rect(x,y+s*.35,s*.9,.8,'#ffffee3f')
        rect(x+s*.32,y-1,s*.31,2,'#130f1c29')
      }
    }
  }
  function rosette(x,y,r,edge,mid,bright){
    for(let i=0;i<8;i++){
      const a=PI*i/4
      disc(x+cos(a)*r*.55,y+sin(a)*r*.55,r*.48,r*.2,edge,a)
      disc(x+cos(a)*r*.53,y+sin(a)*r*.53,r*.384,r*.115,mid,a)
      disc(x+cos(a)*r*.41,y+sin(a)*r*.41,r*.215,r*.048,bright,a)
    }
    disc(x,y,r*.22,r*.22,edge);disc(x,y,r*.156,r*.156,bright)
  }
  function stud(x,y,r){
    disc(x,y+r*.22,r*1.31,r*1.31,'#1e17239b')
    disc(x,y,r,r,band(x-r,y-r,x+r,y+r,'#ffffe6','#828688','#332c29'))
    stroke([[x-r*.51,y+r*.41],[x+r*.51,y-r*.41]],r*.32,'#3b4247')
  }
  patch('stone',0,0,1024,512,'#654432',()=>{
    for(let j=0;j<3;j++)for(let i=-1;i<5;i++){
      const x=(i+(j%2)*.5)*256,y=j*512/3
      rect(x+2,y+2,252,167,['#d5b896','#e4bf92','#d0aa81','#dfbb96','#d9ae86'][floor(rand()*5)])
      rect(x+2,y+2,252,3,'#fff8d084');rect(x+2,y+3,3,164,'#fff1bb73')
      rect(x+4,y+162,248,6,'#6a443240')
      for(let n=0;n<160;n++){
        const a=x+rand()*251,b=y+rand()*164,s=.33+rand()**4*14
        disc(a,b,s*1.3,s*.65,n%5===0?'#ffeec632':'#4f21121a',rand()*PI)
      }
      if((j+i)%3===0){
        const pts=Array.from({length:13},(_,k)=>[x+k*11+rand()*8,y+rand()*18+6*k])
        stroke(pts,2.1,'#6d422850')
      }
    }
    age(1024,512,6500)
  })
  patch('tile',1024,0,512,512,'#7c3921',()=>{
    for(let j=0;j<4;j++)for(let i=0;i<6;i++){
      const x=i*512/6,y=j*128
      const tan=['#c4633a','#b3492e','#bb5537','#b66646','#99492e'][floor(rand()*5)]
      rect(x,y,85.6,129,band(x,y,x+85.33,y,'#5e2c22',tan,'#db9167',tan,'#812d1b',tan,'#602616'))
      rect(x,y,85,16,band(x,y,x,y+16,'#421509cc','#481d0c00'))
      rect(x+2,y+123,80,4,'#ffe0ab7b')
      for(let k=0;k<29;k++)rect(x+rand()*84,y+rand()*126,rand()*6,3+rand()*32,k%2?'#ffdbb119':'#3911111d')
    }
    age(512,512)
  })
  patch('plaster',1536,0,512,512,'#f9ead6',()=>{
    for(let i=0;i<6300;i++){
      const x=512*rand(),y=512*rand(),r=.5+rand()**6*18
      disc(x,y,r,1+r*.53,i%3?'#633c2914':'#fffce644',rand()*PI)
    }
    age(512,512,3200)
  })
  for(let k=0;k<4;k++)patch('wood'+k,0,512+128*k,1024,128,['#c59161','#b97948','#d59b67','#b88155'][k],(w,h)=>{
    const x=136+744*rand(),y=34+62*rand()
    for(let j=0;j<225;j++){
      const s=-270+1136*rand(),a=165*rand()-21,phase=rand()*20
      const points=[]
      for(let t=s;t<s+580;t+=8){
        const drift=(a-y)*.66*Math.exp(-(((x-t)/80)**2+((a-y)/20)**2))
        const bend=sin(t*.033+phase)+sin(t*.015+a*.17)*1.93
        points.push([t,a+drift+bend])
      }
      stroke(points,.5+rand()**4*5,j%3?'#52221038':'#ffe8bb46')
    }
    for(let j=9;j>0;j--)disc(x+j*.86,y,j*3.42,j*.93,j%2?'#612c1a80':'#dea06591',.22)
    for(const side of [0,1]){
      for(let j=0;j<7;j++){
        const t=rand()*128,X=side*w
        poly([[X,t-3],[X+(1-2*side)*(24+189*rand()),t+20*rand()-10],[X,t+1]],'#491c0e68')
      }
      stud(23+side*(w-46),23,6.8);stud(23+side*(w-46),105,6.8)
    }
    rect(0,0,w,10,band(0,0,0,10,'#ffeabd','#ffd4ac00'))
    rect(0,h-13,w,13,band(0,h-13,0,h,'#47201a00','#311d17'))
    age(w,h,1050)
  })
  patch('tread',1024,512,512,512,'#89919a',(w,h)=>{
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const x=i*32+16,y=j*32+16,a=PI*((i+j)%2===0?.25:-.25)
      disc(x+2,y+3,19.5,6,'#37302bc8',a)
      disc(x,y,18,5.5,'#d2d1c5',a)
      disc(x+2,y+.5,15.5,4,'#84919c',a)
    }
    age(w,h,4800)
  })
  patch('metal',1536,512,512,512,'#eaecf0',(w,h)=>{
    for(let j=0;j<870;j++){
      const x=rand()*w,y=rand()*h
      rect(x,y,20+270*rand(),rand()*1.9,j%3?'#fde4bb33':'#3e465421')
    }
    age(w,h,5700)
    rect(0,0,w,12,band(0,0,0,12,'#fffee2ff','#fff4db00'))
    rect(0,h-12,w,12,band(0,h-12,0,h,'#11101700','#11101776'))
  })
  patch('textile',0,1024,512,256,'#82322b',(w,h)=>{
    for(let j=0;j<2;j++){
      const y=128*j
      for(let i=0;i<9;i++)rect(0,y+i*5,w,6,[gold,'#ad3927',cream,dark,sea][i%5])
      rect(0,y+33,w,90,dark)
      for(let i=0;i<8;i++){
        const x=i*64
        const diamond=(s,col)=>poly([[x-s,y+78],[x,y+78-s],[x+s,y+78],[x,y+78+s]],col)
        diamond(42,cream);diamond(35,sea);diamond(28,dark)
        diamond(21,pink);diamond(13,gold);diamond(5,cream)
      }
    }
    for(let i=0;i<w;i+=3)rect(i,0,1,h,'#210a0c41')
    for(let j=0;j<h;j+=3)rect(0,j,w,1,'#fff2d043')
    age(w,h,610)
  })
  patch('caution',512,1024,512,128,gold,(w,h)=>{
    for(let i=-128;i<w+64;i+=128)poly([[i,0],[i+64,0],[i-6,h],[i-70,h]],dark)
    age(w,h,1450)
  })
  patch('rope',512,1152,512,128,'#e6d9bc',(w,h)=>{
    for(let i=-8;i<w;i+=22){
      stroke([[i,0],[i+65,h]],7,'#4a3a306b')
      stroke([[i+7,0],[i+72,h]],6,'#ffffefd9')
    }
    age(w,h,470)
  })
  patch('bronze',1024,1024,512,256,band(0,0,0,256,'#d49154','#ffce70','#93612e','#a87b46','#7f4826'),(w,h)=>{
    for(let i=0;i<240;i++)rect(rand()*w,rand()*h,rand()*240,1.3,i%2?'#ffecac33':'#472d2726')
    age(w,h,1540)
  })
  patch('reed',1536,1024,512,256,'#674b38',(w,h)=>{
    for(let j=0;j<18;j++)for(let i=-1;i<10;i++){
      const x=(i+(j%2)*.5)*51.2,y=j*14.22
      rect(x,y,49,14,band(x,y,x,y+14,'#482914','#dfa96a','#bc8045','#724224'))
      rect(x,y,6,13,'#43181061')
    }
    age(w,h,1200)
  })
  const arrow=[[42,100],[132,100],[132,47],[224,128],[132,209],[132,156],[42,156]]
  for(const [i,id] of ['up','right','rose','ride','swing','down','pull','alert'].entries()){
    patch(id,i*256,1280,256,256,i===2?sea:gold,()=>{
      rect(8,8,240,240,dark);rect(16,16,224,224,i===2?sea:gold)
      if(!i)poly(arrow.map(([x,y])=>[y,256-x]),dark)
      if(i===1)poly(arrow,dark)
      if(i===2)rosette(128,128,99,dark,cream,gold)
      if(i===3||i===4){
        stroke([[27,42],[229,i===3?84:42]],11,dark)
        if(i===3){
          disc(128,60,18,18,dark);disc(128,60,7,7,gold)
          stroke([[128,60],[128,104]],10,dark)
        }else for(const x of [72,184])stroke([[x,42],[x,101]],8,dark)
        stroke([[62,102],[194,102]],13,dark)
        disc(127,128,16,16,dark)
        stroke([[88,95],[99,141],[142,165],[190,144]],14,dark)
        stroke([[166,95],[155,141],[139,165],[93,210]],14,dark)
        stroke([[121,150],[138,165],[101,196]],23,dark)
      }
      if(i===5){
        stroke([[48,79],[208,79]],33,dark)
        poly(arrow.map(([x,y])=>[y*.8+26,63+x*.649]),dark)
      }
      if(i===6){
        poly([[39,218],[39,170],[94,170],[94,218]],dark)
        poly([[136,218],[136,123],[219,123],[219,218]],dark)
        stroke([[58,143],[58,73],[138,73]],14,dark)
        poly([[133,36],[181,73],[133,110]],dark)
      }
      if(i===7){
        poly([[128,29],[231,216],[25,216]],dark)
        poly([[109,91],[147,91],[138,161],[118,161]],gold)
        disc(128,185,13,13,gold)
      }
      age(256,256,320)
    })
  }
  patch('safe',0,1536,1024,256,'#086756',(w,h)=>{
    rect(10,10,w-20,h-20,cream);rect(16,16,w-32,h-32,'#087864')
    for(let i=0;i<4;i++){
      p.save();p.translate(130,129);p.rotate(i*PI*.5+PI*.25)
      poly(arrow.map(([x,y])=>[107-x*.429,(y-128)*.4]),cream)
      p.restore()
    }
    disc(130,129,17,17,cream)
    text('PUNTO DE ENCUENTRO',589,97,80,cream,720)
    text('PARQUE   ABDÓN   CALDERÓN',589,173,43,'#a8f9d8',716)
    for(const x of [32,w-32])for(const y of [32,h-32])stud(x,y,7)
    age(w,h,780)
  })
  for(let j=0;j<2;j++)patch('line'+j,1024+512*j,1536,512,256,dark,(w,h)=>{
    rect(12,12,w-24,h-24,cream);rect(17,17,w-34,h-34,dark)
    rect(26,26,110,h-52,sea)
    rosette(81,66,30,dark,cream,gold)
    text(j?'02':'01',81,159,81,gold,98)
    text(j?'LAS FLORES':'EL CARMEN',318,106,54,cream,323)
    text(j?'41 m   /   −10 m':'36 m   /   −15 m',318,166,35,gold,324)
    for(const x of [27,w-27])for(const y of [27,h-27])stud(x,y,6)
    age(w,h,560)
  })
  for(const [i,id] of ['shutter','window'].entries())patch(id,256*i,1792,256,256,'#241a18',()=>{
    rect(9,8,238,240,'#b59164')
    rect(14,13,228,230,'#5d372a')
    for(let side of [0,1]){
      const x=24+109*side
      if(!i){
        for(let y=23;y<232;y+=16)rect(x,y,99,15,band(x,y,x,y+15,'#a26d3b','#573526','#2e191a'))
      }else{
        rect(x,24,99,207,band(x,24,x,234,'#172134','#4c4a59','#c88f65'))
        rect(x,24,53,207,'#141b2b41')
        for(let y of [78,128,177])rect(x,y,99,8,'#452d26')
        rect(x+45,23,8,209,'#4d322a')
      }
    }
    age(256,256,620)
  })
  patch('plain',512,1792,128,128,'#ffffff')
  patch('shade',640,1792,128,128,null,()=>{
    const gradient=p.createRadialGradient(64,64,2,64,64,58)
    for(const [u,a] of [[0,.85],[.28,.63],[.7,.19],[1,0]])gradient.addColorStop(u,'rgba(255,255,255,'+a+')')
    rect(0,0,128,128,gradient)
  })
  patch('cloth',512,1920,256,128,'#eee4d8',(w,h)=>{
    for(let q=0;q<128;q+=3)rect(0,q,w,1,'#2118292d')
    for(let q=0;q<256;q+=3)rect(q,0,1,h,'#fffeef61')
    age(w,h,200)
  })
  for(const [j,id] of ['flowers','street','rescue','market'].entries()){
    const phrase=['FLORES   •   CUENCA','MARISCAL  SUCRE','RESCATE','EL  CARMEN'][j]
    patch(id,768+(j%2)*512,1792+floor(j/2)*128,512,128,[pink,sea,dark,sea][j],(w,h)=>{
      stroke([[12,12],[500,12],[500,116],[12,116]],4,cream,true)
      if(j!==1)rosette(70,64,39,dark,cream,gold)
      text(phrase,j===1?256:298,66,j===2?79:56,cream,j===1?444:365,j===0||j===3?'serif':'sans-serif')
      age(w,h,230)
    })
  }
  patch('wheel',1792,1792,256,256,'#17232e',()=>{
    for(let i=0;i<16;i++){
      const a=PI*i/8
      disc(128+cos(a)*82,128+sin(a)*82,28,8,'#434e54',a)
      disc(128+cos(a)*85,128+sin(a)*85,24,6,'#121820',a)
    }
    disc(128,128,70,70,'#536471');disc(128,128,57,57,'#1d2228')
    disc(128,128,48,48,'#8498a6');disc(128,128,22,22,'#3f464c')
    for(let i=0;i<8;i++)stud(128+cos(i*PI/4)*37,128+sin(i*PI/4)*37,7)
  })
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=compact?2:6
  return {map,uv}
}
