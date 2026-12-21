// Original painted finishes for the small passage and streets beside the
// cathedral. The ceramic panels share one atlas. No external artwork.
import * as T from 'three'

const {PI,sin,cos}=Math,tau=PI*2
export function sequence(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function paint(w,h,fn,repeat=false){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true})
 fn(c,w,h)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
function grain(c,w,h,r,amount){
 const src=c.getImageData(0,0,w,h)
 for(let i=0;i<src.data.length;i+=4){
   const v=amount*(r()-.5)
   src.data[i]+=v;src.data[i+1]+=v;src.data[i+2]+=v
 }
 c.putImageData(src,0,0)
}
export function clay(){
 const r=sequence(7415)
 return paint(384,384,(c,w,h)=>{
   c.fillStyle='#eee9e3';c.fillRect(0,0,w,h)
   for(let i=0;i<7;i++){
     const n=3<<i
     const a=document.createElement('canvas');a.width=n+1;a.height=n+1
     const ctx=a.getContext('2d')
     for(let j=0;j<n;j++)for(let k=0;k<n;k++){
       ctx.fillStyle=r()>.5?'#fff':'#765e53'
       ctx.fillRect(j,k,1,1)
     }
     ctx.drawImage(a,0,0,n,1,0,n,n,1);ctx.drawImage(a,0,0,1,n+1,n,0,1,n+1)
     c.globalAlpha=.048
     c.drawImage(a,.5,.5,n,n,0,0,w,h)
   }
   c.globalAlpha=1
   for(let i=0;i<2650;i++){
     c.fillStyle=i%3?'#321e1215':'#ffffff80'
     c.fillRect(w*r(),h*r(),1+1.8*r(),.69+1.8*r())
   }
   grain(c,w,h,r,18)
 },true)
}
export function softEdge(){
 return paint(96,96,c=>{
   const fade=c.createRadialGradient(48,48,0,48,48,48)
   for(const [offset,alpha] of [[0,.97],[.39,.74],[.63,.32],[.86,.061],[1,0]]){
      fade.addColorStop(offset,'rgba(45,30,25,'+alpha+')')
   }
   c.fillStyle=fade
   c.fillRect(0,0,96,96)
 })
}
export function windowGlass(){
 const r=sequence(30782)
 return paint(96,128,(c,w,h)=>{
   const sky=c.createLinearGradient(0,h,w*.16,0)
   for(const [stop,color] of [[0,'#273e45'],[.39,'#384b55'],[.58,'#526370'],[.79,'#748a9c'],[1,'#b3c0cb']]){
     sky.addColorStop(stop,color)
   }
   c.fillStyle=sky;c.fillRect(0,0,w,h)
   c.fillStyle='#aecbda1c'
   for(let x=-108;x<64;x+=37){
     const k=3+r()*15
     c.beginPath()
     c.moveTo(x,0);c.lineTo(x+k,0);c.lineTo(x+101+k,h);c.lineTo(x+101,h)
     c.closePath();c.fill()
   }
   grain(c,w,h,r,6)
 })
}
export function cobbles(warm){
 const r=sequence(warm?1831:43903)
 return paint(768,768,(c,w,h)=>{
   c.fillStyle=warm?'#796963':'#443d3b';c.fillRect(0,0,w,h)
   const rows=warm?8:20,columns=warm?6:12
   for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
     const shift=j%2*w/columns*.5
     const W=w/columns,H=h/rows,x=i*W+shift,y=j*H
     const grey=(warm?164:96)+(r()-.5)*(warm?39:32)
     const C=v=>`rgb(${grey+v+(warm?16:2)},${grey+v},${grey+v-(warm?12:1)})`
     const area=r()>.92?1:0
     for(const a of x+W>w?[x,x-w]:[x]){
       c.fillStyle=C(-22)
       c.beginPath();c.roundRect(a+.5,y+.45,W-1.1,H-1.1,4+area*4);c.fill()
       c.fillStyle=C(18);c.beginPath();c.roundRect(a+.9,y+1,W-2.4,H-2.5,3+area*5);c.fill()
       c.fillStyle=C(0);c.beginPath();c.roundRect(a+2,y+2,W-3.5,H-3.5,3+area*6);c.fill()
       const spots=warm?205:80
       for(let k=0;k<spots;k++){
         const size=.8+r()**3*4.2
         c.fillStyle=k%3?'#27181714':'#fbeee625'
         c.fillRect(a+1+r()*(W-1-size),y+1+r()*(H-1-size),size,size*.68)
       }
       if(r()>.68){
         c.beginPath();c.moveTo(a+1.7,y+H*.67)
         const end=r()*.39+.13
         for(let k=1;k<14;k++)c.lineTo(a+1.7+k*end*W/13,y+H*(.65+sin(k*.47)*.1+r()*.15))
         c.lineWidth=.91;c.strokeStyle='#351e1340';c.stroke()
       }
     }
   }
   grain(c,w,h,r,warm?19:29)
 },true)
}

export function panels(){
 const r=sequence(94873),cells={}
 const texture=paint(1536,1280,(c,w,h)=>{
   const fill=(x,y,u,v,col)=>{c.fillStyle=col;c.fillRect(x,y,u,v)}
   const line=(x,y,u,v,col,t=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=t;c.stroke()}
   const path=(pts,col)=>{c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
   const round=(x,y,a,b,col,angle=0)=>{
     c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);c.fillStyle=col;c.fill()
   }
   const text=(x,y,string,font,col,limit)=>{
     c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=font;c.fillText(string,x,y,limit)
   }
   function cell(name,x,y,W,H,fn){
     c.save();c.translate(x,y);c.beginPath();c.rect(0,0,W,H);c.clip()
     fn(W,H)
     c.restore()
     const u=(x+3)/w,U=(x+W-3)/w,v=1-(y+H-3)/h,V=1-(y+3)/h
     cells[name]=[u,v,U,v,U,V,u,V]
   }
   const ink='#134255',blue='#235a89',jade='#248587',shell='#f6e9c6',gold='#ebbe68',red='#af362a',orange='#ee7848',sepia='#58372b'
   function star(x,y,n,a,b,col,phase=0){
      path(Array.from({length:n*2},(_,k)=>{
        const t=k*PI/n+phase,l=k%2?b:a
        return [x+cos(t)*l,y+sin(t)*l]
      }),col)
   }
   function frame(W,H,body,rim){
     fill(0,0,W,H,body)
     for(const i of [9,18]){
       c.strokeStyle=rim;c.lineWidth=i===9?5:2
       c.strokeRect(i,i,W-i*2,H-i*2)
     }
     for(const x of [18,W-18])for(const y of [18,H-18]){
       round(x,y,11,11,body);star(x,y,8,10,4,rim)
     }
   }
   function floret(x,y,r,palette,petals=8){
      const [body,highlight,center]=palette
      for(let i=0;i<petals;i++){
        const t=i*tau/petals
        round(x+cos(t)*r*.57,y+sin(t)*r*.57,r*.43,r*.167,body,t)
        round(x+cos(t)*r*.71,y+sin(t)*r*.71,r*.187,r*.041,highlight,t)
      }
      round(x,y,r*.263,r*.263,center);round(x,y,r*.109,r*.109,body)
   }
   for(let i=0;i<2;i++){
     cell(i?'park':'patio',i*768,0,768,256,(w,h)=>{
       frame(w,h,ink,gold)
       for(const x of [67,701])floret(x,126,40,[gold,shell,orange])
       const title=i?'PARQUE CALDERÓN':'PATIO SAN LUIS'
       text(384,92,'C U E N C A','bold 32px serif',gold,386)
       text(384,156,title,'bold 67px serif',shell,525)
       for(const y of [54,207])for(const x of [268,500])line(x-80,y,x+80,y,gold,2)
       for(const y of [54,207])star(384,y,4,12,4,gold)
     })
   }
   for(const [i,label] of ['MARISCAL SUCRE','PADRE AGUIRRE','LAS FLORES'].entries()){
     cell('street'+i,i*512,256,512,256,(w,h)=>{
       frame(w,h,i===2?jade:blue,shell)
       text(256,75,i===2?'P L A Z A   D E':'C A L L E','bold 30px serif',gold,250)
       text(256,145,label,'bold 55px serif',shell,446)
       for(const s of [-1,1]){
          line(256+s*24,196,256+s*108,196,gold,2)
          star(256+s*123,196,4,10,3,gold)
       }
       floret(256,196,17,[shell,gold,orange],6)
     })
   }
   cell('mosaic',0,512,256,256,()=>{
      fill(0,0,256,256,'#f9edcf')
      for(let j=0;j<4;j++){
        c.save();c.translate(128,128);c.rotate(j*PI/2)
        path([[0,0],[-88,-127],[88,-127]],blue)
        path([[0,0],[-79,-126],[79,-126]],shell)
        for(const s of [-1,1]){
          round(s*90,-93,36,12,jade,-s*.72)
          round(s*90,-93,26,4,ink,-s*.72)
          round(s*56,-101,8,8,orange)
        }
        round(0,-128,37,20,gold)
        star(0,-117,7,18,10,ink)
        c.restore()
      }
      floret(128,128,103,[blue,shell,gold]);floret(128,128,58,[jade,shell,red],6)
   })
   cell('sun',256,512,256,256,(w,h)=>{
      frame(w,h,ink,gold)
      star(128,128,16,111,42,gold)
      round(128,128,83,83,blue)
      for(let k=0;k<24;k++)round(128+71*cos(k*PI/12),128+71*sin(k*PI/12),3,3,shell)
      floret(128,128,69,[shell,jade,orange])
      star(128,128,8,35,16,gold);round(128,128,12,12,red)
   })
   for(let k=0;k<2;k++)cell('band'+k,512+k*512,512,512,256,(w,h)=>{
      const a=k?red:ink,b=k?shell:gold
      fill(0,0,w,h,a)
      for(const i of [12,24,38,218,232,244])fill(0,i-2,w,4,b)
      for(let j=-1;j<=8;j++){
        const x=64*j
        star(x,128,4,57,27,b)
        star(x,128,4,46,19,a)
        floret(x,128,27,[b,shell,k?gold:orange],6)
        for(const y of [68,188])star(x+32,y,4,29,9,b)
      }
   })
   // Three hand-drawn scenes on the ceramic walls of the passage.
   cell('city',0,768,512,256,(w,h)=>{
      frame(w,h,'#f7e8c2',ink)
      c.save();c.beginPath();c.rect(24,24,w-48,h-48);c.clip()
      fill(24,24,464,208,'#e7bb75')
      round(352,80,52,52,shell)
      for(let j=0;j<3;j++){
        const high=Array.from({length:32},(_,i)=>[i*17,93+sin(i*.76+j*2)*19+sin(i*.21-j*3)*16+j*29+r()*23])
        path([...high,[512,235],[0,235]],['#c17350','#9c584b','#704139'][j])
      }
      for(let i=0;i<3;i++){
        const x=139+i*112,y=i===1?83:123,L=i===1?1.19:.87
        fill(x-48*L,y,96*L,115,shell)
        round(x,y,48*L,42*L,ink)
        fill(x-51*L,y,102*L,128,shell)
        for(let k=-4;k<=4;k++){
          c.beginPath();c.moveTo(x,y-41*L);c.quadraticCurveTo(x+k*11*L,y-37*L,x+k*11*L,y)
          c.strokeStyle=k%2?jade:blue;c.lineWidth=4;c.stroke()
          if(Math.abs(k)%2===1)fill(x+k*11*L-4,y+16,8,23,ink)
        }
        fill(x-55*L,y,110*L,7,'#d08b5a');fill(x-53*L,y+45,106*L,7,sepia)
        line(x,y-41*L,x,y-64*L,sepia,3);line(x-7,y-54*L,x+7,y-54*L,sepia,3)
      }
      for(let i=0;i<16;i++){
        const x=i*32,y=171+r()*39,H=18+r()*30
        fill(x,y,44,H+38,i%4?shell:'#ffe4ab')
        fill(x+4,y+4,5,10,ink);fill(x+14,y+4,6,10,blue)
        path([[x-3,y],[x+19,y-12],[x+45,y],[x+36,y+3],[x,y+3]],i%3?red:'#d36945')
      }
      c.restore()
   })
   cell('colibri',512,768,512,256,(w,h)=>{
      frame(w,h,ink,gold)
      for(let i=0;i<32;i++){
        const x=r()*448+32,y=r()*192+32
        round(x,y,1+r()*2,1+r()*2,gold)
      }
      for(let i=0;i<9;i++){
        const t=i*.14-1.4
        round(162,130,124-i*6,13,i%2?jade:blue,t)
        line(159,130,162+cos(t)*(118-i*6),130+sin(t)*(118-i*6),shell,1.2)
      }
      for(let i=0;i<4;i++)round(131,176,94-i*11,10,i%2?blue:jade,-.37-i*.06)
      round(205,146,100,27,jade,-.41);round(233,145,67,15,shell,-.42)
      round(278,106,30,30,jade);round(285,111,18,18,red)
      round(291,103,6,6,shell);round(292,103,3,3,ink)
      path([[306,103],[384,74],[307,109]],gold)
      for(let i=0;i<4;i++){
        const x=414+i*18,y=57+i*37
        line(x,y,398,221,'#51a986',6);round(x-32,y+36,30,10,'#418767',.49)
        floret(x,y,32,[i%2?orange:red,shell,gold])
      }
   })
   cell('river',1024,768,512,256,(w,h)=>{
      frame(w,h,shell,ink)
      c.save();c.beginPath();c.rect(24,24,464,208);c.clip()
      fill(24,24,464,208,'#98cac2')
      path([[0,93],[86,43],[213,121],[301,49],[414,108],[495,39],[512,111],[512,177],[0,177]],jade)
      for(let k=0;k<7;k++){
        const x=k*75,y=68+sin(k*4)*19+r()*20
        fill(x,y,79,86,shell)
        for(let j=0;j<4;j++){
          const a=x+j*17+7
          fill(a,y+12,12,20,j%2?blue:sepia)
          fill(a,y+48,12,35,ink)
        }
        fill(x-3,y+35,83,9,sepia)
        for(let j=0;j<15;j++)fill(x+5*j,y+23,2,14,sepia)
        path([[x-8,y+4],[x+14,y-15],[x+56,y-17],[x+84,y+4]],k%2?red:orange)
        for(let z=0;z<8;z++){
          round(x+r()*80,182,14,20,'#397562')
          round(x+r()*80,197,14,6,jade)
        }
      }
      fill(0,199,512,41,blue)
      for(let j=0;j<160;j++)fill(r()*512,201+r()*32,r()*30,1+r()*2,j%3?jade:shell)
      c.restore()
   })
   // A second set faces into the light from the courtyard. The lake and
   // high páramo, the paja toquilla weave and roses from the flower stalls.
   cell('lagoon',0,1024,512,256,(w,h)=>{
      frame(w,h,shell,ink)
      c.save();c.beginPath();c.rect(24,24,464,208);c.clip()
      fill(24,24,464,208,'#d7e5d4')
      round(347,69,42,42,gold)
      for(let i=0;i<2;i++){
         const line=[]
         for(let j=0;j<52;j++){
           const t=j/52
           const y=(i?106:90)+11*sin(t*13)+17*sin(t*8+i*4)+21*sin(t*21+i*4)
           line.push([j*10,y+r()*12])
         }
         path([...line,[510,237],[0,237]],i?blue:'#67a1a4')
      }
      path([[0,83],[63,55],[79,72],[122,83],[173,139],[369,148],[485,101],[540,84],[520,244],[0,244]],ink)
      fill(23,145,466,98,jade)
      for(let i=0;i<170;i++){
        const x=24+r()*464,y=145+r()*86
        fill(x,y,4+r()*28,1+r()*2,Math.abs(x-333)<r()*(y-135)?gold:i%3?blue:'#8ad0bd')
      }
      path([[0,145],[224,166],[179,176],[278,199],[103,211],[0,217]],ink)
      path([[0,168],[143,176],[143,191],[281,217],[347,231],[0,231]],'#527059')
      for(let k=0;k<33;k++){
        const x=r()*274,y=176+x*.189+r()*54
        for(let j=-3;j<=3;j++)path([[x,y],[x+6*j,y-16-r()*18],[x+5,y]],j%2?gold:'#bc884b')
      }
      // One bird soaring over the lake, followed by a more distant pair.
      for(const [x,y,s] of [[234,59,1],[162,73,.5],[129,54,.34]]){
        c.save();c.translate(x,y);c.scale(s,s)
        path([[-59,-13],[-29,-9],[3,4],[31,-7],[61,-9],[42,-4],[14,8],[1,16],[-7,8],[-38,-4]],ink)
        round(-2,3,5,5,ink);c.restore()
      }
      c.restore()
   })
   cell('weave',512,1024,512,256,(w,h)=>{
      frame(w,h,ink,gold)
      c.save();c.beginPath();c.rect(24,24,464,208);c.clip()
      for(let j=0;j<8;j++){
        const y=27+j*29
        for(let i=0;i<15;i++){
          const x=32*i+25
          const a=j%2?jade:blue,b=j%2?orange:gold
          star(x,y+13,4,14,8,a)
          star(x,y+13,4,8,4,b)
          line(x+9,y+14,x+23,y+14,b,1)
          line(x+10,y,x+22,y,b,2)
        }
      }
      c.translate(252,150);c.rotate(-.09)
      round(0,11,163,47,'#142d3b')
      round(0,2,162,47,'#ae783d')
      round(0,0,162,45,shell)
      for(let j=0;j<12;j++){
         c.beginPath();c.ellipse(0,0,157-6*j,43-j*1.7,0,0,tau)
         c.lineWidth=1.3;c.strokeStyle='#c18b52';c.stroke()
      }
      for(let j=0;j<128;j++){
         const t=j*tau/128
         line(cos(t)*157,sin(t)*43,cos(t)*74,sin(t)*21,gold,1.15)
      }
      c.beginPath()
      c.moveTo(-84,-4);c.lineTo(-73,-75)
      c.quadraticCurveTo(-68,-105,-35,-99);c.quadraticCurveTo(-9,-93,24,-104)
      c.quadraticCurveTo(61,-113,69,-82);c.lineTo(83,-4)
      c.quadraticCurveTo(0,35,-84,-4);c.closePath()
      c.fillStyle=shell;c.fill()
      c.save();c.clip()
      for(let j=-4;j<=48;j++){
         for(let k=-2;k<=21;k++){
           const x=j*4-90,y=k*6-97-x*x*.002
           line(x,y,x+2.7,y+(j%2?3:-3),'#ce9c66',1)
         }
      }
      path([[-87,-11],[-66,-87],[-34,-61],[-47,-27],[-60,-7]],'#d5a365')
      path([[-54,-86],[-16,-74],[45,-89],[-12,-90]],'#b57650')
      c.beginPath();c.moveTo(-90,-36);c.quadraticCurveTo(-14,-3,94,-39)
      c.lineTo(92,14);c.quadraticCurveTo(-4,44,-92,10);c.fillStyle=ink;c.fill()
      c.restore()
      path([[14,-13],[67,-27],[71,-3],[34,-2]],blue)
      fill(33,-18,12,18,ink)
      c.restore()
   })
   cell('roses',1024,1024,512,256,(w,h)=>{
      frame(w,h,red,gold)
      c.save();c.beginPath();c.rect(24,24,464,208);c.clip()
      for(let i=0;i<34;i++){
         const x=25+r()*465,y=25+r()*192
         const a=Math.atan2(y-128,x-256)
         line(256,128,x,y,ink,5)
         round(x,y,19+r()*25,7+r()*10,i%2?jade:ink,a)
         line(x-28*cos(a),y-28*sin(a),x+28*cos(a),y+28*sin(a),i%2?ink:gold,2)
      }
      for(const [x,y,s] of [[81,91,.72],[126,161,.92],[178,82,1.04],[402,155,1.09],[436,68,.63],[268,125,1.52],[351,83,.59]]){
        c.save();c.translate(x,y);c.scale(s,s)
        for(let j=0;j<6;j++)round(33*cos(j*PI/3),33*sin(j*PI/3),26,12,j%2?ink:jade,j*PI/3)
        round(0,0,44,44,'#862a35')
        for(let j=0;j<21;j++){
          const a=j*2.42,b=41-j*1.85
          c.save();c.rotate(a)
          round(b*.76,0,8+b*.18,b*.71,j%3?orange:'#d64539')
          round(b*.6,2,5+b*.18,b*.67,j%2?red:'#912632')
          line(b*.86,-b*.53,b*1.08,-b*.22,gold,2)
          c.restore()
        }
        round(1,0,5,5,shell)
        c.restore()
      }
      c.restore()
   })
   grain(c,w,h,r,16)
 })
 return {cells,texture}
}
