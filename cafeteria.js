import * as T from 'three'
import {sculpt,shadowStamp,tau} from './closeup.js'

// Breakfast in the cloister. Coordinates below are metres measured from
// the top of the table. +Z faces the diner, with the fountain behind it.
const {sin,cos,PI}=Math
const centre=[-54.63,41.14,.918]
const floor=.149-centre[2], radius=.382
const cup=[.09,.045], bread=[-.112,.002], linen=[.228,.017,.145]
const card=[-.021,.193,-.217],vase=[-.062,-.161],bowl=[.18,-.137]
// Distance along the handle, height above the cloth support, half width.
const spoonStem=[
  [-.03,.0119,.0034],[-.026,.01225,.0036],[-.021,.01212,.0026],
  [-.008,.0111,.0022],[.024,.0097,.0033],[.038,.00825,.0045],
  [.047,.00752,.0068],[.053,.00742,.0081],[.058,.00703,.0083],
  [.062,.00688,.0071],[.065,.00675,.0046],[.0664,.0068,.001]
]
const white=0xfaf5e9, blue=0x163a71, ochre=0xeeb259
const tint=(co,a)=>new T.Color(co).multiplyScalar(a)
const {smoothstep}=T.MathUtils
function brush(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

function texture(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function ink(c){
  function fill(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function dot(col,x,y,r,b=r,a=0){
    c.beginPath();c.ellipse(x,y,r,b,a,0,tau);c.fillStyle=col;c.fill()
  }
  function line(col,w,points){
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  function path(col,p,width=0){
    const shape=new Path2D(p)
    if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke(shape)}
    else{c.fillStyle=col;c.fill(shape)}
  }
  function pool(x,y,a,b,opacity,angle=0){
    c.save()
    c.translate(x,y);c.rotate(angle);c.scale(a,b)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'rgba(22,10,8,'+opacity+')')
    g.addColorStop(.61,'rgba(22,10,8,'+opacity*.78+')')
    g.addColorStop(.82,'rgba(27,9,7,'+opacity*.34+')')
    g.addColorStop(1,'rgba(27,9,7,0)')
    fill(g,-1,-1,2,2);c.restore()
  }
  function grain(random,strength){
    const {width:w,height:h}=c.canvas
    const image=c.getImageData(0,0,w,h)
    const p=image.data
    for(let i=0;i<p.length;i+=4){
      const v=(random()-.5)*strength
      p[i]+=v;p[i+1]+=v;p[i+2]+=v
    }
    c.putImageData(image,0,0)
  }
  c.lineCap='round';c.lineJoin='round'
  return {fill,dot,line,path,pool,grain}
}

// Botanical underglaze shared by the cup, dishes and little flower vase.
// The bird, fuchsia and scallops are drawn at atlas resolution so the same
// brush marks hold together in both the patio view and a macro inspection.
function pottery(){
  return texture(1536,1152,c=>{
    const {fill,line,dot,path,pool,grain}=ink(c),random=brush(673)
    const cobalt='#123773',jade='#147878',green='#376f4f',red='#b32b36'
    const sky='#42749c',iris='#253e80',honey='#e3a02c',clay='#fff7df'
    const ring=(col,r,w)=>{
      c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke()
    }
    function leaf(x,y,a,s,col){
      c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
      path(col,'M0 0Q8 -16 34 -4Q13 10 0 0')
      path('#ffffdb87','M1 0Q16 -5 30 -4',1.36)
      c.restore()
    }
    function rosette(x,y,s,col){
      c.save();c.translate(x,y);c.scale(s,s)
      const m=random()*.17
      for(let k=0;k<7;k++){
        const a=tau*k/7+m
        dot(col,cos(a)*16,sin(a)*16,13+2*random(),6.9,a)
        dot('#fff7c088',cos(a)*18,sin(a)*18,7,1.22,a+.1)
      }
      dot(honey,0,0,10);dot(red,0,0,6);dot(clay,-2,-2,2.4)
      c.restore()
    }
    function fuchsia(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s)
      path(green,'M0 -43Q-6 -19 4 1',4)
      path('#963052','M-7 5C-14 13 -18 39 0 48C22 43 19 29 7 6Z')
      path('#d65771','M-4 9Q-11 40 2 44Q10 36 5 8Z')
      path('#981f30','M-1 -8Q14 -4 16 15L35 36Q14 33 4 15L0 39L-6 16Q-16 32 -34 28L-15 10Q-9 -9 -1 -8')
      path('#df4932','M-2 -6Q-5 16 -20 22Q-10 -2 -2 -6')
      for(let i=-1;i<=1;i++){
        line(red,2.1,[[i*3,37],[i*5,63-i*i*6]])
        dot(honey,i*5,63-i*i*6,3)
      }
      c.restore()
    }
    fill(clay,0,0,1536,1152)
    // Fine cobalt double lines, a honey-coloured lustre and a narrow frieze.
    fill(cobalt,0,0,1536,12);fill(jade,0,17,1536,5)
    fill(cobalt,0,54,1536,4);fill(honey,0,64,1536,3)
    fill(cobalt,0,329,1536,6);fill(honey,0,343,1536,6)
    fill(iris,0,356,1536,28)
    for(let i=0;i<64;i++){
      const x=24*i
      dot(i%2?jade:honey,x+12,38,8,4.5,i%2?-.69:.69)
      dot('#d1e3d9',x+8,369,4.5)
    }
    for(const x of [0,335,1212,1536]){
      c.save();c.translate(x,199)
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1)
        path(jade,'M34 14C80 94 222 63 170 -39C146 -86 83 -72 86 -31C89 -5 128 -6 119 -31',4.2)
        path(cobalt,'M61 46Q105 82 163 76',3)
        leaf(51,32,-1.38,1.33,green)
        leaf(84,51,.96,1.37,cobalt)
        leaf(128,49,-1.34,1.25,sky)
        leaf(143,-57,-.66,1.02,green)
        rosette(109,-30,.43,red)
        dot(honey,179,63,6)
        c.restore()
      }
      rosette(0,0,1.84,cobalt)
      leaf(-9,-57,-2.12,1.3,jade);leaf(5,-58,-.74,1.32,iris)
      rosette(-12,82,.54,red)
      c.restore()
    }
    c.save();c.translate(760,196)
    // A long-billed hummingbird flying into two hanging blossoms.
    path(green,'M221 -111Q156 -82 95 -80Q52 -80 24 -115',4)
    leaf(133,-86,-.25,1.6,jade);leaf(183,-94,.89,1.47,green)
    leaf(91,-83,-2.57,1.44,green)
    fuchsia(88,-44,.93);fuchsia(153,-12,1.25)
    path(cobalt,'M-37 29Q-100 65 -170 71Q-114 93 -54 62L-134 111Q-56 107 -21 45')
    path(sky,'M-50 48Q-104 70 -135 73Q-84 77 -50 48')
    path(jade,'M-61 36Q-20 1 -35 -35Q-55 -73 -80 -83L-70 -29L-98 -69Q-115 -13 -61 36')
    path(cobalt,'M-40 28Q-92 -121 -192 -101Q-157 -69 -155 -61Q-173 -64 -179 -62Q-124 -11 -98 2Q-117 2 -119 9Q-75 26 -40 28')
    for(let i=0;i<7;i++){
      const x=-171+10*i,y=-94+15*i
      line(i%2?'#8eb8ca':'#fff3be',3,[[x,y],[-98+i*4,-40+i*7],[-58+i,10+i*2]])
    }
    path(jade,'M-76 45Q-38 16 -32 -8Q-23 -45 8 -36Q24 -32 35 -11C37 11 15 13 9 32Q-8 62 -76 45')
    path(cobalt,'M-76 45Q-49 28 -21 13Q-10 7 2 9Q-8 58 -76 45')
    path(red,'M29 -7Q16 25 -2 31Q-7 8 4 -5')
    path(honey,'M31 -8Q17 -2 4 -3L1 11Q14 12 31 -8')
    path('#1c2440','M24 -16L91 -17L26 -10')
    dot('#fff8df',6,-20,7.4);dot('#142337',8,-20,5.6);dot('#fffdf2',9,-21,1.7)
    for(let i=0;i<13;i++)dot('#f6d78c',-48+random()*31,28+random()*15,2)
    path(jade,'M-54 99Q15 72 79 87Q129 98 168 73',3)
    for(let i=0;i<5;i++)leaf(-13+i*34,86+7*sin(i),i%2?1.1:-1.1,.91,i%2?iris:jade)
    c.restore()
    // Each platter is painted in plan, independently from its turned profile.
    for(let k=0;k<2;k++){
      c.save();c.translate(384+k*768,768)
      const n=k?16:12
      for(const [r,w,col] of [[354,10,cobalt],[345,4,honey],[337,3,jade],[263,4,cobalt],
        [254,3,honey],[238,2,jade],[172,3,sky],[167,2,honey]])ring(col,r,w)
      for(let i=0;i<n;i++){
        c.save();c.rotate(i*tau/n)
        path(jade,'M-50 -276Q-9 -326 54 -278',3)
        leaf(-24,-295,-2.56,.98,cobalt)
        leaf(21,-290,-.44,1,jade)
        rosette(0,-303,.97,i%4===0?red:cobalt)
        dot(honey,-37,-275,5)
        dot(cobalt,0,-248,4)
        c.restore()
      }
      if(k){
        // Mirror the shape of the folded pastry onto the dish. A soft
        // crescent wraps the crimped edge rather than a generic circle.
        c.save();c.translate(10,31);c.rotate(-.173)
        c.fillStyle='#24100819'
        for(let i=0;i<24;i++){
          const f=(i/24)**1.38,w=181+f*80,h=151+f*63
          c.beginPath();c.ellipse(-f*17,-f*12,w,h,0,0,PI)
          c.lineTo(-w-f*17,-f*65);c.lineTo(w-f*17,-f*65);c.closePath();c.fill()
        }
        c.restore()
        pool(-37,-122,264,162,.58,.17)
        pool(-21,-101,225,137,.86,.135)
        pool(-21,-101,179,109,.98,.135)
      }else{
        pool(-37,-61,210,183,.54,.38)
        pool(0,0,149,147,.88)
        dot('#160a06b3',0,0,119)
        pool(171,-36,83,30,.28,-.17)
      }
      c.restore()
    }
    for(let i=0;i<3900;i++)dot('#7431112b',random()*1536,random()*1152,.4+random()*1.1)
    grain(random,9)
  })
}

// A simplified reflection probe for the cloister. The white arches, the
// striped parasol and the open sky read at different angles on glazed clay,
// polished copper and the meniscus of the coffee.
function arcade(){
  const t=texture(768,384,c=>{
    const {fill,dot,line}=ink(c)
    const sky=c.createLinearGradient(0,0,0,195)
    sky.addColorStop(0,'#6399cb');sky.addColorStop(.78,'#ffe9bf');sky.addColorStop(1,'#e1b589')
    fill(sky,0,0,768,384)
    fill('#633c25',0,181,768,206)
    fill('#ead9b7',0,87,768,125)
    for(let j=0;j<16;j++){
      const x=j*48+24
      fill('#733f23',x-24,81,48,8)
      fill('#221c1f',x-14,92,28,36)
      dot('#221c1f',x,95,14,6)
      fill('#553125',x-10,94,17,35)
      fill('#f8dfb1',x+2,111,3,15)
      fill('#ffffff',x-20,89,3,46)
      fill('#a46945',x-24,129,48,4)
      fill('#261e1c',x-16,159,32,51)
      dot('#261e1c',x,159,16,20)
      fill('#5a3e35',x-11,175,22,29)
      fill('#dc9251',x-6,186,13,11)
      fill('#72594d',x-6,115,12,16)
      fill('#fff9e0',x-20,161,4,50)
    }
    for(let i=0;i<9;i++){
      const x=i*93-15
      dot('#354620',x,187,37,22)
      dot('#586943',x+13,159,18,33)
    }
    fill('#18120e',0,229,768,44)
    for(let i=0;i<6;i++)dot(i%2?'#221819':'#ffecbc',i*151,266,67,41)
    for(let i=0;i<6;i++){
      const x=132+i*84
      c.beginPath();c.moveTo(389,2);c.lineTo(x,69);c.lineTo(x+84,69);c.closePath()
      c.fillStyle=i%2?'#cf8e52':'#fff5ca';c.fill()
    }
    line('#f8a44b',4,[[106,75],[627,75]])
    for(const x of [67,208,270,468,658])fill('#ffffff',x,76,4,93)
    dot('#fff9cd',161,81,28)
  })
  t.wrapS=T.RepeatWrapping
  return t
}
function lustre(material,map,kind){
  const term={
    metal:'outgoingLight=outgoingLight*.12+diffuseColor.rgb*(.064+probe*1.12)+probe*vec3(.29,.154,.082)+star*vec3(.9,.65,.41)+glint*vec3(.53,.43,.31);',
    glaze:'outgoingLight+=probe*(.058+.27*edge)+star*.59+glint*vec3(.31,.31,.29);',
    liquid:'outgoingLight=outgoingLight*.93+probe*(.027+.17*edge)+star*.53+glint*.067;'
  }[kind]
  material.customProgramCacheKey=()=>'patio-'+kind
  material.onBeforeCompile=s=>{
    s.uniforms.patioLight={value:map}
    s.fragmentShader='uniform sampler2D patioLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec2 pos=vec2(.5+atan(ray.z,ray.x)*.15915494,.5+asin(clamp(ray.y,-1.,1.))*.31830989);
      vec3 probe=texture2D(patioLight,pos).rgb;
      float edge=pow(clamp(1.-dot(normal,eye),0.,1.),3.);
      float star=pow(max(0.,dot(ray,normalize(vec3(-.83,1.04,.41)))),380.);
      float glint=smoothstep(.69,1.,min(probe.b,min(probe.g,probe.r)));
      ${term}
      #include <opaque_fragment>`)
  }
  return material
}

function walnut(){
  return texture(1024,1024,c=>{
    const {fill,dot,line,grain,pool}=ink(c),random=brush(65023)
    const knot=[[150,309],[846,489],[417,845],[611,111],[340,566]]
    fill('#98552e',0,0,1024,1024)
    for(let j=0;j<8;j++){
      c.save()
      c.beginPath();c.rect(0,j*128,1024,128);c.clip()
      fill(['#ac7652','#89502f','#9e6139','#8f5632','#ae6941','#955738','#965731','#a3623c'][j],0,j*128,1024,128)
      const phase=7*random(),angle=random()-.5
      for(let i=0;i<425;i++){
        const y=j*128+random()*214-42,x0=random()*1230-605
        const reach=42+random()**2*936
        c.beginPath()
        for(let x=x0;x<x0+reach;x+=13){
          let Y=y+3.5*sin(x*.012+y*.052+phase)+.9*random()+8*cos(x*.006+y*.031)
          Y+=angle*.06*(x-512)
          for(const [X,B] of knot){
            const a=(x-X)/72,b=(y-B)/13
            Y+=18*b*Math.exp(-a*a-.53*b*b)
          }
          c.lineTo(x,Y)
        }
        c.strokeStyle=random()>.5?'#ffbf7441':'#2b120731'
        c.lineWidth=.39+random()**4*3.1;c.stroke()
      }
      c.restore()
      fill('#3216059f',0,j*128,1024,1.6)
      fill('#ffd38763',0,j*128+1.7,1024,1.24)
    }
    for(const [x,y] of knot)for(let j=13;j>0;j--)
      dot(j%3===1?'#ffca7a21':'#3c120e34',x+j*.3,y,2*j,.58*j,.018*j)
    for(let i=0;i<530;i++){
      const x=random()*1024,y=random()*1024
      line('#ffe6bf37',random()*.85,[[x,y],[x+random()*38-10,y+random()*11-7]])
    }
    c.save();c.translate(512,512)
    const ring=(r,w,col)=>{
      c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=w;c.strokeStyle=col;c.stroke()
    }
    ring(458,43,'#542716')
    ring(458,34,'#6a3c20')
    for(let j=0;j<84;j++){
      c.rotate(tau/84)
      c.beginPath()
      for(const [x,y] of [[-16.4,458],[0,444],[16.4,458],[0,472]])c.lineTo(x,y)
      c.closePath()
      c.fillStyle=j%2?'#d3a161':'#b58147';c.fill()
      dot('#672610',0,458,3.8)
    }
    for(const r of [437,441,475,479])ring(r,1.9,'#f3c582')
    ring(485,2.3,'#321914')
    // Objects are stationary. Paint their short, soft projections into the
    // top, preserving the polished reflection from the eye-dependent shader.
    c.scale(512/radius,512/radius)
    function under([x,z],r,h){
      pool(x-.21*h,z-.51*h,1.46*r,1.36*r,.46,.4)
      pool(x,z,1.14*r,1.135*r,.74)
    }
    function flat([x,z,a],w,h){
      c.save();c.translate(x,z);c.rotate(-a)
      for(let j=0;j<16;j++){
        const e=(j/16)**2*(w>.1?.0051:.0084)
        fill('#190a0714',-w*.5-e-.0005,-h*.5-e-.001,w+2*e,h+2*e)
      }
      c.restore()
    }
    under(bread,.103,.036);under(cup,.08,.069)
    under(vase,.039,.105);under(bowl,.045,.045)
    flat(linen,.091,.172);flat(card,.154,.102)
    c.restore()
    grain(random,13)
  })
}

// Original lithograph-style keepsake of the Barranco above the Tomebamba.
function postcard(){
  return texture(864,576,c=>{
    const {fill,line,path,dot,grain}=ink(c),random=brush(1013)
    const paper='#faedca',pine='#14464b',orange='#ad4329'
    fill(paper,0,0,864,576)
    c.save();c.beginPath();c.rect(20,20,824,492);c.clip()
    const sky=c.createLinearGradient(0,20,0,315)
    sky.addColorStop(0,'#58a3ad');sky.addColorStop(.95,'#ffd89a')
    fill(sky,15,15,846,330)
    dot('#ffd174',681,121,66)
    for(let i=0;i<45;i++)dot('#fff8cc36',860*random(),55+random()*125,random()*187,random()*5)
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(0,354)
      for(let x=0;x<=900;x+=15)c.lineTo(x,169+i*39+sin(x*.016+i*5)*32+sin(x*.028+i)*12+random()*15)
      c.lineTo(930,351);c.closePath();c.fillStyle=['#84a6a2','#507b85','#3a666a'][i];c.fill()
    }
    fill('#416b48',0,319,864,197)
    for(let i=0;i<14;i++){
      const x=i*68-36,y=347-i*1.57+10*sin(i*.61),w=72+9*random(),h=54+47*random()
      const facade=['#fff2bd','#e4a256','#f3dfb1','#db8050','#dbc99f'][i%5]
      fill(facade,x,y-h,w,h)
      fill('#5a463a',x+3,y-h+8,w,5)
      fill('#843521',x-6,y-h-6,w+10,16)
      c.beginPath();c.moveTo(x-8,y-h-1);c.lineTo(x+8,y-h-21);c.lineTo(x+w-13,y-h-19)
      c.lineTo(x+w+6,y-h-1);c.fillStyle=i%2?'#be5836':'#d8773b';c.fill()
      for(let k=0;k<3;k++){
        const a=x+7+21*k
        fill(pine,a,y-h+20,11,19)
        fill('#5d2f23',a+2,y-29,11,28)
        fill('#efb068',a+3,y-h+20,2,12)
      }
      if(i%4!==0){
        fill('#693829',x+4,y-h+42,60,6)
        for(let j=0;j<13;j++)fill('#522a23',x+4+j*5,y-h+27,2.7,16)
        fill('#522a23',x+1,y-h+26,64,2.7)
      }
    }
    for(let i=0;i<400;i++){
      const x=random()*864,y=330+random()*103-.061*x
      dot(['#335a3b','#7d903e','#416741','#acac4a','#275344'][i%5],x,y,4+random()*21,2+random()*13)
    }
    path('#e4c389','M0 421Q500 417 860 345L882 391L0 555Z')
    path('#37777b','M0 449Q562 412 868 353L889 526L0 550Z')
    for(let i=0;i<440;i++){
      const x=random()*864,y=451-.083*x+random()*143
      line(i%3?'#8ab2a5':'#ffe4b2',1+random()*3,[[x,y],[x+random()*52,y-1]])
    }
    path('#26574a','M-5 588L865 434L865 587Z')
    for(let j=0;j<7;j++){
      const x=j<3?38+j*36:732+j*16,y=j<3?427:509,h=259+random()*103
      line('#67412e',6,[[x,y],[x+13,y-h*.54],[x+7,y-h]])
      for(let i=0;i<63;i++){
        const f=random()
        dot(['#174340','#246351','#51804b'][i%3],
          x+10+(random()-.5)*(82-46*f),y-h*(.54+.57*f),7+random()*13,8+7*random())
      }
    }
    c.save();c.translate(158,144);c.rotate(-.085)
    c.font='italic bold 128px serif'
    c.fillStyle='#20444b';c.fillText('Cuenca',5,7)
    c.fillStyle=paper;c.fillText('Cuenca',0,0)
    path(paper,'M-3 19Q81 4 348 22Q105 17 -3 27Z')
    c.font='bold 27px sans-serif';c.fillText('E C U A D O R',182,54)
    c.restore()
    c.restore()
    c.strokeStyle='#af6533';c.lineWidth=2;c.strokeRect(17,17,830,498)
    c.textAlign='center';c.font='bold 22px serif';c.fillStyle=pine
    c.fillText('EL BARRANCO    •    RÍO TOMEBAMBA',432,548)
    for(const x of [180,684]){
      line(orange,2,[[x-31,541],[x+31,541]])
      dot(orange,x,541,8,4,.68)
    }
    for(let i=0;i<13000;i++){
      const x=864*random(),y=576*random()
      fill(i%2?'#becb9726':'#45191318',x,y,random()*5,.87)
    }
    grain(random,34)
  })
}

function napkin(){
  return texture(512,1024,c=>{
    const {fill,line,path,dot,pool,grain}=ink(c),random=brush(875)
    fill('#eee2c8',0,0,512,1024)
    for(let i=0;i<512;i+=3){
      fill('#b1956e36',i,0,1,1024)
      fill('#fffef187',i+1,0,1,1024)
    }
    for(let i=0;i<1024;i+=4)fill('#8f735c30',0,i,512,1.2)
    c.setLineDash([7,4])
    for(const x of [16,25,487,496]){
      line('#a57146',2.3,[[x,0],[x,1024]])
      line('#fffaf1',2.1,[[x+1.8,0],[x+1.8,1024]])
    }
    c.setLineDash([])
    for(let j=0;j<2;j++){
      c.save();if(j){c.translate(512,1024);c.rotate(PI)}
      for(const y of [26,38,107,119])fill(y%3?'#2d5856':'#af462c',0,y,512,5)
      for(let i=0;i<16;i++){
        const x=i*32
        for(let k=0;k<6;k++){
          const y=(k<3?k:5-k)*7+52
          line('#215354',3,[[x+k*5.33,y],[x+k*5.33+6,y+7]])
          line('#215354',3,[[x+k*5.33,150-y],[x+k*5.33+6,144-y]])
        }
        dot('#be4837',x,75,7);dot('#f4b141',x,75,3.5)
      }
      c.restore()
    }
    path('#7b9b763f','M78 175Q99 374 69 875Q121 440 78 175')
    // Project the spoon onto the weave. The tip in contact with the cloth
    // gives a crisper shadow than the neck rising towards the bowl.
    pool(249,228,113,144,.46)
    pool(255,235,76,98,.49)
    const contour=[...spoonStem,...spoonStem.slice().reverse()]
    for(let i=0;i<16;i++){
      c.beginPath()
      for(const [j,[z,h,r]] of contour.entries()){
        const height=h-.005
        const d=(.0023+height*.54)*(i/16)**1.5
        const w=(j<spoonStem.length?1:-1)*(r+d)
        c.lineTo(256+(w-.35*height)*512/.091,512+(z-.58*height)*1024/.172)
      }
      c.closePath();c.fillStyle='#24120910';c.fill()
    }
    grain(random,26)
  })
}

function cane(){
  const t=texture(192,192,c=>{
    const {line}=ink(c)
    for(let k=-2;k<=4;k++){
      const x=k*96
      for(let s of [-1,1]){
        line('#89501f',22,[[-11,x-11*s],[204,x+204*s]])
        line('#e7b66e',14,[[-11,x-11*s],[204,x+204*s]])
      }
    }
    for(let k=0;k<2;k++)for(const n of [-1,0,1,2]){
      const a=96*n+32*k+32
      for(const p of [[[a,-1],[a,193]],[[-1,a],[193,a]]]){
        line('#764119',18,p);line('#da9a4e',13,p);line('#e6b578',5,p)
      }
    }
  })
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}

function coffee(){
  return texture(512,512,c=>{
    const {fill,dot,line,grain}=ink(c),random=brush(951)
    const bed=c.createRadialGradient(248,249,4,256,256,256)
    for(const [t,color] of [[0,'#1c0904'],[.71,'#310e02'],[.86,'#5b2108'],[.949,'#9d4d13'],
      [.975,'#df9c54'],[.995,'#703005'],[1,'#1a0904']])bed.addColorStop(t,color)
    fill(bed,0,0,512,512)
    for(let i=0;i<1200;i++){
      const a=random()*tau,density=.45+.2*sin(a*4)+.23*sin(a*7)
      const r=248-random()**2*63*density
      const x=256+r*cos(a),y=256+r*sin(a)
      const b=.49+random()**5*6.3
      dot('#d99d57cd',x,y,b*1.18);dot('#5f2408c7',x,y,b*.79)
      dot('#ffdfab',x-b*.36,y-.47*b,b*.23)
    }
    for(let j=0;j<96;j++){
      const a=random()*tau,r=19+random()**.29*182
      line('#e9b87421',random()*2,Array.from({length:16},(_,i)=>
        [256+(r+i*.7)*cos(a+i*.014),256+(r+i*.7)*sin(a+i*.014)]))
    }
    grain(random,10)
  })
}
function crust(){
  const t=texture(512,512,c=>{
    const {fill,dot,grain,line}=ink(c),random=brush(2361)
    fill('#f4dfc8',0,0,512,512)
    for(let i=0;i<205;i++){
      const x=random()*512,y=random()*512,r=6+random()*42
      const stain=c.createRadialGradient(x,y,0,x,y,r)
      stain.addColorStop(0,i%2?'#81360854':'#fff0cfac')
      stain.addColorStop(1,'#fff0cf00')
      fill(stain,x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<3100;i++){
      const x=random()*512,y=random()*512,r=2+random()**3*22
      dot(i%3?'#b77b361b':'#fffbd160',x,y,r,r*.65,random()*PI)
    }
    for(let i=0;i<6800;i++){
      const x=512*random(),y=512*random(),r=.23+random()**4*2.72
      dot('#ffefbaba',x,y,r*1.1,r*.76)
      dot(i%3?'#64300977':'#a6410d5a',x+.39,y-.61,r,r*.69)
    }
    for(let i=0;i<210;i++){
      const x=random()*512,y=random()*512,a=random()*tau
      const ps=[]
      for(let j=0;j<9;j++)ps.push([x+j*cos(a)*2.6+random()*2.3,y+j*sin(a)*2.6+random()*2.4])
      line('#541f0958',.91,ps)
      line('#fffccec0',.74,ps.map(([x,y])=>[x-.15,y+.91]))
    }
    grain(random,33)
  })
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}

// A patch has a separate pair of UVs at a wrapped seam. Average the two
// coincident normals there so a moving specular highlight crosses intact.
function patch(nx,ny,point,uv=(u,v)=>[u,v],wrap=false){
  const xyz=[],tex=[],idx=[]
  const same=(a,b)=>Math.abs(xyz[a*3]-xyz[b*3])+Math.abs(xyz[a*3+1]-xyz[b*3+1])
    +Math.abs(xyz[a*3+2]-xyz[b*3+2])<1e-10
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const args=[i/nx,j/ny,i,j],p=point(...args)
    xyz.push(...p);tex.push(...uv(...args,p))
    if(i&&j){
      const b=i-1+j*(nx+1),a=b-nx-1
      // A row can taper to a point at a petal tip or the end of a roll.
      if(!same(a,a+1))idx.push(a,a+1,b)
      if(!same(b,b+1))idx.push(a+1,b+1,b)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(idx);g.computeVertexNormals()
  if(wrap){
    const n=g.attributes.normal,V=new T.Vector3(),W=new T.Vector3()
    for(let j=0;j<=ny;j++){
      const a=j*(nx+1),b=a+nx
      V.fromBufferAttribute(n,a).add(W.fromBufferAttribute(n,b)).normalize()
      n.setXYZ(a,V.x,V.y,V.z);n.setXYZ(b,V.x,V.y,V.z)
    }
  }
  return g
}
const local=([x,z,a=0])=>(u,h,v)=>[x+u*cos(a)+v*sin(a),h,z+v*cos(a)-u*sin(a)]
const woodUV=(u,v)=>[.25+.48*u,.793+.041*v]
const ivory=()=>[.016,.012]
function refit(g,uv){
  const t=g.attributes.uv
  for(let i=0;i<t.count;i++)t.setXY(i,...uv(t.getX(i),t.getY(i),i))
  return g
}
function study(root){
  const random=brush(3411)
  const phong=(map,shininess,specular)=>new T.MeshPhongMaterial({map,vertexColors:true,
    shininess,specular,side:T.DoubleSide})
  const matte=(map=null)=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  const woven=matte(cane());woven.alphaTest=.42
  const env=arcade()
  const pastry=phong(crust(),21,0x1b1006)
  pastry.bumpMap=pastry.map;pastry.bumpScale=.00068
  const {put,rod,cast,ring,orb,sweep,panel,finish}=sculpt(root,{
    timber:phong(walnut(),36,0x312419),
    china:lustre(phong(pottery(),90,0x505050),env,'glaze'),
    bronze:lustre(phong(null,117,0x70462d),env,'metal'),
    brew:lustre(phong(coffee(),162,0x494546),env,'liquid'),
    pastry, cane:woven, cloth:matte(napkin()), paper:matte(postcard()),
    base:matte(), shade:shadowStamp()
  })
  function shadow(x,y,z,w,d,angle=0){
    panel(x,y,z,w,d,0,'shade',-PI/2,angle)
  }
  function turn(x,z,profile,n,co,material,uv,form){
    const g=patch(n,profile.length-1,(u,v,i,j)=>{
      const a=(u-.5)*tau,[r,h]=profile[j]
      if(form)return form(a,r,h,j)
      return [x+sin(a)*r,h,z+cos(a)*r]
    },uv,true)
    return put(g,(_,i)=>{
      const j=Math.floor(i/(n+1))
      return tint(co,profile[j][2]??1)
    },material)
  }
  function tube(path,r,n,steps,co,material,uv){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const g=new T.TubeGeometry(curve,steps,r,n)
    if(uv)refit(g,uv)
    return put(g,co,material)
  }
  function furniture(){
    const brass=0xbc7936,iron=0x24232a
    const table=[
      [.0001,-.039,.38],[.349,-.039,.4],[.367,-.037,.52],[.377,-.031,.61],
      [.382,-.023,.76],[.382,-.008,.85],[.38,-.003,.94],[.376,-.0004,.96],
      [.371,0,.92],[.31,0,.92],[.0001,0,.92]
    ]
    turn(0,0,table,88,0xf5eee5,'timber',(u,v,i,j,[x,y,z])=>[.5+x/(radius*2.012),.5-z/(radius*2.012)])
    ring(0,-.016,0,.382,.0015,brass,'bronze',88,4)
    ring(0,-.033,0,.372,.003,0x482218,'base',72,5)
    turn(0,0,[
      [.032,-.694,.5],[.081,-.681,.52],[.079,-.654,.86],[.064,-.642,.73],
      [.052,-.626,.95],[.054,-.608,.85],[.062,-.584,.74],[.06,-.565,.87],
      [.048,-.534,.78],[.038,-.496,.71],[.037,-.306,.97],[.047,-.258,.81],
      [.063,-.228,.98],[.063,-.21,.78],[.048,-.199,.67],[.045,-.18,.54],
      [.069,-.152,.66],[.089,-.087,.57],[.123,-.075,.53],[.148,-.062,.48],
      [.157,-.038,.39]
    ],24,0xdcc2ab,'timber',(u,v)=>woodUV(v,u))
    for(const [h,r] of [[-.65,.074],[-.607,.055],[-.23,.062],[-.18,.046],[-.076,.128]])
      ring(0,h,0,r,.0042,brass,'bronze',22,5)
    for(let i=0;i<4;i++){
      const a=PI*(i*.5+.11),p=(r,h)=>[r*cos(a),h,r*sin(a)]
      const curve=[[.045,-.576],[.112,-.652],[.211,-.676],[.266,-.71],[.271,-.748]]
      sweep(curve.map(([r,h])=>p(r,h)),.017,iron,'base',7,11)
      const scroll=[[.061,-.536],[.136,-.599],[.182,-.604],[.177,-.567],[.154,-.572],[.158,-.585]]
      sweep(scroll.map(([r,h])=>p(r,h)),.0074,iron,'base',6,16)
      const [x,h,z]=p(.271,floor)
      cast(x,h,z,[[.031,0],[.033,.009],[.027,.016],[.018,.021]],brass,'bronze',10)
      shadow(x,floor+.002,z,.192,.206)
      sweep([p(.062,-.226),p(.186,-.089),p(.295,-.044)],.009,iron,'base',6,7)
    }
    shadow(0,floor+.001,0,1.25,1.21)
    shadow(-.13,floor+.001,-.22,1.46,1.31)
    // A hoop-back bentwood chair and a lower stool, with pierced cane seats.
    function seat(x,z,a,chair){
      const move=local([x,z,a]),h=chair?-.309:-.331,r=chair?.196:.167
      const board=[
        [r-.027,h-.041,.48],[r-.006,h-.042,.71],[r,h-.036,.91],
        [r+.001,h-.006,.94],[r-.005,h+.001,1],[r-.021,h+.002,.91],
        [r-.03,h-.003,.8],[r-.031,h-.037,.58]
      ]
      turn(x,z,board,40,0xdcb999,'timber',woodUV)
      const grid=patch(40,2,(u,v)=>move((.00001+(r-.023)*v)*sin(u*tau),
        h-.009+.006*v*v,(.00001+(r-.023)*v)*cos(u*tau)),(u,v,i,j,p)=>[p[0]*28,p[2]*28],true)
      put(grid,0xeabf8c,'cane')
      ring(x,h-.003,z,r-.022,.0028,0x461d11,'base',40,5)
      ring(x,h-.162,z,r-.038,.0098,0x6a361c,'base',26,7)
      for(let i=0;i<4;i++){
        const angle=PI*(i*.5+.25),p=(dr,y)=>move((r+dr)*cos(angle),y,(r+dr)*sin(angle))
        const foot=p(-.003,floor+.007)
        tube([foot,p(-.029,h-.21),p(-.046,h-.098),p(-.034,h-.028)],.014,8,6,0xecbd91,'timber',woodUV)
        const [b,y,d]=foot
        rod([b,floor,d],[b,floor+.033,d],.015,.015,brass,'bronze',8)
        shadow(b,floor+.002,d,.147,.143)
        orb(...p(.002,h-.022),.0045,.0045,.0045,brass,'bronze',6)
      }
      if(chair){
        const loop=[[.128,h-.026,-.112],[.164,h+.047,-.141],[.186,-.033,-.193],
          [.183,.071,-.207],[.119,.153,-.236],[0,.181,-.245],[-.119,.153,-.236],
          [-.183,.071,-.207],[-.186,-.033,-.193],[-.164,h+.047,-.141],[-.128,h-.026,-.112]]
        tube(loop.map(p=>move(...p)),.0151,10,34,0xf0c599,'timber',woodUV)
        const inner=[[.163,-.16,-.165],[.129,.014,-.198],[.079,.063,-.21],[0,.079,-.219],
          [-.079,.063,-.21],[-.129,.014,-.198],[-.163,-.16,-.165]]
        tube(inner.map(p=>move(...p)),.0106,8,23,0xd6b092,'timber',woodUV)
        for(let s of [-1,1]){
          tube([[.184,-.009,-.18],[.176,-.122,-.112],[.182,h,.028]].map(([u,y,d])=>move(s*u,y,d)),
            .008,7,8,0xdeae82,'timber',woodUV)
          orb(...move(.167*s,-.161,-.155),.006,.006,.006,brass,'bronze',7)
        }
      }
      shadow(x,floor+.001,z,.721,.692)
    }
    seat(.283,-.456,-.51,true)
    seat(-.434,.134,.97,false)
  }
  furniture()

  function plate([x,z],r,id){
    const n=id?112:88,top=id?.0083:.0074
    const profile=[
      [.0001,.004,.34],[r*.39,.004,.51],[r*.425,.0005,.54],[r*.447,0,.54],
      [r*.461,.0004,.59],[r*.488,.0037,.62],[r*.614,.0048,.65],
      [r*.734,.007,.71],[r*.91,.0145,.74],[r*.98,.0174,.86],[r,.0191,.95],
      [r*.998,.0204,.96],[r*.981,.021,.91],[r*.949,.0204,.87],
      [r*.873,.0176,.85],[r*.758,.0127,.88],[r*.685,top+.001,.91],
      [r*.604,top,.93],[r*.48,top,.91],[.0001,top,.93]
    ]
    turn(x,z,profile,n,0xfffcf5,'china',(u,v,i,j,[X,y,Z])=>[
      (id*768+384+(X-x)*360/r)/1536,1-(768+(Z-z)*360/r)/1152],(a,t,y)=>{
      const w=smoothstep(t/r,.72,1)
      const wave=.0027*sin(5*a)+.0063*cos(a*(id?16:12))
      return [x+t*sin(a)*(1+w*wave),y+w*wave*.031,z+t*cos(a)*(1+w*wave)]
    })
  }
  plate(cup,.08,0);plate(bread,.103,1)

  // Body UVs run from the cobalt line on the lip to the decorator's
  // band at the foot. Map the undecorated inner wall to the blank margin.
  function decorated(x,z,profile,n){
    turn(x,z,profile,n,0xffffff,'china',(u,v,i,j)=>{
      const row=profile[j][3]
      return row===undefined?ivory():[u,1-row/1152]
    })
  }
  function drink(){
    const [x,z]=cup,y=.00742
    const body=[[.0001,.001,.34,374],[.021,.001,.36,374],[.0232,0,.31,374],[.026,0,.43,374],
      [.027,.0016,.52,374],[.027,.0046,.62,368],[.0266,.006,.71,358],
      [.029,.009,.83,341],[.0335,.016,.89,312],[.0374,.023,.96,271],
      [.0407,.033,1,212],[.0423,.043,.97,155],[.0428,.053,.96,102],
      [.0434,.061,1,56],[.044,.065,.99,24],[.0442,.0672,1,14],
      [.0435,.0685,.96,8],[.0422,.069,.91,6],[.0409,.0685,.9,14],
      [.0401,.0671,.85,21],[.04,.064,.85,26],[.0396,.062,.81,31],
      [.0392,.053,.65,30],[.036,.031,.51,30],[.024,.009,.37,31],[.0001,.009,.28,31]]
    decorated(x,z,body.map(([r,h,b,v])=>[r,y+h,b,v]),88)
    const curve=[[.0412,.054],[.051,.059],[.0635,.057],[.069,.049],[.067,.037],
      [.058,.028],[.0465,.023],[.037,.024]].map(([u,h])=>[x+u,y+h,z])
    tube(curve,.0054,13,31,white,'china',ivory)
    for(const [u,h,w,t] of [[.042,.054,.007,.008],[.037,.023,.006,.0075]]){
      const g=refit(new T.SphereGeometry(1,13,8).scale(w,t,.007),ivory)
      put(g,white,'china',x+u,y+h,z)
    }
    const handle=new T.CatmullRomCurve3(curve.map(p=>new T.Vector3(...p)))
    for(let i=0;i<7;i++){
      const point=handle.getPoint(.12+i*.117)
      orb(point.x,point.y,point.z+.00525,.001,.0012,.00058,
        i%2?blue:ochre,'base',6)
    }
    const liquid=[[.0402,y+.061,.75],[.0394,y+.0597,.95],[.0387,y+.0591,1],
      [.0371,y+.059,1],[.034,y+.059,1],[.00001,y+.059,1]]
    turn(x,z,liquid,72,0xffffff,'brew',(u,v,i,j,[X,h,Z])=>[.5+(X-x)/.08015,.5-(Z-z)/.08015])
  }
  drink()

  function placeSetting(){
    const nap=local(linen),paper=local(card)
    // The selvage curls back over two layers of linen. Its middle stays
    // flat enough to support the bowl and the heel of the teaspoon.
    function stitch(u,v){
      const b=Math.abs(u-.5)*2
      return .0051+b**2*(.00093+.00088*sin(u*20+v*7)+.00069*sin(v*18))+.0004*sin(v*8.1)
        +.0015*(u*v)**8+.00091*((1-u)*(1-v))**6
    }
    const edge=(u,v)=>.00048*sin(u*12+v*6)+.00024*cos(v*32)
    for(let i=0;i<3;i++){
      const p=(u,v,k)=>nap((u-.5)*.091+edge(u,v)+.00075*k,
        (k+1)/3*stitch(u,v)+.00008, (v-.5)*.172+.0017*sin(u*6.2)+.00089*k)
      put(patch(10,16,(u,v)=>p(u,v,i),(u,v)=>[u,1-v]),tint(white,[.61,.72,.98][i]),'cloth')
      for(let side=0;side<4;side++){
        const n=side%2?16:10
        put(patch(n,2,(u,v)=>{
          const [x,h,z]=p(...[[u,0],[1,u],[u,1],[0,u]][side],i-v)
          const s=.00055*sin(PI*v)*sin(PI*u)
          return [x+(side===1?s:side===3?-s:0),h,z+(side===0?-s:side===2?s:0)]
        },(u,v)=>[u,.12+v*.01]),(_,j)=>tint(white,[.84,.89,.58][Math.floor(j/(n+1))]),'cloth')
      }
    }
    const sheet=(u,v)=>{
      const curl=.0024*(u*v)**9+.0019*((1-u)*(1-v))**7
      return paper((u-.5)*.154,.00064+curl+.00028*sin(PI*u),(v-.5)*.1027)
    }
    put(patch(14,10,sheet,(u,v)=>[u,1-v]),0xfff8ed,'paper')
    for(let s=0;s<4;s++){
      put(patch(10,1,(u,v)=>{
        const [x,h,z]=sheet(...[[u,0],[1,u],[u,1],[0,u]][s])
        return [x,h-.00062*v,z]
      }),0xf4e1bb)
    }
    // The concave bowl is modelled on both sides, rolled at the rim. A
    // ridged handle descends to meet the napkin at its engraved end.
    const copper=0xef985d
    const shell=[[.001,.00556],[.39,.00616],[.69,.00813],[.95,.01156],
      [1,.01231],[1,.01274],[.963,.01291],[.845,.01133],
      [.62,.00904],[.39,.00761],[.16,.00684],[.001,.00669]]
    const spoon=patch(52,shell.length-1,(u,v,i,j)=>{
      const a=u*tau,[r,h]=shell[j]
      return nap(.0141*r*sin(a)*(1-.173*r*cos(a)),h,-.0458+.0192*r*cos(a))
    },undefined,true)
    put(spoon,(_,i)=>tint(copper,Math.floor(i/53)<6?.79:1),'bronze')
    put(patch(10,spoonStem.length-1,(u,v,i,j)=>{
      const [z,h,r]=spoonStem[j],a=tau*u
      return nap(r*sin(a),h+.00128*cos(a),z)
    },undefined,true),copper,'bronze')
    for(const s of [-1,1]){
      sweep(spoonStem.slice(1,11).map(([z,h,r])=>nap(r*s*.78,h+.00073,z)),.00038,0xf0b56e,'bronze',4,14)
      sweep([[0,.052],[s*.0026,.05],[s*.0037,.053],[s*.0029,.058],[0,.061]]
        .map(([x,z])=>nap(x,.00835-(z-.051)*.065,z)),.00039,0xf8b871,'bronze',4,8)
    }
    for(const z of [.053,.055,.057])orb(...nap(0,.00861-(z-.051)*.065,z),.00074,.00036,.00081,
      0xe6a553,'bronze',6)
  }
  placeSetting()

  function pastries(){
    const [x,z]=bread
    const roll=local([x-.006,z-.029,-.135]),pie=local([x+.003,z+.009,.173])
    function surface(r){
      const u=r/.103
      return .0083+.001*T.MathUtils.clamp((u-.604)/.081,0,1)
        +.0034*T.MathUtils.clamp((u-.685)/.073,0,1)+.0049*Math.max(0,(u-.758)/.115)
    }
    const seed=(p,a,azimuth,r)=>{
      const g=new T.SphereGeometry(1,5,3).scale(.00142,.00046,.00061)
      const slope=(surface(r+.0003)-surface(r-.0003))/.0006
      const normal=new T.Vector3(-slope*sin(azimuth),1,-slope*cos(azimuth)).normalize()
      g.rotateY(a).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal))
      g.translate(...p)
      put(g,tint(0xffdf9f,.68+random()*.31))
    }
    function chip(p,s){
      const g=new T.DodecahedronGeometry(s,0).scale(1,.51,.76)
      g.rotateY(random()*PI).translate(...p)
      put(g,tint(0xf8ad52,.56+.52*random()))
    }
    // Three slashes open during the oven spring. The exposed crumb is
    // lighter than the toasted ridges that curl outwards along the cuts.
    function loaf(u,v){
      const a=(u-.5)*tau,b=(v-.5)*PI
      const s=sin(a),h=cos(a),d=cos(b)**.69
      const X=.053*sin(b),Z=.0317*s*d*(1+.023*sin(4*b+3*a))
      const top=Math.max(0,h)
      const wave=.00053*sin(a*7+b*11)+.0005*cos(b*9-a*3)+.00033*sin(11*a+26*b)
      let H=.0243+.026*d*h+wave*d
      let cut=0,burn=0
      for(const j of [-1,0,1]){
        const follow=X+.53*Z-j*.021+.0009*cos(7*a+j)
        const t=Math.abs(follow)/.0042
        cut+=Math.exp(-t*t)*top**2
        burn+=Math.exp(-((t-1.19)**2)*9)*top**2
      }
      H+=burn*.002-cut*.0068
      const p=roll(X,H,Z)
      const y=Math.max(surface(Math.hypot(p[0]-x,p[2]-z))+.00005,H)
      p[1]=y
      const cooked=.33+.53*top+.09*sin(a*5-b*3)
      const co=tint(0xf9b465,cooked).lerp(new T.Color(0xffedd1),Math.min(1,cut*1.43))
      co.lerp(new T.Color(0x963808),Math.min(.88,burn*.92+top*.12))
      co.multiplyScalar(.46+.54*smoothstep(y,.008,.016))
      return {p,co,cut}
    }
    const colors=[]
    const loafGeo=patch(50,45,(u,v)=>{
      const {p,co}=loaf(u,v)
      colors.push(co)
      return p
    },(u,v)=>[u*1.35,v],true)
    put(loafGeo,(_,i)=>colors[i],'pastry')
    // Seat the seeds in the tessellated crust. Sampling its analytic
    // surface instead would leave grains floating over the scored cuts.
    const loafNormals=loafGeo.attributes.normal,loafPos=loafGeo.attributes.position
    function sample(attribute,u,v){
      let a=u*50%1,b=v*45%1
      let index=Math.floor(u*50)+Math.floor(v*45)*51,sign=1
      if(a+b>1){index+=52;sign=-1;a=1-a;b=1-b}
      const vec=i=>new T.Vector3().fromBufferAttribute(attribute,i)
      return vec(index).multiplyScalar(1-a-b).addScaledVector(vec(index+sign),a)
        .addScaledVector(vec(index+51*sign),b)
    }
    for(let i=0;i<51;i++){
      const u=.36+.28*random(),v=.19+.62*random()
      if(loaf(u,v).cut>.34)continue
      const n=sample(loafNormals,u,v).normalize()
      if(n.y<0)n.negate()
      const point=sample(loafPos,u,v).addScaledVector(n,.00018)
      const g=new T.SphereGeometry(1,5,3).scale(.00156,.00047,.00071).rotateY(random()*PI)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n))
      g.translate(...point.toArray())
      put(g,tint(0xffedbc,.74+.26*random()))
    }
    // A folded empanada de horno with a continuous thumb-crimped seam.
    function shape(t){
      const a=(t-.5)*PI
      return [.055*sin(a),.0455*cos(a)**.78,cos(a)**.67]
    }
    const pieColors=[]
    const folded=patch(30,47,(u,v)=>{
      const [X,w,r]=shape(v),a=(u-.5)*tau
      const g=cos(a),d=sin(a),top=Math.max(0,g)
      const Z=w*(.5+.5*d),hot=sin(a*8+v*14)*.4+.42*sin(27*v-2*a)+.22*cos(41*v+22*a)
      const swell=r*Math.sign(g)*Math.abs(g)**.856
      const y=.0158+swell*(g<0?.00746:.0245)+.00114*r*hot*top
      const co=tint(0xffc470,.54+.41*top+.11*hot)
      co.lerp(new T.Color(0xae4818),.31*top+.196*Math.max(0,hot))
      pieColors.push(co)
      return pie(X,y,Z)
    },(u,v)=>[u*1.42,v*.83],true)
    put(folded,(_,i)=>pieColors[i],'pastry')
    const seam=patch(10,144,(u,v)=>{
      const [X,w]=shape(v),a=(v-.5)*PI,b=u*tau
      const pinch=cos(18*v*tau+1.94*sin(b)-.65*cos(b))
      const r=.00427+.0006*pinch
      return pie(X+r*sin(a)*cos(b),.0161+r*sin(b)+.0011*pinch,w+r*cos(a)*cos(b))
    },(u,v)=>[u*.32,v*1.63],true)
    put(seam,(_,i)=>{
      const a=(i%11)*tau/10,b=Math.floor(i/11)*PI/4
      const ridge=cos(b+1.94*sin(a)-.65*cos(a))
      return tint(0xffb659,(.76+.213*ridge)*(.75+.25*sin(a)))
    },'pastry')
    for(let i=0;i<21;i++){
      const a=tau*random(),r=.061+.019*random()
      const u=x+r*sin(a),d=z+r*cos(a),s=.00046+.00135*random()
      const h=surface(r)+(i%2?.00052:s*.53)+.0001*smoothstep(r,.065,.079)
      if(i%2)seed([u,h,d],random()*PI,a,r)
      else chip([u,h,d],s)
    }
    for(const [u,d,s] of [[-.067,.122,.0013],[-.08,.117,.0009],[-.094,.124,.0011],[-.175,.086,.0015]]){
      chip([u,s*.47,d],s)
      shadow(u,.00021,d,.0055,.005)
    }
  }
  pastries()

  function flowers(){
    const [x,z]=vase
    const pottery=[
      [.0001,.001,.32,377],[.021,0,.38,377],[.0255,.001,.61,368],
      [.0254,.005,.71,353],[.023,.007,.73,343],[.03,.013,.7,323],
      [.0377,.03,.98,257],[.0393,.045,.94,211],[.0371,.062,1,150],
      [.029,.075,.98,94],[.0217,.081,.89,77],[.0154,.091,.84,70],
      [.0147,.104,.86,59],[.017,.109,.98,48],[.0193,.113,1,22],
      [.019,.115,.99,10],[.0165,.116,.93,8],[.0143,.115,.7,16],
      [.0121,.106,.29,21],[.012,.099,.16,25],[.0001,.098,.16,29]
    ]
    turn(x,z,pottery,44,0xfffbed,'china',(u,v,i,j)=>[u,1-pottery[j][3]/1152],(a,r,h)=>{
      const l=r+.00063*sin(a*12)*sin(h*PI/.116)
      return [x+l*sin(a+1.705),h,z+l*cos(a+1.705)]
    })
    const stem=0x356125
    function leaf(o,angle,size,tilt){
      const vec=(u,v)=>{
        const edge=2*u-1
        const w=Math.sin(v*PI)**.89*size*(.205+.015*cos(12*PI*v))
        const d=v*size
        const h=tilt*v+.24*size*sin(v*PI)+w*Math.abs(edge)*.32
        return [o[0]+d*sin(angle)+w*edge*cos(angle),o[1]+h,o[2]+d*cos(angle)-w*edge*sin(angle)]
      }
      put(patch(4,8,vec),(_,i)=>tint(i%5===2?0x7fa23b:0x386129,.7+.27*sin(i*.62)))
    }
    const rootAt=[x,.093,z],rose=[x-.025,.195,z+.008]
    sweep([rootAt,[x-.003,.126,z],[x-.018,.153,z-.002],rose],.00225,stem,'base',6,9)
    leaf([x-.008,.139,z],-.93,.058,.029)
    leaf([x-.021,.176,z],-2.15,.046,.033)
    leaf([x-.011,.145,z],2.66,.062,.044)
    orb(...rose,.009,.011,.009,stem,'base',8)
    // A rose unfurls in overlapping whorls. The outer petals curl back
    // from the rim, and the centre stays in the shadow of the top folds.
    function petal(j){
      const a=j*2.399963,scale=j/29,phase=5*random()
      const r=.008+.031*scale,h=.0485-.022*scale**1.56
      const place=(u,v)=>{
        const w=(u*2-1),b=a+w*(1.43-scale*.45)*(.511+.547*sin(v*2.28))
        const R=.0015+(r*.32+r*.58*sin(PI*v*.73))*v**.26
          +r*v**5*(.42*scale-.12)-r*.23*w*w*v
        const H=.002+h*v+.009*scale*sin(PI*v)-.0065*w*w*v
          +v**4*(.0013*sin(u*12+phase)-.0013*sin(PI*u))
        const B=R*cos(b)
        return [rose[0]+R*sin(b),rose[1]+.932*H-.361*B,rose[2]+.932*B+.361*H]
      }
      put(patch(9,6,place),(_,i)=>{
        const u=i%10/9,v=Math.floor(i/10)/6
        const co=tint(0xca2447,.34+.68*v+.24*scale)
        co.lerp(new T.Color(0xff9479),v**4*(.16+scale*.65))
        return co.multiplyScalar(.7+.3*sin(u*PI))
      })
    }
    for(let i=0;i<30;i++)petal(i)
    function daisy(a,h,d,r){
      const tip=[x+sin(a)*d,h,z+cos(a)*d]
      const base=[x+.003,.124,z]
      const elbow=[x+.51*d*sin(a),.135+(h-.128)*.56,z+.47*d*cos(a)]
      sweep([rootAt,base,elbow,tip],.00132,stem,'base',5,10)
      leaf(elbow,a+.85,.048,.018)
      leaf(elbow,a-.56,.046,-.006)
      orb(...tip,r*.32,r*.28,r*.32,0xfaa826,'base',8)
      for(let i=0;i<14;i++){
        const b=i*tau/14,variation=.91+random()*.18
        put(patch(3,4,(u,v)=>{
          const w=(2*u-1)*r*.18*sin(v*2.84)
          const L=r*(.16+.84*v)*variation
          return [tip[0]+L*sin(b)+w*cos(b),tip[1]+L*.22*sin(PI*v)-L*.29*cos(b),
            tip[2]+L*cos(b)-w*sin(b)]
        }),(_,k)=>tint(0xfff1bf,.6+.38*Math.floor(k/4)/4))
      }
    }
    daisy(1.12,.174,.042,.019)
    daisy(1.83,.215,.042,.016)
    daisy(2.45,.166,.051,.014)
    for(let i=0;i<5;i++){
      const angle=1.06+i*1.17
      const q=[x+.052*sin(angle),.132+random()*.045,z+.04*cos(angle)]
      sweep([rootAt,[x,.122,z],q],.0011,stem,'base',4,6)
      leaf(q,angle,.034,.014)
      leaf(q,angle+.76,.031,-.007)
      for(let j=0;j<3;j++){
        const p=[q[0]+(random()-.5)*.011,q[1]+j*.003,q[2]+(random()-.5)*.012]
        orb(...p,.0037,.0049,.0039,j===1?0xf6da9e:0xd1374d,'base',6)
      }
    }
  }
  flowers()

  function sugar(){
    const [x,z]=bowl
    const profile=[[.001,.002,.45,367],[.02,.0003,.58,366],[.024,.001,.62,365],
      [.025,.005,.66,347],[.032,.008,.78,310],[.039,.016,.96,248],
      [.043,.026,.98,123],[.0436,.033,1,62],[.044,.036,.91,29],[.0436,.038,.94,14],
      [.042,.039,.97,8],[.04,.0386,.85,19],[.0396,.036,.78,28],[.0387,.028,.69,31],
      [.031,.015,.51,31],[.027,.012,.49,31],[.0001,.012,.38,31]]
    turn(x,z,profile,42,0xffffff,'china',(u,v,i,j)=>[u,1-profile[j][3]/1152],(a,r,h)=>
      [x+r*sin(a-1.84),h,z+r*cos(a-1.84)])
    // Rough-cut cubes of panela. Flat tops and chipped edges catch more
    // light than the caramel sides between adjacent pieces.
    function lump(a,h,b,t,theta){
      const cube=new T.BoxGeometry(t,t*.91,t,3,3,3)
      const xyz=cube.attributes.position
      for(let j=0;j<xyz.count;j++){
        const v=new T.Vector3().fromBufferAttribute(xyz,j)
        const chip=.025*sin(756*v.x+2483*v.y+1262*v.z)
        v.multiplyScalar((v.length()>.742*t?.89:.99)+chip)
        xyz.setXYZ(j,v.x,v.y,v.z)
      }
      cube.computeVertexNormals()
      refit(cube,(u,v)=>[u*.54,v*.53])
      cube.rotateY(theta).rotateX((random()-.5)*.21).rotateZ((random()-.5)*.26)
      cube.translate(x+a,h,z+b)
      const color=random()<.48?0xffd08a:0xeeb174
      put(cube,(p,j)=>tint(color,.67+18*(p.getY(j)-h)),'pastry')
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      lump(i*.0153,.0216,j*.0153,.0151,.092*(i-j))
    for(let i=0;i<7;i++){
      const a=i*tau/6
      lump(i===6?0:.021*sin(a),i===6?.037:.0356,i===6?0:.021*cos(a),.0175,a+.09)
    }
    lump(.005,.0501,-.009,.017,.36)
  }
  sugar()
  finish()
}

export function cafeteria(scene){
  let table
  return p=>{
    const visible=!!p.inspection&&!!p.exterior&&(p.y??1.5)<8
      &&Math.hypot(p.x-centre[0],p.d-centre[1])<(p.walk?22:11.5)
    if(visible&&!table){
      table=new T.Group()
      table.name='Seminario San Luis · desayuno en el patio'
      table.position.set(centre[0],centre[2],-centre[1])
      table.rotation.y=-PI/2
      study(table)
      scene.add(table)
    }
    if(table)table.visible=visible
  }
}
