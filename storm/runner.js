// A wet-weather shell, built from rings along the garment, in metres.
// Angles run from the centre back seam around to the front of the garment.
import * as T from 'three'

const {sin,cos,PI,abs,floor,exp,pow}=Math,turn=2*PI
const sat=x=>Math.max(0,Math.min(x,1))
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>a+t*(b-a)
const vector=(x,y,z)=>new T.Vector3(x,y,z)

function profile(rows){
  const n=rows.length-1
  return f=>{
    const t=sat(f)*n,j=Math.min(n-1,floor(t)),v=t-j
    return rows[j].map((b,i)=>{
      const a=rows[Math.max(j-1,0)][i],c=rows[j+1][i],d=rows[Math.min(n,j+2)][i]
      return b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*b-a-3*c+d)))
    })
  }
}

// A repeating physical patch of waxed cloth. Add rounded water beads of
// varying diameter, with a few larger drops pulled into runs by gravity.
function wax(){
  const n=256,data=new Uint8Array(n*n)
  let seed=1267
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<data.length;i++)data[i]=16+12*random()+9*sin(i*5.8)
  for(let i=0;i<510;i++){
    const x=n*random(),y=n*random(),r=.55+2.35*pow(random(),4)
    const h=r*(1+pow(random(),10)*2.7)
    for(let j=floor(y-h);j<=y+h;j++)for(let k=floor(x-r);k<=x+r;k++){
      const relief=1-((j-y)/h)**2-((k-x)/r)**2
      if(relief<0)continue
      data[(j&255)*n+(k&255)]=Math.min(255,30+78*r*Math.sqrt(relief))
    }
  }
  const texture=new T.DataTexture(data,n,n,T.RedFormat)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return texture
}

function braid(){
  const w=48,h=16,data=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const d=abs(y-7.5)+abs(x%16-7.5)
    const rgb=(y===1||y===14)?[148,93,47]:d===6||d===7?[196,146,71]:
      d<3?[133,46,24]:d>=10&&d<13?[27,72,85]:[20,24,29]
    const k=(x+y)%2===0?1:.66
    data.set([...rgb.map(q=>k*q),255],4*(w*y+x))
  }
  const tex=new T.DataTexture(data,w,h)
  tex.wrapS=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true
  return tex
}

export function runner(scene){
  const person=new T.Group(),body=new T.Group(),head=new T.Group(),coat=new T.Group()
  scene.add(person)
  person.position.set(-1,6.04,2.95)
  person.rotation.y=-.215
  person.add(body)
  body.add(head,coat)
  const relief=wax()
  function shell(color,shine,gloss){
    const m=new T.MeshPhongMaterial({color,specular:shine,shininess:gloss,bumpMap:relief,bumpScale:1.25,vertexColors:true})
    // Low, broad reflections from the two shopfronts. Work in world
    // space so the wet edge moves with each wrinkle as the camera passes.
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 coatView=normalize(vViewPosition);
        vec3 rCoat=inverseTransformDirection(reflect(-coatView,normal),viewMatrix);
        float edge=pow(1.-saturate(dot(coatView,normal)),3.);
        float strip=pow(saturate(dot(rCoat,normalize(vec3(1.,.34,-.49)))),9.);
        float wall=pow(saturate(dot(rCoat,normalize(vec3(-1.,.94,-.39)))),12.);
        float sky=pow(max(0.,rCoat.y),4.);
        vec3 sheen=vec3(.016,.263,.44)*strip + vec3(1.24,.175,.032)*wall
          +vec3(.034,.066,.103)*sky +vec3(.012,.017,.019);
        outgoingLight+=sheen*(.59+1.91*edge)*vColor.rgb;
        #include <opaque_fragment>
      `)
    }
    return m
  }
  const canvas=shell(0x20232a,0x414349,39)
  const hood=shell(0x1d2329,0x545559,49)
  const mantle=shell(0x272931,0x515256,44)
  const tape=new T.MeshPhongMaterial({color:0x0b1116,specular:0x42454b,shininess:35})
  const seam=new T.MeshPhongMaterial({color:0x2b343a,specular:0x51565b,shininess:29})
  const fabric=new T.MeshPhongMaterial({color:0x141820,specular:0x212324,shininess:17})
  const trim=braid()
  const thread=new T.MeshPhongMaterial({map:trim,color:0xffffff,emissive:0x66483c,emissiveMap:trim,specular:0x27211c,side:T.DoubleSide})
  const metal=new T.MeshPhongMaterial({color:0x756041,specular:0x97887b,shininess:41})
  function add(parent,geometry,material){
    const m=new T.Mesh(geometry,material)
    parent.add(m)
    return m
  }
  function surface(parent,sample,material,n,m,uScale=1,vScale=1,occlude=null){
    const pos=[],uv=[],indices=[],values=[]
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m,a=(u-.5)*turn
      const vertex=sample(a,v)
      pos.push(vertex.x,vertex.y,vertex.z)
      uv.push(u*uScale,v*vScale)
      if(occlude){
        const k=occlude(a,v)
        values.push(k,k,k)
      }
      if(i<n&&j<m){
        const ix=j*(n+1)+i
        indices.push(ix,ix+1,ix+n+1,ix+n+1,ix+1,ix+n+2)
      }
    }
    const g=new T.BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if(occlude)g.setAttribute('color',new T.Float32BufferAttribute(values,3))
    g.computeVertexNormals()
    return add(parent,g,material)
  }
  function piping(parent,curve,radius,mat=tape,steps=44){
    const points=[]
    for(let i=0;i<=steps;i++)points.push(curve(i/steps))
    const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points),steps,radius,5)
    return add(parent,tube,mat)
  }
  function oval(parent,xyz,dims,mat){
    const o=add(parent,new T.SphereGeometry(1,18,12),mat)
    o.position.set(...xyz);o.scale.set(...dims)
    return o
  }
  function crease(f){
    return .62*sin(f)+.27*sin(f*2+.37)+.11*sin(f*3+.45)
  }
  // Lower shell including the dropped tail and the compression folds
  // where the elbows brush the jacket.
  const jacket=profile([
    [.72,.245,.174,.044],[.758,.241,.171,.045],[.865,.224,.156,.048],
    [.98,.192,.149,.035],[1.07,.184,.14,.039],[1.16,.184,.137,.028],
    [1.25,.189,.137,.022],[1.34,.205,.143,.014],[1.432,.224,.129,-.003],
    [1.49,.235,.103,-.014],[1.52,.163,.09,-.022],[1.56,.086,.074,-.032]
  ])
  function outer(a,v){
    const [y,w,d,z]=jacket(v)
    const ripple=crease(12*a+3*y+1.3*sin(3*a+6*y))
    const waist=bell((y-1.075)*7)
    const fold=.015*ripple+.006*sin(19*a-4*y)+waist*.014*crease(56*y+2*cos(4*a)+sin(7*a+9*y))
    return vector((w+fold)*sin(a),y-.063*cos(a)*bell(v*5)+.006*ripple,z+(d+fold)*cos(a))
  }
  surface(body,outer,canvas,92,59,6,4.8,(a,v)=>(.45+.55*abs(cos(a)))*(1-.73*sat((v-.56)*4)))
  piping(body,f=>outer((f-.5)*turn,0),.004,tape,92)
  for(const side of [-1,1]){
    piping(body,v=>outer(side*(.93+.13*sin(v*4)),v*.76),.0022,seam)
    oval(person,[.105*side,.47,.031],[.102,.475,.123],fabric)
    oval(person,[.11*side,.082,-.035],[.096,.08,.172],tape)
  }

  // Loose cape cut over both deltoids. Its panel lines gather toward
  // the base of the hood. The edge is finished in a woven diamond band.
  const yoke=profile([
    [1.291,.309,.189,.029],[1.311,.305,.183,.027],[1.38,.294,.169,.017],
    [1.451,.279,.153,.003],[1.496,.255,.136,-.008],[1.531,.189,.126,-.015],
    [1.557,.135,.113,-.025],[1.584,.102,.096,-.028]
  ])
  function cape(a,v,edge=0){
    const [y,w,d,z]=yoke(v)
    const folds=crease(10*a-.54+2*v+1.25*sin(3*a+v))
    const grain=sin(21*a+3.7*v+.65*sin(6*a-9*v))
    const drape=(.015*folds+.0045*grain+.004*cos(4*a+13*v)+.0016*sin(9*a+21*v+2*sin(7*a+9*v)))*(1-.66*v)+edge
    const drop=(.065*cos(a)-.013*sin(4*a+.65))*(1-v)**2
    return vector((w+drape)*sin(a),y-drop+.004*folds,z+(d+drape)*cos(a))
  }
  surface(coat,cape,mantle,112,38,7,2,(a,v)=>1-.7*sat((v-.57)*3))
  surface(coat,(a,v)=>cape(a,.029+.075*v,.0021),thread,128,2,23,1)
  piping(coat,f=>cape((f-.5)*turn,0),.004,tape,110)
  piping(coat,f=>cape((f-.5)*turn,.12,.001),.0015,seam,108)
  for(const s of [-1,1]){
    piping(coat,v=>cape(s*(.69+.22*v),v,.001),.0021,tape)
    piping(coat,v=>cape(s*(.72+.22*v),v,.001),.0011,seam)
  }

  // Wrinkled sleeves are tailored along the shape of each forearm.
  const sleeve=profile([
    [.755,.265,-.041,.053,.056],[.788,.27,-.024,.056,.057],
    [.804,.272,-.015,.059,.062],[.839,.276,-.003,.067,.072],
    [.906,.276,.024,.073,.078],[.967,.27,.05,.072,.077],
    [1.044,.259,.065,.069,.073],[1.09,.252,.067,.071,.073],
    [1.16,.25,.044,.073,.076],[1.25,.237,.016,.077,.079],
    [1.338,.224,.001,.077,.078],[1.424,.212,-.013,.073,.071],
    [1.485,.214,-.015,.033,.03]
  ])
  for(const side of [-1,1]){
    function arm(a,v){
      const [y,x,z,w,d]=sleeve(v)
      const bend=.5+.6*bell((y-1.04)*7)
      const folds=.009*bend*crease(59*y+2.68*sin(a*2+y*6)+sin(19*y+a*3)+side)
      const grain=.005*sin(a*8+y*13+sin(24*y))+ .003*sin(a*13-y*6)
      const f=(grain+folds)*sat((v-.13)*10)
      return vector(side*x+(w+f)*sin(a),y-.009*cos(a+y*9),z+(.013*side)+(d+f)*cos(a))
    }
    surface(body,arm,canvas,56,57,2.7,4.8,(a,v)=>(.66+.31*side*sin(a))*(1-.78*sat((v-.68)*6)))
    piping(body,v=>arm(side*.66,v),.0019,seam,65)
    for(const v of [.025,.14])piping(body,f=>arm(turn*f,v),.003,tape)
    oval(body,[side*.265,.733,-.053],[.041,.069,.059],fabric)
    oval(body,[side*.256,.675,-.069],[.037,.055,.046],fabric)
    oval(body,[side*.239,.724,-.103],[.023,.046,.027],tape)
    const snap=arm(side*.68,.091)
    oval(body,snap.toArray(),[.009,.009,.009],metal)
  }

  // The hood is gathered at the nape, then rises past the cheeks and
  // rounds over the crown. Its brim curves out in front of the face.
  const cowl=profile([
    [1.509,.128,.102,-.005],[1.526,.154,.131,-.009],
    [1.548,.148,.14,-.02],[1.566,.135,.121,-.031],
    [1.606,.126,.125,-.039],[1.677,.131,.15,-.047],
    [1.733,.132,.159,-.052],[1.776,.122,.152,-.055],
    [1.806,.104,.126,-.052],[1.829,.073,.091,-.056],
    [1.84,.034,.051,-.064],[1.842,.001,.001,-.064]
  ])
  function hoodForm(a,v,margin=0){
    const [y,w,d,z]=cowl(v)
    const nape=bell((v-.225)*6)
    const crush=.010*crease(35*v+2.5*cos(3*a+v)+1.35*sin(4*a-8*v))
    const grain=.0045*sin(a*8+v*3+.93*sin(a*2+4*v))+.0021*sin(a*13-5*v)+.0012*sin(7*a+24*v+2*sin(4*a+5*v))
    const fold=(crush*nape+grain+.002*cos(a*4-11*v))*sat((1-v)*5)+margin
    const brim=bell((v-.61)*8)*sat(-cos(a)*2)
    return vector((w+fold)*sin(a)+.005*sin(v*6),
      y+(.007*sin(4*a+9*v)-.011*cos(a))*nape+.005*sin(3*a+v)*sin(PI*v),
      z+(d+fold)*cos(a)-.028*brim)
  }
  surface(head,hoodForm,hood,92,59,4.4,2.5,(a,v)=>.57+.42*sat(v*3)+.07*cos(4*a+v*6))
  piping(head,t=>hoodForm(t*turn,.008),.004,tape,88)
  for(const side of [-1,1]){
    const panel=v=>side*(.49+.31*v+.13*sin(v*6))
    piping(head,v=>hoodForm(panel(v),v,.001),.0024,tape,60)
    piping(head,v=>hoodForm(panel(v)+side*.038,v,.001),.0012,seam,60)
    piping(head,v=>hoodForm(side*1.98,v,.002),.0046,tape,60)
  }
  return t=>{
    const breath=sin(t*1.72)+.17*sin(t*3.44)
    const gust=sin(t*2.1+.7)+.38*sin(t*4.34)
    body.position.y=.0027*breath
    body.rotation.x=-.005*breath
    body.rotation.z=.004*sin(t*.86)
    head.rotation.y=-.074+.051*sin(.68*t)+.017*sin(1.43*t)
    head.position.x=-.006*sin(t*.76)
    head.position.z=.004*sin(1.17*t)
    coat.rotation.y=.009*gust
    coat.position.y=.002*gust
    coat.scale.z=1+.025*gust
  }
}
