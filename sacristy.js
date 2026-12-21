import * as T from 'three'
import {sculpt,shadowStamp,burnished,tau} from './closeup.js'

const pi=Math.PI
// A repeating brocade on the front of the altar, plus a smaller, square
// linen corporal on the table. Draw stitches after the motifs so that the
// goldwork and the raw cotton share a single warp and weft.
function cloth(square){
  const c=document.createElement('canvas')
  const W=c.width=1024,H=c.height=square?1024:512
  const p=c.getContext('2d')
  let seed=490
  const rand=()=>((seed=seed*48271%2147483647)/2147483647)
  const shade=p.createLinearGradient(0,0,0,H)
  for(let [s,col] of [[0,'#fcfaf4'],[.16,'#eee8db'],[.84,'#fffbf5'],[1,'#d7ccac']])shade.addColorStop(s,col)
  p.fillStyle=shade;p.fillRect(0,0,W,H)
  function line(x0,y0,x1,y1,w,co){
    p.beginPath();p.moveTo(x0,y0);p.lineTo(x1,y1);p.lineWidth=w;p.strokeStyle=co;p.stroke()
  }
  const ochre='#ac7529',gold='#ddb260',deep='#703823'
  function rose(x,y,r){
    p.save()
    p.translate(x,y);p.scale(r/100,r/100)
    p.strokeStyle=ochre;p.lineWidth=3
    for(let i=0;i<8;i++){
      p.rotate(pi/4)
      p.fillStyle=i%2?deep:ochre
      p.beginPath();p.moveTo(0,-28);p.bezierCurveTo(28,-48,23,-74,0,-94)
      p.bezierCurveTo(-23,-74,-28,-48,0,-28);p.fill()
      p.fillStyle='#f5d37c';p.beginPath();p.moveTo(0,-34);p.quadraticCurveTo(18,-55,0,-83);p.quadraticCurveTo(-18,-55,0,-34);p.fill()
      line(0,-28,0,-67,2,ochre)
    }
    p.fillStyle=gold;p.beginPath();p.arc(0,0,23,0,tau);p.fill();p.stroke()
    p.fillStyle=deep;p.beginPath();p.arc(0,0,12,0,tau);p.fill()
    p.restore()
  }
  if(!square){
    for(const y of [55,428]){
      for(const [delta,w,col] of [[-24,5,ochre],[-18,3,gold],[0,19,gold],[17,3,deep],[23,5,ochre]])line(0,y+delta,W,y+delta,w,col)
      for(let i=0;i<64;i++){
        let x=i*16
        line(x,y+(i%2?8:-8),x+16,y+(i%2?-8:8),3,deep)
      }
    }
    for(let j=-1;j<2;j++){
      const x=j*W+512,y=232
      rose(x,y,118)
      for(let dir of [-1,1]){
        p.save()
        p.translate(x,y);p.scale(dir,1)
        for(let s of [-1,1]){
          p.save();p.scale(1,s)
          p.beginPath();p.moveTo(8,121)
          p.bezierCurveTo(160,128,192,-74,306,13)
          p.bezierCurveTo(377,79,250,157,232,83)
          p.bezierCurveTo(219,33,287,38,273,81)
          p.strokeStyle=ochre;p.lineWidth=9;p.stroke()
          p.strokeStyle=gold;p.lineWidth=4;p.stroke()
          p.beginPath();p.moveTo(111,34);p.quadraticCurveTo(199,-16,200,-59);p.quadraticCurveTo(130,-58,111,34);p.fillStyle=gold;p.fill();p.strokeStyle=ochre;p.stroke()
          for(let k=0;k<6;k++){
            const a=(k+.17)*pi/3
            p.fillStyle=k%2?ochre:deep
            p.beginPath();p.ellipse(382+Math.sin(a)*29,91+Math.cos(a)*29,9,21,-a,0,tau);p.fill()
          }
          line(369,38,428,9,5,ochre)
          p.restore()
        }
        p.restore()
      }
      p.save();p.translate(x+512,y);p.rotate(pi/4)
      p.strokeStyle=ochre;p.lineWidth=7;p.strokeRect(-51,-51,102,102)
      p.strokeStyle=gold;p.lineWidth=6;p.strokeRect(-41,-41,82,82)
      p.restore()
      rose(x+512,y,39)
    }
  }else{
    p.strokeStyle=ochre;p.lineWidth=2
    for(const i of [18,34,39,55])p.strokeRect(i,i,W-2*i,H-2*i)
    for(let j=0;j<4;j++){
      p.save();p.translate(512,512);p.rotate(j*pi/2);p.translate(-512,-512)
      rose(112,112,54)
      for(let k=0;k<45;k++)line(38+21*k,21,46+21*k,31,2,gold)
      line(44,7,980,7,4,'#ece5da')
      p.restore()
    }
    for(let i=0;i<4;i++){
      const g=p.createLinearGradient(0,0,62,0)
      for(const [d,a] of [[0,'#b5ad9c00'],[.4,'#b09a7652'],[.58,'#fffeef95'],[1,'#fffff100']])g.addColorStop(d,a)
      p.save();p.translate(512,512);p.rotate(i*pi/2)
      p.translate(136,-512);p.fillStyle=g;p.fillRect(0,0,63,1024)
      p.restore()
    }
  }
  for(let j=0;j<W;j+=4)line(j,0,j,H,1,j%8?'#fff7df61':'#48361932')
  for(let j=0;j<H;j+=4)line(0,j,W,j,1,j%8?'#fff8e861':'#48361932')
  for(let j=0;j<19000;j++)p.fillStyle=rand()<.5?'#5635150f':'#fef2da45',p.fillRect(rand()*W,rand()*H,1+rand()*5,1)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  if(!square){tex.wrapS=T.RepeatWrapping;tex.repeat.x=8}
  return new T.MeshPhongMaterial({map:tex,bumpMap:tex,bumpScale:.00028,side:T.DoubleSide,vertexColors:true,specular:0x493215,shininess:12})
}

function mensa(root){
 const base=new T.MeshPhongMaterial({vertexColors:true,specular:0x483120,shininess:16,side:T.DoubleSide})
 const enamel=new T.MeshPhongMaterial({vertexColors:true,specular:0xffebe3,shininess:97})
 const metal=burnished()
 const finishGold=metal.onBeforeCompile
 metal.onBeforeCompile=s=>{
   finishGold(s)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // The sanctuary carpet darkens the lower half of the reflection.
      vec3 sight=normalize(vViewPosition);
      vec3 bdir=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
      vec3 carpet=vec3(.81,.59,.47);
      float rim=1.-smoothstep(.0,.1,abs(bdir.y-.14));
      outgoingLight*=mix(carpet,vec3(.90),smoothstep(-.39,.44,bdir.y))*(1.-.54*rim);
      #include <opaque_fragment>`)
 }
 const {put,cast,box,panel,sweep,rod,orb,ring,finish}=sculpt(root,{base,gold:metal,enamel,shade:shadowStamp(),linen:cloth(false),square:cloth(true)})
 const white=0xffffff,gold=0xffca62,groove=0x9d631b,shine=0xffec9b,edge=0xfde2a7,blue=0x094773
 // Local origin on the centerline of the altar. The curved face matches
 // the folds of the existing drape, including the hem at each end.
 const surface=(x,t)=>{
    const a=.5+Math.cos(x*21)*.21+.23*Math.sin(x*36.9)
    return [x+Math.sign(x)*t*.042,-.0055-.268*t*(1+.112*a),.891+a*.062*Math.sqrt(t)]
 }
 const border=new T.PlaneGeometry(4.897,.268,68,6),pt=border.attributes.position
 for(let i=0;i<pt.count;i++){
   const [x,y,z]=surface(pt.getX(i),Math.max(0,.5-pt.getY(i)/.268))
   pt.setXYZ(i,x,y,z)
 }
 border.computeVertexNormals()
 put(border,white,'linen')
 // Hand-knotted picot edging. Each loop has two anchoring stitches and
 // a tiny cream scallop where neighboring loops meet.
 for(let j=0;j<126;j++){
   const x=k=>(j+k-63)*4.897/126
   const point=(t,h)=>{let [a,b,c]=surface(x(t),1);return [a,b-h,c+.001]}
   sweep([point(0,-.008),point(.11,.01),point(.5,.022),point(.89,.01),point(1,-.008)],.0038,0xf8e5b8,undefined,4,8)
   orb(...point(.5,.025),.0049,.0064,.0055,0xfff7df,undefined,6)
 }
 // A narrow crimson trail under the embroidered corporal.
 box(.07,.001,0,.966,.002,1.757,0x82271e)
 for(let s of [-1,1]){
    for(let j of [0,.007,.014]){
       box(.07+s*(.468-j),.0025,0,.0025,.001,1.756,gold)
    }
 }
 const clothTop=new T.PlaneGeometry(.84,.84,64,64)
 clothTop.rotateX(-pi/2)
 const v=clothTop.attributes.position
 function crease(x){return .00125*Math.exp(-Math.pow((Math.abs(x)-.141)/.009,2))}
 for(let i=0;i<v.count;i++)v.setY(i,.004+crease(v.getX(i))+crease(v.getZ(i)))
 clothTop.computeVertexNormals();put(clothTop,white,'square',.07,0,.155)
 // Central chalice. Six lobes on the foot lead to a jewelled hexagonal
 // knop, spiralled flutes and a raised band of leaves around the cup.
 const x=.081,z=.28,y=.006
 const baseShape=[[0,.0001],[.069,.0001],[.072,.003],[.071,.005],[.067,.007],[.066,.013],[.069,.014],[.069,.018],[.065,.019],[.058,.022],[.051,.027],[.042,.031],[.03,.035],[.024,.04],[.022,.042],[.025,.045],[.023,.049],[.021,.05],[.019,.057],[.019,.072],[.022,.074],[.022,.078],[.017,.08],[0,.08]]
 const foot=new T.LatheGeometry(baseShape.map(([a,b])=>new T.Vector2(a,b)),96)
 const pos=foot.attributes.position
 for(let i=0;i<pos.count;i++){
   const a=Math.atan2(pos.getX(i),pos.getZ(i)),h=pos.getY(i)
   const f=1+(.072*Math.cos(a*6)-.04)*T.MathUtils.smoothstep(.046-h,0,.028)
   pos.setXYZ(i,pos.getX(i)*f,h,pos.getZ(i)*f)
 }
 foot.computeVertexNormals();put(foot,gold,'gold',x,y,z)
 function circle(r,h,w=.0019,c=shine,n=64){ring(x,y+h,z,r,w,c,'gold',n,5)}
 const at=(a,r,h)=>[x+Math.sin(a)*r,y+h,z+Math.cos(a)*r]
 const inset=(a,r,h,col,sz)=>{
    const q=new T.SphereGeometry(1,12,8).scale(sz,sz*1.16,sz*.655)
    q.rotateY(a)
    put(q,col,'enamel',...at(a,r,h))
 }
 for(let i=0;i<6;i++){
   const a=i*tau/6
   const curve=off=>[at(a+off*.1,.069,.019),at(a+off*.18,.052,.027),at(a+off*.19,.041,.032),at(a,.024,.041)]
   for(let s of [-1,1])sweep(curve(s),.0017,shine,'gold',5,9)
   orb(...at(a,.051,.027),.007,.004,.009,groove,'gold',8)
   orb(...at(a,.051,.028),.0057,.004,.007,i%2?blue:0x97191a,'enamel',9)
   const q=new T.TorusGeometry(.0082,.00187,6,16).scale(1,1.21,1).rotateY(a)
   put(q,shine,'gold',...at(a,.032,.097))
   inset(a,.032,.097,i%2?0x17427b:0x9b1720,.0069)
   for(let s of [-1,1]){
     sweep([at(a+s*.3,.027,.089),at(a+s*.42,.025,.106),at(a,.013,.119)],.0017,groove,'gold',5,8)
   }
 }
 const node=[[0,.075],[.018,.076],[.021,.082],[.03,.086],[.033,.093],[.033,.101],[.028,.108],[.021,.112],[.015,.117],[.018,.119],[.019,.124],[.015,.127],[.014,.151],[.021,.156],[.021,.162],[0,.165]]
 cast(x,y,z,node,gold,'gold',48)
 for(const h of [.052,.074,.081,.119,.127,.146,.157])circle(.0188,h)
 for(let j=0;j<14;j++){
    const a=j*tau/14
    sweep([at(a,.014,.124),at(a+.42,.015,.137),at(a+.82,.014,.153)],.0023,j%2?shine:groove,'gold',5,7)
 }
 const cup=[[0,.155],[.02,.155],[.023,.16],[.034,.166],[.045,.179],[.05,.194],[.052,.216],[.054,.254],[.057,.269],[.056,.271],[.054,.271],[.053,.269],[.05,.254],[.048,.216],[.046,.198],[.042,.183],[.036,.176],[.029,.172],[.01,.17],[0,.17]]
 const inside=new T.Color(0xa46221),outside=new T.Color(0xffd978)
 cast(x,y,z,cup,(p,j)=>j%cup.length>=13?inside:outside,'gold',112)
 circle(.0556,.27,.0018,edge,96)
 circle(.052,.216,.002,groove)
 circle(.0523,.221,.0013,edge)
 circle(.051,.202,.0014)
 for(let i=0;i<22;i++){
    const a=tau*i/22
    for(let s of [-1,1])sweep([at(a,.031,.164),at(a+s*.088,.045,.177),at(a+s*.118,.049,.186),at(a,.051,.201)],.0015,i%2?shine:groove,'gold',5,7)
    orb(...at(a,.052,.209),.0028,.003,.0028,shine,'gold',7)
    if(i%2===0)orb(...at(a,.049,.187),.003,.0041,.003,blue,'enamel',8)
 }
 // Contact shadows and long diffuse shadows are on two different scales.
 function contact(u,h,v,r){
    panel(u,h,v,r*1.71,r*1.71,0x2d1210,'shade',-pi/2)
    panel(u+r*.16,h-.0002,v+.05*r,r*2.07,r*1.02,0x43241b,'shade',-pi/2,-.35)
 }
 contact(x,.0071,z,.14)
 // A paten with a dark, burnished well and incised edge.
 const u=-.133,w=.239
 cast(u,.006,w,[[0,.002],[.06,.002],[.068,.004],[.078,.013],[.087,.016],[.087,.019],[.083,.019],[.076,.017],[.063,.006],[0,.005]],gold,'gold',72)
 ring(u,.026,w,.084,.001,shine,'gold',72)
 ring(u,.0235,w,.078,.0008,groove,'gold',72)
 contact(u,.0071,w,.166)
 // A lidded ciborium. The ridged lid ends in a cross with four lobes.
 const a=.295,b=.108
 const profile=[[0,0],[.064,0],[.067,.004],[.059,.011],[.04,.016],[.023,.02],[.019,.024],[.019,.038],[.031,.045],[.034,.051],[.028,.059],[.016,.062],[.022,.07],[.039,.077],[.063,.084],[.076,.098],[.083,.122],[.083,.146],[.086,.148],[.086,.154],[.082,.158],[.073,.165],[.066,.178],[.056,.19],[.04,.202],[.021,.21],[.01,.217],[.009,.224],[0,.224]]
 cast(a,y,b,profile,gold,'gold',72)
 for(let [h,r] of [[.006,.065],[.024,.019],[.064,.019],[.124,.083],[.146,.084],[.158,.083],[.169,.07],[.213,.014]]){
   ring(a,h+y,b,r,.0019,shine,'gold',56,5)
 }
 for(let i=0;i<20;i++){
   const q=tau*i/20
   const at=(angle,r,h)=>[a+Math.sin(angle)*r,y+h,b+Math.cos(angle)*r]
   sweep([at(q,.071,.167),at(q+.06,.06,.187),at(q+.1,.043,.201),at(q+.13,.011,.216)],.0016,shine,'gold',5,7)
   orb(...at(q,.082,.135),.004,.005,.004,i%2?groove:0x93441c,'enamel',8)
 }
 orb(a,.232,b,.009,.01,.009,shine,'gold')
 box(a,.261,b,.005,.045,.004,gold,'gold')
 box(a,.269,b,.034,.005,.004,gold,'gold')
 for(let [dx,h] of [[0,.284],[-.017,.269],[.017,.269]])orb(a+dx,h,b,.0032,.0032,.003,shine,'gold',7)
 contact(a,.0071,b,.133)
 finish()
}

export function sacristy(scene){
 let group
 return p=>{
   const visible=!!p.inspection&&!p.exterior&&(p.walk ? p.d<12&&Math.abs(p.x)<16 : p.d<4&&Math.abs(p.x)<9)
   if(visible&&!group){
     group=new T.Group()
     group.name='Catedral Nueva · mesa del altar'
     group.rotation.y=Math.PI;group.position.set(0,1.9915,10.6)
     mensa(group);scene.add(group)
   }
   if(group)group.visible=visible
 }
}
