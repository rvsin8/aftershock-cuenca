// Orthographic plan in the same local metre coordinates as movement.
// North is toward negative x. East is toward increasing d.
import ways from './mapped.json' with {type:'json'}
import district from './district.json' with {type:'json'}
import courtyards from './relations.json' with {type:'json'}
import {two,mix,clamp} from './common.js'
const {PI,sin,cos}=Math
const ochre='#ffbf40',sea='#6de7d5',ink='#081c22',paper='#fcf8e5'
export function projection(canvas,{x=-13,d=65,spanX=148,spanD=245,zoom=1,portrait=false,mini=false}={}){
 const w=canvas.width,h=canvas.height
 const scale=Math.min((portrait?h:w)/spanD,(portrait?w:h)/spanX)*zoom
 const to=(a,b)=>portrait?[w*.5+(a-x)*scale,h*.5-(b-d)*scale]:[w*.5+(b-d)*scale,h*.5+(a-x)*scale]
 const from=(u,v)=>portrait?[x+(u-w*.5)/scale,d-(v-h*.5)/scale]:[x+(v-h*.5)/scale,d+(u-w*.5)/scale]
 return {to,from,scale,w,h,x,d,portrait,zoom,mini}
}
export function stylePlan(c,P,walkable=null,{labels=true,paths=true}={}){
 const {w,h,scale:k,to,portrait,mini}=P
 const size=Math.min(portrait?h:w,1.72*(portrait?w:h))/960
 const poly=(pts)=>{
    if(!pts.length)return
    c.moveTo(...to(...pts[0]))
    for(let j=1;j<pts.length;j++)c.lineTo(...to(...pts[j]))
 }
 const fill=col=>{c.fillStyle=col;c.fill('evenodd')}
 const stroke=(col,width)=>{c.strokeStyle=col;c.lineWidth=width;c.stroke()}
 function point(x,d,r,color){
    c.beginPath();c.arc(...to(x,d),r,0,2*PI);fill(color)
 }
 c.fillStyle='#11272d';c.fillRect(0,0,w,h)
 c.lineJoin='round';c.lineCap='round'
 const boxRadius=Math.hypot(w,h)/k/2+120
 const near=pt=>Math.abs(pt[0]-P.x)<boxRadius&&Math.abs(pt[1]-P.d)<boxRadius
 c.beginPath()
 for(const [id,code,b] of district.blocks)if(near(b[0]))poly(b)
 fill('#193139');stroke('#32484c',.23*k)
 c.beginPath()
 for(const [id,name,kind,b] of district.streets)if(!mini||b.some(near))poly(b)
 stroke('#0b1f27',5.3*k);stroke('#22383d',4.55*k)
 const garden=ways.find(([id])=>id==='302980838')[2]
 c.beginPath();poly(garden);c.closePath()
 fill('#234f47');stroke('#4d8173',.43*k)
 c.save();c.clip()
 c.beginPath()
 for(const [,t,v] of ways)if(t.highway==='path'||t.highway==='footway')poly(v)
 stroke('#476a60',2.9*k);stroke('#637867',2.04*k)
 // Park gates, circular fountain, monument and tree canopies.
 for(const [x,d,r] of [[-19.62,116.75,7.5],[-59.6,117.75,4.8],[17.1,117.2,4.16]]){
   point(x,d,r*k,'#92a486')
   point(x,d,(r-.35)*k,'#264442')
   point(x,d,r*k*.39,'#92b4a3')
 }
 for(const x of [-66,-43,5,28]){
   for(let j=0;j<8;j++){
     const d=84.4+j*9.3
     const r=k*(1.65+Math.abs(Math.cos(x+d))*.7)
     point(x+.36,d+.58,r,'#0d262e77');point(x,d,r,'#3f7261')
     if(!mini)point(x-.49,d-.55,r*.72,'#56866b')
   }
 }
 c.restore()
 for(const [,t,b] of ways)if(t.highway&&t.highway!=='footway'&&t.highway!=='path'){
    c.beginPath();poly(b);stroke('#405053',k*(t.highway==='pedestrian'?3:5.41))
 }
 function building(id,b,holes=[]){
   if(!near(b[0]))return
   const cathedral=id==='1081353723',church=cathedral||+id===673333866||id==='252683990'||id==='699286484'
   c.beginPath();poly(b);c.closePath()
   for(let hole of holes){poly(hole);c.closePath()}
   fill(church?'#6b5848':holes.length?'#344b50':'#293e45')
   stroke(church?'#cead7a':'#617275',k*(church?.38:.21))
 }
 // The outline of the market follows the paved apron. Individual
 // canopies and the church use the actual building footprints.
 if(near([111,-97])){
    c.beginPath()
    poly([[86,-36],[86,-146],[136,-149],[140,-127],[143,-36]])
    c.closePath();fill('#574a408f');stroke('#997b5977',k*.26)
    for(const [id,,b] of district.blocks){
       if(id===673333866)building(id,b)
       else if(id>=1188758461&&id<=1188758469){
          c.beginPath();poly(b);c.closePath()
          fill('#6d5343');stroke('#c4a880',k*.32)
       }
    }
    point(110.97,-96.72,k*4.52,'#b59873')
    point(110.97,-96.72,k*4.04,'#1c4a4e')
    point(110.97,-96.72,k*3.28,'#568986')
    point(110.97,-96.72,k*.72,'#cae3cd')
    c.beginPath();poly([[107.3,-72],[115.6,-72]])
    stroke('#c26449',k*1.45)
    c.beginPath();poly([[136,-126],[178,-129]])
    stroke('#77818a',k*2.6)
 }
 for(const [id,t,b] of ways)if(t.building)building(id,b)
 for(const b of courtyards)building(...b)
 // Arcades and domes are drawn from the plan of the modeled building.
 c.beginPath()
 for(let s of [-1,1]){
   poly([[s*8,-17],[s*8,63]])
   poly([[s*16,-15],[s*16,58]])
 }
 stroke('#bba17b80',.26*k)
 for(const [d,r] of [[-13.6,11.55],[12.1,10.4],[35.5,10.4]]){
   point(0,d,r*k,'#b79b72')
   point(0,d,(r-.36)*k,'#6c604f')
   c.beginPath()
   for(let j=0;j<14;j++){
      const a=j*PI/7
      poly([[0,d],[r*cos(a),d+r*sin(a)]])
   }
   stroke('#cebb8877',k*.18)
   point(0,d,r*k*.16,'#ccb181')
 }
 if(paths&&walkable){
   c.beginPath()
   for(const ring of walkable)if(ring.length>12||P.zoom>1.3)poly(ring)
   fill(mini?'#a8c7b729':'#c2ddca19')
   stroke('#c1d8ca3b',Math.max(.09*k,.35*size))
 }
 if(!mini){
   c.beginPath()
   for(let i=-220;i<=340;i+=20){
      poly([[i,-200],[i,350]]);poly([[-170,i],[220,i]])
   }
   stroke('#e9f7da0d',size)
   const shade=c.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,Math.hypot(w,h)/2)
   shade.addColorStop(0,'#04131600')
   shade.addColorStop(1,'#03171bad')
   c.fillStyle=shade;c.fillRect(0,0,w,h)
 }
 if(labels)planLabels(c,P)
}
export function planLabels(c,P,{roof=false,motion=false,south=false}={}){
 const {w,h,scale:k,to,zoom,portrait}=P
 const size=Math.min(portrait?h:w,1.74*(portrait?w:h))/980
 const s=size*Math.min(1.21,Math.sqrt(zoom))
 function label(name,x,d,fs=16,angle=0,primary=false){
   const [px,py]=to(x,d),tokens=name.split('|')
   if(px<10||py<10||px>w-10||py>h-10)return
   c.save();c.translate(px,py)
   if(!portrait)c.rotate(angle)
   else if(angle!==0)c.rotate(angle+PI/2)
   c.font=fs*s+'px '+(primary?'Strong':'Barlow')+',sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=primary?'#fff2cb':'#c4d2d1';c.strokeStyle='#0c2123dc';c.lineWidth=4*s;c.lineJoin='round'
   tokens.forEach((a,i)=>{
     const y=(i-(tokens.length-1)/2)*fs*1.12*s
     c.strokeText(a,0,y);c.fillText(a,0,y)
   })
   c.restore()
 }
 const vert=-PI*.5
 if(south){
   label('CATEDRAL NUEVA',9.1,19,20,0,true)
   label('PLAZA DE|LAS FLORES',37.35,-5.5,16.5,0,true)
   label('EL CARMEN',60.9,7.6,18.2,0,true)
   label('PARQUE|CALDERÓN',17,105,17.6,0,true)
   label('Padre Aguirre',39.5,-39.6,13,vert)
   label('Mariscal Sucre',39.5,94,13,.06)
   label('B. Malo',8.34,71.6,12,vert)
   return
 }
 if(!roof)label('SEMINARIO|SAN LUIS',-49,24,18,0,true)
 label(portrait?'CATEDRAL|NUEVA':'CATEDRAL NUEVA',motion?14:14,4,19,0,true)
 label('PARQUE|CALDERÓN',-40,120,19,0,true)
 if(!roof)label('EL SAGRARIO',10,186,16,0,true)
 if(motion)label('PLAZA DE|LAS FLORES',46,-7,15,0,true)
 if(motion){
   label('PLAZA DE|SAN FRANCISCO',122.4,-101,16,0,true)
   if(zoom>1.65)label('Pasaje León',158,-137,13,vert)
   if(zoom>1.35)label('IGLESIA DE|SAN FRANCISCO',162,-65,15,0,true)
   if(zoom>1.55)label('Presidente Córdova',142.22,-94,13,.02)
 }
 if(!portrait){
   if(!roof)label('Santa Ana',-25.74,17,13)
   label('Mariscal Sucre',35.66,110,13,.06)
   label('Benigno Malo',16,70,13,vert)
   label('Luis Cordero',-37,168.3,13,vert)
   if(!motion||zoom>1.25)label('Simón Bolívar',-74,120,13,.04)
   if(motion)label('Padre Aguirre',-.6,-39.8,13,vert)
 }
}
export function mapPlayer(c,P,x,d,yaw,size,col=sea){
 const [u,v]=P.to(x,d)
 c.save();c.translate(u,v)
 c.rotate(-yaw+(P.portrait?-Math.PI/2:0))
 c.scale(size,size)
 c.beginPath();c.moveTo(0,0);c.arc(0,0,3.3,-.59,.59);c.closePath()
 const beam=c.createRadialGradient(0,0,0,0,0,3.3)
 beam.addColorStop(0,col+'a8');beam.addColorStop(1,col+'00')
 c.fillStyle=beam;c.fill()
 c.beginPath();c.moveTo(1.42,0);c.lineTo(-.91,-.91);c.lineTo(-.56,0);c.lineTo(-.91,.91);c.closePath()
 c.fillStyle=col;c.strokeStyle=ink;c.lineWidth=.42;c.stroke();c.fill()
 c.restore()
}
export function mapScale(c,P,lang='en'){
 const {w,h,scale:k,portrait}=P
 const s=Math.min(portrait?h:w,1.76*(portrait?w:h))/980
 c.save()
 c.translate(24*s,h-22*s)
 c.shadowColor='#051414';c.shadowBlur=3*s
 c.fillStyle=paper
 const meters=P.zoom>=2?10:20
 c.fillRect(0,0,k*meters,2*s)
 for(let i of [0,.5,1])c.fillRect(i*k*meters-1,-6*s,2*s,8*s)
 c.font=(portrait?17:15)*s+'px Strong'
 c.fillText(meters+' m',k*meters+9*s,3*s)
 c.restore()
 c.save()
 c.translate(w-32*s,43*s)
 c.fillStyle=paper;c.font=17*s+'px Strong';c.textAlign='center'
 c.fillText('N',0,-13*s)
 if(portrait)c.rotate(-PI/2)
 c.beginPath();c.moveTo(0,-8*s);c.lineTo(-8*s,13*s);c.lineTo(0,9*s);c.lineTo(8*s,13*s);c.closePath();c.fill()
 c.restore()
 c.save();c.textAlign='right';c.font=(portrait?13:14)*s+'px Barlow'
 c.shadowColor='#031316';c.shadowBlur=4*s
 c.fillStyle='#d2e2dd'
 c.fillText((lang==='es'?'Datos del mapa © colaboradores de ':'Map data © ')+'OpenStreetMap'+(lang==='es'?'':' contributors'),w-s*18,h-17*s,w*.59)
 c.restore()
}
export function routePlot(canvas,course,n,stage,at,lang){
 const {path,checkpoints,zones,length}=course
 canvas.width=1780;canvas.height=1070
 const c=canvas.getContext('2d'),P=projection(canvas,n===2?{spanD:184,spanX:110,x:48,d:43}:n?{spanD:194,spanX:114,x:-24,d:60}:{spanD:230,spanX:138,x:-18,d:70})
 stylePlan(c,P,null,{labels:false})
 planLabels(c,P,{roof:!!n,south:n===2})
 const pt=s=>{const {x,d}=path(s);return P.to(x,d)}
 const span=(a,b,color,size)=>{
   c.beginPath()
   c.moveTo(...pt(a))
   for(let s=a+.5;s<b;s+=.5)c.lineTo(...pt(s))
   c.lineTo(...pt(b));c.strokeStyle=color;c.lineWidth=size;c.stroke()
 }
 span(0,length,'#0a151b',21);span(0,length,'#f2dfb9',9)
 if(at)span(0,Math.min(length,at),sea,9)
 span(checkpoints[stage],checkpoints[stage+1]??length,ochre,12)
 // Highlight cables at their measured spans. Each section has a
 // directional chevron so crossings are legible even on small screens.
 if(course.zips)for(const z of course.zips){
    c.save()
    c.setLineDash([22,12])
    span(z.origin,z.origin+z.span,'#091519',6)
    c.restore()
 }
 for(const [i,start] of checkpoints.entries()){
    const end=checkpoints[i+1]??length
    const s=start+(end-start)*.56,a=pt(s-.06),b=pt(s+.06)
    c.save();c.translate(...pt(s))
    c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
    c.beginPath();c.moveTo(-10,-12.5);c.lineTo(5.5,0);c.lineTo(-10,12.5)
    c.lineWidth=12;c.strokeStyle=ink;c.stroke()
    c.lineWidth=6;c.strokeStyle=s<(at??-1)?sea:i===stage?ochre:paper;c.stroke()
    c.restore()
 }
 for(const [i,d] of checkpoints.entries()){
    const [u,v]=pt(d)
    const chosen=stage===i
    const r=chosen?35:27
    c.beginPath();c.arc(u,v,r,0,2*PI)
    c.fillStyle=chosen?ochre:ink;c.strokeStyle=chosen?ink:paper;c.lineWidth=4;c.stroke();c.fill()
    c.font='31px Strong';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=chosen?ink:paper;c.fillText(two(i+1),u,v+2)
 }
 c.save()
 c.translate(...pt(length))
 c.rotate(PI*.25)
 c.fillStyle=ink;c.fillRect(-26,-26,52,52)
 c.fillStyle=sea;c.fillRect(-21,-21,42,42)
 c.fillStyle=ink;c.fillRect(-10,-10,20,20)
 c.restore()
 if(at>0&&at<length){
   const a=path(at)
   mapPlayer(c,P,a.x,a.d,a.yaw,22)
 }
 c.textAlign='left';c.textBaseline='alphabetic'
 mapScale(c,P,lang)
 return P
}
