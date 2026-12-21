import * as T from 'three'
import {sculpt,shadowStamp,burnished,tau} from './closeup.js'
import {tex,random} from './route.js'

function lampGlass(){
 // The inside of each cup has its own warm pool of light. The bevels
 // around the rim catch the pale windows opposite the devotional altar.
 const glass=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffdda6,shininess:64})
 glass.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 vi=normalize(vViewPosition),n=normalize(normal);
    float edge=1.-clamp(dot(vi,n),0.,1.);
    vec3 r=inverseTransformDirection(reflect(-vi,n),viewMatrix);
    float shine=pow(smoothstep(.3,1.,cos(atan(r.z,r.x)*8.)),16.);
    float refl=shine*smoothstep(-.24,.06,r.y)*(1.-smoothstep(.42,.77,r.y));
    outgoingLight=mix(outgoingLight,diffuseColor.rgb,0.75)+vec3(1.,.91,.85)*(pow(edge,3.)*.19+refl*.44);
    #include <opaque_fragment>`)
 }
 return glass
}
function glimmer(clock){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 m.onBeforeCompile=s=>{
   s.uniforms.flameTime=clock
   s.vertexShader='uniform float flameTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float t=flameTime+position.x*13.+position.z*14.;
    float strength=clamp(uv.y,0.,1.);
    transformed.x+=strength*strength*(.003*sin(t*18.)+.0018*sin(t*27.));
    transformed.y+=strength*(.0026*cos(9.*t)+.0014*sin(25.*t));`)
 }
 return m
}
function lights(){
 const m=tex(128,128,c=>{
    const s=c.createRadialGradient(64,64,0,64,64,64)
    for(let [r,col] of [[0,'#ffffe6ec'],[.05,'#ffe188d1'],[.14,'#ffb24191'],[.33,'#ff871c43'],[.65,'#fc631814'],[1,'#d1340300']])s.addColorStop(r,col)
    c.fillStyle=s;c.fillRect(0,0,128,128)
 })
 return new T.MeshBasicMaterial({vertexColors:true,map:m,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide})
}
function offering(group,time){
 const r=random(3692)
 const mat={
   base:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
   brass:burnished(),ruby:lampGlass(),flame:glimmer(time),glow:lights(),shade:shadowStamp()
 }
 const {cast,sweep,panel,box,ring,orb,rod,finish}=sculpt(group,mat)
 const dark=0x292125,iron=0x43312c,aged=0x806141,copper=0xc1834a,brass=0xd69f52,gold=0xf8cf88
 // Twisted legs, turned feet and cross braces support the stepped trays.
 for(let sign of [-1,1]){
   let x=.688*sign
   for(let front of [-1,1]){
     let z=.211*front
     cast(x,0,z,[[.001,.01],[.062,.01],[.062,.018],[.058,.027],[.032,.037],[.022,.076],[.024,.112],[.034,.126],[.035,.152],[.022,.175],[.02,.27],[.023,.295],[.026,.318],[.018,.341],[.018,.852]],iron,'base')
     for(let y of [.027,.132,.145,.312,.808])ring(x,y,z,y<.03?.054:y<.17?.031:y<.35?.023:.022,.0041,brass,'brass',14,5)
     for(let i=0;i<2;i++){
       const lines=Array.from({length:28},(_,j)=>{
          const a=tau*(j/9+i*.5)
          return [x+.018*Math.sin(a),.36+.0159*j,z+.018*Math.cos(a)]
       })
       sweep(lines,.0043,i?aged:copper,'brass',5,58)
     }
     panel(x,.019,z,.4,.26,0x1e0b01,'shade',-Math.PI/2)
   }
   box(x,.281,0,.036,.042,.41,dark)
   box(x,.809,0,.059,.058,.56,iron)
   for(let z of [.214,-.214]){
     for(let j=0;j<2;j++){
       const y0=j===0?.433:.683
       let pts=[]
       for(let i=0;i<=21;i++){
         const a=(.48+i/17)*tau,R=.018+i*.0047
         pts.push([x-sign*(.141+R*Math.cos(a)),y0+R*Math.sin(a),z])
       }
       pts.push([x-sign*.242,y0-.04,z],[x-sign*.39,.544,z],[0,j?.29:.796,z])
       sweep(pts,.009,dark,'base',6,48)
       orb(...pts[0],.017,.017,.017,brass,'brass')
     }
   }
 }
 box(0,.301,0,1.39,.044,.044,iron)
 box(0,.817,0,1.536,.095,.55,dark)
 box(0,.828,.28,1.546,.072,.034,aged,'brass')
 panel(0,.021,0,2.61,1.27,0x140a05,'shade',-Math.PI/2)
 for(let i=-9;i<=9;i++){
   orb(i*.078,.829,.303,.006,.006,.0035,brass,'brass',8)
   ring(i*.078,.829,.3,i?.015:.023,.0027,i?aged:gold,'brass',12,4,0)
 }
 for(let side of [-1,1]){
   box(0,.782,.267*side,1.577,.023,.061,brass,'brass')
   box(0,.863,.261*side,1.614,.02,.092,brass,'brass')
   box(0,.803,.291*side,1.556,.006,.014,gold,'brass')
 }
 // A freestanding cross and four scallops in the rear guard.
 box(0,1.175,-.314,.034,.736,.037,brass,'brass')
 box(0,1.393,-.314,.25,.033,.042,brass,'brass')
 for(let [x,y] of [[0,1.539],[-.123,1.393],[.123,1.393],[0,1.393]]){
   orb(x,y,-.313,.026,.026,.027,gold,'brass')
   orb(x,y,-.285,.012,.012,.009,0x8c1717,'ruby')
 }
 ring(0,1.393,-.321,.075,.0062,brass,'brass',34,5,0)
 for(let side of [-1,1]){
   for(let j=0;j<2;j++){
     const cx=(.204+.378*j)*side
     const wire=Array.from({length:23},(_,i)=>[cx+.182*Math.cos(i*Math.PI/22),1.176+(j?.089:.143)*Math.sin(i*Math.PI/22),-.301])
     sweep(wire,.0071,aged,'brass')
     for(let s of [-1,1]){
       const scroll=Array.from({length:34},(_,i)=>{
         const w=i/33,R=.005+.051*w
         return [cx+s*(.06+Math.cos(tau*w*1.4)*R),1.209+R*Math.sin(tau*w*1.4),-.308]
       })
       sweep(scroll,.004,brass,'brass',6,45)
     }
   }
   cast(side*.757,.853,-.289,[[.022,0],[.016,.348],[.031,.36],[.016,.374],[.003,.376]],aged,'brass')
   orb(side*.757,1.261,-.289,.031,.046,.031,brass,'brass')
 }
 const fire=([x,y,z],j,k)=>{
    const off=.008+r()*.018
    cast(x,y,z,[[.004,-.004],[.008,.002],[.007,.013],[.005,.023],[.002,.031+off*.37],[0,.032+off*.5]],
        (p,i)=>new T.Color(p.getY(i)<y?0xff872a:p.getY(i)<y+.018?0xfff8c9:0xffb02e),'flame',9)
    const size=.133+r()*.061
    panel(x,y+.017,z+.011,size*1.2,size*1.28,0xffebd4,'glow',-.17,.24)
    panel(x,y-.009,z,size*1.78,size*.98,0xd57e49,'glow',-Math.PI/2)
 }
 for(let k=0;k<4;k++){
   const y=.884+.091*k,z=.207-.142*k
   box(0,y-.039,z,1.521,.071,.151,iron)
   box(0,y-.004,z,1.54,.01,.147,aged,'brass')
   for(let side of [-1,1])box(side*.763,(y+.827)/2,z,.043,y-.8,.138,0x5b4436,'brass')
   box(0,y+.006,z+.069,1.564,.022,.008,brass,'brass')
   for(let j=-5;j<=5;j++){
      let x=j*.135+(r()-.5)*.006
      const h=1+r()*.19,active=r()>.31
      panel(x,y+.002,z,.162,.157,0x100701,'shade',-Math.PI/2)
      cast(x,y,z,[[.027,0],[.046,.002],[.05,.01],[.05,.018],[.041,.021],[.039,.014],[.038,.01]],copper,'brass',18)
      if(r()<.065)continue
      const yt=y+.087*h
      const shade=new T.Color([0x931327,0xb3161b,0x991c1e,0x881729,0xa5261a][Math.floor(r()*5)])
      const lit=shade.clone().lerp(new T.Color(0xff530e),.76)
      cast(x,y,z,[[.028,.01],[.036,.014],[.036,.021],[.039,.04],[.042,.061],[.044,.076*h],[.045,.086*h],[.042,.09*h],[.039,.088*h],[.038,.066]],
        (p,i)=>{
           const v=(p.getY(i)-y)/(.087*h)
           return active?shade.clone().lerp(lit,T.MathUtils.smoothstep(v,.42,1.0)*.84):shade.clone().multiplyScalar(.42+.41*v)
        },'ruby',18)
      ring(x,yt-.006,z,.0443,.00125,active?0xffae58:0x762e25,'ruby',18,4)
      const wax=yt-.013-r()*.015
      cast(x,wax,z,[[.037,-.03],[.038,.001],[.036,.003],[.023,.002],[.013,0],[0,-.001]],active?0xffd390:0xb3a092,'ruby',16)
      rod([x,wax,z],[x+.003,wax+.023,z],.0016,.0011,0x33231b,'base',5)
      if(active)fire([x+.003,wax+.018,z],j,k)
   }
 }
 finish()
}
export function votives(scene){
 const group=new T.Group(),clock={value:0}
 group.name='Velas votivas'
 group.rotation.y=-Math.PI/2
 group.position.set(18.91,0,-16.5)
 scene.add(group)
 return p=>{
   group.visible=!!p.inspection&&!p.exterior&&(p.walk ? p.x> -3&&Math.abs(p.d-16.5)<19 : p.x>5&&Math.abs(p.d-16.5)<11)
   if(group.visible&&!group.children.length)offering(group,clock)
   clock.value=p.t
 }
}
