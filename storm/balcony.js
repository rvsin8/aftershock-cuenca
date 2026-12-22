// The old service balcony. Dimensions in metres, in the same frame as the street.
// All hardware is drawn here, including the iron scrolls and hammered lantern.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function balcony(scene){
  const root=new T.Group(), buckets=new Map(), clock={value:0}
  root.name='Corredor · hierro forjado'
  scene.add(root)
  let seed=291034
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pi=Math.PI, tau=pi*2, V=(...a)=>new T.Vector3(...a), up=V(0,1,0)
  const pixels=new Uint8Array(256*256*4)
  for(let i=0;i<pixels.length;i++)pixels[i]=random()*256
  const grit=new T.DataTexture(pixels,256,256)
  grit.wrapS=grit.wrapT=T.RepeatWrapping
  grit.magFilter=T.LinearFilter
  grit.minFilter=T.LinearMipmapLinearFilter
  grit.generateMipmaps=grit.needsUpdate=true

  // A directional environment for rain-slicked surfaces. The warm lamp and
  // cool reflected shopfront stay in place as the viewpoint drifts past.
  function surface(color,shine,amount,kind='metal'){
    const mat=new T.MeshPhongMaterial({color,shininess:shine,specular:new T.Color().setScalar(.011+amount*.117)})
    mat.customProgramCacheKey=()=> 'lluvia-'+kind
    mat.onBeforeCompile=s=>{
      s.uniforms.balNoise={value:grit}
      s.uniforms.balTime=clock
      s.uniforms.balWet={value:amount}
      s.vertexShader='varying vec3 balP; varying vec3 balN;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        balP=position;
        balN=normal;
      `)
      s.fragmentShader=`
        varying vec3 balP;
        varying vec3 balN;
        uniform sampler2D balNoise;
        uniform float balTime,balWet;
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 babs=abs(balN);
        vec2 buv=babs.x>max(babs.y,babs.z)?balP.zy:(babs.z>babs.y?balP.xy:balP.xz);
        vec3 bnu=texture2D(balNoise,buv*.037).rgb;
        vec3 bnf=texture2D(balNoise,buv*.41).rgb;
        vec3 bnm=texture2D(balNoise,buv*1.39).rgb;
        float bgrit=bnf.g*.3+bnm.b*.25+bnu.b*.45;
        ${kind==='wall'?`
          vec2 uvw=balP.zy;
          float soot=texture2D(balNoise,uvw*vec2(.15,.006)).x;
          float base=smoothstep(6.,6.82,balP.y);
          float ledge=1.-smoothstep(9.,9.62,balP.y);
          float pipe=smoothstep(.009,.25,abs(balP.z-.85));
          float flake=smoothstep(.27,.38,bgrit*.55+soot*.45);
          diffuseColor.rgb*=mix(vec3(.28,.18,.135),vec3(1.),flake)*(.25+base*.75)*(.24+ledge*.76)*(.38+.62*pipe);
          diffuseColor.rgb*=(.27+1.32*bgrit)*(.34+.84*soot);
        `:kind==='wood'||kind==='water'?`
          float knot=length((buv-vec2(.74,1.82))*vec2(1.,3.));
          float grain=texture2D(balNoise,buv*vec2(.024,.74)+.007*bnu.r+.003*exp(-knot*9.)).x;
          diffuseColor.rgb*=.31+.6*bgrit+.86*grain;
        `:`
          float patina=smoothstep(.22,.412,bgrit*.77+.23*bnm.r);
          diffuseColor.rgb=mix(vec3(.049,.059,.054),diffuseColor.rgb,patina)*(.25+1.31*bgrit);
        `}
      `).replace('#include <opaque_fragment>',`
        vec3 bn=inverseTransformDirection(normal,viewMatrix);
        vec3 be=normalize(cameraPosition-balP);
        float bfilm=0.;
        ${kind==='water'?`
          vec2 floorUV=balP.xz;
          vec2 drift=texture2D(balNoise,floorUV*vec2(.019,.061)).rg-.5;
          float film=texture2D(balNoise,floorUV*vec2(.009,.033)+drift*.003).x;
          float lips=abs(fract((floorUV.y-1.)/.192)-.5);
          float pool=.72*film+.21*bnu.x+.07*bnf.z-.36*lips*lips;
          bfilm=smoothstep(.478,.527,pool)*smoothstep(.7,.9,bn.y);
          outgoingLight*=1.-bfilm*.58;
          vec2 cell=floor(buv*6.);
          vec4 rs=texture2D(balNoise,(cell+.5)/256.);
          float age=fract(rs.x+balTime*(.65+.42*rs.w));
          vec2 delta=fract(buv*6.)-.5-(rs.yz-.5)*.36;
          float radius=length(delta);
          float rim=radius-age*.35;
          float wave=cos(rim*111.)*exp(-1500.*rim*rim)*(1.-age);
          bn.xz+=wave*delta*.83*bfilm+.057*(bnf.xy-.5)+.037*(bnu.xy-.5);
          bn=normalize(bn);
          outgoingLight+=vec3(.08,.19,.26)*abs(wave)*bfilm;
        `:`
          bn=normalize(bn+(bnm-.5)*.065);
        `}
        vec3 br=reflect(-be,bn);
        float fres=pow(1.-clamp(dot(be,bn),0.,1.),3.);
        float sky=smoothstep(-.02,.24,br.y);
        vec3 bcast=sky*vec3(.017,.047,.094);
        float glow=pow(max(0.,dot(br,normalize(vec3(.69,.24,-.66)))),12.);
        bcast+=vec3(.029,.27,.42)*glow;
        bcast+=vec3(.27,.065,.008)*pow(max(0.,dot(br,normalize(vec3(-.56,.54,-.7)))),15.);
        float lamp=dot(br,normalize(vec3(-2.,8.4,1.4)-balP));
        bcast+=vec3(1.,.41,.093)*pow(max(0.,lamp),54.);
        outgoingLight+=bcast*(.4+1.3*bgrit)*(balWet+1.55*bfilm)*(.21+fres*1.7);
        #include <opaque_fragment>
      `)
    }
    return mat
  }
  const black=surface(0x1b1b19,68,.72), oxide=surface(0x5a2818,77,.91)
  const copper=surface(0xa35c26,58,.88), gold=surface(0xc58c42,96,1.03)
  const steel=surface(0x454b48,87,.87), rubber=surface(0x18141a,23,.18)
  const adobe=surface(0xc29d70,12,.032,'wall'), trim=surface(0x79603a,26,.17)
  const clay=surface(0x763928,36,.32), glass=surface(0x26373c,128,1.43)
  const wood=surface(0x452817,48,.52,'wood'), wood2=surface(0x64432b,58,.62,'wood')
  const puddle=surface(0x462b23,97,.52,'water'), tile=surface(0xd2dcca,95,.52)
  const cobalt=surface(0x15457a,68,.43)
  const basic=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color().setRGB(r,g,b)})
  const lampGlass=basic(6.3,1.85,.24), lampHot=basic(14,6.1,1.65)
  const amber=basic(.82,.214,.047), dim=basic(.265,.089,.031)
  const drip=basic(.15,.36,.48)

  // Batches include mixed parametric tubes, boxes and turned pieces.
  function shape(m,g,x,y,z,q){
    if(q){if(q.isQuaternion)g.applyQuaternion(q);else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...q)))}
    g.translate(x,y,z)
    if(!buckets.has(m))buckets.set(m,[])
    buckets.get(m).push(g)
  }
  const box=(m,x,y,z,w,h,d,rot)=>shape(m,new T.BoxGeometry(w,h,d),x,y,z,rot)
  const bulb=(m,x,y,z,rx,ry=rx,rz=rx,n=8)=>shape(m,new T.SphereGeometry(1,n,Math.max(4,n>>1)).scale(rx,ry,rz),x,y,z)
  function rod(m,a,b,r,rt=r,n=8){
    const p=V(...a),v=V(...b).sub(p),c=p.addScaledVector(v,.5)
    shape(m,new T.CylinderGeometry(rt,r,v.length(),n),c.x,c.y,c.z,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  }
  function tube(m,points,r,segments=points.length*2,sides=6){
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
    shape(m,new T.TubeGeometry(path,segments,r,sides,false),0,0,0)
  }
  const ring=(m,x,y,z,r,t,rot=[0,0,0],n=18)=>shape(m,new T.TorusGeometry(r,t,5,n),x,y,z,rot)
  const post=(m,x,z,lo,hi,r,top=r,n=8)=>rod(m,[x,lo,z],[x,hi,z],r,top,n)
  // Stucco and tile roof. The outside edge stops before the next facade.
  box(adobe,-2.72,6.18,1.50,.84,7.24,11)
  box(trim,-2.257,6.18,1.5,.103,.24,11)
  box(wood,-2.242,9.516,1.5,.195,.25,11)
  for(let j=0;j<16;j++){
    const z=-3.83+j*.61
    box(wood,-1.96,9.62,z,.82,.128,.098,[0,0,-.16])
    rod(wood,[-2.28,9.14,z],[-1.76,9.62,z],.043,.062,4)
    box(trim,-2.217,9.207,z,.18,.137,.16)
  }
  box(wood2,-1.95,9.706,1.5,1.045,.068,11,[0,0,-.16])
  for(let j=0;j<55;j++){
    const z=-3.91+.20*j
    rod(clay,[-2.34,9.814,z],[-1.404,9.668,z],.067,.087,8)
  }
  rod(oxide,[-1.43,9.533,-4],[-1.43,9.533,6],.082,.082,10)
  // Recessed timber casements, louvres and warm ribbon of interior light.
  function window(z,w,light){
    const y=7.804
    box(wood,-2.271,y,z,.106,2.07,w+.23)
    box(glass,-2.202,y,z,.036,1.89,w)
    for(let j=0;j<2;j++){
      const u=z+(j-.5)*w*.5
      for(let i=0;i<3;i++){
        const h=y+(i-1)*.618
        box(light?(i===2?amber:dim):glass,-2.175,h,u,.012,.57,w*.5-.053)
        for(let k=0;k<7;k++){
          box(wood,-2.157,h-.224+k*.08,u,.047,.061,w*.5-.057,[0,0,.263])
        }
        box(wood2,-2.142,h-.297,u,.089,.051,w*.5)
      }
    }
    for(const sign of [-1,0,1]){
      box(wood2,-2.134,y,z+sign*w*.5,.104,1.98,.067)
      box(wood,-2.116,y,z+sign*w*.5-.043,.041,1.94,.017)
      if(sign)for(let j=0;j<3;j++){
        box(black,-2.071,y+(j-1)*.73,z+sign*w*.456,.018,.038,.134)
        bulb(copper,-2.061,y+(j-1)*.73,z+sign*w*.486,.012)
      }
    }
    for(const sign of [-1,1]){
      box(trim,-2.142,y+sign*1.027,z,.31,.122,w+.33)
      box(trim,-2.12,y+sign*1.089,z,.39,.072,w+.42)
      box(wood,-2.139,y+sign*.938,z,.165,.056,w+.19)
    }
  }
  window(-2.64,1.12,true)
  window(-.51,.99,false)
  window(2.88,1.03,true)

  // Individually strapped copper downpipe, overflow and old cloth wiring.
  const pz=.85
  post(oxide,-2.083,pz,4.9,9.045,.069,.069,16)
  tube(oxide,[[-2.083,9.018,pz],[-2.075,9.183,pz],[-1.89,9.256,pz],[-1.52,9.303,pz],[-1.45,9.49,pz]],.068,16,12)
  for(const y of [6.22,6.61,7.72,8.758,9.01]){
    post(copper,-2.083,pz,y-.03,y+.029,.079,.08,14)
    box(black,-2.231,y,pz,.157,.057,.193)
    for(const a of [-1,1])bulb(gold,-2.152,y,pz+a*.089,.017)
    ring(oxide,-2.083,y+.033,pz,.071,.009,[pi/2,0,0])
  }
  box(steel,-2.185,7.33,.323,.213,.526,.313)
  box(black,-2.087,7.33,.323,.042,.454,.275)
  box(oxide,-2.052,7.33,.323,.04,.423,.245)
  for(let k=0;k<5;k++) box(black,-2.028,7.201+k*.027,.326,.009,.01,.102)
  for(let k=0;k<4;k++){
    const z=.213+.071*k,yy=8.855+k*.089
    post(black,-2.153,z,7.57,7.629,.026)
    tube(rubber,[[-2.153,7.626,z],[-2.151,7.74,z],[-2.192,7.941,z+.056],[-2.18,yy,z+.102],[-2.198,yy+.068,-.23],[-2.107,yy-.19,-1.82],[-2.053,yy+.169,-3.77]],.011+k*.001,27)
  }
  for(let j=0;j<3;j++){
    const z=2.183+.054*j
    tube(rubber,[[-2.063,6.181,z],[-2.106,7.123,z],[-2.1,8.89,z],[-2.19,9.22,z],[-2.04,9.32,.41],[-1.99,9.101,-2.5],[-1.92,9.22,-4]],.016,24)
  }
  // Small blue-and-white ceramic sun plaque, hand-set border and rays.
  box(wood,-2.274,7.804,1.747,.069,.452,.351)
  box(tile,-2.23,7.804,1.747,.027,.414,.314)
  for(const sign of [-1,1]){
    box(cobalt,-2.213,7.804+.18*sign,1.747,.008,.018,.287)
    box(cobalt,-2.213,7.804,1.747+.133*sign,.008,.36,.015)
  }
  for(let k=0;k<12;k++){
    const a=tau*k/12
    box(cobalt,-2.212,7.804+.089*Math.cos(a),1.747+.089*Math.sin(a),.011,.047,.014,[a,0,0])
  }
  ring(cobalt,-2.204,7.804,1.747,.052,.006,[0,pi/2,0],22)
  bulb(gold,-2.212,7.804,1.747,.016,.046,.046,12)

  // Lantern. Four brass reveals around six panes of glowing ground glass.
  const lx=-2,lz=1.4,ly=8.4
  box(black,-2.274,ly+.196,lz,.06,.315,.136)
  for(const sign of [-1,1]){
    bulb(black,-2.269,ly+.196+.156*sign,lz,.036,.061,.061,10)
    bulb(copper,-2.234,ly+.196+.154*sign,lz,.012,.012,.012)
  }
  tube(black,[[-2.27,8.642,lz],[-2.214,8.791,lz],[-2.117,8.852,lz],[lx,8.828,lz],[lx,8.714,lz]],.019,12)
  ring(copper,lx,8.732,lz,.047,.009,[pi/2,0,0])
  post(lampGlass,lx,lz,ly-.159,ly+.158,.102,.139,6)
  post(lampHot,lx,lz,ly-.018,ly+.014,.104,.142,6)
  for(let i=0;i<6;i++){
    const a=tau*i/6,px=Math.sin(a),pz=Math.cos(a)
    rod(black,[lx+.106*px,ly-.174,lz+.106*pz],[lx+.147*px,ly+.162,lz+.147*pz],.0095,.0115)
    bulb(gold,lx+.17*px,ly+.179,lz+.17*pz,.013)
  }
  post(black,lx,lz,8.539,8.58,.164,.185,6)
  post(copper,lx,lz,8.577,8.594,.188,.175,6)
  post(black,lx,lz,8.592,8.694,.174,.032,6)
  post(black,lx,lz,8.199,8.25,.057,.145,6)
  post(copper,lx,lz,8.242,8.265,.145,.143,6)
  bulb(copper,lx,8.175,lz,.033,.05,.033)
  const haloMap=new Uint8Array(64*64*4)
  for(let j=0;j<4096;j++){
    const d=Math.hypot((j%64-31.5)/32,((j>>6)-31.5)/32)
    haloMap.set([255,255,255,Math.round(Math.max(0,Math.exp(-d*d*6)*56+Math.exp(-d*d*41)*81-1))],j*4)
  }
  const glow=new T.DataTexture(haloMap,64,64)
  glow.magFilter=glow.minFilter=T.LinearFilter
  glow.needsUpdate=true
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff8725,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  halo.position.set(-1.91,8.4,1.567)
  halo.scale.set(1.41,1.63,1)
  root.add(halo)

  // Front and side rails, with forged S volutes riveted to each upright.
  function column(x,y,z,h,finial){
    box(black,x,y+h*.5,z,.046,h,.046)
    box(steel,x,y+.046,z,.089,.092,.089)
    for(const level of [.092,.189,h-.107,h-.039]){
      box(level<.14?black:copper,x,y+level,z,.067,.024,.067)
      box(black,x,y+level+.019,z,.059,.014,.059)
    }
    if(finial){
      box(black,x,y+h+.016,z,.094,.067,.094)
      post(copper,x,z,y+h+.047,y+h+.063,.052)
      post(black,x,z,y+h+.058,y+h+.109,.035,.026)
      bulb(gold,x,y+h+.128,z,.036,.043,.036,12)
      post(copper,x,z,y+h+.16,y+h+.192,.018,.003)
    }
  }
  function railing(ax,az,bx,bz,count){
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    const point=(u,y,v=0)=>[ax+(dx*u-dz*v)/len,y,az+(dz*u+dx*v)/len]
    const rail=(m,y,r)=>rod(m,point(0,y),point(len,y),r,r,12)
    rail(oxide,7.02,.036)
    rail(copper,6.983,.016)
    rail(black,6.932,.014)
    rail(black,6.223,.015)
    rail(oxide,6.177,.015)
    const step=len/count
    for(let k=0;k<count;k++){
      const u=(k+.5)*step
      const [x,,z]=point(u,0)
      box(black,x,6.577,z,.018,.726,.018)
      for(const v of [6.297,6.823]){
        post(copper,x,z,v-.017,v+.017,.017,.024)
        post(steel,x,z,v+.017,v+.027,.023,.018)
      }
      if(k%2===0){
        ring(black,x,6.57,z,.047,.008,[0,-Math.atan2(dz,dx),0],14)
        bulb(copper,x,6.57,z,.021,.028,.021)
      }
      for(const side of [-1,1]){
        const h=side===1?6.389:6.775
        const pu=u+side*step*.22
        const scroll=[point(u,6.57),point(u+side*step*.324,6.57-.072*side)]
        for(let i=0;i<11;i++){
          const a=.48-i*.544,r=step*(.223-.017*i)
          scroll.push(point(pu+side*r*Math.cos(a),h+side*r*1.28*Math.sin(a)))
        }
        tube(black,scroll,.0073,14,5)
        bulb(copper,...scroll.at(-1),.0101)
      }
      const pos=point(u+.059,7.003,.026)
      if(random()<.78)bulb(drip,...pos,.0021,.005,.0021)
    }
  }
  for(const x of [-2.176,-1.274,-.46,1.18,1.383])column(x,6.04,1.084,.98,x>-.9)
  railing(-2.176,1.084,-.46,1.084,7)
  railing(1.18,1.084,1.383,1.084,1)
  railing(1.383,1.084,1.383,4.724,13)
  for(const z of [2.294,3.516,4.724])column(1.383,6.04,z,.98,z===2.294)
  // Stair cheeks, handrails and the suspended iron grating.
  for(const x of [-.46,1.18]){
    box(steel,x,5.75,.146,.094,.193,1.96)
    box(black,x,5.862,.141,.069,.067,1.961)
    column(x,5.85,.391,.88,false)
    column(x,5.85,-.766,.658,false)
    const sweep=[[x,7.02,1.084],[x,7.004,.928],[x,6.725,.391],[x,6.662,.146],[x,6.526,-.667],[x,6.47,-.824],[x,6.253,-1.062]]
    tube(oxide,sweep,.034,20,10)
    for(const z of [1.012,.394,-.696]){
      const y=z>.7?7.015:z>0?6.731:6.523
      rod(copper,[x,y-.007,z-.018],[x,y+.007,z+.018],.041,.041,12)
    }
    tube(black,[[x,6.41,1.084],[x,6.181,.391],[x,6.153,.03],[x,6.044,-.766]],.015)
    box(black,x,5.681,-.132,.082,.107,2.6)
    const outer=x+(x<0?-.11:.11)
    rod(black,[outer,5.935,.916],[outer,5.935,-.72],.066,.066,12)
    for(let j=0;j<5;j++)rod(steel,[outer,5.935,.872-j*.366],[outer,5.935,.921-j*.366],.079,.079,12)
    tube(oxide,[[outer,5.935,-.68],[outer,5.931,-.828],[outer,5.836,-.952],[outer,5.63,-.991],[outer,2.2,-.991]],.069,16,10)
    rod(steel,[x,5.76,-.71],[x,4.45,1.67],.041,.041,6)
  }
  for(let j=0;j<5;j++){
    const z=.37-j*.282
    box(black,.36,5.774,z,1.626,.109,.041)
    box(oxide,.36,5.823,z,1.652,.025,.037)
  }
  for(let j=0;j<34;j++){
    const x=-.398+j*.046
    box(j%6===0?steel:black,x,5.823,-.113,.021,.054,1.391)
    if(j%3===0){
      for(const z of [-.72,.353])bulb(steel,x,5.85,z,.0095,.005,.0095)
    }
  }
  const ventX=.30
  box(black,ventX,5.907,0,.686,.11,.444)
  box(steel,ventX,5.959,0,.723,.034,.478)
  box(rubber,ventX,5.981,0,.655,.019,.418)
  for(const z of [-.222,.222]){
    box(oxide,ventX,6.003,z,.722,.058,.032)
    for(const x of [-.327,.327])bulb(steel,ventX+x,6.034,z,.012,.007,.012)
  }
  for(let j=0;j<16;j++)box(steel,ventX-.319+j*.0426,6.008,0,.015,.044,.442)
  for(const x of [ventX-.345,ventX+.345])box(oxide,x,6.003,0,.027,.055,.431)
  for(let j=0;j<2;j++){
    const z=.689+j*.204,y=5.954+j*.086
    box(wood,.36,y-.062,z,1.618,.124,.196)
    box(copper,.36,y-.01,z-.092,1.619,.022,.018)
    for(let i=0;i<10;i++)box(black,-.358+i*.158,y+.002,z-.05,.077,.004,.014)
    for(const x of [-.368,1.087])bulb(steel,x,y+.002,z+.04,.014,.007,.014)
  }
  box(black,-.415,5.896,3.5,3.728,.121,5)
  for(let j=0;j<26;j++){
    const z=1.096+.192*j
    box(j<9?puddle:(j%3===0?wood:wood2),-.415,5.997,z,3.728,.086,.187)
    for(const x of [-1.17,-.29,1.147,1.373]){
      bulb(steel,x,6.041,z-.043,.009,.003,.009)
      bulb(steel,x,6.041,z+.04,.009,.003,.009)
    }
  }
  // Beside the stair: exposed couplings, service valves, a bundled hose.
  for(let j=0;j<3;j++){
    const x=-.998+j*.111
    tube(j===1?copper:black,[[x,5.217,-.543],[x,6.02,-.545],[x,6.135,-.485],[x,6.158,-.336],[x,6.158,.651],[x,6.211,.744],[x,6.31,.83],[x,6.31,1.071]],.038,18,9)
    for(const z of [-.262,.539])rod(steel,[x,6.158,z],[x,6.158,z+.063],.049,.049,10)
    if(j===1){
      post(oxide,x,.011,6.16,6.302,.026)
      ring(oxide,x,6.303,.011,.087,.012,[pi/2,0,0])
      for(let i=0;i<3;i++){
        const a=tau*i/3
        rod(oxide,[x,6.303,.011],[x+.087*Math.sin(a),6.303,.011+.087*Math.cos(a)],.007)
      }
    }
  }
  for(let j=0;j<4;j++){
    const x=1.248+j*.039
    tube(rubber,[[x,6.08,3.4],[x,6.067,1.497],[x-.084,6.061,1.21],[x-.026,6.047,.923],[x+.139,6.033,.431],[x+.125,5.867,-.14]],.0134,16)
  }
  for(const [mat,parts] of buckets){
    const batch=mergeGeometries(parts,false)
    const mesh=new T.Mesh(batch,mat)
    root.add(mesh)
  }
  buckets.clear()
  return t=>{
    clock.value=t
    halo.material.opacity=.93+.034*Math.sin(7*t)+.016*Math.sin(17.7*t)
  }
}
