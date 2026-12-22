import * as T from 'three'

// Lit façades of the old centre. Hand-painted light and relief share
// the same world-space measurements: the canvases hold the recesses,
// and the projecting wood, plaster, ironwork and tile are geometry.
export function fronts(scene){
  const group=new T.Group()
  group.name='Portales · bajo la lluvia'
  scene.add(group)
  let seed=28191
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function canvas(w,h){
    const b=document.createElement('canvas')
    b.width=w;b.height=h
    return b.getContext('2d')
  }
  function tex(c){
    const m=new T.CanvasTexture(c.canvas)
    m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
    return m
  }
  function plane(mat,x,y,z,w,h,ry=0){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),mat)
    m.position.set(x,y,z);m.rotation.y=ry
    group.add(m);return m
  }
  function paint(c,opt={}){
    return new T.MeshBasicMaterial({map:tex(c),toneMapped:false,...opt})
  }
  const signs=[
    // side, centre Y, centre Z, size, hue, enamel lettering, local spill
    [1,8.91,-5.9,1.32,4.81,'#1aeaff','HOTEL',1],
    [1,5.99,-10.6,1.99,2.36,'#ff3168','FLORES',1.35],
    [1,7.85,-19.3,1.78,2.1,'#ff8836','PAN',.72],
    [-1,6.7,-10.2,.88,2.65,'#ff6937','CAFÉ',.95],
    [-1,9.41,-11.75,.74,2.41,'#0baef1','AZUL',.57],
    [1,4.87,-31,1.87,1.09,'#2affe2','+',.55],
    [-1,4.25,-33.74,1.12,3.19,'#f1403f','SOL',.6],
    [1,6.54,-42.7,1.12,3.71,'#ff4665','SUR',.6]
  ]
  const blade=(s,w)=>s===1?7.95-(.97+w*.5):-3.55+(.87+w*.5)
  const fields=signs.map(([s,y,z,w,h,color,title,gain])=>
    [blade(s,w),y,z,new T.Color(color),h,gain])
  const positions=[],colors=[],indices=[],cache=new Map()
  function emit(x,y,z,color,k=1){
    let c=cache.get(color)
    if(!c){c=new T.Color(color);cache.set(color,c)}
    let r=.18,g=.27,b=.49
    for(const [xx,yy,zz,l,span,gain] of fields){
      const u=x-xx,v=Math.max(0,Math.abs(y-yy)-span*.37),d=z-zz
      if(Math.abs(d)>7||Math.abs(u)>5)continue
      const a=gain*4.2/(.86+u*u+v*v*1.4+d*d)
      r+=l.r*a;g+=l.g*a;b+=l.b*a
    }
    // Spill from shop windows, reflected by the road below.
    const shop=Math.max(0,1-Math.abs(1.95-y)*.29)*(.56+.31*Math.sin(z*1.8))
    r+=shop;g+=shop*.48;b+=shop*.13
    colors.push((r*(.012+c.r))*k,(g*(.012+c.g))*k,(b*(.012+c.b))*k)
    positions.push(x,y,z)
  }
  function quad(a,b,c,d,color,k=1){
    const j=positions.length/3
    for(const pt of [a,b,c,d])emit(...pt,color,k)
    indices.push(j,j+1,j+2,j,j+2,j+3)
  }
  function box(x,y,z,w,h,l,col,f=1){
    const a=x-w*.5,b=x+w*.5,c=y-h*.5,d=y+h*.5,e=z-l*.5,g=z+l*.5
    const p=[a,c,e],q=[a,c,g],r=[b,c,g],s=[b,c,e],t=[a,d,e],u=[a,d,g],v=[b,d,g],w0=[b,d,e]
    quad(p,q,u,t,col,f*.8);quad(r,s,w0,v,col,f*.72)
    quad(q,r,v,u,col,f*.54);quad(s,p,t,w0,col,f*.38)
    quad(t,u,v,w0,col,f*1.75);quad(q,p,s,r,col,f*.19)
  }
  function beam(a,b,width,col,sides=6){
    const p=new T.Vector3(...a),q=new T.Vector3(...b)
    const dir=q.clone().sub(p).normalize()
    const d1=new T.Vector3(0,0,1)
    if(Math.abs(dir.z)>.85)d1.set(1,0,0)
    d1.cross(dir).normalize().multiplyScalar(width)
    const d2=dir.clone().cross(d1)
    let last
    for(let n=0;n<=sides;n++){
      const a=n*2*Math.PI/sides
      const dv=d1.clone().multiplyScalar(Math.cos(a)).addScaledVector(d2,Math.sin(a))
      const pts=[p.clone().add(dv).toArray(),q.clone().add(dv).toArray()]
      if(n)quad(last[0],last[1],pts[1],pts[0],col,.78+.58*dv.y/width+.32*Math.cos(a))
      last=pts
    }
  }
  const wrought=canvas(432,176)
  wrought.strokeStyle='#1a1824'
  for(let i=0;i<6;i++){
    const x=i*72+36
    wrought.lineWidth=5;wrought.beginPath();wrought.moveTo(x,0);wrought.lineTo(x,176);wrought.stroke()
    wrought.lineWidth=3.5
    for(const k of [-1,1])for(const j of [-1,1]){
      wrought.beginPath();wrought.moveTo(x,88)
      wrought.bezierCurveTo(x+k*3,88+22*j,x+35*k,88+27*j,x+32*k,88+52*j)
      wrought.bezierCurveTo(x+30*k,88+75*j,x+5*k,88+68*j,x+11*k,88+50*j)
      wrought.stroke()
    }
    wrought.fillStyle='#593f32';wrought.fillRect(x-5,85,10,10)
  }
  for(const y of [7,18,153,168])wrought.fillStyle='#161523',wrought.fillRect(0,y,432,4)
  const iron=paint(wrought,{alphaTest:.29,side:T.DoubleSide})
  const names=['LA TERRAZA','LIRIO','HORNO DE LEÑA','SANTA ANA','ARTESANÍAS','EL MOLINO','AZUAY','HELADOS','PAN DEL DÍA','TALLER']
  const bases=['#31465e','#604950','#29424c','#3e4862','#524254','#4b414c','#364153','#454956','#3b4344','#584956']
  function building(side,i,near,far,floors){
    const right=side===1,X=right?7.95:-3.55,Z=(near+far)/2
    const w=near-far,h=3.78+(floors-1)*3.27,j=i+(right?0:5),n=Math.round(w/2.8)
    const local=x=>X-x*side
    const localbox=(x,y,z,a,b,c,col,k)=>box(local(x),y,z,a,b,c,col,k)
    const pilaster=j%3===1?0x9f8981:j%3===0?0x838ca2:0x9e9694
    const trim=[0x4c534f,0x563935,0x443536,0x2b343f][j%4]
    const sz=right&&i<2||!right&&i===0?80:45
    const m=canvas(Math.ceil(w*sz),Math.ceil(h*sz))
    const Y=y=>(h-y)*sz,A=z=>(w*.5+side*(z-Z))*sz
    function rect(z,y,l,b,color){
      m.fillStyle=color;m.fillRect(A(z)-l*sz/2,Y(y)-b*sz/2,l*sz,b*sz)
    }
    function spot(z,y,rz,ry,col,alpha=1){
      m.save()
      m.globalAlpha=alpha
      m.translate(A(z),Y(y));m.scale(rz*sz,ry*sz)
      const g=m.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,col);g.addColorStop(1,col+'00')
      m.fillStyle=g;m.fillRect(-1,-1,2,2);m.restore()
    }
    const grd=m.createLinearGradient(0,0,0,h*sz)
    ;['#171c25',bases[j],'#222633','#191623'].forEach((c,k)=>grd.addColorStop([0,.26,.78,1][k],c))
    rect(Z,h/2,w+.3,h+.3,grd)
    for(let n=0;n<650;n++){
      const x=far+w*rand(),y=h*rand()
      rect(x,y,.015+.085*rand(),.2+rand()**3*1.4,rand()<.77?'#0f17220e':'#ffffff08')
    }
    for(let k=0;k<2;k++){
      const off=k?near-.23:far+.23
      rect(off,h/2,.63,h,'#00000033')
      for(let y=.31;y<h;y+=.44)localbox(.05,y,off,.2,.41,.38,pilaster,.62)
      localbox(.139,h*.51,off+side*.14,.06,h*.98,.065,pilaster)
    }
    for(let y=3.78;y<h+.1;y+=3.27){
      rect(Z,y-.23,w,.38,'#0c132375')
      localbox(.046,y-.11,Z,.17,.24,w,pilaster,.47)
      localbox(.073,y+.028,Z,.26,.082,w,pilaster)
    }
    const W=(w-.64)/n
    for(let a=0;a<n;a++){
      const z=far+.32+(a+.5)*W
      const shop=W*.835
      spot(z,3.08,W*.93,2.5,'#ff9245',.38)
      for(let m0=0;m0<9;m0++){
        const cz=z+(m0-4)*shop/9
        rect(cz,1.64,shop/9,2.89,['#cba188','#714f36','#ae7140','#f6bf7e','#6c4133','#df9556'][Math.floor(rand()*6)])
      }
      for(let k=0;k<42;k++){
        const y=[.63,1.23,2.03][k%3],H=.12+rand()*.4
        rect(z+(rand()-.5)*shop,y+H/2,.09+rand()*.18,H,rand()<.3?'#3b2229bc':'#16212a6e')
      }
      for(const y of [.62,1.23,2.03,2.65])rect(z,y,shop,.056,'#2e221f')
      for(let k=-2;k<=2;k++)localbox(.052,1.62,z+k*shop/4,.091,2.96,.065,trim)
      localbox(.082,.385,z,.2,.51,shop,trim)
      localbox(.054,2.63,z,.095,.068,shop,trim)
      localbox(.098,3.08,z,.21,.12,shop+.16,pilaster)
      rect(z,3.32,shop+.14,.402,'#181c21')
      m.fillStyle='#fff1c7';m.font='bold '+Math.round(sz*.237)+'px serif'
      m.textAlign='center';m.fillText(names[j],A(z),Y(3.245),shop*sz*.91)
      if((j+a)%4!==1){
        const fabric=[0x771d32,0x47474b,0x173849,0x74493d][j%4]
        for(let f=0;f<12;f++){
          const lo=z-shop/2+f*shop/12,hi=lo+shop/12
          const col=f%2||j%2?fabric:0xb39b78
          quad([local(.08),3.045,lo],[local(1.18),2.64,lo],[local(1.18),2.64,hi],[local(.08),3.045,hi],col)
          localbox(1.18,2.548,(lo+hi)/2,.046,.194,shop/12,col)
        }
      }
      for(let f=1;f<floors;f++){
        const base=3.78+(f-1)*3.27
        const balcony=f===1||((a+j)%3!==1&&f===2)
        const bottom=base+(balcony?.09:.51)
        const top=base+2.55,y=(top+bottom)/2,hh=top-bottom
        const ww=W*.5,lit=rand()<.56
        rect(z,y-.05,ww+.39,hh+.44,'#10132097')
        rect(z,y,ww+.125,hh+.088,'#100f18')
        const win=m.createLinearGradient(0,Y(top),0,Y(bottom))
        const glass=lit?(rand()<.7?['#946350','#ffdb95','#b5794d','#793830']:['#5a5576','#c3dbff','#70849c','#34475a']):['#070c12','#16202c','#182c40','#050814']
        glass.forEach((c,k)=>win.addColorStop([0,.23,.69,1][k],c))
        if(lit)spot(z,y,ww*1.39,hh,'#feb256',.24)
        rect(z,y,ww,hh,win)
        const gap=.24+rand()*.35
        for(let l=0;l<28;l++){
          const v=(l+.5)/28-.5
          if(Math.abs(v)>gap*.5)rect(z+ww*v,y,ww/28,hh,l%3?'#23151979':'#f7dfab36')
        }
        if(lit){
          spot(z,top-.41,.46,.41,'#fff4c9',.93)
          rect(z,top-.43,.28,.06,'#fffbd1')
        }
        for(let k=1;k<6;k++)rect(z,bottom+hh*k/6,ww,.033,'#1c161b')
        for(let k=-1;k<=1;k++)rect(z+ww*k/4,y,.03,hh,'#1a1c22')
        for(const k of [-1,1]){
          localbox(.041,y,z+k*ww*.5,.103,hh+.14,.107,trim)
          localbox(.091,y,z+k*(ww*.5+.102),.165,hh+.26,.121,pilaster,.68)
          if((j+f)%3===1){
            localbox(.102,y,z+k*(ww*.5+.31),.117,hh,.272,trim)
            for(let u=1;u<13;u++)localbox(.17,bottom+hh*u/13,z+k*(ww*.5+.31),.03,.054,.239,trim,1.43)
          }
        }
        localbox(.052,y,z,.104,hh,.06,trim)
        localbox(.054,top-.56,z,.1,.067,ww,trim)
        localbox(.09,top+.078,z,.19,.182,ww+.405,pilaster,.68)
        localbox(.16,top+.172,z,.328,.085,ww+.567,pilaster)
        localbox(.12,top+.14,z,.253,.284,.19,pilaster)
        localbox(.14,bottom-.074,z,.295,.149,ww+.417,pilaster,.71)
        if(!balcony)continue
        const bw=ww+.713
        rect(z,base-.22,bw,.314,'#0b121bb3')
        localbox(.422,base+.017,z,.844,.176,bw+.075,trim)
        localbox(.46,base+.101,z,.94,.055,bw+.097,pilaster)
        plane(iron,local(.89),base+.61,z,bw,.91,-side*Math.PI*.5)
        localbox(.892,base+1.04,z,.071,.056,bw+.057,trim)
        localbox(.89,base+.193,z,.059,.044,bw,0x192331)
        for(const dir of [-1,1]){
          const end=z+dir*bw*.5
          localbox(.89,base+.606,end,.057,.97,.061,0x17151f)
          localbox(.46,base+1.036,end,.9,.053,.059,trim)
          for(const d of [.25,.43,.63,.79])localbox(d,base+.61,end,.028,.9,.028,0x17151f)
          beam([local(.7),base-.05,z+dir*bw*.29],[local(.025),base-.53,z+dir*bw*.29],.064,trim,4)
        }
        if((j+a+f)%3!==0&&i<3){
          localbox(.76,base+.877,z,.38,.23,bw*.67,0x84372a,.84)
          for(let g=0;g<60;g++){
            const d=.63+rand()*.39,u=z+(rand()-.5)*bw*.7,v=base+.99+rand()*.183
            const petal=g%5===1
            const tone=petal?(j%2?0xff3248:0xffb143):0x36502d
            quad([local(d),v,u],[local(d+.09),v-.032,u+.081],[local(d+.15),v-(petal?.088:.48*rand()),u+.032],[local(d+.07),v-.07,u-.046],tone,petal?1.95:1)
          }
        }
      }
    }
    // Faded limewash around the boxes and a smooth, coloured cone of
    // reflected light on the neighboring building under each blade sign.
    m.globalCompositeOperation='lighter'
    for(const [s,cy,cz,sw,sh,col] of signs){
      if(s!==side||cz>near+6||cz<far-6)continue
      for(let k=-1;k<=1;k++)spot(cz,cy+sh*.29*k,3.3,3.1,col,.14)
      spot(cz,cy,1.55,sh*.76,col,.39)
    }
    m.globalCompositeOperation='source-over'
    const pixels=m.getImageData(0,0,m.canvas.width,m.canvas.height),p=pixels.data
    for(let n=0;n<p.length;n+=4){
      const noise=(rand()-.5)*19
      p[n]+=noise;p[n+1]+=noise;p[n+2]+=noise
    }
    m.putImageData(pixels,0,0)
    plane(paint(m),X,h*.5,Z,w,h,-side*Math.PI*.5)
    localbox(-3,h*.5,Z,5.97,h,w,bases[j],1.05)
    localbox(-2.94,h+.153,Z,5.86,.319,w,0x4e4344,.6)
    for(const z of [near,far]){
      quad([local(-.01),h+.28,z],[local(-3.77),h+1.63,z],
        [local(-5.9),h+.81,z],[local(-5.9),h+.28,z],0x524d54,.52)
      beam([local(-.01),h+.31,z],[local(-3.77),h+1.59,z],.074,0x634840)
    }
    if(i<4){
      const z=Z+w*.336
      localbox(-1.31,h+1.13,z,.54,1.34,.49,0x4e3e3d)
      localbox(-1.31,h+1.836,z,.672,.176,.65,0x6f5144)
      localbox(-1.15,h+1.73,Z,.042,2.58,.042,0x4d4748)
      for(let k=0;k<4;k++)localbox(-1.185,h+2.342+k*.148,Z,.864-.106*k,.027,.024,0x564841)
    }
    localbox(.18,h-.06,Z,.82,.21,w,0x786457)
    localbox(.235,h+.035,Z,.892,.136,w+.018,0x392628)
    for(let u=0;u<w;u+=.36)localbox(.333,h-.22,far+u,.44,.17,.122,trim)
    for(let u=0;u<w;u+=.181){
      const a=far+u,b=a+.183,mid=(a+b)/2
      const eave=local(.75),ridge=local(-3.77)
      const tints=[0x653126,0x673835,0x833d2b,0x472c2c,0x6a3528],tint=tints[Math.floor(rand()*5)]
      quad([eave,h+.14,a],[ridge,h+1.6,a],[ridge,h+1.69,mid],[eave,h+.23,mid],tint,1.32)
      quad([eave,h+.23,mid],[ridge,h+1.69,mid],[ridge,h+1.6,b],[eave,h+.14,b],tint,.71)
      quad([eave,h+.14,a],[eave,h+.08,a],[eave,h+.08,b],[eave,h+.23,mid],tint,.52)
    }
    beam([local(.749),h+.097,near],[local(.749),h+.097,far],.084,0x5a4e53)
    const pipeZ=far+.284
    beam([local(.25),.18,pipeZ],[local(.25),h-.54,pipeZ],.065,0x876454,9)
    beam([local(.25),h-.54,pipeZ],[local(.75),h+.1,pipeZ],.064,0x876454,9)
    for(let y=.54;y<h-.5;y+=1.51)localbox(.231,y,pipeZ,.208,.058,.176,0x363646)
  }
  const lots=[
    [1,[3,-6.53,-15.86,-24.7,-35.35,-47],[4,3,4,3,3]],
    [-1,[-4,-13.49,-21.64,-30.06,-38.02,-47],[3,4,3,3,2]]
  ]
  for(const [side,z,stories] of lots)stories.forEach((n,j)=>building(side,j,z[j],z[j+1],n))

  // Enamel signs. Bright tubes are painted several times, first into a
  // wide halo, last as a white filament with a narrow coloured envelope.
  const bloom=canvas(128,128)
  const glow=bloom.createRadialGradient(64,64,0,64,64,64)
  ;[[0,1],[.09,.83],[.19,.46],[.37,.19],[.64,.057],[1,0]].forEach(([k,a])=>glow.addColorStop(k,'rgba(255,255,255,'+a+')'))
  bloom.fillStyle=glow;bloom.fillRect(0,0,128,128)
  const halo=tex(bloom)
  const lamps=[]
  for(const [s,cy,cz,w,h,hue,letters,gain] of signs){
    const X=s===1?7.95:-3.55,cx=blade(s,w)-(letters==='AZUL'?.237:0)
    const c=canvas(250,Math.round(250*h/w)),W=c.canvas.width,H=c.canvas.height
    c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle'
    c.beginPath();c.roundRect(5,5,W-10,H-10,letters==='FLORES'?62:letters==='PAN'?[116,116,34,34]:28)
    c.fillStyle='#101326';c.fill()
    c.strokeStyle='#8293a2';c.lineWidth=5;c.stroke()
    c.save();c.clip()
    for(let j=0;j<2500;j++){
      c.fillStyle=rand()>.5?'#0106063d':'#ffffff13'
      c.fillRect(rand()*W,rand()*H,rand()*2,rand()*9)
    }
    function tube(color,weight,stroke){
      for(const [size,power,white] of [[8,.053,false],[5,.12,false],[2.6,.37,false],[1.46,.87,false],[1,1,false],[.46,1,true]]){
        c.globalAlpha=power;c.strokeStyle=white?'#fffef0':color
        c.lineWidth=weight*size;stroke()
      }
      c.globalAlpha=1
    }
    function outline(inset,color){
      tube(color,5,()=>{c.beginPath();c.roundRect(inset,inset,W-inset*2,H-inset*2,inset+12);c.stroke()})
    }
    if(letters==='FLORES'){
      // Blossom with five arced petals on a midnight enamel field.
      tube(hue,6,()=>{
        c.save();c.translate(125,109)
        for(let p=0;p<5;p++){
          c.beginPath();c.moveTo(0,-17)
          c.bezierCurveTo(-66,-67,-3,-100,0,-72)
          c.bezierCurveTo(8,-104,65,-60,0,-17)
          c.stroke();c.rotate(Math.PI*2/5)
        }
        c.restore()
      })
      tube('#ffb43f',6,()=>{c.beginPath();c.arc(125,109,10,0,Math.PI*2);c.stroke()})
      tube('#2de7b5',4,()=>{
        c.beginPath();c.moveTo(111,198);c.quadraticCurveTo(86,153,34,158)
        c.quadraticCurveTo(54,193,111,198);c.moveTo(140,198)
        c.quadraticCurveTo(165,153,216,158);c.quadraticCurveTo(196,193,140,198);c.stroke()
      })
      c.font='bold 46px sans-serif'
      tube(hue,3.7,()=>c.strokeText(letters,125,242,194))
      tube(hue,3,()=>{c.beginPath();c.moveTo(33,270);c.lineTo(217,270);c.stroke()})
    }else if(letters==='PAN'){
      tube('#ffbd42',8,()=>{
        c.beginPath();c.moveTo(39,149)
        c.bezierCurveTo(14,59,228,53,211,149)
        c.lineTo(195,172);c.lineTo(57,172);c.closePath()
        c.moveTo(83,98);c.lineTo(94,123);c.moveTo(118,87)
        c.lineTo(130,117);c.moveTo(157,91);c.lineTo(169,119);c.stroke()
      })
      tube(hue,5,()=>{
        c.beginPath();c.moveTo(113,65);c.bezierCurveTo(90,53,125,39,106,32)
        c.moveTo(140,65);c.bezierCurveTo(121,53,152,48,136,34);c.stroke()
      })
      c.font='bold 79px serif'
      tube(hue,5,()=>c.strokeText(letters,125,230,197))
    }else if(letters==='+'){
      tube(hue,15,()=>{c.beginPath();c.moveTo(80,H/2);c.lineTo(170,H/2);c.moveTo(125,H/2-45);c.lineTo(125,H/2+45);c.stroke()})
    }else{
      const hotel=letters==='HOTEL'
      outline(19,hotel?'#ff3768':hue)
      const lh=(H-118)/letters.length
      c.font='bold '+Math.round(lh*.883)+'px sans-serif'
      for(let k=0;k<letters.length;k++)tube(hue,8,()=>c.strokeText(letters[k],125,67+lh*(k+.52),153))
      tube('#ffbf5d',4,()=>{
        c.beginPath();c.moveTo(61,56);c.lineTo(102,56);c.lineTo(125,38)
        c.lineTo(148,56);c.lineTo(189,56);c.moveTo(88,H-49);c.lineTo(162,H-49);c.stroke()
      })
    }
    c.restore()
    const mat=paint(c,{alphaTest:.3})
    const bladeFace=plane(mat,cx,cy,cz+.106,w,h)
    const start=positions.length
    if(letters==='PAN'){
      box(cx,cy-h*.177,cz,w*.946,h*.617,.202,0x34374e)
      beam([cx,cy+h*.087,cz-.1],[cx,cy+h*.087,cz+.1],w*.47,0x34374e,20)
    }else box(cx,cy,cz,w*.926,h*.978,.202,0x34374e)
    // Hinged blades do not all sit perfectly square to the pavement.
    // Tilt just the painted steel case; brackets remain fixed in the wall.
    const tilt=letters==='CAFÉ'?.087:letters==='SOL'?-.062:letters==='FLORES'?-.025:0
    if(tilt){
      bladeFace.rotation.z=tilt
      const sn=Math.sin(tilt),cs=Math.cos(tilt)
      for(let k=start;k<positions.length;k+=3){
        const x=positions[k]-cx,y=positions[k+1]-cy
        positions[k]=cx+cs*x-sn*y;positions[k+1]=cy+sn*x+cs*y
      }
    }
    for(const d of [-1,1]){
      const y=cy+d*h*.32
      box((X+cx)/2,y,cz,Math.abs(X-cx),.091,.12,0x524847)
      beam([X,y+.35*d,cz],[cx+.13*s,y,cz],.031,0x514d51)
      box(X-s*.06,y,cz,.16,.87,.238,0x403942)
    }
    const light=new T.SpriteMaterial({map:halo,color:hue,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false})
    const haze=new T.Sprite(light)
    haze.position.set(cx,cy,cz+.31)
    haze.scale.set(w*3.72,h*1.88,1)
    group.add(haze)
    lamps.push([mat,light,gain])
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh.setIndex(indices)
  const shell=new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}))
  shell.name='Forja, teja y estuco'
  group.add(shell)
  return t=>{
    for(let j=0;j<lamps.length;j++){
      const [mat,light,gain]=lamps[j]
      const pulse=.96+.038*Math.sin(t*3.24+j*1.66)
      const hum=j===3?.13*Math.pow(Math.max(0,Math.sin(t*1.87)),12)*Math.sin(t*44):0
      mat.color.setScalar(pulse+hum)
      light.opacity=.34*gain*(pulse+hum)
    }
  }
}
