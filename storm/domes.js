// Catedral Nueva as seen from the street. One static mesh for stone, ceramic
// panels and ironwork. Radiance is baked into the vertices in linear space.
import * as T from 'three'

export function domes(scene){
  const root=new T.Group()
  root.name='Catedral Nueva · cúpulas'
  root.position.set(2,0,-74)
  scene.add(root)
  const points=[],radiance=[],index=[],lights=[]
  const {sin,cos,PI,sqrt,exp,pow}=Math,TAU=PI*2
  let seed=32457
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k]
  const sum=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
  const ink=[.008,.011,.021],stone=[.66,.344,.136],gold=[2.5,1.19,.18],
        ash=[.074,.049,.041],plaster=[1.22,.708,.323],flame=[4.7,1.72,.34],
        chalk=[.245,.39,.698],lead=[.027,.03,.051],iron=[.015,.018,.028],
        blue=[.021,.14,.75],brick=[.274,.067,.026]
  function v(p,c){
    const i=points.length/3
    points.push(...p);radiance.push(...c)
    return i
  }
  function quad(a,b,c,d,C,D=C,E=D,F=E){
    const i=v(a,C);v(b,D);v(c,E);v(d,F)
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  // A local tangent plane allows the same mouldings to wrap around both
  // the octagonal side drums and the central lantern.
  function plane(X,Z,a=0){
    const s=sin(a),c=cos(a)
    const P=(x,y,z=0)=>[X+c*x+s*z,y,Z+c*z-s*x]
    function panel(x,y,z,w,h,C,D=C){
      quad(P(x-w/2,y,z),P(x+w/2,y,z),P(x+w/2,y+h,z),P(x-w/2,y+h,z),C,C,D,D)
    }
    function block(x,y,z,w,h,d,C,D=C){
      const l=x-w*.5,r=x+w*.5,b=z-d,t=y+h
      panel(x,y,z,w,h,C,D)
      for(const [p,k] of [[l,.51],[r,.25]])
        quad(P(p,y,b),P(p,y,z),P(p,t,z),P(p,t,b),mul(C,k),mul(C,k),mul(D,k),mul(D,k))
      quad(P(l,y,b),P(r,y,b),P(r,y,z),P(l,y,z),mul(C,.26))
      quad(P(l,t,b),P(r,t,b),P(r,t,z),P(l,t,z),sum(mul(D,.23),chalk,.19))
    }
    function ring(x,y,z,r,R,C,n=24,sweep=TAU,offset=0){
      const pt=(u,j)=>P(x+u*cos(offset+sweep*j/n),y+u*sin(offset+sweep*j/n),z)
      for(let j=0;j<n;j++)quad(pt(r,j),pt(R,j),pt(R,j+1),pt(r,j+1),mul(C,.9+.16*cos(TAU*j/n)))
    }
    function lancet(x,y,z,w,h,C,glow,bars=true){
      const r=w*.5,u=y+h-r
      panel(x,y,z,w,h-r,mul(glow,.26),glow)
      ring(x,u,z,0,r,glow,12,PI)
      for(const [l,k] of [[1.33,.64],[1.23,1.58],[1.13,.38]]){
        const R=r*l,ds=r*.102
        for(const side of [-1,1])panel(x+side*(R-ds*.5),y,z+.012,ds,h-r,mul(C,k),mul(C,k*.57))
        ring(x,u,z+.012,R-ds,R,mul(C,k),12,PI)
      }
      if(bars){
        panel(x,y,z+.022,.043*w,h,lead)
        for(const H of [.3,.6,1])panel(x,y+H*(h-r),z+.022,w,.056*w,iron)
        ring(x,u,z+.023,.51*r,.58*r,lead,10,PI)
      }
      block(x,y-.076*w,z+.081*w,w*1.62,.08*w,.21*w,C)
      for(const side of [-1,1])panel(x+side*r*1.22,u-.041*w,z+.039*w,w*.26,w*.095,C)
    }
    return {P,panel,block,ring,lancet}
  }
  function radial(X,Z,r,y,a){return [X+r*sin(a),y,Z+r*cos(a)]}
  function moulding(X,Z,y,rows,n,k=1){
    // A row gives the upper edge and the colour of the band below it.
    for(let j=0;j<n;j++){
      const a=TAU*j/n,b=TAU*(j+1)/n
      const pa=(i,s)=>radial(X,Z,rows[i][1],y+rows[i][0],s)
      const shade=t=>k*(.25+.46*pow(Math.max(0,cos(t-.65)),2)+.21*cos(3*t+.9)+.43*pow(cos(t*4+.33),4))
      for(let i=1;i<rows.length;i++){
        const C=rows[i][2],D=rows[i][3]||C
        const l=shade(a),r=shade(b)
        quad(pa(i-1,a),pa(i-1,b),pa(i,b),pa(i,a),sum(mul(C,l),chalk,.019),sum(mul(C,r),chalk,.019),sum(mul(D,r),chalk,.014),sum(mul(D,l),chalk,.014))
      }
    }
  }
  function shell(X,Z,base,r,h,n,k){
    const pt=(a,q,d=0)=>radial(X,Z,(r+d)*cos(q),base+(h+d)*sin(q),a)
    // Cobalt bands meet at the lantern. Small variations in the glaze
    // break up both the broad blue wash and individual specular streaks.
    const col=(a,q,dark)=>{
      const x=sin(a)*cos(q),y=sin(q)
      const spot=(u,v,p,b)=>exp(-((x-u)**2*p+(y-v)**2*b))
      const key=.33+.63*pow(cos(a*3.5+.2),6)*(1-y*.86)+.8*spot(-.41,.5,3,6)+.72*spot(.82,.22,18,6)
      let c=mul(dark?[.014,.065,.52]:[.088,.48,1.24],key)
      const spec=.8*spot(-.55,.52,125,31)+.64*spot(.78,.34,240,12)+.63*spot(.2,.09,65,92)
      c=sum(c,[.51,1.31,1.75],spec*(dark?.44:1))
      c=sum(c,[.63,.94,1],pow(y,11)*.48)
      return mul(c,k*(.57+.52*sqrt(Math.max(0,cos(q)))))
    }
    const cols=n*12,rows=31
    for(let j=0;j<cols;j++){
      const a=TAU*j/cols,b=TAU*(j+1)/cols,dark=(j+2)%12<4
      for(let i=0;i<rows;i++){
        const u=1.434*i/rows,w=1.434*(i+1)/rows,l=.84+.25*random()+(random()<.012?.84:0)
        const hue=(t,q)=>mul(col(t,q,dark),l)
        quad(pt(a,u),pt(b,u),pt(b,w),pt(a,w),hue(a,u),hue(b,u),hue(b,w),hue(a,w))
      }
    }
    for(let j=0;j<n;j++){
      const a=TAU*j/n
      for(let i=0;i<17;i++){
        const u=1.415*i/17,w=1.415*(i+1)/17
        const line=(d,v)=>pt(a+d/(r*cos(v)),v,.046)
        const C=mul([.68,.96,1.28],k*(.72+.42*cos(a*3+.25)))
        quad(line(-.061,u),line(.061,u),line(.061,w),line(-.061,w),C,C,mul(C,1.2),mul(C,1.2))
      }
    }
  }
  function pinnacle(X,Z,y,r,C){
    moulding(X,Z,y,[[0,r],[.18*r,r*1.15,C],[.61*r,r*.65,C],[1.02*r,r*.97,C],[1.46*r,r*.69,C],[2.14*r,.018,C]],8)
  }
  function lantern(X,Z,y,h,main){
    const k=h/5.9,r=k*1.25
    const rings=[[0,1.13],[.23,1.2,stone],[.35,1.06,plaster],[.5,1.11,ash],[.61,1.13,plaster],[.68,.96,stone],[2.71,.96,ash,lead],[2.83,1.07,stone],[2.97,1.15,ash],[3.12,1.19,plaster],[3.2,1.03,stone],[3.32,1.08,plaster],[3.34,0,lead]]
    moulding(X,Z,y,rings.map(([v,s,c,d])=>[v*k,r*s,c,d]),32,1.35)
    for(let j=0;j<10;j++){
      const a=j*TAU/10,p=radial(X,Z,r*.97,0,a)
      const face=plane(p[0],p[2],a)
      face.lancet(0,y+.77*k,.004,.43*r,1.72*k,plaster,mul(flame,j%3?.75:1.2),false)
      face.block(.31*r,y+.67*k,.08*r,.105*r,2.01*k,.19*r,plaster,stone)
    }
    const cap=[[3.33,1],[3.67,.95,blue],[3.92,.76,chalk],[4.12,.5,plaster],[4.17,.33,stone],[4.4,.35,plaster],[4.71,.12,gold],[4.78,0,gold]]
    moulding(X,Z,y,cap.map(([v,s,c])=>[v*k,r*s,c]),24)
    const face=plane(X,Z)
    const shine=[4.9,2.52,.58]
    face.block(0,y+4.47*k,0,.102*k,1.43*k,.11*k,shine)
    face.block(0,y+5.37*k,0,1.02*k,.102*k,.113*k,shine)
    face.ring(0,y+5.42*k,.008,.238*k,.269*k,gold,16)
    for(const [x,v] of [[0,5.9],[.51,5.42],[-.51,5.42],[0,4.78]])face.ring(x*k,y+v*k,.012,0,.074*k,shine,8)
    lights.push([X,y+1.78*k,Z+r+.1,main?7:5,[1,.46,.104],.22])
    lights.push([X,y+5.43*k,Z+.1,2.9,[1,.74,.253],.28])
  }
  function cupola(X,Z,base,r,h,top,main){
    const n=main?16:8,L=main?5.43:4.14,low=base-L
    const bands=[[-.6,r+.24],[.02,r+.24,ash],[.22,r+.38,plaster],[.32,r+.23,stone],[.46,r+.27,plaster],[.53,r,ash],
      [L-1.74,r,stone,ash],[L-1.6,r+.1,stone],[L-1.52,r+.17,plaster],[L-1.46,r+.11,lead],
      [L-1.38,r+.18,stone],[L-1.23,r+.29,plaster],[L-1.18,r+.16,ash],[L-.55,r+.16,stone,ash],
      [L-.49,r+.28,plaster],[L-.41,r+.23,ash],[L-.115,r+.23,lead],[L-.071,r+.35,stone],[L,r+.33,plaster],[L,r-.01,lead]]
    moulding(X,Z,low,bands,n*5,1.32)
    for(let j=0;j<n;j++){
      const a=j*TAU/n,b=a+PI/n,p=radial(X,Z,r,0,a),q=radial(X,Z,r,0,b)
      const pilaster=plane(p[0],p[2],a),face=plane(q[0],q[2],b)
      const hot=.58+.6*cos(a*3)**2,lum=mul(plaster,hot),pitch=2*r*sin(PI/n)
      const y=low+L-1.48
      pilaster.block(0,low+.45,.226,.46,L-2,.29,lum,mul(lum,.34))
      pilaster.block(0,low+.55,.267,.258,L-2.28,.15,mul(lum,1.3),mul(lum,.42))
      pilaster.block(0,y-.35,.31,.58,.15,.23,lum)
      pilaster.block(0,y-.22,.329,.64,.12,.21,stone)
      pilaster.block(0,y+.21,.382,.28,1.41,.28,lum)
      pilaster.block(0,base+.01,.388,.427,.12,.31,plaster)
      const finial=pilaster.P(0,0,.262)
      pinnacle(finial[0],finial[2],base+.11,.13,lum)
      if(main){
        face.lancet(0,low+.68,.017,.92,2.62,lum,mul(flame,.18+.91*random()))
        face.ring(0,low+3.57,.05,0,.136,gold,9)
        face.panel(0,y+.285,.189,pitch*.72,.528,ash)
        face.panel(0,y+.372,.203,pitch*.64,.376,stone)
      }else{
        const mid=low+1.54
        face.ring(0,mid,.018,0,.735,lum)
        face.ring(0,mid,.034,0,.612,iron)
        face.ring(0,mid,.047,0,.526,mul(flame,.46+.37*random()))
        face.ring(0,mid,.063,.245,.282,ink)
        face.panel(0,mid-.55,.064,.055,1.1,ink)
        face.panel(0,mid-.029,.068,1.09,.056,ink)
      }
      for(let f=0;f<6;f++)face.panel(((f+.5)/6-.5)*pitch,base-.4,.251,.099,.304,lum)
      if(cos(a)>.3){
        const loc=pilaster.P(0,low+.53,.35)
        lights.push([...loc,1.7,[1,.61,.21],.23])
      }
    }
    shell(X,Z,base,r,h,n,main?1.16:.91)
    lantern(X,Z,base+h-.107,top-base-h+.107,main)
    lights.push([X,base+h*.23,Z+r+.42,2.74*r,[.12,.58,1],.12])
  }
  function transept(X,Z,w,h,main){
    const f=plane(X,Z)
    f.block(0,0,0,w,h,15,ash,brick)
    // Projected warm pools across the red brick courses. The random bond
    // repeats at half pitch every other row.
    for(let i=0;i<61;i++){
      const count=26
      for(let j=0;j<count;j++){
        const x=((j+.5+.5*(i%2))/count-.5)*w,y=i*h/61
        const wash=.067+.18*(y/h)+.47*pow(Math.max(0,cos(x*TAU/w*2.32)),6)*exp(-((y-h*.59)**2)*.041)
        const beam=(x0,y0)=>y<y0?0:exp(-(((Math.abs(x)-x0)/(.32+.16*(y-y0)))**2)-(y-y0)*.29)
        const pool=beam(w*.347,6.99)+.64*beam(w*.16,6.99)+.48*beam(w*.131,.31)
        const c=sum(mul(brick,wash),[2.32,.634,.097],pool)
        f.panel(x,y,.016,w/count*.966,h/61*.94,sum(ink,c,.67+.57*random()))
      }
    }
    for(const sign of [-1,1]){
      const x=sign*(w*.5-.56)
      f.block(x,0,.78,1.14,h,.79,ash,ink)
      f.panel(x,3.68,.796,1.08,3.9,ash,mul(brick,1.7))
      f.panel(x,7.97,.796,1.08,h-8.4,mul(stone,1.26),mul(ash,.32))
      f.block(x,7.87,1.04,.27,.064,.31,flame)
      for(const k of [0,3.5,7.62,h-.44]){
        f.block(x,k,.91,1.34,.102,.96,stone)
        f.block(x,k+.12,.85,1.21,.135,.99,brick)
      }
      for(const j of [-1,1])f.block(x+j*.29,7.97,.845,.124,h-8.4,.23,stone,brick)
      const postZ=Z+.39
      moulding(X+x,postZ,h,[[0,.55],[.16,.61,stone],[.21,.48,plaster],[1.31,.48,brick,ash],[1.49,.53,stone],[1.6,.48,plaster],[2.24,.071,blue]],8)
      pinnacle(X+x,postZ,h+2.22,.117,gold)
      f.lancet(sign*(w*.5-2.03),7.23,.067,.777,3.04,stone,mul(flame,.36))
      f.block(sign*.347*w,6.96,.367,.29,.06,.37,flame)
      lights.push([sign*.347*w+X,7.04,Z+.42,3.8,[1,.39,.067],.35])
    }
    for(let i=-1;i<=1;i++){
      const x=i*w*.253
      const span=w*.16,arch=6.06-span*.5
      f.lancet(x,.34,.12,span,5.72,stone,lead,false)
      f.ring(x,arch,.154,0,span*.437,mul(flame,.84),14,PI)
      for(let j=0;j<7;j++)f.ring(x,arch,.161,.04,span*.45,lead,1,.055,j*PI/7)
      f.ring(x,arch,.181,span*.136,span*.16,lead,12,PI)
      f.block(x,arch-.094,.22,span*1.23,.095,.23,ash)
      for(let side of [-1,1]){
        const door=x+side*span*.235
        f.panel(door,.41,.15,span*.422,arch-.512,mul(brick,.093),mul(brick,.76))
        for(let j=0;j<3;j++){
          f.panel(door,.59+j*1.42,.171,span*.32,1.32,ash,mul(lead,.5))
          f.panel(door,.71+j*1.42,.182,span*.244,1.04,mul(lead,.6),mul(brick,.43))
        }
        f.ring(x+side*.126,2.36,.211,.038,.081,stone,9)
      }
      f.panel(x,.46,.18,.044,arch-.551,mul(stone,.5))
      for(let j=0;j<3;j++)f.block(x,.117*j,1.28-.297*j,span*1.396,.116,1.272-.297*j,j===2?stone:ash)
    }
    for(const [y,d,c] of [[.3,.27,ash],[6.41,.35,brick],[6.71,.3,stone],[6.84,.2,ash],[h-.47,.27,stone],[h-.28,.33,ash],[h-.115,.39,plaster]]){
      f.block(0,y,d,w+.23,.13,d+.28,c)
    }
    const r=main?2.04:1.46,y=main?10.43:9.26
    for(const [k,c] of [[1.22,brick],[1.17,stone],[1.11,ash],[1.05,plaster],[1,ink],[.95,[.53,.11,.037]]])f.ring(0,y,.32-.17*k,0,r*k,c,48)
    for(let i=0;i<12;i++){
      const a=i*PI/6,x=cos(a)*r*.676,b=y+sin(a)*r*.676
      f.ring(x,b,.243,0,r*.169,ink,12)
      f.ring(x,b,.246,0,r*.13,i%2?gold:chalk,12)
      f.ring(0,y,.248,.15*r,.95*r,iron,2,.041,a+.235)
    }
    f.ring(0,y,.256,0,r*.356,stone)
    f.ring(0,y,.26,0,r*.301,ink)
    f.ring(0,y,.264,0,r*.214,flame)
    lights.push([X,y,Z+.35,r*3.45,[1,.38,.103],.15])
  }
  transept(-9.6,3.33,9.38,12.89,false)
  transept(9.6,4.17,9.38,12.89,false)
  transept(0,6.2,11.26,14.29,true)
  cupola(-9.6,-2.18,16.97,4.04,4.17,25.5,false)
  cupola(9.6,-1.07,16.97,4.04,4.17,25.5,false)
  cupola(0,0,19.86,5.29,5.44,31,true)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(radiance,3))
  geo.setIndex(index)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <fog_vertex>',`
      #include <fog_vertex>
      #ifdef USE_FOG
        vFogDepth*=mix(.86,.52,smoothstep(9.,23.,position.y));
      #endif
    `)
  }
  mat.customProgramCacheKey=()=> 'cupula-luminous'
  root.add(new T.Mesh(geo,mat))

  // Compact halos around the lanterns and balcony lamps. Local fog is
  // intentionally milder around the upper drums, above the street mist.
  const data=new Uint8Array(64*64*4)
  for(let i=0;i<64*64;i++){
    const r=Math.hypot(i%64-31.5,(i>>6)-31.5)/31.5
    const v=Math.max(0,1-r)
    data.set([255,255,255,Math.round(v*v*255/(1+9*r*r))],i*4)
  }
  const map=new T.DataTexture(data,64,64)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  for(const [x,y,z,w,c,opacity] of lights){
    const m=new T.SpriteMaterial({map,color:new T.Color(...c),opacity,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,fog:false})
    const sprite=new T.Sprite(m)
    sprite.position.set(x,y,z)
    sprite.scale.set(w,w,1)
    root.add(sprite)
  }
  function update(){}
  update.root=root
  return update
}
