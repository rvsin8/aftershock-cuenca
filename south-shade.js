// A sunset elevation field in the same light space as the surrounding
// buildings. Use a tighter projection for the handrails and gantries.
// All stationary triangles are visited once on first entering the course.
import * as T from 'three'
import {atlas} from './south-atlas.js'
import {wetCourse} from './roof-shading.js'

export function surfaces(compact){
  const {map,uv}=atlas(compact)
  const solid=new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,
      specular:0xbbb0a0,shininess:39})
  const shade=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,opacity:.74,side:T.DoubleSide})
  shade.forceSinglePass=true
  const clock={value:0}
  return {solid,shade,uv,clock}
}
export function irradiance(casts,skin,compact){
  const scale=compact?14:28,W=112*scale,H=56*scale,depth=new Uint8Array(W*H)
  const {max,min,floor,ceil,abs}=Math
  for(const {geometry:g} of casts){
    const v=g.attributes.position.array,ix=g.index.array
    for(let j=0;j<ix.length;j+=3){
      const a=3*ix[j],b=3*ix[j+1],c=3*ix[j+2]
      const h=v[a+1],u=v[b+1],w=v[c+1]
      if(max(h,u,w)<.15)continue
      const x=scale*(v[a]-v[a+2]*31/94)-.5,y=scale*(h+10-v[a+2]*24/94)-.5
      const X=scale*(v[b]-v[b+2]*31/94)-.5,Y=scale*(u+10-v[b+2]*24/94)-.5
      const q=scale*(v[c]-v[c+2]*31/94)-.5,r=scale*(w+10-v[c+2]*24/94)-.5
      const left=max(0,ceil(min(x,X,q))),right=min(W-1,floor(max(x,X,q)))
      const bot=max(0,ceil(min(y,Y,r))),top=min(H-1,floor(max(y,Y,r)))
      if(right<left||top<bot)continue
      const det=(X-x)*(r-y)-(Y-y)*(q-x)
      if(abs(det)<1e-6)continue
      const dx=(r-y)/det,dy=(x-q)/det,sx=(y-Y)/det,sy=(X-x)/det
      for(let row=bot;row<=top;row++){
        let m=dx*(left-x)+dy*(row-y),n=sx*(left-x)+sy*(row-y)
        for(let at=row*W+left,end=row*W+right;at<=end;at++,m+=dx,n+=sx){
          if(m<0||n<0||m+n>1)continue
          const z=min(255,floor(7*(h+m*(u-h)+n*(w-h))+.5))
          if(depth[at]<z)depth[at]=z
        }
      }
    }
  }
  const light=new T.DataTexture(depth,W,H,T.RedFormat)
  light.needsUpdate=true
  const pass='varying vec3 vField;varying float vTrim;uniform float flightTime;\n'
  skin.solid.onBeforeCompile=s=>{
    s.uniforms.flightTime=skin.clock
    s.uniforms.flightDepth={value:light}
    s.uniforms.flightScale={value:scale}
    s.vertexShader=pass+'attribute vec2 trim;uniform float flightScale;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vTrim=trim.x;
        if(trim.y!=0.){
          float phase=position.x+position.z*1.6+flightTime*5.1;
          transformed.x+=trim.y*(.136*sin(phase)+.049*cos(phase*2.3));
          transformed.y+=trim.y*.061*cos(phase);
          transformed.z+=trim.y*.133*sin(phase*.8);
        }`)
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 pRoute=(modelMatrix*vec4(transformed,1.)).xyz;
        vField=vec3((pRoute.xy-vec2(31.,24.)*pRoute.z/94.+vec2(0.,10.))*flightScale,pRoute.y*7.);`)
    s.fragmentShader=pass+`
      uniform sampler2D flightDepth;
      float projected(ivec2 at,float y){
        return smoothstep(.63,1.37,texelFetch(flightDepth,at,0).r*255.-y);
      }
    `+s.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      vec3 nr=(vec4(normal,0.)*viewMatrix).xyz;
      vec2 uvFlight=vField.xy-.5+(nr.xy-nr.z*vec2(31.,24.)/94.)*.94;
      ivec2 center=ivec2(floor(uvFlight));
      vec2 offset=fract(uvFlight);
      float f0=mix(projected(center,vField.z),projected(center+ivec2(1,0),vField.z),offset.x);
      float f1=mix(projected(center+ivec2(0,1),vField.z),projected(center+ivec2(1,1),vField.z),offset.x);
      float castSun=1.-(stormTime>=0.?.24:.94)*mix(f0,f1,offset.y);
      vec3 fill=mix(vec3(.935,.963,1.015),vec3(1.17,1.19,1.26),smoothstep(0.,8.,vField.z));
      reflectedLight.indirectDiffuse*=fill;
      reflectedLight.directDiffuse*=castSun;
      reflectedLight.directSpecular*=castSun*(.039+.59*max(0.,vTrim));
      if(vTrim<-.01){
        float pulse=vTrim<-.8?.5+.5*sin(flightTime*12.+vTrim*46.):1.;
        totalEmissiveRadiance+=diffuseColor.rgb*(-vTrim)*(.53+1.85*pulse);
      }`)
  }
  wetCourse(skin.solid,casts[0])
}
