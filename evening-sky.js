import * as T from 'three'
import {panoramaCode} from './sun-sky.js'

// The same mountain/sky panorama supplies cloud shapes at all hours. Relative
// slope of the ridge in the map keeps the roofs on the hillside in silhouette.
// Coordinates are the height in pixels of the highest ridge, every 32px.
const crest=[
 688,693,695,696,694,697,691,693,695,704,711,709,709,709,711,717,
 725,723,720,727,733,736,742,747,742,744,731,731,734,737,738,740,
 745,751,757,766,756,751,743,735,725,710,693,687,675,663,666,671,670
]

export function duskSky(sky,mode){
 const paper=sky.material
 const pixels=new Uint8Array(crest.map(y=>y-600))
 const ridge=new T.DataTexture(pixels,pixels.length,1,T.RedFormat)
 ridge.minFilter=ridge.magFilter=T.LinearFilter
 ridge.needsUpdate=true
 const skyMat=new T.ShaderMaterial({
   uniforms:{panorama:{value:paper.map},ridge:{value:ridge},hour:mode,cirrus:{value:sky.userData.cirrus},stormTime:mode.storm||{value:-1}},
   side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
   vertexShader:`
    varying vec3 localRay;
    varying vec2 album;
    void main(){
      localRay=position/610.;
      album=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec3 localRay;
    varying vec2 album;
    uniform sampler2D panorama,ridge,cirrus;
    uniform float hour,stormTime;
    ${panoramaCode}
    float skyLuma(vec3 c){return dot(c,vec3(.29,.6,.11));}
    vec3 hash(vec3 p){
       p=fract(p*vec3(.1031,.1030,.0973));
       p+=dot(p,p.yxz+33.33);
       return fract((p.xxy+p.yxx)*p.zyx);
    }

    vec3 copper(vec3 map, float a, float y, float sky, float edge, float land){
       // Sun from west-southwest. The bright region is broad in the thin
       // haze just above the ridge, then contracts in the cooler, high air.
       float ray=exp(-a*4.86), haze=exp(-a*1.55);
       float overhead=smoothstep(.02,.76,y);
       float wash=(1.-smoothstep(.09,.48,y));
       vec3 blue=mix(vec3(.563,.529,.657),vec3(.026,.103,.242),sqrt(overhead));
       vec3 low=mix(vec3(1.,.347,.165),vec3(1.,.676,.299),ray);
       float tint=wash*(.51+.49*haze);
       blue=mix(blue,low,tint);
       vec3 cloudBase=mix(vec3(.106,.102,.176),vec3(.448,.21,.165),wash);
       cloudBase+=haze*vec3(.183,.071,.048);
       vec3 cloud=cloudBase*(.386+1.47*sky);
       // Scattered amber at the lit edge of each cumulus.
       float hot=pow(edge,.82);
       cloud=mix(cloud,mix(vec3(1.09,.413,.18),vec3(1.23,.718,.343),hot),hot*(.9+.1*haze));
       float clearSky=smoothstep(.013,.316,map.b-map.r)*smoothstep(.218,.59,map.b);
       vec3 c=mix(cloud,blue,clearSky*.96);
       vec3 mountain=vec3(.032,.036,.073)+map*vec3(.963,.686,.767)+vec3(.492,.197,.122)*sky;
       mountain+=vec3(.068,.026,.016)*(1.+1.15*haze)*smoothstep(-.15,.176,y);
       c=mix(c,mountain,land);
       // Sunlight takes on a copper tint across the low, hazy stretch
       // of the valley. Preserve the fine texture of the cloud in front
       // of the aureole, even when the red channel is almost saturated.
       float flare=.407*ray*ray+.431*exp(-a*57.)+.539*exp(-a*389.);
       flare*=mix(.748,1.,smoothstep(.014,.679,sky));
       c+=vec3(1.,.487,.165)*flare*(1.-land*.723);
       float peak=max(c.r,max(c.g,c.b));
       float knee=max(.0,peak-.72);
       float glow=knee/(.58+knee);
       c*=min(1.,(.72+.28*knee/(.28+knee))/max(.001,peak));
       c=mix(c,vec3(1.,.877,.614),.48*glow);
       float halo=.24*exp(-a*38.)+.217*exp(-a*437.);
       c+=vec3(.171,.431,.339)*halo*(1.-land);
       float disk=1.-smoothstep(.000058,.000088,a);
       c=mix(c,vec3(1.,.994,.86),disk*(1.-land));
       return c;
    }

    vec3 indigo(vec3 ray,vec3 map,float a,float y,float l,float edge,float land){
       float wash=(1.-smoothstep(.045,.41,y)),warm=exp(-a*1.338);
       vec3 zenith=vec3(.0017,.0042,.024);
       vec3 azure=mix(vec3(.068,.158,.442),zenith,smoothstep(.04,.819,y));
       vec3 pink=mix(vec3(.259,.167,.345),vec3(1.,.338,.221),warm);
       vec3 air=mix(azure,pink,wash*wash);
       // The sky is still bright below the deck of west-lit clouds.
       vec3 duskCloud=mix(vec3(.013,.022,.076),vec3(.107,.106,.227),wash)*(.53+l*1.91);
       duskCloud+=warm*wash*vec3(.371,.088,.045)*(.3+l*.81);
       vec3 ember=mix(vec3(.142,.164,.399),vec3(1.,.321,.189),warm*wash);
       duskCloud=max(duskCloud,air*(.498+.247*l));
       vec3 cloud=mix(duskCloud,ember,edge*(.29+.64*wash));
       // Gradual coverage on the edge of the cloud avoids a dark
       // contour where the blue reference is partly desaturated.
       float blue=max(.0,map.b-map.r);
       float clearSky=smoothstep(.012,.388,blue)*smoothstep(.063,.459,map.b);
       float upper=smoothstep(.468,.68,y);
       float transmission=mix(clearSky*.834,1.,upper);
       vec3 c=mix(cloud,air,transmission);
       float distant=exp(-.67*a)*smoothstep(.025,.46,l);
       vec3 mountain=vec3(.006,.012,.035)+map*vec3(.066,.104,.194);
       mountain+=vec3(.049,.043,.061)*distant;
       // High-contrast highlights in the valley become distant lamps. Keeping
       // these fixed in map space prevents swimming during an overhead pan.
       float houses=(1.-smoothstep(.022,.094,y))*smoothstep(.16,.54,l);
       mountain+=houses*vec3(.64,.251,.076);
       c=mix(c,mountain,land);
       // A rising moon hangs above the opposite ridge. Two disks shade
       // its eastern limb. There is still a pale aureole in thin cloud.
       vec3 moon=normalize(vec3(.014,.474,-.975));
       float m=max(0.,1.-dot(ray,moon));
       vec3 shade=normalize(moon+vec3(-.0146,.009,.005));
       float e=1.-dot(ray,shade);
       float disk=(1.-smoothstep(.000076,.000118,m))*(.13+.87*smoothstep(.000083,.000119,e));
       float vapor=.45+.66*smoothstep(.03,.531,transmission);
       c+=vec3(.89,.937,1.)*(disk+.135*exp(-m*563.)+.048*exp(-m*94.))*vapor;
       // Very sparse first stars, anchored to the direction, with cloud cover.
       if(y>.225){
         vec2 q=ray.xz*78./sqrt(1.+y);
         vec3 h=hash(vec3(floor(q),31.));
         float brightness=smoothstep(.977,1.,h.z);
         vec2 offset=fract(q)-.5+(h.xy-.5)*.48;
         float l2=dot(offset,offset);
         // Integrate the point over its pixel footprint. A fixed-width kernel
         // would flicker between samples when the render scale is small.
         vec2 fw=fwidth(q);
         float footprint=dot(fw,fw)*.069;
         float core=1./(1.+footprint*167.);
         float halo=1./(1.+footprint*38.);
         float star=(.437*core*exp(-l2*167.*core)+.052*halo*exp(-l2*38.*halo))*brightness;
         c+=star*mix(vec3(.61,.85,1.),vec3(1.,.85,.68),h.x)*smoothstep(.25,.61,y)*transmission;
       }
       return c;
    }

    // Cloud shadows and the underside of the rain deck drift over the
    // same ridge and street lamps as blue hour. The lower layer moves faster.
    vec3 overcast(vec3 ray,vec3 map,float land,float l){
      vec2 p=ray.xz/(max(0.,ray.y)+.179);
      vec2 drift=vec2(-.0037,.0014)*stormTime;
      float cloud=texture2D(cirrus,p*vec2(.27,.39)+drift).r;
      float lower=texture2D(cirrus,p*vec2(.73,.58)+.18*cloud+drift*1.8).r;
      float bank=smoothstep(.25,.78,cloud*.71+lower*.29);
      float wash=1.-smoothstep(.03,.54,ray.y);
      float west=pow(max(.0,dot(ray,vec3(-.832,.315,.456))),6.);
      vec3 moonLight=vec3(.064,.244,.511)*(.089+.76*west);
      vec3 sky=vec3(.002,.006,.023)+moonLight*mix(.116,1.,bank);
      sky+=vec3(.016,.054,.095)*wash*(.31+1.17*bank);
      sky+=vec3(.194,.074,.157)*wash*wash*max(0.,ray.z)*(.21+cloud);
      float homes=(1.-smoothstep(.022,.094,ray.y))*smoothstep(.16,.54,l);
      vec3 mountain=vec3(.008,.024,.057)+map*vec3(.056,.084,.178);
      mountain+=homes*vec3(.898,.318,.078);
      return mix(sky,mountain,land);
    }

    void main(){
      vec3 ray=normalize(localRay);
      float y=ray.y;
      // MirroredRepeatWrapping used by the source material.
      float x=1.-abs(fract(album.x)*2.-1.);
      vec3 map=skyPlate(panorama,vec2(2.*album.x,album.y),y);
      float crest=(600.+255.*texture2D(ridge,vec2((x*48.+.5)/49.,.5)).r)/1024.;
      float l=max(.0001,skyLuma(map));
      float line=1.-album.y-crest;
      float land=smoothstep(-.009,.009,line+(.297-l)*.022);
      float a=max(0.,1.-dot(ray,normalize(vec3(31.,24.,94.))));
      float edge=smoothstep(.215,.947,map.r);
      vec3 color;
      float veil=0.;
      if(y>.28&&stormTime<0.){
         vec2 p=ray.xz/(y+.19);
         vec2 uv=p*vec2(.213,.53);
         float body=texture2D(cirrus,uv).r;
         float thread=texture2D(cirrus,uv*2.17+body*.33).r;
         veil=smoothstep(.46,.844,body*.84+thread*.26)*smoothstep(.28,.718,y);
      }
      if(stormTime>=0.){
        color=overcast(ray,map,land,l);
      }else if(hour<1.5){
        color=copper(map,a,y,l,edge,land);
        vec3 zenith=mix(vec3(.055,.154,.318),vec3(.018,.064,.155),smoothstep(.57,1.,y));
        color=mix(color,zenith,smoothstep(.494,.68,y));
        color+=vec3(.117,.103,.095)*veil;
      }else{
        color=indigo(ray,map,a,y,l,edge,land);
        color+=vec3(.004,.006,.016)*veil;
      }
      // Subpixel dither keeps the indigo gradient smooth on 8-bit displays.
      float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
      color+=dither*.006*sqrt(color);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
 })
 return on=>{sky.material=on?skyMat:paper}
}
