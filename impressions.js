// Six hand-drawn reliefs in the format of a travelling stamp book.
// Perforation, lettering, off-register ink and vector ornaments are also
// drawn at print size. No external fonts, bitmaps or network calls.
import {two,credit} from './common.js'

const PI=Math.PI,tau=2*PI
const palette=[
 ['#154c46','#c97f22'],['#af361f','#d78416'],['#135271','#008f94'],
 ['#19477a','#ab6528'],['#944824','#cd892c'],['#6c3044','#ba6227']
]
const paper='#fff3d6',navy='#0a2830'
const titles=[
 ['WROUGHT IRON','CUENCA','WATER','CERAMICS','ARCADES','BELL TOWER'],
 ['HIERRO FORJADO','CUENCA','AGUA','CERÁMICA','PORTALES','CAMPANARIO']
]
const labels=['PADRE AGUIRRE','LAS LETRAS','LA PILETA','AZUAY','EL MERCADO','SAN FRANCISCO']
function mark(c,ink,accent){
 c.lineCap='round';c.lineJoin='round'
 const line=(d,width=3,color=ink)=>{
    c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))
 }
 const fill=(d,color=ink)=>{c.fillStyle=color;c.fill(new Path2D(d))}
 const dot=(x,y,r,color=ink)=>{
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 const box=(x,y,w,h,color=ink)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const text=(str,x,y,font,width,color=ink)=>{
   c.fillStyle=color;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,width)
 }
 const star=(x,y,s,col=accent)=>{
   c.save();c.translate(x,y);c.scale(s,s)
   fill('M0 -1 Q.05 -.11 .9 0 Q.06 .08 0 1 Q-.06 .07 -.9 0 Q-.05 -.09 0 -1',col)
   c.restore()
 }
 return {line,fill,dot,box,text,star}
}
function illustration(c,id,ink,accent){
 const {line,fill,dot,box,text,star}=mark(c,ink,accent)
 const both=fn=>{for(let k of [1,-1]){c.save();c.scale(k,1);fn();c.restore()}}
 const step=(n,fn)=>{for(let j=0;j<n;j++)fn(j)}
 if(id===0){
   // A hummingbird turns towards a curling branch of the iron grille.
   fill('M-3 16 Q-15 -20 -51 -39 Q-52 -15 -40 -3 Q-31 6 -3 16Z',accent)
   fill('M-6 10 C-40 7 -50 -36 -60 -64 C-39 -57 -14 -34 -4 -2 Q13 -8 21 -22 C23 -38 42 -39 48 -28 L84 -37 L48 -22 C36 -10 42 19 0 25 L-53 58 L-41 38 L-70 45Z')
   step(5,j=>line('M'+(-54+j*5)+' '+(-54+j*11)+' Q-23 -15 -9 7',1.5,paper))
   line('M-49 41 Q-25 24 -2 17 M-21 14 Q9 15 20 -4',2,paper)
   fill('M11 19 Q27 12 28 -11 L37 -17 Q35 12 11 19',accent)
   dot(37,-27,3,paper);dot(37,-27,1.4)
   line('M-12 66 C31 74 73 28 58 12 C49 2 34 17 46 20 M-71 20 C-49 -4 -38 22 -56 17',4)
   line('M-6 53 Q14 44 30 47 Q13 60 -6 53 M68 5 Q59 -3 65 -13 Q78 -4 68 5',2.9,accent)
   star(5,-48,13);star(-10,-64,5)
 }else if(id===1){
   const ridge='M-74 0 L-52 -15 L-42 -12 L-20 -29 L-7 -21 L7 -31 L14 -25 L28 -33 L41 -24 L53 -28 L77 -5'
   dot(19,-43,20,accent)
   line(ridge,10,paper);line(ridge,3.2)
   line('M-72 5 L-39 -7 L-24 -15 L-8 -12 L8 -18 L33 -12 L54 -20 L74 0',3)
   line('M-64 9 L-41 2 L-25 -9 L-14 -1 L6 -10 L16 -6 L40 -9 L62 -1',1.7)
   text('CUENCA',1,26,'55px Title',153)
   line('M-63 51 H63 M-45 58 H45',2)
   step(13,j=>dot((j-6)*6,65,1.4,accent))
   line('M-48 -41 Q-41 -43 -36 -37 Q-33 -49 -21 -48',3)
   star(-12,-57,8)
 }else if(id===2){
   // Water arcs mirror the shallow ring around the splash fountain.
   both(()=>{
     line('M4 26 Q5 -85 27 -46 Q32 -36 27 -22 M10 24 Q20 -34 52 -17 Q63 -12 66 6',3.8)
     line('M6 26 Q14 -47 21 -32 M22 24 Q42 -12 56 8',2.5,accent)
     fill('M21 -65 C28 -75 30 -63 25 -59Z',accent)
     dot(29,-13,3,accent);dot(64,16,2);dot(49,-36,3);star(45,-31,7)
   })
   fill('M0 -70 Q10 -51 0 -44 Q-9 -51 0 -70',accent)
   line('M-30 20 C-91 23 -87 43 0 43 C87 43 91 23 30 20 M-69 39 Q0 65 69 39 M-46 55 Q0 69 46 55',3.7)
   line('M-40 30 Q-26 25 -13 31 T13 31 Q26 25 40 30 M-30 65 Q0 71 30 65',2.7,accent)
 }else if(id===3){
   fill('M-34 -56 L34 -56 C16 -31 52 -36 52 0 Q51 38 26 53 L25 62 H-25 L-26 53 Q-51 38 -52 0 C-52 -36 -16 -31 -34 -56')
   line('M-34 -61 H34 M-26 66 H26',4,accent)
   both(()=>{
      line('M33 -42 C74 -61 77 -15 48 -10',6)
      line('M34 -36 C62 -52 62 -24 52 -19',2,accent)
      star(60,19,10)
   })
   line('M-41 -17 Q0 -10 41 -17 M-46 -11 Q0 -4 46 -11 M-40 23 Q0 31 40 23 M-37 29 Q0 37 37 29 M-25 -48 H25 M-22 55 H22',2.8,paper)
   for(const [cy,r,n] of [[9,13,3],[42,6,5],[-34,7,5]]){
     step(n,j=>{
       const x=(j-(n-1)/2)*(n===3?28:11)
       c.save();c.translate(x,cy)
       if(n===3){
          step(8,i=>{c.rotate(PI/4);fill('M0 -13 Q7 -7 0 -2 Q-7 -7 0 -13',paper)})
          dot(0,0,4,accent)
       }else fill('M-5 0 L0 -6 L5 0 L0 6Z',paper)
       c.restore()
     })
   }
 }else if(id===4){
   fill('M-73 -24 L-46 -53 H46 L73 -24Z')
   step(12,j=>line('M'+(j*7.8-43)+' -50 L'+(j*11.1-61)+' -28',2,paper))
   box(-75,-21,150,5,accent)
   step(3,j=>{
     const x=(j-1)*45
     c.save();c.translate(x,0)
     box(-20,-14,40,20)
     step(4,i=>box(i*9-15,-12,3,16,paper))
     line('M-20 49 V31 A20 20 0 0 1 20 31 V49',5)
     box(-16,28,32,7,accent)
     for(let k=-12;k<=12;k+=8)dot(k,35,4,accent)
     box(-12,39,24,10);box(-2,39,3,10,paper)
     c.restore()
   })
   box(-76,7,152,4);box(-61,54,122,4);box(-45,62,90,3,accent)
   star(0,-68,9);star(-27,-66,5);star(27,-66,5)
 }else{
   const cornice=(y,n)=>box(-n,y,2*n,4)
   line('M0 -76 V-61 M-5 -71 H5',3,accent)
   fill('M-17 -43 L-12 -50 Q-12 -62 0 -62 Q12 -62 12 -50 L17 -43')
   line('M0 -58 V-47',2,paper)
   cornice(-40,21);box(-17,-36,34,31)
   dot(0,-21,11,paper);dot(0,-21,2);line('M-1 -27 L0 -21 L6 -18',2.2)
   cornice(-6,24);box(-21,-2,42,36);cornice(34,28)
   both(()=>{
     fill('M6 30 V11 A5 5 0 0 1 16 11 V30Z',paper)
     step(4,j=>box(7,14+4*j,8,1.4))
     fill('M27 16 Q43 50 72 32 V50 H27')
     box(39,39,4,10,paper)
     line('M26 8 Q44 41 69 24',3,accent)
     star(44,-16,12)
   })
   box(-57,51,114,7);box(-47,61,94,4,accent)
   fill('M-11 59 V48 A11 11 0 0 1 11 48 V59',paper)
   box(-2,39,4,20)
 }
}
export function emblem(c,i,x,y,r,es=false,dormant=false){
 c.save();c.translate(x,y);c.scale(r/125,r/125)
 const [ink,accent]=dormant?['#83908c','#a0a295']:palette[i]
 const {dot,star}=mark(c,ink,accent)
 dot(0,0,120,ink);dot(0,0,115,paper)
 for(let j=0;j<88;j++){
   c.rotate(tau/88)
   dot(0,-110,1.6,j%4?ink:accent)
 }
 dot(0,0,105,ink);dot(0,0,102,paper)
 dot(0,0,80,ink);dot(0,0,78,paper)
 star(-91,0,8);star(91,0,8)
 for(const [top,s] of [[true,titles[+es][i]],[false,labels[i]]]){
   c.save()
   c.font='16px Strong';c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
   const size=[...s].map(ch=>c.measureText(ch).width+3.5)
   let pen=-size.reduce((a,b)=>a+b,0)*.5
   for(let n=0;n<s.length;n++){
     c.save()
     c.rotate((top?1:-1)*(pen+.5*size[n])/91)
     c.fillText(s[n],0,top?-91:91)
     pen+=size[n];c.restore()
   }
   c.restore()
 }
 illustration(c,i,ink,accent)
 c.restore()
}
export function atlasPrint(es=false){
 const out=document.createElement('canvas')
 out.width=3000;out.height=2100
 const c=out.getContext('2d')
 const {box,text,dot}=mark(c,navy,'#a65f2e')
 const ochre='#be6428'
 box(0,0,3000,2100,'#f8edd3')
 let seed=73
 const rand=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
 for(let j=0;j<72000;j++)box(rand()*3000,rand()*2100,1+rand()*4,.8+rand()*2,rand()<.62?'#9d722816':'#fffef87a')
 box(97,90,2806,7);box(97,1997,2806,7)
 for(let s of [-1,1]){
    c.save();c.translate(1500+s*1399,1048)
    box(-3,-955,6,1910);box(-22*s,-909,3,1818)
    c.restore()
 }
 box(122,133,2756,2);box(122,1961,2756,2)
 box(195,209,112,32,'#efb615');box(195,241,112,16,'#15577d');box(195,257,112,16,'#bc3c27')
 c.textAlign='left';c.textBaseline='alphabetic';c.font='166px Title';c.fillStyle=navy;c.fillText('CUENCA',341,298)
 c.font='64px Impacta';c.fillStyle=ochre;c.fillText('ECUADOR',867,303)
 c.textAlign='right';c.fillStyle=navy;c.font='90px Title';c.fillText('PLAZA DE SAN FRANCISCO',2804,262)
 c.font='32px Strong';c.fillStyle=ochre;c.fillText(es?'SEIS SELLOS DEL CENTRO HISTÓRICO':'SIX STAMPS FROM THE HISTORIC CENTER',2800,320)
 box(184,366,2632,3,navy)
 const captions=es?['Forja cuencana','Letras de Cuenca','Pileta de San Francisco','Cerámica del Azuay','Portales de San Francisco','Iglesia de San Francisco']:['The ironworker’s grille','The letters of Cuenca','The San Francisco fountain','Pottery of Azuay','The market arcades','Iglesia de San Francisco']
 for(let i=0;i<6;i++){
   const x=630+i%3*870,y=707+Math.floor(i/3)*716
   c.save();c.translate(x,y);c.rotate((rand()-.5)*.09)
   emblem(c,i,0,0,304,es)
   c.restore()
   text(two(i+1),x,y+316,'38px Impacta',90,ochre)
   text(captions[i],x,y+366,'40px Barlow',761)
   for(const s of [-1,1])box(x+s*130-64,y+316,128,2,'#ae9975')
 }
 box(184,1851,2632,3)
 c.font='37px Strong';c.fillStyle=navy
 c.textAlign='left';c.fillText('AFTERSHOCK     /     CUENCA',185,1907)
 c.textAlign='right';c.fillText(credit,2815,1907)
 for(let j=0;j<5;j++)dot(1468+16*j,1907,5,j%2?navy:ochre)
 return out
}
