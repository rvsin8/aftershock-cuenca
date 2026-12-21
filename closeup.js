// Opaque study props use one draw call per finish. The arrays exist only
// during construction. Texture space remains independent of the location
// of a chapel or the orientation of the furniture within it.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {gilding} from './nave-detail.js'

export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Y=vec(0,1,0)
export const tau=2*Math.PI
export function sculpt(group,materials){
 const batches=new Map()
 function put(g,co,material='base',x=0,y=0,z=0,pitch=0,yaw=0,roll=0){
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    if(!g.attributes.normal)g.computeVertexNormals()
    if(pitch||yaw||roll)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')))
    g.translate(x,y,z)
    const n=g.attributes.position.count,c=new T.Color(co)
    const rgb=new Float32Array(n*3)
    for(let i=0;i<n;i++){
      const l=typeof co==='function'?co(g.attributes.position,i,g.attributes.normal):c
      rgb[3*i]=l.r;rgb[3*i+1]=l.g;rgb[3*i+2]=l.b
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    if(!batches.has(material))batches.set(material,[])
    batches.get(material).push(g)
    return g
 }
 function box(x,y,z,w,h,d,col,m,rx,ry,rz){
    return put(new T.BoxGeometry(w,h,d),col,m,x,y,z,rx,ry,rz)
 }
 function panel(x,y,z,w,h,col,m,rx,ry,rz){
    return put(new T.PlaneGeometry(w,h),col,m,x,y,z,rx,ry,rz)
 }
 const mat=new T.Quaternion()
 function rod(a,b,r,R,co,material,n=10){
    a=vec(...a);b=vec(...b)
    const delta=b.clone().sub(a),g=new T.CylinderGeometry(R,r,delta.length(),n)
    g.applyQuaternion(mat.setFromUnitVectors(Y,delta.normalize()))
    const pos=a.add(b).multiplyScalar(.5)
    return put(g,co,material,pos.x,pos.y,pos.z)
 }
 function sweep(xs,r,co,m,n=6,steps,loop=false){
    const curve=new T.CatmullRomCurve3(xs.map(p=>vec(...p)),loop)
    return put(new T.TubeGeometry(curve,steps||xs.length*3,r,n,loop),co,m)
 }
 function cast(x,y,z,profile,col,m,n=16){
    return put(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),col,m,x,y,z)
 }
 function orb(x,y,z,w,h,d,c,m,n=10){
    return put(new T.SphereGeometry(1,n,Math.max(4,n>>1)).scale(w,h,d),c,m,x,y,z)
 }
 function ring(x,y,z,r,w,c,m,sides=24,rib=6,rx=Math.PI/2){
    return put(new T.TorusGeometry(r,w,rib,sides),c,m,x,y,z,rx)
 }
 function finish(){
   for(const [name,parts] of batches){
     const b=mergeGeometries(parts)
     const o=new T.Mesh(b,materials[name])
     if(!materials[name])throw Error('No such material '+name)
     o.name=group.name+' · '+name
     group.add(o)
     for(let p of parts)p.dispose()
   }
   batches.clear()
 }
 return {put,box,rod,sweep,orb,panel,cast,ring,finish}
}

// Tiny light/dark fields represent a warm floor, rows of windows and a
// high vaulted ceiling in the reflection of turned metal. They rotate with
// the eye vector without loading an environment cube map.
let environment
export function burnished(){
 environment??=gilding()
 const m=new T.MeshPhongMaterial({vertexColors:true,specular:0x857450,shininess:41,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
   s.uniforms.goldReflections={value:environment}
   s.fragmentShader='uniform sampler2D goldReflections;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 v=normalize(vViewPosition);
     vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
     float f=pow(1.-max(0.,dot(v,normal)),3.);
     float a=atan(r.z,r.x);
     float glare=smoothstep(.935,.995,sin(a*8.))*smoothstep(.05,.2,r.y)*(1.-smoothstep(.38,.8,r.y));
     float sky=smoothstep(-.2,.04,r.y);
     float edge=exp(-abs(r.y-.16)*30.);
     float band=exp(-abs(r.y+.54)*20.);
     vec3 env=vec3(.49,.23,.11)*(1.-sky)+vec3(.34,.34,.5)*sky;
     float folded=sin(a*13.+r.y*12.)*.09;
     vec3 reflected=texture2D(goldReflections,vec2(.5+a/6.283185,.5-.463*r.y)).rgb;
     outgoingLight=outgoingLight*.33+diffuseColor.rgb*(env*.47+folded+.82*edge+.6*band+vec3(1.7,1.9,2.75)*glare)*(.64+f)
        +reflected*(diffuseColor.rgb*1.4+vec3(.22,.26,.35))*(.9+f*.63);
     #include <opaque_fragment>`)
 }
 return m
}
export function shadowStamp(){
 const c=document.createElement('canvas');c.width=c.height=128
 const pen=c.getContext('2d'),shade=pen.createRadialGradient(64,64,0,64,64,64)
 for(let [stop,val] of [[0,'#000e'],[.39,'#0009'],[.68,'#0003'],[1,'#0000']])shade.addColorStop(stop,val)
 pen.fillStyle=shade;pen.fillRect(0,0,128,128)
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),vertexColors:true,transparent:true,depthWrite:false,opacity:.72})
}
