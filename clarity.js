// A spatial edge resolve for single-sample surfaces. It sees only the
// current 3D frame, in display space, before prompts or type are drawn.
// Keeping no history avoids trailing edges during swings and retries.
import * as T from 'three'

const vertexShader=`
 varying vec2 st;
 void main(){
   st=.5*(position.xy+1.);
   gl_Position=vec4(position.xy,0.,1.);
 }
`
const fragmentShader=`
 uniform sampler2D inputFrame;
 uniform vec2 pitch;
 varying vec2 st;
 vec3 at(vec2 p){return texture2D(inputFrame,st+pitch*p).rgb;}
 float luma(vec3 v){return dot(v,vec3(.264,.637,.099));}
 void main(){
   vec3 center=at(vec2(0.));
   // The four bilinear half texels evaluate a 3x3 gradient with
   // just four samples. Each weighs the center and three neighbors.
   vec3 nw=at(vec2(-.5,.5)),ne=at(vec2(.5,.5));
   vec3 sw=at(vec2(-.5,-.5)),se=at(vec2(.5,-.5));
   float m=luma(center),a=luma(nw),b=luma(ne),c=luma(sw),d=luma(se);
   float lo=min(m,min(min(a,b),min(c,d)));
   float hi=max(m,max(max(a,b),max(c,d)));
   float span=hi-lo;
   if(span<max(.027,hi*.060)){
     gl_FragColor=vec4(center,1.);
     return;
   }
   vec2 tilt=vec2(a+b-c-d,a+c-b-d);
   float strength=max(abs(tilt.x),abs(tilt.y));
   vec2 stepUV=tilt/max(.001,strength);
   vec3 neighbors=.5*(at(.79*stepUV)+at(-.79*stepUV));
   vec3 mean=.25*(nw+ne+sw+se);
   float off=abs(luma(mean)-m)/span;
   float line=smoothstep(.32,1.06,strength/span);
   // A narrow high-contrast spike has no reliable tangent.
   vec3 spike=mix(center,mean,.36*smoothstep(.34,.91,off));
   vec3 filtered=mix(spike,mix(center,neighbors,.46),line);
   float coverage=smoothstep(.10,.51,off+.06);
   gl_FragColor=vec4(mix(center,filtered,coverage),1.);
 }
`
export function edgeResolve(renderer){
 let texture
 const size=new T.Vector2(),pitch=new T.Vector2()
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const material=new T.ShaderMaterial({
   depthTest:false,depthWrite:false,toneMapped:false,
   vertexShader,fragmentShader,uniforms:{pitch:{value:pitch},inputFrame:{value:null}}
 })
 const tri=new T.Mesh(geom,material)
 tri.frustumCulled=false
 scene.add(tri)
 const release=()=>{
   texture?.dispose();texture=null
   material.uniforms.inputFrame.value=null
 }
 const lost=()=>{release();geom.dispose();material.dispose()}
 renderer.domElement.addEventListener('webglcontextlost',lost)
 function draw(){
   renderer.getDrawingBufferSize(size)
   const w=size.x,h=size.y
   if(!texture||texture.image.width!==w||texture.image.height!==h){
      release()
      texture=new T.FramebufferTexture(w,h)
      texture.minFilter=texture.magFilter=T.LinearFilter
      material.uniforms.inputFrame.value=texture
      pitch.set(1/w,1/h)
   }
   renderer.copyFramebufferToTexture(texture)
   const auto=renderer.autoClear,reset=renderer.info.autoReset
   try{
     renderer.autoClear=false;renderer.info.autoReset=false
     renderer.render(scene,camera)
   }finally{renderer.autoClear=auto;renderer.info.autoReset=reset}
 }
 return {draw,release}
}
