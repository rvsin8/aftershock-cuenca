// Local surface art for the cathedral. The relief panels, doors, tracery and
// perforated railings share an atlas so their high-frequency detail survives
// the distant opening shot without thousands of tiny meshes.
import * as T from 'three'
const pi=Math.PI,tau=2*pi
function canvas(w,h,paint){
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  const c=cv.getContext('2d')
  let seed=1356653
  function random(){return (seed=seed*16807%2147483647)/2147483647}
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const circle=(x,y,r,fill,line,width=1)=>{
    c.beginPath();c.arc(x,y,r,0,tau)
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
  }
  function grain(strength){
    const img=c.getImageData(0,0,w,h),a=img.data
    for(let i=0;i<a.length;i+=4){
      const n=(random()+random()-1)*strength
      a[i]+=n;a[i+1]+=n;a[i+2]+=n
    }
    c.putImageData(img,0,0)
  }
  paint(c,random,rect,circle,grain)
  const m=new T.CanvasTexture(cv)
  m.colorSpace=T.SRGBColorSpace
  m.wrapS=m.wrapT=T.RepeatWrapping
  m.anisotropy=4
  return m
}
export function clay(){
  // Fired brick in running bond with variation in the joints, lime bloom,
  // damp patches beneath old coping, and iron streaks.
  return canvas(1024,1024,(c,r,rect,circle,grain)=>{
    rect(0,0,1024,1024,'#997c69')
    for(let j=0;j<96;j++){
      let x=(j%2?-19.69:0),y=1024*j/96
      for(let i=0;i<27;i++){
        const w=1024/26,h=10.66,f=(r()+r()+r()-1.5),v=54+f*9+r()*6
        const tint=11+16*r()
        let k=.45+.8*r()
        rect(x,y,w-.69,h-.625,'hsl('+tint+','+Math.round(22+r()*14)+'%,'+v+'%)')
        rect(x,y,w-.4,.65,'#ffeacd92')
        rect(x+.17,y+.6,.79,h-k-1,'#fff4da38')
        rect(x+.27,y+h-k,w-.48,k,'#542f258a')
        rect(x+w-k,y+1,k,h-1,'#462d213d')
        if(r()<.34)rect(x+r()*9,y+8,w*(.08+r()*.64),1.8,'#4c322461')
        if(r()<.08)rect(x,y,w,h,'#efd9bc36')
        x+=w
      }
    }
    for(let i=0;i<470;i++){
      const x=1024*r(),y=1024*r(),w=18+90*r(),h=w*(.58+r()*.5)
      c.save();c.translate(x,y);c.scale(w,h)
      const g=c.createRadialGradient(0,0,.03,0,0,1)
      g.addColorStop(0,i%4===0?'#51393042':i%2?'#ffefd921':'#73393323')
      g.addColorStop(1,'#84594900')
      rect(-1,-1,2,2,g)
      c.restore()
    }
    for(let i=0;i<2300;i++){
      let x=1024*r(),y=1024*r(),h=8+r()**3*110
      rect(x,y,1.22+r()*7,h,i%2?'#ffeeeb15':'#46251518')
    }
    for(let i=0;i<420;i++){
      const x=r()*1024,y=r()*1024,h=16+r()**4*134
      c.beginPath();c.moveTo(x,y)
      for(let j=1;j<8;j++)c.lineTo(x+r()*2-1,y+j*h/8)
      c.strokeStyle=i%3?'#340e101e':'#fae4bd1f';c.lineWidth=.62+r()*3;c.stroke()
    }
    grain(31)
  })
}
export function stone(){
  // Worn stucco, ashlar, pale cornices and veined rose-alabaster extrados.
  return canvas(512,512,(c,r,rect,circle,grain)=>{
    rect(0,0,512,512,'#f5f3ed')
    for(let i=0;i<240;i++){
      let x=r()*512,y=r()*512,a=8+r()*54
      const g=c.createRadialGradient(x,y,.13,x,y,a)
      g.addColorStop(0,i%2?'#ffffffcc':'#735c5125');g.addColorStop(1,'#d6beb100')
      circle(x,y,a,g)
    }
    for(let i=0;i<85;i++){
      let x=r()*512,y=r()*512
      const f=.5-r()
      c.beginPath();c.moveTo(x,y)
      for(let k=0;k<19;k++){x+=r()*10-5+f*8;y+=8*r();c.lineTo(x,y)}
      c.strokeStyle=i%3?'#6e412a18':'#fffefebd';c.lineWidth=.3+r()*1.66;c.stroke()
    }
    // Mineral deposits along irregular veins. Draw branches at two scales
    // so small mottling and larger stains survive different viewing distances.
    for(let i=0;i<110;i++){
      let x=r()*512,y=r()*512
      const swing=(r()-.5)*9
      for(let k=0;k<21;k++){
        const x1=x+swing+r()*8-4,y1=y+r()*9
        c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1)
        c.strokeStyle=i%3?'#642e2417':'#ffffffa3';c.lineWidth=.4+r()*2;c.stroke()
        const w=2+r()*5
        circle(x+r()*3,y,w,i%2?'#784c3913':'#fffcf426')
        x=x1;y=y1
      }
    }
    grain(32)
  })
}
export function glaze(){
  // The lower spring of each panel is broadly tiled. The joints taper as
  // they approach the lantern. One blue stripe per bay with cobalt edges.
  return canvas(384,1024,(c,r,rect,circle,grain)=>{
    rect(0,0,384,1024,'#768da1')
    for(let y=0;y<128;y++){
      for(let x=0;x<48;x++){
        const stripe=x<4||x>43,edge=x===4||x===43
        const base=edge?34:stripe?51:83
        const l=base+(r()+r()-1)*(stripe?9:8)-3*Math.cos(y*.18)
        rect(x*8,y*8,7.55,7.57,'hsl('+(stripe?224:206)+','+(stripe?73:edge?39:37)+'%,'+l+'%)')
        rect(x*8+.3,y*8+.1,7,.66,'#ffffff56')
        rect(x*8,y*8+6.9,7,.73,'#11234857')
        if(r()<.003)rect(x*8,y*8,8,8,'#17203067')
      }
      if(y%17===0)rect(0,y*8,384,1.84,'#3639414b')
    }
    for(let i=0;i<124;i++)rect(r()*384,r()*1024,r()*6+1,r()*198,i%3?'#12234a12':'#fffdef24')
    for(let i=0;i<91;i++){
      const x=r()*384,y=r()*1024,h=r()*175
      const g=c.createLinearGradient(x,y,x,y+h)
      g.addColorStop(0,'#000e1f00');g.addColorStop(.65,'#000c2433');g.addColorStop(1,'#273c5f00')
      rect(x,y,.3+2*r(),h,g)
    }
    grain(13)
  })
}

export const atlasRects={
 rose:[0,0,512,512], panel:[0,512,256,512], rail:[256,512,256,128],
 quatrefoil:[256,640,256,256], frieze:[256,896,256,128],
 door:[512,0,512,1024], lancet:[1024,0,256,512], arch:[1280,0,256,512],
 medallion:[1536,0,256,256], spandrel:[1792,0,256,256],
 nave:[1536,256,512,256], oculus:[1024,512,256,256],
 lancets:[1280,512,512,512], baluster:[1024,768,256,256],
 niche:[1792,512,256,512]
}
export function tracery(){
 return canvas(2048,1024,(c,r,rect,dot,grain)=>{
  const cream='#e7d9bf',deco='#bfa28a',bronze='#654522',old='#906d50',gold='#deae65',dark='#161b25'
  function motif(id,fn){
    const [x,y,w,h]=atlasRects[id]
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn(w,h);c.restore()
  }
  function radial(n,x,y,fn){
    c.save();c.translate(x,y)
    for(let i=0;i<n;i++){fn(i);c.rotate(tau/n)}
    c.restore()
  }
  function aperture(x,y,w,h,col,edge,t){
    c.beginPath();c.moveTo(x,y+h)
    c.arc(x+w/2,y+w/2,w/2,pi,tau)
    c.lineTo(x+w,y+h);c.closePath()
    if(col){c.fillStyle=col;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=t;c.stroke()}
  }
  function poly(pts,col,l,t=1,closed=true){
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    if(closed)c.closePath()
    if(col){c.fillStyle=col;c.fill()}
    if(l){c.lineWidth=t;c.strokeStyle=l;c.stroke()}
  }
  function carved(x,y,r,petals,light=cream,mid=deco,shadow=old){
    c.save();c.translate(x,y);c.scale(r/100,r/100)
    dot(0,0,98,shadow,mid,3)
    dot(0,0,88,'#43332b',light,6)
    radial(petals,0,0,()=>{
      c.beginPath();c.ellipse(0,-50,108/petals,34,0,0,tau)
      c.strokeStyle=light;c.lineWidth=4;c.stroke();c.fillStyle=mid;c.fill()
      c.beginPath();c.ellipse(1,-51,54/petals,27,0,0,tau);c.fillStyle=shadow;c.fill()
      dot(-2,-62,28/petals,light)
    })
    dot(0,0,23,mid,shadow,5);dot(-3,-3,12,light)
    c.restore()
  }
  motif('rose',()=>{
    c.translate(256,256)
    // Eight pairs of keyhole openings with a second concentric ring of oculi.
    dot(0,0,251,'#171918',old,4)
    dot(0,0,244,'#101619',cream,6)
    radial(16,0,0,i=>{
      c.save();c.rotate(pi/16)
      c.beginPath();c.moveTo(-9,-55);c.lineTo(-16,-106)
      c.arc(0,-126,24,2.4,tau+.74)
      c.lineTo(9,-55);c.closePath()
      c.fillStyle=i%2?'#17232c':'#261c21';c.fill()
      c.strokeStyle=cream;c.lineWidth=6.4;c.stroke()
      dot(0,-124,12, i%2?'#273f59':'#60382e','#0a1824',3)
      dot(0,-124,4,'#ac7349');c.restore()
      dot(0,-193,38,dark,cream,7)
      dot(0,-193,30,'#1e2c36','#12141c',2)
      radial(8,0,-193,()=>{
        dot(0,-19,6,i%2?'#524349':'#34455c','#0b1820',2)
      })
      dot(0,-193,8,'#483933','#100d16',3)
      dot(0,-151,6,cream)
      dot(0,-77,3,'#455370')
    })
    dot(0,0,59,'#1b2933',cream,7)
    radial(10,0,0,()=>dot(0,-39,10,'#624031','#112330',5))
    dot(0,0,26,'#803a2b','#29516a',7);dot(0,0,12,'#b5895e','#242019',3)
  })
  motif('panel',()=>{
    // Octagonal quatrefoil relief repeated down the brick pilasters.
    for(const [i,col] of [[0,'#674435'],[5,'#c78d68'],[12,'#a26f5c'],[17,'#6d493a']]){
      const w=256-2*i
      c.beginPath();c.roundRect(i,20+i,w,472-2*i,Math.min(109,w/2))
      c.strokeStyle=col;c.lineWidth=9;c.stroke()
    }
    for(const y of [17,495]){
      const s=y===17?-1:1
      for(let j=0;j<9;j++){
        const a=j*pi/8
        poly([[128-89*Math.cos(a),y-s*112+s*89*Math.sin(a)],[128-109*Math.cos(a),y-s*112+s*109*Math.sin(a)]],null,'#674331',1,false)
      }
    }
  })
  motif('quatrefoil',()=>{
    dot(128,128,122,'#ac765e','#764635',8)
    dot(128,128,111,'#926150','#dda47e',6)
    dot(128,128,92,'#85543f','#6c3e30',5)
    carved(128,128,71,8,'#ddb193','#be886a','#914f3d')
  })
  motif('rail',()=>{
    for(let k=-1;k<3;k++){
      const x=k*128
      for(let i of [21,14,10]){
        poly([[x,4],[x+64,64],[x,124],[x-64,64]],null,i===21?'#553930':i===14?'#b68e71':'#edd4af',i)
      }
    }
    rect(0,1,256,9,cream);rect(0,117,256,10,cream)
  })
  motif('baluster',()=>{
    for(let i=0;i<6;i++){
      const x=(i+.5)*256/6
      poly([[x-15,2],[x-8,37],[x-12,64],[x-7,120],[x-15,174],[x-10,220],[x-17,254],[x+17,254],[x+10,220],[x+15,174],[x+7,120],[x+12,64],[x+8,37],[x+15,2]],cream,'#b69b80',2)
    }
  })
  motif('frieze',()=>{
    for(let i=0;i<3;i++)carved((i+.5)*256/3,64,i===1?58:42,8)
    for(let i=0;i<2;i++)for(let j of [19,109])carved((i+1)*85,j,17,5)
  })
  motif('door',()=>{
    aperture(4,7,504,1010,'#16171c','#61432d',7)
    c.save();c.clip()
    // Twisted rope moulding and black volutes over blue-green enamel.
    const ground=c.createLinearGradient(0,15,0,1020),cast='#151517',patina='#776556'
    ground.addColorStop(0,'#7893a3');ground.addColorStop(.32,'#337286')
    ground.addColorStop(.69,'#0f4858');ground.addColorStop(1,'#102e33')
    aperture(17,19,478,1004,ground,cast,9)
    function scroll(x,y,u){
      for(let a of [1,.718,.472])dot(x,y,u*a,null,cast,a===1?6:4)
      for(let i of [-1,1])for(let j of [-1,1])dot(x+u*.713*i,y+u*.728*j,4,gold,cast,3)
    }
    for(let l=0;l<6;l++){
      scroll(256,329+l*119,58)
      scroll(256,392+l*119,50)
      for(let j of [0,1])for(let k of [-1,1]){
        const x=j*248+132,y=l*132+336
        poly([[x,y-60],[x+96,y],[x,y+60],[x-96,y]],null,cast,6)
        scroll(x+k*67,y+33,31)
        scroll(x+k*36,y+59,24)
      }
    }
    // Small low relief narrative scenes, each with a different grouping
    // of figures, turned heads and draped robes inside a cast bronze frame.
    function plaque(x,y,w,h,index){
      c.save();c.translate(x,y);c.scale(w/134,h/88)
      rect(-70,-45,140,94,cast)
      rect(-67,-43,134,86,'#5c412c')
      rect(-65,-42,130,82,'#966f48')
      rect(-62,-39,124,76,'#332820')
      c.save();c.beginPath();c.rect(-62,-39,124,76);c.clip()
      for(let i=0;i<208;i++){
        const x=r()*124-62,y=r()*78-39
        rect(x,y,2+r()*10,1+r()*5,r()<.5?'#a8866043':'#c2a06d57')
      }
      if(index%5===4){
        c.scale(1.4,.81)
        radial(14,0,0,()=>{
          poly([[0,-6],[-5,-20],[0,-43],[6,-17]],'#604c36',gold,2)
        })
        dot(0,0,13,bronze,gold,3);dot(-2,-2,7,cream)
      }else{
        for(let i=-2;i<=2;i++){
          const x=i*24+(r()-.5)*8,y=(-30+r()*23)+(i%2)*6,k=r()>.5?-1:1
          c.save();c.translate(x,y)
          if((index%2===0)&&i===0)dot(0,0,14,null,'#ebce96',2)
          dot(0,0,8,patina,'#392b22',3);dot(-2,-4,4,'#e8c595')
          poly([[-8,7],[-11,22],[-9,30],[-15,58],[17,51],[7,29],[10,18],[7,7]],'#7d6145',cast,2)
          for(let q of [-1,0,1])poly([[4*q,14],[5*q-2,23],[q*9,51]],null,q===1?'#aa885c':'#e4b782',2.7,false)
          const a=[[k*-8,13],[k*-16,19],[k*-25,7+r()*12]]
          poly(a,null,'#463b2c',8,false);poly(a,null,'#ecce99',4,false)
          poly([[k*7,9],[k*9,20],[k*3,25]],null,gold,4,false)
          c.restore()
        }
      }
      c.restore();rect(-67,-43,133,2,'#d1ae75');rect(-64,-38,2,78,'#dcbb86')
      c.restore()
    }
    for(let j=0;j<2;j++){
      const x=j*264+124
      for(let i of [-1,1]){
        rect(x+76*i-3,294,6,731,cast)
        rect(x+76*i,294,1,731,old)
      }
      for(let k=0;k<5;k++){
        const y=391+138*k
        plaque(x,y,134,k===4?73:91,j*5+k)
        carved(j?475:37,y,18,8,gold,patina,bronze)
        if(k!==4)carved(x,y+69,15,7,gold,patina,bronze)
      }
    }
    rect(0,220,512,86,'#496875')
    for(let i=-1;i<=5;i++)scroll(55+99*i,264,46)
    for(const h of [214,258,299,1009])rect(0,h,512,10,cast)
    radial(14,256,250,i=>{
      if(i>3&&i<11)return
      carved(0,-206,17,8,gold,patina,bronze)
      rect(-2,-188,4,175,cast)
      const xo=(i%2?1:-1)
      for(let j=0;j<2;j++){
        c.save();c.translate(-19+j*35,-122-j*19)
        dot(0,0,11,patina,cast,4);dot(-3,-3,5,'#deb783')
        poly([[-8,9],[-18,58],[13,69],[10,12]],'#815e43','#cfab78',3)
        poly([[-7,11],[xo*19,26],[xo*29,17]],null,'#e2c194',6,false)
        c.restore()
      }
    })
    rect(245,151,22,873,cast);rect(185,151,142,11,cast)
    rect(250,303,12,707,bronze)
    for(let y=305;y<1015;y+=6)poly([[250,y],[256,y-3],[262,y-5]],null,'#e3b879',2.5,false)
    c.restore()
  })
  motif('lancet',()=>{
    aperture(2,3,252,505,'#170f14','#744e3b',6);c.save();c.clip()
    for(let i=-1;i<7;i++)for(let j=-1;j<10;j++){
      const x=i*44+22,y=j*60+40
      poly([[x,y-28],[x+21,y],[x,y+28],[x-21,y]],i%2?'#1c2a35':'#292731','#53616a',1.5)
      dot(x,y,8,(i+j)%2?'#422824':'#1e3545','#0b131a',3)
      dot(x,y+29,9,'#302725','#0e1620',3)
    }
    for(let i=0;i<3;i++)rect(38+i*87,0,5,512,'#0f161a')
    for(let i=0;i<5;i++)rect(0,i*103+82,256,5,'#191517')
    c.restore()
    aperture(7,8,242,489,null,'#151416',12)
  })
  for(const k of ['arch','niche']){
    motif(k,()=>{
      for(const [d,color] of [[4,'#755940'],[9,'#eadabe'],[15,'#978374'],[24,'#f1e6c7'],[30,'#b7a088'],[37,'#684f3b'],[44,'#171819']]){
        aperture(d,d,256-2*d,512-d-6,color)
      }
      if(k==='niche'){
        rect(45,225,166,5,'#473b2c');rect(45,355,166,9,'#473b2c')
      }
    })
  }
  motif('medallion',()=>carved(128,128,122,8))
  motif('spandrel',()=>{
    poly([[248,8],[248,237],[228,191],[160,106],[83,45],[17,8]],'#864e3c','#ebcba7',7)
    carved(187,67,50,8)
    for(let i=0;i<4;i++){
      carved(140-19*i,27,16-i*2.5,5)
      carved(227,113+19*i,16-i*2.5,5)
    }
  })
  // Faint, recessed glimpse of the nave beyond the open entrance.
  motif('nave',()=>{
    rect(0,0,512,256,'#16151b')
    for(let j=4;j>=0;j--){
      const d=(j*.183+1),w=559/d,x=(512-w)/2,y=-.189*w+108
      aperture(x-31,y,w+62,205-y,'#29242a')
      aperture(x+3,y+5,w-6,205-y,'#17161b')
    }
    poly([[0,256],[165,181],[347,181],[512,256]],'#53433e')
    for(let j=0;j<9;j++){
      const d=j/8
      poly([[0,181+d*d*75],[512,181+d*d*75]],null,'#31292a',2,false)
    }
    for(let s of [-1,1])for(let j=0;j<9;j++){
      const d=1/(1+j*.32),x=256+s*231*d
      rect(x-16*d,45*d,28*d,172*d,'#2f2524')
      rect(x-9*d,45*d,13*d,172*d,'#7e6041')
      rect(x-20*d,54*d,39*d,3*d,'#bc985a')
      rect(x-30*d,191+20*d,60*d,17*d,'#3a271e')
      dot(x,115*d+32,7*d,'#dab367')
    }
    for(let j=-2;j<3;j++){
      aperture(246+j*28,134+5*(j*j),20,50,'#84532b')
      aperture(250+j*28,138+5*(j*j),12,44,'#dcac5a')
    }
    rect(202,171,106,17,'#c09d79')
    rect(205,175,100,13,'#644126')

  })
  motif('oculus',()=>{
    dot(128,128,124,'#9e846c',cream,4);dot(128,128,111,cream)
    dot(128,128,101,'#493527');dot(128,128,92,'#171b1c')
    radial(10,128,128,i=>dot(0,-64,16,i%2?'#202023':'#17262f','#0a0f12',3))
  })
  motif('lancets',()=>{
    for(let i=-1;i<=1;i++){
      const x=256+i*153,y=i?138:12,h=485-y
      for(let j of [0,7,18,26]){
        aperture(x-75+j,y+j,150-2*j,h-j,['#69473a','#aa785c','#80533d','#181414'][[0,7,18,26].indexOf(j)])
      }
      for(let j=y+104;j<461;j+=77){
        dot(x,j,28,'#1a1d24','#312825',3)
        dot(x,j,9,'#392c27')
      }
    }
    rect(16,485,480,11,'#94694d');rect(16,496,480,9,'#563329')
  })
  grain(11)
 })
}
