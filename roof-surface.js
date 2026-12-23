import * as T from 'three'
import {random} from './route.js'

// Canvas atlas for the entire roof kit. Drawn once, only the first time
// this mission is entered. Patches are padded for grazing mip samples.
export function swatches(maps){
  const r=random(77405),c=document.createElement('canvas'),uv={}
  const N=c.width=c.height=2048
  const p=c.getContext('2d')
  const {sin,cos,PI}=Math
  function rect(x,y,w,h,col){p.fillStyle=col;p.fillRect(x,y,w,h)}
  function label(x,y,text,size,color,width,font='Strong'){
     p.font=size+'px '+font+', sans-serif';p.fillStyle=color
     p.textAlign='center';p.textBaseline='middle';p.fillText(text,x,y,width)
  }
  function poly(pts,fill){
    p.beginPath()
    for(const [x,y] of pts)p.lineTo(x,y)
    p.closePath();p.fillStyle=fill;p.fill()
  }
  function line(x,y,u,v,col,size=1){
    p.beginPath();p.moveTo(x,y);p.lineTo(u,v)
    p.strokeStyle=col;p.lineWidth=size;p.stroke()
  }
  function disk(x,y,w,col,h=w){
    p.beginPath();p.ellipse(x,y,w,h,0,0,PI*2);p.fillStyle=col;p.fill()
  }
  function ramp(y,h,...stops){
    const g=p.createLinearGradient(0,y,0,y+h)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  function patina(w,h,n=800){
    for(let j=0;j<n;j++){
      const x=r()*w,y=j%4?r()*h:(j%8?1-r()**2*.14:r()**2*.14)*h
      const l=r()**4*14+.3
      rect(x,y,l*1.2,l*.34,j%2?'#3716092d':'#ffffde2e')
      if(l>8){
        rect(x,y+l*.3,l*.7,1,'#feebae6b')
        for(let a=0;a<5;a++)rect(x+l*r()*1.3,y+8*r()-4,2*r(),1.6,'#2c1c2378')
      }
    }
  }
  function patch(id,x,y,w,h,fill,fn){
    p.save();p.translate(x,y)
    p.beginPath();p.rect(0,0,w,h);p.clip()
    if(fill)rect(0,0,w,h,fill)
    if(fn)fn(w,h)
    p.restore()
    uv[id]=[(x+3)/N,1-(y+h-3)/N,(w-6)/N,(h-6)/N]
  }
  const white='#f3f1db',dark='#252c35',gold='#ffbc2a'
  for(let i=0;i<6;i++){
   patch('plank'+i,0,i*128,1024,128,['#ac8666','#c69d72','#b7906b','#b28c67','#9e7552','#c2a07d'][i],(w,h)=>{
      const kx=w*(.16+.68*r()),ky=12+r()*(h-24),size=6+r()*8
      for(let j=0;j<165;j++){
        const a=-54+w*r(),b=-16+(h+32)*r(),len=48+r()*826
        let offset=r()*12
        p.beginPath()
        for(let x=a;x<a+len;x+=15){
          const warp=(b-ky)*.63*Math.exp(-(((x-kx)*.019)**2+((b-ky)*.032)**2))
          p.lineTo(x,b+1.36*sin(x*.026+offset)+2.18*sin(x*.019+b*.09)+warp)
        }
        p.lineWidth=.7+r()**3*6.5
        p.strokeStyle=j%3?'#451e0c29':'#fff6d237';p.stroke()
      }
      for(let j=14;j>1;j--){
        disk(kx+j*.46,ky,size*j*.228,j%2?'#391f1560':'#bd784469',size*j*.096)
      }
      for(let x of [0,w])for(let n=0;n<5;n++){
        const y=h*r(),l=r()**2*175+40
        poly([[x,y-4],[x,y+4],[x+(x?-l:l),y+7*r()]],'#36201688')
      }
      for(let x of [18,w-18])for(let y of [21,h-20]){
        disk(x,y+1,8,'#3d200bbf');disk(x,y,6,'#582e12')
        disk(x,y,4,'#c4c7bf');disk(x,y+1,3,'#555a58')
      }
      rect(0,0,w,7,'#e9bb9278');rect(0,h-5,w,5,'#392418af')
      patina(w,h,470)
   })
  }
  patch('terrace',1024,0,1024,768,'#674631',(w,h)=>{
    for(let j=0;j<8;j++)for(let i=-1;i<6;i++){
      const x=(i+(j%2)*.5)*204.8,y=j*96
      rect(x+1,y+1,202,94,['#b1704a','#aa6642','#bc7248','#915438','#994c31','#ab5238'][Math.floor(6*r())])
      rect(x+1,y+1,201,4,'#ffc58968');rect(x+1,y+1,3,92,'#d7aa9375')
      rect(x,y+89,205,6,'#61291570')
      for(let k=0;k<26;k++)disk(x+202*r(),y+93*r(),1+18*r()**3,k%3?'#411a0416':'#ffc59120')
    }
    patina(w,h,3500)
  })
  patch('metal',0,768,512,256,null,(w,h)=>{
    rect(0,0,w,h,ramp(0,h,'#969996','#fbf7e8','#d6d6ca','#bcc3c5','#969f9d'))
    for(let i=0;i<195;i++)rect(0,h*r(),w,1+2*r(),i%3?'#c8f6ff10':'#31372e14')
    patina(w,h,1710)
  })
  patch('grip',512,768,512,256,null,(w,h)=>{
    rect(0,0,w,h,ramp(0,h,'#984b0b','#ffad22','#ffd547','#f7a322','#ce6711'))
    for(let i=-50;i<610;i+=37){
      line(i,0,i-42,h,'#69381888',3)
      line(i+2,0,i-40,h,'#fff7ce88',2)
    }
    for(let i=0;i<54;i++)for(let j=0;j<24;j++){
      disk(i*10,j*11,2.5,'#7d2e1897',1.86)
      disk(i*10,j*11+2,2.2,'#ffefce9a',1.64)
    }
    patina(w,h,930)
  })
  patch('stone',1024,768,512,256,'#d1cfc3',(w,h)=>{
    for(let i=0;i<1320;i++)disk(r()*w,r()*h,1+(i<118?37:5)*r()**2,i%3?'#625b5633':'#f7f0da50')
    patina(w,h,550)
  })
  patch('canvas',1536,768,512,256,null,(w,h)=>{
    rect(0,0,w,h,ramp(0,h,'#9d8970','#f9eacf','#c0b8ab','#fff1d5','#8e8270'))
    for(let i=0;i<w;i+=5)rect(i,0,2,h,'#70593746')
    for(let i=0;i<h;i+=6)rect(0,i,w,2,'#5f523f4c')
    for(let y of [10,h-11])for(let x=6;x<w;x+=9)rect(x,y,6,2,white)
    patina(w,h)
  })
  patch('hazard',0,1024,1024,192,null,(w,h)=>{
    rect(0,0,w,h,ramp(0,h,'#ec8d1a','#ffcf3b','#ffae20','#c77819'))
    for(let x=-256;x<w+256;x+=256)poly([[x,0],[x+128,0],[x,h],[x-128,h]],'#282624')
    for(let x=0;x<w;x+=7)rect(x,2,1.4,h,'#fff2cf26')
    rect(0,5,w,4,'#fff2cf66');rect(0,h-8,w,6,'#25150b6b')
    patina(w,h,2700)
  })
  patch('turn',0,1216,1024,192,dark,(w,h)=>{
    for(let x=37;x<w-12;x+=245)poly([[x,19],[x+115,19],[x+203,96],[x+115,h-19],[x,h-19],[x+84,96]],gold)
    for(let k of [8,h-11])rect(9,k,w-18,3,'#fad49b')
    patina(w,h,820)
  })
  patch('safe',0,1408,1024,256,'#007356',(w,h)=>{
    p.strokeStyle=white;p.lineWidth=5;p.strokeRect(13,13,w-26,h-26)
    label(606,136,'ZONA SEGURA',138,white,737)
    p.save();p.translate(141,128)
    for(let i=0;i<4;i++){
      poly([[20,20],[65,20],[51,35],[86,70],[70,86],[35,51],[20,65]],white)
      p.rotate(PI*.5)
    }
    for(let i=-1;i<=1;i++){
      disk(i*19,i?8:-12,6,white);rect(i*19-6,i?16:-4,12,19,white)
    }
    p.restore()
    patina(w,h,560)
  })
  patch('works',1024,1024,1024,384,'#ebe2cb',(w,h)=>{
    rect(0,0,244,h,'#20444d')
    rect(0,0,1024,17,'#c0472c')
    rect(346,66,572,5,dark)
    rect(346,301,572,8,dark)
    label(634,140,'SANTA ANA',106,'#203d3d',637)
    label(632,240,'R E S T A U R A C I Ó N',54,'#653722',614)
    for(let i=0;i<3;i++){
      const x=61+i*61,y=i===1?162:202
      rect(x-25,y,50,293-y,white)
      disk(x,y,25,white,32);rect(x-4,y-49,8,43,white)
      rect(x-14,y-40,28,6,white)
      for(let k=-1;k<=1;k++)rect(x+k*12-3,y+8,6,26,'#20444d')
    }
    rect(30,299,184,8,white)
    patina(w,h,1150)
  })
  patch('arrow',1024,1408,256,256,null,(w,h)=>{
    poly([[8,226],[8,145],[128,30],[248,145],[248,226],[128,121]],white)
  })
  patch('warning',1280,1408,256,256,gold,(w,h)=>{
    poly([[128,14],[221,165],[35,165]],dark)
    poly([[128,46],[191,148],[65,148]],gold)
    label(128,104,'!',91,dark,61);label(128,202,'PELIGRO',53,dark,194)
    patina(w,h,380)
  })
  patch('mesh',1536,1408,256,256,null,(w,h)=>{
    for(let k=0;k<=16;k++){
      rect(k*16-1,0,4,h,'#ffe5c0')
      rect(0,k*16-1,w,4,'#f7d6b3')
    }
  })
  patch('rivet',1792,1408,128,128,null,()=>{
    disk(64,64,57,'#494540')
    disk(64,62,52,'#ddd8c4')
    disk(64,65,47,'#9e988f')
    const verts=n=>Array.from({length:6},(_,i)=>[64+n*sin(i*PI/3),66+n*cos(i*PI/3)])
    poly(verts(37),'#3b3936');poly(verts(32),'#e5dbcc');poly(verts(27),'#807973')
    disk(64,65,12,'#504b42')
  })
  patch('solid',1920,1408,128,128,'#ffffff')
  patch('shade',1792,1536,256,128,null,(w,h)=>{
    p.scale(2,1)
    const g=p.createRadialGradient(64,64,0,64,64,58)
    g.addColorStop(0,'#ffffffde');g.addColorStop(.48,'#ffffff81');g.addColorStop(1,'#ffffff00')
    rect(0,0,128,h,g)
  })
  const districts=[
     ['CATEDRAL','NUEVA'],['CALLE','SANTA ANA'],['SEMINARIO','SAN LUIS'],
     ['PATIO','CENTRAL'],['ARCADAS','SAN LUIS'],['BENIGNO','MALO']
  ]
  for(let i=0;i<6;i++)patch('stage'+i,i*256,1664,256,384,'#174852',(w,h)=>{
    rect(0,0,w,15,'#ffb90d');rect(0,15,w,9,'#285aa1');rect(0,24,w,9,'#d33622')
    rect(11,34,2,338,'#ddc5a4');rect(243,34,2,338,'#ddc5a4');rect(11,370,234,2,'#ddc5a4')
    label(128,76,'C U E N C A',31,'#ffd18b',187)
    label(128,166,'0'+(i+1),144,white,184,'Title')
    rect(38,243,180,3,'#fde3bb')
    label(128,280,districts[i][0],47,white,208)
    label(128,329,districts[i][1],49,'#ffce69',208)
    patina(w,h,740)
  })
  // Wrought-iron scrolls and a cast rosette share the last atlas strip.
  patch('ironwork',1536,1664,320,192,null,(w,h)=>{
    p.translate(160,96)
    p.lineJoin='round'
    const stroke=(color,weight)=>{
      p.strokeStyle=color;p.lineWidth=weight
      p.beginPath()
      p.moveTo(0,-78);p.lineTo(88,0);p.lineTo(0,78);p.lineTo(-88,0);p.closePath()
      p.stroke()
      for(let i=0;i<4;i++){
        p.beginPath();p.arc(0,-29,25,0,2*PI);p.stroke()
        p.rotate(PI/2)
      }
      for(let i=0;i<2;i++){
        p.save();p.scale(1,i?-1:1)
        for(let j=0;j<2;j++){
          p.beginPath();p.moveTo(156,0)
          p.bezierCurveTo(135,0,129,-31,103,-31)
          p.bezierCurveTo(71,-31,69,-76,106,-76)
          p.bezierCurveTo(132,-76,132,-48,109,-48)
          p.stroke()
          p.beginPath();p.moveTo(40,0);p.lineTo(160,0)
          p.moveTo(-3,-87);p.lineTo(160,-87);p.stroke()
          p.scale(-1,1)
        }
        p.restore()
      }
    }
    stroke('#2d2827',12)
    p.translate(-1,-1);stroke('#68534a',8);p.translate(1,1)
    for(let x of [-88,0,88]){
       disk(x,0,11,'#372a26');disk(x,0,8,'#996b35');disk(x-2,-2,5,'#dbc28e')
    }
  })
  patch('rosette',1856,1664,192,192,null,(w,h)=>{
    p.translate(96,96)
    for(const [r,c] of [[92,'#452d1f'],[88,'#c89759'],[84,'#6c4830'],[75,'#301f19'],[72,'#7f532b']])disk(0,0,r,c)
    for(let n=0;n<32;n++){
       disk(0,-80,4,'#b28547');disk(-1,-81,2,'#ebcc95')
       p.rotate(PI/16)
    }
    for(let n=0;n<8;n++){
       disk(2,-39,16,'#4a3327',35);disk(0,-38,14,'#ad7543',31)
       disk(-3,-41,7,'#d9ad78',25);disk(-4,-51,4,'#f7deb1',11)
       disk(5,-38,5,'#674328',25)
       p.rotate(PI/4)
    }
    disk(0,0,21,'#4d3424');disk(0,0,17,'#c4874f');disk(-3,-3,13,'#e2b981');disk(-6,-6,7,'#fdf2c7')
  })
  patch('tape',1536,1856,512,192,'#c4442e',()=>{
    for(let x=0;x<512;x+=128)poly([[x,0],[x+64,0],[x,192],[x-64,192]],'#f2ecd9')
    patina(512,192,410)
  })
  // Scanned timber, brick, metal and stone share the drawn layout exactly.
  // Signs, ironwork and markings below them remain the original artwork.
  let relief
  if(maps){
    p.drawImage(maps.roofColor.image,0,0)
    const s=document.createElement('canvas');s.width=s.height=N
    const q=s.getContext('2d')
    q.fillStyle='#8080a6';q.fillRect(0,0,N,N)
    q.drawImage(maps.roofSlope.image,0,0)
    relief=new T.CanvasTexture(s)
    relief.anisotropy=4
  }
  const atlas=new T.CanvasTexture(c)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  const basic={map:atlas,vertexColors:true,side:T.DoubleSide}
  return {
    uv,
    solid:relief?new T.MeshStandardMaterial({...basic,alphaTest:.42,normalMap:relief,roughness:1,metalness:0})
      :new T.MeshLambertMaterial({...basic,alphaTest:.42}),
    shade:new T.MeshBasicMaterial({...basic,transparent:true,depthWrite:false,polygonOffset:true,
                              polygonOffsetFactor:-1,polygonOffsetUnits:-2,forceSinglePass:true})
  }
}
