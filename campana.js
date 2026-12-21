import * as T from 'three'
import {sculpt,tau} from './closeup.js'

// The street bell in El Sagrario is just over 1.2 m across. Close to
// the opening we fit a second turned casting over the distant mesh. The
// designs are original and make no claim to reproduce historic lettering.
function patina(){
  let seed=5613
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>4)/268435456
  const sheet=(w,h)=>{
    const c=document.createElement('canvas')
    c.width=w;c.height=h;return c.getContext('2d')
  }
  const W=2048,H=768,p=sheet(W,H),relief=sheet(W,H)
  p.fillStyle='#847249';p.fillRect(0,0,W,H)
  // Medium scale smudges of copper carbonate, followed by dark pitting,
  // casting marks, rain streaks and the brighter lip where the bronze wears.
  for(const [resolution,stretch,opacity] of [[24,1,.61],[43,1,.39],[91,1,.23],[266,.28,.2],[303,1,.23],[792,.73,.24],[2048,1,.31]]){
    const height=Math.ceil(resolution*H/W*stretch),grain=sheet(resolution,height)
    const im=grain.getImageData(0,0,resolution,height)
    for(let k=0;k<im.data.length;k+=4){
       const verdigris=rand()<.42,light=rand()*.96+.33
       im.data[k]=(verdigris?43:148)*light
       im.data[k+1]=(verdigris?122:104)*light
       im.data[k+2]=(verdigris?103:61)*light
       im.data[k+3]=255
    }
    grain.putImageData(im,0,0)
    p.globalAlpha=opacity;p.drawImage(grain.canvas,0,0,W,H)
  }
  p.globalAlpha=1
  for(let k=0;k<2300;k++){
     const x=rand()*W,y=(.16+.77*rand())*H,l=rand()**4*181
     p.fillStyle=rand()<.68?'#2c17120f':'#8ac1a41f'
     p.fillRect(x,y,.55+2*rand(),l)
  }
  const grad=p.createLinearGradient(0,0,0,H)
  for(const [f,c] of [[0,'#201308dd'],[.13,'#23181198'],[.31,'#38271518'],[.6,'#09614e22'],[.8,'#577f6b27'],[.85,'#d88b2c16'],[.89,'#57351e61'],[.947,'#cb864342'],[.97,'#c7965455'],[1,'#161508e9']])grad.addColorStop(f,c)
  p.fillStyle=grad;p.fillRect(0,0,W,H)
  // Relief and pigment share the same stencil. The mirrored foliage at
  // either end of the name is drawn as two ranks of almond-shaped leaves.
  function decoration(c,col){
    c.save();c.fillStyle=c.strokeStyle=col;c.textAlign='center';c.lineWidth=3
    for(const y of [179,185,244,249,557,562,611,617,651,659,696,708]){
      c.fillRect(0,y,W,2.5)
    }
    function type(s,x,y,size,advance){
      c.font='bold '+size+'px Georgia,serif'
      for(let j=0;j<s.length;j++)c.fillText(s[j],x+(j-(s.length-1)*.5)*advance,y)
    }
    type('EL SAGRARIO',1024,232,39,30)
    type('CUENCA',1024,600,38,35)
    for(let dir of [-1,1]){
      for(let start=0;start<2;start++){
         c.save()
         c.translate(1024+dir*(start?131:207),start?586:215);c.scale(dir,1)
         for(let j=0;j<(start?33:30);j++){
            const x=j*26,d=j%2?1:-1
            c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+4,d*21,x+18,d*19,x+23,d*20)
            c.quadraticCurveTo(x+19,0,x,0);c.fill()
            c.fillRect(x,0,26,2)
         }
         c.restore()
      }
    }
    for(let j=0;j<128;j++){
      c.save();c.translate(j*16,637);c.rotate(Math.PI/4)
      c.fillRect(-3.5,-3.5,7,7);c.restore()
    }
    for(let j=0;j<64;j++){
      const x=j*32;c.beginPath()
      c.arc(x,658,15,0,Math.PI);c.stroke()
      c.beginPath();c.arc(x,680,3.6,0,tau);c.fill()
    }
    // A starburst, anchored into a circlet of forty-eight punched marks.
    c.translate(1024,406)
    for(let j=0;j<48;j++){
      c.rotate(tau/48)
      c.beginPath();c.arc(0,-135,2.1,0,tau);c.fill()
      if(Math.abs(Math.cos(j*tau/48))<.14||Math.abs(Math.sin(j*tau/48))<.13)continue
      c.beginPath();c.moveTo(-2,-44);c.lineTo(0,j%2?-94:-116);c.lineTo(2,-44);c.fill()
    }
    for(const r of [41,126,131]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
    c.restore()
  }
  p.save();p.translate(2,3);decoration(p,'#2b1d10');p.restore()
  decoration(p,'#efc177')
  relief.fillStyle='#505050';relief.fillRect(0,0,W,H)
  decoration(relief,'white')
  const tex=new T.CanvasTexture(p.canvas),bump=new T.CanvasTexture(relief.canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=bump.anisotropy=4
  const bronze=new T.MeshPhongMaterial({map:tex,bumpMap:bump,bumpScale:.0017,specular:0x908870,shininess:21})
  bronze.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 v=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
      float a=atan(r.x,r.z);
      float edge=pow(1.-clamp(dot(v,normal),0.,1.),2.);
      float band=1.-smoothstep(.33,.63,abs(sin(a*2.)));
      float area=band*smoothstep(-.56,-.27,r.y)*(1.-smoothstep(.22,.48,r.y));
      vec3 stone=vec3(.58,.39,.23);
      vec3 sky=mix(vec3(.54,.58,.67),vec3(.27,.44,.74),smoothstep(.02,.31,r.y));
      vec3 env=mix(stone,sky,smoothstep(-.3,.2,r.y));
      vec3 bounce=diffuseColor.rgb*(.34+edge)*(.33+area*1.8)*env;
      outgoingLight=outgoingLight*.93+bounce+.096*area*edge*env;
      #include <opaque_fragment>`)
  }
  return bronze
}
function bell(group){
   const finishMetal=new T.MeshPhongMaterial({vertexColors:true,specular:0xe2bc80,shininess:33})
   const wood=new T.MeshLambertMaterial({vertexColors:true})
   const iron=new T.MeshPhongMaterial({vertexColors:true,specular:0x52605c,shininess:19})
   const {rod,cast,ring,orb,sweep,box,finish}=sculpt(group,{base:wood,bronze:finishMetal,iron})
   const brown=0x5f4229,oak=0x7b5338,copper=0x997143,ironBlack=0x3d3830,gilt=0xe8b469
   const profile=[[.47,.003],[.574,.004],[.611,.028],[.623,.049],[.623,.093],[.618,.118],[.6,.132],[.572,.151],[.526,.19],[.502,.22],[.459,.316],[.432,.413],[.414,.516],[.409,.579],[.407,.644],[.424,.668],[.425,.694],[.406,.724],[.395,.79],[.384,.827],[.353,.897],[.309,.927],[.197,.962],[.165,1.002],[.14,1.012]]
   const n=128
   const castBell=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)
   castBell.rotateY(Math.PI)
   for(let i=0;i<castBell.attributes.uv.count;i++)castBell.attributes.uv.setY(i,profile[i%profile.length][1])
   const brass=new T.Mesh(castBell,patina())
   brass.name='El Sagrario · bronce labrado'
   group.add(brass)
   // The smaller pair is set back inside the wall. Deep eaves obstruct
   // the sun on their inner faces. They share the larger bell's mould.
   const back=brass.material.clone()
   back.color.set(0x92886f)
   back.specular.set(0x3c342c)
   for(let i of [-1,0,1]){
      const rear=new T.Mesh(castBell,back)
      const inside=i!==0
      const x=i*1.647,z=inside?-1.687:-3.374
      rear.position.set(x,inside?.18:0,z)
      if(inside)rear.scale.set(.735,.845,.735)
      rear.rotation.y=i*Math.PI/2
      group.add(rear)
      const v=inside?.736:1
      for(let [y,r] of [[.042,.619],[.096,.617],[.672,.428],[.828,.387]])
        ring(x,rear.position.y+rear.scale.y*y,z,v*r,.0088,0x654a27,'bronze',64,6)
      const lineY=rear.position.y-.2
      ring(x,lineY-.024,z,.031,.009,ironBlack,'iron',20,5,0)
      sweep([[x,lineY-.047,z],[.97*x,lineY-.55,z+(inside?.015:.12)],[.78*x,-1.9,z+(inside?.065:.394)]],.011,0x8a7147,undefined,8,8)
   }
   // A pierced iron end cap protects the timber projecting into the beam.
   box(0,1.087,.207,.24,.218,.17,0x463224)
   box(0,1.087,.288,.253,.232,.032,ironBlack,'iron')
   box(0,1.087,.308,.217,.192,.012,0x5c5140,'iron')
   for(const x of [-.094,.094])for(const y of [1.008,1.166]){
      rod([x,y,.307],[x,y,.326],.013,.013,copper,'bronze',7)
   }
   ring(0,1.087,.32,.065,.008,ironBlack,'iron',24,6,0)
   ring(0,1.087,.32,.051,.003,gilt,'bronze',24,5,0)
   rod([0,1.087,.314],[0,1.087,.342],.026,.022,copper,'bronze',8)
   for(let i=0;i<8;i++){
     const x=.041*Math.sin(i*.785398),y=1.087+.041*Math.cos(i*.785398)
     orb(x,y,.315,.004,.004,.003,gilt,'bronze',6)
   }
   for(const [r,h,radius] of [[.612,.033,.01],[.62,.084,.007],[.606,.132,.009],[.493,.246,.008],[.405,.656,.009],[.423,.69,.008],[.4,.746,.009],[.388,.824,.007],[.353,.88,.008]]){
     ring(0,h,0,r,radius,copper,'bronze',96,6)
   }
   // Radius at the surface permits small ornaments to follow the flare.
   const radius=y=>{
      const j=profile.findIndex(a=>a[1]>=y),[r0,y0]=profile[j-1],[r1,y1]=profile[j]
      return r0+(r1-r0)*(y-y0)/(y1-y0)
   }
   const at=(theta,y,depth)=>{
     const r=radius(y)+depth
     return [Math.sin(theta)*r,y,Math.cos(theta)*r]
   }
   // Two intersecting mouldings, trefoil finials and a cast sun in the middle.
   const ends=[[0,.613],[0,.334],[.204,.495],[-.204,.495]]
   for(let k=0;k<2;k++){
     const v=ends[2*k],w=ends[2*k+1]
     const coords=Array.from({length:16},(_,j)=>[v[0]+(w[0]-v[0])*j/15,v[1]+(w[1]-v[1])*j/15])
     sweep(coords.map(([a,y])=>at(a,y,.001)),.016,copper,'bronze',10,16)
     sweep(coords.map(([a,y])=>at(a,y,.015)),.0056,gilt,'bronze',8,16)
     for(let s of [-1,1])sweep(coords.map(([a,y])=>at(a+s*(1-k)*.026,y+s*k*.012,.01)),.0024,gilt,'bronze',6,16)
   }
   for(let [a,y] of ends){
      for(let k=-1;k<=1;k++){
        let A=a+(a?Math.sign(a)*.04*(1-Math.abs(k)):k*.037),Y=y+(a?k*.016:(y>.5?.018:-.018)*(1-Math.abs(k)))
        orb(...at(A,Y,.012),.012,.013,.011,gilt,'bronze')
      }
   }
   orb(...at(0,.495,.021),.023,.024,.018,gilt,'bronze',16)
   for(let sign of [-1,1]){
     // The shoulder has cast handles terminating against the timber yoke.
     sweep([[sign*.281,.927,0],[sign*.279,.976,0],[sign*.221,1.035,0],[sign*.174,.974,0]],.032,copper,'bronze',10,18)
     for(let i=0;i<11;i++){
       const a=sign*(i*.141+.34)
       orb(...at(a,.278,.002),.009,.009,.009,gilt,'bronze',8)
     }
   }
   // The keyed beam is framed by timber cheeks and through-bolted iron
   // straps. Model a line of wood grain on each side and separate washers.
   box(0,1.092,0,1.46,.2,.241,brown)
   box(0,1.215,0,1.28,.086,.218,oak)
   box(0,1.317,0,.918,.119,.2,brown)
   box(0,1.393,0,.75,.041,.234,oak)
   for(let side of [-1,1]){
      for(let j=0;j<30;j++){
        const t=j*.034
        const x=.43*Math.sin(617*t+.8),width=.168+.217*(Math.sin(t*61)+1)*.46
        box(x,1.008+.174*t,side*.121,width,.0018,.001,j%4===0?0x3e281a:oak)
      }
      rod([side*.656,1.09,0],[side*1.12,1.09,0],.039,.041,ironBlack,'iron',12)
      box(side*.759,1.073,0,.107,.201,.205,ironBlack,'iron')
      for(let x of [-.56,-.298,-.1,0,.1,.298,.56]){
        const h=Math.abs(x)>.5?.317:.48
        const bottom=Math.abs(x)>.27?.97:.922
        box(x,bottom+h/2,side*.126,.044,h,.028,ironBlack,'iron')
        box(x,bottom+h,0,.054,.02,.307,ironBlack,'iron')
        for(let y of [1.042,1.136,1.219]){
           rod([x,y,.137*side],[x,y,.145*side],.023,.024,copper,'bronze',14)
           rod([x,y,.144*side],[x,y,.162*side],.016,.016,ironBlack,'iron',6)
        }
      }
   }
   cast(0,0,0,[[0,-.24],[.047,-.24],[.069,-.221],[.079,-.176],[.081,-.113],[.072,-.084],[.046,-.063],[.042,.047]],ironBlack,'iron',24)
   ring(0,-.259,.002,.04,.013,ironBlack,'iron',24,7,0)
   // Twisted lanyard and a short series of tightly bound turns at its eye.
   const line=s=>[-.41*s*s,-.285-1.91*s,.009+.36*s]
   for(let k=0;k<3;k++){
     const strand=Array.from({length:190},(_,j)=>{
       const [x,y,z]=line(j/189),a=tau*(k/3+j/5)
       return [x+.007*Math.cos(a),y,z+.007*Math.sin(a)]
     })
     sweep(strand,.0078,[0xa8885b,0xd9b477,0xb89660][k],undefined,5,280)
   }
   sweep([[-.012,-.431,.03],[-.018,-.315,.01],[0,-.276,-.021],[.016,-.31,.015],[.015,-.431,.035]],.012,0xb18a5c,undefined,6,21)
   for(let j=0;j<9;j++)ring(0,-.369-.009*j,.027+j*.0018,.022,.0053,0xd9b477,undefined,15,5)
   // Each wall sconce has its own corbel under the axle. End-grain checks,
   // joinery and angled braces are visible from the walkway.
   for(const dir of [-1,1]){
      const x=.748*dir
      box(x,.953,0,.14,.088,.32,oak)
      box(x,.78,-.13,.126,.304,.09,brown)
      box(x,.837,.034,.116,.256,.067,brown,'base',Math.PI*.26)
      for(let y of [.814,.956])rod([x,y,.065],[x,y,.183],.014,.017,ironBlack,'iron',6)
      for(let y of [.917,1.185])box(x,y,.011,.123,.027,.32,ironBlack,'iron')
      for(let side of [-1,1]){
        box(x,.999,side*.153,.114,.12,.028,0x473423)
        for(let y of [.974,1.031])rod([x,y,side*.16],[x,y,side*.18],.015,.016,copper,'bronze',7)
      }
      box(dir*.911,1.399,-1.698,.108,.125,3.05,0x432e21)
      for(let side of [-1,1]){
        rod([dir*.9,1.34,-1.687+side*.97],[dir*1.47,.623,-1.687+side*1.55],.084,.099,0x422c1b,undefined,6)
      }
   }
   finish()
}
export function campana(scene){
   let group
   return p=>{
      const visible=!!p.inspection&&p.exterior&&Math.abs(p.x-4.22)<5&&Math.abs(p.d-171.389)<8&&p.y>12
      if(!group&&visible){
         group=new T.Group()
         group.name='Campanario · El Sagrario'
         group.position.set(4.22,16.738,-171.389)
         bell(group)
         scene.add(group)
      }
      if(group)group.visible=!!visible
   }
}
