import * as T from 'three'
import {duskSky} from './evening-sky.js'
import {sunlightMap,shadowPass} from './evening-shadows.js'
import {lightField,plazaField} from './evening-lights.js'
import {weatherTime,wetCourse,wetFilm} from './roof-shading.js'

// The shutters in the historic centre are part of three different atlases.
// A luminous layer lives behind each glazed panel, separate from the stone,
// ironwork and reflections. This works with the original geometry and UVs.
const windowGlow=`
  // Recover a single address per glazed panel from the two local UV
  // derivatives. This varies adjacent flats without extra vertex buffers.
  float address(vec2 uv,vec2 q) {
    vec2 x=dFdx(uv), y=dFdy(uv);
    vec3 sx=dFdx(vCuenca), sy=dFdy(vCuenca);
    float det=x.x*y.y-x.y*y.x;
    vec3 center=vCuenca;
    if(abs(det)>.0000000001){
       center-=((q.x*y.y-q.y*y.x)*sx+(x.x*q.y-x.y*q.x)*sy)/det;
    }
    return dot(center,vec3(1.12541,2.338104,-1.413339));
  }
  vec3 houseLamp(vec2 q,float seed,float variation) {
    float lit=sin(seed*2.12);
    float gain=smoothstep(-.73,-.29,lit);
    float hue=.5+.493*cos(seed*.772+11.23);
    vec3 pigment=mix(vec3(1.,.307,.106),vec3(1.,.749,.472),hue*hue);
    float fold=sin((q.x+.015*sin(q.y*3.14+seed))*51.+hue)*.13;
    float drape=smoothstep(.16,.189,abs(q.x-.45)+.16*q.y+fold*.27);
    float arch=smoothstep(.09,.361,q.y);
    float head=smoothstep(.91,.987,q.y);
    float glow=(.493+.415*arch)*(1.-.36*head)*(.69-.245*drape+fold);
    vec2 bulb=(q-vec2(.238+.544*hue,.736))*vec2(1.,1.43);
    glow+=.71*exp(-dot(bulb,bulb)*21.);
    return pigment*glow*gain*variation*(.86+.17*sin(4.28*seed));
  }`
const emit={
 streetwindow:`
   vec2 q=vMapUv;
   float seed=address(q,q-.5);
   float side=smoothstep(.0,.13,min(q.x,1.-q.x));
   vec3 room=houseLamp(q,seed,.21+.74*side);
   // The continuous clerestory at San Francisco is lit by one nave.
   // Keep its small green panes behind the wrought-iron divisions.
   if(vCuenca.x>152.&&vCuenca.x<176.&&vCuenca.z< -53.&&vCuenca.z> -107.&&vCuenca.y>2.6){
     float light=side*smoothstep(.0,.17,min(q.y,1.-q.y));
     room=mix(room,vec3(.609,.464,.235)*light,.758);
   }
   outgoingLight+=hourGain*room;`,
 dial:`
   // The two circular cells in the plaza atlas contain the clock and
   // the stained oculus. Their brass rims and hands stay opaque.
   vec2 cell=vMapUv*vec2(4.,3.);
   if(cell.y>2.&&cell.x<2.){
     vec2 d=fract(cell)*2.-1.;
     float r2=dot(d,d);
     vec3 glass=sampledDiffuseColor.rgb;
     if(cell.x<1.){
       float face=1.-smoothstep(.643,.82,r2);
       outgoingLight+=hourGain*vec3(.634,.504,.341)*glass*face;
     }else{
       float lead=smoothstep(.042,.141,max(glass.r,glass.b));
       float aperture=1.-smoothstep(.534,.61,r2);
       outgoingLight+=hourGain*glass*vec3(1.215,1.118,1.343)*(lead*aperture);
     }
   }`,
 stained:`
   // Back-project a ray to the south rose windows. The three bays
   // nearest the choir throw their light across the central aisle.
   if(eveningTime==1.&&vCuenca.y<1.34){
     float origin=vCuenca.z+(vCuenca.x-22.713)*(94./31.);
     bool choir=origin< -21.;
     vec3 aperture=choir?vec3(22.044,15.92,2.852):vec3(22.713,16.639,3.348);
     vec2 pane=vCuenca.zy+(vCuenca.x-aperture.x)*vec2(94.,-24.)/31.;
     float bay=choir?-27.07:14.*floor(pane.x/14.+.5);
     vec2 rosette=(pane-vec2(bay,aperture.y))/aperture.z;
     if(length(rosette)<1.05&&bay<.5){
       // The solar disk spans part of a pane. A coarse mip naturally
       // softens the lead lines and prevents sparkling at grazing angles.
       vec3 pigment=textureLod(roseGlass,rosette*.47+.5,4.64).rgb;
       float sill=1.-smoothstep(.879,1.04,length(rosette));
       float shine=max(0.,dot(vertexNormal,normalize(vec3(31.,24.,94.))));
       vec3 radiance=pigment*pigment*vec3(10.1,6.95,13.72)+pigment*.59;
       outgoingLight+=radiance*diffuseColor.rgb*(sill*shine);
     }
   }`,
 // Historic atlas panes have high-resolution baked sky reflections.
 glass:`
   vec2 brightUv=vMapUv*vec2(4.,2.6666667);
   vec2 q=vec2(fract(brightUv.x),(vMapUv.y-.625)*2.6666667);
   float seed=address(brightUv,q-.5);
   if(vMapUv.y>.625){
     float fade=smoothstep(.04,.28,min(q.x,1.-q.x));
     outgoingLight+=hourGain*houseLamp(q,seed,.17+.81*fade);
   }`,
 window:`
   vec2 cell=vec2(vMapUv.x,1.-vMapUv.y)*8.;
   vec2 q=fract(cell);
   float seed=address(cell,q-.5);
   float style=floor(cell.x)+8.*floor(cell.y*.25);
   float row=mod(floor(cell.y),4.);
   bool recent=style>=10.;
   bool pass=recent||mod(style,3.)!=1.||row>1.5;
   if(pass&&row<2.5){
     float x=recent?.063:row>1.5?.172:row>.5?.246:.285;
     float y=recent?.156:row>1.5?.215:row>.5?.152:.188;
     float width=1.-2.*x;
     float h=(row>1.5?1.:row>.5?.887:.773)-y;
     vec2 uv=(q-vec2(x,y))/vec2(width,h);
     float side=min(uv.x,1.-uv.x);
     float base=recent||row<.5?.98:.668;
     vec3 rgb=sampledDiffuseColor.rgb;
     float mask=smoothstep(.031,.089,side)*smoothstep(.04,.127,uv.y)*(1.-smoothstep(base-.03,base,uv.y));
     mask*=smoothstep(-.004,.012,rgb.b-rgb.r);
     outgoingLight+=hourGain*houseLamp(vec2(uv.x,1.-uv.y),seed,mask*.96);
   }`,
 district:`
   vec2 grid=vMapUv*vec2(12.,8.);
   vec2 q=fract(grid)-.5;
   float last=mod(floor(grid.y),4.);
   float seed=address(grid,q);
   float gain=sin(seed*2.118);
   bool modern=vMapUv.x>.5&&vMapUv.y<.5;
   if(gain>.16&&last>.5){
     vec2 cell=abs(q);
     float w=modern?.349:.19;
     float fade=1.-smoothstep(w-.035,w+.008,cell.x);
     fade*=1.-smoothstep(.22,.267,cell.y);
     float frame=abs(cell.x-w*.327);
     fade*=.39+.61*smoothstep(.004,.031,frame);
     float hue=.5+.43*sin(seed*.31);
     vec3 light=mix(vec3(1.,.367,.092),vec3(1.,.84,.612),hue*hue);
     outgoingLight+=hourGain*light*(.204+.491*gain)*fade*smoothstep(.16,.39,gain);
   }`,
 tracery:`
   vec2 uv=vMapUv;
   bool rose=uv.x<.25&&uv.y>.5;
   bool lancet=uv.x>.5&&uv.x<.625&&uv.y>.5;
   bool lantern=uv.x>.625&&uv.x<.75&&uv.y>.5;
   bool paired=uv.y<.5&&uv.x>.625&&uv.x<.875;
   bool roundel=uv.x>.5&&uv.x<.625&&uv.y>.25&&uv.y<.5;
   if(rose||lancet||paired||roundel||lantern){
     vec3 pigment=sampledDiffuseColor.rgb;
     float l=max(pigment.r,max(pigment.g,pigment.b));
     float luminous=smoothstep(.021,.063,l)*(1.-smoothstep(.15,.232,l));
     if(rose||roundel){
       vec2 v=rose?(uv-vec2(.125,.75))*vec2(8.,4.):(uv-vec2(.5625,.375))*vec2(16.,8.);
       luminous*=1.-smoothstep(.94,.973,length(v));
     }
     vec3 amber=vec3(1.,.393,.082);
     vec3 cobalt=vec3(.117,.498,1.54);
     vec3 ruby=vec3(.863,.129,.052);
     vec3 tint=mix(amber,cobalt,smoothstep(.012,.067,pigment.b-pigment.r));
     tint=mix(tint,ruby,smoothstep(.035,.152,pigment.r-pigment.g));
     vec3 glow=luminous*tint*min(1.48,.19+l*9.9);
     // The roundels around the smaller drums share the rose's radial
     // ornament. Leave their outer stone rings in the ordinary light.
     if(roundel){
       vec2 v=(uv-vec2(.5625,.375))*vec2(16.,8.);
       vec3 petals=texture2D(map,vec2(.125,.75)+v*vec2(.166,.332)).rgb;
       vec3 glass=vec3(.116,.062,.031)+petals*vec3(.831,.471,.276);
       glass+=smoothstep(.011,.032,l)*vec3(.052,.078,.151);
       glow=mix(glow,glass,1.-smoothstep(.646,.732,length(v)));
     }
     // Look back through the actual figurative windows in the nave. Their
     // painted side faces the aisle, so the glass is read in reverse here.
     if(lancet){
       vec2 q=(uv-vec2(.5,.5))*vec2(8.,2.);
       vec2 v=vec2(q.x*2.-1.,max(0.,q.y-.75)*4.);
       float aperture=(1.-smoothstep(.847,.939,length(v)))*smoothstep(.036,.081,q.y);
       float panel=abs(vCuenca.x)<20.?1.:step(.5,fract((vCuenca.z-1.816)/28.928+.5));
       vec2 sheet=vec2(.822-.644*q.x,.033+.942*q.y);
       vec3 image=texture2D(choirGlass,.5*(sheet+vec2(panel,step(-9.,vCuenca.z)))).rgb;
       vec2 bars=abs(mod(vec2(256.*q.x-40.5,512.*(1.-q.y)-84.5)+vec2(43.5,51.5),vec2(87.,103.))-vec2(43.5,51.5));
       float lead=(.588+.399*smoothstep(.011,.046,l))*smoothstep(.68,3.7,min(bars.x,bars.y));
       vec3 colour=vec3(1.,.78,.653)*image+.113*tint;
       glow=colour*aperture*lead*(.379+.668*smoothstep(2.4,8.2,vCuenca.y));
     }
     if(paired){
       vec2 q=vec2(uv.x-.625,.5-uv.y)*vec2(2048.,1024.);
       float i=clamp(floor((q.x-256.)/153.+.5),-1.,1.);
       vec2 v=vec2(q.x-256.-153.*i,min(0.,q.y-87.-126.*abs(i)));
       float aperture=(1.-smoothstep(43.,49.,length(v)))*(1.-smoothstep(471.,481.,q.y));
       float glass=smoothstep(.009,.022,l);
       vec2 sheet=vec2(.5-.00633*v.x,.042+.922*(481.-q.y)/(443.-126.*abs(i)));
       vec3 image=texture2D(choirGlass,.5*(sheet+vec2(step(.5,i),step(0.,i)))).rgb;
       vec3 colour=mix(vec3(.27,.116,.027),vec3(.131,.221,.58),smoothstep(.001,.01,pigment.b-pigment.r));
       glow=(colour*(.137+.684*glass)+vec3(.686,.519,.356)*image)*aperture;
     }
     if(lantern)glow=vec3(.793,.491,.207)*(1.-smoothstep(.011,.055,l));
     outgoingLight+=hourGain*glow;
   }`,
 bifora:`
   bool front=abs(vCuenca.z-65.856)<.052;
   bool side=abs(abs(vCuenca.x)-24.086)<.053;
   if((front||side)&&vColor.r<.012&&vColor.g<.012&&vCuenca.y>6.1&&vCuenca.y<11.4){
     float u=front?abs(vCuenca.x)-17.32:vCuenca.z-59.11;
     vec2 q=vec2(abs(u),vCuenca.y)-(front?vec2(.869,8.159):vec2(1.148,6.144));
     q=q/(front?vec2(1.462,3.003):vec2(2.02,4.785))+vec2(.5,0.);
     float border=smoothstep(.04,.21,min(q.x,1.-q.x))*smoothstep(.0,.19,q.y);
     vec2 mull=abs(fract(q*vec2(4.,7.)+.5)-.5);
     float iron=smoothstep(.023,.082,min(mull.x,mull.y));
     float hot=1.-smoothstep(.17,.81,q.y);
     outgoingLight+=hourGain*vec3(.405,.213,.071)*(.17+.78*border)*(.4+.6*iron)*(.242+.758*hot);
   }`,
 lamp:`
   if(vCuenca.y>4.207&&vCuenca.y<4.464&&vColor.r>.559&&vColor.g>.48&&vColor.b>.274&&probe.r>.52)
     outgoingLight+=vec3(2.9,1.74,.739)*(.44+.56*hourGain);`,
 roof:`
   float h=smoothstep(29.95,33.11,vCuenca.y);
   float sweep=.18+.82*max(0.,dot(vertexNormal,vec3(-.868,.335,-.364)));
   vec3 shiny=mix(vec3(.201,.409,1.143),vec3(.598,.766,1.),sweep);
   outgoingLight+=hourGain*h*diffuseColor.rgb*shiny*sweep*.726;`,
 road:`
   float grazing=1.-max(0.,dot(normalize(vViewPosition),normal));
   vec3 surface=glaze*.032*grazing*grazing;
   vec4 fixture=texture2D(pavingLight,coord.xy);
   vec2 film=vec2(.0);
   if(stormTime>=0.){
     film=filmAt(vCuenca.xz);
     float wet=.35+.65*film.x;
     float polish=.023+.252*grazing*grazing;
     vec3 sky=vec3(.132,.461,.98)*polish;
     vec3 lampGlow=glaze*(.149+.823*grazing*grazing);
     surface+=wet*(sky+lampGlow+film.y*vec3(.048,.174,.279));
     outgoingLight*=1.-.22*wet*smoothstep(.54,.92,vertexNormal.y);
   }
   if(fixture.a>.003&&vertexNormal.y>.44){
     vec2 delta=(fixture.rg*255.-128.)*.1;
     vec3 direction=normalize(vec3(delta.x,fixture.b*8.-vCuenca.y,-delta.y));
     vec3 view=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
     float align=max(0.,dot(reflect(-view,vertexNormal),direction));
     float shine=pow(align,21.)*.39+pow(align,124.)*.83;
     float grain=dot(sampledDiffuseColor.rgb,vec3(.33,.51,.16));
     float smoothStone=.287+.75*smoothstep(.05,.489,grain);
     surface+=vec3(.236,.124,.049)*fixture.a*shine*smoothStone*(.59+grazing*grazing);
     if(stormTime>=0.){
       // Stretch each mapped lantern down its own sightline. Small changes
       // in pavement roughness interrupt the glint across the mortar joints.
       vec3 r=reflect(-view,vertexNormal);
       float lateral=abs(r.x*direction.z-r.z*direction.x);
       float along=smoothstep(.12,.78,dot(direction,r));
       float tail=1.-smoothstep(.0,.136+.13*abs(r.y-direction.y),lateral);
       float line=(tail*tail*along+.83*shine)*(.36+.64*film.x);
       surface+=vec3(1.,.342,.087)*line*fixture.a*smoothStone*(1.23+film.y);
     }
   }
   outgoingLight+=hourGain*volumeGain*surface*max(vertexNormal.y,0.);`,
 alley:`
   if(vCuenca.y>3.39&&vCuenca.y<4.39&&vColor.r>.855&&vColor.g>.61&&vColor.b>.264)
     outgoingLight+=vec3(1.67,1.16,.414)*(.38+.62*hourGain);`,
 flowers:`
   if(vColor.r>.64&&vColor.g>.49&&vColor.b>.213&&probe.r>.29)
     outgoingLight+=hourGain*vec3(1.27,.716,.278);`
}

// Three.js supplies vViewPosition in eye coordinates. Passing the deformed
// world position directly from the vertex shader also supports the kites,
// canopies and foliage moving in the evening breeze.
const varying='varying vec3 vCuenca;\n'
const localLight=`
 if(eveningTime>.5){
    float levelBase=max(0.,vCuenca.y);
    float level=(sqrt(.5041+.12*levelBase)-.71)*16.6666667;
    vec3 coord=vec3((vCuenca.xz+lightPlan.xy)*lightPlan.zw,(level+.5)/32.);
    vec2 bound=min(coord.xy,1.-coord.xy);
    float volumeGain=smoothstep(0.,.023,min(bound.x,bound.y));
    volumeGain*=1.-smoothstep(.907,1.,coord.z);
    vec4 probe=volumeGain>0.?textureLod(localLamps,coord,0.):vec4(0.,0.,0.,.498);
    INTERIOR
    vec3 vertexNormal=(vec4(normal,0.)*viewMatrix).xyz;
    float fall=(probe.a-.498)*2.;
    float soft=1.+.471*fall*vertexNormal.y;
    float hourGain=eveningTime<1.5?.263:1.;
    vec3 termsLight=probe.rgb*probe.rgb*4.;
    vec3 glaze=termsLight.r*vec3(1.,.409,.128)+termsLight.g*vec3(1.,.694,.392)+termsLight.b*vec3(.227,.621,1.);
    // One further tap on architectural surfaces estimates the irradiance
    // gradient along the normal, separating mouldings from their backing.
    WALL_RELIEF
    outgoingLight+=glaze*(volumeGain*soft*hourGain*LIGHT_AO)*diffuseColor.rgb;
    SPECIAL_LIGHT
 }`

const raised=`
    float strength=dot(probe.rgb,probe.rgb);
    if(strength>.00023){
       vec3 n=vertexNormal;
       vec3 offset=vec3(vec2(n.x,-n.z)*lightPlan.zw,n.y/(32.*(.71+.06*level)));
       vec3 toward=textureLod(localLamps,coord+offset*.93,0.).rgb;
       float slope=(dot(toward,toward)-strength)/(.025+strength);
       soft*=clamp(.704+.736*slope,.29,1.4);
    }`

// Leave the original material program cached. Restoring daylight can then
// reuse that exact binary, with no volume samples or extra vertex varyings.
// A separate define also keeps later shader wrappers (e.g. the walkable
// seminary gate) composable without duplicating any materials or buffers.
function variant(m,variants,name){
 const original=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>original
 variants.set(m,[m.defines,{...m.defines,CUENCA_DUSK:name}])
}

function illuminate(m,hour,field,kind,variants){
 const old=m.onBeforeCompile
 const cast=!!field.sun&&kind!=='district'
 variant(m,variants,kind+(cast?'_sun':''))
 m.onBeforeCompile=function(shader,r){
   old.call(this,shader,r)
   const ao=shader.uniforms.occlusionMap?'(.15+.85*diffuseAO)':'1.'
   const relief=kind==='relief'||kind==='tracery'||kind==='roof'||kind==='flowers'||kind==='bifora'
   const factor=kind==='gilt'?'.138':kind==='cloth'?'.717':kind==='polished'?'(eveningTime<1.5?.982:.742)':ao
   const panes=kind==='window'||kind==='glass'||kind==='district'||kind==='streetwindow'
   shader.uniforms.eveningTime=hour
   shader.uniforms.localLamps={value:field.map}
   shader.uniforms.lightPlan={value:field.align}
   if(cast){
     shader.uniforms.sunField=field.sun
     shader.uniforms.sunReady=field.sun.ready
   }
   if(kind==='stained')shader.uniforms.roseGlass={value:field.rose}
   let actor='',also=''
   if(kind==='road'){
     shader.uniforms.pavingLight={value:field.specular}
     also=wetFilm+'\nuniform sampler2D pavingLight;\n'
     shader.uniforms.stormTime=hour.storm
   }
   if(kind==='tracery'){
     shader.uniforms.choirGlass={value:field.panes}
     also='uniform sampler2D choirGlass;\n'
   }
   if(kind==='resident'){
     shader.uniforms.aisleLamps={value:field.church.map}
     shader.uniforms.aislePlan={value:field.church.align}
     also='uniform highp sampler3D aisleLamps; uniform vec4 aislePlan;\n'
     actor=`
       if(abs(vCuenca.x)<22.85&&vCuenca.z> -34.&&vCuenca.z<65.5){
          vec3 aisle=vec3((vCuenca.xz+aislePlan.xy)*aislePlan.zw,coord.z);
          float outside=smoothstep(60.5,65.5,vCuenca.z);
          probe=mix(texture(aisleLamps,aisle),probe,outside);
       }`
   }
   if(!this.defines?.CUENCA_DUSK)return
   shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
     `#include <project_vertex>
      vec4 cuencaPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        cuencaPoint=instanceMatrix*cuencaPoint;
      #endif
      vCuenca=(modelMatrix*cuencaPoint).xyz*vec3(1.,1.,-1.);`)
   shader.fragmentShader=varying+also+'uniform float eveningTime; uniform highp sampler3D localLamps; uniform vec4 lightPlan;\n'+
     (panes?windowGlow+'\n':kind==='stained'?'uniform sampler2D roseGlass;\n':'')+
     shader.fragmentShader.replace('#include <opaque_fragment>',localLight.replace('INTERIOR',actor).replace('LIGHT_AO',factor).replace('WALL_RELIEF',relief?raised:'').replace('SPECIAL_LIGHT',emit[kind]||'')+'\n#include <opaque_fragment>')
   if(cast)shadowPass(shader)
 }
}

function kindFor(o,m,group){
 const name=o.name||m.name||''
 if(name==='Calles del Carmen · window'||m.name==='Vidrios del Carmen')return 'streetwindow'
 if(name.startsWith('Plaza de San Francisco · ')){
   if(name.endsWith(' · atlas'))return 'dial'
   if(name.endsWith(' · brass')||name.endsWith(' · glaze'))return 'polished'
 }
 if(name==='Nave · floor'||name==='Apse · wood')return 'stained'
 if(group==='town'){
   if(name.endsWith(' · ornament'))return 'glass'
   if(name.endsWith(' · wall'))return 'window'
 }
 // Compact devices downsample this atlas while retaining its 3:2 aspect.
 if(group==='distant'&&m.map?.image?.width>m.map?.image?.height)return 'district'
 if(name.endsWith(' · Tracería'))return 'tracery'
 if(name==='Catedral Nueva · Piedra y estuco')return 'bifora'
 if(name.endsWith(' · Azulejos'))return 'roof'
 if(name.startsWith('Park fixtures '))return 'lamp'
 if(name==='Rose and grey paving'||name==='Cobbled streets'||name==='Santa Ana · floor'||name==='Plaza de las Flores · court'||/ · pav(ing|ers)$/.test(name))return 'road'
 if(name==='Santa Ana · detail')return 'alley'
 if(name==='Plaza de las Flores · metal')return 'flowers'
 if(name.endsWith(' · brass')||name.endsWith(' · gold')||name.endsWith(' · ruby')||name.endsWith(' · bronze'))return 'gilt'
 if(name.includes('mesa del altar'))return 'cloth'
 if(group==='landmark'||group==='town'||name.endsWith(' · stone')||name.endsWith(' · solid')||name.endsWith(' · plaster'))return 'relief'
 return 'base'
}

// Market petals, taxi clearcoat, the fountain and the wind-blown leaves
// have their own material models. Their reflections already contain a
// daylight exposure, so grade these in linear space before display.
function specialty(m,hour,kind,variants){
 const old=m.onBeforeCompile
 variant(m,variants,kind)
 m.onBeforeCompile=function(shader,r){
   old.call(this,shader,r)
   shader.uniforms.eveningTime=hour
   if(!this.defines?.CUENCA_DUSK)return
   const code=kind==='cab'?`
     if(eveningTime>.5){
        vec3 grade=eveningTime<1.5?vec3(.924,.619,.438):vec3(.294,.249,.291);
        float flash=pow(max(dot(r,normalize(vec3(31.,24.,94.))),.0),69.);
        gl_FragColor.rgb*=grade;
        gl_FragColor.rgb+=vec3(1.,.579,.293)*flash*gloss*.747;
        if(point.y>1.5&&abs(point.x+.2)<.27)
          gl_FragColor.rgb+=color*vec3(.734,.413,.137);
        // The taxi's close model has its own atlas. Match the two circular
        // reflectors, indicator lens and thin row of running lights.
        vec2 decal=vec2(art.x,1.-art.y)*2048.;
        if(decal.x>1278.&&decal.y>1262.&&decal.y<1605.){
           vec2 lamp=decal-vec2(1278.,1262.);
           float lens=min(length(lamp-vec2(171.,159.)),length(lamp-vec2(458.,159.)));
           float head=1.-smoothstep(55.,154.,lens);
           float beam=1.-smoothstep(20.,95.,lens);
           float strip=(1.-smoothstep(6.,14.,abs(lamp.y-297.)))*(1.-smoothstep(253.,280.,abs(lamp.x-287.)));
           vec3 light=vec3(1.07,.937,.716)*(head*(.643+1.41*color)+beam+strip*.712);
           if(lamp.x>595.)light+=color*vec3(.517,.314,.112);
           gl_FragColor.rgb+=light*(eveningTime<1.5?.622:1.);
        }
        if(decal.x>4.&&decal.x<648.&&decal.y>1615.&&decal.y<1871.)
           gl_FragColor.rgb+=color*vec3(1.364,.476,.234);
     }`:kind==='bouquet'?`
     if(eveningTime>.5){
       vec3 grade=eveningTime<1.5?vec3(.941,.765,.644):vec3(.683,.505,.479);
       float cool=smoothstep(1.42,3.25,P.y);
       gl_FragColor.rgb*=mix(grade,grade*vec3(.438,.618,.965),cool);
     }`:kind==='water'?`
     if(eveningTime>.5){
       bool sunlit=eveningTime<1.5;
       vec3 key=sunlit?normalize(vec3(31.,24.,94.)):normalize(vec3(.014,.474,-.975));
       vec3 tint=sunlit?vec3(1.,.53,.216):vec3(.43,.62,1.);
       gl_FragColor.rgb*=sunlit?vec3(1.08,.714,.668):vec3(.257,.446,.825);
       gl_FragColor.rgb+=tint*(sunlit?3.21:.94)*pow(max(0.,dot(key,r)),112.);
     }`:kind==='spray'?`
     if(eveningTime>.5)gl_FragColor.rgb*=eveningTime<1.5?vec3(1.156,.739,.468):vec3(.428,.582,.871);`:`
     if(eveningTime>.5)gl_FragColor.rgb*=eveningTime<1.5?vec3(.862,.647,.516):vec3(.291,.216,.26);`
   shader.fragmentShader='uniform float eveningTime;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',code+'\n#include <tonemapping_fragment>')
 }
}

// Scene assembly adds the close-up props on the first visit. Only the new
// roots need material inspection then. No scene traversal on an ordinary frame.
function lamps(scene,set,hour,solar){
 const {church,street,halo}=lightField(scene,hour)
 church.rose=set.room.getObjectByName('Nave · rose')?.material.map
 street.panes=set.room.getObjectByName('Apse · panes')?.material.map
 street.church=church
 street.sun=solar
 let plaza
 const known=new Set(),tints=[],variants=new Map()
 const owners=[],activeSets=halo.material.uniforms.activeSets.value
 function tint(m,sunset,night){
    const original=m.color.clone()
    tints.push([m,original,original.clone().multiply(new T.Color().setRGB(...sunset)),original.clone().multiply(new T.Color().setRGB(...night))])
 }
 function install(root,group){
   let meshes=0
   const people=root.name==='Residents of Cuenca'
   const west=root.name.startsWith('Plaza de San Francisco · ')
   if(west&&!plaza){
     plaza=plazaField()
     plaza.sun=solar
   }
   if(root.name==='Plaza de San Francisco · Faroles')owners[6]=root
   if(root.name==='Plaza de San Francisco · Portales')owners[7]=root
   if(root.name==='Plaza de las Flores · El Carmen de la Asunción')owners[1]=root
   if(root.name==='Pasaje San Luis')owners[2]=root
   if(root.name==='Calles del Carmen'){
     const glass=root.children.find(obj=>obj.material?.name==='Faroles del Carmen')
     if(glass)owners[glass.geometry.attributes.position.getZ(0)>0?3:4]=root
   }
   if(root.name==='Cuenca · paja toquilla y paños de Gualaceo')owners[5]=root
   root.traverse(o=>{
     const m=o.material
     if(o.isMesh&&(!people||o.isSkinnedMesh))meshes++
     if(!m||known.has(m)||!o.isMesh||Array.isArray(m)||(o.isInstancedMesh&&!o.userData.lamplit))return
     known.add(m)
     const inside=group==='room'
     if(m.isMeshBasicMaterial){
       if(o.name?.endsWith(' · glow'))tint(m,[1.26,.842,.46],[.613,.568,.529])
       if(o.name?.endsWith(' · mist'))tint(m,[1.39,.794,.419],[.079,.144,.397])
       if(o.name?.endsWith(' · fresco'))tint(m,[.792,.609,.531],[.287,.347,.539])
       if(o.name?.endsWith(' · panes')||o.name?.endsWith(' · rose'))tint(m,[1.26,.842,.557],[.543,.627,.924])
       if(o.name==='Santa Ana · lights')tint(m,[1.236,.965,.68],[1.61,1.178,.926])
       if(m.name==='Faroles del Carmen')tint(m,[1.67,1.14,.65],[2.6,1.76,.87])
       return
     }
     if(m.isShaderMaterial){
        if(root.name==='Plaza de las Flores')specialty(m,hour,'bouquet',variants)
        if(root.name==='Taxi urbano de Cuenca')specialty(m,hour,'cab',variants)
        if(root.name==='Fuente de Parque Calderón')specialty(m,hour,o.name==='Droplets'?'spray':'water',variants)
        if(root.name==='Falling leaves and petals')specialty(m,hour,'foliage',variants)
     }
     if(m.isMeshPhongMaterial||m.isMeshLambertMaterial){
       if(m.transparent)return
       illuminate(m,hour,inside?church:west?plaza:street,people?'resident':kindFor(o,m,group),variants)
     }
   })
   return meshes>0
 }
 for(const g of ['town','landmark','room','parkland','distant']) install(set[g],g)
 // Choir book, votives and residents initially register empty groups.
 // Observe those until they materialize on the first visit.
 const deferred=new Map()
 let count=0,tag=-1
 return (value,exterior)=>{
   for(const [root,group] of deferred){
     if(root.children.length&&install(root,group)){deferred.delete(root);tag=-1}
   }
   if(value&&count!==scene.children.length){
     for(let i=count;i<scene.children.length;i++){
       const root=scene.children[i]
       if(root.isLight||root.isCamera)continue
       const n=root.name||''
       if(!n||root===halo||n==='Sobre Santa Ana'||n==='Vuelo sobre Las Flores')continue
       const group=/velas|votivas|atril|coro|altar|cantoral/i.test(n)?'room':'outdoors'
       if(!install(root,group)&&/votivas|atril|residents/i.test(n))deferred.set(root,group)
     }
     count=scene.children.length
     tag=-1
   }
   halo.visible=value>0&&exterior
   if(halo.visible)for(let i=1;i<owners.length;i++)activeSets[i]=owners[i]?.visible?1:0
   if(tag!==value){
      for(const [m,states] of variants){
         const next=states[value?1:0]
         if(m.defines!==next){m.defines=next;m.needsUpdate=true}
      }
      for(const entry of tints)entry[0].color.copy(entry[value+1])
      tag=value
   }
 }
}

// Call the returned function after lighting() and any walk-only updates,
// immediately before render. p.sky selects original (0), sunset (1) or
// blue hour (2). update.ready is optional for a first-frame golden photo.
// Allocate the light volumes only if the player chooses a later hour.
export function createEvening({scene,renderer,sky,set}){
 const hemi=scene.children.find(o=>o.isHemisphereLight)
 const sun=scene.children.find(o=>o.isDirectionalLight)
 const initial=[hemi.groundColor.clone(),sun.position.clone(),sun.color.clone()]
 const hour={value:0,storm:weatherTime(scene)},solar={value:null,ready:{value:0}}
 let treated=false
 let environment,lenses,active=false
 const update=p=>{
    const stage=p.sky===1||p.sky===2?p.sky:0
    const rain=stage===2&&p.storm===true
    hour.storm.value=rain?p.t:-1
    if(rain&&!treated){
       // The portable barriers are shared by every section, but unlike the
       // street and nave they do not participate in the lamp volume.
       const seen=new Set()
       set.course.traverse(o=>{
          const m=o.material
          if(seen.has(m)||!(m?.isMeshLambertMaterial||m?.isMeshPhongMaterial))return
          seen.add(m)
          wetCourse(m,scene,true)
       })
       treated=true
    }
    if(!stage&&!active)return
    if(stage&&!environment){
       lenses=duskSky(sky,hour)
       environment=lamps(scene,set,hour,solar)
    }
    hour.value=stage
    const out=!!p.exterior
    environment(stage,out||(rain&&p.d>65))
    lenses(stage)
    active=!!stage
    if(!stage){
       hemi.groundColor.copy(initial[0])
       sun.position.copy(initial[1])
       sun.color.copy(initial[2])
       return
    }
    const gold=stage===1
    const a=out?1:T.MathUtils.smoothstep(p.d,52,69)
    // The cathedral's lowered key angle draws out the fluted marble relief.
    hemi.color.setHex(gold?0xc4d6ff:0x82a6f1)
    hemi.groundColor.setHex(gold?0xeca78a:0x786583)
    hemi.intensity=gold?1.244-.162*a:.657-.096*a
    sun.color.setHex(gold?0xffaf62:0x7ca4ef)
    sun.position.set(gold?31:-67,gold?24:69,gold?94:61)
    sun.intensity=gold?1.797+2.227*a:.547-.209*a
    renderer.toneMappingExposure=gold?1.048:1.127
    scene.fog.color.setHex(gold?0xd49279:0x414b76)
    scene.fog.density=gold?.00421-.00127*a:.00513-.00245*a
    if(rain){
      hemi.color.setHex(0x71b0ed)
      hemi.groundColor.setHex(0x8c6882)
      hemi.intensity=.788-.183*a
      sun.color.setHex(0x85d5ff)
      sun.intensity=.569-.164*a
      scene.fog.color.setHex(0x244679)
      scene.fog.density=.0058+.00246*a
      renderer.toneMappingExposure=1.218
    }
 }
 update.ready=sunlightMap(solar)
 return update
}
