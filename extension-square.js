import {artisan,white,shell,beige,stone,ash,ink,onyx,slate,wood,oak,copper,bronze,gold,jade,rust,sides,tau} from './extension-geometry.js'
import {plazaLamps} from './extension-lamps.js'
import {aguirre,cordova,poolX as X,poolD as D,poolR as R,plazaHeight,plazaLevel as H,eachStep,streetHeight} from './extension-plan.js'
const {sin,cos,abs,max,min,PI}=Math
const stoneBand=0xbaa08a, pale=0xe3d0b7, granite=0x88827a, charcoal=0x424446,steel=0x797772
const divide=85.66,edge=7.04

// Paving lines continue across patch boundaries in projected metres. The
// centre has an actual opening so the three steps descend into the splash pad.
export function paving(materials){
 const g=artisan('Adoquines',materials,1782)
 const {face,flat,turn,frame,box,r}=g
 function pave(q,c=white,k=1){
   const uv=q.flatMap(([x,d])=>[(x+.033*d)*.221,(d-.033*x)*.254])
   face(q,c,k,'pavers',uv)
 }
 const rect=(x,t,a,b,y,c,k)=>pave([[x,a,y],[t,a,y],[t,b,y],[x,b,y]],c,k)
 function strip(x,t,d,b,y,c,k=1){
   face([[x,d,y],[t,d,y],[t,b,y],[x,b,y]],c,k)
 }
 // The pedestrian ramp is only 14.5 cm over 24.9 m. Keep the edges of
 // the convent and the opposite corner continuous with the existing paving.
 const A=60.76
 for(const [v,w,c,k] of [[-46,-42.72,0xffd6b5,[.68,.74,.93,.93]],[-42.72,-37.16,white,[.94,1.07,1.07,.94]],[-37.16,-32.4,0xffebd5,[1,1,.72,.64]]]){
   const a=[A,v,plazaHeight(A)],b=[divide,v,plazaHeight(divide)]
   pave([a,b,[divide,w,H],[A,w,plazaHeight(A)]],c,k)
 }
 function grade(x,t,v,w,c,k=1){
   face([[x,v,plazaHeight(x)+.004],[t,v,plazaHeight(t)+.004],
     [t,w,plazaHeight(t)+.004],[x,w,plazaHeight(x)+.004]],c,k)
 }
 for(const d of [-42.72,-37.16]){
   grade(A,divide,d-.12,d+.12,granite,.73)
   grade(A,divide,d-.216,d-.122,stoneBand)
   grade(A,divide,d+.123,d+.221,stoneBand)
 }
 for(let x=61.18;x<divide;x+=4.64)grade(x,x+.134,-42.6,-37.29,0x84786e)
 for(let x=62.89;x<84;x+=8.06){
   grade(x,x+.524,-42.58,-42.136,ink)
   for(let n=0;n<7;n++){
     const p=x+.042+n*.068
     flat(p,-42.35,plazaHeight(p)+.011,.042,.406,charcoal)
   }
 }
 face([[A,-45.7,-.015],[A,-33.02,-.015],[A,-33.02,.065],[A,-45.7,.065]],ash)
 // Northern side and feathered edge with the slightly oblique façades.
 rect(82.42,divide,-155.77,-45.82,H,0xf6e9dd,[.56,.75,.77,.61])
 rect(divide,X-edge,-155.77,-33.41,H,0xf8eee6,[.74,1,1,.74])
 rect(X-edge,X+edge,-155.77,D-edge,H,0xfff9ed)
 rect(X-edge,X+edge,D+edge,-33.41,H,0xfff9ed)
 rect(X+edge,130,-155.77,-33.41,H,0xfff6e9)
 // Presidente Córdova, its curbs, and the small church forecourt.
 function row(d,j,y){return [cordova(d)+j,d,y]}
 const breaks=[-155.77,-148.54,-126.22,-98,-74.078,-49,-37,-31.08]
 for(let i=1;i<breaks.length;i++){
   const a=breaks[i-1],b=breaks[i]
   const edge=b> -74.09?185:156
   pave([[130,a,H],row(a,-2.19,H),row(b,-2.19,H),[130,b,H]],0xfff9ed)
   pave([row(a,2.19,H),[edge,a,H],[edge,b,H],row(b,2.19,H)],0xfff9ed)
   pave([row(a,-2.19,.13),row(a,2.19,.13),row(b,2.19,.13),row(b,-2.19,.13)],0xd6c9bd,[.76,.76,.78,.78])
   for(const s of sides){
     face([row(a,s*2.19,.13),row(a,s*2.19,H),row(b,s*2.19,H),row(b,s*2.19,.13)],ash,.81)
     face([row(a,s*2.19,H+.004),row(a,s*2.426,H+.004),row(b,s*2.426,H+.004),row(b,s*2.19,H+.004)],stoneBand)
     face([row(a,s*2.03,.134),row(a,s*2.18,.134),row(b,s*2.18,.134),row(b,s*2.03,.134)],charcoal,.7)
   }
 }
 for(let d=-148.04;d< -37.06;d+=4.87){
   const x=cordova(d)
   if(d< -131||d> -119&&d< -75||d> -52&&d< -43){
     face([[x-1.97,d,.138],[x-1.866,d,.138],[x-1.799,d+1.612,.138],[x-1.906,d+1.612,.138]],0xe2c066)
   }
 }
 for(let d of [-126.22,-70.14,-44.38])for(let j=-2;j<=2;j++){
   const k=d+j*.793
   strip(cordova(k)-1.728,cordova(k)+1.729,k,k+.431,.138,0xf1e2c4,.711+r()*.21)
 }
 // Thin inlaid borders, long drainage channels and narrow tactile strips.
 for(const x of [89.2,98.23,102.57,119.57,129.719]){
   const a=x>103&&x<120?-145.37:-147.84
   strip(x-.164,x+.164,a,-43.903,H+.004,0x997f6e,.94)
   strip(x-.088,x+.088,a,-43.903,H+.007,pale,.92)
 }
 for(const d of [-148.019,-135.61,-126.15,-116.16,-103.953,-89.426,-81.638,-62.823,-47.997,-43.808]){
   strip(85.804,cordova(d)-2.54,d-.098,d+.098,H+.011,stoneBand)
   strip(85.804,cordova(d)-2.54,d-.028,d+.028,H+.013,pale)
 }
 for(let x of [98.538,130.025]){
   for(let i=0;i<44;i++){
     const d=-146+i*2.297
     strip(x,x+.107,d,d+2.2,H+.007,slate)
     strip(x+.032,x+.061,d,d+2.2,H+.011,onyx)
   }
 }
 for(let [x,d] of [[106.87,-85.68],[104.51,-117.19],[127.32,-129.59],[92.784,-52.57],[143.49,-67.24],[110.24,-44.146],[167.47,-46.442]]){
   turn(x,d,H,[[0,.348],[.006,.351,slate],[.007,.311,beige],[.009,.276,ink],[.011,.255,charcoal],
     [.012,.135,slate],[.013,.11,granite],[.013,0,slate]],18)
   for(const s of sides)flat(x+s*.182,d,H+.016,.028,.104,onyx)
 }
 // Pool coping, three worn concentric risers and a bed of set stone.
 const N=96
 const pos=(i,r,y)=>[X+cos(tau*i/N)*r,D+sin(tau*i/N)*r,y]
 const outer=i=>pos(i,edge/max(abs(cos(tau*i/N)),abs(sin(tau*i/N))),H)
 for(let i=0;i<N;i++){
   pave([pos(i,R+.468,H),outer(i),outer(i+1),pos(i+1,R+.468,H)],0xfff9ed)
   const tint=r()
   for(const [p,q,c] of [[.381,.468,0xcab09b],[.328,.38,0x7d756a],[.049,.327,0xcbb6a0],[0,.049,0xd8c1ae]]){
     face([pos(i,R+p,H),pos(i,R+q,H),pos(i+1,R+q,H),pos(i+1,R+p,H)],c,.82+tint*.31)
   }
   for(let k=0;k<3;k++){
     const a=R-.266*k,y=H-eachStep*k,h=y-eachStep
     face([pos(i,a,y),pos(i+1,a,y),pos(i+1,a,h),pos(i,a,h)],ash,[.9,.9,.46,.46])
     const p=k===2?.715:.266
     face([pos(i,a-p,h),pos(i,a,h),pos(i+1,a,h),pos(i+1,a-p,h)],k===2?0x77716c:0xb3a093,
       [.856+tint*.22,.681,.691,.876+tint*.2])
     face([pos(i,a-.005,h+.002),pos(i,a-.132,h+.002),pos(i+.054,a-.132,h+.002),pos(i+.054,a-.005,h+.002)],granite)
   }
 }
 return g.finish()
}

export function faroles(materials){
 const g=artisan('Faroles',materials,4229)
 const {box,turn,rod,frame,contact,face}=g
 for(let k=0;k<plazaLamps.length;k++){
   const [x,d,h]=plazaLamps[k],y=streetHeight(x,d)
   contact(x,d,y+.016,1.17,1.17)
   // Thin silver standards, cast base and a canted rectangular LED head.
   turn(x,d,y,[[0,.184],[.171,.184,slate],[.251,.127,steel],[.326,.112,granite],
    [.352,.114,slate],[.428,.067,ash],[h-y-.068,.043,granite],[h-y+.23,.057,steel],[h-y+.236,0,ash]],8)
   frame(x,d,k<8?1:0,k<8?0:1,()=>{
     for(const s of sides){
       rod([0,0,h-.109],[.481*s,0,h+.138],.037,steel)
       box(.572*s,0,h+.113,.425,.198,.091,slate)
       const a=.399*s,b=.759*s
       face([[a,-.081,h+.108],[b,-.081,h+.108],[b,.081,h+.108],[a,.081,h+.108]],0xffefd6,1,'lamp')
     }
   })
 }
 return g.finish()
}

export function fixtures(materials){
 const g=artisan('Paseo',materials,7119)
 const {flat,box,turn,contact,panel,frame,face,rod,r}=g
 function bollard(x,d){
   contact(x,d,H+.014,.929,.923)
   turn(x,d,H,[[0,.119],[.035,.144,onyx],[.103,.129,slate],[.429,.089,charcoal],
     [.494,.099,beige],[.53,.104,slate],[.626,.1,charcoal],[.683,.037,steel],[.687,0,steel]],8)
 }
 for(let x=89.34;x<=133.8;x+=3.26)bollard(x,aguirre(x)+3.02)
 bollard(136.62,-37.34)
 for(let x=89;x<132;x+=3.23)bollard(x,-147.23)
 for(let d=-144.69;d< -48;d+=3.511)if(abs(d+126.2)>3.7&&abs(d+72)>3.91)bollard(cordova(d)-2.97,d)
 for(let x=145.54;x<181;x+=3.518)bollard(x,-44.86)
 // Public seating, rough-sawn timber covers and deep metal planter liners.
 function seat(x,d,direction){
   const y=streetHeight(x,d)
   frame(x,d,cos(direction),sin(direction),()=>{
     contact(0,0,y+.016,3.32,1.42)
     for(let s of sides){
       box(s*.771,0,y,.32,.51,.443,granite)
       box(s*.771,0,y+.064,.338,.556,.282,0x8a705d)
       for(let j=0;j<5;j++)box(s*.73,-.289+j*.144,y+.411,.018,.018,.104,ink)
     }
     for(let i=-2;i<=2;i++){
       box(0,i*.118,y+.431,2.147,.109,.068,i%2?0xb07449:0xcd8e5b)
       for(let s of sides)flat(s*.762,i*.118,y+.503,.019,.02,slate)
     }
   })
 }
 function pot(x,d,size){
   const y=streetHeight(x,d)
   contact(x,d,y+.015,size*1.92,size*1.89)
   box(x,d,y,size*.844,size*.844,.572,slate)
   for(let k=0;k<4;k++){
     const a=k*PI*.5
     frame(x,d,cos(a),sin(a),()=>{
       for(let i=0;i<4;i++)box(0,-size*.447,y+.076+i*.133,size*.944,.057,.126,i%2?0xab6d40:0xc48254)
       box(0,-size*.446,y+.6,size*.958,.051,.064,bronze)
       for(const s of sides)box(s*size*.406,-size*.48,y+.092,.022,.019,.491,ink)
     })
   }
   flat(x,d,y+.607,size*.839,size*.839,0x3a2a27)
   for(let i=0;i<57;i++){
     const a=i*2.3999,q=(.181+r()*.33)*size,h=.293+r()*.55
     const t=[x+cos(a)*q,d+sin(a)*q,y+.487+h]
     const b=[x+.147*cos(a),d+.147*sin(a),y+.614]
     const u=x+.887*q*cos(a),v=d+.887*q*sin(a),z=y+.479+.84*h
     face([b,[u-.061*sin(a),v+.061*cos(a),z],t,[u+.076*sin(a),v-.076*cos(a),z]],
       [0x506445,0x779048,0x365137,0x7e974d,0x93a561][i%5],[.32,.805,1,.751])
     if(i%4===0){
       const [X,D,Y]=t
       for(let j=0;j<3;j++){
         const m=j*PI/3
         face([[X-.06*cos(m),D-.06*sin(m),Y],[X,D,Y+.04],[X+.06*cos(m),D+.06*sin(m),Y],[X,D,Y-.05]],
           i%8?0xf1d470:0xc24840)
       }
     }
   }
 }
 for(const [x,d,a] of [
   [100,-84.4,PI/2],[100,-107.18,PI/2],[118.29,-107.68,PI/2],[117.6,-84.49,PI/2],
   [111.72,-60.71,0],[102.44,-130.89,0],[150.46,-71.55,.072],[174.22,-47.29,0]
 ])seat(x,d,a)
 for(const [x,d] of [
   [100,-86.21],[100,-109.07],[118.29,-109.37],[117.6,-86.17],[113.52,-60.71],[100.57,-130.89],
   [104.36,-130.89],[90.85,-55.36],[137.22,-57.34],[136.65,-67.91],[146.31,-71.622],
   [152.24,-71.644],[161.86,-48.68],[172.34,-47.44],[125.59,-77.14],[126.72,-63.14]
 ])pot(x,d,1.023)
 // Compact street signals placed at the two mapped crossings.
 for(const [x,d] of [[143.88,-38.23],[138.16,-44.61],[133.64,-149.45],[139.06,-154.19]]){
   turn(x,d,.102,[[0,.163],[.42,.131,ink],[.45,.067,slate],[3.726,.062,slate],[3.84,.109,ink],[3.99,0,slate]],8)
   frame(x,d,d< -50?-1:1,.08,()=>{
     box(0,0,2.737,.399,.231,1.01,ink)
     for(let k=0;k<3;k++){
       const y=2.933+.314*k
       for(let j=0;j<10;j++){
         const p=j=>[cos(tau*j/10)*.124,-.117,y+sin(tau*j/10)*.125]
         face([[0,-.118,y],p(j),p(j+1)],k===2?0xe4342b:k===1?0x623119:0x164e35,k===2?1:.48,k===2?'lamp':'stone')
       }
       box(0,-.199,y+.143,.321,.219,.024,onyx)
     }
   })
 }
 return g.finish()
}
