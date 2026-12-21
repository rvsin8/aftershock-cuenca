import * as T from 'three'
import {burnished,sculpt,shadowStamp,tau} from './closeup.js'
import {tex,random} from './route.js'
import {walnut as grainMap} from './nave-detail.js'
import score from './score.json' with {type:'json'}

const {PI,sin,cos}=Math
const walnut=0x5a301f,edge=0x834a2a,black=0x2e1f1c,bronze=0x945d35,gold=0xc4914e

// The reel and the printed music share a sixteen-bar original composition.
// Pitch is indexed by staff position, starting on middle C. The single flat
// lives at the start of each staff. Durations are measured in eighth notes.
function engrave(c,x,y,rows){
 const ink='#382521'
 function stroke(w=3,co=ink){c.lineWidth=w;c.strokeStyle=co;c.stroke()}
 function line(x,y,x1,y1,t=3,col=ink){
   c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);stroke(t,col)
 }
 function dot(x,y,a,b=a,col=ink){
   c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,-.28,0,tau);c.fill()
 }
 function notes(bar,start,top,space){
   let beat=0,group=[]
   const draw=()=>{
      const low=group.reduce((a,b)=>a+b.i,0)<group.length*6
      const step=low?1:-1
      const beamed=group.length===3
      const a=group[0],b=group.at(-1)
      const delta=beamed?Math.sign(b.y-a.y)*12:0
      const y0=beamed?(low?Math.min:Math.max)(...group.map(n=>n.y))-step*57:0
      if(beamed)line(a.x+step*12,y0,b.x+step*12,y0+delta,10)
      for(const [index,n] of group.entries()){
         const h=n.y,x=n.x
         if(n.i===0||n.i>=12)line(x-25,h,x+25,h,3)
         dot(x,h,14.4,9.6)
         if(n.duration===6)dot(x,h,9.1,4.5,'#efdbb2')
         if(n.duration===3||n.duration===6)dot(x+27,h-(n.i%2===0?9:0),3.8)
         const xo=x+step*12,yo=beamed?y0+index*.5*delta:h-step*62
         line(xo,h,xo,yo,3.6)
         if(n.duration===1&&!beamed){
           c.beginPath();c.moveTo(xo,yo)
           c.bezierCurveTo(xo+4,yo+21*step,xo+39,yo+17*step,xo+17,yo+53*step)
           c.bezierCurveTo(xo+24,yo+26*step,xo+1,yo+31*step,xo,yo+19*step)
           c.fillStyle=ink;c.fill()
         }
      }
      group=[]
   }
   for(const [i,duration] of bar.line){
      group.push({x:start+(beat+.64)*space/6,y:top+100-i*10,i,duration})
      beat+=duration
      if(beat%3===0)draw()
   }
 }
 for(let k=0;k<4;k++){
   const row=rows+k*2,h=k*319+y
   const right=x+1040
   for(let i=0;i<5;i++)line(x,h+i*20,right,h+i*20,2.5)
   line(x,h,x,h+80)
   // G clef, flat sign and meter.
   c.save();c.translate(x+45,h+59);c.scale(.965,.965)
   c.beginPath();c.moveTo(5,13);c.bezierCurveTo(-24,7,-8,-18,5,-17);c.bezierCurveTo(27,-18,35,19,4,26)
   c.bezierCurveTo(-17,30,-41,4,-25,-16);c.bezierCurveTo(-4,-40,21,-58,9,-81)
   c.bezierCurveTo(-9,-69,-5,-49,-3,-40);c.lineTo(9,40);c.bezierCurveTo(11,57,-11,64,-16,49)
   stroke(6);dot(-11,46,8);c.restore()
   line(x+102,h-4,x+102,h+54,3.5)
   c.beginPath();c.moveTo(x+101,h+36);c.bezierCurveTo(x+127,h+16,x+126,h+44,x+102,h+53);stroke(5)
   const begin=x+(k?149:186)
   if(!k){c.font='bold 43px serif';c.fillStyle=ink;c.textAlign='center';c.fillText('6',x+149,h+35);c.fillText('8',x+149,h+77)}
   const step=(right-begin)/2
   line(begin+step,h,begin+step,h+80,3)
   line(right,h,right,h+80,row===14?9:3)
   if(row===14)line(right-13,h,right-13,h+80,3)
   notes(score.bars[row],begin,h,step)
   notes(score.bars[row+1],begin+step,h,step)
   c.font='italic 42px serif';c.fillStyle=ink;c.textAlign='left'
   c.fillText(['p','dolce','mf','p','mp','legato','mf','pp'][row/2],begin+25,h+178)
   c.font='italic 24px serif';c.fillText(row+1,x+3,h-44)
   if(row%4===0){
     c.beginPath();c.moveTo(begin+70,h-66);c.quadraticCurveTo(begin+step,h-110,right-34,h-65);stroke(3)
   }
   const left=begin+step+.6,dim=row%4===2
   for(let sign of [-1,1])line(left,h+159+(dim?8*sign:0),right-44,h+159+(dim?0:8*sign),2)
 }
}
function parchment(){
 return tex(3072,2048,c=>{
    const r=random(1699)
    for(let page=0;page<2;page++){
       c.save();c.translate(page*1536,0)
       const g=c.createLinearGradient(0,0,1536,0)
       const palette=[[0,'#7e5d39'],[.025,'#b48a59'],[.074,'#d0ac79'],[.23,'#f1dfb0'],[.51,'#f2deb4'],[.91,'#e8cea0'],[.984,'#dab885'],[1,'#a1784d']]
       for(const [t,col] of palette)g.addColorStop(page?t:1-t,col)
       c.fillStyle=g;c.fillRect(0,0,1536,2048)
       for(let i=0;i<8600;i++){
         const x=r()*1536,y=r()*2048
         c.fillStyle=i%2?'#33140b0b':'#fff3d510'
         c.beginPath();c.ellipse(x,y,r()*10,r()*4,r()*PI,0,tau);c.fill()
       }
       c.save();c.translate(page?77:-77,0)
       for(let [i,stroke,width] of [[0,'#82512c',4],[12,'#aa812f',6],[32,'#674226',2],[35,'#91582e',2]]){
         c.lineWidth=width;c.strokeStyle=stroke
         c.strokeRect(164+i,106+i,1208-2*i,1836-2*i)
       }
       const ink='#38231a',gilt='#a17421',blue='#2e4b5a',red='#853228'
       c.textAlign='center'
       c.fillStyle=red;c.font='bold 34px serif'
       c.fillText(page?'II    ·    R E S P U E S T A':'I    ·    P R E L U D I O',768,236)
       c.fillStyle=ink;c.font='italic bold 94px serif';c.fillText(score.title,768,354,1050)
       c.fillStyle=blue;c.font='italic 34px serif';c.fillText(page?'Con calma':'Andante',472,438)
       c.font='bold 31px serif';c.fillText('C U E N C A',1084,436)
       engrave(c,247,580,page*8)
       for(const x of [172,1364])for(const y of [110,1936]){
         c.save();c.translate(x,y);c.scale(x>720?-1:1,y>800?-1:1)
         c.beginPath();c.moveTo(0,0);c.lineTo(154,0)
         c.bezierCurveTo(89,29,30,32,0,154);c.closePath();c.fillStyle=blue;c.fill()
         for(let k=0;k<8;k++){
           c.save();c.translate(9,9);c.rotate(k*PI/4)
           c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(15,12,32,0);c.quadraticCurveTo(15,-12,0,0)
           c.fillStyle=k%2?red:gilt;c.fill();c.restore()
         }
         c.restore()
       }
       c.textAlign='center';c.font='italic 30px serif';c.fillStyle=red
       c.fillText(page?'—   43   —':'—   42   —',768,1857)
       c.restore()
       for(let i=0;i<58;i++){
         const x=r()*1536,y=r()*2048,rad=12+r()*67
         let g=c.createRadialGradient(x,y,0,x,y,rad)
         g.addColorStop(0,'#42200f11');g.addColorStop(1,'#44211200')
         c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2)
       }
       c.restore()
    }
    const pix=c.getImageData(0,0,3072,2048)
    for(let i=0;i<pix.data.length;i+=4){
       const v=r()*16-8
       for(let k=0;k<3;k++)pix.data[i+k]+=v
    }
    c.putImageData(pix,0,0)
 })
}
function scoreBook(group){
 const ink=parchment();ink.wrapS=ink.wrapT=T.ClampToEdgeWrapping;ink.anisotropy=8
 const materials={
    base:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    brass:burnished(),wood:varnish(),
    page:new T.MeshLambertMaterial({map:ink,vertexColors:true,side:T.DoubleSide})
 }
 const {put,box,ring,sweep,orb,rod,finish}=sculpt(group,materials)
 const oxblood=0x672420
 // Lacquered desk, then the leather boards and a bevel at each short end.
 box(0,-.034,0,.771,.067,.519,0xac9684,'wood')
 box(0,-.062,0,.793,.03,.534,0xdbc3a4,'wood')
 box(0,-.078,0,.759,.028,.501,black)
 box(0,-.067,.27,.792,.008,.007,bronze,'brass')
 box(0,.02,.234,.756,.086,.031,0xb19c9a,'wood')
 box(0,.056,.235,.765,.019,.039,gold,'brass')
 box(0,.064,.234,.778,.011,.025,0xddc0bb,'wood')
 box(0,.016,0,.615,.024,.424,oxblood)
 box(0,.002,0,.633,.003,.44,black)
 for(const s of [-1,1]){
    box(s*.374,.0006,0,.002,.002,.498,bronze,'brass')
    box(s*.366,.0006,0,.001,.002,.486,gold,'brass')
    box(0,.0006,s*.248,.748,.002,.002,bronze,'brass')
    for(let j=0;j<11;j++){
       const z=(j-5)*.038
       const w=j%2===0?.006:.0035
       ring(.342*s,.0014,z,w,.0008,bronze,'brass',12,4)
       if(j%2===0)orb(.342*s,.0016,z,.003,.0017,.003,gold,'brass',8)
    }
    for(const a of [-1,1]){
       const x=.34*s,z=.202*a
       ring(x,.001,z,.017,.0012,gold,'brass')
       for(let k=0;k<6;k++){
          let p=k*PI/3
          ring(x+.007*cos(p),.002,z+.007*sin(p),.0058,.00087,gold,'brass',12,4)
       }
    }
 }
 for(let s of [-1,1]){
    box(s*.169,.03,0,.271,.011,.413,0x2e1f16)
    for(let j=0;j<6;j++)orb(s*(.025+j*.055),.029,.208,.0033,.0027,.0034,bronze,'brass',8)
    for(let e of [-1,1]){
       box(.267*s,.03,.206*e,.076,.005,.009,bronze,'brass')
       box(.305*s,.03,.165*e,.009,.005,.088,gold,'brass')
    }
 }
 const h=(u,v)=>.063+.024*sin(PI*u**.537)+.007*u+.0018*cos(PI*v*1.2+u*2)+.0023*sin(PI*u*3.7)
 const X=(s,u,v)=>s*(.001+u*.288+.0018*sin(PI*v)*u)
 for(let s of [-1,1]){
   const g=new T.PlaneGeometry(1,1,50,14)
   let p=g.attributes.position,uv=g.attributes.uv
   for(let k=0;k<p.count;k++){
     const u=p.getX(k)+.5,v=.5-p.getY(k)
     p.setXYZ(k,X(s,u,v),h(u,v),(v-.5)*.389)
     uv.setXY(k,.5+.499*s*u,.999-v*.998)
   }
   g.computeVertexNormals()
   put(g,0xfffcf4,'page')
   // Deckled leaves wrap the curved text block. Subtle differences in
   // radius and width catch individual flecks of light along both edges.
   for(let k=0;k<19;k++){
     const g=new T.PlaneGeometry(1,1,22,2)
     const pos=g.attributes.position,r=k/19,dx=.0006*sin(43*k)
     for(let i=0;i<pos.count;i++){
        const u=pos.getX(i)+.5,v=.5-pos.getY(i)
        const x=X(s,u,v)+s*u*(dx+.001*sin(k*7))
        pos.setXYZ(i,x,.034+(h(u,v)-.034)*r,(v-.5)*(.389+dx))
     }
     g.computeVertexNormals();put(g,k%4===0?0xb99460:0xdfc496,'base')
   }
   for(const end of [-1,1]){
      const rim=new T.PlaneGeometry(1,1,42,72),coords=rim.attributes.position
      for(let k=0;k<coords.count;k++){
        let u=coords.getX(k)+.5,v=coords.getY(k)+.5
        coords.setXYZ(k,X(s,u,(end+1)*.5),.034+(h(u,(end+1)*.5)-.034)*v,end*(.1937+.00052*sin(v*181)))
      }
      rim.computeVertexNormals()
      put(rim,(p,k)=>new T.Color().setScalar(.62+.19*cos(33*k)).multiply(new T.Color(0xe9cda0)),'base')
   }
   box(.289*s,.052,0,.001,.036,.388,0xc7a878)
   // The curved paper retainers grip only the printed margin.
   const pts=[[.348,0,.083],[.349,.047,.073],[.32,.083,.066],[.292,.079,.061],[.275,.075,.06]]
   sweep(pts.map(([x,y,z])=>[x*s,y,z]),.0034,gold,'brass')
   orb(s*.274,.075,.06,.0046,.0046,.0096,gold,'brass')
   ring(s*.35,.013,.081,.014,.003,bronze,'brass')
 }
 const ribbon=new T.PlaneGeometry(.014,.48,3,36),v=ribbon.attributes.position
 for(let i=0;i<v.count;i++){
   const u=v.getX(i),a=(.24-v.getY(i))/.48,f=T.MathUtils.smoothstep(a,.85,.99)
   v.setXYZ(i,u-.007+.01*sin(a*7),.092-.017*a+.003*sin(a*5)-.084*f,.475*a-.2-.036*f)
 }
 ribbon.computeVertexNormals();put(ribbon,0xa32520,'base')
 finish()
}
let grain
function varnish(){
  grain??=grainMap(random(44))
  grain.anisotropy=6
  return new T.MeshPhongMaterial({map:grain,vertexColors:true,side:T.DoubleSide,shininess:33,specular:0x473123})
}
function build(root){
 const group=new T.Group()
 group.name='Cantoral · Luz del Tomebamba'
 group.rotation.x=.418
 group.position.set(0,1.094,0)
 root.add(group)
 scoreBook(group)
 const {cast,box,ring,orb,sweep,panel,finish}=sculpt(root,{base:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),brass:burnished(),shade:shadowStamp()})
 cast(0,0,0,[[.216,0],[.215,.035],[.176,.056],[.176,.064],[.121,.087],[.098,.105],[.07,.166],[.062,.213],[.06,.824],[.09,.859],[.072,.918],[.121,.949],[.122,.964]],walnut,'base',24)
 panel(0,.013,0,1.07,.82,0x230d00,'shade',-PI/2)
 for(let y of [.058,.081,.156,.827,.865,.924]){
   ring(0,y,0,y<.07?.174:y<.1?.128:.074,.0065,gold,'brass')
 }
 for(let k=0;k<12;k++){
    const seq=Array.from({length:22},(_,i)=>{
        const a=(i/44+k/12)*tau
        return [.061*sin(a),.219+i*.028,.061*cos(a)]
    })
    sweep(seq,.0052,k%2?edge:bronze,k%2?'base':'brass',5,34)
 }
 box(0,.972,0,.34,.076,.22,edge,'base',.418)
 for(let s of [-1,1]){
   const points=[[0,.72],[.076,.76],[.205,.775],[.273,.859],[.241,.903],[.21,.867],[.237,.849]]
   sweep(points.map(([x,y])=>[s*x,y,.025]),.0226,edge,'base')
   orb(s*.237,.849,.025,.024,.024,.024,gold,'brass')
   box(s*.228,.932,.015,.034,.13,.049,walnut)
   for(let sign of [-1,1]){
      box(.136*sign,.049,.098*s,.231,.082,.084,walnut,'base',0,-.44*sign*s)
      orb(.226*sign,.06,.141*s,.049,.057,.048,edge)
   }
 }
 finish()
}
export function cantoral(scene){
 const root=new T.Group()
 root.name='Atril del coro'
 root.rotation.y=PI/2
 root.position.set(-17.82,0,-17.91)
 scene.add(root)
 return p=>{
   root.visible=!!p.inspection&&!p.exterior&&(p.walk ? p.x<3&&Math.abs(p.d-17.91)<19 : p.x< -6&&Math.abs(p.d-17.91)<10)
   if(root.visible&&!root.children.length)build(root)
 }
}
