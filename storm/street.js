import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function factory(seed=34556){
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 return rand
}
const vert=`varying vec3 P;
void main(){ P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`
const frag=`uniform float clock;
uniform sampler2D mirror;
uniform sampler2D noiseTex;
uniform vec2 res;
varying vec3 P;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
  vec2 screen=gl_FragCoord.xy/res;
  vec2 coord=vec2(screen.x,1.-screen.y);
  vec2 p=P.xz;
  float x=abs(p.x-2.2);
  vec2 scaled=p*vec2(1.88,2.85);
  scaled.x+=.5*mod(floor(scaled.y),2.);
  vec2 d=abs(fract(scaled)-.5);
  vec4 grain=texture2D(noiseTex,p*.061);
  vec4 coarse=texture2D(noiseTex,p*.158);
  float puddle=smoothstep(.38,.6,grain.r*.38+texture2D(noiseTex,p*.022).g*.62);
  float joint=smoothstep(.427,.49,max(d.x,d.y)+grain.g*.038);
  float stone=hash(floor(scaled));
  vec2 rainUV=p*3.;
  float cell=hash(floor(rainUV));
  float t=fract(clock*1.18+cell*15.);
  vec2 ctr=fract(rainUV)-.5;
  float ring=sin(length(ctr)*46.-t*24.)*(1.-smoothstep(.0,.18,abs(length(ctr)-t*.46)))*(1.-t);
  vec2 ripple=(coarse.gb-.5)*vec2(.015,.073)+(grain.ba-.5)*vec2(.012,.07)+ctr*ring*.031;
  ripple+=.017*(stone-.5)*vec2(.19,1.);
  vec2 uv=coord+ripple*mix(1.4,.42,puddle);
  vec2 blur=vec2(.0013,.017)*mix(1.45,.4,puddle);
  vec3 spec=texture2D(mirror,uv).rgb*.32;
  spec+=.18*(texture2D(mirror,uv-blur*.5).rgb+texture2D(mirror,uv+blur*.5).rgb);
  spec+=.16*(texture2D(mirror,uv+blur).rgb+texture2D(mirror,uv-blur).rgb);
  vec3 base=vec3(.022,.034,.06)*(.66+stone*.63+grain.b*.36);
  if((x<.054&&fract(p.y*.22)>.4)||abs(x-3.25)<.047)base*=vec3(5.,3.6,1.2);
  if(p.y< -27.&&p.y> -30.8&&mod(x,.82)<.38&&x<3.1)base*=3.8;
  float wet=.22+.51*puddle+.085*coarse.r;
  vec3 col=(base+spec*wet)*(1.-joint*(.61-.37*puddle));
  gl_FragColor=vec4(mix(col,vec3(.038,.107,.19),smoothstep(30.,87.,-P.z)*.53),1.);
}`
function grain(){
 const data=new Uint8Array(256*256*4)
 const rand=factory()
 for(let j=0;j<data.length;j++)data[j]=rand()*255
 const t=new T.DataTexture(data,256,256,T.RGBAFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
export function street(scene,ref){
 const clock={value:0},res={value:new T.Vector2()}
 const geo=new T.PlaneGeometry(7.7,72).rotateX(-Math.PI/2).translate(2.2,-.012,-28)
 const road=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:{clock,mirror:{value:ref.texture},noiseTex:{value:grain()},res}}))
 scene.add(road)
 road.layers.set(1)
 const rand=factory(5732)
 const parts=[],v=new T.Vector3(),vertical=new T.Vector3(0,1,0)
 function bake(g,color,gain=1) {
   const attr=g.attributes.position,c=new T.Color(color).multiplyScalar(gain)
   const arr=new Float32Array(attr.count*3)
   for(let i=0;i<attr.count;i++)c.toArray(arr,i*3)
   g.setAttribute('color',new T.BufferAttribute(arr,3))
   if(g.index)g=g.toNonIndexed()
   parts.push(g)
 }
 function box(x,y,z,w,h,l,color,gain=1){
    bake(new T.BoxGeometry(w,h,l).translate(x,y,z),color,gain)
 }
 function pipe(a,b,r,col){
    const m=v.subVectors(b,a)
    const g=new T.CylinderGeometry(r,r,m.length(),6)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vertical,m.normalize()))
    const mid=v.lerpVectors(a,b,.5)
    bake(g.translate(mid.x,mid.y,mid.z),col)
 }
 const lobes=[]
 for(const side of [-1,1]){
   const curb=2.2+side*3.76
   for(let i=0;i<80;i++){
     const z=5-i*.88
     box(curb+side*.91,.075,z,1.838,.15,.87,0x667386,.42+rand()*.34)
     box(curb,.089,z,.22,.178,.87,0xc5b89f,.4+rand()*.4)
   }
   for(let i=0;i<6;i++){
      const x=curb+side*.25,z=-9-i*9.4+(side===1?-3:1.6)
      for(const [size,y,h] of [[.2,.36,.43],[.136,.75,.4],[.08,2.6,3.62],[.21,4.39,.13],[.11,4.58,.24],[.32,5.25,.1]]){
        bake(new T.CylinderGeometry(size*.78,size,h,8).translate(x,y,z),0x333640)
      }
      bake(new T.CylinderGeometry(.231,.146,.59,6).translate(x,4.92,z),0xffb470,7.1)
      bake(new T.CylinderGeometry(.045,.35,.26,6).translate(x,5.42,z),0x262631)
      for(let j=0;j<6;j++){
        let a=j*Math.PI/3
        pipe(new T.Vector3(x+.16*Math.cos(a),4.61,z+.16*Math.sin(a)),new T.Vector3(x+.25*Math.cos(a),5.22,z+.25*Math.sin(a)),.012,0x191b27)
      }
      lobes.push([x,4.92,z])
   }
 }
 // Utility lines linking individual roofs. Catenaries overlap the lit far street.
 function cable(a,b,sag,r,bulbs=false){
   let p=a
   for(let i=1;i<=24;i++){
     const q=a.clone().lerp(b,i/24)
     q.y-=sag*Math.sin(Math.PI*i/24)
     pipe(p,q,r,0x0b1016)
     if(bulbs&&i%2===1){
       box(q.x,q.y-.055,q.z,.036,.11,.036,0x161111)
       bake(new T.SphereGeometry(.057,7,5).translate(q.x,q.y-.14,q.z),0xffb778,8)
     }
     p=q
   }
 }
 for(const [z,h,x,sag,n] of [[-8,8.1,1.96,1.1,3],[-14.7,6.85,-1.7,1.27,1],[-23,6.1,1.1,.85,1],[-35.1,7.1,-.4,.82,2],[-44,7.02,1.4,.9,1]]){
   for(let j=0;j<n;j++)cable(new T.Vector3(-3.48,h+j*.09,z+j*.08),new T.Vector3(7.91,h-x+j*.134,z+1.56+j*.03),sag+rand()*.4,.016+rand()*.017,n===1)
 }
 for(const s of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=2.2+s*5.19+j*.08
    cable(new T.Vector3(x,8.8+.1*j,-3-11*i),new T.Vector3(x,8.8+.1*j,-14-11*i),.4+rand()*.9,.015)
 }
 // Small arcaded shops recede beyond the last block into the square.
 for(const side of [-1,1])for(let i=0;i<5;i++){
   const x=2.2+side*(10.5+i*.4),z=-49.6-5.3*i,h=6+rand()*4
   box(x,h*.5,z,8.56,h,5.35,0x75636b,.5+rand())
   box(x,h,z,9.13,.25,5.36,0x211516)
   for(let j=0;j<3;j++)for(let k=0;k<3;k++){
     const xx=x-4.3*side,yy=1.6+j*2.9,zz=z-1.66+k*1.66
     if(yy>h-1)continue
     box(xx,yy,zz,.04,1.5,.86,rand()>.43?0xffad62:0x37485c,rand()*2)
     box(xx,yy-.76,zz,.27,.12,1.06,0x999190)
   }
 }
 const matte=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({vertexColors:true,color:0xffffff,shininess:28,specular:0x63595b}))
 scene.add(matte)
 return {lobes,step(t,w,h){clock.value=t;res.value.set(w,h)}}
}
