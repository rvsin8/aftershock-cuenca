import * as T from 'three'

// Optional inspection detail. Dimensions are in metres in a right-handed
// frame [toward the bonnet, across the car, up]. The additional shell sits
// just outside the baked street car and shares its wheelbase and ride height.
const pi=Math.PI,tau=2*pi
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const delta=(a,b)=>a.map((v,i)=>v-b[i])
const add=(a,b,f=1)=>a.map((v,i)=>v+b[i]*f)
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=p=>{const d=Math.hypot(...p)||1;return p.map(x=>x/d)}
const up=[0,0,1]
const ax=[1,0,0]
const side=[0,1,0]
const noise=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)

function paint(w,h,draw,repeat=false){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  draw(c)
  const t=new T.CanvasTexture(canvas)
  if(repeat)t.wrapS=T.RepeatWrapping
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
function gradient(c,x1,y1,x2,y2,colors){
  const g=c.createLinearGradient(x1,y1,x2,y2)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function stroke(c,points,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.stroke()
}
function fill(c,color,x,y,w,h,r=0){
  c.fillStyle=color
  if(!r)c.fillRect(x,y,w,h)
  else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
}
function ellipse(c,color,x,y,w,h=w){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()
}
function text(c,s,font,col,x,y,w=4096){
  c.fillStyle=col;c.font=font;c.textAlign='center';c.fillText(s,x,y,w)
}

// A small hand-drawn environment strip gives view-dependent
// reflections to the glass and clearcoat. The street runs parallel to the
// parked car. The cathedral facade and garden face opposite sides.
function surroundings(){
  const r=noise(415)
  return paint(1536,768,c=>{
    fill(c,gradient(c,0,0,0,768,['#5189be','#88b4da','#ffe3b8','#6c6053','#312b28']),0,0,1536,768)
    for(let j=0;j<47;j++){
      const x=r()*1536,y=114+r()*231
      for(let i=0;i<13;i++)ellipse(c,'#fff7e636',x+(r()-.5)*215,y+(r()-.5)*36,18+46*r(),6+r()*13)
    }
    fill(c,gradient(c,0,375,0,768,['#a79882','#6a5f55','#474140']),0,375,1536,393)
    for(let i=0;i<70;i++){
      const y=381+r()**2*359
      stroke(c,[[0,y],[1536,y]],'#4f453837',.8+r()*3.7)
    }
    for(let i=0;i<32;i++){
      const x=i*48,h=205+25*Math.sin(i*.28)+r()*24
      fill(c,'#ede3d5',x,h,49,383-h)
      fill(c,'#af6e4c',x,h-11,49,12)
      fill(c,'#b3987d',x,h,49,6)
      fill(c,'#c4aa92',x,293,49,5)
      fill(c,'#494136',x,373,49,10)
      fill(c,'#28272b',x+13,h+17,20,36)
      fill(c,'#bd947a',x+9,h+51,30,7)
      for(let j=0;j<5;j++)fill(c,'#42352e',x+12+j*6,h+43,2,15)
      fill(c,'#302d30',x+6,322,36,58)
      ellipse(c,'#302d30',x+24,322,18)
      fill(c,'#3b322c',x+12,323,24,49)
    }
    for(let i=0;i<27;i++){
      const x=30+i*26,y=208+88*r()
      fill(c,'#42382c',x-3,y,6,383-y)
      for(let j=0;j<57;j++){
        const h=8+r()*24
        ellipse(c,['#405038ce','#4d5c34df','#63834aaa','#242c21db'][j%4],x+85*(r()-.5),y+97*(r()-.5),h,h*.7)
      }
    }
    for(let i=0;i<11;i++){
      const x=83+i*57
      fill(c,'#252b25',x,304,4,80)
      for(let j=-1;j<=1;j++)ellipse(c,'#fff6cf',x+2+j*7,304+Math.abs(j)*4,4,5)
    }
    fill(c,'#514c45',0,382,1536,5)
    fill(c,'#e9b952aa',22,395,721,4)
  },true)
}

const decals={
  wind:[4,4,2040,478],back:[4,490,2040,367],window:[4,868,2040,384],
  beacon:[6,1262,515,158],plate:[6,1430,515,173],unit:[534,1262,374,343],
  crest:[925,1262,338,343],head:[1278,1262,765,343],
  rear:[5,1615,642,255],tire:[658,1616,1385,184],tread:[658,1810,1385,231],
  heater:[4,1880,641,161]
}
function dial(c,x,y,size,dark=false){
  // Split reflector facets and a shallow chrome lip around the projector.
  c.save();c.translate(x,y);c.scale(size/100,size/100)
  ellipse(c,'#121822',0,0,108)
  ellipse(c,gradient(c,0,-110,0,110,['#eee5d4','#6e7779','#f1eee5','#202123']),0,0,103)
  for(let i=0;i<52;i++){
    const a=i*tau/52,b=a+tau/52
    c.beginPath();c.moveTo(0,0);c.arc(0,0,94,a,b);c.closePath()
    const v=128+Math.floor(74*Math.sin(a*3+.7)+23*Math.cos(a*14))
    c.fillStyle='rgb('+[v,v+7,v+13]+')';c.fill()
  }
  const lamp=c.createRadialGradient(-9,-12,0,0,0,77)
  lamp.addColorStop(0,'#fffef3');lamp.addColorStop(.32,dark?'#9bb5cd':'#fff9cd')
  lamp.addColorStop(.84,'#29445b');lamp.addColorStop(1,'#262f379e')
  ellipse(c,lamp,0,0,72)
  ellipse(c,'#fff8ed',-22,-23,12,7)
  ellipse(c,'#fff3d479',24,27,23,5)
  c.restore()
}
function artwork(){
  const r=noise(73489)
  return paint(2048,2048,c=>{
    // Opaque gutters around the atlas tiles keep their low mips solid.
    fill(c,'#282b30',0,0,2048,2048)
    c.clearRect(...decals.crest)
    for(const [name,[left,top,w,h]] of Object.entries(decals)){
      c.save();c.translate(left,top)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      const center=w/2
      if(name==='wind'||name==='back'||name==='window'){
        fill(c,gradient(c,0,0,0,h,['#142029','#546069','#2a363a','#11191f']),0,0,w,h)
        // Upholstery, head restraints and steering wheel seen through tint.
        for(let i=0;i<2;i++){
          const x=(i===0?.225:.775)*w,y=h*(name==='window'?.29:.36)
          fill(c,'#4d5051',x-66,y,9,226)
          fill(c,'#4d5051',x+57,y,9,226)
          fill(c,'#181c1d',x-297,y+h*.35,594,365,110)
          fill(c,gradient(c,x-88,y,x-5,y+h*.25,['#373a3b','#161b1d']),x-148,y-42,296,h*.328,51)
          stroke(c,[[x-128,y-20],[x-128,y+34]],'#616162',3)
        }
        if(name==='wind'){
          c.lineWidth=25;c.strokeStyle='#141b1f'
          c.beginPath();c.ellipse(488,h*.98,229,129,0,0,tau);c.stroke()
          fill(c,'#11191a',0,h-61,w,69)
          fill(c,'#172125',center-9,0,18,134)
          fill(c,'#11191d',center-129,98,258,53,14)
          fill(c,gradient(c,0,0,0,88,['#0d2344','#193f75','#244882']),0,0,w,85)
          fill(c,'#ee5a48',0,82,w,5)
          text(c,'C U E N C A','italic 900 85px sans-serif','#e6eef4',center,70)
          text(c,'T A X I','bold 27px sans-serif','#b4c4c9',center,149)
          c.save();c.translate(w-178,h-109);c.rotate(pi*.23)
          fill(c,'#f8f0cb',-39,-39,78,78,7)
          fill(c,'#318b8a',-32,-32,64,64,6)
          fill(c,'#fff1d6',-19,-19,38,38,4)
          c.restore()
          fill(c,'#254757',w-193,h-66,85,15)
        }else if(name==='back'){
          for(let i=0;i<13;i++)fill(c,'#a15e36bb',16,27+i*26,w-32,1.3)
          fill(c,'#7c2f29',center-132,h-40,264,24,8)
        }else{
          fill(c,'#182b32',0,0,w,28)
          fill(c,'#1c292d',991,0,55,h)
          fill(c,'#95a9a5',142,296,70,28,2)
          text(c,'EC','bold 24px sans-serif','#152d3b',178,318)
        }
      }else if(name==='beacon'){
        fill(c,gradient(c,0,0,0,h,['#ffdf76','#fff4b7','#f7c54d']),0,0,w,h)
        for(let j=0;j<w;j+=7)fill(c,'#ffffff37',j,0,2,h)
        text(c,'TAXI','900 131px sans-serif','#0d1622',center,127,w-68)
        fill(c,'#844c08',0,h-4,w,4)
      }else if(name==='plate'){
        fill(c,'#bd5113',0,0,w,h)
        fill(c,'#f99020',6,6,w-12,h-12,10)
        text(c,'E C U A D O R','bold 32px sans-serif','#21242b',center,42)
        text(c,'AZUAY','900 111px sans-serif','#171e24',center,145,w-62)
        for(const x of [48,w-48])ellipse(c,'#4b4137',x,32,8)
      }else if(name==='unit'){
        fill(c,'#70152a',0,0,w,h)
        fill(c,'#f7e1cd',6,6,w-12,h-12)
        fill(c,'#922033',12,12,w-24,h-24)
        text(c,'TRANSPORTE COMERCIAL','bold 25px sans-serif','#f6e4c6',center,52,w-36)
        stroke(c,[[23,74],[w-23,74]],'#eee1d4',2)
        text(c,'0742','bold 141px sans-serif','#fff7dd',center,211,w-45)
        text(c,'T A X I    •    U R B A N O','bold 20px sans-serif','#fff1d1',center,253,w-42)
        fill(c,'#114660',16,h-73,w-32,56)
        text(c,'CUENCA','bold 36px sans-serif','#fbf3de',center,h-33)
      }else if(name==='crest'){
        ellipse(c,'#8b391d',center,153,147)
        ellipse(c,'#f3c24d',center,153,140)
        ellipse(c,'#74261a',center,153,121)
        ellipse(c,'#da9b2e',center,153,115)
        text(c,'27','bold 124px serif','#701c18',center,218,179)
        ellipse(c,'#a23b23',center,100,45,38)
        fill(c,'#a23b23',center-45,100,90,29)
        for(const x of [-66,0,66]){
          ellipse(c,'#224561',center+x,105,18,23)
          fill(c,'#224561',center+x-19,103,38,26)
          stroke(c,[[center+x,84],[center+x,72]],'#622928',4)
        }
        stroke(c,[[center-90,128],[center+90,128]],'#5f351c',6)
        text(c,'CUENCA','bold 27px sans-serif','#5c2c1c',center,247,150)
        fill(c,'#742a1c',38,291,w-76,44,5)
        text(c,'T A X I','bold 31px sans-serif','#ffdf80',center,324)
      }else if(name==='head'){
        fill(c,gradient(c,0,10,0,h,['#1a1d20','#869599','#292f35','#ebf7fb','#545761']),0,0,w,h)
        dial(c,171,159,133,true)
        dial(c,458,159,141)
        for(let i=0;i<18;i++){
          const x=597+i*10
          fill(c,gradient(c,x,0,x+10,0,['#593112','#ffa119','#fff19e','#ce611d']),x,0,10,h)
        }
        for(let i=0;i<h;i+=21)fill(c,'#6736166f',595,i,190,5)
        fill(c,'#c4d4d0',25,h-57,540,23,11)
        for(let i=0;i<19;i++)ellipse(c,'#fff8ea',42+i*28,h-46,8)
        fill(c,gradient(c,0,0,0,96,['#181910dc','#12181900']),0,0,w,96)
      }else if(name==='rear'){
        fill(c,gradient(c,0,0,0,h,['#541513','#dc2812','#fb4841','#8d1711','#610e11']),0,0,w,h)
        fill(c,'#dfe4d2',27,149,213,55,8)
        fill(c,'#f3821d',w-135,149,105,55,8)
        for(let j=0;j<8;j++)for(let k=0;k<19;k++){
          const x=24+k*33,y=16+j*32
          ellipse(c,'#54120d66',x,y,12)
          ellipse(c,'#fee4b080',x+1,y-3,7)
        }
        for(let k=0;k<39;k++)fill(c,'#28151240',9+16*k,0,3,h)
      }else if(name==='heater'){
        fill(c,'#121a1e',0,0,w,h)
        for(let i=0;i<22;i++){
          const x=i*30-14
          for(const y of [0,43,86,129]){
            stroke(c,[[x,y],[x+15,y+14],[x+30,y],[x+30,y-18]],'#41464a',4)
            stroke(c,[[x-15,y+22],[x,y+36],[x+15,y+22],[x+15,y+14]],'#2d3036',4)
          }
        }
      }else if(name==='tire'){
        fill(c,'#28292a',0,0,w,h)
        for(let i=0;i<223;i++)fill(c,'#404044',i*w/223,6,1.8,170)
        for(let i=0;i<2;i++){
          fill(c,'#252527',i*695,37,675,111,8)
          const msg=i?'RADIAL':'185 / 60 R15'
          text(c,msg,'bold 78px sans-serif','#151517',i*693+345,125,595)
          text(c,msg,'bold 78px sans-serif','#37373a',i*693+345,121,595)
        }
      }else{
        fill(c,'#232326',0,0,w,h)
        for(let i=0;i<36;i++){
          const x=w*i/36
          for(let q of [0,h*.52]){
            const points=[[x,q],[x+22,q+38],[x+19,q+77],[x+34,q+109]]
            stroke(c,points,'#101213',11)
            stroke(c,points.map(([u,v])=>[u+4,v]),'#3a3b3e',3)
          }
        }
        for(let i=1;i<4;i++)fill(c,'#101315',0,i*h/4-5,w,10)
      }
      c.restore()
    }
    for(let i=0;i<13500;i++)fill(c,i%3?'#1726331a':'#f8f4ec44',2048*r(),2048*r(),.42+1.6*r(),.46+1.8*r())
  })
}

// One draw for all opaque surfaces. Each finish stores the base colour,
// reflectance, reflection mip level and the optional paint or glass response.
const finish=(color,reflect=.04,blur=3,mode=0,tex=null)=>({c:new T.Color(color),reflect,blur,mode,tex})
const yellow=finish(0xffc113,.103,2.29,1)
const golden=finish(0xd98b13,.09,2.4,1)
const seal=finish(0x181c20,.019,4)
const rubber=finish(0x292929,.017,4)
const liner=finish(0x161819,.008,4)
const graphite=finish(0x26292b,.057,3.8)
const piano=finish(0x161b1f,.125,2.1)
const steel=finish(0x6e7780,.29,3.8)
const alloy=finish(0xb7b7b3,.29,3.1)
const chrome=finish(0x909598,.64,1.8)
const polished=finish(0xbccaba,.71,1.3)
const mirror=finish(0x435461,.466,2.38)
const disc=finish(0x656569,.076,3.7,3)
const reflector=finish(0xb72115,.091,2.5)
const decal=(id,reflect=.048,blur=2.5,mode=0)=>finish(0xffffff,reflect,blur,mode,id)

function shellMaterial(){
  return new T.ShaderMaterial({
    uniforms:{city:{value:surroundings()},ink:{value:artwork()}},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 pigment,coat;
      varying vec3 point,orientation,eye,albedo,film;
      varying vec2 art;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        point=position;
        orientation=mat3(modelMatrix)*normal;
        eye=cameraPosition-world.xyz;
        albedo=pigment;film=coat;art=uv;
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,
    fragmentShader:`
      uniform sampler2D city,ink;
      varying vec3 point,orientation,eye,albedo,film;
      varying vec2 art;
      float grit(vec2 p){
        vec3 v=fract(vec3(p.xyx)*vec3(.1073,.101,.11369));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      void main(){
        vec3 n=normalize(orientation);
        vec3 v=normalize(eye);
        if(dot(n,v)<0.)n=-n;
        vec3 sun=vec3(-.559,.727,.398);
        vec3 warm=vec3(1.,.855,.713);
        // The clear coat follows the slight crown of each pressed panel.
        if(film.z>.5&&film.z<1.5){
          float shoulder=smoothstep(.243,.825,point.y);
          float board=smoothstep(.285,.37,point.y)*(1.-smoothstep(.732,.817,point.y));
          float smoothPanel=smoothstep(.888,.999,abs(n.z))*board;
          vec3 bend=vec3(sin(5.5*point.x)*.0136,.125*(shoulder-.523),0.);
          n=normalize(n+bend*smoothPanel);
        }
        vec3 r=reflect(-v,n);
        vec2 pano=vec2(.5+.15915494*atan(r.z,r.x+.00001),.5+.31831*asin(clamp(r.y,-1.,1.)));
        vec3 reflected=textureLod(city,pano,film.y).rgb;
        vec3 color=albedo;
        if(art.x>=0.){
          vec4 label=texture2D(ink,art);
          if(label.a<.54)discard;
          color*=label.rgb;
        }
        float gloss=film.x;
        float facing=clamp(dot(n,v),0.,1.);
        float rim=pow(1.-facing,4.);
        float sunlight=max(0.,dot(n,sun));
        float sparkle=max(dot(r,sun),0.);
        float lower=smoothstep(.05,.56,point.y);
        float light=.468+.197*n.y+.097*lower;
        float shade=.75+.25*smoothstep(.02,.34,point.y);
        vec3 result;
        if(film.z>2.5){
          // Machined vented rotors behind the alloy spokes.
          vec2 d=vec2(abs(point.x)-1.36,point.y-.34);
          float radius=length(d);
          float polar=atan(d.y,d.x);
          float band=.1*cos(radius*1770.)+.065*sin(radius*977.);
          float holes=smoothstep(.19,.24,cos(21.*polar));
          float rim=1.-smoothstep(.158,.179,radius);
          result=vec3(.013,.015,.018);
          result+=mix(vec3(.013,.013,.015),vec3(.083,.077,.073),smoothstep(.082,.096,radius))*rim*(.8+band);
          result*=1.-(1.-holes)*.55*(1.-smoothstep(.0015,.006,abs(radius-.141)));
          result+=vec3(.076,.046,.024)*smoothstep(.091,.107,d.x)*(1.-smoothstep(.04,.06,abs(d.y)))*rim;
        }else if(film.z>1.5){
          // Glazing. Let reflections dominate at a grazing angle, keeping
          // the tint, driver-side steering wheel and seats visible through it.
          float print=smoothstep(.17,.79,max(color.g,color.b));
          float weight=(gloss+.412*rim)*(1.-print*.86);
          result=color*(.72+.22*print)+reflected*vec3(.79,.94,1.)*weight;
          result+=.061*pow(1.-abs(n.y),7.)*reflected;
          result*=.93-.23*smoothstep(1.351,1.51,point.y);
        }else{
          if(film.z>.5){
            // Paint picks up road dust close to the sill and behind wheels.
            vec2 st=vec2(point.x+point.z*.28,point.y);
            float gritMask=grit(floor(st*418.));
            float dirt=(1.-smoothstep(.135,.435,point.y))*.28;
            float arch=length(vec2(abs(point.x)-1.36,point.y-.34));
            dirt+=(1.-smoothstep(.35,.58,arch))*.087;
            dirt+=step(.981,gritMask)*(1.-smoothstep(.165,.619,point.y))*.31;
            dirt*=.48+.64*gritMask;
            color=mix(color,vec3(.216,.137,.083),dirt);
            // Diffuse contact under the pull handles and the mirror foot.
            float side=abs(point.z);
            vec2 panel=point.xy;
            vec2 handle=(panel-vec2(point.x<-.364?-.76:.02,.749))*vec2(7.9,21.);
            float shadeAtHandle=exp(-dot(handle,handle));
            vec2 mirrorShade=(panel-vec2(.719,.887))*vec2(6.1,12.);
            float shadeAtMirror=exp(-dot(mirrorShade,mirrorShade));
            shade*=1.-(.53*shadeAtHandle+.49*shadeAtMirror)*smoothstep(.728,.85,side);
            float gap=min(abs(point.x+.299),abs(point.x-.882));
            shade*=1.-.144*(1.-smoothstep(.0,.014,gap))*smoothstep(.82,.91,side)*smoothstep(.149,.25,point.y);
            shade*=1.-.367*(1.-smoothstep(.109,.21,point.y));
            if(point.y>1.422){
              float beacon=length(max(abs(point.xz-vec2(-.22,0.))-vec2(.17,.31),vec2(0.)));
              shade*=1.-.33*exp(-beacon*18.);
            }
            float border=smoothstep(.56,.735,point.y)*(1.-smoothstep(.776,.91,point.y));
            gloss*=1.-.84*dirt+.152*border;
            shade*=1.-.083*exp(-abs(point.y-.473)*99.)*smoothstep(.84,.9,side);
            shade*=.78+.22*lower;
          }
          result=color*(light*vec3(.987,1.,1.04)+sunlight*warm*.637);
          result=mix(result,reflected,min(.95,gloss+.43*rim*min(gloss*11.,1.)));
          result+=gloss*reflected*vec3(.368,.321,.269);
          result*=shade;
        }
        float falloff=mix(480.,41.,clamp(film.y*.17,0.,1.));
        result+=warm*(pow(sparkle,falloff)*1.94+pow(sparkle,26.)*.23)*min(1.,gloss*5.);
        gl_FragColor=vec4(result,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
}

function builder(){
  const xyz=[],norm=[],coat=[],pigment=[],uv=[],idx=[]
  function vert(p,n,m,t){
    xyz.push(p[0],p[2],-p[1])
    norm.push(n[0],n[2],-n[1])
    pigment.push(m.c.r,m.c.g,m.c.b)
    coat.push(m.reflect,m.blur,m.mode)
    if(m.tex){
      const [x,y,w,h]=decals[m.tex]
      uv.push((x+1+(w-2)*t[0])/2048,1-(y+1+(h-2)*(1-t[1]))/2048)
    }else uv.push(-1,-1)
  }
  function face(points,m,tex=null){
    const n=unit(cross(delta(points[1],points[0]),delta(points.at(-1),points[0])))
    const b=xyz.length/3
    points.forEach((p,i)=>vert(p,n,m,tex?.[i]))
    for(let i=2;i<points.length;i++)idx.push(b,b+i-1,b+i)
  }
  function patch(nx,ny,point,m,texture=null){
    const ps=[],base=xyz.length/3
    const k=nx+1
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)
      ps.push(point(i/nx,j/ny,i,j))
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const a=i+k*j,p=ps[a]
      const u=delta(ps[i<nx?a+1:a],ps[i>0?a-1:a])
      const v=delta(ps[j<ny?a+k:a],ps[j>0?a-k:a])
      const n=unit(cross(u,v))
      vert(p,n,m,texture?texture(i/nx,j/ny,i,j):[i/nx,j/ny])
      if(i<nx&&j<ny)idx.push(base+a,base+a+1,base+a+k+1,base+a,base+a+k+1,base+a+k)
    }
  }
  function pipe(points,radius,m,sides=6,cap=false){
    const ring=[],count=points.length-1
    let tangent
    for(let i=0;i<=count;i++){
      const dir=unit(delta(points[Math.min(count,i+1)],points[Math.max(0,i-1)]))
      if(i===0)tangent=Math.abs(dot(up,dir))<.95?up:ax
      const perp=unit(cross(dir,tangent))
      tangent=cross(perp,dir)
      const r=Array.isArray(radius)?radius[i]:radius
      const here=[]
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides
        here.push(add(add(points[i],tangent,r*Math.cos(a)),perp,r*Math.sin(a)))
      }
      ring.push(here)
    }
    patch(sides,count,(_,v,i,j)=>ring[j][i],m)
    if(cap)for(const x of [0,count])face(ring[x].slice(0,sides),m)
  }
  const bar=(a,b,w,m,n=6)=>pipe([a,b],w,m,n,true)
  function block(p,w,d,h,m){
    const v=(i,j,k)=>[p[0]+i*w/2,p[1]+j*d/2,p[2]+k*h/2]
    for(let s of [-1,1]){
      face([v(s,-1,-1),v(s,1,-1),v(s,1,1),v(s,-1,1)],m)
      face([v(-1,s,-1),v(1,s,-1),v(1,s,1),v(-1,s,1)],m)
      face([v(-1,-1,s),v(1,-1,s),v(1,1,s),v(-1,1,s)],m)
    }
  }
  function build(){
    const geo=new T.BufferGeometry()
    function put(key,values,n=3){geo.setAttribute(key,new T.Float32BufferAttribute(values,n))}
    put('position',xyz);put('pigment',pigment);put('normal',norm);put('uv',uv,2);put('coat',coat)
    geo.setIndex(idx)
    return new T.Mesh(geo,shellMaterial())
  }
  return {face,patch,pipe,bar,block,build}
}
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const signUV=s=>(u,v)=>[s>0?1-u:u,v]


// The shoulder and the bonnet use the same stations, including the rounded
// corners at each end. Widths are taken at the shoulder crease.
const stations=[
  [-2.242,.671,.873],[-2.224,.75,.893],[-2.185,.846,.909],[-2.129,.881,.919],
  [-2.05,.897,.929],[-1.899,.914,.942],[-1.71,.924,.956],
  [-1.36,.931,.966],[-1.01,.911,.958],[-.7,.906,.95],[-.289,.904,.938],
  [.12,.904,.929],[.61,.906,.919],[1.01,.914,.909],[1.36,.927,.897],
  [1.71,.923,.882],[1.8,.913,.868],[1.924,.893,.837],[2.039,.862,.8],
  [2.126,.821,.778],[2.178,.777,.762],[2.206,.722,.753],[2.214,.663,.748]
]
function lookup(points,x){
  if(x<=points[0][0])return points[0]
  for(let i=1;i<points.length;i++)if(x<=points[i][0]){
    const a=points[i-1],b=points[i]
    return blend(a,b,(x-a[0])/(b[0]-a[0]))
  }
  return points.at(-1)
}
const width=x=>lookup(stations,x)[1]
const height=x=>lookup(stations,x)[2]
const sideProfile=[[-.8,-.021],[-.731,-.014],[-.68,-.005],[-.64,-.012],[-.53,-.001],[-.32,.003],[-.134,-.005],[-.109,-.003],[-.099,0],[-.087,.002],[-.071,0],[-.046,-.013],[-.022,-.042],[0,-.1]]
function skin(x,y,s,offset=0){
  const relief=lookup(sideProfile,y-height(x))[1]
  return [x,s*(width(x)+relief+offset),y]
}
function bonnet(x,t,z=0){
  // Central crown, with a pressed shallow valley near each edge.
  const h=height(x)+.061*(1-t*t)-.006*Math.exp(-90*(Math.abs(t)-.74)**2)
  return [x,(width(x)-.1)*t,h+z]
}
const upperContour=[-1,-.959,-.889,-.75,-.677,-.493,-.23,0,.23,.493,.677,.75,.889,.959,1]
function body(g){
  const {patch,pipe,face}=g
  const bounds=[[-2.242,-1.704],[-1.016,1.016],[1.704,2.214]]
  const rows=[-.134,-.109,-.099,-.087,-.071,-.046,-.022,0]
  for(let s of [-1,1]){
    const sections=bounds.map(([a,b])=>[a,...stations.map(v=>v[0]).filter(x=>a<x&&x<b),b])
    for(const x of [-1.36,1.36])sections.push(sample(18,f=>x-.344*Math.cos(pi*f)))
    // Form each wheel opening into the side, leaving a small tyre clearance.
    sections.forEach((xs,k)=>{
      const arch=k>=3
      const section=(x,i)=>{
        const h=height(x)
        if(arch){
          const lift=.344*Math.sin(pi*i/(xs.length-1))
          return [.34+lift,.544+.54*lift,...rows.map(y=>h+y)]
        }
        return [.145,.176,.214,.265,.307,.34,.544,...rows.map(y=>h+y)]
      }
      patch(xs.length-1,section(xs[0],0).length-1,(_,v,i,j)=>skin(xs[i],section(xs[i],i)[j],s),yellow)
      const hem=sample(xs.length-1,(_,i)=>skin(xs[i],section(xs[i],i)[0],s))
      const innards=hem.map(p=>add(p,side,-.241*s))
      for(let i=0;i<xs.length-1;i++)face([hem[i],hem[i+1],innards[i+1],innards[i]],liner)
    })
    const lip=stations.map(([x,w,h])=>skin(x,h-.106,s,.003))
    pipe(lip,.0043,graphite,4)
    for(const x of [-1.36,1.36]){
      // Rolled fender flare, shaded recess and a short vertical return.
      const sweep=(f,r,d)=>{
        const a=f*pi,u=x-Math.cos(a)*r,y=.34+Math.sin(a)*r
        return skin(u,y,s,d)
      }
      const flare=[[.344,.002],[.349,.015],[.359,.021],[.386,.012],[.414,.0006]]
      patch(18,4,(u,v,i,j)=>sweep(u,...flare[j]),yellow)
      patch(18,1,(u,v)=>sweep(u,.339+v*.005,-.035+.037*v),graphite)
      for(const sign of [-1,1]){
        const b=x+.344*sign
        patch(4,2,(u,v,i)=>{
          const [r,d]=flare[i]
          return skin(x+sign*r,.145+.195*v,s,d*(.11+.89*v))
        },yellow)
        face([skin(b,.34,s),skin(b,.145,s),skin(b,.145,s,-.23),skin(b,.34,s,-.23)],liner)
      }
    }
    // A sculpted sill, a slim body rubbing strip and pinstriping.
    const sideRun=(x0,x1,y0,y1,d,m,n=6)=>{
      patch(n,1,(u,v)=>skin(mix(x0,x1,u),mix(y0,y1,v),s,d),m)
    }
    sideRun(-.99,.99,.222,.287,.021,graphite)
    for(let y of [.222,.287]){
      patch(6,1,(u,v)=>skin(mix(-.99,.99,u),y,s,-.012+.033*v),graphite)
    }
    for(let x of [-.99,.99]){
      patch(1,1,(u,v)=>skin(x,.222+.065*u,s,-.012+.033*v),graphite)
    }
    sideRun(-.986,.985,.263,.271,.024,steel)
    sideRun(-.965,.98,.452,.477,.012,golden)
    for(const y of [.452,.477]){
      patch(6,1,(u,v)=>skin(mix(-.965,.98,u),y,s,-.003+.017*v),golden)
    }
    sideRun(-.966,.98,.463,.478,.014,yellow)
    sideRun(-.968,.977,.472,.477,.015,alloy)
    sideRun(-.968,.971,.444,.452,.01,golden)
    for(const [x0,x1] of [[-2.065,-1.757],[1.769,2.059]]){
      sideRun(x0,x1,.444,.479,.008,golden)
      sideRun(x0,x1,.467,.472,.012,steel)
    }
    // Rear door edge bends around the wheel arch.
    for(let path of [
      [[-.838,.193],[-.891,.292],[-.935,.413],[-1.006,.585],[-1.115,.73],[-1.218,.841],[-1.26,.953]],
      [[-.312,.18],[-.314,.282],[-.316,.457],[-.31,.62],[-.303,.796],[-.295,.928]],
      [[.804,.19],[.859,.337],[.874,.537],[.884,.704],[.896,.796],[.903,.897]]
    ]){
      const [x]=path.pop()
      path.push([x,height(x)-.069],[x,height(x)-.046],[x,height(x)-.022],[x,height(x)-.005])
      pipe(path.map(([u,y])=>skin(u,y,s,.007)),.0045,graphite,4)
      // Keep the door shut line continuous through the raised moulding.
      for(let k=1;k<path.length;k++){
        const [x0,y0]=path[k-1],[x1,y1]=path[k]
        for(const y of [.255,.46])if(y0<y&&y1>y){
          const p=d=>skin(mix(x0,x1,(d-y0)/(y1-y0)),d,s,y<.4?.026:.016)
          pipe([p(y-.034),p(y+.026)],.004,seal,4)
        }
      }
    }
    // Local fleet number and medallion. Both identifiers are fictional.
    patch(7,4,(u,v)=>skin(mix(-.85,-.473,u),mix(.492,.732,v),s,.006),decal('unit'),signUV(s))
    patch(5,4,(u,v)=>skin(mix(.143,.375,u),mix(.488,.727,v),s,.006),decal('crest'),signUV(s))
    // Slim two-colour trim line above the shoulder.
    patch(9,1,(u,v)=>{
      const x=mix(-1.741,1.568,u)
      return skin(x,height(x)-.092+.006*v,s,.0035)
    },golden)
  }
  const xs=stations.map(a=>a[0])
  const ts=upperContour
  patch(xs.length-1,ts.length-1,(_,v,i,j)=>bonnet(xs[i],ts[j]),yellow)
  for(let end of [-1,1])for(let s of [-1,1]){
    const rows=xs.filter(x=>end*x>.94)
    pipe(rows.map(x=>bonnet(x,.938*s,.002)),.0056,graphite,4)
    pipe(rows.map(x=>bonnet(x,.959*s,.002)),.0035,golden,4)
  }
  // Black undertray hides the cavities inside the fenders.
  g.block([-.016,0,.195],4.23,1.432,.139,liner)
  g.block([-.011,0,.176],1.936,1.736,.083,liner)
}


function wheels(g){
  const {face,patch,bar}=g
  const tread=decal('tread',.018,4.5),wall=decal('tire',.023,4)
  for(let s of [-1,1])for(let x of [-1.36,1.36]){
    const at=(a,r,d)=>[x+r*Math.cos(a),s*d,.34+r*Math.sin(a)]
    function rim(profile,m,n=36){
      patch(n,profile.length-1,(u,v,i,j)=>at(tau*u,...profile[j]),m)
    }
    // Recessed liner behind the outer sidewall occludes the older arch.
    face(sample(23,(_,i)=>at(i*tau/24,i>12?.313:.355,.901)),liner)
    rim([[.281,.658],[.324,.68],[.334,.7]],liner)
    rim([[.334,.7],[.334,.902]],tread)
    rim([[.334,.902],[.332,.913],[.319,.931],[.304,.938]],rubber)
    rim([[.304,.938],[.244,.939]],wall)
    rim([[.244,.939],[.235,.937],[.227,.93]],rubber)
    rim([[.227,.93],[.225,.941],[.214,.944],[.207,.929]],alloy)
    rim([[.207,.929],[.19,.931],[.058,.936]],disc)
    const offset=x>0?.337:.008
    for(let k=0;k<7;k++){
      // Chamfered, swept alloy spokes.
      const a=offset+k*tau/7
      const q=(r,w,d)=>add(at(a,r,d),[-Math.sin(a),0,Math.cos(a)],w)
      const outer=[q(.046,-.022,.938),q(.204,-.01,.931),q(.204,.036,.931),q(.046,.024,.938)]
      const inner=[q(.047,-.015,.948),q(.208,-.004,.942),q(.208,.029,.942),q(.047,.018,.948)]
      for(let j=0;j<4;j++)face([outer[j],outer[(j+1)%4],inner[(j+1)%4],inner[j]],j===0?steel:alloy)
      face(inner,alloy)
    }
    rim([[.071,.937],[.066,.95],[.031,.951]],alloy,16)
    face(sample(11,(_,i)=>at(i*tau/12,.032,.952)),steel)
    for(let i=0;i<5;i++){
      const a=i*tau/5+offset
      const hex=sample(5,(_,j)=>add(at(a,.048,.952),[Math.cos(j*tau/6),0,Math.sin(j*tau/6)],.013))
      face(hex,graphite)
      bar(at(a,.048,.952),at(a,.048,.959),.009,chrome,6)
    }
    bar(at(2.4,.198,.933),at(2.4,.191,.96),.006,rubber,5)
  }
}

function windows(g){
  const {patch,pipe,bar,face}=g
  const pitch=v=>.84-.108*v+.017*Math.sin(pi*v)
  const deck=v=>[mix(-1.703,-.983,v),mix(1.079,.369,v)]
  const top=(u,v)=>1.479+.015*Math.sin(pi*u)+.048*(1-v*v)+.031*Math.exp(-u*5.7)
  function door(s,u,v,d=0){
    const [rear,front]=deck(v)
    return [mix(rear,front,u),s*(pitch(v)+.012*Math.sin(pi*u)+d),mix(mix(.939,.891,u),top(u,1),v)]
  }
  function screen(e,u,v,d=0){
    const f=2*u-1,k=e>0?1:0
    return [deck(v)[k]+e*(d+.041*(1-f*f)+.015*Math.sin(v*pi)),pitch(v)*f,
      mix((e>0?.891:.939)+.061*(1-f*f),top(k,f),v)]
  }
  const glass=decal('window',.215,2.32,2)
  for(let s of [-1,1]){
    patch(10,4,(u,v)=>door(s,u,v),piano)
    for(let rear of [true,false]){
      // Narrower C-pillar quarter panel, and rake towards the front post.
      function range(u,v){
        const [a,b]=deck(v),pillar=mix(-.293,-.276,v)
        const x=rear?mix(a+.24,pillar-.051,u):mix(pillar+.05,b-.112,u)
        return (x-a)/(b-a)
      }
      const pane=(u,v,d=.011)=>{
        const y=mix(.078,.889,v)
        return door(s,range(u,y),y,d)
      }
      patch(6,5,(u,v)=>pane(u,v),glass,(u,v)=>[rear?.469*u:.534+.465*u,v])
      for(let j of [0,1]){
        pipe(sample(5,u=>pane(u,j,.013)),j===0?.0082:.009,graphite,5)
        pipe(sample(4,v=>pane(j,v,.013)),.0083,seal,5)
      }
      const pillarX=rear?0:1
      patch(2,5,(u,v)=>door(s,mix(rear?0:1,range(pillarX,v),u),v,.007),yellow)
    }
    for(let topEdge of [0,1]){
      const p=(u,v)=>door(s,u,topEdge?.922+v*.078:v*.033,.011)
      patch(10,2,p,yellow)
      pipe(sample(10,u=>p(u,topEdge?0:1)),.007,topEdge?graphite:chrome,5)
    }
    pipe(sample(5,v=>{
      const [a,b]=deck(v)
      return door(s,(mix(-.293,-.276,v)-a)/(b-a),v,.008)
    }),.006,graphite,5)
    // Door locks, cradles and elongated pull handles.
    for(let x of [-.76,.02]){
      const d=Math.abs(skin(x,.753,s)[1])
      g.block([x,s*(d+.006),.757],.194,.032,.052,seal)
      const v=(u,z,t)=>[x+u,s*(d+t),z+.756]
      const round=x=>Math.sign(x)*Math.abs(x)**.606
      patch(12,2,(u,y)=>v(round(Math.cos(tau*u))*(.126-y*.019),round(Math.sin(tau*u))*(.038-y*.007),.002+y*.022),seal)
      face(sample(11,(_,j)=>v(round(Math.cos(tau*j/12))*.109,round(Math.sin(tau*j/12))*.033,.024)),graphite)
      pipe([v(-.087,.001,.018),v(-.069,.006,.037),v(.064,.006,.04),v(.085,.005,.021)],[.013,.017,.016,.014],piano,7,true)
      pipe([v(-.078,.015,.04),v(-.043,.019,.044),v(.059,.019,.046),v(.077,.014,.04)],.0038,chrome,4)
    }
    const key=skin(.071,.697,s,.004)
    bar(key,add(key,side,.012*s),.016,alloy,10)
    bar(add(key,side,.0121*s),add(key,side,.014*s),.008,seal,6)

    // Mirror neck, housing, turn marker and inset reflecting face.
    const vessel=(x,r,t)=>{
      const a=t*tau
      const round=v=>Math.sign(v)*Math.abs(v)**.659
      const w=.132*round(Math.cos(a))*r
      return [x,s*(.951+w),1.028+.084*round(Math.sin(a))*r-.096*w]
    }
    const frame=[[.591,.774],[.596,.92],[.628,1],[.709,1],[.765,.908],[.798,.69],[.811,.37],[.816,.011]]
    patch(16,frame.length-1,(u,v,i,j)=>vessel(...frame[j],u),piano)
    patch(16,1,(u,v)=>vessel(.588,.804-.104*v,u),rubber)
    face(sample(15,(_,j)=>vessel(.589,.706,j/16)),mirror)
    patch(4,2,(u,v)=>vessel(.653+.092*u,1.014,.971+.011*v),steel)
    const corner=door(s,.847,.067,.021)
    face([corner,door(s,.961,.062,.021),door(s,.908,.318,.021)],graphite)
    pipe([[.822,s*.802,.987],[.759,s*.9,.995],[.697,s*.96,1.015]],[.061,.041,.048],graphite,7)
  }
  for(let e of [-1,1]){
    patch(12,5,(u,v)=>screen(e,u,v),seal)
    patch(12,6,(u,v)=>screen(e,.036+.928*u,.067+.877*v,.01),decal(e>0?'wind':'back',.243,2.05,2))
    for(let k of [0,1]){
      pipe(sample(8,v=>screen(e,k?.965:.035,v,.012)),.012,graphite,5)
      pipe(sample(9,u=>screen(e,u,k?.946:.065,.012)),.012,seal,5)
      pipe(sample(6,v=>screen(e,k,v,.009)),e>0?.037:.047,yellow,7)
      pipe(sample(8,u=>screen(e,u,k,.003)),.021,yellow,6)
    }
    if(e>0){
      for(let start of [.061,.516]){
        // Twin wipers with separate pivots, arms and blades.
        const foot=screen(1,start,.079,.018),tip=screen(1,start+.219,.112,.029)
        bar(foot,add(foot,ax,.022),.019,graphite)
        pipe([add(foot,ax,.019),screen(1,start+.102,.086,.033),tip],.009,piano)
        pipe(sample(4,f=>screen(1,start+.056+.342*f,.119-.022*f+.007*Math.sin(pi*f),.032)),.011,seal,5)
      }
    }
  }
  function cap(u,v){
    const f=v*2-1
    return [mix(-.983,.369,u)+.041*(1-f*f)*(u*2-1),f*(pitch(1)+.012*Math.sin(pi*u)),top(u,f)+.009*Math.sin(pi*u)*(1-f*f)]
  }
  patch(9,10,cap,yellow)
  for(let s of [-1,1]){
    pipe(sample(9,u=>cap(u,s<0?0:1)),.019,yellow,6)
    pipe(sample(9,u=>cap(u,s<0?.038:.962)),.0055,graphite,5)
  }
  // Rear whip and rubber boot.
  pipe([[-.803,0,1.521],[-.847,0,1.587],[-.864,0,1.609]],[.036,.028,.006],graphite,8)
  bar([-.858,0,1.601],[-1.071,0,1.835],.005,seal,5)
  // Roof sign with moulded casing, rubber base and printed front/back.
  function beacon(t,y){
    const c=Math.cos(t),s=Math.sin(t)
    const rounded=v=>Math.sign(v)*Math.abs(v)**.281
    return [-.225+rounded(c)*(.169-y*.024),rounded(s)*(.312-y*.033),1.514+.152*y]
  }
  const signal=finish(0xffcf57,.09,3)
  patch(20,1,(u,v)=>beacon(u*tau,v*.19),graphite)
  patch(20,2,(u,v)=>beacon(u*tau,.19+v*.81),signal)
  face(sample(19,(_,j)=>beacon(j*tau/20,1)),signal)
  for(let e of [-1,1]){
    const p=(u,v)=>[-.225+(.175-.023*v)*e,(u-.5)*.529*e,1.542+v*.114]
    patch(1,1,p,decal('beacon',.08,2.76))
    for(let k of [0,1]){
      bar(p(k,0),p(k,1),.009,signal,5)
      bar(p(0,k),p(1,k),.008,signal,5)
    }
  }
}


// Body-coloured end caps, lenses and hardware are built on the same curved
// surfaces to keep the joints closed when viewed from a low three-quarter.
function fascia(g,e){
  const {pipe,face,patch,bar}=g
  const front=e===1,x0=front?2.214:-2.242,h=height(x0)
  const rows=[.145,.176,.214,.265,.307,.34,.544,...[-.134,-.109,-.099,-.087,-.071,-.046,-.022,0].map(a=>h+a)]
  // Roll the bonnet over the radiator and the trunk over the rear lamps.
  function leading(t,y){
    const edge=.024*(1-t*t)
    const crown=.019*(1-Math.abs(t)**8)
    const pressed=clamp((y-h+.107)/.042)
    const folded=1-clamp((y-h+.034)/.034)*.36
    return [x0+e*(edge+crown*pressed)*folded,skin(x0,y,1)[1]*t,y]
  }
  patch(upperContour.length-1,rows.length-1,(u,v,i,j)=>{
    const t=upperContour[i],y=rows[j]
    return leading(t,y)
  },yellow)
  patch(upperContour.length-1,4,(u,v,i)=>{
    const t=upperContour[i]
    const p=blend(leading(t,h),bonnet(x0,t),v)
    p[0]+=e*.008*Math.sin(v*pi)*(1-t*t)
    return p
  },yellow)
  const nose=(d,y,z=0)=>{
    const a=Math.abs(d/.84)
    return [x0+e*(.037-.037*a*a-.106*a**8+z),d,y]
  }
  const lower=[[.143,-.011],[.17,.009],[.205,.018],[.284,.017],[.321,.019],[.352,.024],[.411,.024],[.427,.022],[.446,.013],[.463,.0]]
  patch(22,lower.length-1,(u,v,i,j)=>{
    const [y,f]=lower[j]
    return nose(1.688*(u-.5),y,f)
  },yellow)
  pipe(sample(22,u=>nose((u-.5)*1.678,.461,.016)),.0048,graphite,5)
  pipe(sample(22,u=>nose((u-.5)*1.66,.201,.019)),.007,seal,5)
  for(let s of [-1,1]){
    // The lamp housings wrap from the end panel to the front wing.
    const head=(u,v,z=.014)=>{
      const curve=Math.sin(pi*u)
      const d=front?mix(.348+.033*(1-v),.826+.016*v,u):mix(.329,.843,u)
      const y=front?mix(.481+.012*u,.683+.011*curve+.042*u,v)
        :mix(.523+.029*u,.743+.022*curve,v)
      return nose(d*s,y,z)
    }
    const seam=bonnet(x0,.938*s,.002)
    const edge=[seam]
    for(const depth of [0,.015,.023,.038,.055]){
      const d=seam[1]-.041*s*Math.sqrt(depth/.055)
      const p=leading(d/skin(x0,h-depth,1)[1],h-depth)
      edge.push(add(p,ax,.0019*e))
    }
    pipe(edge,.0048,graphite,4)
    patch(9,4,(u,v)=>head(u,v,.02+.016*v+.007*Math.sin(u*pi)*Math.sin(v*pi)),decal(front?'head':'rear',.21,1.9))
    for(let k of [0,1]){
      pipe(sample(9,u=>head(u,k,.019+.016*k)),.013,graphite,6)
      pipe(sample(9,u=>head(u,k,.03+.016*k)),.004,front?chrome:reflector,4)
      pipe(sample(4,v=>head(k,v,.019+.016*v)),.013,graphite,5)
    }
    const low=(u,v,z)=>nose(s*(.364+u*.32),.338+.061*v+.005*u,z)
    patch(6,1,(u,v)=>low(u,v,.028),graphite)
    for(let i=0;i<3;i++){
      patch(1,1,(u,v)=>low(.051+i*.306+u*.251+v*.038,.131+.727*v,.032),front&&i===1?alloy:reflector)
    }
    const wing=front?2.134:-2.112
    patch(1,4,(u,v)=>blend(head(1,v,.02+.016*v),skin(wing,.513+v*.216,s,.008),u),graphite)
    patch(9,1,(u,v)=>blend(head(u,1,.036),add(head(u,1,0),ax,-e*.091),v),yellow)
    patch(9,1,(u,v)=>blend(head(u,0,.02),add(head(u,0,0),ax,-e*.085),v),graphite)
    if(!front){
      const sideLamp=(u,v)=>skin(-2.193+.262*u,.551+.18*v,s,.018)
      patch(5,2,sideLamp,decal('rear',.21,1.9),signUV(s))
      pipe(sample(5,u=>sideLamp(u,1)),.007,seal,4)
    }
  }
  if(front){
    const grille=(u,v,d=.012)=>nose((2*u-1)*(.284+.061*v),.482+.196*v,d)
    patch(12,4,(u,v)=>grille(u,v),decal('heater',.025,4))
    for(let k of [0,1]){
      pipe(sample(10,u=>grille(u,k)),.011,piano,5)
      pipe(sample(3,v=>grille(k,v)),.013,piano,5)
    }
    for(let i=1;i<=3;i++){
      pipe(sample(8,u=>grille(u,i*.25,.021)),.0085,graphite,5)
    }
    pipe(sample(10,u=>grille(u,.981,.021)),.0062,chrome,6)
    const intake=(u,v)=>nose((u-.5)*(1.14+.024*v),.219+.078*v,.022)
    patch(14,1,intake,liner)
    for(let s of [-1,1]){
      const a=nose(.571*s,.253,.021)
      for(let j=0;j<7;j++){
        const edge=k=>nose(s*(.57+.038*Math.sin(pi*k/7)),.258+.039*Math.cos(pi*k/7),.022)
        face([a,edge(j),edge(j+1)],liner)
      }
    }
    for(let j=0;j<3;j++)pipe(sample(8,u=>nose((u-.5)*1.159,.237+.022*j,.025)),.0049,graphite,4)
    for(let i of [-1,1]){
      bar(nose(i*.393,.223,.023),nose(i*.363,.297,.024),.011,graphite)
    }
  }else{
    pipe(sample(17,u=>add(leading((u-.5)*1.9,.807),ax,-.004)),.0046,graphite,5)
    pipe(sample(14,u=>add(leading((u-.5)*1.8,.843),ax,-.003)),.0059,steel,5)
    pipe(sample(8,u=>nose((u-.5)*.56,.709,.009)),.013,chrome,6)
    bar(nose(.478,.187,-.21),nose(.478,.138,.022),.043,steel,10)
    bar(nose(.478,.139,.023),nose(.478,.136,.029),.035,liner,10)
  }
  // The prop plate names the province. No real registration is reproduced.
  const x=x0+e*(front?.081:.057),y=front?.303:.497
  g.block([x-e*.026,0,y+.078],.046,.478,.179,graphite)
  const plate=(u,v)=>[x,(u-.5)*.458*e,y+.155*v]
  patch(1,1,plate,decal('plate',.044,3.5))
  for(let s of [-1,1]){
    bar([x,.185*s,y+.128],[x+e*.007,.185*s,y+.128],.008,alloy,8)
  }
}
function contact(){
  const t=paint(512,256,c=>{
    function pool(x,y,w,h,opacity){
      c.save();c.translate(x,y);c.scale(w,h)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,'rgba(13,10,9,'+opacity+')')
      g.addColorStop(.37,'rgba(13,10,10,'+opacity*.81+')')
      g.addColorStop(1,'rgba(13,10,10,0)')
      fill(c,g,-1,-1,2,2);c.restore()
    }
    pool(256,128,241,113,.56)
    for(let x of [-1,1])for(let s of [-1,1]){
      pool(256+x*116,128+s*68,52,31,.72)
      pool(256+x*116,128+s*68,27,17,.95)
    }
  })
  const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false})
  const obj=new T.Mesh(new T.PlaneGeometry(6,3),m)
  obj.rotation.x=-pi/2;obj.position.y=.043;obj.renderOrder=1
  return obj
}
function craft(){
  const group=new T.Group()
  group.name='Taxi urbano de Cuenca'
  group.position.set(-5,0,-168)
  const shell=builder()
  body(shell)
  wheels(shell)
  windows(shell)
  fascia(shell,1)
  fascia(shell,-1)
  const car=shell.build()
  car.name='Taxi • Unidad 0742'
  group.add(car,contact())
  group.userData.dynamic=true
  return group
}
export function taxiDetail(scene){
  let group
  return function update(p){
    const show=!!(p.inspection&&p.exterior&&Math.hypot(p.x+5,p.d-168,p.y-.78)<(p.walk?20:10.5))
    if(show&&!group){
      group=craft()
      scene.add(group)
    }
    if(group)group.visible=show
  }
}

