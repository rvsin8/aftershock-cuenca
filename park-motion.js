// Separate from the baked scene so effects can be disabled or scrubbed to
// any frame. The local origin is below the centre of the southern fountain.
import * as T from 'three'

const tau=2*Math.PI
const gravity=9.81, lower=.561, upper=2.049
const spill=1.68, crown=.492
const finish=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`
const optics=`
  const vec3 lightDir=vec3(-.559,.727,.398);
  const vec3 warm=vec3(1.,.88,.68);
  // The shallow basin reflects the dark gardens, bright arcade and sky in
  // successive bands. Roughening the surface breaks those bands into flecks.
  vec3 reflected(vec3 d){
    float az=atan(d.z,d.x+.000001);
    float eave=.28+.076*cos(az*8.)+.04*sin(az*17.);
    float window=smoothstep(.19,.23,abs(fract(az*11.5)-.5));
    vec3 wall=mix(vec3(.19,.19,.166),vec3(.665,.538,.416),window);
    vec3 trees=mix(vec3(.044,.093,.046),vec3(.102,.16,.071),.5+.5*sin(az*75.));
    vec3 sky=mix(vec3(.95,.825,.643),vec3(.244,.51,.831),smoothstep(.22,.92,d.y));
    vec3 land=mix(wall,trees,smoothstep(-.4,.49,cos(az*3.3)+sin(az*11.)));
    return mix(land,sky,smoothstep(eave-.04,eave+.08,d.y));
  }
`

function mesh(parent,name,uniforms,channels,index,vertex,fragment,order,double=false){
  const g=new T.BufferGeometry()
  for(const [key,[width,values]] of Object.entries(channels))
    g.setAttribute(key,new T.Float32BufferAttribute(values,width))
  g.setIndex(index)
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:double?T.DoubleSide:T.FrontSide,
    vertexShader:vertex,fragmentShader:fragment
  })
  m.forceSinglePass=true
  const obj=new T.Mesh(g,m)
  obj.name=name
  obj.renderOrder=order
  obj.userData.dynamic=true
  parent.add(obj)
  return obj
}

function ripples(node,uniforms){
  const pos=[],index=[]
  for(const [y,r] of [[lower,2.866],[upper,.719]]){
    const base=pos.length/3
    pos.push(0,y,0)
    for(let j=0;j<12;j++){
      const a=tau*j/12
      pos.push(r*Math.cos(a),y,-r*Math.sin(a))
      index.push(base,base+1+j,base+1+(j+1)%12)
    }
  }
  mesh(node,'Disturbed water',uniforms,{position:[3,pos]},index,`
    varying vec3 point;
    varying vec3 eye;
    void main(){
      point=position;
      vec4 world=modelMatrix*vec4(position,1.);
      eye=cameraPosition-world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }
  `,`
    varying vec3 point;
    varying vec3 eye;
    uniform float clock,shock;
    ${optics}
    void main(){
      vec2 p=point.xz;
      float t=clock;
      bool high=point.y>1.;
      // Each group of spouts is rotationally symmetric. Folding the domain
      // gives the two nearest wave sources without a loop over all the jets.
      float stepA=high?.7853981634:.5235987756;
      float azimuth=atan(p.y,p.x+.000001);
      float angle=mod(azimuth+stepA*.5,stepA)-stepA*.5;
      float radius=length(p);
      float ca=cos(angle),sa=sin(angle);
      float ring=high?${crown}:${spill};
      vec2 q=vec2(ca,sa)*radius;
      vec2 v=q-vec2(ring,0.);
      vec2 w=q-vec2(cos(stepA),sign(angle)*sin(stepA))*ring;
      float a=length(v),b=length(w);
      float drift=sin(dot(p,vec2(6.,-7.))+2.13*t)+.47*cos(p.x*5.2+p.y*4.1-3.7*t);
      float freq=high?69.:36.;
      float ra=cos(freq*a-9.7*t+drift*.91),rb=cos(freq*b-9.7*t+drift*.91);
      vec2 slopes=.128*(ra*v/max(.011,a)*exp(-a*1.6)+rb*w/max(.011,b)*exp(-b*1.6));
      float sector=azimuth-angle;
      float c=cos(sector),s=sin(sector);
      slopes=mat2(c,s,-s,c)*slopes;
      // Oblique capillary waves with a slower travelling swell.
      slopes+=.032*vec2(sin(p.x*23.+p.y*17.+3.57*t+drift),cos(p.y*27.-p.x*23.-4.4*t));
      slopes+=.017*vec2(cos(p.y*49.+t*5.4),sin(p.x*62.+p.y*37.-5.2*t));
      slopes+=shock*.096*vec2(cos(6.*p.x+8.*t),sin(4.*p.y+10.*t));
      vec3 n=normalize(vec3(slopes.x,1.,slopes.y));
      vec3 look=normalize(eye);
      vec3 r=reflect(-look,n);
      float fresnel=.22+.75*pow(1.-clamp(dot(look,n),0.,1.),4.);
      float shine=pow(max(0.,dot(r,lightDir)),216.);
      float spray=.5+.5*sin(p.x*151.+drift+t*11.7)*sin(p.y*111.-drift-t*8.1);
      float foam=(1.-smoothstep(.012,high?.091:.211,a+.034*drift+.022*ra))*(.46+.72*spray);
      float fade=1.-smoothstep(19.,39.,length(eye));
      vec3 image=reflected(r);
      float shade=0.,waterline=0.;
      if(!high){
        // Reflect the tiered pedestal. Test the distance from the reflected
        // ray to the axis and look up the stone radius at the crossing.
        float reach=max(0.,-dot(p,r.xz)/max(.001,dot(r.xz,r.xz)));
        float y=r.y*reach;
        float radial=length(p+r.xz*reach);
        float profile=.228+.349*(1.-smoothstep(.09,.533,y))+.486*smoothstep(1.,1.32,y);
        float stem=(1.-smoothstep(profile-.027,profile+.027,radial))*smoothstep(-.01,.03,y);
        float lip=1.-smoothstep(.69,.74,length(p+r.xz*1.425/max(.001,r.y)));
        float reflection=max(lip,stem*(1.-smoothstep(1.45,1.5,y)));
        image=mix(image,vec3(.28,.184,.124)*(.76+.25*cos(17.*y)),reflection);
        // Below the pedestal and at the inside edge of the twelve-sided rim.
        float edge=radius*max(cos(.2618-abs(angle)),0.);
        shade=max(1.-smoothstep(.578,.834,edge),smoothstep(2.48,2.79,edge));
        waterline=(1.-smoothstep(.001,.026,abs(edge-.583+.003*drift)))*(.6+.40*spray);
      }
      vec3 color=mix(vec3(.084,.247,.261),image,fresnel);
      color*=1.-shade*.51;
      color+=waterline*vec3(.254,.294,.306);
      color+=vec3(.62,.706,.651)*foam*(.6+.4*abs(ra));
      color+=warm*shine*2.9;
      color+=vec3(.043,.082,.082)*(.48+.49*ra)*exp(-a*1.33);
      gl_FragColor=vec4(color,fade*min(.97,.46+.52*fresnel+foam*.62+shine+.38*shade));
      ${finish}
    }
  `,2)
}

// Tube cross-sections are perpendicular to each ballistic trajectory. The
// stream necks as it accelerates after the apex, conserving volume flux.
function jets(node,uniforms,random){
  const xyz=[],normals=[],flow=[],idx=[],sources=[]
  function jet(angle,y0,y1,r0,r1,vy,size,n){
    const time=(vy+Math.sqrt(vy*vy+2*gravity*(y0-y1)))/gravity
    const speed=(r1-r0)/time,phase=random()*tau
    const c=Math.cos(angle),s=Math.sin(angle)
    const side=7,k0=xyz.length/3
    for(let j=0;j<=n;j++){
      const f=j/n,t=time*f
      const y=y0+vy*t-gravity*t*t/2,r=r0+speed*t
      const dy=vy-gravity*t,v=Math.hypot(speed,dy)
      const radius=size*Math.min(1.48,Math.sqrt(Math.hypot(vy,speed)/v))
      for(let i=0;i<side;i++){
        const a=tau*i/side,cs=Math.cos(a),sn=Math.sin(a)
        // Tangent cross binormal yields the in-plane normal.
        const nx=-s*cs+dy/v*c*sn,nz=c*cs+dy/v*s*sn,ny=-speed/v*sn
        xyz.push(c*r+radius*nx,y+radius*ny,s*r+radius*nz)
        normals.push(nx,ny,nz)
        flow.push(t,phase,f,radius)
        if(j===n)continue
        const A=k0+j*side+i,B=k0+j*side+(i+1)%side
        idx.push(A,B,A+side,B,B+side,A+side)
      }
    }
    sources.push({x:c*r1,z:s*r1,y:y1,cap:y1>1})
  }
  for(let j=0;j<12;j++)jet(j*tau/12,upper-.006,lower-.012,.701,spill,.68,.024,29)
  for(let j=0;j<8;j++)jet(j*tau/8,upper-.015,upper-.011,.092,crown,2.37+(j%2)*.53,.012,25)
  for(let j=0;j<5;j++)jet(j*tau/5+.39,upper-.015,upper-.013,.015,.056+.088*random(),3.29+.63*random(),.012,29)
  mesh(node,'Crown and spillways',uniforms,{position:[3,xyz],normal:[3,normals],flow:[4,flow]},idx,`
    uniform float clock,shock;
    attribute vec4 flow;
    varying vec3 orient,eye;
    varying vec2 state;
    void main(){
      float t=clock-flow.x;
      float wave=flow.y+t*32.;
      float amp=flow.z*flow.z;
      vec2 jitter=vec2(sin(wave)+.44*sin(2.43*wave),cos(1.36*wave));
      vec3 p=position+normal*(flow.w*(.08+amp*.28)*sin(2.04*wave));
      p.xz+=(.013*amp+.0013)*jitter;
      float plume=smoothstep(2.08,2.59,position.y);
      p.y+=plume*(.027*sin(4.6*t+flow.y)+.019*sin(8.32*t));
      p.xz+=plume*vec2(.017*cos(5.16*t),.012*sin(7.24*t+flow.y));
      p.xz+=shock*.041*flow.z*vec2(sin(t*8.),cos(t*9.));
      vec4 world=modelMatrix*vec4(p,1.);
      orient=normal+(.11+.23*amp)*vec3(jitter.x,cos(wave),jitter.y);
      eye=cameraPosition-world.xyz;
      state=vec2(wave,amp);
      gl_Position=projectionMatrix*viewMatrix*world;
    }
  `,`
    varying vec3 orient,eye;
    varying vec2 state;
    ${optics}
    void main(){
      vec3 look=normalize(eye),n=normalize(orient);
      vec3 r=reflect(-look,n);
      float glint=pow(max(dot(lightDir,r),0.),28.);
      float rim=pow(max(0.,1.-abs(dot(n,look))),2.);
      float bubbles=smoothstep(-.2,.86,sin(state.x*2.2)+sin(state.x*3.97))*(.29+.65*state.y);
      vec3 color=mix(vec3(.29,.53,.59),reflected(r),.4);
      color+=vec3(.46,.49,.49)*(rim+bubbles+.22);
      color+=warm*glint*2.3;
      gl_FragColor=vec4(color,(.53+.27*rim+.18*bubbles)*(1.-smoothstep(25.,43.,length(eye))));
      ${finish}
    }
  `,3)
  return sources
}

function splashes(node,uniforms,sources,random){
  // A lighter central mist shares the outer impact particle buffer.
  sources.push({x:0,y:upper,z:0,cap:true,mist:true})
  const xyz=[],vel=[],corner=[],idx=[]
  for(const {x,y,z,cap,mist} of sources){
    for(let k=0;k<(mist?146:cap?10:33);k++){
      const a=random()*tau,speed=(.24+random()*.91)*(mist?.58:cap?.59:1)
      const dx=speed*Math.cos(a),dz=speed*Math.sin(a)
      const dy=mist?3.14+random()*1.05:(.34+random()**1.42*1.6)*(cap?.63:1),phase=random()
      const radius=(.004+random()*.011)*(cap?.72:1)
      const px=x+Math.cos(a)*radius*2,pz=z+Math.sin(a)*radius*2
      const base=xyz.length/3
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        xyz.push(px,y,pz)
        vel.push(dx,dy,dz,phase)
        corner.push(u,v,radius)
      }
      idx.push(base,base+1,base+2,base,base+2,base+3)
    }
  }
  const m=mesh(node,'Droplets',uniforms,{position:[3,xyz],velocity:[4,vel],corner:[3,corner]},idx,`
    uniform float clock;
    attribute vec4 velocity;
    attribute vec3 corner;
    varying vec2 vUV;
    varying float alpha;
    void main(){
      float flight=2.*velocity.y/9.81;
      float age=fract(clock/flight+velocity.w);
      float t=age*flight;
      vec3 p=position+velocity.xyz*t;
      p.y-=4.905*t*t;
      vec4 eye=modelViewMatrix*vec4(p,1.);
      vec2 tangent=(modelViewMatrix*vec4(velocity.xyz-vec3(0.,9.81*t,0.),0.)).xy;
      vec2 along=normalize(tangent+vec2(.001,0.));
      vec2 side=vec2(along.y,-along.x);
      eye.xy+=side*corner.x*corner.z+along*corner.y*(corner.z+.006*length(tangent));
      vUV=corner.xy;
      alpha=(1.-smoothstep(.68,1.,age))*(1.-smoothstep(12.,23.,-eye.z));
      gl_Position=projectionMatrix*eye;
    }
  `,`
    varying vec2 vUV;
    varying float alpha;
    void main(){
      float d=dot(vUV,vUV);
      float glint=1.-smoothstep(.03,.21,dot(vUV-vec2(.24,.3),vUV-vec2(.24,.3)));
      gl_FragColor=vec4(vec3(.78,.925,1.)+glint,(1.-smoothstep(.54,1.,d))*.78*alpha);
      ${finish}
    }
  `,4)
  m.geometry.computeBoundingSphere()
  m.geometry.boundingSphere.radius+=1.19
  return m
}

// Detached leaves follow an analytical path, including a few short lifts
// above the flower beds. Their source positions stay outside the run lanes.
function leafFall(scene,uniforms,random){
  const origins=[
    [-38.6,81,6],[-45.5,78.5,8],[-54,80,7],[-10,99,5],[-3,90,6],
    [-9.1,90,5.5],[7.4,99,6],[13.4,111,6],[22,129,7],[-1.7,123,7],
    [12,153.5,6],[-29.6,153.4,6.5],[-51.1,154.5,7.4],[-39,146.3,8],
    [-59.7,132,6],[-42.7,123.6,7],[-48,110.5,5],[-37.7,108.7,6],
    [-25.8,90,1],[-13.7,96,1],[-24.8,135,1],[-12.8,145,1],
    [12.6,113,1],[20.3,120.6,1],[-24,116,1],[-17.8,121,1]
  ]
  const positions=[],cut=[],pigment=[],drift=[],index=[]
  const leaves=[0x948439,0x837633,0x8c9b42,0xc39246,0xb66a30]
  const petals=[0xe69c4b,0xe4b998,0xe76569,0xdb836c]
  for(let [x,d,h] of origins){
    const bloom=h===1,colors=bloom?petals:leaves
    for(let i=0;i<(bloom?2:4);i++){
      const color=new T.Color(colors[Math.floor(random()*colors.length)])
      const size=bloom?.019+random()*.015:.042+random()*.042
      const range=bloom?.48:2.7
      const u=x+range*(random()-.5),v=d+range*(random()-.5)
      const y=h*(.84+random()*.26)
      const start=random(),duration=bloom?3.3+random()*1.4:y*(1.17+random()*.71)
      const frequency=3.+random()*3.4,phase=random()*tau
      const k=positions.length/3
      const silhouette=[[0,-1,0],[-.35,-.4,.05],[-.43,.24,.09],[0,1,-.24],[.37,.26,.03],[.31,-.41,-.13],[0,0,.151]]
      for(let j=0;j<7;j++){
        const [across,along,lift]=silhouette[j],brightness=[.8,.66,.72,1.12,1.02,.99,1.34][j]
        positions.push(u,y,-v)
        cut.push(across*size*(bloom?1.29:1),along*size,lift*size)
        drift.push(start,duration,frequency,phase)
        pigment.push(color.r*brightness,color.g*brightness,color.b*brightness)
        if(j<6)index.push(k+j,k+(j+1)%6,k+6)
      }
    }
  }
  const obj=mesh(scene,'Falling leaves and petals',uniforms,{
    position:[3,positions],cut:[3,cut],pigment:[3,pigment],drift:[4,drift]
  },index,`
    uniform float clock,shock;
    attribute vec3 cut,pigment;
    attribute vec4 drift;
    varying vec4 rgba;
    void main(){
      float age=fract(drift.x+clock/drift.y);
      float bloom=1.-step(1.5,position.y);
      float f=age*drift.y;
      float a=f*drift.z+drift.w;
      float sway=sin(a)+.29*sin(1.88*a+.73);
      float squall=.91+.18*sin(clock*1.08)+shock*.61;
      // Gravity, then a low terminal velocity with side to side stalling.
      vec3 p=position;
      float fall=max(0.,age-.028*(1.-exp(-age*39.)))*1.0288;
      p.y=position.y*(1.-fall)+.066+.06*cos(a*2.)+bloom*.53*sin(3.14159*age);
      p.x+=(age*1.83+.234*sway)*squall;
      p.z+=(-age*1.47+.336*sin(a*.71)+.12*cos(.81*clock+drift.w))*squall;
      float turn=drift.w+f*.54+.62*sway;
      vec3 axis=vec3(cos(turn),0.,sin(turn));
      vec3 side=vec3(-axis.z,0.,axis.x);
      float roll=.83*cos(a)+.64*cos(a*.72)+drift.w;
      vec3 curled=side*(cut.x*cos(roll)-cut.z*sin(roll))+vec3(0.,cut.x*sin(roll)+cut.z*cos(roll),0.);
      p+=axis*cut.y+curled+vec3(0.,cut.y*.43*sin(a*.92),0.);
      float distanceToEye=distance(cameraPosition,p);
      float fade=smoothstep(.055,.182,age)*(1.-smoothstep(.85,1.,age));
      fade*=smoothstep(.9,2.3,distanceToEye)*(1.-smoothstep(14.,29.,distanceToEye));
      rgba=vec4(pigment*(.7+.27*abs(cos(roll))+.24*sin(a*.54)),fade*.97);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `,`
    varying vec4 rgba;
    void main(){
      gl_FragColor=rgba;
      ${finish}
    }
  `,5,true)
  obj.geometry.computeBoundingSphere()
  obj.geometry.boundingSphere.radius+=6
  return obj
}

export function parkMotion(scene){
  let seed=34587
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const uniforms={clock:{value:0},shock:{value:0}}
  const fountain=new T.Group()
  fountain.name='Fuente de Parque Calderón'
  fountain.position.set(17,0,-117)
  scene.add(fountain)
  ripples(fountain,uniforms)
  const sources=jets(fountain,uniforms,random)
  const spray=splashes(fountain,uniforms,sources,random)
  const foliage=leafFall(scene,uniforms,random)
  return function update(p){
    const t=p.t??0,q=p.qtime??-1
    uniforms.clock.value=t
    uniforms.shock.value=q<0||p.inspection?0:Math.min(1,4*q)*(.14+.86*Math.exp(-.24*q))
    const distance=Math.hypot(17-p.x,117-p.d,p.y-1)
    fountain.visible=distance<45&&!p.hero
    spray.visible=distance<24
    foliage.visible=!p.hero&&p.y<35&&p.d>49&&p.d<190
  }
}
