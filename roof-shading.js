import * as T from 'three'

// The deck, the nave obstacles and the lamps are built at different times.
// Share one uniform per world, including after a graphics context restore.
const clocks=new WeakMap()
export function weatherTime(node){
 while(node.parent&&!node.isScene)node=node.parent
 if(!clocks.has(node))clocks.set(node,{value:-1})
 return clocks.get(node)
}

// A world-anchored patchwork of shallow films. One contracting intensity
// envelope per cell keeps raindrops distinct and away from cell borders.
export const wetFilm=`
 uniform float stormTime;
 vec2 filmAt(vec2 p){
   vec2 rippleGrid=p*1.72;
   vec2 footprint=fwidth(rippleGrid);
   vec2 v=fract(rippleGrid);
   vec3 q=fract(floor(rippleGrid).xyx*vec3(.1639,.1147,.1913));
   q+=dot(q,q.yxz+33.33);
   vec3 randDrop=fract((q.xxy+q.yzz)*q.zyx);
   float age=fract(stormTime*(1.37+.94*randDrop.z)+randDrop.x*13.1);
   vec2 centre=.5+.44*(randDrop.xy-.5);
   float d=length(v-centre)-age*.274;
   float w=.012+.57*max(footprint.x,footprint.y);
   float ring=(1.-smoothstep(.0,w,abs(d)))*(.012/w)*(1.-age);
   float fold=sin(2.18*p.x+.81*p.y+1.6*sin(3.7*p.y+1.12*p.x));
   float valley=.5+.21*fold+.22*sin(4.33*p.y-2.13*p.x)+.07*sin(23.3*p.x+14.16*p.y);
   return vec2(smoothstep(.27,.71,valley),ring);
 }`

// Keep the dry, marked obstacles readable inside the cathedral, then catch
// sky and window light on the upper faces of outdoor wood and iron.
export function wetCourse(material,owner,ground=false){
 const time=weatherTime(owner)
 const setup=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+(ground?'-nave-wet':'-roof-wet')
 material.onBeforeCompile=function(s,r){
   setup.call(this,s,r)
   s.uniforms.stormTime=time
   s.fragmentShader=wetFilm+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(stormTime>=0.){
      vec3 nWeather=(vec4(normal,0.)*viewMatrix).xyz;
      vec3 sight=(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 hitPoint=cameraPosition-sight;
      vec3 eye=normalize(sight);
      vec3 ray=reflect(-eye,nWeather);
      vec3 pigment=diffuseColor.rgb;
      float gold=smoothstep(.22,.52,pigment.r)*smoothstep(.044,.17,pigment.g-pigment.b);
      gold*=smoothstep(.06,.24,pigment.r-pigment.g);
      float outside=${ground?'smoothstep(63.8,66.1,-hitPoint.z)':'1.'};
      float crown=smoothstep(-.04,.76,nWeather.y);
      float edge=1.-clamp(dot(nWeather,eye),.0,1.);
      vec2 film=filmAt(hitPoint.xz);
      float water=outside*(.29+.71*crown)*(.41+.59*film.x);
      float skyLight=smoothstep(-.07,.32,ray.y)*(.036+.22*edge*edge);
      float rim=pow(max(0.,dot(ray,vec3(.696,.298,-.653))),30.);
      float red=pow(max(0.,dot(ray,vec3(-.480,.137,.866))),40.);
      vec3 sheen=vec3(.16,.62,1.)*(skyLight+.54*rim+.27*film.y*crown);
      sheen+=vec3(.97,.173,.064)*(.49*red+.059*edge*edge);
      outgoingLight*=1.-.15*water;
      outgoingLight+=water*sheen;
      outgoingLight+=pigment*(vec3(.183,.144,.112)+gold*vec3(.87,.747,.366));
    }
    #include <opaque_fragment>`)
 }
 material.needsUpdate=true
}

// Scanned relief in red and green, roughness in blue. Rain fills the low
// grain first, which darkens the fibre and tightens its highlight.
const scanned=`
   vec3 relief=texture2D(normalMap,vNormalMapUv).xyz;
   vec2 slope=(relief.xy*2.-1.)*1.15;
   vec3 flatNormal=normal;
   normal=normalize(tbn*vec3(slope,sqrt(max(.05,1.-dot(slope,slope)))));
   roughnessFactor=relief.z;
   vec3 deckNormal=(vec4(normal,0.)*viewMatrix).xyz;
   vec3 deckPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   // Rows 0 to 768 of the left half are the six timber boards.
   float timber=step(vMapUv.x,.5)*step(.625,vMapUv.y);
   vec2 film=vec2(0.);
   float soaked=0.;
   if(stormTime>=0.){
     film=filmAt(deckPoint.xz);
     float level=smoothstep(.35,.95,deckNormal.y)*(1.-.45*timber);
     soaked=level*smoothstep(.10,1.05,film.x+.75*(.72-relief.z));
     roughnessFactor*=mix(.80,.36,soaked);
     diffuseColor.rgb*=mix(.92,.66,soaked);
     normal=normalize(mix(normal,flatNormal,.5*soaked));
   }
   // Fade slopes that are smaller than a pixel into a broader highlight.
   vec3 spread=fwidth(normal);
   roughnessFactor=clamp(sqrt(roughnessFactor*roughnessFactor+min(.22,.5*dot(spread,spread))),.12,1.);
`
function wetDeck(material,owner){
 const time=weatherTime(owner)
 const setup=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-roof-scan'
 material.onBeforeCompile=function(s,r){
   setup.call(this,s,r)
   s.uniforms.stormTime=time
   s.fragmentShader=wetFilm+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(stormTime>=0.){
      vec3 eye=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
      vec3 n=(vec4(normal,0.)*viewMatrix).xyz;
      vec3 ray=reflect(-eye,n);
      float edge=1.-clamp(dot(n,eye),0.,1.);
      float gloss=1.-roughnessFactor;
      float fresnel=.026+(max(gloss,.026)-.026)*pow(edge,5.);
      // Overcast dome over a lit town: dim above, warmer at the skyline.
      vec3 dome=mix(vec3(.31,.44,.60),vec3(.13,.23,.38),smoothstep(.02,.75,ray.y));
      dome+=vec3(.52,.27,.11)*exp(-9.*abs(ray.y-.05));
      dome*=smoothstep(-.22,.10,ray.y);
      float moon=pow(max(0.,dot(ray,vec3(.696,.298,-.653))),mix(9.,64.,gloss*gloss));
      vec3 pigment=diffuseColor.rgb;
      // Enamel markings stay legible. Bare timber gets no boost.
      float paint=smoothstep(.22,.52,pigment.r)*smoothstep(.044,.17,pigment.g-pigment.b)
        *smoothstep(.06,.24,pigment.r-pigment.g)*(1.-timber);
      outgoingLight+=dome*(fresnel*.95+.012*gloss*gloss)+vec3(.62,.76,1.)*moon*(.05+.30*fresnel+.22*soaked*gloss);
      outgoingLight+=vec3(.13,.21,.29)*film.y*soaked*(1.-.72*timber);
      outgoingLight+=pigment*(mix(vec3(.30,.255,.225),vec3(.46,.385,.32),timber)*(.70+.30*n.y)+paint*vec3(.70,.55,.25));
    }
    #include <opaque_fragment>`)
 }
 material.needsUpdate=true
}

// Sun visibility for the static roof sub-assembly. The image is an
// orthographic depth buffer in ground coordinates, oriented along the same
// key as the baked city. It never changes after the first roof frame. A
// byte per point gives about 14 cm of vertical discrimination and there
// is no recurring light camera or shadow-casting pass.
export function daylight(root,skin,compact=false){
 const dx=80/104,dd=57/104
 // The compact board keeps the same world-space footprint while using
 // a quarter of the shadow storage (1024 by 1440, within WebGL2 limits).
 const density=compact?12:24,originX=64,originD=10
 const w=compact?1024:2048,h=compact?1440:2880
 const pixels=new Uint8Array(w*h)
 for(const obj of root.children){
    if(!obj.isMesh||obj.material!==skin.solid)continue
    const geo=obj.geometry
    const v=geo.attributes.position.array,ix=geo.index.array
    for(let i=0;i<ix.length;i+=3){
       const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
       const y=v[a+1],yb=v[b+1],yc=v[c+1]
       const x=density*(originX+v[a]+y*dx)-.5
       const z=density*(originD-v[a+2]+y*dd)-.5
       const X=density*(originX+v[b]+yb*dx)-.5
       const Z=density*(originD-v[b+2]+yb*dd)-.5
       const u=density*(originX+v[c]+yc*dx)-.5
       const v0=density*(originD-v[c+2]+yc*dd)-.5
       const i0=Math.max(0,Math.ceil(Math.min(x,X,u))),i1=Math.min(w-1,Math.floor(Math.max(x,X,u)))
       const j0=Math.max(0,Math.ceil(Math.min(z,Z,v0))),j1=Math.min(h-1,Math.floor(Math.max(z,Z,v0)))
       if(i0>i1||j0>j1)continue
       const A=X-x,B=u-x,C=Z-z,D=v0-z
       const det=A*D-B*C
       if(Math.abs(det)<.00001)continue
       const di=D/det,dj=-C/det
       // The projected bounds of a 15 m scaffold leg can exceed the
       // covered area by two orders of magnitude. Clip long scanlines by
       // the three barycentric half-planes before sampling their pixels.
       const end=i1-i0
       const trim=end>20&&end*(j1-j0)>Math.abs(det)*2.2
       const dc=-di-dj
       for(let k=j0;k<=j1;k++){
          let m=((i0-x)*D-(k-z)*B)/det,n=((k-z)*A-(i0-x)*C)/det
          let lo=0,hi=end
          if(trim){
             if(di>0)lo=Math.max(lo,-m/di)
             if(di<0)hi=Math.min(hi,-m/di)
             if(dj>0)lo=Math.max(lo,-n/dj)
             if(dj<0)hi=Math.min(hi,-n/dj)
             if(dc>0)lo=Math.max(lo,(m+n-1)/dc)
             if(dc<0)hi=Math.min(hi,(m+n-1)/dc)
             lo=Math.floor(lo);hi=Math.ceil(hi)
             m+=lo*di;n+=lo*dj
          }
          for(let j=i0+lo;j<=i0+hi;j++,m+=di,n+=dj){
             if(m<0||n<0||m+n>1)continue
             const height=(y+(yb-y)*m+(yc-y)*n)*7+.5|0,at=j+k*w
             if(height>pixels[at])pixels[at]=height
          }
       }
    }
 }
 const tex=new T.DataTexture(pixels,w,h,T.RedFormat)
 tex.needsUpdate=true
 const relief=!!skin.solid.normalMap
 skin.solid.onBeforeCompile=shader=>{
    shader.uniforms.scaffoldSun={value:tex}
    shader.uniforms.scaffoldDensity={value:density}
    shader.vertexShader='uniform float scaffoldDensity; varying vec3 vScaffoldSun;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec3 onDeck=(modelMatrix*vec4(transformed,1.)).xyz;
       vec2 lightXY=vec2(onDeck.x,-onDeck.z)+vec2(80.,57.)*onDeck.y/104.;
       vScaffoldSun=vec3((lightXY+vec2(64.,10.))*scaffoldDensity,onDeck.y*7.);
    `)
    shader.fragmentShader=`
       uniform sampler2D scaffoldSun;
       varying vec3 vScaffoldSun;
       float deckLight(ivec2 pt,float height){
         float occluder=texelFetch(scaffoldSun,pt,0).r*255.;
         return smoothstep(.72,1.62,occluder-height);
       }
    `+shader.fragmentShader.replace('#include <aomap_fragment>',`
       #include <aomap_fragment>
       vec2 cell=vScaffoldSun.xy-.5;
       ivec2 here=ivec2(floor(cell));
       vec2 a=fract(cell);
       float dep=vScaffoldSun.z;
       float near=mix(deckLight(here,dep),deckLight(here+ivec2(1,0),dep),a.x);
       float away=mix(deckLight(here+ivec2(0,1),dep),deckLight(here+ivec2(1,1),dep),a.x);
       float occlusion=mix(near,away,a.y);
       float coverage=max(fwidth(cell.x),fwidth(cell.y));
       occlusion*=1.-smoothstep(2.,9.,coverage);
       reflectedLight.directDiffuse*=1.-(stormTime>=0.?${relief?'.62':'.22'}:.884)*occlusion;
       ${relief?'reflectedLight.directSpecular*=1.-.93*occlusion;':''}
       reflectedLight.indirectDiffuse*=mix(vec3(1),stormTime>=0.&&${relief}?vec3(.60,.63,.70):vec3(.83,.87,.963),occlusion);
    `)
    if(relief)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',scanned)
 }
 if(relief)wetDeck(skin.solid,root)
 else wetCourse(skin.solid,root)
}
