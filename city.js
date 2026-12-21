import * as THREE from 'three'

// A small texture atlas keeps the painted details on the historic facades
// available up close without modelling each window frame and iron grille.
function paint(size, height, draw, repeat = false) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = height
  const c = canvas.getContext('2d')
  draw(c)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function grain(c, random, amount) {
  const {width,height} = c.canvas
  const img = c.getImageData(0,0,width,height)
  const p = img.data
  for (let i=0; i<p.length; i+=4) {
    const n = random() * amount - amount*.5
    p[i]+=n
    p[i+1]+=n
    p[i+2]+=n
  }
  c.putImageData(img,0,0)
}

function facades(r) {
  const wall = ['#f4eada','#dfa359','#eacaba','#fbf1e7','#d6e2d5','#cf7d54','#e6d298','#e6dacc','#d4ad7c','#9e7470','#e6ded1','#d4dadb','#e0c7aa','#eed39e','#c5c7c2','#e0dfda']
  const wood = ['#375553','#593420','#713d32','#44352b','#2e413e','#523b2b','#355260','#40352b','#503735','#222d33','#435259','#3d4e5b','#344751','#363938','#52616b','#333d43']
  return paint(2048,2048,c=>{
    function box(x,y,w,h,co) { c.fillStyle=co; c.fillRect(x,y,w,h) }
    function blend(x,y,w,h,color1,color2,side=false) {
      const g = c.createLinearGradient(x,y,x+(side?w:0),y+(side?0:h))
      g.addColorStop(0,color1)
      g.addColorStop(1,color2)
      box(x,y,w,h,g)
    }
    function arch(x,y,w,h,a,co) {
      c.beginPath()
      c.moveTo(x,y+h)
      c.lineTo(x,y+a)
      if(a) c.ellipse(x+w*.5,y+a,w*.5,a,0,Math.PI,2*Math.PI)
      else c.lineTo(x+w,y)
      c.lineTo(x+w,y+h)
      c.fillStyle=co
      c.fill()
    }
    for (let i=0;i<16;i++) for (let j=0;j<4;j++) {
      c.save()
      c.translate((i%8)*256,(j+4*(i>>3))*256)
      c.beginPath()
      c.rect(0,0,256,256)
      c.clip()
      const modern = i>=10, door = j==2, bal = j==1
      const trim = modern ? '#e0dfd6' : i%4==0 ? '#caa77c' : '#f2e7cd'
      const x = modern?16:door?44:bal?63:73
      const y = modern?40:door?55:bal?39:48
      const w = 256-2*x, h = (door?256:bal?227:198)-y
      const a = modern||i%3==2?0:door?48:i%2?16:35
      const tone = wood[i]
      box(0,0,256,256,wall[i])
      if(i==8||i==9) {
        for(let l=0;l<256;l+=11) {
          box(0,l,256,1.4,'#fff2')
          for(let k=l%2?0:14;k<256;k+=28) box(k,l,1,11,'#45211136')
        }
      }
      // Water stains and broken areas of old limewash
      for(let n=0;n<150;n++) {
        const u=r()*256
        blend(u,r()*256-22,2+r()*9,6+r()*45,'rgba(92,61,34,.06)','rgba(92,61,34,0)')
      }
      if (door) {
        box(0,192,256,64,'#695e586e')
        for(let k=192;k<256;k+=16) {
          box(0,k,256,1,'#2f282933')
          for(let u=k%32;u<256;u+=40) box(u,k,1,16,'#2f28293b')
        }
        blend(0,208,256,48,'#59493d00','#2517139d')
      } else {
        box(0,240,256,16,trim)
        box(0,240,256,3,'#fff6')
        box(0,251,256,5,'#20150c42')
      }
      blend(0,0,256,modern?12:31,'#301f15a3','#301f1500')
      if(door||bal) {
        box(0,0,9,256,trim)
        box(247,0,9,256,trim)
        box(6,0,4,256,'#83695799')
        blend(10,0,15,256,'#3823154b','#38231500',true)
      }
      if(j==3) { // blank gable / party wall
        c.restore()
        continue
      }
      if(bal) {
        blend(38,221,202,35,'#271814c0','#27181458')
        box(46,223,166,8,'#635039')
      }
      arch(x-8,y-4,w+26,h+23,a*1.17,'#281e1c52')
      arch(x-12,y-12,w+24,h+20,a*1.17,trim)
      arch(x-3,y-3,w+6,h+6,a,'#785e48')
      arch(x,y,w,h,a,'#211819')
      c.save()
      c.clip()
      blend(x+7,y+8,w-10,h-10,'#72868a','#1f2629')
      box(x+7,y+9,w-10,h*.4,'#e7f8ff1e')
      // Reflected tree crowns on park-facing windows.
      for(let n=0;n<170;n++){
        const u=r(),v=.45+.07*Math.sin(11*u+2*i)+.18*r()
        c.beginPath();c.arc(x+w*u,y+h*v,1+r()*9,0,Math.PI*2)
        c.fillStyle=r()>.6?'#d2dc9612':'#13211a29';c.fill()
      }
      for(let n=0;n<18;n++)box(x+w*r(),y,1+r()*2,h,'#fbf7e809')
      // Reflections of eaves and clouds in the upper glass
      c.fillStyle='#c9e4fb2e'
      c.beginPath()
      c.moveTo(x+4,y+.48*h)
      c.lineTo(x+w*.57,y+h*.21)
      c.lineTo(x+w,y+h*.32)
      c.lineTo(x+w,y)
      c.lineTo(x+4,y)
      c.fill()
      if (!modern&&(door||bal)) {
        box(x,y+h*.68,w,h*.32,tone)
        for(let q=0;q<2;q++) {
          box(x+11+q*w*.5,y+h*.72,w*.5-22,h*.24,'#100a0580')
          box(x+14+q*w*.5,y+h*.72+4,w*.5-26,h*.24-4,tone)
        }
      }
      if(!modern&&i%3==1&&!door) {
        for(let q=0;q<2;q++) {
          const u=x+5+q*w*.5
          box(u,y+5,w*.5-10,h-10,tone)
          for(let v=y+12;v<y+h-9;v+=7) {
            box(u+5,v,w*.5-20,3,'#120e095c')
            box(u+5,v+3,w*.5-20,1,'#f6e8cd57')
          }
        }
      }
      const cols=modern?4:2
      for(let n=1;n<cols;n++) {
        box(x+w*n/cols-3,y,6,h,tone)
        box(x+w*n/cols-3,y,1,h,'#fff7')
      }
      box(x,y+h*.27,w,5,tone)
      box(x,y+h*.27,w,1,'#fff5')
      if(!modern) box(x,y+h*.52,w,3,tone)
      blend(x,y,w,38,'#120d0ec9','#120d0e00')
      blend(x,y,22,h,'#120d0ec9','#120d0e00',true)
      c.restore()
      if(!a) {
        box(x-19,y-16,w+38,9,trim)
        box(x-19,y-9,w+38,4,'#52382770')
        box(x-19,y-16,w+38,2,'#fff9')
      } else if(!modern) {
        box(119,y-18,18,20,trim)
        box(119,y-18,18,3,'#fff9')
        box(135,y-15,3,18,'#52382770')
      }
      if(!bal&&!door) {
        box(x-14,y+h+2,w+28,11,trim)
        box(x-14,y+h+2,w+28,3,'#fff8')
        box(x-14,y+h+11,w+28,3,'#4834278c')
        blend(x-11,y+h+14,w+30,12,'#27181473','#27181400')
      }
      if(door&&!modern){
        // Twin bronze latches, small kickplates and metal lock cases.
        for(const u of [117,139]){
          box(u-3,196,6,14,'#211009')
          box(u-2,197,4,12,'#aa763a')
          box(u-2,197,2,10,'#f4d386')
        }
        box(x+6,245,w-11,5,'#41261a')
        box(x+6,245,w-11,1,'#c79b74')
      }
      c.restore()
    }
    grain(c,r,16)
  })
}

function tiles(r) {
  return paint(512,512,c=>{
    // Interlocking fired-clay pantiles
    c.fillStyle='#5b3728'
    c.fillRect(0,0,512,512)
    for(let j=-1;j<8;j++) for(let i=0;i<16;i++){
      const u=i*32,v=j*64
      const g=c.createLinearGradient(u,v,u+32,v)
      const b=42+r()*14,hue=9+r()*10
      for (const [t,l] of [[0,-19],[.08,-4],[.27,10],[.41,6],[.51,-7],[.6,-16],[.72,-9],[.88,0],[1,-9]]) {
        g.addColorStop(t,'hsl('+hue+',48%,'+(b+l)+'%)')
      }
      c.fillStyle=g
      c.fillRect(u,v,32,64)
      c.fillStyle='#3b140ba0'
      c.fillRect(u,v,32,5+r()*4)
      c.fillStyle='#ffedcc6b'
      c.fillRect(u,v+62,32,2)
    }
    // Soot, clay chips and oxide blooms. The lower overlapping row catches
    // bright light, while the underlap is left in deep red-brown shadow.
    for(let j=0;j<8;j++)for(let i=0;i<16;i++){
      const u=i*32,v=j*64
      c.fillStyle=r()<.5?'#ffde991a':'#24161128';c.fillRect(u,v,32,64)
      c.fillStyle='#39190eaa';c.fillRect(u,v+59,32,4)
      c.fillStyle='#ffc58f91';c.fillRect(u+3,v+56,23,3)
      c.fillStyle='#5d2e1b66';c.fillRect(u+26,v+57,5,5)
      if(r()<.39){
        for(let k=0;k<15;k++){
          c.fillStyle=r()>.5?'#b5a9805d':'#3f352b47'
          c.fillRect(u+r()*30,v+50+r()*11,1+r()*4,1+r()*3)
        }
      }
    }
    grain(c,r,27)
  },true)
}

// Reliefs and hand-painted glazing share one atlas so all ornamental surfaces
// on a block can be drawn together. Return named, inset UV rectangles for them.
function historicAtlas(r) {
  const cells={}
  const map=paint(2048,2048,c=>{
    const pi=Math.PI,full=2*pi
    function rect(x,y,w,h,co){c.fillStyle=co;c.fillRect(x,y,w,h)}
    function line(x1,y1,x2,y2,co,w=1){
      c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=co;c.lineWidth=w;c.stroke()
    }
    function ring(x,y,rad,sw,col){
      c.beginPath();c.arc(x,y,rad,0,full);c.strokeStyle=col;c.lineWidth=sw;c.stroke()
    }
    function shade(y,h,a,b){
      let g=c.createLinearGradient(0,y,0,y+h)
      g.addColorStop(0,a);g.addColorStop(1,b);return g
    }
    function cell(name,x,y,w,h,fn) {
      const a=(x+2)/2048,b=1-(y+h-2)/2048,d=(x+w-2)/2048,e=1-(y+2)/2048
      cells[name]=[a,b,d,b,d,e,a,e]
      c.save(); c.translate(x,y)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      fn(w,h); c.restore()
    }
    for(let i=0;i<4;i++)cell('glass'+i,i*512,0,512,768,(w,h)=>{
      rect(0,0,w,h,shade(0,h,'#819ca9','#253539'))
      // Muted sky, a distant ridge, rooftops and layered foliage.
      for(let k=0;k<4;k++){
        const y=100+k*58
        c.beginPath();c.moveTo(0,h)
        for(let u=0;u<=w+2;u+=2)c.lineTo(u,y+51*Math.sin(.009*u+1.42*k+i)+15*r())
        c.lineTo(w,h);c.fillStyle=['#709099','#5e767d','#56686a','#383d37'][k];c.fill()
      }
      for(let k=0;k<14;k++){
        const x=k*41-6,y=275+r()*67
        rect(x,y,42,70,'#97897c42');rect(x-3,y,46,8,'#8f574758')
        for(let l=0;l<3;l++)rect(x+5+l*13,y+14,7,12,'#2b292a99')
      }
      for(let k=0;k<3000;k++){
        let u=w*r(),v=h*.47+64*Math.sin(u*.009+i)+20*Math.sin(u*.037+2*i)+r()**2*370
        c.beginPath();c.arc(u,v,2+r()*12,0,full)
        c.fillStyle=['#17302a72','#38534766','#65745250','#996e4526'][k%4];c.fill()
      }
      rect(0,0,w,h,shade(0,h,'#0b1c2d94','#070a1097'))
      for(let k=0;k<4;k++)for(let j=0;j<5;j++){
        const a=w/4,b=h/5
        rect(a*k,b*j,a,b,r()<.5?'#f0d6820c':'#0818301d')
        if(r()<.11)rect(a*k+3,b*j+3,a-6,b-5,'#47636733')
      }
      // Soft sky streak and a few high-contrast reflections break up the glass.
      c.beginPath();c.moveTo(0,h*.37);c.lineTo(w,h*.068);c.lineTo(w,h*.14)
      c.lineTo(0,h*.46);c.fillStyle='#b7e0f312';c.fill()
      for(let j=0;j<300;j++)rect(r()*w,r()*h,r()*3,r()*87,'#f9e1b811')
      rect(0,0,w,h*.25,shade(0,h*.25,'#0b10137b','#0d151700'))
      const sides=c.createLinearGradient(0,0,w,0)
      ;[[0,.72],[.135,0],[.84,0],[1,.52]].forEach(([stop,a])=>sides.addColorStop(stop,'rgba(6,9,12,'+a+')'))
      rect(0,0,w,h,sides)
    })
    cell('door',0,768,512,768,(w,h)=>{
      rect(0,0,w,h,'#653c27')
      for(let k=0;k<4400;k++){
        let x=r()*w,y=r()*h-100
        line(x,y,x+4*r()-2,y+26+r()*243,r()>.55?'#ffc59214':'#20110a24',1+3*r())
      }
      for(let i=0;i<2;i++)for(let j=0;j<3;j++){
        c.save();c.translate(i*256+128,j*256+128)
        for(let k=0;k<2;k++){
          for(const [off,sw,col] of [[125,8,'#382214'],[118,8,'#925634'],[112,6,'#b37e54'],[107,7,'#2c160d'],[101,4,'#714226']]){
            c.strokeStyle=col;c.lineWidth=sw;c.strokeRect(-off,-off,off*2,off*2)
          }
          c.rotate(pi/4);c.scale(.602,.602)
        }
        c.restore()
        c.save();c.translate(i*256+128,j*256+128)
        for(let k=0;k<16;k++){
          c.rotate(full/16)
          c.fillStyle='#2e180f';c.beginPath();c.ellipse(1,32,6,25,.07,0,full);c.fill()
          c.fillStyle='#996447';c.beginPath();c.ellipse(-2,31,3,24,.03,0,full);c.fill()
        }
        ring(0,0,14,10,'#301608');ring(0,-3,11,2,'#c89159')
        rect(-9,-9,18,18,'#341c11')
        c.restore()
      }
      rect(250,0,12,h,'#291406')
      rect(252,0,3,h,'#be875c')
      rect(0,0,w,h,shade(0,h,'#140a064f','#140a0611'))
    })
    // Stone frieze with recessed flowers, portico lettering and capitals.
    cell('rosette',512,768,256,256,(w,h)=>{
      rect(0,0,w,h,'#e4ddcf')
      for(const [off,col] of [[5,'#766455'],[-1,'#fffcf6']]){
        c.save();c.translate(128,128+off)
        ring(0,0,105,7,col);ring(0,0,96,4,col);ring(0,0,18,7,col)
        for(let i=0;i<12;i++){
          c.rotate(pi/6)
          c.beginPath();c.ellipse(0,54,11,30,0,0,full);c.strokeStyle=col;c.lineWidth=7;c.stroke()
          line(0,40,0,68,col,3)
          c.rotate(pi/12)
          ring(0,85,5,4,col)
          ring(0,115,3,5,col)
          c.rotate(-pi/12)
        }
        c.restore()
      }
    })
    cell('acanthus',768,768,256,256,(w,h)=>{
      rect(0,0,w,h,shade(0,h,'#b9aa9c','#746252'))
      for(const [off,col] of [[5,'#524039'],[-2,'#fff9ea']]){
        c.save();c.translate(0,off)
        for(let k=0;k<=4;k++){
          const x=k*64
          for(let s of [-1,1]){
            c.beginPath();c.moveTo(x,246);c.bezierCurveTo(x+40*s,215,x+19*s,100,x,94)
            c.bezierCurveTo(x-18*s,110,x-24*s,147,x-2*s,195);c.lineWidth=10;c.strokeStyle=col;c.stroke()
          }
          for(let j=0;j<6;j++)line(x-20,222-j*10,x+18,229-j*10,col,3)
          ring(x+30,83,13,7,col)
        }
        for(let x of [-8,80,168,256]){ring(x,37,25,12,col);ring(x,37,12,6,col)}
        rect(0,3,w,8,col);rect(0,234,w,8,col)
        c.restore()
      }
    })
    const labels=[
      ['PORTA  CŒLI','#eae4db','#b6a894'],
      ['CALLE  LUIS  CORDERO','#f8f4eb','#1a2323'],
      ['CALLE  MARISCAL  SUCRE','#f7f5ef','#172426'],
      ['MUSEO  DE  ARTE  RELIGIOSO','#6b5643','#f6d486'],
      ['SEMINARIO   SAN   LUIS','#eee6d9','#645036'],
      ['GOBERNACIÓN  DEL  AZUAY','#f6f1e7','#69512c'],
      ['MUNICIPIO  DE  CUENCA','#32313a','#e6d9b3'],
      ['PASAJE  HORTENSIA  MATA','#573929','#ffdfb3'],
      ['SANTA   ANA','#fbf9f1','#14343f'],
      ['CATEDRAL  VIEJA','#76603b','#ffdfac']
    ]
    labels.forEach(([s,bg,co],i)=>{
      const x=i<8?1024:512,y=(i<8?768:1024)+(i%8)*96
      cell('sign'+i,x,y,i<8?1024:512,96,(w,h)=>{
        rect(0,0,w,h,bg);c.textAlign='center';c.textBaseline='middle'
        c.font=(i===5?'':'bold ')+'56px Georgia,serif'
        if(i===0||i===5){
          c.font='bold 62px Georgia,serif'
          c.fillStyle='#493b316e';c.fillText(s,w*.5+2,h*.54+3,w-48)
          c.fillStyle='#fff';c.fillText(s,w*.5-2,h*.54-2,w-48)
        }else{
          c.strokeStyle=co;c.lineWidth=4;c.strokeRect(9,8,w-18,h-16)
          ring(22,20,3,3,co);ring(w-22,h-20,3,3,co)
        }
        c.fillStyle=co;c.fillText(s,w*.5,h*.54,w-50)
      })
    })
    cell('soffit',512,1216,512,160,(w,h)=>{
      rect(0,0,w,h,shade(0,h,'#37302b','#fffcf4'))
      for(let k=0;k<400;k++){
        rect(r()*w,0,1+4*r(),20+r()*138,'#5e442d11')
      }
    })
    cell('foot',512,1376,512,160,(w,h)=>{
      rect(0,0,w,h,'#a59989')
      for(let i=0;i<8;i++){
        let x=64*i
        rect(x,0,62,h,r()>.5?'#53453f62':'#8e796f88')
        rect(x,0,1,h,'#4b4134')
        for(let j=0;j<120;j++)rect(x+r()*64,h*r(),r()*4,r()*9,r()<.5?'#40291a2d':'#f8ddb62d')
      }
      rect(0,0,w,h,shade(0,h,'#52483c00','#30271d86'))
    })
    cell('rubble',0,1536,384,512,(w,h)=>{
      rect(0,0,w,h,'#635748')
      for(let y=0;y<h;y+=64){
        let x=-(y%128)
        while(x<w){
          let u=94+Math.floor(r()*92),col=33+r()*24
          rect(x,y,u-3,61,'hsl(30,15%,'+col+'%)')
          rect(x,y,u-2,5,'#baa277bf')
          rect(x,y,3,61,'#cfb18a8d')
          rect(x,y+57,u-3,4,'#413631bc')
          for(let i=0;i<150;i++)rect(x+u*r(),y+61*r(),r()*6,r()*8,r()<.5?'#14131317':'#e5cdba22')
          x+=u
        }
      }
      rect(0,0,w,h,shade(0,h,'#45352682','#604c3900'))
    })
    // Bookshop and ceramics stalls behind the portales. Work at atlas
    // resolution so each display can sit behind a separate wooden frame.
    for(let shop=0;shop<2;shop++)cell('shop'+shop,384+320*shop,1536,320,512,(w,h)=>{
      rect(0,0,w,h,shade(0,h,'#2b1a13','#130f0a'))
      for(let shelf=0;shelf<4;shelf++){
        const y=116+98*shelf
        rect(0,y-77,w,77,shade(y-77,77,'#a86d33','#452a21'))
        rect(0,y,w,16,'#2f1d15')
        rect(0,y-5,w,7,'#8e492a')
        rect(0,y-7,w,4,'#d9a06a')
        if(!shop){
          for(let x=3;x<w;){
            const size=6+r()*11,top=y-38-r()*35
            rect(x,top,size-1,y-top-7,['#844230','#a0452a','#bf8d56','#3d4b37','#964b31','#54392b','#4e3d28'][Math.floor(7*r())])
            rect(x+1,top,1,y-top-7,'#f3ecae88')
            for(const v of [top+2,top+7,top+13,y-13])rect(x+1,v,size-3,2,'#e8c27fbd')
            x+=size
          }
        }else{
          for(let x=32;x<w;x+=64){
            const radius=13+r()*14,height=22+r()*27
            const col=['#c36243','#7c8474','#59807d','#e5d7c2','#a33f26','#deb869'][Math.floor(r()*6)]
            const g=c.createLinearGradient(x-radius,0,x+radius,0)
            g.addColorStop(0,'#5d3628');g.addColorStop(.31,col);g.addColorStop(.53,col);g.addColorStop(1,'#3b291f')
            c.beginPath();c.ellipse(x,y-height*.5-7,radius,height*.5,0,0,full);c.fillStyle=g;c.fill()
            rect(x-radius*.43,y-height-14,radius*.86,15,g)
            rect(x-radius*.55,y-height-18,radius*1.1,5,col)
            for(const v of [-2,3])rect(x-radius,y-height*.5-7+v,radius*2,2,'#d7ab71c2')
            rect(x-radius*.61,y-10,1.22*radius,5,col)
          }
        }
      }
      for(let x of [0,151,w-13])rect(x,0,15,h,'#321e13')
      rect(0,0,w,h,shade(0,h,'#24160b60','#34160518'))
      rect(0,423,w,89,shade(423,89,'#6c4623','#352013'))
      for(let x of [0,160]){
        c.strokeStyle='#926339';c.lineWidth=6;c.strokeRect(x+9,434,140,61)
        rect(x+18,444,123,41,'#29170f')
      }
      c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,109);c.lineTo(0,313);c.fillStyle='#b6c4d61d';c.fill()
    })
    cell('paving',1024,1536,1024,512,(w,h)=>{
      rect(0,0,w,h,'#817262')
      for(let i=0;i<16;i++)for(let j=0;j<8;j++){
        let x=64*i,y=64*j
        rect(x,y,61,61,(i+j)%2?'#c6a684':'#d2c7ae')
        if(!(i*j)||i===15||j===7)rect(x+4,y+4,53,53,'#854630')
      }
      for(let k=0;k<2140;k++)rect(w*r(),h*r(),r()*5,r()*7,r()<.4?'#65504242':'#f8f5e638')
    })
    grain(c,r,16)
  })
  return {map,cells}
}

function limewash(r){
  return paint(512,512,c=>{
    const im=c.createImageData(512,512)
    const q=im.data,noise=Float32Array.from({length:65536},r)
    function f(i,j,n){
      let u=i*n/512,v=j*n/512,x=Math.floor(u),y=Math.floor(v)
      const a=u-x,b=v-y,V=(i,j)=>noise[(i%n)+(j%n)*n]-.5
      return (1-b)*((1-a)*V(x,y)+a*V(x+1,y))+b*((1-a)*V(x,y+1)+a*V(x+1,y+1))
    }
    for(let j=0;j<512;j++) for(let i=0;i<512;i++){
      const l=242+f(i,j,4)*9+f(i,j,8)*8+f(i,j,32)*7+f(i,j,128)*11+(r()-.5)*14
      const k=(j*512+i)*4
      q[k]=l;q[k+1]=l-.5;q[k+2]=l-2;q[k+3]=255
    }
    c.putImageData(im,0,0)
    for(let k=0;k<125;k++){
      const x=r()*512,y=r()*512
      c.fillStyle='#7a65510b';c.fillRect(x,y,r()*6,21+r()*112)
    }
  },true)
}

function mosaic(r){
  return paint(512,512,c=>{
    c.fillStyle='#e3d7bc';c.fillRect(0,0,512,512)
    function tile(ps){
      c.beginPath();ps.forEach(([x,y])=>c.lineTo(x*64,y*64));c.closePath()
      c.fillStyle=r()>.45?'#496d5d':r()>.48?'#739183':'#2f5e59';c.fill()
      c.lineWidth=3;c.strokeStyle='#e3d7bf';c.stroke()
    }
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      if(i%2)continue
      const a=j%2?1:0
      for(const o of (i===6?[-8,0]:[0])){
        const u=i+a+o
        tile([[u,j],[u+2,j],[u+1,j+1]])
        tile([[u+1,j+1],[u+3,j+1],[u+2,j]])
      }
    }
    c.fillStyle='#45766542';c.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=32){
      c.fillStyle='#ddd9c6';c.fillRect(0,y,37,32)
      c.fillStyle=y%64?'#2e5d4f':'#35594f';c.fillRect(2,y+2,32,27)
    }
    grain(c,r,29)
  },true)
}

function scrollwork(c,x,y,w,h){
  c.save();c.translate(x,y);c.scale(w/100,h/200)
  c.lineWidth=5;c.lineCap='round';c.strokeStyle='#292421'
  for(const a of [-1,1])for(const b of [-1,1]){
    c.save();c.translate(50,100);c.scale(a,b)
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(85,57,5,50,7,79)
    c.bezierCurveTo(11,111,61,89,36,72);c.bezierCurveTo(28,67,18,73,22,83)
    c.moveTo(25,47);c.bezierCurveTo(89,13,12,-20,22,10)
    c.moveTo(48,0);c.lineTo(48,100);c.lineTo(-4,100)
    c.stroke();c.restore()
  }
  c.beginPath();c.arc(50,100,9,0,Math.PI*2);c.fillStyle='#6b512d';c.fill()
  c.restore()
}
function bellRail(){
  return paint(512,256,c=>{
    for(let k=0;k<4;k++)scrollwork(c,k*128,0,128,256)
  },true)
}
function balcony(r) {
  return paint(512,256,c=>{
    for(let k=0;k<5;k++)scrollwork(c,k*102,41,104,206)
    for(const y of [40,51,238,249]){
      c.fillStyle='#181919';c.fillRect(0,y,512,7)
      c.fillStyle='#9e714a';c.fillRect(0,y,512,2)
    }
    for(const x of [35,339]){
      c.fillStyle='#743920';c.fillRect(x,53,139,38)
      c.fillStyle='#b46542';c.fillRect(x-5,44,149,15)
      for(let i=0;i<275;i++){
        c.fillStyle=(i<222?['#1e2715','#49622e','#354a28','#606b36']:['#a72830','#ee4621','#e8cc98'])[Math.floor(r()*(i<222?4:3))]
        c.beginPath();c.arc(x+r()*151-7,14+r()*43+Math.sin(i*.3)*12,2+r()*7,0,Math.PI*2);c.fill()
      }
    }
  })
}

// Geometry for each city district is emitted once, grouped by material.
class Batch {
  constructor(material) {
    this.material = material
    this.color=new THREE.Color()
    this.xyz=[]
    this.uv=[]
    this.rgb=[]
    this.elements=[]
  }
  face(points,col,uv,shades) {
    const i=this.xyz.length/3
    const c=typeof col==='number'?this.color.setHex(col):col
    for(let k=0;k<points.length;k++) {
      const f=shades?shades[k]:1
      this.xyz.push(...points[k])
      this.rgb.push(c.r*f,c.g*f,c.b*f)
    }
    if(this.material.map) this.uv.push(...uv)
    this.elements.push(i,i+1,i+2)
    if(points.length===4) this.elements.push(i,i+2,i+3)
  }
  add(group) {
    if(!this.xyz.length)return
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3))
    if(this.uv.length) g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.elements)
    g.computeVertexNormals()
    const mesh=new THREE.Mesh(g,this.material)
    mesh.receiveShadow=false
    group.add(mesh)
  }
}

export {facades, tiles, balcony, Batch, historicAtlas, bellRail, mosaic, limewash}
