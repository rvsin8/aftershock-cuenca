// Original painted atlas. The clock, tile borders, cobalt slip, timber doors,
// market weaving and street signs are all sampled from this one material.
import * as T from 'three'
import {sequence,clay,softEdge,windowGlass,cobbles} from './walkmesh-craft.js'
import {tiles} from './city.js'
import {dayShadow} from './extension-shadow.js'
import {glazeReflections} from './sun-glaze.js'
const {PI,cos,sin}=Math,tau=PI*2
const cream='#f3e6cf',bone='#f7f2e7',oat='#d5b790',gold='#cb9850',ink='#172433',coffee='#583927',
  cobalt='#14477e',sky='#2a79a1',rose='#b34a40',ochre='#e8a02a',jade='#368679',bronze='#8d5434'
const white=0xffffff

export function paintPlaza(){
 const w=2048,h=1536,r=sequence(71161)
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true}),cells={}
 function fill(x,y,b,l,color){c.fillStyle=color;c.fillRect(x,y,b,l)}
 function path(pts,color,weight=0){
   c.beginPath()
   for(const p of pts)c.lineTo(...p)
   if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
   else{c.closePath();c.fillStyle=color;c.fill()}
 }
 function round(x,y,a,b,color,angle=0,weight=0){
   c.beginPath();c.ellipse(x,y,a,b,angle,0,tau)
   if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
   else{c.fillStyle=color;c.fill()}
 }
 function text(x,y,string,size,color,limit,family='serif',weight='bold'){
   c.fillStyle=color;c.font=weight+' '+size+'px '+family
   c.textAlign='center';c.textBaseline='middle';c.fillText(string,x,y,limit)
 }
 function grad(x,y,b,l,A,B,side=false){
   const g=c.createLinearGradient(x,y,side?x+b:x,side?y:y+l)
   g.addColorStop(0,A);g.addColorStop(1,B);fill(x,y,b,l,g)
 }
 function cell(name,x,y,W,H,background,draw){
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,W,H);c.clip()
   fill(0,0,W,H,background)
   draw(W,H)
   c.restore()
   const a=(x+3)/w,b=(x+W-3)/w,p=1-(y+H-3)/h,q=1-(y+3)/h
   cells[name]=[a,p,b,p,b,q,a,q]
 }
 function petal(x,y,b,l,angle,color){
   c.save();c.translate(x,y);c.rotate(angle)
   c.beginPath();c.moveTo(0,0)
   c.bezierCurveTo(-b,-l*.36,-b*.4,-l*.94,0,-l)
   c.bezierCurveTo(b*.53,-l*.7,b,-l*.23,0,0)
   c.fillStyle=color;c.fill()
   c.restore()
 }
 function blossom(x,y,size,A,B,n=8){
   for(let j=0;j<n;j++)petal(x,y,size*.42,size,tau*j/n,A)
   for(let j=0;j<n;j++)petal(x,y,size*.21,size*.72,tau*(j+.5)/n,B)
   round(x,y,size*.24,size*.24,A)
   round(x,y,size*.13,size*.13,cream)
 }
 function glyph(x,y,n,l,radius,color,angle=0){
   const arr=[]
   for(let i=0;i<n*2;i++){
     const a=i*PI/n+angle,R=i%2?radius:l
     arr.push([x+cos(a)*R,y+sin(a)*R])
   }
   path(arr,color)
 }
 // Roman dial above paired bell arches, luminous off-white glass.
 cell('dial',0,0,512,512,ink,()=>{
   for(const [a,col] of [[252,cream],[247,coffee],[240,rose],[234,bronze],[228,bone],[215,ink],[211,cream],[145,bronze],[142,bone]])round(256,256,a,a,col)
   for(let i=0;i<60;i++){
     const a=i*tau/60
     c.save();c.translate(256,256);c.rotate(a)
     fill(-1.9,-211,3.8,i%5?9:17,ink)
     if(i%5===0){
       const k=i/5
       text(0,-175,['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][k],45,ink,71)
       round(0,-222,3.6,3.6,cream)
     }
     c.restore()
   }
   text(256,192,'C U E N C A',17,coffee,116)
   blossom(256,327,24,bronze,oat)
   for(const [a,l] of [[-.88,121],[1.172,182]]){
     c.save();c.translate(256,256);c.rotate(a)
     path([[-3,39],[-9,28],[-6,-l*.71],[-12,-l*.735],[0,-l],[12,-l*.735],[6,-l*.71],[9,28],[3,39]],ink)
     round(0,-l*.65,7,12,ink)
     round(0,-l*.65,3,7,gold);round(0,33,7,7,ink)
     c.restore()
   }
   round(256,256,19,19,ink);round(256,256,10,10,gold)
   grad(0,0,512,99,'#260b07c4','#31000000')
 })
 cell('tracery',512,0,512,512,'#341e19',()=>{
   for(const [a,col] of [[254,cream],[248,bronze],[231,rose],[222,bone],[208,oat],[201,ink],[194,'#33414b']])round(256,256,a,a,col)
   for(let j=0;j<12;j++){
     const a=tau*j/12
     c.save();c.translate(256,256);c.rotate(a)
     round(0,-142,36,43,ink)
     round(0,-140,30,39,j%2?'#5b8c9c':'#7997af')
     round(0,-140,24,31,ink,0,4)
     glyph(0,-140,6,23,11,'#f8dda0')
     glyph(0,-140,6,18,8,rose)
     round(0,-140,7,7,ochre)
     path([[-22,-91],[0,-111],[22,-91],[0,-45]],ink)
     path([[-15,-89],[0,-102],[15,-89],[0,-55]],j%2?sky:jade)
     round(0,-239,5,5,cream)
     c.restore()
   }
   for(const [a,col] of [[54,ink],[48,gold],[43,cobalt]])round(256,256,a,a,col)
   blossom(256,256,41,cream,rose)
 })
 // Two periodic painted borders for the curved pottery. Motifs deliberately
 // vary with each pass of a brush and survive an oblique close-up.
 for(let row=0;row<2;row++)cell('ceramic'+row,1024,row*256,512,256,bone,()=>{
   const A=row?jade:cobalt,B=row?rose:sky,C=row?cobalt:ochre
   for(let s of [-1,1])for(const [u,L,col] of [[123,8,A],[117,2,B],[110,7,C],[100,5,A],[94,2,B],[65,3,A],[59,2,B]]){
     const y=128+s*u
     const pts=[]
     for(let x=0;x<530;x+=6)pts.push([x,y+sin(x*.049)*.6+r()*1.04])
     path(pts,col,L)
   }
   for(let x=0;x<=512;x+=16)for(let s of [-1,1]){
     const y=128+s*78
     path([[x-8,y-8],[x,y+8],[x+8,y-8]],A,2.5)
     round(x,y-4,3.05,3.5,C)
   }
   for(let x=-128;x<=512;x+=128){
     blossom(x,128,55,A,B,row?6:8)
     if(!row)glyph(x,128,8,16,7,C)
     round(x,128,5,5,bone)
     for(const s of [-1,1]){
       petal(x+64,128,12,43,s>0?.03:PI+.03,A)
       for(const j of [-1,1]){
         petal(x+64,128,12,52,j*.56+(s>0?0:PI),B)
         round(x+64+j*18,128+s*39,3.9,4.5,A)
       }
     }
     blossom(x+64,128,16,C,A,5)
   }
   for(let j=0;j<3300;j++){
     const x=512*r(),y=256*r(),a=1+2*r()
     fill(x,y,a,a*.44,j%2?'#f7edc932':'#122f4b11')
   }
 })
 const palettes=[
   ['#952537','#f08444','#fdca4d',cream,'#321e32'],
   ['#17223e','#368fb1','#58c4af',cream,'#99233d'],
   ['#224c47','#6b9942','#d1cf51','#e89139','#182334'],
   ['#6d2555','#c7446b','#f49f83','#ffc854','#292539'],
   ['#c55828','#efad49','#fff5da','#519f90','#3a2621'],
   ['#814b35','#b27748','#dca75e',cream,'#41272a'],
   ['#efdee3','#eb695e','#3987a1','#f9b352','#522a39'],
   ['#2c2c36','#877a8a','#adb7b9','#e1e5d6','#1f2430']
 ]
 for(let j=0;j<8;j++)cell('weave'+j,j*192,512,192,256,palettes[j][0],(W,H)=>{
   const [a,b,t,l,k]=palettes[j]
   for(let n=12;n<280;n+=76){
     for(const [i,L,col] of [[0,2,k],[4,1,l],[8,7,b],[16,3,t],[21,2,l],[25,32,k],[59,3,l],[65,6,b]])fill(0,n+i,W,L,col)
     for(let u=0;u<8;u++){
       const x=u*24+12
       if(j%3!==2){
         glyph(x,n+41,4,15,7,u%2?b:t)
         glyph(x,n+41,4,10,6,k)
         glyph(x,n+41,4,6,4,u%2?l:b)
       }else{
         for(let h=-2;h<=2;h++)fill(x-8+Math.abs(h)*2,n+39+h*5,16-Math.abs(h)*4,5,h%2?b:t)
         glyph(x,n+41,4,6,3,k)
       }
       for(let s of [-1,1])fill(x-2,n+39+s*12,4,4,l)
     }
   }
   for(let i=0;i<W;i+=2)fill(i,0,.76,H,i%4?'#ffefae36':'#0000212a')
   for(let i=0;i<H;i+=2)fill(0,i,W,.9,i%4?'#ffefae59':'#00002144')
   for(let i=0;i<W;i+=11){
     grad(i,0,6,H,'#11081000','#12050756',true);grad(i+6,0,5,H,'#13051756','#fff0dc24',true)
   }
 })
 // Timber, punched bronze and fluted shutter panels.
 for(let i=0;i<6;i++)cell('door'+i,i*256,768,256,256,[coffee,'#23615d','#64402c','#59291b','#273d51','#413637'][i],(W,H)=>{
   const frame=i%3?'#ead5a0':'#cf9e63'
   for(let n=0;n<260;n++){
     const x=r()*256
     fill(x,r()*256-41,.7+r()*3,r()*130,n%3?'#fdd99312':'#12081325')
   }
   if(i<3){
     for(let k=0;k<2;k++){
       const a=9+124*k
       for(let t=0;t<3;t++){
         const b=13+t*78
         fill(a,b,114,69,'#180f157a');fill(a+3,b+5,106,61,'#ecc69053')
         fill(a+7,b+8,98,54,'#241721cc')
         fill(a+12,b+14,88,44,'#f1b77433')
         fill(a+17,b+18,78,36,'#27151b68')
         fill(a+18,b+18,77,2,'#f2d8ab6e')
         if(i!==1){
           glyph(a+56,b+35,4,21,7,frame)
           glyph(a+56,b+35,4,19,5,coffee)
         }
       }
       for(let y=15;y<236;y+=27)round(a+(k?111:4),y,2,2,gold)
       const x=111+34*k
       fill(x-6,133,12,36,'#4d2b17');fill(x-5,134,10,34,'#b98747')
       round(x,142,4,4,cream);round(x,157,2.5,5,coffee)
     }
   }else{
     for(let k=0;k<2;k++){
       const x=11+121*k
       fill(x,11,113,237,'#09090c9e')
       for(let y=16;y<241;y+=7){
         fill(x+6,y,101,4,'#e6caa236');fill(x+6,y,101,1.3,'#ece8ca38')
       }
     }
   }
   grad(0,0,256,49,'#18131acc','#11070000')
   grad(0,227,256,29,'#24130900','#27140dec')
 })
 // Masonry courses, water stains, repaired joints and pecked blocks.
 cell('courses',0,1024,512,512,'#625447',(W,H)=>{
   for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
     const x=i*128+(j%2)*64,y=64*j
     const b=130+r()*44
     const col=k=>'rgb('+(b+17+k)+','+(b+6+k)+','+(b+k)+')'
     fill(x+1,y+1,126,62,col(-28));fill(x+2,y+2,123,60,col(26));fill(x+4,y+5,122,56,col(0))
     for(let k=0;k<240;k++)fill(x+4+r()*118,y+3+r()*54,1+r()*2.5,1.2+r()*1.8,k%3?'#210d001e':'#fff7de6a')
     if(r()>.67)path([[x+34,y],[x+34,y+18],[x+47,y+38],[x+41,y+63]],'#4b302556',1.7)
   }
 })
 // At a distance these small alcoves provide readable silhouettes and
 // colour. Near the player, physical garments hang forward of the recess.
 for(let k=0;k<4;k++)cell('stall'+k,512+k*256,1024,256,512,'#18141a',(W,H)=>{
   for(let j=0;j<3;j++){
     const y=18+j*148
     fill(0,y,256,8,'#806153')
     for(let i=0;i<8;i++){
       const x=i*34-8,a=palettes[~~(r()*8)],A=a[~~(r()*4)]
       path([[x-4,y+25],[x+13,y+5],[x+28,y+26]],'#978566',1.6)
       if(j===2||r()>.62){
         const L=110+r()*39
         fill(x,y+18,33,L,'#090913')
         fill(x+3,y+20,27,L-7,A)
         for(let q=1;q<6;q++)fill(x+3,y+24+17*q,26,2+4*r(),a[q%4])
       }else{
         path([[x-9,y+32],[x+8,y+17],[x+24,y+17],[x+41,y+34],[x+33,y+54],[x+28,y+47],[x+30,y+107],[x-2,y+107],[x+3,y+49],[x-4,y+55]],A)
         path([[x+7,y+30],[x+23,y+30],[x+16,y+48]],a[2])
         fill(x+8,y+17,16,6,'#2119227c')
         fill(x+7,y+92,18,3,a[3])
       }
       grad(x+4,y+20,15,123,'#1107186d','#f5e8a920',true)
     }
   }
   for(let y=408;y<512;y+=24)for(let x=3;x<256;x+=63){
     fill(x,y,60,22,palettes[~~(r()*8)][~~(r()*4)])
     fill(x,y+3,60,3,'#fffcce35');fill(x,y+18,60,4,'#180a1969')
   }
   grad(0,0,256,396,'#170d10de','#210d1200')
   grad(0,373,256,140,'#351f1d00','#241315a6')
 })
 const signs=[
  ['latín','ORA PRO NOBIS',cream,rose,'serif'],['leon','PASAJE LEÓN',bone,'#88522e','serif'],
  ['francisco','SAN FRANCISCO',bone,'#5c3320','serif'],['founded','1 9 3 0',cream,rose,'serif'],
  ['artesanias','Artesanías',cream,coffee,'serif'],['gallery','CERÁMICA',cream,cobalt,'serif'],
  ['hats','SOMBREROS',cream,'#4a2318','serif'],['shoes','CALZADO',cream,greenTone(),'sans-serif'],
  ['clothes','Tejidos',cream,rose,'serif'],['coffee','C A F É',oat,'#251f20','serif'],
  ['hotel','H O T E L',ink,oat,'sans-serif'],['ropa','ALMACÉN',cream,cobalt,'serif'],
  ['aguirre','PADRE AGUIRRE',bone,cobalt,'serif'],['cordova','PRESIDENTE CÓRDOVA',bone,cobalt,'serif'],
  ['torres','GENERAL TORRES',bone,cobalt,'serif'],['plaza','PLAZA DE SAN FRANCISCO',bone,cobalt,'serif'],
  ['otavalo','Otavalo',cream,'#7d282c','serif'],['bakery','Dulces de la casa',bone,'#40746c','serif'],
  ['jewel','PLATERÍA',bone,ink,'serif'],['farmacia','BOTICA',bone,greenTone(),'serif']
 ]
 function greenTone(){return '#154a43'}
 signs.forEach(([id,title,col,bg,font],i)=>cell(id,1536+i%2*256,Math.floor(i/2)*96,256,96,bg,(W,H)=>{
   c.strokeStyle=col;c.lineWidth=2;c.strokeRect(8,8,W-16,H-16)
   if(i>=12&&i<=15){
     text(W/2,28,i===15?'C U E N C A':'C A L L E',14,col,W-44)
     text(W/2,58,title,28,col,W-30,font)
   }else text(W/2,50,title,i%3?38:42,col,W-29,font)
   for(let x of [15,W-15])for(let y of [15,H-15])round(x,y,2.4,2.4,gold)
 }))
 cell('floral',1536,960,512,128,cream,()=>{
   for(let s of [0,1]){
     fill(0,s?110:0,512,19,cobalt)
     fill(0,s?107:20,512,3,ochre)
   }
   for(let i=0;i<9;i++){
     blossom(i*64,64,39,i%2?cobalt:jade,i%2?rose:ochre)
     round(i*64,64,5,5,cobalt)
   }
 })
 for(let i=0;i<4;i++)cell('plate'+i,1536+(i%2)*256,1088+Math.floor(i/2)*64,256,64,bone,(W,H)=>{
   c.strokeStyle=cobalt;c.lineWidth=3;c.strokeRect(8,7,W-16,H-14)
   text(W/2,35,['7 – 24','7 – 51','6 – 75','10 – 79'][i],40,cobalt,150)
   for(const x of [36,220])blossom(x,32,16,sky,cobalt)
 })
 cell('price',1536,1216,256,192,'#e1c087',(W,H)=>{
   c.strokeStyle=coffee;c.lineWidth=1.7;c.strokeRect(11,12,W-22,H-24)
   text(W/2,35,'CUENCA  ·  ECUADOR',16,coffee,200)
   blossom(128,74,21,rose,cobalt)
   text(W/2,117,'Hecho a mano',31,cobalt,219,'serif','italic')
   text(W/2,155,'A Z U A Y',17,coffee,161)
 })
 cell('grille',1792,1216,256,192,'#191a20',()=>{
   for(let y=0;y<213;y+=32)for(let x=0;x<270;x+=32){
     round(x,y,15,15,'#927254',0,2);round(x,y,3,3,bronze)
     path([[x-13,y-13],[x+14,y+14]],'#a58e74',2)
     path([[x-13,y+13],[x+14,y-14]],'#a58e74',2)
   }
 })
 cell('mosaic',1536,1408,512,128,'#837365',()=>{
   for(let x=0;x<512;x+=64)for(let y=0;y<128;y+=64){
     const a=(x+y)%128===0
     fill(x+1,y+1,62,62,a?cream:'#84503f')
     glyph(x+32,y+32,8,29,17,a?cobalt:cream)
     glyph(x+32,y+32,8,23,13,a?ochre:jade)
     glyph(x+32,y+32,4,13,7,a?rose:cream)
   }
 })
 const img=c.getImageData(0,0,w,h)
 for(let i=0;i<img.data.length;i+=4){
   const t=(r()-.5)*16
   img.data[i]+=t;img.data[i+1]+=t;img.data[i+2]+=t
 }
 c.putImageData(img,0,0)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=5
 const opts={vertexColors:true,side:T.DoubleSide}
 const lamp=new T.MeshBasicMaterial({...opts,name:'Faroles del Carmen',toneMapped:false})
 const materials={
   stone:new T.MeshLambertMaterial({...opts,map:clay()}),
   roof:new T.MeshLambertMaterial({...opts,map:tiles(sequence(81485))}),
   pavers:new T.MeshLambertMaterial({...opts,map:cobbles(false)}),
   window:new T.MeshLambertMaterial({...opts,map:windowGlass(),name:'Vidrios del Carmen'}),
   atlas:new T.MeshLambertMaterial({...opts,map}),
   glaze:new T.MeshPhongMaterial({...opts,map,specular:0x756e68,shininess:64}),
   brass:new T.MeshPhongMaterial({...opts,shininess:35,specular:0xf9d295}),
   ao:new T.MeshBasicMaterial({...opts,map:softEdge(),transparent:true,opacity:.84,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.69}),
   lamp
 }
 return glazeReflections({...materials,cells,shade:dayShadow(materials)})
}
