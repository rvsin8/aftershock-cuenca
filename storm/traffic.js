import * as T from 'three'

// The five vehicles are built at street scale, facing local +Z. A single
// surface batch per vehicle keeps their tiny pieces off the render queue.
const lampCode = `
 uniform float pulse;
 uniform float strength;
 varying vec3 tint;
 varying float channel;
 float beacon(){
   float value = channel>2.5 ? 1.-pulse : channel>1.5 ? pulse : 1.;
   return strength*(.025+.975*value);
 }
`
function coat(controls){
 return new T.ShaderMaterial({
   side:T.DoubleSide, fog:true,
   uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...controls},
   vertexShader:`
     #include <fog_pars_vertex>
     attribute vec4 paint;
     varying vec3 tint,p;
     varying float channel;
     void main(){
       vec4 mvPosition=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*mvPosition;
       p=(modelMatrix*vec4(position,1.)).xyz;
       tint=paint.rgb;
       channel=paint.a;
       #include <fog_vertex>
     }`,
   fragmentShader:lampCode+`
     #include <fog_pars_fragment>
     varying vec3 p;
     float falloff(vec3 center){
       vec3 d=center-p;
       return 1./(1.+dot(d,d)*.09);
     }
     void main(){
       vec3 v=normalize(cameraPosition-p);
       vec3 n=normalize(cross(dFdx(p),dFdy(p)));
       if(dot(n,v)<0.) n=-n;
       vec3 r=reflect(-v,n);
       float edge=pow(max(0.,1.-abs(dot(v,n))),3.);
       // Soften the handover at the far end of the block without
       // sorting transparent bodywork or writing invisible depth.
       if(strength<.999 && strength<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))))) discard;
       float street=.5+.5*sin(p.z*.53-1.2+p.x*.09);
       float shine=.5+.5*sin(r.z*8.+p.z*.54);
       vec3 amber=vec3(1.3,.54,.13);
       vec3 blue=vec3(.04,.53,1.);
       vec3 spill=amber*(.04+.49*street)
          +blue*falloff(vec3(6.7,5.,-6.))
          +vec3(.97,.05,.18)*falloff(vec3(6.7,4.,-11.));
       vec3 hemi=vec3(.17,.32,.53)*(.65+.45*n.y);
       vec3 rgb=tint*(hemi+spill)*smoothstep(.025,.58,p.y);
       float gloss=channel< -1.5?.025:channel< -.5?.37:.097;
       rgb+=gloss*(.45+edge*2.)*(hemi*max(r.y,0.)
          +spill*(.4+2.1*pow(shine,8.)))*smoothstep(.2,.86,p.y);
       if(channel>.5)rgb=tint*beacon()*6.;
       gl_FragColor=vec4(rgb,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       #include <fog_fragment>
     }`
 })
}

// Billboard lamp halos are in the same batch as the small additive pools
// projected along the road. They don't require light slots or shadow maps.
function glow(controls){
 return new T.ShaderMaterial({
   uniforms:controls, transparent:true, depthWrite:false,
   side:T.DoubleSide,forceSinglePass:true, blending:T.AdditiveBlending,
   vertexShader:`
     attribute vec4 paint;
     attribute vec4 corner;
     varying vec3 tint;
     varying vec2 point;
     varying float channel,flatRoad,depth;
     void main(){
       tint=paint.rgb; channel=paint.a;
       point=corner.xy;
       flatRoad=step(0.,corner.w);
       vec3 pos=position;
       if(flatRoad>.5)pos.xz+=point*corner.zw;
       vec4 eye=modelViewMatrix*vec4(pos,1.);
       if(flatRoad<.5){eye.xy+=point*corner.z;eye.z+=.095;}
       depth=-eye.z;
       gl_Position=projectionMatrix*eye;
     }`,
   fragmentShader:lampCode+`
     varying vec2 point;
     varying float flatRoad,depth;
     void main(){
        float r2=dot(point,point);
        if(r2>=1.) discard;
        float a=flatRoad>.5 ? .37*exp(-4.*r2):
          .26*exp(-5.*r2)+.62*exp(-47.*r2)+.19*exp(-880.*point.y*point.y-5.*r2);
        gl_FragColor=vec4(tint,a*beacon()*exp(-.00017*depth*depth));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
     }`
 })
}
function vehicle(kind,paint,length,lane,offset,speed){
 const taxi=kind==='taxi', ambulance=kind==='ambulance', compact=kind==='hatch'
 const controls={strength:{value:1},pulse:{value:0}}
 const shell=new T.Group()
 shell.name='Cuenca • '+kind
 const sign=Math.sign(speed)
 shell.rotation.y=sign>0?0:Math.PI
 const vertices=[],surface=[],lightV=[],lightC=[],corners=[]
 const c=new T.Color()
 function face(a,b,d,e,col,mode=0){
   c.setHex(col)
   for(const p of [a,b,d,a,d,e]){
     vertices.push(...p)
     surface.push(c.r,c.g,c.b,mode)
   }
 }
 function aura(x,y,z,r,col,mode=1,depth=-1){
   c.setHex(col)
   for(const s of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
     lightV.push(x,y,z); lightC.push(c.r,c.g,c.b,mode)
     corners.push(...s,r,depth)
   }
 }
 // Each horizontal section [height, half-width, rear, nose, bevel] may
 // vary independently to shape the bonnet, windscreen and boot.
 function ring([y,w,a,b,k]){
   return [[-w+k,y,a],[w-k,y,a],[w,y,a+k],[w,y,b-k],
           [w-k,y,b],[-w+k,y,b],[-w,y,b-k],[-w,y,a+k]]
 }
 function loft(col,mode,...sections){
   let prev
   for(const section of sections){
     const row=ring(section)
     if(prev)for(let i=0;i<8;i++)face(prev[i],prev[(i+1)%8],row[(i+1)%8],row[i],col,mode)
     prev=row
   }
   const center=[0,prev[0][1],(prev[0][2]+prev[4][2])*.5]
   for(let i=0;i<8;i++)face(prev[i],prev[(i+1)%8],prev[(i+1)%8],center,col,mode)
 }
 const dark=0x091322,rubber=0x171b24,steel=0x93a1ac,red=0xff1505,
       lamp=0xffda97, cold=0x237aff
 function box(x,y,z,w,h,d,color,mode=0){
   const a=x-w*.5,b=x+w*.5,f=z+d*.5,g=z-d*.5,u=y+h*.5,l=y-h*.5
   face([a,l,f],[b,l,f],[b,u,f],[a,u,f],color,mode)
   face([a,l,g],[b,l,g],[b,u,g],[a,u,g],color,mode)
   face([a,u,f],[b,u,f],[b,u,g],[a,u,g],color,mode)
   for(const i of [a,b])face([i,l,g],[i,l,f],[i,u,f],[i,u,g],color,mode)
 }
 const w=ambulance?.994:.849, z=length*.5, h=ambulance?1.046:.877
 loft(paint,0,[.18,w-.114,-z+.1,z-.1,.14],[.36,w-.011,-z,z,.16],
    [h-.22,w,-z+.025,z-.025,.14],[h,w-.044,-z+.09,z-.13,.226],
    [h+.022,w-.136,-z+.202,z-.23,.207])
 box(0,.39,z-.005,1.12,.21,.03,dark,-2)
 box(0,.28,-z+.012,1.35,.091,.046,rubber,-2)
 box(0,h-.258,z-.013,.846,.15,.03,dark,-2)
 box(0,h-.244,z+.01,.767,.02,.025,steel)
 for(const s of [-1,1])box(0,.443,s*z,.35,.127,.042,taxi?0xff8730:0xdbdfc8)
 const rear=-z+(compact?.192:.49)
 const high=compact?1.54:1.418
 if(!ambulance){
   loft(dark,-1,[h+.018,w-.119,rear,z-.926,.172],
     [high-.086,w-.219,rear+(compact?.2:.65),.409,.157])
   loft(paint,0,[high-.089,w-.208,rear+(compact?.19:.64),.425,.156],
     [high-.024,w-.232,rear+(compact?.235:.703),.368,.158],
     [high,w-.37,rear+(compact?.33:.792),.247,.106])
   if(taxi){
     box(0,1.455,-.13,.528,.068,.196,dark)
     box(0,1.517,-.13,.48,.095,.145,0xffb021,1)
     for(let i=-2;i<=2;i++)box(i*.058,1.514,-.13,.019,.064,.155,dark)
   }
 }else{
   loft(dark,-1,[1.04,.866,.14,z-.85,.13],[2.05,.786,.14,z-1.3,.16])
   loft(paint,0,[2.04,.80,.10,z-1.29,.15],[2.132,.724,.03,z-1.42,.142])
   loft(paint,0,[.84,w,-z,.24,.04],[2.405,w,-z,.24,.04],
     [2.5,w-.089,-z+.074,.175,.058])
   box(0,1.163,-z/2+.12,w*2+.006,.221,z+.256,0xec1f27)
   box(0,2.538,-.957,.863,.125,1.077,steel)
   for(let i=0;i<6;i++)box(0,2.61,-1.35+i*.092,.627,.021,.037,dark)
   box(0,2.557,.015,1.5,.166,.239,rubber)
   aura(0,.027,0,1.53,red,2,2.8)
   aura(0,.028,0,1.53,cold,3,2.8)
 }
 for(const s of [-1,1]){
   box(s*(w+.027),h+.097,z-.945,.197,.124,.159,paint)
   if(ambulance){
     const beam=s<0?red:cold, ch=s<0?2:3
     box(s*.43,2.607,.016,.582,.145,.25,beam,ch)
     aura(s*.469,2.649,.155,2.82,beam,ch)
     box(s*.422,2.26,.249,.289,.087,.04,beam,ch)
     for(const i of [-1,1])box(s*(w+.012),1.785,-1.02,i>0?.018:.019,
        i>0?.537:.153,i>0?.153:.537,0xc5262a)
     box(s*.487,1.757,-z,.736,.651,.026,dark,-1)
   }else{
     // B pillars, waist strips and chrome handles.
     const x=s*(w-.116),b=s*(w-.216)
     face([x,h+.018,-.25],[x,h+.018,-.146],[b,high-.085,-.146],[b,high-.085,-.25],rubber,-2)
     box(s*(w-.103),h+.025,-.119,.04,.022,2.492,steel)
     for(const d of [-1.02,.015])box(s*(w-.025),h-.09,d,.043,.027,.148,steel)
     if(taxi)for(let i=0;i<11;i++)box(s*(w-.002),.605,-.927+i*.183,.015,.083,.081,rubber,-2)
   }
   box(s*(w-.259),h-.234,z-.029,.371,.132,.074,lamp,1)
   box(s*(w-.241),h-.17,-z+.055,.345,.145,.054,red,1)
   box(s*(w-.09),h-.19,-z+.121,.076,.161,.106,red,1)
   aura(s*(w-.259),h-.234,z+.026,1.273,lamp)
   aura(s*(w-.241),h-.17,-z-.023,.849,red)
   aura(s*(w-.259),.019,z+1.475,1.039,lamp,1,3.4)
   aura(s*(w-.241),.02,-z-.35,.69,red,1,1.25)
   for(const axle of [-z+.763,z-.795]){
     const radius=ambulance?.385:.321
     const at=(i,x,r)=>[s*(w+x),radius*(1+r*Math.cos(i*Math.PI/8)),axle+radius*r*Math.sin(i*Math.PI/8)]
     for(let i=0;i<16;i++){
       face(at(i,-.173,1),at(i,.018,1),at(i+1,.018,1),at(i+1,-.173,1),rubber,-2)
       face(at(i,.018,1),at(i,.045,.61),at(i+1,.045,.61),at(i+1,.018,1),rubber,-2)
       face(at(i,.045,.61),at(i,.047,0),at(i,.047,0),at(i+1,.045,.61),i%2?steel:0x445260)
     }
   }
 }
 function mesh(pos,colors,mat,corner){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('paint',new T.Float32BufferAttribute(colors,4))
   if(corner)geo.setAttribute('corner',new T.Float32BufferAttribute(corner,4))
   shell.add(new T.Mesh(geo,mat))
 }
 mesh(vertices,surface,coat(controls))
 mesh(lightV,lightC,glow(controls),corners)
 // The soft occlusion limits the pool of the headlights to the open
 // part of the pavement and seats the tires in the wet reflections.
 const shadow=new T.Mesh(
  new T.PlaneGeometry(3.1,length+1.45).rotateX(-Math.PI/2),
  new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:controls,
   vertexShader:`
    varying vec2 point;
    void main(){
     point=2.*uv-1.;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 point;
    uniform float strength;
    void main(){
     vec2 p=point*point;
     gl_FragColor=vec4(0.,0.,0.,strength*.87*exp(-3.2*dot(p,p)));
    }`
  })
 )
 shadow.renderOrder=-1
 shell.add(shadow)
 shell.position.x=lane
 return {
   shell,
   update(t){
     const d=((offset+t*speed+62)%68+68)%68-62
     shell.position.z=d
     shell.position.y=.006+.006*Math.sin(2.43*d)
     controls.strength.value=T.MathUtils.smoothstep(d,-62,-55)*(1-T.MathUtils.smoothstep(d,1,6))
     if(ambulance)controls.pulse.value=.5+.5*Math.tanh(2.65*Math.sin(5.16*t))
   }
 }
}
export function traffic(scene){
 const vehicles=[
   vehicle('taxi',0xffb607,4.28,.6,-18,3.27),
   vehicle('ambulance',0xf7f6eb,5.6,.6,-39,3.27),
   vehicle('hatch',0x77828a,3.86,.6,-59,3.27),
   vehicle('sedan',0x1e3c5a,4.51,3.8,-26,-3.68),
   vehicle('taxi',0xffbf0a,4.29,3.8,3,-3.68)
 ]
 const fleet=new T.Group()
 fleet.name='Centro histórico · Tráfico'
 scene.add(fleet)
 vehicles.forEach(v=>fleet.add(v.shell))
 function update(t){for(const v of vehicles)v.update(t)}
 update(0)
 return update
}
