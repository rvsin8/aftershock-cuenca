import * as T from 'three'

// Fourteen metres separate each pair of piers. Store a single bay of
// diffuse bounce in a repeating 3D texture. Sample positions coincide at
// bay boundaries, including the bronze lantern centres on the piers. RGB
// holds scattered light, A the fraction of direct light reaching the bay.
export function naveBounce(){
 const X=48,D=14,Y=32
 const channels=new Uint8Array(X*D*Y*4)
 const bell=(t,w)=>Math.exp(-(t*t)/(w*w))
 const encode=x=>Math.round(255*Math.min(1,Math.sqrt(x)))
 for(let j=0,k=0;j<Y;j++){
    const y=j*1.125
    for(let d=0;d<D;d++){
       const centre=Math.min(d,D-d)
       const bay=bell(centre,4.73)
       const pier=Math.abs(7-d)
       for(let i=0;i<X;i++,k+=4){
          const x=Math.abs(i-23.5)
          const lamp=1.16/(1+.74*((x-6.98)**2+1.144*(y-4.57)**2+pier*pier))
          // The larger rose and two lancets cast different colours.
          const rose=bell(x-22.7,6.11)*bell(y-16.64,5.35)*bay
          const panes=bell(x-22.7,4.42)*bell(y-10.2,3.86)*bay
          const drum=bell(x,8.51)*bell(y-24.2,8.78)*(.37+.63*bay)
          const returnLight=bell(x,9.4)*bell(y-3,7.5)
          channels[k]=encode(.83*lamp+.083*rose+.134*panes+.054*drum+.054*returnLight)
          channels[k+1]=encode(.302*lamp+.099*rose+.063*panes+.092*drum+.038*returnLight)
          channels[k+2]=encode(.065*lamp+.258*rose+.153*panes+.166*drum+.041*returnLight)
          const gap=.33*bay*bell(y-11,11)+.23*drum+.11*returnLight
          channels[k+3]=Math.round(255*Math.min(1,.44+gap))
       }
    }
 }
 const field=new T.Data3DTexture(channels,X,D,Y)
 field.wrapT=T.RepeatWrapping
 field.minFilter=field.magFilter=T.LinearFilter
 field.needsUpdate=true
 return field
}

export const naveLight=`
  vec3 address=(navePoint.xzy+vec3(24.,.5,.5625))*vec3(1./48.,1./14.,1./36.);
  vec4 spill=texture(naveField,address);
  vec3 diffuseSpill=spill.rgb*spill.rgb;
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*diffuseSpill;
  reflectedLight.directDiffuse*=spill.a;
  reflectedLight.directSpecular*=.47+.53*spill.a;
`

// A soft footprint from each stained-glass panel on the polished marble.
// The centreline and slope follow the authored shafts in nave.js. The
// broad penumbra intentionally suppresses single-pixel lead lines.
export const floorLight=`
  vec2 panel=navePoint.xz-vec2(.39,-9.35);
  float bay=14.*floor((panel.y+.414*panel.x)/14.+.5);
  panel.y-=bay;
  panel=mat2(.924,.383,-.383,.924)*panel;
  vec2 rose=panel/vec2(4.4,2.97);
  float radius2=dot(rose,rose);
  if(radius2<1.&&bay>=-42.&&bay<=28.){
     vec3 glass=textureLod(naveRose,rose*.47+.5,4.38).rgb;
     float edge=1.-smoothstep(.637,1.,radius2);
     vec3 floorPaint=glass*glass*vec3(1.6,.854,2.54)+glass*.21;
     reflectedLight.indirectDiffuse+=floorPaint*diffuseColor.rgb*edge;
  }
`

