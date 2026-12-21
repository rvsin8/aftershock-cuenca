// Hand-painted material recipes shared across the access decks and street props.
// All tiles are local, baked once into a single 2K canvas for batched drawing.
import * as T from 'three'
const {PI,sin,cos,pow}=Math
export function surfaces(tex,r){
  const uv={}
  const atlas=tex(2048,2048,(c,res)=>{
    function tile(name,x,y,w,h,fn){
      c.save()
      c.translate(x,y)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      fn(w,h)
      c.restore()
      // Keep filter footprints clear of neighboring strips.
      uv[name]=[(x+3)/res,1-(y+h-3)/res,(w-6)/res,(h-6)/res]
    }
    function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
    function disc(color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
    function ramp(y,h,colors){
      const g=c.createLinearGradient(0,y,0,y+h)
      for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
      return g
    }
    // Edge wear and random chips along painted faces.
    function wear(w,h,n,oxide='#5d3b22a5',edge=true){
      for(let j=0;j<n;j++){
        const x=r()*w,y=(edge&&j%3===0)?(r()<.5?0:h)+(r()-.5)*.19*h:r()*h
        const a=pow(r(),5),l=1+a*11
        if(j%8===0){
          c.beginPath();c.moveTo(x,y)
          c.lineTo(x+l*3,y+(r()-.5)*15);c.lineWidth=r()*1.4+.15
          c.strokeStyle=j%16?'#fff5d33a':'#49382842';c.stroke()
        }
        if(a>.47&&j%4===0)rect('#fbdeac50',x-.5,y+1,l,2.3*a)
        rect(j%4===0?oxide:j%3?'#301e171f':'#fff1e726',x,y,l,1+a*1.4)
        if(a>.7)for(let k=0;k<7;k++)rect(oxide,x+r()*8,y+r()*4-2,r()*4,r()*2)
      }
    }
    function label(text,x,y,font,color,w,align='center'){
      c.textAlign=align;c.fillStyle=color;c.font=font;c.textBaseline='middle'
      c.fillText(text,x,y,w)
    }
    function polygon(color,points){
      c.beginPath();for(const [x,y]of points)c.lineTo(x,y)
      c.closePath();c.fillStyle=color;c.fill()
    }
    // Knots and resin lines distort rings in the surrounding sawn grain.
    tile('wood',0,0,1024,1024,w=>{
      for(let i=0;i<8;i++){
        const y=128*i
        c.save();c.beginPath();c.rect(0,y,w,128);c.clip()
        const hue=23+8*r(),val=45+r()*21,sat=20+r()*16
        rect('hsl('+hue+','+sat+'%,'+val+'%)',0,y,w,128)
        const knots=Array.from({length:1+Math.floor(r()*3)},()=>[r()*w,y+12+104*r(),6+11*r()])
        for(let j=0;j<375;j++){
          const start=r()*w-300,u=y+r()*128,phase=r()*10,len=r()**2*630+r()*74
          c.beginPath()
          for(let x=start;x<=start+len;x+=8){
            let v=u+1.8*sin(x*.012+i+.02*u)+.95*sin(x*.03+i+.02*u)+.25*sin(x*.09+phase)
            for(const [a,b,l] of knots){
              const dy=u-b
              v+=Math.sign(dy)*l*.64*Math.exp(-Math.abs(dy)*.046-((a-x)**2)/(l*l*25))
            }
            c.lineTo(x,v)
          }
          c.lineWidth=.25+r()**4*3.4
          c.strokeStyle=j%5<2?'#462a1428':'#fbe3bd36';c.stroke()
        }
        for(const [a,b,l] of knots)for(let z=1;z>.06;z-=.09){
          c.beginPath();c.ellipse(a,b,z*l*1.4,z*l*.72,-.135,0,PI*2)
          c.fillStyle=z<.4?'#48291b88':'#613c1f21';c.fill()
          c.strokeStyle='#58301144';c.stroke()
        }
        for(let x of [0,w])for(let j=0;j<5;j++){
          let sign=x===0?1:-1,sy=y+r()*128
          polygon('#39221180',[[x,sy],[x+sign*49,sy+1],[x+sign*(51+r()*97),sy+r()*5],[x,sy+1+r()*2]])
        }
        for(let sx of [0,w-97]){
          const g=c.createLinearGradient(sx,0,sx+97,0)
          g.addColorStop(sx?1:0,'#2c140a6e');g.addColorStop(sx?0:1,'#160d0300')
          rect(g,sx,y,97,128)
        }
        rect('#342719a3',0,y,w,4)
        rect('#fff3bb77',0,y+4,w,2)
        rect('#2317118c',0,y+125,w,2)
        for(let a of [16,w-19])for(let b of [y+25,y+100]){
          disc('#5528106b',a,b,7);disc('#302317',a,b,5)
          disc('#999589',a,b,3.7);disc('#4e4d4b',a,b+1,2.4)
        }
        c.restore()
      }
      wear(1024,1024,3200,'#6f58392e',false)
    })
    for(let i=0;i<8;i++)uv['wood'+i]=[3/2048,1-(128*i+126)/2048,1018/2048,124/2048]
    tile('bark',1024,0,1024,512,(w,h)=>{
      rect('#725840',0,0,w,h)
      for(let j=0;j<3900;j++){
        const x=r()*w,y=r()*h,l=11+r()**3*221,f=1+r()**4*19
        c.beginPath();c.moveTo(x,y)
        for(let v=0;v<l;v+=9)c.lineTo(x+5*sin(v*.03+x)+r()*4,y+v)
        c.lineWidth=f;c.strokeStyle=['#2c1d1477','#9778557d','#321e1944','#251616aa','#cfad8291','#4a342b98'][j%6];c.stroke()
      }
      for(let j=0;j<60;j++){
        let a=r()*w,b=r()*h
        for(let k=0;k<24;k++)disc(k%2?'#7475355b':'#83877045',a+r()*33,b+r()*54,r()*9)
      }
      // A few deep ridges and intermittent splits break up the longer grain.
      for(let i=0;i<1150;i++){
        const x=r()*w,y=r()*h,l=8+r()*34,width=.7+r()**2*4
        const v=sin(x)*3
        polygon('#21141098',[[x,y-4],[x+v,y+l*.53],[x-1,y+l],[x+v+width,y+l*.53]])
        polygon('#dbc09541',[[x+width,y-4],[x+v+width,y+l*.53],[x+v+width+2,y+l*.74]])
      }
      wear(w,h,2800,'#2214098b',false)
    })
    tile('metal',1024,512,512,512,(w,h)=>{
      rect(ramp(0,h,['#9ca7af','#edf1ea','#bebfba','#c6ced2','#9aa5ac']),0,0,w,h)
      wear(w,h,3800,'#67472d49')
      for(let j=0;j<200;j++)rect('#54515111',0,r()*h,w,r()*3)
    })
    tile('stone',1536,512,512,512,(w,h)=>{
      rect('#c3c1bc',0,0,w,h)
      for(let j=0;j<14500;j++){
        let n=r(),x=r()*w,y=r()*h
        const rr=(j<260?55:6)*n**3
        disc(j%3===1?'#4943432d':j%3===2?'#6662571f':'#fcf2de55',x,y,rr)
        if(j%3===0&&j>750)rect('#3c2a222d',x,y,rr,1)
      }
    })
    tile('hazard',0,1024,1024,256,(w,h)=>{
      rect(ramp(0,h,['#ffd358','#ec9b16','#ffbd34','#de8709']),0,0,w,h)
      for(let x=-256;x<w+256;x+=256)
        polygon('#1a1f22',[[x,0],[x+128,0],[x-18,h],[x-146,h]])
      for(let j=0;j<13;j++){
        const x=w*r()
        for(let k=0;k<21;k++)rect('#4a1d0813',x+r()*14,0,.5+r()*3,r()*h*.53)
      }
      wear(w,h,1970)
      for(let j=0;j<7;j++){
        const x=r()*w,y=j%2?13+r()*14:h-33+r()*21
        // Peeling retroreflective film exposes the galvanized backing at worn edges.
        for(let i=0;i<59;i++){
          const u=x+r()*44,v=y+r()*7+sin(i)*3
          rect('#fbe3af6b',u,v+.7,r()*4+1,r()*2)
          rect(i%4?'#55301f9e':'#b2aaa09a',u,v,r()*6,r()*3)
        }
      }
      for(let x=0;x<w;x+=8)for(let y=0;y<h;y+=7)disc('#fff6d222',x+y%2*4,y,1.16)
      rect('#6152428a',0,0,6,h);rect('#f1dcc27c',4,0,3,h)
      rect('#ecd5a3a0',0,4,w,3);rect('#553c2984',0,h-9,w,8)
    })
    tile('gold',0,1280,1024,256,(w,h)=>{
      rect(ramp(0,h,['#d78818','#ffc548','#eda120','#f3a420','#b1600f']),0,0,w,h)
      wear(w,h,1910)
      for(let x=0;x<w;x+=4)rect('#fffff31b',x,12,.7,h-24)
    })
    tile('safe',0,1536,1024,256,(w,h)=>{
      rect(ramp(0,h,['#0b6a55','#158663','#005344']),0,0,w,h)
      c.lineWidth=6;c.strokeStyle='#f9fff5';c.strokeRect(13,14,w-26,h-28)
      const white='#faffef'
      label('ZONA SEGURA',580,136,'bold 144px sans-serif',white,773)
      c.save();c.translate(106,128);c.scale(.686,1.018)
      for(let i=0;i<4;i++){
        c.rotate(PI/2)
        polygon(white,[[20,32],[67,32],[52,47],[85,80],[73,92],[40,59],[24,75]])
      }
      for(let i=-1;i<=1;i++){
        const x=23*i,y=i===0?-6:4
        disc(white,x,y-16,8);rect(white,x-9,y-5,18,24)
        for(let sign of [-1,1])rect(white,x+sign*5-3,y+17,6,10)
      }
      c.restore()
      wear(w,h,380,'#0d322b55')
    })
    tile('grille',0,1792,1024,256,(w,h)=>{
      rect('#151413',0,0,w,h)
      for(let j=0;j<=h;j+=28){
        rect(ramp(j,23,['#858981','#3c4645','#596061','#283135']),7,j,w-14,23)
        rect('#cec4ae',10,j+19,w-20,2)
      }
      for(let x=0;x<w;x+=255){rect('#0b090868',x,0,31,h);rect('#69665c',x,0,10,h)}
      wear(w,h,300)
    })
    tile('sign',1024,1024,1024,256,(w,h)=>{
      rect(ramp(0,h,['#252522','#404441','#252726']),0,0,w,h)
      c.lineWidth=4;c.strokeStyle='#b3ac99';c.strokeRect(12,11,w-24,h-22)
      for(let i=0;i<3;i++){
        const x=94+i*310
        polygon('#ffbf28',[[x,26],[x+104,26],[x+194,128],[x+104,230],[x,230],[x+90,128]])
      }
      wear(w,h,1270,'#8c623453')
    })
    tile('grip',1024,1280,1024,256,(w,h)=>{
      rect('#efa11c',0,0,w,h)
      for(let i=-150;i<=w+100;i+=47){
        c.beginPath();c.moveTo(i,0);c.lineTo(i-58,h)
        c.lineWidth=6;c.strokeStyle='#83501763';c.stroke()
        c.beginPath();c.moveTo(i+4,0);c.lineTo(i-54,h)
        c.lineWidth=4;c.strokeStyle='#fff6cb5a';c.stroke()
      }
      for(let j=0;j<23;j++)for(let i=0;i<130;i++){
        disc('#fff7b968',i*9+j%2*4,j*11+1,2.4);disc('#693c177a',i*9+j%2*4,j*11,2.1)
      }
      wear(w,h,1630,'#493216ad',false)
    })
    tile('mesh',1024,1536,256,256,(w,h)=>{
      for(let i=0;i<17;i++){
        rect('#e9decd',16*i-1,0,4,h);rect('#d7cbb2',0,16*i-1,w,3)
      }
    })
    tile('warning',1280,1536,256,256,(w,h)=>{
      rect('#272524',0,0,w,h);rect('#eab02b',5,5,w-10,h-10)
      polygon('#282421',[[128,11],[216,158],[40,158]])
      polygon('#ffce37',[[128,36],[196,147],[60,147]])
      label('!',128,102,'bold 106px sans-serif','#282421',68)
      label('PELIGRO',128,205,'bold 47px sans-serif','#282421',211)
      wear(w,h,270)
    })
    tile('end',1536,1536,256,256,(w,h)=>{
      rect('#8f6444',0,0,w,h)
      for(let j=127;j>0;j-=3){
        c.beginPath()
        for(let i=0;i<=100;i++){
          const a=i*PI/50,l=j+sin(a*13+j*.046)*1.8+r()*.7
          c.lineTo(119+l*cos(a),130+l*sin(a))
        }
        c.closePath();c.fillStyle=j%2?'#c49062':'#a67542';c.fill()
        c.lineWidth=.85;c.strokeStyle='#56311f6c';c.stroke()
      }
      for(let j=0;j<8;j++){
        const a=r()*PI*2
        polygon('#39281c',[[119+140*cos(a),130+140*sin(a)],[119+145*cos(a+.028),130+145*sin(a+.028)],[119+65*cos(a),130+65*sin(a)]])
      }
    })
    tile('arrow',1792,1536,256,256,()=>{
      const pts=[[128,31],[238,129],[238,207],[128,111],[18,207],[18,129]]
      polygon('#ffbd29',pts)
      c.lineWidth=5;c.strokeStyle='#341f13';c.stroke()
      c.globalCompositeOperation='source-atop';wear(256,256,230)
    })
    tile('plate',1024,1792,512,256,(w,h)=>{
      rect('#e1d6b4',0,0,w,h);rect('#354040',7,7,w-14,72)
      label('CUENCA',256,45,'bold 63px sans-serif','#f8f3dc',431)
      label('MANTENIMIENTO',256,120,'bold 53px sans-serif','#253735',470)
      label('SC–04       0178',256,197,'bold 52px monospace','#222921',452)
      wear(w,h,430)
    })
    tile('bolt',1536,1792,256,256,(w,h)=>{
      rect('#6c6560',0,0,w,h)
      disc('#42392e',128,128,127);disc('#a59e8a',128,127,111)
      disc('#544d42',128,134,94);disc('#dcd3bc',128,118,86)
      disc('#818783',128,128,86);disc('#454546',128,129,44)
      wear(w,h,480)
    })
    tile('plain',1792,1792,256,256,(w,h)=>rect('#ffffff',0,0,w,h))
    const im=c.getImageData(0,0,res,res),arr=im.data
    for(let i=0;i<arr.length;i+=4){
      const v=(r()-.51)*33
      arr[i]+=v;arr[i+1]+=v;arr[i+2]+=v
    }
    c.putImageData(im,0,0)
  })
  // Transparent surface stamps share one secondary texture.
  const shade=tex(512,512,c=>{
    const stamp=(name,x,y,paint)=>{
      uv[name]=[(x+2)/512,1-(y+254)/512,252/512,252/512]
      c.save();c.translate(x,y)
      c.beginPath();c.rect(0,0,256,256);c.clip()
      paint();c.restore()
    }
    stamp('shadow',0,0,()=>{
      const g=c.createRadialGradient(128,128,2,128,128,124)
      g.addColorStop(0,'#ffffffda');g.addColorStop(.42,'#ffffff78');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(0,0,256,256)
    })
    stamp('dust',256,0,()=>{
      for(let i=0;i<5800;i++){
        const a=r()*PI*2,d=r()**.63*119
        c.fillStyle=i%6?'#ffffff43':'#ffffff78'
        const l=i%6?r()*2.25:r()**4*6
        c.fillRect(128+d*cos(a),128+d*sin(a),l,1+r()*l)
      }
    })
    stamp('tread',0,256,()=>{
      c.fillStyle='#ffffff47'
      c.beginPath()
      c.ellipse(128,76,94,68,-.02,0,2*PI);c.fill()
      c.beginPath();c.ellipse(134,204,71,39,.02,0,2*PI);c.fill()
      c.globalCompositeOperation='source-atop';c.strokeStyle='#ffffff64';c.lineWidth=7
      for(let i=16;i<260;i+=17){
        c.beginPath();c.moveTo(22,i);c.lineTo(127,i+17);c.lineTo(236,i);c.stroke()
      }
      c.globalCompositeOperation='destination-out'
      for(let i=0;i<1650;i++)c.fillRect(r()*256,r()*256,r()*14,r()*13)
    })
    stamp('soot',256,256,()=>{
      // Debris powder feathers at the perimeter of larger ruptures.
      const g=c.createRadialGradient(128,128,0,128,128,127)
      g.addColorStop(0,'#ffffff50');g.addColorStop(.58,'#ffffff28');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(0,0,256,256)
      for(let j=0;j<85;j++){
        const a=r()*PI*2,d=r()*89
        c.fillStyle='#ffffff0d';c.beginPath()
        c.arc(128+d*cos(a),128+d*sin(a),r()*23+3,0,PI*2);c.fill()
      }
    })
  })
  const common={map:atlas,vertexColors:true}
  return {uv,
    main:new T.MeshLambertMaterial(common),
    enamel:new T.MeshPhongMaterial({...common,shininess:24,specular:0x393631}),
    cut:new T.MeshLambertMaterial({...common,alphaTest:.32,side:T.DoubleSide}),
    shade:new T.MeshBasicMaterial({map:shade,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})}
}
