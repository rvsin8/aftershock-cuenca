// Plaza de las Flores and the northern portal of El Carmen de la Asunción.
// Local metres projected by geo.py. Plaza 567060337, sanctuary 699286484,
// convent 18470203. Street references from Wikimedia Commons include
// Cuenca_Santuario_Mariano_seen_from_the_northwest.jpg and
// Plaza_de_las_Flores,_Cuenca_-_Ecuador.JPG. All artwork is generated here.
import * as T from 'three'
import {Batch, tiles} from './city.js'
import {nearCarmen} from './walkmesh-areas.js'

const {PI,cos,sin,abs,hypot,round,max,min}=Math, tau=2*PI
const sides=[-1,1]
function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function canvas(w,h,draw,wrap=false){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d',{willReadFrequently:true}),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  if(wrap)map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
function grain(c,seed,power){
  const pic=c.getImageData(0,0,c.canvas.width,c.canvas.height),data=pic.data
  for(let k=0;k<data.length;k+=4){
    seed=(Math.imul(seed,1664525)+1013904223)|0
    const g=seed*power/4294967296
    data[k]+=g;data[k+1]+=g;data[k+2]+=g
  }
  c.putImageData(pic,0,0)
}
function porous(){
  const r=random(43863)
  return canvas(768,768,(c,w,h)=>{
    c.fillStyle='#f7f6f2';c.fillRect(0,0,w,h)
    for(let k=0;k<1548;k++){
      const u=r()*w,v=r()*h,s=8+r()**3*88
      const g=c.createRadialGradient(u,v,.05,u,v,s)
      g.addColorStop(0,k%3?'#705e4c15':'#fffffd78')
      g.addColorStop(1,'#aea89900')
      c.fillStyle=g;c.fillRect(u-s,v-s,2*s,2*s)
    }
    // Pits in the limewash and a fine salt bloom near the edges of blocks.
    for(let j=0;j<16400;j++){
      const x=r()*w,y=r()*h,l=.62+r()**4*3.1
      c.fillStyle=j%3?'#54412d4d':'#5d4f4161'
      c.fillRect(x,y,l,.68*l)
      c.fillStyle='#fffcf4cc';c.fillRect(x,y+l*.67,l,.59)
    }
    grain(c,6344,30)
  },true)
}
function timber(){
  const r=random(312)
  return canvas(512,512,(c,w,h)=>{
    c.fillStyle='#e9dacb';c.fillRect(0,0,w,h)
    for(let j=0;j<704;j++){
      c.beginPath()
      const x=(j+.5)*.731,a=2.57*sin(x*.38),y=r()*h
      c.moveTo(x,y-391)
      c.bezierCurveTo(x+a,y-101,x-a*1.11,y+133,x,y+377)
      c.strokeStyle=['#59301f42','#3424202c','#fff3d049'][j%3]
      c.lineWidth=.42+r()**3*3.95;c.stroke()
    }
    grain(c,302,27)
  },true)
}
function slate(){
  const r=random(362)
  return canvas(512,512,(c,w,h)=>{
    for(let j=0;j<12;j++)for(let i=0;i<12;i++){
      let g=r(),x=i*w/12,y=j*w/12
      c.fillStyle='hsl('+(148+r()*53)+','+(11+r()*27)+'%,'+(34+g*35)+'%)'
      c.fillRect(x,y,44,44)
      c.fillStyle='#30282170';c.fillRect(x,y,42.7,2);c.fillRect(x,y,2,42.7)
      c.fillStyle='#ffefbe73';c.fillRect(x+3,y+3,1,40);c.fillRect(x+4,y+3,37,1)
      for(let k=0;k<27;k++){
        c.fillStyle=k%2?'#b2c7bc58':'#9d885b47'
        c.fillRect(x+r()*32,y+r()*31,r()*11,r()*12)
      }
    }
    grain(c,509,37)
  },true)
}
function treeMap(){
  const r=random(803)
  return canvas(768,768,c=>{
    c.save();c.translate(384,384);c.scale(.593,.906);c.translate(-384,-384)
    function twig(x,y,angle,length,k){
      const l=x+length*cos(angle),m=y+length*sin(angle)
      c.strokeStyle='#523e30'
      c.beginPath();c.moveTo(x,y);c.lineTo(l,m)
      c.lineWidth=k*1.7+.63;c.stroke()
      if(k>1){
        for(let s of [-1,0,1])twig(l,m,angle+s*(.617+r()*.39),length*.641,k-1)
        if(k>2)return
      }
      for(let i=0;i<10;i++){
        const a=r()*tau,rad=r()**.54*57,px=l+rad*cos(a),py=m+rad*sin(a)
        const v=r()*PI
        const b=26+r()*22-11*py/768
        c.beginPath();c.ellipse(px,py,8+r()*11,4+r()*5,v,0,tau)
        c.fillStyle='hsl('+(71+r()*56)+','+(31+r()*27)+'%,'+b+'%)';c.fill()
        c.fillStyle='#fbf4b381';c.beginPath();c.ellipse(px,py,7,.78,v,0,tau);c.fill()
      }
    }
    for(let s of [-1,0,1])twig(384,728,-PI*.5+s*.485,232,5)
    c.restore()
    grain(c,953,16)
  })
}

function limePlaster(){
  const r=random(82244)
  return canvas(512,512,(c,w,h)=>{
    c.fillStyle='#f5f6fc';c.fillRect(0,0,w,h)
    for(let i=0;i<372;i++){
      const a=r()*w,b=r()*h,d=2+r()**2*44
      const g=c.createRadialGradient(a,b,.01,a,b,d)
      g.addColorStop(0,i%2?'#c8c2ba4b':'#fffef7b3')
      g.addColorStop(1,'#dad6d100')
      c.fillStyle=g;c.fillRect(a-d,b-d,d*2,d*2)
    }
    for(let i=0;i<1127;i++){
      const x=w*r(),y=h*r()
      c.fillStyle='#573f2926';c.fillRect(x,y,.93+r(),.56+r()*1.3)
      c.fillStyle='#ffffffe3';c.fillRect(x+1,y-1,1.3,1.46)
    }
    grain(c,3051,15)
  },true)
}

// An inset UV rectangle keeps neighboring signs off each other's mip edges.
function paintedDetails(){
  const cells={},r=random(595)
  const map=canvas(2048,2048,c=>{
    function cell(name,x,y,w,h,draw){
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
      draw(w,h);c.restore()
      const left=(x+2)/2048,right=(x+w-2)/2048,b=1-(y+h-2)/2048,t=1-(y+2)/2048
      cells[name]=[left,b,right,b,right,t,left,t]
    }
    function rect(x,y,w,h,col){
      c.fillStyle=col;c.fillRect(x,y,w,h)
    }
    function edge(x,y,w,h,col,l){
      c.lineWidth=l;c.strokeStyle=col;c.strokeRect(x,y,w,h)
    }
    function arc(x,y,w,h,col,line=0,a=0){
      c.beginPath();c.ellipse(x,y,w,h,a,0,tau)
      if(line){c.lineWidth=line;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
    }
    function line(pts,k,col){
      c.beginPath();for(let [x,y] of pts)c.lineTo(x,y)
      c.strokeStyle=col;c.lineWidth=k;c.stroke()
    }
    function label(s,x,y,size,tint,w=490,font='Georgia,serif'){
      c.font=size+'px '+font
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=tint;c.fillText(s,x,y,w)
    }
    cell('door',0,0,1000,1320,(w,h)=>{
      rect(0,0,w,h,'#573421')
      for(let side of [0,500]){
        rect(side+46,43,408,1236,'#a27c62')
        function relief(x,y,b,l,j=0){
          const corner=44
          const carve=(offset,tint,width)=>{
            const a=x+offset,m=y+offset,d=x+b-offset,e=y+l-offset
            c.beginPath();c.moveTo(a+corner,m)
            c.lineTo(d-corner,m);c.arc(d,m,corner,PI,PI/2,true)
            c.lineTo(d,e-corner);c.arc(d,e,corner,-PI/2,-PI,true)
            c.lineTo(a+corner,e);c.arc(a,e,corner,0,-PI/2,true)
            c.lineTo(a,m+corner);c.arc(a,m,corner,PI/2,0,true);c.closePath()
            if(width){c.strokeStyle=tint;c.lineWidth=width;c.stroke()}else{c.fillStyle=tint;c.fill()}
          }
          carve(-4,'#d4a37d',9);carve(0,'#422317')
          carve(7,'#754229',5);carve(12,j?'#632e1c':'#59311e')
          carve(18,'#724625',2)
        }
        relief(side+51,61,395,218)
        for(let j=0;j<2;j++)for(let k=0;k<2;k++){
          const x=side+57+212*k,y=378+j*335
          relief(x,y,172,276,k%2)
        }
        relief(side+48,1060,403,195)
        for(let y of [306,677,1018]){
          rect(side+1,y-13,499,47,'#442416')
          rect(side+3,y-4,495,31,'#683b24')
          rect(side+3,y-8,495,4,'#9c6a42')
        }
        rect(side+223,331,49,678,'#492719')
        rect(side+227,332,41,681,'#73412b')
        rect(side+231,332,4,681,'#b67d51')
        for(let k=0;k<1654;k++){
          const a=r()*500,b=r()*1320
          rect(side+a,b,r()*2.6,15+r()*189,k%2?'#ffcb8419':'#0f050224')
        }
        const z=side?643:357
        rect(z-61,771,122,42,'#126548');edge(z-59,773,118,38,'#5eae84',2)
        label('ENTRADA',z,794,27,'#fbfaf1',112,'Strong,sans-serif')
        rect(z-23,895,46,8,'#caa061')
        for(let i=0;i<87;i++)arc(side+r()*500,r()*h,2,3,'#d4a57047')
      }
    })
    cell('title',1008,0,1040,428,()=>{
      c.save();c.translate(520,216)
      for(let [j,s] of ['SANTUARIO','MARIANO'].entries()){
        c.shadowColor='#291e1596';c.shadowOffsetY=10;c.shadowOffsetX=6;c.shadowBlur=8
        const y=-99+209*j,w=j===0?947:776
        label(s,0,y,199,'#ad9477',w)
        c.shadowColor='transparent'
        label(s,-3,y-4,199,'#423421',w)
      }
      c.restore()
    })
    cell('banner',1008,436,512,876,(w,h)=>{
      const g=c.createLinearGradient(0,0,0,h)
      g.addColorStop(0,'#6f9cbb');g.addColorStop(.6,'#acc9de');g.addColorStop(1,'#5393ad')
      rect(0,0,w,h,g)
      edge(9,10,w-18,h-20,'#fff1cb',6)
      for(let i=0;i<100;i++)arc(r()*w,r()*h,33+r()*56,r()*16,'#f4f1e245')
      label('NIÑO VIAJERO',256,73,49,'#fff8eb',399)
      label('NUESTRA ESPERANZA',256,818,38,'#102d4c',447,'Strong,sans-serif')
      for(let i=0;i<43;i++){
        let a=i*tau/43,x=257+194*cos(a),y=400+230*sin(a)
        line([[257,400],[x,y]],5,'#d59638')
        arc(x,y,9,11,'#fffad5')
      }
      arc(256,275,98,97,'#f5d999');arc(256,279,67,67,'#6a3525');arc(256,290,44,51,'#e0ac7c')
      arc(256,344,65,24,'#fff3dd')
      for(let k=-11;k<=11;k++){
        const x=256+k*16,y=734-abs(k)*6
        line([[256+k*3,372],[x,y]],26,k%2?'#be3041':'#942731')
        line([[256+k*3,376],[x,y]],3,'#fed787')
        arc(x,y,9,11,'#fdd37e')
        for(let j=0;j<4;j++)arc(x-k*2*j-8,y-32*j,5,6,'#fcc564')
      }
      for(let s of sides){
        arc(256+s*24,293,5,7,'#593e2c')
        line([[256+39*s,379],[256+s*123,341]],45,'#a92a33')
        arc(256+s*132,335,22,22,'#dfa673')
      }
      for(let i=0;i<28;i++){
        const a=i*17.3
        rect(a,10,12,856,'rgba(47,27,34,'+(.094+.091*cos(i))+')')
      }
    })
    cell('plate',1528,436,520,412,(w,h)=>{
      rect(0,0,w,h,'#c9b089');edge(12,11,496,390,'#876c49',6)
      label('IGLESIA DEL CARMEN',260,208,44,'#392418')
      label('DE LA ASUNCIÓN',260,267,44,'#392418')
      label('CUENCA',260,335,28,'#5c4130')
      arc(260,98,63,63,'#6c4a2f',4)
      for(let i=0;i<8;i++)arc(260+23*cos(i*PI/4),98+23*sin(i*PI/4),22,10,'#704530',3,i*PI/4)
      for(let a of [28,492])for(let b of [26,386])arc(a,b,7,7,'#573d2a')
    })
    cell('pitimas',1528,854,520,224,()=>{
      rect(0,0,520,224,'#253e42');edge(10,10,500,204,'#e2c29a',4)
      label('AGUA DE PÍTIMAS',260,84,49,'#b88e65')
      label('DEL CARMEN',260,153,39,'#f5e1bd')
    })
    cell('place',1528,1088,520,224,()=>{
      rect(0,0,520,224,'#e0cead');edge(9,9,502,206,'#796452',4)
      label('PLAZA DE LAS',260,68,48,'#2c2723')
      label('FLORES',260,152,76,'#2c2723')
    })
    // The openwork panel above the entrance is backed with shell and
    // floral tracery. The figure, its mantle and rays are modeled in relief.
    cell('mantle',0,1328,512,720,(w,h)=>{
      rect(0,0,w,h,'#aa7b68')
      for(let i=0;i<29;i++){
        const a=i*tau/29
        line([[256,354],[256+237*cos(a),354+295*sin(a)]],8,'#805c4a')
        line([[256,348],[256+231*cos(a),348+292*sin(a)]],3,'#f3c3a3')
      }
      arc(256,192,166,155,'#ad7b62');arc(256,192,161,149,'#f1c4a6',8)
      arc(256,192,138,134,'#cc9678',11)
      for(let a of [85,426])for(let b of [65,647])for(let j=0;j<6;j++){
        const s=j*PI/3,x=a+24*cos(s),y=b+23*sin(s)
        arc(x,y,26,13,'#694435',0,s);arc(x-2,y-6,21,11,'#e2b193',0,s)
      }
      edge(16,16,w-32,h-32,'#966558',11)
    })
    cell('relief',522,1328,512,720,()=>{
      // Scalloped rocaille, with recessed circular medallion and drapery.
      c.beginPath();c.moveTo(2,126)
      c.bezierCurveTo(57,17,163,29,151,194)
      c.bezierCurveTo(286,271,212,406,427,466)
      c.bezierCurveTo(519,540,477,694,411,716)
      c.lineTo(1,716);c.closePath();c.fillStyle='#bc8369';c.fill()
      c.save();c.clip()
      for(let j=0;j<91;j++)arc(r()*512,r()*720,r()*49,r()*48,j%2?'#3a25121f':'#fff5dc1e')
      for(let j=0;j<5;j++){
        const x=41+23*j
        line([[x,183],[x+67,531],[x+71,690]],15,'#925b46')
        line([[x+5,192],[x+71,524],[x+78,657]],6,'#e3b195')
      }
      for(let [x,y] of [[76,118],[401,592]]){
        const pts=[]
        for(let i=0;i<64;i++){
          const t=i/63,a=9*t
          pts.push([x+107*t*cos(a),y+113*t*sin(a)])
        }
        line(pts,28,'#8b5b47');line(pts.map(([x,y])=>[x,y-7]),17,'#ce9e87')
      }
      arc(213,532,99,95,'#714034')
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(hypot(i,j)<2.85){
        arc(211+23*i,529+22*j,11,11,'#c09276')
        arc(209+23*i,526+22*j,7,6,'#dfb49b')
      }
      arc(213,532,92,94,'#edb69a',10);arc(213,532,82,83,'#bd8b6c',12)
      c.restore()
    })
    cell('sash',1044,1328,484,720,(w,h)=>{
      rect(0,0,w,h,'#2d2522')
      for(let j=0;j<5;j++)for(let k=0;k<3;k++){
        const x=16+k*154,y=15+j*140
        rect(x,y,142,127,'#55402d');rect(x+5,y+6,131,114,'#2b363d')
        rect(x+6,y+8,129,20,'#788a935e')
        for(let l=0;l<58;l++)rect(x+r()*121,y+9+r()*101,2+r()*8,9,'#cfc8ab0e')
      }
      c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,136);c.lineTo(0,562);c.fillStyle='#cae3ee19';c.fill()
      for(let k=0;k<13;k++)rect(k*39,0,9,720,'#141517b3')
    })
    cell('wire',1538,1328,510,720,()=>{
      for(let i=-20;i<26;i++)for(let s of sides){
        const a=35*i
        line([[0,a],[512,a+512*s]],6,'#504539')
        line([[0,a-2],[512,a+512*s-2]],3,'#cabfa7')
      }
    })
    grain(c,871,21)
  })
  return {map,cells}
}

// Keep the stone grid in the same absolute metre system as the two streets.
// Ambient shadows are painted into the paving once, including the parasols
// in flores.js. They require no shadow-casting lights in the live scene.
const trees=[[36.44,-17.17,1.99,1.04],[37.89,-34.61,1.78,.936]]
const arbors=[[40.82,-16.84],[44.03,-16.84],[47.24,-16.84],[37.68,-9.99],
 [40.8,-9.99],[43.96,-9.99],[47.09,-9.99],[43.17,-35.61],[46.08,-35.61]]
const sucre=d=>26.75+(d+40.5)*.0528455
const aguirre=x=>-40.5+(x-26.75)*.012
const floorUV=(x,d)=>[(x-21)/40,(d+48)/48]
function paving(){
  const r=random(5321)
  return canvas(2048,2048,(c,w,h)=>{
    c.setTransform(w/40,0,0,-h/48,-w*21/40,0)
    function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
    function path(a){c.beginPath();for(let p of a)c.lineTo(...p);c.closePath()}
    function shadow(x,d,size,depth,intensity){
      c.save();c.translate(x,d);c.scale(size,depth)
      const g=c.createRadialGradient(0,0,.01,0,0,1)
      const tint=o=>'rgba(22,24,37,'+intensity*o+')'
      g.addColorStop(0,tint(1));g.addColorStop(.68,tint(.61));g.addColorStop(1,tint(0))
      fill(-1,-1,2,2,g);c.restore()
    }
    const tone=(v,k)=>'rgb('+[v+4+k,v+1,v-3-k]+')'
    fill(21,-48,41,49,'#524d47')
    // Basalt setts continue along Padre Aguirre and Mariscal Sucre.
    for(let j=0;j<243;j++)for(let i=-1;i<111;i++){
      const x=21+(i+.5*(j%2))*.368,d=-48+j*.204
      if(d>-37.8&&x>sucre(d)+2.6&&x<52.9)continue
      fill(x,d,.355,.187,tone(70+r()*24,r()*4))
      fill(x+.013,d+.163,.341,.018,'#fffbe326')
      fill(x,d,.348,.019,'#21192827')
    }
    for(let s of sides){
      c.save();c.translate(26.75,-40.5);c.rotate(-.05275)
      fill(2.385*s,-8,.091,48,'#bea362')
      for(let i=0;i<4;i++)fill(-2.21,-i*.612-1.49,4.518,.358,'#aaa795')
      c.restore()
    }
    function flags(){
      fill(20,-49,43,51,'#685d52')
      for(let j=0;j<116;j++)for(let i=-1;i<68;i++){
        const x=21+(i+(j%2)*.5)*.617,d=-48+j*.421
        fill(x,d,.606,.407,tone(126+r()*37,r()*7))
        fill(x+.012,d+.391,.574,.018,'#fffde24d')
      }
    }
    c.save()
    path([[21,-43.27],[61,-42.79],[61,-48],[21,-48]])
    c.clip();flags();c.restore()
    c.save()
    path([[21,-38.1],[24.3,-38.1],[26.51,0],[21,0]])
    c.clip();flags();c.restore()
    c.save()
    path([[29.41,-38.09],[60,-37.71],[60,0],[31.38,0]])
    c.clip();flags()
    c.save()
    path([[31.92,-37.98],[60,-37.63],[60,.2],[33.939,.2]])
    c.clip()
    c.translate(42,-21);c.rotate(PI*.25+.044)
    fill(-32,-32,64,64,'#4f463a')
    const pitch=.484
    for(let i=-43;i<=43;i++)for(let j=-50;j<=50;j++){
      const x=i*pitch,d=j*pitch
      const shade=r()*31+99
      fill(x,d,.473,.472,tone(shade,r()*7))
      fill(x,d+.454,.447,.018,'#ffffff37');fill(x+.447,d,.02,.449,'#3b281e47')
      fill(x+.009,d+.012,.018,.441,'#f4dfbe2c')
      fill(x-.076,d-.076,.144,.145,'#564e49')
      fill(x-.067,d-.067,.126,.127,tone(169+r()*44,r()*5))
    }
    for(let j=-12;j<13;j++){
      const d=j*3.388
      for(let k=-43;k<44;k++){
        fill(d-.123,k*.68,.239,.668,tone(123+r()*18,6))
        fill(k*.68,d-.122,.671,.232,tone(118+r()*21,6))
      }
    }
    c.restore()
    for(let d=-37;d<1;d+=.6){
      fill(sucre(d)+2.693,d,.239,.585,tone(165+r()*18,5))
      fill(sucre(d)+5.031,d,.051,.589,'#5b5752')
    }
    for(let x=29.57;x<60;x+=.651)fill(x,aguirre(x)+2.458,.637,.214,tone(147+r()*26,4))
    for(let i=0;i<5000;i++){
      const x=30+r()*23,d=-38+r()*34
      fill(x,d,.023+r()*.094,.008+r()*.031,i%2?'#211a1d42':'#fff7c340')
    }
    // Shading runs under the shrine and across the convent arcades.
    for(let d=-37;d<0;d+=2.1)shadow(52.41+(d+15)*.046,d,3.184,2.31,.41)
    for(let x=35;x<52;x+=1.9)shadow(x,-3.3-.05*(x-34),2.456,3.4,.437)
    shadow(51,-26.94,2.121,3.78,.362)
    shadow(50.847,-28.548,1.16,.853,.55)
    shadow(49.78,-23.154,.753,.739,.46)
    for(let [x,d] of [[41.681,-18.358],[36.41,-33.041],[36.281,-19.587],[49.176,-37.215]]){
      shadow(x+.19,d+.129,.732,.604,.4)
      shadow(x,d,.363,.361,.78)
    }
    for(let [x,d] of arbors){
      shadow(x+.512,d+.193,2.708,2.288,.382)
      shadow(x,d,1.942,1.659,.692)
      shadow(x,d-1.109,1.421,.672,.47)
      for(let k=0;k<47;k++){
        const a=r()*tau,l=1+r()*.921
        fill(x+cos(a)*l,d+sin(a)*l,.023+r()*.049,.037,['#c64d52','#823850','#8f893e','#b79541'][k%4])
      }
    }
    for(let [x,d,b] of trees){
      shadow(x+.982,d+.641,5.941,5.43,.289)
      shadow(x,d,b*1.38,b*1.34,.89)
      for(let k=0;k<342;k++){
        const a=r()*tau,l=Math.sqrt(r())*4.55
        shadow(x+1.02+l*cos(a),d+.62+l*sin(a),.089+r()*.574,.236+r()*.226,.153)
        fill(x+l*cos(a),d+l*sin(a),.074,.034,k%2?'#b78631a8':'#61712c88')
      }
    }
    for(let k=0;k<15;k++)shadow(sucre(-36.2+k*2.2)+3.074,-36.2+k*2.2,.364,.349,.58)
    c.restore()
    grain(c,4812,36)
  })
}

// Cast the new sculptural relief onto itself and the whitewashed wall.
// Project along the same sun direction used by set.js, once at construction.
// The compact two-channel depth atlas is independent of the main light bake.
function reliefLight(batches,materials){
  const n=1536,scale=n/24
  const depth=new Uint16Array(n*n).fill(65535)
  function raster({xyz,elements}){
    for(let i=0;i<elements.length;i+=3){
      const a=3*elements[i],b=3*elements[i+1],c=3*elements[i+2]
      const A=xyz[a],B=xyz[b],C=xyz[c]
      if(max(A,B,C)<49||min(A,B,C)>56||max(A,B,C)-min(A,B,C)>10)continue
      const u=j=>(xyz[j+2]+.7125*(xyz[j]-51.8)-14)*scale-.5
      const v=j=>(xyz[j+1]+1.3*(xyz[j]-51.8)+4)*scale-.5
      const x0=u(a),y0=v(a),x1=u(b),y1=v(b),x2=u(c),y2=v(c)
      const left=max(0,Math.ceil(min(x0,x1,x2))),right=min(n-1,Math.floor(max(x0,x1,x2)))
      const low=max(0,Math.ceil(min(y0,y1,y2))),high=min(n-1,Math.floor(max(y0,y1,y2)))
      if(left>right||low>high)continue
      const s=x1-x0,t=x2-x0,q=y1-y0,h=y2-y0,area=s*h-t*q
      if(abs(area)<.0001)continue
      const inv=1/area
      for(let y=low;y<=high;y++){
        const offset=(y-y0),start=n*y
        for(let x=left;x<=right;x++){
          const U=((x-x0)*h-offset*t)*inv
          if(U<0||U>1)continue
          const V=(offset*s-(x-x0)*q)*inv
          if(V<0||U+V>1)continue
          const d=(A+(B-A)*U+(C-A)*V-49)*9362
          if(d>0&&d<depth[start+x])depth[start+x]=d
        }
      }
    }
  }
  for(const name of ['wood','stone','metal','copper'])raster(batches[name])
  const bytes=new Uint8Array(n*n*2)
  for(let j=0;j<depth.length;j++){
    bytes[2*j]=depth[j]>>8;bytes[2*j+1]=depth[j]&255
  }
  const texture=new T.DataTexture(bytes,n,n,T.RGFormat)
  texture.needsUpdate=true
  const receive=receiveReliefLight(texture)
  for(const name of ['wood','stone','plaster','metal','copper','poster'])materials[name].onBeforeCompile=receive
}
function receiveReliefLight(texture){
  return shader=>{
    shader.uniforms.carmenDepth={value:texture}
    shader.vertexShader='varying vec3 vCarmen;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'vCarmen = vec3((position.zy + (position.x-51.8)*vec2(.7125,1.3) + vec2(-14.,4.))/24.,position.x);'
    ].join('\n'))
    shader.fragmentShader=[
      'varying vec3 vCarmen;',
      'uniform sampler2D carmenDepth;',
      'float openSkyAt(vec2 offset){',
      '  vec2 z = texture2D(carmenDepth,vCarmen.xy + offset/1536.).rg;',
      '  float gap = 49. + 7.*dot(z,vec2(.99610895,.00389105)) - vCarmen.z;',
      '  return smoothstep(-.051,-.018,gap);',
      '}'
    ].join('\n')+'\n'+shader.fragmentShader.replace('#include <aomap_fragment>',[
      '#include <aomap_fragment>',
      'if(vCarmen.z>49.&&vCarmen.z<56.&&all(greaterThan(vCarmen.xy,vec2(.001)))&&all(lessThan(vCarmen.xy,vec2(.999)))){',
      '  float light = .25*(openSkyAt(vec2(-.63,-.44))+openSkyAt(vec2(.44,-.63))+',
      '      openSkyAt(vec2(.63,.44))+openSkyAt(vec2(-.44,.63)));',
      '  reflectedLight.directDiffuse *= .17+.83*light;',
      '  reflectedLight.directSpecular *= .17+.83*light;',
      '  reflectedLight.indirectDiffuse *= mix(vec3(.84,.871,.966),vec3(1.),light);',
      '}'
    ].join('\n'))
  }
}

function build(group){
  const r=random(258178),pick=list=>list[Math.floor(r()*list.length)]
  const {cells,map}=paintedDetails(),grainStone=porous(),floor=paving()
  const surface={vertexColors:true,side:T.DoubleSide}
  const materials={
    plaster:new T.MeshLambertMaterial({...surface,map:limePlaster()}),
    stone:new T.MeshPhongMaterial({...surface,map:grainStone,bumpMap:grainStone,bumpScale:.014,specular:0x131212,shininess:18}),
    court:new T.MeshPhongMaterial({...surface,map:floor,bumpMap:floor,bumpScale:.006,specular:0x130f0c,shininess:16}),
    metal:new T.MeshPhongMaterial({...surface,specular:0x3b342c,shininess:28}),
    wood:new T.MeshLambertMaterial({...surface,map:timber()}),
    roof:new T.MeshLambertMaterial({...surface,map:tiles(random(533))}),
    copper:new T.MeshPhongMaterial({...surface,map:slate(),shininess:21,specular:0x664933}),
    poster:new T.MeshLambertMaterial({...surface,map,alphaTest:.39}),
    crown:new T.MeshLambertMaterial({...surface,map:treeMap(),alphaTest:.44})
  }
  const batches=Object.fromEntries(Object.entries(materials).map(([name,m])=>[name,new Batch(m)]))
  const whitewash=0xe9f4ff,ivory=0xfffcf4,shell=0xf5ede0,chalk=0xf1e8d8,rust=0xc08665,sand=0xc9aa93
  const pale=0xe3c8ac,ash=0x998477,shadow=0x615047,coal=0x271f1c
  const raw=0xc39b84,rose=0xcb9984,warm=0xe1b99c,bevel=0xf3d3b2,deep=0x997965
  const bark=0x6b5241,oak=0x68402e,ebony=0x3c231e,iron=0x353537,brass=0xb29562
  const patina=0x397568,verdigris=0x598778,black=0x191a1f
  const uv=[0,0,1,0,1,1,0,1]
  const span=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  let world=p=>p
  function frame(x,d,axisX,axisD,fn){
    const old=world
    const len=hypot(axisX,axisD),u=axisX/len,z=-axisD/len
    world=([a,y,b])=>[x+a*u-z*b,y,-d+a*z+u*b]
    fn()
    world=old
  }
  function face(points,col,m='stone',shade=1,coords){
    if(!coords&&materials[m].map){
      const u=r(),v=r(),s=m==='wood'? .62:m==='roof'? .298:m==='copper'? .365:.767
      const w=span(points[0],points[1])*s,h=span(points[0],points.at(-1))*s
      coords=[u,v,u+w,v,u+w,v+h,u,v+h]
    }
    if(points.length===3&&coords?.length===8)coords=coords.slice(0,6)
    const color=Array.isArray(shade)?shade:[shade,shade,shade,shade]
    batches[m].face(points.map(world),col,coords,color)
  }
  function plane(x,y,z,w,h,c,m='stone',light=1,pic){
    const a=x-w*.5,b=x+w*.5
    face([[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z]],c,m,light,cells[pic])
  }
  function art(name,x,y,z,w,h,col=ivory,gain=1){plane(x,y,z,w,h,col,'poster',gain,name)}
  function block(x,y,z,w,h,l,c,m='stone',mounted=false){
    const plane=a=>[[x-w/2,y,a],[x+w/2,y,a],[x+w/2,y+h,a],[x-w/2,y+h,a]]
    const p=plane(z-l/2),q=plane(z+l/2)
    if(!mounted)face(p,c,m,[.68,.68,.97,.97])
    face(q,c,m,[.782,.782,1,1])
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face([p[i],p[j],q[j],q[i]],c,m,i===2?1.07:i===0?.49:[.674,.674,.938,.938])
    }
  }
  function trim(x,y,z,w,h,l,c,m='stone'){
    block(x,y,z-l/2,w,h,l,c,m,true)
  }
  // Sweep a sequence of radii around a vertical axis. Each item gives
  // local height, radius and the stone or metal of the preceding fluting.
  function turn(x,y,z,rows,n=10,m='stone',factor=1){
    const at=(row,i)=>[x+row[1]*sin(i*tau/n),y+row[0],z+factor*row[1]*cos(i*tau/n)]
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j]
      for(let i=0;i<n;i++){
        const q=[at(a,i),at(a,i+1),at(b,i+1),at(b,i)]
        if(a[1]===0)q.shift()
        if(b[1]===0)q.pop()
        face(q,b[2],m,[.792,.812,1,1])
      }
    }
  }
  function orb(x,y,z,w,h,l,c,m='stone',n=8,rows=5){
    const profile=Array.from({length:rows+1},(_,i)=>[-h*cos(i*PI/rows),(i===0||i===rows)?0:w*sin(i*PI/rows),c])
    turn(x,y,z,profile,n,m,l/w)
  }
  function rod(a,b,w,c,m='metal',n=5,w1=w){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],k=hypot(x,y,z),l=hypot(x,z)
    if(k<.00001)return
    const u=l>.00001?[-z/l,0,x/l]:[1,0,0]
    const v=[y*u[2]/k,(z*u[0]-x*u[2])/k,-y*u[0]/k]
    const p=(a,w,i)=>a.map((t,j)=>t+w*(u[j]*cos(i*tau/n)+v[j]*sin(i*tau/n)))
    for(let i=0;i<n;i++)face([p(a,w,i),p(a,w,i+1),p(b,w1,i+1),p(b,w1,i)],c,m)
  }
  function loop(x,y,z,radius,width,col,n=12,m='stone'){
    const p=(i,k)=>[x+k*cos(i*tau/n),y+k*sin(i*tau/n),z]
    for(let i=0;i<n;i++){
      face([p(i,radius-width),p(i,radius),p(i+1,radius),p(i+1,radius-width)],col,m)
    }
  }
  function outline(points,z,col,m='stone',thickness=0){
    const v=points.map(([x,y])=>new T.Vector2(x,y))
    for(const t of T.ShapeUtils.triangulateShape(v,[])){
      face(t.map(i=>[...points[i],z]),col,m)
    }
    if(thickness)for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length]
      face([[...a,z],[...b,z],[...b,z-thickness],[...a,z-thickness]],col,m,[.9,.9,.48,.48])
    }
  }
  function cornice(x,y,z,w,profile){
    for(let k=1;k<profile.length;k++){
      const p=(i,s)=>[x+s*(w*.5+profile[i][1]),y+profile[i][0],z+profile[i][1]]
      const q=(i,s)=>[x+s*(w*.5+profile[i][1]),y+profile[i][0],z-.082]
      const col=profile[k][2]
      face([p(k-1,-1),p(k-1,1),p(k,1),p(k,-1)],col)
      for(let s of sides)face([q(k-1,s),p(k-1,s),p(k,s),q(k,s)],col,'stone',[.63,1,1,.62])
    }
  }
  function arch(x,y,z,rad,height,profile,n=26){
    const p=(i,j)=>{
      const [delta,dist]=profile[j],R=rad+delta,t=i*PI/n
      return [x+R*cos(t),y+R*sin(t),z+dist]
    }
    for(let j=1;j<profile.length;j++){
      const col=profile[j][2]
      for(let i=0;i<n;i++)face([p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j)],col)
      if(height)for(let i of [0,n]){
        const a=p(i,j-1),b=p(i,j)
        face([a,b,[b[0],height,b[2]],[a[0],height,a[2]]],col,'stone',[1,1,.67,.67])
      }
    }
  }

  // Four lower and two upper Solomonic columns. The double flute and the
  // offset of the shaft rotate together. Alternating lobes pass through
  // light and shadow as the camera moves across the portal.
  function solomonic(x,y,z,h,R,hand,upper=false){
    const n=upper?20:22,k=upper?25:49
    turn(x,y,z,[[0,R*1.23],[.048,R*1.45,warm],[.093,R*1.14,rose],
      [.12,R*1.21,bevel],[.163,R*.91,deep]],14)
    // Use shared rings to preserve continuous highlights across the helical
    // flutes. The UV seam is turned to the wall.
    const b=batches.stone,start=b.xyz.length/3,tone=new T.Color(warm)
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      const a=tau*i/n-PI*.5,t=j/k
      const spin=t*tau*(upper?1.294:2.334)*hand
      const profile=sin(2*a+spin*2),d=R*(.944+.161*profile+.037*cos(4*a+4*spin))
      const sway=R*.287*sin(t*PI)
      const p=[x+d*cos(a)+sway*cos(spin),y+.155+(h-.156)*t,z+d*sin(a)+sway*sin(spin)]
      const light=.813+.128*profile+.072*sin(t*PI)
      b.xyz.push(...world(p))
      b.rgb.push(tone.r*light,tone.g*light,tone.b*light)
      b.uv.push(i/n*.631,(h-.155)*t*.779)
      if(i<n&&j<k){
        const a=start+j*(n+1)+i,q=a+n+1
        b.elements.push(a,q,q+1,a,q+1,a+1)
      }
    }
    const top=y+h
    turn(x,top,z,[[0,R],[.03,R*1.24,bevel],[.057,R*.98,deep],[.114,R*1.01,sand],
      [.291,R*1.323,rose],[.311,R*1.537,bevel],[.365,R*1.53,raw]],12)
    // Folded and turned leaves sit under the abacus.
    for(let j=0;j<7;j++){
      const a=tau*j/7+.15
      const p=(u,v,h)=>[x+R*(v*cos(a)-u*sin(a)),top+h,z+R*(v*sin(a)+u*cos(a))]
      for(let b=0;b<2;b++){
        const t=b*.104,w=b?.414:.287
        const edge=p(0,1.07+b*.12,.067+t)
        const root=p(0,1.66+b*.19,.203+t),lip=p(0,1.813+b*.23,.153+t)
        for(let s of sides){
          const q=p(s*w,1.367+b*.19,.157+t)
          face([edge,root,q],warm,'stone',[.49,1.19,.813])
          face([q,root,lip],bevel,'stone',[.72,1.078,.59])
        }
      }
    }
    trim(x,top+.36,z+R*1.547,R*3.09,.072,R*3.03,warm)
  }
  function knob(x,y,z,s){
    trim(x,y,z+.119*s,.262*s,.093*s,.24*s,raw)
    trim(x,y+.082*s,z+.128*s,.292*s,.048*s,.258*s,warm)
    turn(x,y,z,[[.123*s,.091*s],[.188*s,.047*s,sand],[.219*s,.056*s,deep],
      [.259*s,.111*s,raw],[.347*s,.133*s,bevel],[.428*s,.107*s,warm],
      [.484*s,.042*s,sand],[.595*s,0,bevel]],10)
  }
  function cross(x,y,z,r,col){
    const points=[]
    for(let j=0;j<4;j++){
      const u=cos(j*PI/2),v=sin(j*PI/2)
      for(let [X,Y] of [[.197,-.196],[.956,-.341],[1,0],[.956,.341]]){
        points.push([x+r*(X*u-Y*v),y+r*(X*v+Y*u)])
      }
    }
    outline(points,z,col,'stone',.066)
    for(let j=0;j<4;j++){
      const u=cos(j*PI/2),v=sin(j*PI/2)
      for(let s of sides)face([[x,y,z+.048],[x+r*.889*u,y+r*.889*v,z+.049],
        [x+r*(.88*u-s*.262*v),y+r*(.88*v+s*.262*u),z+.005]],bevel,'stone',s>0?.914:1.167)
    }
  }
  function scroll(x,y,z,s,scale){
    function p(t,u){
      const a=10.77*t+.43,k=.036+.229*t+u
      return [x+s*scale*k*cos(a),y+scale*k*sin(a),z+scale*.041*sin(t*PI)]
    }
    for(let j=0;j<22;j++){
      const t=j/22,q=(j+1)/22
      const ridge=a=>{const point=p(a,0);point[2]+=.044;return point}
      for(let o of sides)face([p(t,.033*o),p(q,.033*o),ridge(q),ridge(t)],warm,'stone',[.553,.602,1.07,1.1])
    }
  }
  function carvedMantle(){
    art('mantle',0,5.092,.247,.931,1.259,shell)
    const n=21
    const rows=[[5.173,.293],[5.201,.319],[5.419,.257],[5.623,.168],[5.78,.135],[5.943,.209],[6.014,.087]]
    function p(i,k){
      const a=i*PI/n,[y,r]=rows[k]
      const ripple=sin(a*17+k*.31)
      return [r*cos(a)+.039*sin(k*.831),y+.018*ripple,.257+(.589*r+.028*ripple)*sin(a)]
    }
    for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
      face([p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j)],i%5===1?rose:warm,'stone',[.714,.87,1,.84])
    }
    orb(-.047,6.072,.301,.113,.15,.114,deep,'stone',14,8)
    orb(-.034,6.074,.365,.086,.118,.096,bevel,'stone',16,10)
    loop(-.041,6.086,.272,.184,.023,pale,18)
    for(let s of sides){
      rod([s*.146,5.94,.34],[s*.223,5.75,.37],.066,warm,'stone',7,.083)
      rod([s*.223,5.75,.37],[s*.031,5.891,.431],.068,raw,'stone',7,.037)
      orb(s*.034,5.886,.427,.043,.039,.051,bevel,'stone',6,3)
      orb(-.035+s*.031,6.082,.452,.019,.005,.007,deep,'stone',7,3)
      for(let i=0;i<4;i++)orb(-.04+s*.086,6.142-i*.051,.397-i*.008,.029,.044,.029,raw,'stone',7,4)
      const point=t=>[-.043+s*(.172-.046*t),5.986+t*.194,.357+.038*sin(t*PI)]
      for(let i=0;i<7;i++)rod(point(i/7),point((i+1)/7),.018,bevel,'stone',5)
      for(let k=0;k<3;k++){
        const a=PI*(.5+s*(k+1)*.119)
        cross(-.042+.156*cos(a),6.086+.169*sin(a),.309,.023,raw)
      }
    }
    orb(-.032,6.055,.462,.014,.026,.012,warm,'stone',6,3)
    orb(-.032,6.023,.454,.027,.006,.007,rose,'stone',8,3)
    for(let i=0;i<4;i++)orb((i-1.5)*.129,5.142,.334,.094,.063,.081,pale,'stone',7,3)
    // Shell beneath the upper pediment, small leaves supporting each cheek.
    for(let s of sides){
      const cheek=[[.468,5.012],[1.438,5.012],[1.522,5.172],[1.499,5.359],
        [1.29,5.586],[1.223,5.833],[1.122,5.982],[1.036,6.004],[.944,6.267],
        [.878,6.371],[.681,6.364],[.451,6.259]]
      outline(cheek.map(([x,y])=>[s*x,y]),.235,raw,'stone',.222)
      art('relief',s*.982,5.036,.247,s*.973,1.357,ivory)
      scroll(s*1.251,5.263,.263,s,.763)
      scroll(s*.834,6.151,.261,s,.679)
      loop(s*.925,5.387,.312,.151,.022,bevel)
      rod([s*.897,6.217,.281],[s*1.126,5.851,.291],.038,raw,'stone',5,.027)
      for(let j=1;j<4;j++){
        const x=.746+.068*j
        rod([s*x,5.952,.268],[s*(x-.031),5.601,.284],.026,warm,'stone',5,.014)
      }
      for(let i=0;i<10;i++){
        const a=tau*i/10
        orb(s*(1.045+.059*sin(a)+i*.014),5.921+.061*cos(a)-i*.019,.313,.046,.042,.059,warm,'stone',5,3)
      }
    }
  }
  function door(){
    const R=1.322,y=2.314,n=36
    const points=[[R,.092]]
    for(let i=0;i<=n;i++)points.push([R*cos(PI*i/n),y+R*sin(PI*i/n)])
    points.push([-R,.092])
    const [u,v,U,,,,,V]=cells.door
    const sample=([x,h])=>[u+(U-u)*(.5+x/(2*R)),v+(V-v)*(h-.092)/(y+R-.092)]
    for(let k=1;k<points.length-1;k++){
      const ps=[points[0],points[k],points[k+1]]
      face(ps.map(([x,h])=>[x,h,.123]),0xeee0d6,'poster',.919,ps.flatMap(sample))
    }
    trim(0,.092,.171,.063,3.533,.059,oak,'wood')
    for(let side of sides){
      trim(.066*side,.092,.175,.039,3.494,.064,ebony,'wood')
      for(let h of [.721,1.722,2.726]){
        const w=h>2.5?1.123:1.26
        trim(side*(w*.5+.05),h,.169,w,.046,.072,oak,'wood')
      }
      for(let j=0;j<7;j++){
        const h=.358+j*.406
        rod([.077*side,h,.171],[.077*side,h,.19],.014,brass,'metal',6,.008)
      }
      trim(side*.116,.931,.202,.047,.211,.038,coal,'metal')
      rod([side*.116,1.107,.231],[side*.116,.965,.231],.016,iron,'metal',7)
      for(let b of [1.107,.965])rod([side*.116,b,.19],[side*.116,b,.241],.016,iron,'metal',6)
      loop(side*.137,1.024,.232,.051,.013,brass)
    }
  }
  function entrance(){
    door()
    // Archivolt, jambs and the pair of spandrel crosses.
    plane(0,2.311,.102,3.87,1.784,raw)
    arch(0,2.314,.122,1.321,.082,[[0,0],[.004,.149,deep],[.021,.198,warm],
      [.05,.223,bevel],[.082,.221,rose],[.098,.189,deep],[.151,.192,raw],
      [.194,.247,warm],[.221,.264,bevel],[.239,.226,rose],[.264,.235,warm],
      [.292,.271,bevel],[.33,.262,raw],[.347,.083,deep],[.352,.01,sand]],31)
    for(let s of sides){
      const x=s*2.008
      trim(x,.065,.647,.848,.156,.667,deep)
      trim(x,.208,.609,.764,.069,.619,warm)
      trim(x,.276,.522,.701,.934,.558,raw)
      trim(x,.327,.558,.614,.732,.058,pale)
      trim(x,1.158,.621,.833,.107,.617,rose)
      trim(x,1.255,.657,.918,.065,.638,bevel)
      trim(x,1.318,.576,.751,2.706,.601,deep)
      trim(s*1.48,.21,.441,.302,2.123,.187,raw)
      for(let y of [.155,1.263,2.254])trim(s*1.49,y,.482,.396,.089,.334,warm)
      for(let a of [-1,1])solomonic(x+a*.205,1.313,.682,2.253,.115,s*a)
      trim(s*1.683,2.37,.203,.681,1.681,.201,rose)
      cross(1.528*s,3.719,.337,.188,warm)
    }
    plane(0,3.802,.178,3.537,.364,raw)
    const crown=[[0,0],[.066,.068,deep],[.109,.112,pale],[.148,.137,rose],
      [.174,.148,bevel],[.199,.074,deep],[.265,.127,raw],[.301,.163,bevel]]
    cornice(0,3.973,.455,4.424,crown)
    trim(0,4.247,.481,4.187,.341,.447,raw)
    for(let s of sides){
      cornice(s*2.003,3.984,.791,.604,crown)
      trim(s*2.003,4.263,.814,.632,.318,.667,warm)
      loop(s*2.003,4.416,.823,.119,.019,deep)
      cornice(s*2.003,4.548,.791,.604,crown)
    }
    cornice(0,4.546,.443,4.584,crown)
    for(let k=-19;k<=19;k++){
      const x=k*.116
      trim(x,4.504,abs(x)<1.691?.636:.926,.069,.071,.079,pale)
    }
    trim(0,4.816,.331,4.284,.228,.327,sand)
    for(let s of sides){
      trim(s*1.958,4.827,.818,.448,.247,.817,warm)
      knob(s*1.958,5.054,.615,1.314)
      trim(s*.539,4.879,.543,.292,.493,.418,warm)
      solomonic(s*.539,5.324,.467,.916,.111,-s,true)
    }
    carvedMantle()
    trim(0,6.416,.284,1.107,.632,.287,sand)
    for(let s of sides){
      for(let k=0;k<5;k++)trim(s*(.171+k*.081),6.517+k*.031,.359,.051,.103,.092,warm)
      cornice(s*.54,6.648,.659,.254,crown.slice(0,4))
      trim(s*.54,6.781,.616,.28,.275,.319,rose)
    }
    cornice(0,6.629,.368,1.119,crown.slice(0,4))
    cornice(0,6.991,.487,1.468,crown)
    for(let k=-6;k<=6;k++)trim(k*.118,6.961,.591,.058,.063,.088,warm)
    cross(0,6.892,.383,.112,warm)
    outline([[-.631,7.27],[.631,7.27],[0,8.074]],.359,raw,'stone',.356)
    for(let s of sides){
      for(let [o,z,width,col] of [[.02,.386,.043,deep],[.102,.453,.052,warm]]){
        rod([.555*s,7.278+o,z],[0,7.954+o,z],width,col,'stone',6)
      }
      scroll(.151*s,7.401,.373,s,.415)
      knob(.537*s,7.276,.516,.855)
    }
    trim(0,7.981,.491,.299,.121,.291,pale)
    orb(0,8.148,.387,.126,.135,.107,warm)
    trim(0,8.221,.425,.074,.208,.087,sand)
    cross(0,8.548,.433,.223,pale)
    trim(0,.06,.923,5.308,.051,.979,ash)
  }

  function lamp(x,y,z,side=0){
    const b=z+.309
    trim(x,y-.461,z+.083,.142,.5,.094,iron,'metal')
    rod([x,y-.234,z+.068],[x,y-.162,b],.029,iron,'metal',6)
    rod([x,y-.425,z+.082],[x,y-.162,b],.017,coal,'metal',5)
    turn(x,y,b,[[-.265,.03],[-.211,.074,brass],[-.176,.101,iron],[-.137,.137,coal],
      [-.091,.132,brass],[.191,.163,0xffe2a5],[.22,.176,iron],[.237,.201,brass],
      [.269,.192,black],[.39,.038,iron],[.428,.024,brass],[.451,0,coal]],6,'metal')
    for(let i=0;i<6;i++){
      const a=tau*i/6
      rod([x+.136*sin(a),y-.092,b+.136*cos(a)],[x+.171*sin(a),y+.214,b+.171*cos(a)],.018,iron)
    }
  }
  function pyramid(x,y,z,r,R,h,col,m='stone'){
    function p(i,d,k){
      const a=(i+.5)*PI/2,u=d*Math.SQRT2
      return [x+u*sin(a),k,z+u*cos(a)]
    }
    for(let i=0;i<4;i++)face([p(i,r,y),p(i+1,r,y),p(i+1,R,y+h),p(i,R,y+h)],col,m,[.771,.796,1,1],
      m==='copper'?[0,0,1,0,.537,1,.463,1]:undefined)
  }
  function pinnacle(x,y,z,s=1){
    block(x,y,z,.512*s,.133*s,.512*s,ash)
    block(x,y+.119*s,z,.569*s,.062*s,.566*s,ivory)
    pyramid(x,y+.18*s,z,.235*s,.139*s,.311*s,ivory)
    block(x,y+.486*s,z,.342*s,.085*s,.342*s,shell)
    turn(x,y,z,[[.571*s,.068*s],[.657*s,.128*s,patina],[.741*s,.087*s,verdigris],[.828*s,0,patina]],7,'metal')
  }

  function bellTower(side){
    const x=side*5.032,z=-1.572,a=1.208,h=12.792
    block(x,8.446,z,a*2,1.977,a*2,whitewash,'plaster')
    const p=(u,y,d)=>[x+u,y,z+d]
    // A real bell hangs behind four openings in the lime-plastered tower.
    const P=(u,y,d,k)=>{
      const A=k*PI/2
      return p(u*cos(A)+d*sin(A),y,d*cos(A)-u*sin(A))
    }
    for(let k=0;k<4;k++){
      const v=(u,y,d=a)=>P(u,y,d,k),w=.402,cy=11.572
      const q=(i,R=w,d=a)=>v(R*cos(i*PI/12),cy+R*sin(i*PI/12),d)
      for(let s of sides){
        face([v(w*s,10.399),v(a*s,10.399),v(a*s,12.222),v(w*s,12.222)],whitewash,'plaster',[.7,.99,.739,.662])
        face([v(w*s,10.399),v(w*s,10.399,a-.241),v(w*s,cy,a-.241),v(w*s,cy)],sand,'stone',[.714,.312,.309,.87])
        face([v(w*s,10.494,a+.051),v((w+.072)*s,10.494,a+.051),
          v((w+.072)*s,cy,a+.051),v(w*s,cy,a+.051)],shell)
      }
      for(let i=0;i<12;i++){
        const top=j=>v(w*cos(j*PI/12),12.222)
        face([q(i),q(i+1),top(i+1),top(i)],whitewash,'plaster')
        face([q(i),q(i+1),q(i+1,w,a-.241),q(i,w,a-.241)],deep,'stone',.61)
        face([q(i,w,a+.051),q(i+1,w,a+.051),q(i+1,w+.083,a+.051),q(i,w+.083,a+.051)],shell)
      }
      face([v(-.451,10.391,a+.082),v(.451,10.391,a+.082),v(.451,10.48,a+.082),v(-.451,10.48,a+.082)],pale)
      for(let j=0;j<3;j++)rod(v(-w,10.52+j*.116),v(w,10.52+j*.116),.014,iron,'metal',4)
    }
    block(x,11.921,z,1.751,.136,.208,oak,'wood')
    rod(p(0,11.13,0),p(0,11.968,0),.062,coal)
    turn(x,10.842,z,[[.1,.163],[.07,.374,deep],[.144,.411,brass],
      [.185,.343,0x785127],[.396,.25,0xa48850],[.652,.219,brass],[.746,.098,0x846234],[.791,0,brass]],12,'metal')
    orb(x,10.839,z,.062,.098,.062,coal,'metal',7,4)
    for(let [y,q,T,color] of [[12.189,.038,.138,shell],[12.316,.107,.109,ivory],
      [12.416,.029,.117,ash],[12.514,.088,.11,pale],
      [12.61,.186,.121,ivory],[12.71,.267,.094,ash]]){
      block(x,y,z,2*(a+q),T,2*(a+q),color)
    }
    for(let i=0;i<18;i++){
      const u=x+(i-8.5)*.126
      trim(u,12.426,z+a+.086,.079,.076,.06,ivory)
    }
    pyramid(x,h,z,1.171,.13,2.112,0xcbc8b8,'copper')
    for(let s of sides)for(let k of sides){
      pinnacle(x+s*1.111,h,z+k*1.111,.918)
      rod(p(s*1.147,h,k*1.147),p(s*.129,h+2.11,k*.129),.023,patina)
    }
    towerCross(x,h+.28,z)
  }
  function towerCross(x,h,z){
    const p=(u,y,d)=>[x+u,y,z+d]
    turn(x,h,z,[[1.823,.171],[1.893,.154,patina],[1.941,.074,verdigris],
      [2.053,.115,patina],[2.128,.048,patina],[2.231,.022,verdigris]],9,'metal')
    rod(p(0,h+2.12,0),p(0,h+2.961,0),.018,iron)
    rod(p(-.347,h+2.72,0),p(.347,h+2.72,0),.017,iron)
    for(let [u,v] of [[-.36,2.72],[.36,2.72],[0,2.984]])orb(x+u,h+v,z,.032,.032,.032,verdigris,'metal',5,3)
  }
  function sanctuary(){
    // Main wall, solid returns and nave. Relief casts warm shadows on lime.
    const base=9.879,w=12.198
    const breakpoints=[[-w/2,base],[-4.128,base],[-1.579,10.933],[1.579,10.933],[4.128,base],[w/2,base]]
    block(0,0,-20.083,12.056,base,39.982,whitewash,'plaster')
    const f=(j,h,z=0)=>[breakpoints[j][0],h,z]
    for(let i=1;i<breakpoints.length;i++){
      const y=breakpoints[i-1][1],q=breakpoints[i][1]
      face([f(i-1,.003),f(i,.003),f(i,q),f(i-1,y)],whitewash,'plaster',[.905,.916,1.135,1.153])
      let last=0,O=0
      for(let [dh,z,col] of [[.07,.071,ash],[.102,.092,ivory],[.149,.08,shell],
        [.194,.151,sand],[.269,.211,ivory],[.312,.224,0xafaba2]]){
        face([f(i-1,y+last,O),f(i,q+last,O),f(i,q+dh,z),f(i-1,y+dh,z)],col)
        O=z;last=dh
      }
      face([f(i-1,y+last,O),f(i,q+last,O),f(i,q+last,-.913),f(i-1,y+last,-.913)],shell)
    }
    for(let side of sides){
      face([[side*6.095,0,0],[side*6.095,0,-40],[side*6.095,base,-40],[side*6.095,base,0]],whitewash,'plaster')
      face([[side*5.043,9.849,-.512],[side*5.043,9.849,-39.87],[0,11.096,-39.87],[0,11.096,-.512]],pale,'roof')
      const x=side*2.917,h=7.13
      // Painted reveal inside a splayed square window below the eaves.
      trim(x,h-.063,.06,1.432,1.612,.047,0xcfc4af)
      for(let k=0;k<4;k++){
        const p=(i,s,z)=>[x+.717*s*Math.SQRT2*cos(PI*.5*(i+.5)),h+.73+.808*s*Math.SQRT2*sin(PI*.5*(i+.5)),z]
        face([p(k,1,.118),p(k+1,1,.118),p(k+1,.617,.19),p(k,.617,.19)],k===0?0xaba69d:ivory,'stone',[1,1,.366,.389])
      }
      art('sash',x,h+.24,.198,.901,1.005,0x868179)
      trim(x,h+.208,.237,1.021,.08,.227,raw)
      lamp(side*3.62,5.07,.069)
      bellTower(side)
      pinnacle(side*1.483,11.202,-.184,.913)
    }
    block(0,11.206,-.265,1.324,.188,.689,shell)
    pyramid(0,11.388,-.265,.61,.314,.614,ivory)
    for(let k=0;k<3;k++)block(0,11.976+k*.079,-.264,.738+k*.062,.076,.702+k*.062,k===0?sand:shell)
    cross(0,11.721,.248,.126,warm)
    turn(0,12.196,-.264,[[0,.087],[.094,.141,patina],[.201,.108,verdigris],
      [.273,.061,patina],[.346,.079,verdigris],[.488,0,patina]],9,'metal')
    trim(-3.551,2.887,.12,.513,.504,.124,ash)
    art('plate',-3.551,2.921,.127,.481,.444)
    art('title',0,8.85,.039,2.793,1.207,ivory,.845)
    entrance()
  }

  // A small wheeled shrine with terracotta cap, lattice door and flowers.
  function shrine(){
    const x=1.747,z=1.295
    for(let s of sides)for(let t of sides){
      const a=x+.342*s,b=z+t*.197
      rod([a,.136,b-.029],[a,.136,b+.029],.074,coal,'metal',8)
      loop(a,.136,b+.03,.076,.024,iron,9,'metal')
      block(a,.143,b,.036,1.421,.042,raw,'metal')
    }
    block(x,.194,z,1.046,.063,.601,oak,'wood')
    block(x,.251,z,.648,.939,.313,ivory)
    art('mantle',x,.286,z+.184,.542,.786,0xa3bfcb)
    arch(x,.83,z+.201,.276,.256,[[0,0],[.031,.061,deep],[.051,.064,ivory],[.084,.035,pale],[.099,-.04,shell]],14)
    for(let i=0;i<9;i++){
      const t=i*2.764,R=.181*r()
      orb(x+R*sin(t),.372+.147*r(),z+.223,.038,.041,.038,i%2?0xd42b3c:0xdca934,'metal',5,3)
    }
    art('wire',x,.27,z+.299,.593,.895)
    outline([[x-.421,1.176],[x+.421,1.176],[x,1.51]],z+.164,shell,'stone',.315)
    for(let s of sides)face([[x-.52,1.514,z+s*.361],[x+.52,1.514,z+s*.361],[x+.52,1.667,z],[x-.52,1.667,z]],0xe9b58f,'roof',1,[0,0,.584,0,.584,.184,0,.184])
    rod([x-.535,1.676,z],[x+.535,1.676,z],.033,rust,'stone',6)
  }
  function tileRoof(length,h,eave,run,rise,front=true){
    const l=-.12,b=length+.12
    const height=d=>h+(eave-d)*rise/run
    const p=(x,d)=>[x,height(d),d]
    face([p(l,eave),p(b,eave),p(b,eave-run),p(l,eave-run)],0xe8c4a6,'roof',1,
      [0,0,(b-l)/3.1,0,(b-l)/3.1,run/2.884,0,run/2.884])
    block(length/2,h-.138,eave-.121,length+.251,.109,.203,oak,'wood')
    const n=round(length/.573)
    for(let i=0;i<n;i++){
      const x=(i+.5)*length/n
      const a=p(x,eave+.079),z=p(x,-.09)
      a[1]-=.183;z[1]-=.188
      rod(a,z,.086,pick([ebony,oak,0x795033]),'wood',4)
      if(i%2===0&&front)rod([x,h-.476,.016],[x,h-.132,.368],.059,oak,'wood',4)
    }
    // Clay barrel tiles terminate with a visible dark hollow under each lip.
    const count=round(length/.192)
    for(let i=0;i<count;i++){
      const x=(i+.5)*length/count,lip=eave+.06+.053*r(),tone=pick([0xab673f,0xc07a52,0xe3a06f,0xa95b36])
      const q=(k,d)=>[x+.088*cos(k*PI/5),height(d)+.063*sin(k*PI/5),d]
      for(let k=0;k<5;k++){
        face([q(k,lip),q(k+1,lip),q(k+1,eave-.28),q(k,eave-.28)],tone)
        if(k>0&&k<4)face([[x,height(lip)-.002,lip-.007],q(k,lip-.007),q(k+1,lip-.007)],shadow)
      }
    }
    for(let a of [l,b])face([p(a,eave),p(a,eave-run),[a,h-.091,eave-run]],shell)
  }
  function shutter(x,y,z,w,h){
    trim(x,y-.071,z+.062,w+.154,h+.137,.069,0xc1b4a5)
    trim(x,y,z+.094,w,h,.059,ebony,'wood')
    art('sash',x,y+.033,z+.101,w-.083,h-.074,0xafa394)
    const n=round(w/.096)
    for(let i=1;i<n;i++){
      const a=x+(i/n-.5)*w
      rod([a,y+.042,z+.172],[a,y+h-.017,z+.172],.013,iron,'metal',4)
    }
    for(let h0 of [.137,h-.131])trim(x,y+h0,z+.186,w+.042,.029,.132,iron,'metal')
    trim(x,y-.058,z+.173,w+.131,.086,.187,ash)
  }
  function rainpipe(x,h){
    const top=[x,h-.101,.458]
    rod([x,.183,.127],[x,h-.784,.127],.052,shell,'metal',8)
    rod([x,h-.784,.127],top,.052,chalk,'metal',7)
    rod(top,[x,h-.023,.598],.052,raw,'metal',8,.089)
    for(let j=0;j<4;j++)trim(x,.45+j*(h-.989)/4,.195,.165,.043,.206,ash,'metal')
    rod([x,.183,.122],[x,.092,.31],.051,ash,'metal',7)
  }
  function doubleDoor(x,h,w,arched=false){
    const tone=pick([0x6c3e2d,0x734129,0x57322a])
    trim(x,.064,.096,w+.12,h+.12,.147,shadow)
    trim(x,.064,.103,w,h,.116,coal)
    const span=w*.44
    for(let s of sides){
      const u=x+s*w*.232
      trim(u,.145,.194,span,h-.168,.112,tone,'wood')
      for(let k=0;k<4;k++){
        const y=.204+k*(h-.238)*.25
        trim(u,y,.214,span-.115,(h-.266)*.25-.066,.043,deep,'wood')
        trim(u,y+.037,.236,span-.173,(h-.266)*.25-.144,.037,ebony,'wood')
      }
      const q=x+s*.096
      trim(q,1.013,.279,.056,.313,.076,brass,'metal')
      rod([q,1.025,.29],[q,1.289,.29],.025,brass,'metal',7)
      trim(x+s*(w*.5+.012),.093,.221,.113,h+.062,.253,oak,'wood')
    }
    trim(x,.059,.636,w+.403,.09,.653,ash)
    trim(x,h,.289,w+.352,.17,.274,oak,'wood')
    if(arched){
      for(let k=0;k<20;k++){
        const p=i=>[x+w*.47*cos(i*PI/20),h+.152+w*.47*sin(i*PI/20),.124]
        face([[x,h+.152,.124],p(k),p(k+1)],0x282121)
        if(k%3===1)rod([x,h+.152,.143],p(k),.027,oak,'wood',5)
      }
      arch(x,h+.151,0,w*.47,null,[[0,.153],[.055,.209,pale],[.098,.237,rose],[.14,.159,ash]],20)
    }
  }
  function cloisterWall(length,h,west){
    block(length*.5,0,-2.079,length,h,4.14,whitewash,'plaster')
    plane(length*.5,0,0,length,h,whitewash,'plaster',[.945,.954,1.147,1.147])
    plane(length*.5,h-1.19,.013,length,1.19,whitewash,'plaster',[1.11,1.12,.478,.475])
    plane(length*.5,.058,.031,length,1.153,whitewash,'plaster',[.653,.672,.939,.941])
    trim(length*.5,.08,.074,length,.148,.094,0xbba899)
    tileRoof(length,h,.809,4.73,1.694)
    if(west){
      shutter(3.8,2.734,0,.702,.974)
      shutter(12.985,3.093,0,.861,1.153)
      rainpipe(1.068,h);rainpipe(8.264,h)
      art('place',14.887,2.439,.067,.914,.384,shell)
      const x=11.098
      lamp(6.238,3.234,.057)
      rod([x-1.36,h-.44,.267],[x+1.36,h-.44,.267],.041,iron)
      // Suspended Niño Viajero banner, gathered into vertical folds.
      for(let j=0;j<22;j++){
        const at=(t,b)=>[x+2.51*(t-.5),h-.476-b*(4.341+.096*sin(t*PI)),.274+.058*cos(t*PI*11)+b*.092]
        const [u,v,U,,,,,V]=cells.banner
        const p=u+(U-u)*j/22,q=u+(U-u)*(j+1)/22
        face([at(j/22,1),at((j+1)/22,1),at((j+1)/22,0),at(j/22,0)],shell,'poster',[.941,1,.793,.74],[p,v,q,v,q,V,p,V])
      }
    }else{
      doubleDoor(9.358,2.455,1.473,true)
      trim(9.358,3.519,.183,2.27,.671,.187,oak,'wood')
      art('pitimas',9.358,3.542,.192,2.211,.617)
      for(let x of [2.416,6.116,12.631,16.853])shutter(x,2.676,0,.743,.851)
      lamp(7.877,2.448,.106)
      rainpipe(.574,h);rainpipe(14.906,h)
      art('place',1.138,2.102,.077,.916,.394,shell)
    }
  }
  function convent(){
    // The existing multipolygon supplies the corners where the two
    // whitewashed wings meet. Keep the two internal courtyards open.
    frame(52.91,-4.22,-.84,-16.43,()=>cloisterWall(16.462,7.166,true))
    frame(34.24,-3.27,18.67,-.95,()=>cloisterWall(18.697,5.734,false))
    block(38.446,0,-19.266,7.956,5.651,45.432,shell)
    block(61.082,0,7.876,11.756,7.011,21.302,ivory)
    block(94.061,0,6.692,57.933,7.179,25.187,ivory)
    block(86.421,0,-35.871,76.416,8.811,26.448,ivory)
    block(103.238,0,-9.921,39.64,7.766,28.876,ivory)
    // Stepped pantile rooflines; no flat roof card visible at the corner.
    face([[57,7.11,16.666],[57,7.11,1.166],[72,8.013,-1.36],[72,8.013,17.567]],0xe7b798,'roof')
    for(let s of sides){
      face([[37.911,7.34,1.671],[37.911,7.34,-39.99],[37.911+s*4.027,5.684,-42],[37.911+s*4.027,5.684,3.269]],0xeec6aa,'roof')
    }
    frame(35.67,42.04,-1.43,-45.31,()=>{
      // Exterior corner, facing Mariscal Sucre.
      for(let k=0;k<9;k++){
        const z=4.796*k
        plane(z+2.398,.057,.03,4.79,5.69,whitewash,'plaster')
        shutter(z+2.398,2.678,.042,.784,.931)
      }
    })
  }
  function opposite(){
    // The line of two-storey colonial houses across Padre Aguirre.
    frame(55.1,-44.957,-26.45,-.223,()=>{
      const cols=[0xeddbbc,0xf1eee9,0xc07853,0xf0d6b3]
      for(let k=0;k<8;k++){
        const x=1.668+k*3.331,c=cols[Math.floor(k/2)]
        trim(x,0,.112,3.333,7.81,.326,c)
        trim(x,.074,.204,3.33,.519,.125,ash)
        trim(x,3.672,.21,3.332,.127,.174,ivory)
        trim(x,7.149,.289,3.336,.286,.27,shell)
        trim(x,7.433,.389,3.337,.084,.392,oak,'wood')
        trim(x,7.704,.724,3.331,.139,.795,ebony,'wood')
        trim(x,4.282,.219,1.667,2.44,.127,shell)
        art('sash',x,4.368,.234,1.504,2.274,0xccdcf2)
        trim(x,4.18,.722,1.93,.143,.745,0xd4b998)
        for(let i=0;i<14;i++){
          const a=x+(i-6.5)*.129
          rod([a,4.318,.657],[a,5.295,.657],.016,iron,'metal',4)
        }
        for(let h of [4.433,5.177,5.311])trim(x,h,.692,1.813,.032,.049,iron,'metal')
        trim(x,6.701,.384,1.841,.116,.322,ivory)
        // The opposite houses have a recessed timber-panelled street level.
        trim(x,.073,.271,2.097,3.125,.227,0x4e362b,'wood')
        for(let s of sides){
          trim(x+s*.491,.114,.319,.912,2.919,.081,oak,'wood')
          for(let j=0;j<4;j++){
            const y=.214+j*.701
            trim(x+s*.491,y,.339,.793,.623,.043,0x946347,'wood')
            trim(x+s*.491,y+.043,.393,.717,.541,.058,ebony,'wood')
          }
          trim(x+s*.088,1.253,.42,.057,.353,.082,brass,'metal')
        }
        trim(x,3.109,.381,2.312,.147,.287,ivory)
        trim(x,.056,.503,2.181,.124,.551,ash)
      }
    })
  }
  function bollard(x,d){
    turn(x,.059,-d,[[0,.146],[.042,.151,shadow],[.072,.127,iron],
      [.234,.111,metalTone],[.261,.138,iron],[.299,.132,ash],[.314,.111,iron],[.328,0,metalTone]],7,'metal')
  }
  const metalTone=0x464444
  function pavingAndStreet(){
    function tile(points,h){
      const uv=points.flatMap(p=>floorUV(...p))
      face(points.map(([x,d])=>[x,h,-d]),ivory,'court',1,uv)
    }
    tile([[21.2,-47.99],[60.92,-47.99],[60.92,-.011],[21.2,-.011]],.003)
    for(let q of [
      [[29.481,-38.01],[60.91,-37.649],[60.91,-.03],[31.37,-.03]],
      [[21.29,-47.98],[60.81,-47.98],[60.81,-42.832],[21.29,-43.27]],
      [[21.28,-38.084],[24.28,-38.084],[26.371,-.03],[21.28,-.03]]
    ]){
      tile(q,.06)
      for(let i=0;i<q.length;i++){
        const [x,d]=q[i],[a,b]=q[(i+1)%q.length]
        face([[x,.002,-d],[a,.002,-b],[a,.06,-b],[x,.06,-d]],ash)
      }
    }
    for(let k=0;k<15;k++){
      const d=-36.2+2.2*k
      bollard(sucre(d)+3.074,d)
    }
    for(let x=32.1;x<51;x+=2.47)bollard(x,aguirre(x)+2.844)
    // Transverse drains with slotted cast-iron covers.
    for(let [x,d] of [[29.397,-34.912],[30.198,-20.256],[31.032,-4.649],[43.018,-38.486],[47.623,-38.392]]){
      block(x,.005,-d,.35,.018,.654,coal,'metal')
      for(let i=-4;i<5;i++)block(x,.023,-d+.067*i,.315,.009,.024,iron,'metal')
      for(let s of sides)block(x+s*.16,.021,-d,.027,.015,.664,metalTone,'metal')
    }
  }

  function benchTree(x,d,R,size){
    const z=-d
    turn(x,.058,z,[[0,R-.119],[.14,R-.099,ash],[.267,R-.031,0x9b8e82],[.338,R-.04,shadow],
      [.362,R,ash],[.443,R,sand],[.478,R-.032,0xc6b7a8],[.478,R-.436,0xb5aa9f],
      [.617,R-.436,0x877c70],[.649,R-.443,ash],[.644,R-.573,raw],[.519,R-.598,0x514a3c],
      [.523,0,0x443320]],36)
    const p=(i,y,b)=>[x+b*sin(i*tau/42),y,z+b*cos(i*tau/42)]
    const a=R-.496
    for(let i=0;i<42;i++){
      if(i%2===0)face([p(i,.538,a),p(i,.538,R-.011),p(i+.031,.538,R-.011),p(i+.031,.538,a)],0x756151)
      const h=i%3?.978:1.092
      rod(p(i,.663,a),p(i,h,a),.013,iron,'metal',4)
      rod(p(i,h-.03,a),p(i,h+.06,a),.03,i%3?iron:0xbba060,'metal',4,.004)
      for(let u of [.742,.938])rod(p(i,u,a),p(i+1,u,a),.014,iron,'metal',4)
    }
    for(let i=0;i<33;i++){
      const t=i*2.4,A=.92*r(),q=[x+A*sin(t),.631,z+A*cos(t)]
      for(let k=0;k<3;k++){
        const alpha=t+k*.92,u=.424*cos(alpha),v=.424*sin(alpha)
        const point=(s,h)=>[q[0]+u*s,.511+h,q[2]+v*s]
        face([point(-1,0),point(1,0),point(1,.694),point(-1,.694)],0xf3e7bb,'crown',[.364,.391,.861,.933],uv)
      }
    }
    function limb(a,b,u,v,n=8){
      rod(a,b,u,0x463931,'wood',n,v)
    }
    function leaves(q,s){
      // Each card contains a forked twig with individually drawn leaves.
      // Differing azimuths, elevations and spacing create a porous crown.
      for(let j=0;j<4;j++){
        const t=r()*PI+.771*j,l=s*(.808+r()*.346),a=l*cos(t),b=l*sin(t)
        const pitch=(r()-.5)*1.588
        const point=(u,y)=>[q[0]+a*u+b*y*sin(pitch),q[1]+l*y*cos(pitch)+.312*u*sin(t*2),q[2]+b*u-a*y*sin(pitch)]
        const tone=pick([0xfaf5cc,0xece5ad,0xe2e2b9,0xc4d6ae,0xe7efc9])
        face([point(-1,-.562),point(1,-.562),point(1,1.439),point(-1,1.439)],tone,'crown',[.539,.458,.939,1.035],uv)
      }
    }
    const s=size,top=[x+.111,.51+3.106*s,z-.156]
    const root=[x,.584,z]
    for(let i=0;i<8;i++){
      const t=i*tau/8+.378*r()
      limb([x+.586*cos(t),.548,z+.586*sin(t)],[x+.103*cos(t),1.406,z+.103*sin(t)],.085,.146,6)
    }
    const low=[x+.034,1.794,z+.071]
    limb(root,low,.367*s,.244*s,11)
    limb(low,top,.254*s,.216*s,11)
    function fork(q,a,t,H,W,k){
      const length=H*cos(t)
      const u=q[0]+length*cos(a),b=q[1]+H*sin(t),v=q[2]+length*sin(a)
      const p=[u,b,v],m=[(u+q[0])*.5+.142*sin(a),b-H*.538*sin(t),(v+q[2])*.5-.142*cos(a)]
      limb(q,m,W,W*.764,k?7:5);limb(m,p,W*.805,W*.574,k?7:5)
      if(k===0){
        leaves(p,.851+r()*.636)
        if(r()<.42)leaves(m,.75+r()*.32)
        return
      }
      if(k===1)leaves(p,.926+r()*.339)
      for(let j=0;j<3;j++){
        const angle=a+(j-1)*(.824+r()*.699)+.32*r()
        const pitch=.23+(j===1?.961:.454)*r()
        fork(p,angle,pitch,H*(.681+.098*r()),W*(.498+.125*r()),k-1)
      }
    }
    for(let i=0;i<7;i++){
      const a=i*2.4+r()*.334,q=i<2?[x+.086,2.523,z-.081]:top
      fork(q,a,.82+r()*.542,(1.974+.581*r())*s,(.134+.038*r())*s,2)
    }
    for(let i=0;i<19;i++){
      const t=i*2.4,h=7.9+r()*1.12
      leaves([x+1.469*cos(t),h*s,z+1.358*sin(t)],1.338)
    }
  }

  function hangingLantern(x,d){
    const z=-d
    turn(x,.059,z,[[0,.147],[.124,.133,iron],[.212,.164,coal],[.279,.147,iron],
      [.315,.11,iron],[.865,.083,iron],[.977,.103,brass],[1.089,.069,iron],
      [4.036,.052,iron],[4.089,.098,brass],[4.211,.043,coal],[4.33,0,iron]],8,'metal')
    for(let s of sides){
      const a=x+.679*s
      rod([x,3.966,z],[a,3.966,z],.021,iron)
      const p=t=>[x+s*(.39-.366*t*cos(t*6.3)),4.086+.181*t*sin(t*6.3),z]
      for(let i=0;i<12;i++)rod(p(i/12),p((i+1)/12),.018,iron,'metal',4)
      turn(a,3.233,z,[[0,.029],[.082,.127,coal],[.126,.152,iron],[.476,.196,0xffebbe],
        [.516,.231,iron],[.694,.052,iron],[.731,.018,brass]],6,'metal')
      for(let k=0;k<6;k++){
        const angle=k*PI/3
        rod([a+.147*sin(angle),3.334,z+.147*cos(angle)],[a+.203*sin(angle),3.738,z+.203*cos(angle)],.016,iron,'metal',4)
      }
    }
  }

  pavingAndStreet()
  opposite()
  convent()
  hangingLantern(33.64,-11.421)
  hangingLantern(34.12,-36.931)
  for(let q of trees)benchTree(...q)

  // Alternating carved rings and petals across the entablature. The inner
  // hollow and the bevel catch the shallow afternoon sun independently.
  function frieze(){
    for(let k=-6;k<=6;k++){
      const x=.302*k,y=4.396
      const p=(i,r,z)=>[x+r*cos(i*PI/9),y+r*sin(i*PI/9),z]
      for(let j=0;j<18;j++){
        face([p(j,.106,.478),p(j+1,.106,.478),p(j+1,.093,.524),p(j,.093,.524)],warm,'stone',[.654,.657,1,.971])
        face([p(j,.093,.524),p(j+1,.093,.524),p(j+1,.077,.482),p(j,.077,.482)],deep,'stone',[1,.966,.673,.721])
      }
      for(let h=0;h<6;h++){
        const a=h*3
        const root=[x,y,.515],u=p(a,.065,.514),center=p(a,.037,.528)
        for(let side of sides){
          const b=p(a+.973*side,.046,.489)
          face([root,center,b],pale,'stone',[.748,1.15,.589])
          face([u,b,center],warm,'stone',[1.119,.83,1])
        }
      }
      if(k<6)for(let s of sides){
        const a=[x+.101,y,.492],b=[x+.151,y+.06*s,.513],c=[x+.2,y,.492]
        rod(a,b,.016,rose,'stone',4)
        rod(b,c,.016,rose,'stone',4)
      }
    }
    for(let s of sides){
      for(let i=0;i<2;i++){
        const x=s*(1.841+i*.361)
        for(let j=0;j<5;j++){
          const x0=x+.057*cos(j*tau/5),y=4.409+.114*sin(j*tau/5)
          orb(x0,y,.837,.039,.061,.046,warm,'stone',5,3)
        }
      }
      const p=t=>[s*(1.042+.372*t),5.953-.631*t-.043*sin(t*PI*4),.254+.012*sin(PI*t)]
      for(let i=0;i<9;i++)rod(p(i/9),p((i+1)/9),.021,pale,'stone',5)
      // Each carved impost rests on the return of the masonry base.
      for(let j=0;j<5;j++){
        const x=s*(1.751+j*.129)
        trim(x,1.207,.66,.078,.053,.053,warm)
      }
    }
  }

  function waterTap(){
    // Public drinking-water point in front of the east stalls, as tagged
    // in the plaza. The trough projects into the open aisle.
    const x=41.681,z=18.358
    turn(x,.06,z,[[0,.198],[.071,.208,ash],[.092,.158,shadow],[.116,.163,iron],
      [.198,.107,0x42534e],[.978,.112,0x344a42],[1.024,.144,patina],
      [1.069,.153,iron],[1.113,.107,verdigris],[1.194,.039,patina],[1.23,0,brass]],12,'metal')
    for(let j=0;j<8;j++){
      const a=tau*j/8
      rod([x+.102*cos(a),.241,z+.102*sin(a)],[x+.118*cos(a),.92,z+.118*sin(a)],.014,0x596157)
    }
    turn(x,.673,z+.289,[[0,.041],[.029,.081,iron],[.127,.197,patina],
      [.171,.212,0x718479],[.191,.187,brass],[.155,.162,0x37515a],[.137,0,0x3a6064]],14,'metal')
    rod([x,.682,z+.052],[x,.702,z+.283],.039,iron,'metal',7)
    rod([x,1.04,z+.092],[x,1.04,z+.249],.034,brass,'metal',7)
    rod([x,1.04,z+.244],[x,.969,z+.244],.031,0x977132,'metal',7)
    orb(x,1.029,z+.237,.044,.042,.051,brass,'metal',7,4)
  }
  function streetBin(x,d){
    turn(x,.061,-d,[[0,.158],[.067,.196,iron],[.123,.174,shadow],[.796,.219,iron],
      [.832,.246,shadow],[.856,.183,ash],[.811,.164,black],[.808,0,black]],12,'metal')
    for(let j=0;j<13;j++){
      const t=tau*j/13
      rod([x+.168*cos(t),.136,-d+.168*sin(t)],[x+.205*cos(t),.883,-d+.205*sin(t)],.023,ebony,'wood',4)
    }
  }
  waterTap()
  streetBin(36.41,-33.041)
  streetBin(36.281,-19.587)
  hangingLantern(49.176,-37.215)

  // The church's short north edge in district.json runs from [52.1,-20.8]
  // to [51.5,-33]. Positive local Z projects toward the plaza.
  frame(51.8,-26.9,-.6,-12.2,()=>{sanctuary();frieze();shrine()})
  reliefLight(batches,materials)
  const breeze=leafMotion(materials.crown)
  for(const [name,b] of Object.entries(batches)){
    if(!b.xyz.length)continue
    b.add(group)
    group.children.at(-1).name='Plaza de las Flores · '+name
  }
  return breeze
}

function leafMotion(material){
  const breeze={value:0}
  material.onBeforeCompile=shader=>{
    shader.uniforms.treeTime=breeze
    shader.vertexShader='uniform float treeTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'float sway = (uv.y-.02)*smoothstep(.21,2.2,position.y);',
      'transformed.x += sway*.047*sin(1.87*treeTime+position.x*.88+position.z*.66);',
      'transformed.y += sway*.021*cos(1.73*treeTime+position.z*.93);'
    ].join('\n'))
  }
  return breeze
}

// Leave the shared district and its baked vertex/light-map attributes intact.
// A small alternative index omits only the old sanctuary and convent shells
// while this close-up is visible. Exiting restores the original mesh objects.
function localVisibility(scene){
  const alternates=[]
  scene.traverse(obj=>{
    const neighborhood=obj.parent?.name==='Barrio 0 / -1'
    const cloister=obj.name?.startsWith('Seminario y convento · ')
    if(!obj.isMesh||!(neighborhood||cloister))return
    const original=obj.geometry,positions=original.attributes.position
    if(!original.index)return
    const index=original.index.array,keep=[]
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2]
      const x=(positions.getX(a)+positions.getX(b)+positions.getX(c))/3
      const d=-(positions.getZ(a)+positions.getZ(b)+positions.getZ(c))/3
      const remove=cloister?x>30:x>50.3&&x<92.8&&d< -19.5&&d> -34.43
      if(!remove)keep.push(a,b,c)
    }
    if(keep.length===index.length) return
    const local=new T.BufferGeometry()
    for(const [k,v] of Object.entries(original.attributes))local.setAttribute(k,v)
    local.setIndex(keep)
    alternates.push({obj,original,local})
  })
  return visible=>{
    for(const {obj,original,local} of alternates)obj.geometry=visible?local:original
  }
}

export function florPlaza(scene){
  let group,breeze,switchModels,visible=false
  return p=>{
    const near=!!(p.south||p.inspection&&p.exterior&&(p.walk ? nearCarmen(p) : p.x>=20&&p.x<56&&p.d> -44&&p.d<2)&&(p.y??0)<23)
    if(near&&breeze)breeze.value=p.t||0
    if(near===visible)return
    if(!group){
      group=new T.Group()
      group.name='Plaza de las Flores · El Carmen de la Asunción'
      breeze=build(group)
      breeze.value=p.t||0
      switchModels=localVisibility(scene)
      scene.add(group)
    }
    switchModels(near)
    group.visible=visible=near
  }
}
