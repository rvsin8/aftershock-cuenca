// On single-sample surfaces the distant line is thinner than one pixel.
// Use its actual 3D curve for both representations, including the sag.
import * as T from 'three'
import {path} from './south-path.js'

function filament(){
  const uniforms=T.UniformsUtils.clone(T.UniformsLib.fog)
  uniforms.viewport={value:new T.Vector2()}
  const material=new T.ShaderMaterial({
    uniforms,fog:true,transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,
    vertexShader:`
      #include <fog_pars_vertex>
      uniform vec2 viewport;
      attribute vec3 direction;
      attribute float edge;
      varying vec2 profile;
      varying vec3 steel;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        // Perpendicular to the projected tangent, in view-plane units.
        vec3 t=mat3(modelViewMatrix)*direction;
        vec2 d=mvPosition.z*t.xy-t.z*mvPosition.xy;
        vec2 n=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),1e-10));
        float pixel=2.*max(.001,-mvPosition.z)/(viewport.y*projectionMatrix[1][1]);
        float radius=max(.215,.029/pixel);
        float extent=edge*(radius+.69);
        mvPosition.xy+=n*(extent*pixel);
        gl_Position=projectionMatrix*mvPosition;
        // Cancel perspective correction for the two pixel measurements.
        profile=vec2(extent,radius)*gl_Position.w;
        // Average the dusk highlight across the small steel cylinder.
        vec3 eye=cameraPosition-position;
        vec3 axis=eye-dot(eye,direction)*direction;
        float lit=dot(axis,normalize(vec3(31.,24.,94.)))*inversesqrt(max(dot(axis,axis),1e-8));
        steel=vec3(.021,.017,.017)+vec3(.079,.034,.013)*max(0.,.08+.82*lit);
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec2 profile;
      varying vec3 steel;
      void main(){
        vec2 p=profile*gl_FragCoord.w;
        // Box-filter the projected interval. A subpixel strand splits
        // its opacity between neighbouring samples as the camera moves.
        float area=min(2.*p.y,p.y+.5-abs(p.x));
        gl_FragColor=vec4(steel,clamp(area,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  material.forceSinglePass=true
  return material
}

export function distanceLine(k,s,knots,build){
  // The original seven-sided cylinder is the only near representation,
  // and remains the caster for the static height field at all distances.
  const tube=k.fixed('Cable · '+s,build)
  const a=path(s),sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
  const points=knots.map(([,h,d])=>new T.Vector3(a.x-sn*d,a.y+h,-a.d-cs*d))
  const position=[],direction=[],edge=[],ix=[]
  for(let i=0;i<points.length;i++){
    const tangent=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
    for(const side of [-1,1]){
      position.push(...points[i]);direction.push(...tangent);edge.push(side)
    }
    const j=2*i
    if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('direction',new T.Float32BufferAttribute(direction,3))
  g.setAttribute('edge',new T.Float32BufferAttribute(edge,1))
  g.setIndex(ix)
  const strip=new T.Mesh(g,filament())
  strip.name='Cable lejano · '+s
  strip.onBeforeRender=renderer=>renderer.getDrawingBufferSize(strip.material.uniforms.viewport.value)
  k.root.add(strip)
  const eye=new T.Vector3()
  return p=>{
    eye.set(p.x,p.y,-p.d)
    let near=false
    for(const q of points)if(eye.distanceToSquared(q)<15*15){near=true;break}
    tube.visible=near
    strip.visible=!near
  }
}
