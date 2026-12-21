// One skinned draw per resident. Units are millimetres in the rest pose.
// Facial pigment is projected onto the sculpt in rest space. Clothing,
// skin, straw and metal use the same material response as the player's hands.
import * as T from 'three'
import {castSurface, LINEN} from './cast-detail.js'
import pigment from './life-portraits.js'
const {PI,sin,cos,min,max}=Math
const tau=2*PI
export const blend=(a,b,t)=>a+(b-a)*t
export const sat=t=>min(1,max(0,t))
export const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export const color=c=>c?.isColor?c:new T.Color(c)
export const dye=(c,shade)=>color(c).clone().multiplyScalar(shade)
export function material(){
 const m=castSurface(),base=m.onBeforeCompile
 const image=new T.TextureLoader().load(pigment)
 image.colorSpace=T.SRGBColorSpace
 m.customProgramCacheKey=()=> 'resident-skin-v1'
 m.onBeforeCompile=(s,r)=>{
    base(s,r)
    s.uniforms.pigment={value:image}
    const attr='varying vec4 vFace;\n'
    s.vertexShader=attr+'attribute vec3 pigmentUV;\n'+s.vertexShader
     .replace('vTextile = textile;', 'vTextile = textile * vec3(.125,.125,1.);')
     .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float brim=step(.5,pigmentUV.x);
        float shelter=1.-.29*brim*smoothstep(642.,715.,position.y);
        vFace=vec4(2.*pigmentUV.x-brim,pigmentUV.yz,shelter);`)
    s.fragmentShader=attr+'uniform sampler2D pigment;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`
       #include <color_fragment>
       diffuseColor.rgb*=2.;
       if(vFace.z>.001){
         vec3 face=texture2D(pigment,vFace.xy).rgb;
         diffuseColor.rgb=mix(diffuseColor.rgb, face*vFace.w*vec3(.96,.965,.96), vFace.z*step(.0001,face.r+face.g+face.b));
       }`)
     .replace('#include <envmap_fragment>',`
       if(id>.5 && id<1.5){
         vec3 ambient = diffuseColor.rgb * vec3(.74,.655,.587);
         outgoingLight=mix(outgoingLight,ambient,.34);
       }
       #include <envmap_fragment>`)
 }
 return m
}
const mats=new Map()
const tint=c=>{
 if(c?.isColor)return c
 if(!mats.has(c))mats.set(c,new T.Color(c))
 return mats.get(c)
}
// Mesh construction reuses an unbound scratch buffer. Once all rings
// have been joined, slice only the active ranges into the skinned mesh.
// Store UVs, weights and linear color in 16 bits per component. A half
// scale in the dye colors leaves room for highlights above linear white.
let arena
function temporary(vertices){
 return {
   count:vertices,
   positions:new Float32Array(3*vertices),
   rgb:new Uint16Array(3*vertices),
   textiles:new Int16Array(3*vertices),
   uv:new Uint16Array(3*vertices),
   bones:new Uint8Array(4*vertices),
   skin:new Uint16Array(4*vertices),
   faces:new Uint16Array(6*vertices)
 }
}
export function tailor(material,lod){
 const count=lod?4096:24576
 if(!arena||arena.count<count)arena=temporary(count)
 const {positions,rgb,textiles,uv:uvs,bones:jointIndex,skin,faces}=arena
 const bones=[]
 let total=0,used=0
 const size=()=>total
 function bone(parent,x=0,y=0,z=0){
   let b=new T.Bone()
   b.slot=bones.length
   b.position.set(x,y,z);b.origin=b.position.clone()
   if(parent){
     b.origin.add(parent.origin)
     parent.add(b)
   }
   bones.push(b)
   return b
 }
 function vertex(b,x,y,z,c,h,m,w=0,uv=null,adjacent=b.parent){
   c=tint(c)
   const i=total++,j=i*3,k=i*4
   positions[j]=x+b.origin.x;positions[j+1]=y+b.origin.y;positions[j+2]=z+b.origin.z
   textiles[j]=(x+.4*z)*8;textiles[j+1]=(y-.38*z)*8;textiles[j+2]=m
   uvs[j]=uv?uv[0]*65535+.5:0;uvs[j+1]=uv?uv[1]*65535+.5:0;uvs[j+2]=uv?uv[2]*65535+.5:0
   const value=32767.5*h
   rgb[j]=value*c.r+.5;rgb[j+1]=value*c.g+.5;rgb[j+2]=value*c.b+.5
   jointIndex[k]=b.slot;jointIndex[k+1]=adjacent?.slot||0
   jointIndex[k+2]=skin[k+2]=0
   skin[k+1]=w*65535+.5;skin[k]=65535-skin[k+1]
   return i
 }
 function join(start,j,n){
   for(let i=0;i<n;i++){
     const l=start+j*n+i,k=start+j*n+(i+1)%n
     faces[used++]=l-n;faces[used++]=l;faces[used++]=k
     faces[used++]=l-n;faces[used++]=k;faces[used++]=k-n
   }
 }
 function seal(start,end,n){
   for(let i=1;i<n-1;i++){
     faces[used++]=start;faces[used++]=start+i;faces[used++]=start+i+1
     faces[used++]=end;faces[used++]=end+i+1;faces[used++]=end+i
   }
 }
 // Profile rows [y, width/2, depth/2, z, x, value, parent influence].
 // Callback receives a mutable ring vertex in bone space.
 function ring(b,c,profile,n=14,m=LINEN,edit,reduce=true,cap=true){
   if(lod&&reduce)n=min(n,max(5,Math.round(n*.55)))
   const start=size(),p={x:0,y:0,z:0,c,h:0,w:0,uv:null,next:null,expression:null,lift:0}
   for(let j=0;j<profile.length;j++){
     const [y,w,h,z=0,x=0,k=1,mix=0]=profile[j]
     for(let i=0;i<n;i++){
       const a=tau*i/n
       if(edit){
          p.x=x+w*sin(a);p.y=y;p.z=z-h*cos(a);p.c=c;p.h=k;p.w=mix
          edit(p,a,j,i)
          const offset=vertex(b,p.x,p.y,p.z,p.c,p.h,m,p.w,p.uv,p.next||b.parent)*4
          if(p.lift){
            // The cheek carries the mouth corner over the opening jaw.
            jointIndex[offset+2]=p.expression.slot
            skin[offset+2]=p.lift*65535+.5
            skin[offset+1]=skin[offset+1]*(1-p.lift)+.5
            skin[offset]=65535-skin[offset+1]-skin[offset+2]
          }
       }else vertex(b,x+w*sin(a),y,z-h*cos(a),c,k,m,mix)
     }
     if(j)join(start,j,n)
   }
   if(cap)seal(start,start+(profile.length-1)*n,n)
 }
 function oval(b,c,x,y,z,w,h,d,n=9,m=LINEN,edit){
    ring(b,c,lod?[[y-h,w*.44,d*.44,z,x,.74],[y,w,d,z,x],[y+h,w*.42,d*.42,z,x]]
    :[[y-h,w*.26,d*.26,z,x,.65],[y-h*.58,w*.82,d*.82,z,x,.85],[y,w,d,z,x],[y+h*.63,w*.78,d*.78,z,x],[y+h,w*.21,d*.21,z,x]],n,m,edit)
 }
 const side=new T.Vector3(),up=new T.Vector3(),tangent=new T.Vector3()
 function pipe(b,c,r,points,n=6,m=LINEN){
   const start=size()
   if(lod)n=min(n,4)
   for(let j=0;j<points.length;j++){
     const [x,y,z,R=r,w=0,g=1]=points[j],before=points[max(0,j-1)],after=points[min(points.length-1,j+1)]
     tangent.set(after[0]-before[0],after[1]-before[1],after[2]-before[2]).normalize()
     if(j===0)up.set(0,Math.abs(tangent.y)>.93?0:1,Math.abs(tangent.y)>.93?1:0)
     side.crossVectors(up,tangent).normalize()
     up.crossVectors(tangent,side).normalize()
     for(let i=0;i<n;i++){
       const a=tau*i/n,u=R*cos(a),v=-R*sin(a)
       vertex(b,x+side.x*u+up.x*v,y+side.y*u+up.y*v,z+side.z*u+up.z*v,c,g,m,w)
     }
     if(j)join(start,j,n)
   }
   seal(start,start+(points.length-1)*n,n)
 }
 function slab(b,c,x,y,z,w,h,d,m=LINEN,rad=3,pitch=0){
    const r=min(rad,w*.46,d*.46),u=w*.5,v=d*.5
    const xs=[u-r,u,u,u-r,r-u,-u,-u,r-u],zs=[-v,r-v,v-r,v,v,v-r,r-v,-v]
    const points=[[y-h*.5,1,1,z,x,.75],[y+h*.5,1,1,z,x]]
    ring(b,c,points,8,m,(p,a,k,i)=>{
      p.x=x+xs[i];p.z=z+zs[i]*cos(pitch)-(p.y-y)*sin(pitch)
      p.y=y+(p.y-y)*cos(pitch)+zs[i]*sin(pitch)
    },false)
 }
 function finish(){
    if(total>arena.count||used>faces.length)throw Error('Resident mesh exceeds its vertex allocation')
    const geo=new T.BufferGeometry()
    const attr=(key,data,width,normalized=false)=>geo.setAttribute(key,new T.BufferAttribute(data.slice(0,total*width),width,normalized))
    geo.setIndex(new T.BufferAttribute(faces.slice(0,used),1))
    attr('position',positions,3)
    attr('color',rgb,3,true)
    attr('textile',textiles,3)
    attr('pigmentUV',uvs,3,true)
    attr('skinIndex',jointIndex,4)
    attr('skinWeight',skin,4,true)
    const normals=new Float32Array(3*total)
    for(let i=0;i<used;i+=3){
       const a=3*faces[i],b=3*faces[i+1],c=3*faces[i+2]
       const x=positions[b]-positions[a],y=positions[b+1]-positions[a+1],z=positions[b+2]-positions[a+2]
       const u=positions[c]-positions[a],v=positions[c+1]-positions[a+1],w=positions[c+2]-positions[a+2]
       const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
       normals[a]+=nx;normals[a+1]+=ny;normals[a+2]+=nz
       normals[b]+=nx;normals[b+1]+=ny;normals[b+2]+=nz
       normals[c]+=nx;normals[c+1]+=ny;normals[c+2]+=nz
    }
    const normal=new Int16Array(3*total)
    for(let i=0;i<normal.length;i+=3){
       const x=normals[i],y=normals[i+1],z=normals[i+2],k=32767/(Math.sqrt(x*x+y*y+z*z)||1)
       normal[i]=x*k;normal[i+1]=y*k;normal[i+2]=z*k
    }
    geo.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    const mesh=new T.SkinnedMesh(geo,material)
    mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones))
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,940,0),1280)
    return mesh
 }
 return {lod,bone,vertex,ring,oval,pipe,slab,finish}
}
