import * as T from 'three'

// Plaza de las Flores, by the entrance to El Carmen de la Asunción.
// Units are metres. Local X runs along the stalls, Y is up and positive Z
// points out towards a customer. The OSM florist node is in the second row.
// The buckets, trestles, carved parasol fittings and flowers are studies
// from two ANDES reference photos on Wikimedia Commons. All art is drawn
// and modeled here, including the sign and the textile designs.
//   AMA_AR_PN_ANDES_CUENCA_ROSAS_048_(14659124531).jpg
//   AMA_AR_PN_ANDES_CUENCA_ROSAS_049_(14475666050).jpg
const origin=[44.03,.06,16.84]
const {cos,sin,PI,sqrt,abs,exp,max,min}=Math,tau=PI*2,golden=2.39996323
const rnd=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const plus=(a,b,f=1)=>[a[0]+b[0]*f,a[1]+b[1]*f,a[2]+b[2]*f]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=([x,y,z])=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d]}
const vec=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const mix=(a,b,t)=>a+(b-a)*t
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const radial=(p,a,r,y=0)=>vec(p,cos(a)*r,y,sin(a)*r)
const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const up=[0,1,0],front=[0,0,1]
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
function polar(center,direction){
  const w=unit(direction),u=unit(cross(w,abs(w[1])>.91?front:up)),v=cross(w,u)
  return (a,r,h)=>plus(plus(plus(center,w,h),u,r*cos(a)),v,r*sin(a))
}
function map(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'))
  const m=new T.CanvasTexture(canvas)
  m.anisotropy=4
  m.colorSpace=T.SRGBColorSpace
  return m
}
function grad(c,x,y,u,v,colors){
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((p,i)=>g.addColorStop(i/(colors.length-1),p))
  return g
}
function disc(c,x,y,rx,ry,a,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill()
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(c,pts,w,color){
  c.lineWidth=w;c.strokeStyle=color
  c.beginPath();for(let p of pts)c.lineTo(p[0],p[1]);c.stroke()
}
function text(c,s,x,y,font,color,w=4096){
  c.font=font;c.fillStyle=color;c.textAlign='center';c.fillText(s,x,y,w)
}

const VEINS=0,LEAF=1,LILY=2,POLLEN=3,WOOD=4,BUCKET=5,LINEN=6,HEARTS=7
const ROSE=8,DAISY=9,PUFF=10,STAR=11,MIST=12,SPRIG=13,SOLIDAGO=14,FERN=15

// At the back of the market the individual flower heads use these small
// illustrations. Their foliage and stems remain separate, so all the
// bunches have volume when the eye moves sideways.
function flowersOnPaper(c,r,k){
  c.save();c.translate(256,256)
  if(k===ROSE){
    disc(c,0,0,181,168,.2,'#72282f')
    for(let i=25;i>=0;i--){
      const a=i*golden,v=i/25
      c.save();c.rotate(a)
      const edge=22+v*192+11*r(),w=26+sqrt(v)*131
      const y=-edge*.36
      const g=grad(c,0,y+edge*.21,18,-edge,['#3b1729','#a85864','#e5adb5','#ffefe5'])
      c.beginPath();c.moveTo(0,y+edge*.13)
      c.bezierCurveTo(-.69*w,y+13,-1.27*w,-edge*.84,-.66*w,-edge*.95)
      c.bezierCurveTo(-.26*w,-edge*1.11,.1*w,-edge*.93,.32*w,-edge)
      c.bezierCurveTo(w,-edge*1.02,w*1.11,-edge*.49,.81*w,y+3)
      c.quadraticCurveTo(.35*w,y-.23*edge,0,y+.13*edge)
      c.fillStyle=g;c.fill()
      c.lineWidth=2+2*v;c.strokeStyle='#fff1dfac';c.stroke()
      c.restore()
    }
  }else if(k===DAISY){
    for(let j=0;j<2;j++)for(let i=0;i<28;i++){
      c.save();c.rotate((i+j*.5)*tau/28+.052*(r()-.5))
      const d=186+44*r()-j*32
      const g=grad(c,-17,0,17,0,['#ada7a0','#fffdf3','#e4e0d3','#d3c4b9'])
      disc(c,0,-d*.559,14+6*r(),d*.445,0,g)
      line(c,[[0,-46],[0,-d+22]],1.3,'#b19b855a')
      c.restore()
    }
    disc(c,0,0,66,66,0,'#623b1d')
    for(let i=0;i<430;i++){
      const a=i*golden,d=sqrt(i)*3.1
      disc(c,cos(a)*d,sin(a)*d,3.5,3.6,0,i<250?'#a97320':r()<.5?'#fec61f':'#ffd569')
    }
  }else if(k===PUFF){
    // Carnation florets sit against one another in a cupped rosette.
    // Draw the outside first. Serrations catch light away from the calyx.
    disc(c,0,0,182,183,0,'#604638')
    for(let i=57;i>=0;i--){
      const a=i*golden,d=sqrt(i)*23.7
      c.save();c.translate(cos(a)*d,sin(a)*d);c.rotate(a+.365*(r()-.5))
      const w=42+25*r()
      c.beginPath();c.moveTo(-29,-7)
      for(let j=0;j<=28;j++){
        const b=(j/28-.5)*3.52,f=(.76+.22*r())*(.87+.13*cos(6*b))
        c.lineTo(w*f*cos(b),w*f*sin(b))
      }
      c.closePath()
      const color=i%2?'#ceb9b1':'#ddd3c7'
      c.fillStyle=grad(c,4,-15,41,13,['#a17268',color,'#ffe8d8','#fffcef'])
      c.fill()
      c.strokeStyle='#fff7e9ac';c.lineWidth=2;c.stroke()
      for(let j=-4;j<=4;j++){
        const b=(j+r()*.65)*.311,f=.6+.2*r()
        line(c,[[-16,2],[w*f*cos(b),w*f*sin(b)]],.9,'#5f433f5e')
      }
      c.restore()
    }
  }else if(k===STAR){
    for(let i=0;i<6;i++){
      c.save();c.rotate(i*PI/3)
      const l=i%2?195:223,w=i%2?52:73
      c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(-w*.68,-36,-w*1.25,-l*.84,-w*.5,-l*.95)
      c.quadraticCurveTo(0,-l*1.11,w*.5,-l*.95)
      c.bezierCurveTo(w*1.09,-l*.83,w*.9,-l*.4,0,0)
      c.fillStyle=grad(c,0,-l,0,0,['#fff8e6','#f3d4cf','#f9e17a','#7a4524']);c.fill()
      for(let j=0;j<32;j++)disc(c,(r()-.5)*48,-37-88*r(),1.9,2+r()*6,.12,'#853622c4')
      line(c,[[0,0],[0,-65]],3,'#dfcc70')
      disc(c,0,-71,8,5,.41,'#682412');c.restore()
    }
  }
  c.restore()
}

function floralTexture(){
  const r=rnd(77611)
  return map(2048,2048,c=>{
    for(let k=0;k<16;k++){
      c.save();c.translate((k%4)*512,Math.floor(k/4)*512)
      c.beginPath();c.rect(0,0,512,512);c.clip()
      c.lineCap='round'
      if(k===VEINS||k===LILY){
        rect(c,0,0,512,512,grad(c,0,0,0,512,['#fffefa','#f7efea','#e2d5c9','#b19591']))
        for(let i=0;i<93;i++){
          const x=i*5.55,y=r()*134
          c.beginPath();c.moveTo(256+(x-256)*.33,512)
          c.quadraticCurveTo(x,191,x+11*sin(i),y)
          c.strokeStyle=i%3===0?'#ffffffa1':'#88314b31';c.lineWidth=.84+r()*2.17;c.stroke()
        }
        if(k===VEINS){
          for(let i=0;i<4600;i++){
            const x=r()*512,y=r()*512
            rect(c,x,y,.67+1.84*r(),.78+r()*2.02,i%2?'#722c411b':'#ffffed3a')
          }
          rect(c,0,0,512,31,grad(c,0,0,0,31,['#fff8e4de','#f7e3c804']))
        }
        if(k===LILY){
          for(let i=0;i<160;i++){
            const a=r()*tau,t=sqrt(r())
            disc(c,256+132*t*cos(a),303+116*t*sin(a),.8+2.9*r(),2+4*r(),a*.12,'#74122fbf')
          }
          rect(c,248,0,16,512,grad(c,0,0,0,512,['#fffcef51','#ffffe5e4']))
        }
      }else if(k===LEAF){
        rect(c,0,0,512,512,grad(c,0,0,512,0,['#bcbfaa','#e5e2cf','#fffeb5','#99a191','#dcddb8']))
        for(let s of [-1,1])for(let i=0;i<29;i++){
          const y=i*17.5+26+15*r()
          c.beginPath();c.moveTo(256,y);c.bezierCurveTo(256+75*s,y-26,256+155*s,y-50,256+256*s,y-104)
          c.strokeStyle=i%3?'#fff7d66f':'#505a2e97';c.lineWidth=i%3?2:3.9;c.stroke()
        }
        line(c,[[256,0],[256,512]],6.2,'#f6f3b7')
      }else if(k===POLLEN){
        rect(c,0,0,512,512,'#4c2511')
        for(let i=0;i<2750;i++){
          const a=i*golden,d=sqrt(i)*5
          const x=256+cos(a)*d,y=256+sin(a)*d
          disc(c,x,y,5.3,4.45,a,d>196?'#ce8213':d>97?'#754018':'#453211')
          disc(c,x,y-1.95,3.3,1.64,a,d>196?'#ffbb19':'#d9973a83')
        }
      }else if(k===WOOD){
        rect(c,0,0,512,512,'#d7be9f')
        for(let i=0;i<420;i++){
          const y=512*r(),w=r()*12,off=tau*r()
          const pts=series(18,t=>[512*t,y+w*sin(6.28*t+off)+3*sin(27*t)])
          line(c,pts,.3+3.7*r(),i%2?'#67431b34':'#fff8dd5a')
        }
        for(let i=0;i<6;i++)for(let k=0;k<4;k++){
          c.beginPath();c.ellipse(37+81*i,34+(i*178)%429,6+5*k,3+1.6*k,.05,0,tau)
          c.strokeStyle='#5235234e';c.lineWidth=1.2;c.stroke()
        }
      }else if(k===BUCKET){
        rect(c,0,0,512,512,grad(c,0,0,0,512,['#c4c6c0','#fffdfe','#dfddda','#b0b4b0']))
        for(let i=0;i<1230;i++){
          const x=r()*512,y=r()*512
          line(c,[[x,y],[x+21*r(),y+9*(r()-.5)]],r()*1.23,'#e3dcca54')
        }
        for(let i=0;i<146;i++){
          const x=r()*512,y=r()*512
          line(c,[[x,y],[x+.56,y+2+r()*4]],.7+r()*2,'#60645986')
        }
      }else if(k===LINEN){
        rect(c,0,0,512,512,'#ddd9d3')
        for(let i=0;i<512;i+=3){
          rect(c,i,0,1.58,512,i%2?'#67544049':'#fff6d2bc')
          rect(c,0,i,512,1.21,i%2?'#fffaf2c3':'#6a5a4094')
        }
        for(let y of [8,499])for(let x=2;x<512;x+=12)line(c,[[x,y],[x+6,y]],2,'#fffbec')
      }else if(k===HEARTS){
        rect(c,0,0,512,512,grad(c,0,0,512,0,['#c1144d','#e42552','#9e1736','#da4485']))
        for(let y=0;y<6;y++)for(let x=0;x<5;x++){
          c.save();c.translate(43+104*x+13*(y%2),37+y*87);c.rotate((x%2-.5)*.6)
          c.beginPath();c.moveTo(0,-7);c.bezierCurveTo(-19,-31,-35,-6,0,21)
          c.bezierCurveTo(35,-6,19,-31,0,-7);c.strokeStyle='#fffefde3';c.lineWidth=4;c.stroke();c.restore()
        }
      }else if(k<=STAR)flowersOnPaper(c,r,k)
      else if(k===MIST||k===SOLIDAGO){
        // Gypsophila and goldenrod sprays, branching all the way to the tips.
        function spray(x,y,a,length,width,order){
          const u=x+length*sin(a),v=y-length*cos(a)
          line(c,[[x,y],[u,v]],width,order>1?'#778353':'#abb27d')
          if(order===0){
            for(let i=0;i<(k===MIST?4:6);i++){
              const a=tau*r(),t=r()*16
              const fx=u+t*cos(a),fy=v+t*sin(a),s=1.9+2.2*r()
              disc(c,fx,fy,s,s*.91,a,'#898a59')
              for(let j=0;j<4;j++){
                const angle=j*PI/2+a,rad=s*.52
                disc(c,fx+rad*cos(angle),fy+rad*sin(angle),s*.62,s*.51,angle,j===2?'#cbbcae':'#fffce2')
              }
              disc(c,fx,fy,.87,.86,0,'#e4bc5f')
            }
            return
          }
          for(let i=-1;i<2;i++){
            const t=i?(.57+.42*r()):1
            const angle=a*.87+i*(k===MIST?.725:.37)+.4*r()-.2
            spray(mix(x,u,t),mix(y,v,t),angle,length*(.46+.16*r()),width*.67,order-1)
          }
        }
        for(let i=-1;i<=1;i++)spray(256,512,i*(k===MIST?.42:.19),225,3.7,k===MIST?3:4)
      }else if(k===SPRIG){
        for(let j=-1;j<=1;j++){
          const p=t=>[256+j*(.75*t+.25*t*t)*128,512-t*(440-abs(j)*88)]
          line(c,series(10,p),5,'#759347')
          for(let s of [-1,1])for(let i=0;i<10;i++){
            const t=(i+1)/11,[u,v]=p(t)
            const x=u+49*s*(1.29-t*.48),y=v-29
            const hue=80+42*r(),angle=s*(.58+r()*.49)
            disc(c,x,y,12+12*r(),32+26*r(),angle,grad(c,u,v,x+27*s,y-12,[
              'hsl('+hue+',50%,13%)','hsl('+hue+',50%,'+(18+18*t+11*r())+'%)',
              'hsl('+(hue-4)+',50%,'+(25+23*t+11*r())+'%)']))
            line(c,[[u,v],[x+27*s,y-12]],1.3,'#cad3908c')
          }
        }
      }else{
        line(c,[[256,512],[256,19]],5,'#99a752')
        for(let s of [-1,1])for(let i=0;i<19;i++){
          const t=(i+(s<0?.32:0))/19,y=474-415*t
          const x=256+s*(18+(188+21*r())*sin(PI*(.19+.803*t))**.81)
          const q=y-(27+41*(1-t)+59*sin(PI*t)+17*r())
          const u=mix(256,x,.569),v=mix(y,q,.393)-13
          c.beginPath();c.moveTo(256,y)
          c.quadraticCurveTo(u,v,x,q)
          c.quadraticCurveTo(u,v+18+11*r(),256,y+4)
          c.fillStyle=grad(c,256,y,x,q,['#293e1b','#406c30','#789537','#4e7831'])
          c.fill()
          c.beginPath();c.moveTo(255,y);c.quadraticCurveTo(u,v+8,x,q)
          c.lineWidth=.6+1.25*r();c.strokeStyle='#dce66573';c.stroke()
        }
      }
      c.restore()
    }
  })
}


// Signs and textiles are original artwork. The checked cloth and felt hat
// recall the vendors' aprons and hats visible in the market photographs.
const board=16,tag=17,crate=25,apron=26,straw=27,trim=28,foil=29
const tagNames=['Rosas','Girasoles','Azucenas','Ramos','Claveles','Lirios','Astromelias','Cartuchos']
const artUV=[
  [4,4,1016,324],
  ...tagNames.map((_,i)=>[5+(i%2)*512,339+Math.floor(i/2)*148,502,139]),
  [1032,6,496,496],[1032,519,496,496],[1032,1031,496,496],
  [5,936,1015,142],[6,1091,1014,437]
]
function vendorTexture(){
  const r=rnd(2011)
  return map(1536,1536,c=>{
    const ivory='#fff1cd',petal='#e94b53',gold='#f8be48'
    function posy(x,y,r,a,col){
      c.save();c.translate(x,y);c.rotate(a)
      for(let i=0;i<8;i++){
        const a=i*tau/8
        disc(c,r*.68*cos(a),r*.68*sin(a),r*.64,r*.28,a,col)
      }
      disc(c,0,0,.344*r,.344*r,0,'#e3901d')
      disc(c,0,0,.194*r,.194*r,0,'#573617')
      c.restore()
    }
    artUV.forEach(([x,y,w,h],i)=>{
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
      const k=i+16
      if(k===board){
        rect(c,0,0,w,h,'#194d4f')
        for(let i=0;i<540;i++){
          const y=r()*h
          line(c,[[0,y],[360,y+3*r()],[w,y]],r()*1.8,i%2?'#daf0c312':'#12131332')
        }
        c.strokeStyle='#ebc373';c.lineWidth=4;c.strokeRect(9,9,w-18,h-18)
        c.strokeStyle='#e8d6ab';c.lineWidth=2;c.strokeRect(19,20,w-38,h-40)
        text(c,'Flores',w/2,189,'italic bold 184px serif','#0f2c30',629)
        text(c,'Flores',w/2-4,182,'italic bold 184px serif',ivory,635)
        text(c,'D E   C U E N C A',w/2,264,'bold 49px serif','#ffd594',601)
        for(let s of [-1,1]){
          const x=w/2+s*368
          line(c,[[x,268],[x+s*34,174],[x,98]],5,'#c5d5a1')
          for(let i=0;i<5;i++){
            const f=i/4
            disc(c,x+s*(13+17*sin(f*PI)),141+116*f,30,9,s*(i%2?.76:-.53),'#b8d28c')
          }
          posy(x+s*17,108,38,-.29,petal)
          posy(x-s*26,161,26,.83,gold)
          posy(x+s*58,194,25,-.73,ivory)
        }
      }else if(k<crate){
        rect(c,0,0,w,h,'#fff2d0')
        c.lineWidth=3;c.strokeStyle='#be9068';c.strokeRect(7,7,w-14,h-14)
        posy(58,h*.5,24,-.19,i%2?petal:gold)
        text(c,tagNames[i-1],286,99,'italic bold 93px serif','#3c3031',383)
        line(c,[[96,117],[w-22,111]],2.8,'#b27a4b6a')
      }else if(k===crate){
        for(let i=0;i<=w;i+=26){
          rect(c,i,0,6,h,'#ebeee5');rect(c,0,i,w,7,'#fffdf7')
          rect(c,0,i+6,w,2,'#aea79c')
        }
      }else if(k===apron){
        rect(c,0,0,w,h,'#eff1e7')
        for(let i=0;i<h;i+=36){
          rect(c,0,i,w,17,'#3864a958');rect(c,i,0,17,h,'#3864a958')
          rect(c,i+26,0,2,h,'#274c8766');rect(c,0,i+27,w,2,'#274c8766')
        }
        for(let x=0;x<w;x+=2)rect(c,x,0,1,h,'#f7eadd58')
        for(let y=0;y<h;y+=2)rect(c,0,y,w,1,'#d3e3e644')
      }else if(k===straw){
        rect(c,0,0,w,h,'#af8a53')
        for(let j=0;j<82;j++)for(let i=0;i<30;i++){
          const x=i*17+(j%2)*8,y=j*6
          line(c,[[x-4,y+4],[x+4,y-1],[x+10,y]],5,r()<.47?'#d9bb79':'#fad98c')
          line(c,[[x-1,y+4],[x+6,y+1]],1.3,'#7a5f3e')
        }
      }else if(k===trim){
        rect(c,0,0,w,h,'#8b1e4d')
        for(let x=0;x<w+32;x+=72){
          for(let d of [18,123])line(c,[[x-35,d],[x+31,d]],6.1,'#fa9d55')
          posy(x,68,26,.53,x%144?ivory:gold)
          disc(c,x+36,68,12,7,.48,'#acc872')
          line(c,[[x-36,48],[x,31],[x+36,48]],4.1,'#78ad99')
        }
      }else{
        // Fine, irregular reflecting creases for the clear flower sleeves.
        rect(c,0,0,w,h,'#141620')
        for(let i=0;i<60;i++){
          const x=w*r(),y=r()*h
          line(c,[[x+(r()-.5)*64,0],[x,y],[x+(r()-.5)*66,h]],.8+6*r(),'#fff9e354')
        }
        for(let j=0;j<2;j++)for(let i=0;i<11;i++){
          const x=i*91+45
          posy(x,j*174+83,9,-.31,'#f6ece9')
        }
      }
      c.restore()
    })
    for(let i=0;i<18200;i++)rect(c,1536*r(),1536*r(),.4+1.7*r(),.4+1.37*r(),i%2?'#59381327':'#fffaf64f')
  })
}

const MATTE=0,PETAL=1,GREEN=2,ENAMEL=3,METAL=4,CLOTH=5,SATIN=6,CLEAR=7,DEW=8
function marketFinish(uniforms,clear){
  const m=new T.ShaderMaterial({
    uniforms,transparent:clear,depthWrite:!clear,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 pigment;
      attribute vec2 detail;
      uniform float time;
      varying vec3 tint,N,V,P;
      varying vec2 lookup;
      varying float finish;
      void main(){
        vec3 p=position;
        float t=time*1.37;
        finish=detail.x;
        // The stems lean with the flowers. The tie points remain stationary.
        float breeze=sin(t+p.x*1.736+p.z*.46)+.36*cos(2.46*t+p.z*1.46);
        float w=detail.y;
        if((finish>.5&&finish<2.5)||finish>7.5)w+=.012*smoothstep(.756,1.95,p.y);
        p.x+=w*breeze;
        p.z+=w*.41*sin(1.68*t+p.x*.27+p.y);
        P=p;
        vec4 world=modelMatrix*vec4(p,1.);
        V=cameraPosition-world.xyz;
        N=mat3(modelMatrix)*normal;
        lookup=uv;tint=pigment;
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,
    fragmentShader:`
      uniform sampler2D garden;
      uniform sampler2D painted;
      varying vec3 tint,N,V,P;
      varying vec2 lookup;
      varying float finish;
      void main(){
        vec4 texel=vec4(1.);
        // As the eye approaches the central bouquet only, resolve the
        // texture on the next row more softly than the petals in focus.
        float focus=1.-smoothstep(1.05,1.64,length(cameraPosition-vec3(44.676,1.305,17.626)));
        float distanceToEye=length(V);
        float behind=focus*smoothstep(1.19,1.84,distanceToEye);
        if(lookup.x>=1.5)texel=texture2D(painted,lookup-vec2(2.,0.));
        else if(lookup.x>=0.)texel=texture2D(garden,lookup,1.264*behind);
        if(texel.a<.348)discard;
        // A filtered cut-out also averages the blank texels outside its
        // silhouette. Restore the pigment before lighting the thin stems.
        texel.rgb=min(vec3(1.),texel.rgb*(1.+.62*(1./texel.a-1.)));
        vec3 n=normalize(N);
        vec3 v=normalize(V);
        if(dot(n,v)<0.)n=-n;
        vec3 sun=vec3(-.559,.727,.398);
        vec3 bounced=vec3(.992,.95,.869);
        float view=clamp(dot(n,v),0.,1.);
        float rim=pow(1.-view,3.);
        float light=dot(n,sun);
        float spec=max(0.,dot(n,normalize(sun+v)));
        float horizon=.5+.5*n.y;
        vec3 base=tint*texel.rgb;
        float floorAO=.498+.502*smoothstep(.01,.61,P.y);
        float ambient=.464+.278*horizon;
        vec3 color=base*(ambient*bounced+max(light,0.)*vec3(.46,.408,.34));
        if(finish>.5&&finish<1.5){
          // Light crossing a petal picks up its pigment, especially at
          // turned edges. Avoid the hard black underside of an opaque card.
          color=base*(vec3(.67,.645,.649)+.159*n.y+.317*max(0.,light));
          color+=base*(.16*abs(min(light,0.))+.32*rim);
          color+=sqrt(base)*(.081*rim+.073*pow(spec,28.));
        }else if(finish>1.5&&finish<2.5){
          color+=base*.25*abs(min(0.,light))+.072*pow(spec,37.)*vec3(.94,1.,.78);
          color+=rim*vec3(.012,.017,.009);
        }else if(finish>2.5&&finish<4.5){
          vec3 r=reflect(-v,n);
          float strip=exp(-abs(r.y-.17)*8.);
          float glint=.143+.741*pow(max(0.,sin(r.x*21.+r.z*26.)),9.);
          float metal=step(3.5,finish);
          vec3 sky=mix(vec3(.148,.096,.053),vec3(.346,.481,.609),smoothstep(.0,.4,r.y));
          color=mix(color,sky,metal*.323+rim*.157);
          color+=vec3(1.,.974,.92)*(strip*glint*(.125+.48*metal)+pow(spec,48.)*.349);
        }else if(finish>4.5&&finish<5.5){
          color=base*(vec3(.816,.763,.692)+.23*light+.24*abs(n.y));
        }else if(finish>5.5&&finish<6.5){
          color+=sqrt(base)*(.229*rim+.34*pow(spec,17.));
        }
        color*=floorAO;
        float alpha=smoothstep(.335,.68,texel.a);
        if(finish>7.5){
          vec3 r=reflect(-v,n);
          float gleam=pow(max(dot(n,normalize(sun+v)),0.),15.);
          vec3 glint=mix(vec3(.286,.125,.102),vec3(.833,.944,1.),smoothstep(.11,.37,r.y));
          color=base*(.42+.473*max(-light,0.))+glint*(.127+.51*rim)+2.04*gleam;
        }else if(finish>6.5){
          float folds=texel.r;
          alpha=.088+.677*rim+1.08*folds+.23*pow(spec,16.);
          color=vec3(.834,.925,.976)+.145*folds;
        }
        color=mix(color,vec3(.211,.232,.193),behind*.087);
        float haze=smoothstep(3.,39.,distanceToEye);
        color=mix(color,vec3(.463,.466,.429),haze*.16);
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  m.forceSinglePass=true
  m.alphaToCoverage=!clear
  if(!clear)m.onBeforeCompile=(shader,renderer)=>{
     // Retain feathered plant edges on multisample surfaces. A single
     // sample has no coverage mask and the opaque layer must stay opaque.
     if(!renderer.getContext().getContextAttributes()?.antialias){
        shader.fragmentShader=shader.fragmentShader.replace('vec4(color,alpha)','vec4(color,1.)')
     }
  }
  return m
}


const white=0xffffff
const spruce=0x185534,foliage=0x47852d,lime=0x7caf34
const timber=0xa56942,darkWood=0x693f2e,oak=0xc68b56
const iron=0x747875,brass=0xc4964f,zinc=0xbac4c8
const blue=0x2957aa,teal=0x13666b,slate=0x254762
const ruby=0xec1743,rosePink=0xff5682,sunYellow=0xffbf17,cream=0xfff9df
const uv4=[[0,0],[1,0],[1,1],[0,1]]
function bin(){
  return {xyz:[],normal:[],ink:[],uv:[],attr:[],index:[]}
}
function geometry(group,uniforms){
  const opaque=bin(),clear=bin(),ao=bin(),colors=new Map(),blooms=[]
  let ox=0,oz=0,co=1,si=0
  function frame(x,d,angle=0){
    ox=x-origin[0];oz=-d-origin[2];co=cos(angle);si=sin(angle)
  }
  function vertex(b,p,n,color,material,texture,u,v){
    b.xyz.push(ox+co*p[0]+si*p[2],p[1],oz+co*p[2]-si*p[0])
    b.normal.push(co*n[0]+si*n[2],n[1],co*n[2]-si*n[0])
    // Shade from the poles, canvas and display: front edges receive open
    // sky while the inside faces pick up warm light through the parasol.
    const edge=clamp(.64*p[2]+.34*abs(p[0])+.166*p[1]-.213)
    const inside=clamp((2.27-p[1])*2.7)
    const canopy=b===ao?1:mix(1,.48+.52*edge,inside)
    const f=(p[3]??1)*canopy
    if(!colors.has(color))colors.set(color,new T.Color(color))
    const c=colors.get(color)
    b.ink.push(c.r*f,c.g*f,c.b*f)
    b.attr.push(material,p[4]??0)
    if(b===ao)b.uv.push(u,v)
    else if(texture<0)b.uv.push(-1,-1)
    else if(texture<16){
      b.uv.push((texture%4*512+4+504*u)/2048,1-(Math.floor(texture/4)*512+4+504*(1-v))/2048)
    }else{
      const [x,y,w,h]=artUV[texture-16]
      b.uv.push(2+(x+1+(w-2)*u)/1536,1-(y+1+(h-2)*(1-v))/1536)
    }
  }
  function face(points,color,material=MATTE,tex=-1,uv=uv4,b=material===CLEAR?clear:opaque){
    const n=unit(cross(sub(points[1],points[0]),sub(points.at(-1),points[0])))
    const a=b.xyz.length/3
    for(let i=0;i<points.length;i++){
      const t=uv[i%4]
      vertex(b,points[i],n,color,material,tex,t[0],t[1])
      if(i>=2)b.index.push(a,a+i-1,a+i)
    }
  }
  function patch(nx,ny,fn,ink,m=MATTE,tex=-1,uv=null){
    const b=m===CLEAR?clear:opaque,base=b.xyz.length/3,k=nx+1,points=[]
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)points.push(fn(i/nx,j/ny,i,j))
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const a=i+j*k
      const u=sub(points[i<nx?a+1:a],points[i>0?a-1:a])
      const v=sub(points[j<ny?a+k:a],points[j>0?a-k:a])
      // At the apex a whole edge of a canvas section meets in one
      // point. Take the transverse tangent from the next row instead.
      const collapsed=!u[0]&&!u[1]&&!u[2]
      const adjacent=j<ny?a+k:a-k
      const tangent=collapsed?sub(points[i<nx?adjacent+1:adjacent],points[i>0?adjacent-1:adjacent]):u
      const n=unit(cross(tangent,v))
      const s=uv?uv(i/nx,j/ny):[i/nx,j/ny]
      vertex(b,points[a],n,ink,m,tex,s[0],s[1])
      const id=base+a
      if(i<nx&&j<ny){
        if(!collapsed)b.index.push(id,id+1,id+k+1)
        b.index.push(id,id+k+1,id+k)
      }
    }
  }
  function pipe(points,r,ink,m=MATTE,n=6,cap=false,tex=-1){
    const last=points.length-1,sections=[]
    let axis
    for(let i=0;i<=last;i++){
      const dir=unit(sub(points[min(last,i+1)],points[max(0,i-1)]))
      if(i===0)axis=abs(dir[1])>.901?front:up
      const v=unit(cross(dir,axis)),u=cross(v,dir)
      axis=u
      const radius=Array.isArray(r)?r[i]:r
      sections.push(series(n,t=>{
        const q=plus(plus(points[i],u,cos(t*tau)*radius),v,sin(t*tau)*radius)
        q[3]=points[i][3]??1
        return q
      }))
    }
    patch(n,last,(u,v,i,j)=>sections[j][i],ink,m,tex,(a,b)=>[b,a])
    if(cap)for(let j of [0,last])face(sections[j].slice(0,n),ink,m)
  }
  const rod=(p,q,r,ink,m=MATTE,n=5)=>pipe([p,q],r,ink,m,n)
  function lathe(p,profile,ink,m=MATTE,n=14,tex=-1){
    patch(n,profile.length-1,(u,v,i,j)=>{
      const [y,r,f=1]=profile[j]
      return [...radial(p,u*tau,r,y),f]
    },ink,m,tex)
  }
  function box(p,w,h,d,ink,tex=-1,a=0,m=MATTE){
    const rot=(x,y,z)=>vec(p,cos(a)*x*w/2+sin(a)*z*d/2,y*h/2,cos(a)*z*d/2-sin(a)*x*w/2)
    const pt=(x,y,z)=>[...rot(x,y,z),y<0?.69:1.04]
    for(let s of [-1,1]){
      face([pt(-1,-1,s),pt(1,-1,s),pt(1,1,s),pt(-1,1,s)],ink,m,tex)
      face([pt(-1,s,1),pt(1,s,1),pt(1,s,-1),pt(-1,s,-1)],ink,m,tex)
      face([pt(s,-1,1),pt(s,-1,-1),pt(s,1,-1),pt(s,1,1)],ink,m,tex)
    }
  }
  function panel(p,w,h,tex,ink=white,a=0,m=MATTE){
    const point=(x,y)=>vec(p,cos(a)*x*w/2,y*h/2,-sin(a)*x*w/2)
    face([point(-1,-1),point(1,-1),point(1,1),point(-1,1)],ink,m,tex)
  }
  function shade(p,w,d){
    face([vec(p,-w,0,d),vec(p,w,0,d),vec(p,w,0,-d),vec(p,-w,0,-d)],0x181720,MATTE,-1,uv4,ao)
  }
  // The arrangement is rigid except for a few millimetres of breeze.
  // Estimate the soft occlusion from nearby blooms once, in local space.
  function occluder(center,radius,firstIndex){
    blooms.push({center,radius,firstIndex,lastIndex:opaque.xyz.length})
  }
  function shadeRoseBowl(){
    const {xyz,ink}=opaque
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
      if(x<.277||x>1.077||y<.759||y>1.59||z<.362||z>1.174)continue
      let direct=0,ambient=0
      for(let j=0;j<blooms.length;j++){
        const {center,radius,firstIndex,lastIndex}=blooms[j]
        if(i>=firstIndex&&i<lastIndex)continue
        const dx=center[0]-x,dy=center[1]-y,dz=center[2]-z
        const d2=dx*dx+dy*dy+dz*dz
        if(d2>.261)continue
        const solid=radius*radius/(d2+radius*radius)
        ambient+=solid
        const t=dx*(-.559)+dy*.727+dz*.398
        if(t<.001)continue
        const falloff=radius+.284*t
        const hit=1-(d2-t*t)/(falloff*falloff)
        direct=max(direct,hit*radius/(radius+t*.72))
      }
      const value=1-.48*direct-.218*min(1,ambient*.61)
      ink[i]*=value;ink[i+1]*=value;ink[i+2]*=value
    }
  }
  function attach(b,m,label){
    const g=new T.BufferGeometry()
    const put=(key,x,n=3)=>g.setAttribute(key,new T.Float32BufferAttribute(x,n))
    put('position',b.xyz);put('normal',b.normal);put('uv',b.uv,2)
    put(b===ao?'color':'pigment',b.ink);put('detail',b.attr,2);g.setIndex(b.index)
    const obj=new T.Mesh(g,m)
    obj.name=label
    obj.userData.dynamic=true
    if(b===ao)obj.renderOrder=1
    if(b===clear)obj.renderOrder=2
    group.add(obj)
  }
  function finish(){
    const stamp=map(128,128,c=>{
      const shadow=c.createRadialGradient(64,64,0,64,64,64)
      for(let [v,t] of [[0,'#000d'],[.35,'#000a'],[.62,'#0006'],[1,'#0000']])shadow.addColorStop(v,t)
      rect(c,0,0,128,128,shadow)
    })
    attach(opaque,marketFinish(uniforms,false),'Flores • puestos, cubos y ramos')
    attach(ao,new T.MeshBasicMaterial({map:stamp,vertexColors:true,transparent:true,depthWrite:false,opacity:.8}),'Sombras de los parasoles')
    attach(clear,marketFinish(uniforms,true),'Envoltorios transparentes')
  }
  return {frame,face,patch,pipe,rod,lathe,box,panel,shade,finish,occluder,shadeRoseBowl,cursor:()=>opaque.xyz.length}
}


// All hero blooms grow along a stem axis. Curvature, radial spread and
// height vary continuously from the inner petals to the guard petals.
function botanical(g,r){
  const {patch,face,pipe,rod}=g
  function leaf(p,direction,length,width,color,detail=false){
    const d=unit(direction)
    const across=unit(cross(d,abs(d[2])<.88?front:up))
    const n=unit(cross(across,d))
    const bend=.1+r()*.18,twist=r()-.5
    patch(2,detail?6:3,(u,v,i,j)=>{
      const x=u*2-1,profile=.011+sin(PI*v)**.78*(1.29-.58*v)
      const ripple=detail&&j%2?.896:1
      const h=bend*sin(PI*v)-.16*v*v+.034*x*twist
      const q=plus(p,d,length*v)
      const point=plus(plus(q,across,width*profile*x*ripple),n,h*length-width*.246*abs(x)*profile)
      return [...point,(.46+.7*v)*(i===1?1.17:.973)]
    },color,GREEN,LEAF)
  }
  function stem(p,t,count=2,detail=false){
    const thickness=detail?.0039:.0026
    const d=sub(t,p),off=r()*tau
    const bend=radial(lerp(p,t,.51),off,.009+.017*r())
    if(detail)pipe([p,bend,t],[thickness*1.27,thickness,thickness*.84],spruce,GREEN,5)
    else rod(p,t,thickness,foliage,GREEN,3)
    for(let i=0;i<count;i++){
      const f=.27+.64*(i+r()*.6)/count
      const q=detail?(f<.51?lerp(p,bend,f/.51):lerp(bend,t,(f-.51)/.49)):plus(p,d,f)
      const a=off+i*golden
      const width=detail?.029:.02
      leaf(q,[cos(a),.17+r()*.72,sin(a)],.077+.071*r(),width*(.9+.46*r()),i%2?spruce:foliage,detail&&i===1)
    }
  }
  function calyx(b,R,number){
    for(let i=0;i<number;i++){
      const a=tau*i/number
      const foot=b(a,.08*R,-.1*R)
      const ridge=b(a,.43*R,.085*R)
      const tip=b(a+.17,.96*R,.41*R)
      for(let h of [-1,1])face([foot,b(a+h*.5,.47*R,.14*R),tip,ridge],h>0?spruce:foliage,GREEN)
    }
  }
  // Tiny domes sit directly on the bloom mesh. Interpolating inside a
  // single triangle keeps even the smallest beads in contact with a fold.
  const dew=rnd(36719)
  function drop(petal,color,axis,segments){
    const i=1+Math.floor(dew()*(segments-2))
    const a=petal(i/segments,.75),b=petal(i/segments,1),c=petal((i+1)/segments,1)
    const point=lerp(lerp(a,b,.23+.55*dew()),c,.16+.52*dew())
    let normal=unit(cross(sub(b,a),sub(c,a)))
    if(normal[0]*axis[0]+normal[1]*axis[1]+normal[2]*axis[2]<0)normal=normal.map(x=>-x)
    const radius=.00072+.00176*dew()**1.75
    const local=polar(point,normal)
    patch(6,3,(u,v)=>local(tau*u,radius*cos(1.556*v),radius*.784*sin(1.556*v)),color,DEW)
  }
  function rose(p,axis,R,color,full=true,bud=false){
    const first=g.cursor()
    const polarPoint=polar(p,axis),n=full?21:11,angle=tau*r()
    const opened=bud?.68:.89+r()*.21
    const lift=bud?1.29:.94+.2*r()
    for(let i=0;i<n;i++){
      const f=(i+.46)/n
      const az=angle+i*golden+.14*r()
      const wide=1.37-.527*f+.116*r()
      const reach=(.064+1.036*f**.83)*opened
      const height=lift*(1.33+.282*sin(PI*f)-.198*f+.143*r())
      const asymmetry=.14*(r()-.35),lip=(.14+.234*r())*f
      const chroma=.87+.29*r()
      const segments=!full?3:f>.45?8:6
      const petal=(u,v)=>{
        if(full)v=1-(1-v)**1.37
        const x=u*2-1,turn=az+wide*x+(1.27-.76*f)*(1-v)
        const roll=v**6
        const scallop=.047*sin(az*2.1+15*u)+.023*cos(az+29*u)
        const curl=.218*sin(v*PI)+lip*roll+.022*sin(az+12*u)*v*v
        const rad=R*reach*(.107+.78*v+curl)*(1-.274*x*x+.09*x)
        const y=R*(v*height*(1-.278*x*x+asymmetry*x)-.64*lip*roll+scallop*roll+.38*(1-v)*(1-f))
        const point=polarPoint(turn,rad,y)
        const ao=(.319+.69*v+.642*roll)*(.578+.467*f)*chroma
        return [...point,ao]
      }
      patch(segments,full?4:3,petal,color,PETAL,VEINS)
      if(full&&f>.53&&dew()<.29)drop(petal,color,axis,segments)
    }
    calyx(polarPoint,R,full?5:3)
    if(full)g.occluder(plus(p,axis,.957*R),R*.925,first)
  }
  function calla(p,axis,R){
    const b=polar(p,axis),rot=.33*r()
    patch(17,6,(u,v)=>{
      const a=(u-.5)*7.39+.54*(1-v)+rot
      const peak=(.5+.5*cos(a))**3
      const d=.22+.31*v+.49*v**3-.257*peak*v**5
      const y=.31+1.24*v+.95*peak*v**2+.11*u
      return [...b(a,R*d*(.91+.15*u),R*y),.43+.74*v]
    },cream,PETAL,VEINS)
    const stalk=b(PI,.086*R,R*1.52)
    pipe([b(0,0,.46*R),stalk,b(PI,.089*R,1.62*R)],[.175*R,.118*R,.017*R],0xffbd1f,PETAL,7,true)
    pipe([b(0,0,-.39*R),b(0,0,.41*R)],[.094*R,.22*R],0x93b54c,GREEN,6)
  }
  function disk(b,R,texture){
    const ring=[...Array(19)].map((_,i)=>b(tau*i/19,R,.03*R))
    for(let i=0;i<19;i++){
      const k=(i+1)%19
      const uv=j=>[.5+.485*cos(tau*j/19),.5+.485*sin(tau*j/19)]
      face([b(0,0,.365*R),ring[i],ring[k]],white,PETAL,texture,[[.5,.5],uv(i),uv(k)])
    }
  }
  function radialFlower(p,dir,R,color,sun=false){
    const b=polar(p,dir),count=sun?37:23,phase=r()*tau
    for(let i=0;i<count;i++){
      const az=i*golden+phase
      const turn=.077*(r()-.5),pitch=r()*.24+.05
      const tip=R*(.82+.212*r()),droop=i%3===1?.275:.099
      const width=sun?.231:.175
      const wide=width*(.82+.39*r())
      patch(2,sun?3:2,(u,v)=>{
        const x=u*2-1,angle=az+turn*v+wide*x*(.07+.99*sin(PI*v)**.56)
        const y=.236*sin(2.92*v)+pitch*v-.08*abs(x)-droop*v*v
        const radius=tip*(.226+v*.814-.127*x*x)
        return [...b(angle,radius,R*y),.59+.8*v]
      },color,PETAL,VEINS)
    }
    disk(b,R*(sun?.426:.249),POLLEN)
    if(sun)calyx(b,R*.69,8)
  }
  function lily(p,axis,R,color){
    const b=polar(p,axis),rot=r()*tau
    for(let i=0;i<6;i++){
      const a=i*PI/3+rot
      const w=i%2?.471:.626
      const h=i%2?.97:1.14
      patch(4,6,(u,v)=>{
        const x=2*u-1
        const theta=a+w*x*(1-v**3)+.076*sin(5*v)
        const d=R*(.042+.88*v**1.35+.081*x*x)
        const height=R*(.93*sin(v*2.43)*h+.096*x*x-.113*v**6+.05*cos(6*x)*v**4)
        return [...b(theta,d,height),.46+.74*v+.096*x]
      },color,PETAL,LILY)
      const to=b(a,.409*R,(1.14+r()*.247)*R)
      pipe([p,b(a,R*.145,R*.82),to],[.003,.0018,.0012],0xb8bc50,PETAL,3)
      pipe([b(a-.251,R*.407,1.151*R),to,b(a+.11,R*.408,R*1.21)],[.003,.0039,.0027],0xa5431d,PETAL,4)
    }
    rod(p,b(0,.088*R,R*1.246),.002,0xc2db71,PETAL,4)
  }
  function fern(p,t,width){
    const arc=plus(lerp(p,t,.46),up,.149)
    const at=u=>lerp(lerp(p,arc,u),lerp(arc,t,u),u)
    pipe([p,at(.5),t],[.006,.004,.0017],0x86a54d,GREEN,4)
    const across=unit(cross(sub(t,p),front))
    for(let j=1;j<=19;j++)for(const s of [-1,1]){
      const v=j*.047+(s<0?0:.011),here=at(v)
      const len=(.33+.64*sin(PI*v))*(.94+.146*r())*width
      const end=plus(at(min(1,v+.166)),across,s*len)
      const l=lerp(here,end,.38),a=unit(sub(t,p))
      face([here,plus(l,a,.019),end,plus(l,a,-.011)],j%3?foliage:spruce,GREEN,LEAF)
    }
  }
  function spray(p,dir,w,h,texture,ink=white,double=true){
    const q=plus(p,dir,h)
    const d=unit(sub(q,p)),a=unit(cross(d,abs(d[2])>.92?up:front))
    const b=cross(d,a)
    const off=r()*.63-.29
    for(let k=0;k<(double?2:1);k++){
      const shift=k*.41*PI+off
      const across=plus(plus([0,0,0],a,cos(shift)),b,sin(shift))
      patch(1,double?2:1,(u,v)=>{
        const t=plus(lerp(p,q,v),across,(u-.5)*w)
        return [...vec(t,0,.038*sin(v*PI),0),.42+.69*v]
      },ink,GREEN,texture)
    }
  }
  function flowerCard(p,axis,R,color,tex,curve=true){
    const d=unit(axis),a=unit(cross(abs(d[1])>.911?front:up,d)),b=cross(d,a)
    const off=tau*r()
    patch(curve?2:1,curve?2:1,(u,v)=>{
      const x=R*(2*u-1),y=R*(2*v-1)
      const X=x*cos(off)-y*sin(off),Y=x*sin(off)+y*cos(off)
      const q=plus(plus(p,a,X),b,Y)
      const depth=curve?.27*(R-(x*x+y*y)/R):0
      const f=.735+.21*sin(off)+.06*(u-v)
      return [...plus(q,d,depth),f]
    },color,PETAL,tex)
  }
  return {stem,leaf,rose,calla,radialFlower,lily,fern,spray,flowerCard}
}


// Timber fittings are higher resolution at the front stall. The canvas
// sections sag between adjacent ribs and meet on a raised stitched seam.
function parasol(g,r,R,edge,tone,hero=false){
  const {patch,pipe,lathe,rod,box,shade}=g
  const pole=[0,0,-.087],apex=edge+.612
  const wood=hero?0xb87042:0x89573d
  box(vec(pole,0,.058,0),.53,.112,.54,0x77736e)
  if(hero){
    lathe(pole,[[0,.126],[.13,.121],[.15,.078],[.175,.058]],iron,METAL,12)
    lathe(pole,[[.14,.045],[apex,.039]],oak,MATTE,11,WOOD)
    lathe(pole,[[edge-.013,.04],[edge-.012,.067],[edge+.004,.068],[edge+.016,.055],
      [edge+.02,.061],[edge+.042,.062],[edge+.061,.076],[edge+.078,.081],
      [edge+.11,.108],[edge+.194,.106],[edge+.228,.076],[edge+.249,.046]],wood,ENAMEL,14)
    lathe(pole,[[edge+.057,.078],[edge+.073,.087],[edge+.092,.087]],brass,METAL,12)
    pipe([vec(pole,.091,edge+.158,.024),vec(pole,.11,edge-.04,.038),vec(pole,.062,edge-.107,.057)],.005,zinc,METAL,5)
    for(let i=0;i<7;i++){
      const p=vec(pole,.105,edge+.149-i*.025,.045)
      rod(vec(p,0,0,-.009),vec(p,0,0,.009),.009,brass,METAL,5)
    }
  }else{
    rod(vec(pole,0,.079,0),vec(pole,0,apex+.02,0),.04,wood,MATTE,8)
    lathe(pole,[[edge,.059],[edge+.12,.098],[edge+.21,.065]],wood,MATTE,8)
  }
  const point=(i,t)=>radial(pole,(i+.5)*PI/4,t*R,apex-(apex-edge)*t)
  for(let i=0;i<8;i++){
    function canvas(u,v){
      const p=lerp(point(i,v),point(i+1,v),u)
      const bow=.041*sin(PI*u)*v
      const flutter=.0048*sin(7*PI*u+i)*v**6
      p[1]+=.022-bow+.026*sin(v*PI)+flutter
      return p
    }
    patch(hero?6:3,hero?4:2,(u,v)=>{
      const shade=.79+.31*v+.04*sin(i*1.11+2.348)
      return [...canvas(u,v),shade]
    },tone,CLOTH,LINEN)
    patch(hero?6:3,1,(u,v)=>vec(canvas(u,1),0,-.027*v,0),tone,CLOTH,LINEN)
    const tip=point(i,1)
    const start=point(i,.034),pivot=point(i,.603)
    if(hero){
      const spine=t=>vec(point(i,t),0,.017*sin(PI*t),0)
      pipe([start,spine(.35),spine(.65),tip],.026,wood,MATTE,5,false,WOOD)
      pipe(series(4,t=>canvas(0,t)),.0043,0xe3c392,CLOTH,4)
      pipe([vec(pole,0,edge+.134,0),pivot],[.031,.023],oak,MATTE,5,false,WOOD)
      const side=unit(cross(sub(tip,start),up))
      rod(plus(pivot,side,-.046),plus(pivot,side,.046),.012,zinc,METAL,6)
      for(let k=0;k<3;k++){
        const center=point(i,.965+.009*k)
        rod(plus(center,side,-.033),plus(center,side,.033),.005,0xcbb799,MATTE,4)
      }
    }else{
      rod(start,tip,.024,timber,MATTE,4)
      rod(vec(pole,0,edge+.113,0),pivot,.019,wood,MATTE,4)
    }
  }
  lathe(pole,[[apex+.013,.097],[apex+.057,.09],[apex+.083,.05],[apex+.131,.039],[apex+.146,.001]],oak,MATTE,hero?12:6)
  shade([0,.003,0],2.05,1.89)
  shade([1.23,.003,-.617],2.27,1.96)
}

// A market pail has a turned rim, rolled grip and a bent wire bail. The
// darker recess at the top is visible only through the forest of stems.
function pail(g,p,R,h,color,detail=false,label=-1){
  const {lathe,face,pipe,rod,panel,shade}=g
  const lip=vec(p,0,h,0)
  const n=detail?18:9
  if(detail){
    lathe(p,[[0,R*.72,.49],[.016,R*.834,.73],[h*.81,R*.964],[h*.828,R*.998],[h*.858,R],[h*.866,R*.967],
      [h*.964,R],[h*.98,R*1.04],[h,R*1.031],[h,R*.943],[h-.047,R*.911,.44]],color,ENAMEL,n,BUCKET)
    const here=(a,y)=>radial(p,a,R*1.029,y)
    pipe(series(12,u=>here(-.076+u*(PI+.15),h*.913-.59*h*sin(PI*u))),.0038,zinc,METAL,5)
    const grip=here(PI/2,h*.324)
    pipe([vec(grip,-.054,0,0),vec(grip,.054,0,0)],.0095,0xe6e6db,ENAMEL,7,true)
    for(let s of [-1,1]){
      const a=vec(p,s*R*.991,h*.907,0)
      rod(a,vec(a,s*.011,0,0),.017,color,ENAMEL,6)
    }
    if(label>=0){
      const y=h*.626,w=R*1.079
      const z=R+.009
      // Tags are hung a little off-level, as on the market buckets.
      for(let s of [-1,1])rod(vec(p,w*.33*s,y+.021,z),vec(p,w*.19*s,h+.016,R*.974),.0018,0xd6b591,MATTE,3)
      panel(vec(p,0,y,z+.001),w,w*.318,tag+label)
    }
  }else lathe(p,[[0,R*.74,.45],[h*.92,R],[h,R*1.041]],color,ENAMEL,n)
  face(series(n-1,(_,i)=>radial(lip,tau*i/n,R*.972,-.034)),0x123d35)
  shade(vec(p,0,.002,0),1.34*R,1.32*R)
  shade(vec(p,.069,.003,-.045),R*1.82,R*1.72)
  return lip
}

function planks(g,x,z,w,d,y,detail){
  const {box,shade,rod}=g
  const count=detail?7:1
  for(let i=0;i<count;i++){
    const u=x+((i+.5)/count-.5)*w
    box([u,y-.025,z],d,.05,w/count-(detail?.008:0),i%2?oak:timber,WOOD,PI/2)
    if(detail){
      const cap=[u,y-.006,z+d*.46]
      rod(cap,plus(cap,up,.007),.0065,iron,METAL,5)
    }
  }
  for(let a of [-1,1])for(let b of [-1,1]){
    const p=[x+w*.419*a,y*.5-.024,z+d*.384*b]
    box(p,.083,y-.048,.084,darkWood,WOOD)
    shade([p[0],.002,p[2]],.13,.126)
  }
  box([x,y-.086,z+d*.397],w*.933,.101,.08,timber,WOOD)
  box([x,y*.45,z],w*.851,.07,.064,darkWood,WOOD)
  shade([x,.002,z],w*.8,d*.83)
}
function crateBox(g,p,w,d,h){
  const {box,face,shade}=g
  box(vec(p,0,.013,0),w,.026,d,0xd5dad8)
  for(let s of [-1,1]){
    for(let t of [-1,1])box(vec(p,s*w*.5,h*.5,t*d*.5),.033,h,.034,0xeeeeea)
    const v=(x,y,z)=>vec(p,x*w*.5,y*h,z*d*.5)
    for(let y of [.19,.94]){
      box(v(0,y,s),w,.041,.029,0xdee2d7)
      box(v(s,y,0),.029,.041,d,0xc3ccc3)
    }
    face([v(-1,.2,s),v(1,.2,s),v(1,.93,s),v(-1,.93,s)],0xf1f0e8,MATTE,crate)
    face([v(s,.2,-1),v(s,.2,1),v(s,.93,1),v(s,.93,-1)],0xe2e3db,MATTE,crate)
  }
  shade(vec(p,0,.002,0),w*.747,d*.823)
}

function bow(g,p,s,color){
  for(let k of [-1,1]){
    g.patch(10,2,(u,v)=>{
      const t=tau*u
      return vec(p,k*s*(.556*(1-cos(t))+.051),s*(.362*sin(t)+.253*(v-.5)+.16*(1-cos(t))),s*(.156*sin(t)+.055*sin(v*PI)))
    },color,SATIN,LINEN)
    g.patch(3,7,(u,v)=>{
      const x=s*(k*(.557*v+.122*sin(v*7.2))+.275*(u-.5))
      const y=s*(-2.23*v+.182*abs(u-.5)*v**8)
      return [...vec(p,x,y,s*(.12+.186*v+.067*sin(v*6.1+u*.26))),1,.021*v*v]
    },color,SATIN,LINEN)
  }
  g.box(vec(p,0,0,.116*s),.339*s,.273*s,.307*s,color,LINEN,0,SATIN)
}
function sleeve(g,p,R,h){
  const {patch}=g
  const phase=p[0]*11
  const wrap=(u,v,outer)=>{
    const a=tau*u+.18*v,flute=cos(7*a+phase)*.045
    const radius=R*(.293+.714*v+flute*v+(outer?.04:0))
    const upper=1+.076*cos(4*a)+.05*cos(7*a)-.195*sin(a)
    const y=h*v*(outer?upper+.116+.027*sin(13*a):upper)
    return [...radial(p,a,radius,y),.67+.34*v+.22*sin(7*a+phase)]
  }
  patch(20,3,(u,v)=>wrap(u,v,false),white,CLOTH,HEARTS)
  patch(24,4,(u,v)=>wrap(u,.37+.63*v,true),white,CLEAR,foil)
  // Gold piping along the edge and a pleated waist below the knot.
  patch(26,1,(u,v)=>radial(wrap(u,.943+.023*v,false),tau*u,.0016),0xffe8ab,SATIN)
  patch(19,1,(u,v)=>radial(wrap(u,.333+.059*v,false),tau*u,.0047),0xf5daa3,SATIN)
  bow(g,vec(p,0,h*.373,R*.656),R*.471,0xfbeaac)
}
function basket(g,p,R,h){
  g.lathe(p,[[0,.67*R,.574],[.044,.88*R],[h-.022,R],[h,R*.982],[h,R*.865]],0xf0cf95,MATTE,17,straw)
  for(let k=0;k<12;k++){
    const a=tau*k/12
    g.rod(radial(p,a,R*.861,.018),radial(p,a,R,h),.007,0xa16b3d,MATTE,4)
  }
  const arch=t=>vec(p,cos(PI*t)*R,h+R*1.63*sin(PI*t),-.06*sin(PI*t))
  for(let sign of [-1,1]){
    g.pipe(series(27,t=>vec(arch(t),0,.008*sin(16*PI*t)*sign,.008*cos(16*PI*t)*sign)),.0084,0xd8a566,MATTE,5,false,straw)
  }
  g.shade(vec(p,0,.003,0),R*1.53,R*1.42)
  bow(g,vec(p,0,h*.803,R),.079,0xa51f47)
  return vec(p,0,h,0)
}


// The larger bunches have a domed top with lower, outward-facing blooms.
// A golden-angle spiral keeps the head positions evenly distributed while
// allowing the stems and opening angles to differ.
function cluster(b,r,p,spread,height,count,colors,style,fine=false){
  for(let j=0;j<(fine?8:5);j++){
    const t=j*golden+p[0]*8
    const outer=j>2
    const q=radial(p,t,outer?.105:.052,-.032)
    b.spray(q,[.426*cos(t),outer?.72:.94,.422*sin(t)],spread*(outer?1.33:1.69),height,SPRIG,white,false)
  }
  for(let i=0;i<count;i++){
    const f=sqrt((i+.45)/count),a=i*golden+p[0]*5
    const ca=cos(a),sa=sin(a)
    const size=spread*(.251+.174*r())
    const t=vec(p,spread*f*ca,height*(1-.31*f*f+.212*(r()-.5)),spread*f*sa)
    const axis=[ca*f,.82-.47*f,.57+sa*f]
    const kind=Array.isArray(style)?style[i%style.length]:style
    if(fine)b.stem(vec(p,0,-.05,0),t,i%3===1?1:0)
    b.flowerCard(t,axis,size,colors[i%colors.length],kind,fine&&i%2===0)
  }
}
function sprigs(b,r,p,h,count,tex=MIST,color=white){
  for(let i=0;i<count;i++){
    const a=golden*i+p[0]
    const q=radial(p,a,.054,-.015)
    b.spray(q,[.316*cos(a),.84+.291*r(),.32*sin(a)],.189+.134*r(),h,tex,color,i%3===1)
  }
}
function roses(b,r,p,full){
  const count=full?21:12,spread=full?.198:.189
  const colors=[0xb90728,0xff2b32,0xaf1634,ruby,0xe70724,0xc80621]
  sprigs(b,r,p,full?.477:.674,full?10:15)
  for(let i=0;i<count;i++){
    const f=sqrt((i+.5)/count),a=i*golden+.38
    const x=cos(a)*f,z=sin(a)*f
    const tall=full?.471:.681
    const q=vec(p,x*spread,tall-.104*f*f-.088*z+.029*r(),z*spread)
    const dir=unit([x*.661+.148*sin(i*17),.666-.283*z+.144*sin(i*7),.724+.529*z])
    let color=colors[i%colors.length]
    if(full){
      if(x>.291&&z>.01)color=i%2?0xffccac:0xffe890
      else if(z>.456||x>.571)color=i%2?0xff7699:0xff4677
    }
    b.stem(vec(p,x*.084,-.026,z*.084),q,full?3:2,full)
    b.rose(q,dir,(full?.049:.041)+r()*.009,color,full,!full&&i%4===2)
  }
  for(let i=0;i<9;i++){
    const a=i*golden,v=radial(p,a,.11,.154)
    b.leaf(v,[cos(a),.17+.48*r(),sin(a)],.121,.037,i%3?foliage:spruce,true)
    b.leaf(v,[cos(a+.54),-.13,sin(a+.54)],.136,.031,0x507e34,true)
  }
}
// Baby's breath at the camera-facing edge of the display has fine forks,
// irregular clusters, individual ivory petals and pale ochre centres.
function babyBreath(g,p,t,r){
  const pen=(u,v,d)=>g.rod(u,v,d,0x789142,GREEN,3)
  function floret(q,d,R){
    const point=polar(q,d)
    for(let j=0;j<5;j++){
      const a=j*tau/5
      const tip=point(a,R*(.79+.231*r()),R*(.157+.32*r()))
      g.face([q,point(a-.49,R*.76,R*.25),tip,point(a+.59,R*.73,R*.21)],j%2?0xfff2dd:0xf8f8ea,PETAL)
    }
    g.face([0,2.09,4.18].map(a=>point(a,R*.375,R*.19)),0xe3bb53,PETAL)
  }
  const turn=r()*tau
  const joint=lerp(p,t,.674)
  pen(p,joint,.00142)
  for(let k=0;k<4;k++){
    const a=golden*k+turn
    const from=lerp(p,joint,.824+.176*r())
    const end=k?radial(t,a,.048+r()*.031,-.048-r()*.063):t
    if(!k)pen(joint,end,.00095)
    else pen(from,end,.00087)
    for(let j=0;j<5;j++){
      const b=golden*j+a
      const base=lerp(k?from:joint,end,.492+r()*.463)
      const q=j?radial(end,b,.006+.019*r(),.016-.037*r()):end
      if(j)pen(base,q,.00057)
      floret(q,[cos(b)*.61,.37+.36*r(),.74+.38*sin(b)],.0037+.0033*r())
    }
  }
}

function beneathRoses(g){
  const r=rnd(17384)
  const herb=botanical(g,r)
  // Wispy branches and leaves around the roses and extending beyond the
  // silhouettes of the pails. Their supports start inside the buckets.
  const p=[.646,.816,.786]
  for(let [x,y,z] of [[-.26,.51,-.06],[-.213,.436,.088],[-.117,.325,.229],
    [.107,.326,.21],[.214,.474,.078],[.254,.447,-.032],[.07,.633,-.184],[-.159,.614,-.143]]){
    babyBreath(g,vec(p,x*.381,0,z*.43),vec(p,x,y,z),r)
  }
  const base=[[.646,.84,.786],[.669,.859,.224],[1.16,.815,.776],[-.652,.796,.786],
    [1.185,.89,.216],[-1.165,.771,.789],[-.718,.856,.215],[-1.21,.857,.217]]
  for(let j=0;j<base.length;j++){
    const p=base[j],a=p[0]*12
    for(let i=0;i<12;i++){
      const yaw=i*golden+a
      const origin=radial(p,yaw,.088+.068*r(),-.038)
      const length=.089+r()*.193
      const apex=radial(origin,yaw,.046+.115*r(),length)
      g.rod(origin,apex,.00232,spruce,GREEN,3)
      for(let k of [-1,1]){
        const dir=yaw+.865*k
        const start=k<0?lerp(origin,apex,.587):apex
        herb.leaf(start,[cos(dir),-.09+.71*r(),sin(dir)],.066+.053*r(),.017+.027*r(),
          [0x244729,0x346931,0x4b8b3f,0x1e5834,0x548724][(i+j)%5])
      }
    }
  }
  // Fan of leaves behind the displays: the long blades frame the hat.
  for(let s of [-1,1]){
    const p=[s*.65,.876,.207]
    for(let i=0;i<6;i++){
      const t=i/5
      const length=.889-.133*t+.056*r()
      const dir=[-s*(.528-.47*t),length,-.466+.394*t]
      if(i%2)herb.spray(p,dir,.31,1.05,FERN,white,false)
      else herb.fern(p,plus(p,dir),.166)
    }
  }
}
function tiedBunch(g,b,r,p,s){
  const base=vec(p,s*.078,-.038,.039*s)
  sleeve(g,base,.106,.325)
  for(let j=0;j<6;j++){
    const a=j*golden
    const f=j===0?.091:.072
    const q=radial(base,a,j?f:.008,.352+.034*r()-.042*sin(a))
    b.stem(base,q,1)
    b.rose(q,[.48*cos(a),.84,.36+.62*sin(a)],.038,s<0||j%3?ruby:cream,false,j%3===2)
  }
  sprigs(b,r,base,.413,3)
}
function sunflowers(b,r,p){
  for(let i=0;i<8;i++){
    const a=i*golden,rad=i?.219:.03
    const tip=radial(p,a,rad,.736+.18*cos(2*a)-.076*sin(a)+r()*.112)
    const base=radial(p,a,.066,-.024)
    b.stem(base,tip,3,true)
    b.leaf(lerp(base,tip,.69),[cos(a),.27,sin(a)],.141,.057,foliage,true)
    b.radialFlower(tip,[.721*cos(a),.08+.53*r(),.82+.409*sin(a)],.093+.018*r(),i%3?sunYellow:0xff9817,true)
  }
}
function cartuchos(b,r,p){
  for(let j=0;j<11;j++){
    const a=j*golden,f=sqrt((j+1)/11)
    const q=radial(p,a,.157*f,.353+.162*(1-f)-.1*sin(a)+r()*.035)
    b.stem(radial(p,a,.064,-.022),q,1)
    b.calla(q,unit([.41*cos(a),.749-.4*sin(a),.67+.391*sin(a)]),.049+r()*.015)
  }
  for(let i=0;i<9;i++){
    const a=i*golden
    b.leaf(radial(p,a,.114),[cos(a),1.84,sin(a)],.381,.049,foliage,true)
  }
}
function azucenas(b,r,p){
  for(let j=0;j<6;j++){
    const a=j*golden+.33
    const q=radial(p,a,.227,.689+.196*sin(2*a)-.06*sin(a))
    b.stem(radial(p,a,.059,-.03),q,4,true)
    b.lily(q,[.73*cos(a),.42,.69+.68*sin(a)],.108+.016*r(),j%3?0xff96ae:0xffebe2)
    b.leaf(lerp(p,q,.734),[cos(a),1.06,sin(a)],.154,.027,foliage,true)
  }
}
function floorDisplay(g,b,r,s){
  const p=[s*1.119,.005,1.264]
  const lip=pail(g,p,.176,.28,s>0?0x266d56:slate,true)
  const stalk=vec(lip,0,0,-.029)
  for(let i=0;i<6;i++){
    const a=.64+i*.393
    const q=vec(stalk,.563*cos(a),.571*sin(a),.053)
    if(i%2===1)b.fern(stalk,q,.127)
    else b.spray(stalk,unit(sub(q,stalk)),.264,.618,FERN,white,false)
  }
  sprigs(b,r,lip,.55,6,s>0?SOLIDAGO:MIST,s>0?0xffda2a:white)
  cluster(b,r,lip,.165,.281,19,s>0?[cream,sunYellow]:[white,cream],DAISY,true)
  for(let i=0;i<6;i++){
    const t=i/5,q=vec(lip,s*(.211-t*.362),.16+.547*t,.128)
    b.stem(lip,q,1)
    b.rose(q,[.226*s,.16,1],.047,s>0?ruby:cream,false)
    const start=lerp(lip,q,.813)
    const petal=botanical(g,rnd(6335+i))
    petal.leaf(start,[s*.36,.073,1],.109,.036,spruce,true)
    petal.leaf(start,[s*.81,.62,.23],.09,.031,foliage,true)
    petal.leaf(start,[-s*.482,.366,.36],.079,.021,0x457833,true)
    if(i%2===0)babyBreath(g,radial(lip,i,.041),vec(q,s*.093,.069,-.04),rnd(768+i))
  }
  bow(g,vec(lip,0,.046,.174),.084,s>0?0xeee0b8:0xa12968)
}

function loosePetal(g,r,p,R,c){
  const a=tau*r(),k=.69+.31*r()
  g.patch(2,1,(u,v)=>{
    const w=(u-.5)*R*(.26+.57*v),l=(v-.5)*R
    return vec(p,cos(a)*w-sin(a)*l,R*(abs(u-.5)*.14+v*k*.21),sin(a)*w+cos(a)*l)
  },c,PETAL,VEINS)
}
function cleanup(g,r){
  const p=[-.058,.008,1.415]
  crateBox(g,p,.544,.369,.228)
  g.box(vec(p,0,.074,0),.51,.116,.33,0x983443)
  for(let i=0;i<112;i++){
    const q=vec(p,.467*(r()-.5),.131+r()*.056,.304*(r()-.5))
    loosePetal(g,r,q,.036+.028*r(),[ruby,ruby,0xff909f,cream,0xa71940][i%5])
  }
  for(let i=0;i<73;i++){
    const q=[(r()-.5)*3.41,.006+.003*r(),1.087+1.067*r()**1.81]
    loosePetal(g,r,q,.018+.048*r(),[ruby,cream,rosePink,foliage,spruce][i%5])
    if(i%4===1)g.rod(q,radial(q,tau*r(),.18*r()+.041),.0032,spruce,GREEN,3)
  }
  for(let i=0;i<6;i++){
    const x=-.39+.091*i
    const p=[x,.009,1.061+.048*r()]
    g.pipe([p,vec(p,.061,.161,.08),vec(p,.087,.291,.061)],[.003,.004,.003],i%2?spruce:lime,GREEN,3)
  }
}

// A checked apron folded over a seat and a felt hat under the parasol.
function seat(g){
  const {box,patch,lathe,pipe}=g
  for(let s of [-1,1])for(let k of [-1,1])box([s*.189,.225,.153+k*.158],.035,.45,.033,0x398ab3)
  box([0,.451,.153],.45,.068,.41,0x32739b)
  patch(12,7,(u,v)=>{
    const fall=clamp((v-.56)/.44)
    return [(u-.5)*.484,.506-fall*.27+.008*sin(21*u),min(.366,-.031+.72*v)+.016*sin(32*u+4*v)*fall]
  },white,CLOTH,apron)
  const p=[-.038,.518,.156],wine=0x9a145c
  lathe(p,[[.001,.091],[.008,.189],[.019,.195],[.026,.189],[.016,.126],[.118,.108],[.136,.092],[.134,.003]],wine,CLOTH,24,LINEN)
  lathe(p,[[.03,.129],[.071,.12]],white,SATIN,20,trim)
  pipe([[.085,.57,.183],[.109,.544,.31],[.094,.472,.376]],.012,wine,SATIN,5)
}

function shawl(g,s){
  // Checked cloth tucked under two pails, with an embroidered border
  // and a short uneven fringe hanging over the edge of the table.
  const width=.862
  function at(u,v){
    const drop=clamp((v-.38)/.62)
    const x=width*(u-.5)+s*.909
    const y=.4365-.327*drop+.016*cos(11*u)*drop*drop-.015*(u-.5)*drop
    const z=min(1.029,.724+v*.81)+(.014+.016*cos(u*34)+.021*sin(u*14.68))*drop
    const shade=.736+.21*cos(34*u)*drop+.139*sin(14.68*u+2)
    return [x,y,z,shade]
  }
  g.patch(28,8,at,white,CLOTH,apron)
  g.patch(28,1,(u,v)=>vec(at(u,.854+.139*v),0,0,.003),white,CLOTH,trim)
  for(let i=0;i<32;i++){
    const q=at((i+.5)/32,1)
    g.rod(q,vec(q,.009*sin(i),-.024+.005*sin(i*3),.008),.0024,i%3?cream:0x8ba8b6,CLOTH,3)
  }
}
function heroStand(g,b,r){
  parasol(g,r,1.709,2.109,0xf9e4bf,true)
  for(let s of [-1,1])planks(g,s*.905,.257,1.019,1.527,.435,true)
  planks(g,0,-.801,2.796,.61,.655,false)
  planks(g,0,.819,.751,.539,.326,false)
  seat(g)
  for(let s of [-1,1])shawl(g,s)
  // Rose bouquets and two ready-wrapped bunches in the front right pails.
  const bin=(x,z,y,R,h,color,label=-1)=>pail(g,[x,y,z],R,h,color,true,label)
  roses(b,r,bin(.646,.786,.435,.194,.411,blue,0),true)
  const wrapped=bin(1.16,.776,.435,.192,.38,blue,3)
  for(let s of [-1,1])tiedBunch(g,b,r,wrapped,s)
  roses(b,r,bin(.669,.224,.435,.193,.44,slate),false)
  const snow=bin(1.185,.216,.435,.19,.46,teal)
  cluster(b,r,snow,.233,.503,28,[white,cream,0xffe0c4],[DAISY,STAR,PUFF],true)
  for(let i=0;i<8;i++){
    const a=i*golden
    const tip=radial(snow,a,.237,.421+.087*sin(3*a))
    const buds=botanical(g,rnd(i+4129))
    buds.stem(snow,tip,1)
    buds.radialFlower(tip,[.58*cos(a),.247,.754+.435*sin(a)],.075+.016*cos(15*a),i%4?cream:0xffc39a)
  }
  sprigs(b,r,snow,.743,12)
  const spike=bin(1.01,-.222,.435,.218,.473,blue)
  sprigs(b,r,spike,.913,15,SOLIDAGO,0xcc8eff)

  cartuchos(b,r,bin(-.652,.786,.435,.187,.363,teal,7))
  const pink=bin(-1.165,.789,.435,.194,.34,blue,4)
  cluster(b,r,pink,.233,.455,32,[0xff80a3,0xdb173c,0xfff6eb],PUFF,true)
  sprigs(b,r,pink,.419,4)
  azucenas(b,r,bin(-.718,.215,.435,.223,.431,blue))
  cluster(b,r,bin(-1.21,.217,.435,.191,.449,teal),.254,.551,34,[ruby,rosePink,0xff7115],STAR,true)
  cluster(b,r,bin(-1.05,-.263,.435,.174,.481,blue),.196,.635,22,[0xb879f7,0xe5a3f1],PUFF)
  sunflowers(b,r,bin(-.841,-.772,.655,.214,.436,blue))

  const clouds=bin(.833,-.765,.655,.21,.463,blue)
  sprigs(b,r,clouds,.696,25)
  for(let i=0;i<4;i++){
    const q=vec(clouds,.45*cos(i*golden),.811-r()*.133,-.23+.41*r())
    b.fern(clouds,q,.132)
  }
  cluster(b,r,bin(-.238,-.793,.655,.232,.378,teal),.299,.57,28,[white,sunYellow,cream],PUFF)
  cluster(b,r,bin(.277,-.755,.655,.189,.418,slate),.229,.545,20,[ruby,0xff4624],[ROSE,STAR])

  const center=basket(g,[0,.326,.811],.228,.198)
  cluster(b,r,center,.208,.281,25,[cream,white,0xffcead],STAR,true)
  for(let i=0;i<7;i++){
    const a=i*golden
    b.radialFlower(radial(center,a,.188,.249+.091*r()),[.44*cos(a),.64,.88+.42*sin(a)],.063,i%2?cream:0xff9d46)
  }
  sprigs(b,r,center,.35,4)
  for(let s of [-1,1])floorDisplay(g,b,r,s)
  beneathRoses(g)
  cleanup(g,r)

  // Hanging panel, drilled timber frame, brass pins and cotton cords.
  const sign=[0,1.847,1.323]
  g.box(sign,.876,.307,.043,darkWood,WOOD)
  g.panel(vec(sign,0,0,.024),.838,.269,board)
  for(let s of [-1,1]){
    g.rod(vec(sign,-.433,s*.143,.019),vec(sign,.433,s*.143,.019),.0081,oak,MATTE,7)
    g.rod(vec(sign,-.425,s*.138,.022),vec(sign,.425,s*.138,.022),.0035,brass,METAL,6)
    g.rod(vec(sign,s*.426,-.148,.019),vec(sign,s*.426,.148,.019),.0066,oak,MATTE,6)
  }
  for(let s of [-1,1]){
    const q=vec(sign,.336*s,.134,0)
    g.pipe([q,vec(q,-s*.021,.116,-.093),[s*.606,2.098,1.477]],.0042,0xc1a478,MATTE,5)
    for(let k of [-1,1]){
      const p=vec(sign,s*.419,k*.132,.019)
      g.rod(p,vec(p,0,0,.012),.006,brass,METAL,7)
    }
  }
}


const colors=[
  [0xb71837,ruby,0xff5b69],[0xff885a,0xff6399,cream],
  [white,cream,0xfbe3a4],[sunYellow,0xff9e16,0xffcf44],
  [0x97acf6,0xd786ec,0x963789],[0xfad9ef,0xee4269,0xea7789]
]
const stands=[
  // x, d, yaw, cloth, canopy radius, front row
  [40.82,-16.84,.026,0xf2eadc,1.673,true],
  [47.24,-16.84,-.043,0xffebd2,1.651,true],
  [37.68,-9.99,-.017,0xf1dbc0,1.592,false],
  [40.8,-9.99,.008,0xebdfca,1.602,false],
  [43.96,-9.99,-.047,0x537e62,1.585,false],
  [47.09,-9.99,.009,0xf9edd8,1.59,false],
  [43.17,-35.61,PI-.02,0xd8936b,1.494,false],
  [46.08,-35.61,PI+.017,0xe8c4a2,1.496,false]
]
function surroundingStalls(g,b,r){
  for(let i=0;i<stands.length;i++){
    const [x,d,a,c,R,near]=stands[i]
    g.frame(x,d,a)
    parasol(g,r,R,1.986+.166*r(),c)
    planks(g,0,.124,2.456,1.394,.463,false)
    planks(g,0,-.779,2.011,.47,.686,false)
    const tone=[blue,teal,slate,blue,0x467aa1,0x7a6f5f]
    const kind=[ROSE,STAR,DAISY,PUFF]
    for(let j=0;j<11;j++){
      const front=j<5,low=j>7
      const z=front?.593:low?1.093:-.719
      const px=front?(j-2)*.479:low?(j-9)*.866:(j-6)*.723
      const radius=front?.188:.2
      const pattern=(i*17+j*13)%colors.length
      const lip=pail(g,[px,front?.463:low?.005:.686,z],radius,.325+.115*r(),tone[(i*3+j)%tone.length])
      const height=front?.386+.183*r():low?.283:.51+.25*r()
      cluster(b,r,lip,.214+r()*.069,height,front?17:21,colors[pattern],kind[(i*5+j)%4])
      if(j%3===0)sprigs(b,r,lip,height+.18,2)
      if(low)b.spray(lip,[px*.353,.957,-.019],.385,height+.21,FERN,white,false)
    }
    if(near){
      crateBox(g,[.487,.005,1.037],.366,.318,.233)
      for(let j=0;j<34;j++){
        const q=[.337+r()*.281,.198+.017*r(),.944+r()*.169]
        loosePetal(g,r,q,.043,j%2?rosePink:cream)
      }
      for(let j=0;j<13;j++){
        const p=[r()*2.41-1.158,.005,.694+r()*1.11]
        loosePetal(g,r,p,.059,[foliage,spruce,cream,ruby][j%4])
      }
    }
  }
}

function craft(scene,solo=false){
  const group=new T.Group()
  group.name='Plaza de las Flores'
  group.position.set(...origin)
  group.userData.dynamic=true
  const uniforms={time:{value:0},garden:{value:floralTexture()},painted:{value:vendorTexture()}}
  const draw=geometry(group,uniforms)
  const b=botanical(draw,rnd(14308))
  draw.frame(origin[0],-origin[2])
  heroStand(draw,b,rnd(7583))
  draw.shadeRoseBowl()
  if(!solo)surroundingStalls(draw,b,rnd(44518))
  draw.finish()
  scene.add(group)
  return {group,uniforms}
}

export function singleStand(scene){
  return craft(scene,true).group
}

export function flores(scene){
  let display
  return function update(p){
    const show=!!(p.south&&(p.d<42||p.t<5.25)||p.inspection&&p.exterior&&(p.walk ? (p.x>16&&p.d<31 || p.d< -30) : p.x>=20&&p.x<56&&p.d> -44&&p.d<2)&&(p.y??0)<23)
    if(show&&!display)display=craft(scene)
    if(display){
      display.group.visible=show
      if(show)display.uniforms.time.value=p.t??0
    }
  }
}

