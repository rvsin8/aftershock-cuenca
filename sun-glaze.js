// A glaze is continuous across the atlas seams in a wheel-thrown pot.
// Match coincident positions across the painted and plain materials,
// retaining the original split normals at the foot, lip and hard corners.
// All meshes here are authored in the same frame. No per-frame work.
function porcelain(group){
 const points=new Map()
 for(const obj of group.children){
   if(!obj.isMesh||!/(glaze|brass)$/.test(obj.name))continue
   const {position:p,normal:n}=obj.geometry.attributes
   for(let i=0;i<p.count;i++){
     const x=Math.round(p.getX(i)*10000)
     const y=Math.round(p.getY(i)*10000)
     const z=Math.round(p.getZ(i)*10000)
     // The whole pottery stall fits in a four-metre cube.
     const key=x+65536*(y+65536*z)
     let entries=points.get(key)
     if(!entries)points.set(key,entries=[])
     entries.push({n,i,x:n.getX(i),y:n.getY(i),z:n.getZ(i)})
   }
 }
 for(const entries of points.values()){
   if(entries.length<2)continue
   for(const a of entries){
     let x=0,y=0,z=0
     for(const b of entries){
       if(a.x*b.x+a.y*b.y+a.z*b.z<.691)continue
       x+=b.x;y+=b.y;z+=b.z
     }
     const scale=1/Math.max(.001,Math.hypot(x,y,z))
     a.n.setXYZ(a.i,x*scale,y*scale,z*scale)
   }
 }
}

// Analytic reflection of the canopy opening, two narrow fittings and
// the warm timber counter. Reflection is in world space, so highlights
// move across the glaze as the camera orbits. No cubemap or extra pass.
const gloss=`
   vec3 toEye=normalize(vViewPosition)*mat3(viewMatrix);
   vec3 surfaceNormal=normal*mat3(viewMatrix);
   vec3 inGlaze=reflect(-toEye,surfaceNormal);
   float grazing=1.-clamp(dot(surfaceNormal,toEye),0.,1.);
   float fresnel=.041+.309*pow(grazing,4.);
   float opening=smoothstep(-.24,.37,inGlaze.y)*(1.-smoothstep(.53,.829,inGlaze.y));
   opening*=smoothstep(.01,.59,-inGlaze.z);
   vec2 spots=vec2(dot(inGlaze,vec3(.682,.467,-.563)),dot(inGlaze,vec3(-.497,.56,-.662)));
   spots=max(spots,vec2(0.));
   float softKey=pow(spots.x,11.);
   float hot=pow(spots.x,92.)+.45*pow(spots.y,126.);
   vec3 warm=vec3(1.,.776,.576),cool=vec3(.707,.87,1.);
   float daylight=1.;
   #ifdef CUENCA_DUSK
     daylight=eveningTime<1.5?.646:.234;
     warm=vec3(1.,.694,.409);
   #endif
   vec3 reflected=warm*(9.1*hot+1.63*softKey);
   float slot=dot(inGlaze,vec3(-.796,.096,-.597));
   reflected+=cool*(opening*(.364+1.11*daylight)+2.62*pow(max(0.,slot),31.));
   reflected+=warm*.314*max(0.,-inGlaze.y);
   outgoingLight+=reflected*fresnel;
`

export function glazeReflections(materials){
 for(const m of [materials.glaze,materials.brass]){
   const old=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-ceramic'
   m.onBeforeCompile=function(shader,renderer){
     old.call(this,shader,renderer)
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',gloss+'\n#include <opaque_fragment>')
   }
 }
 const cast=materials.shade
 materials.shade=group=>{
   if(group.name==='Plaza de San Francisco · Cerámica')porcelain(group)
   cast(group)
 }
 return materials
}
