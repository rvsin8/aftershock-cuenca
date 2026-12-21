// Iglesia de San Francisco, OSM 673333866. Its door faces Padre Aguirre,
// not the centre of the market. The portals, ogees, coloured plaster,
// lantern and twin sound openings follow the two Wikimedia street views.
import {
  artisan,stone,white,shell,beige,ash,shadow,wood,oak,slate,ink,copper,
  bronze,gold,jade,rust,onyx,pink,sides,tau
} from './extension-geometry.js'
const {PI,sin,cos,hypot}=Math
const coral=0xbd6049,rose=0xd09172,pearl=0xfffcf3,grey=0xc9bdb3,black=0x171619
const A=[175.87,-56.36],B=[156.69,-55.21],C=[155.49,-74.13]
const width=hypot(A[0]-B[0],A[1]-B[1])
const mould=[[0,0],[.095,.122,beige],[.158,.153,white],[.219,.12,shell],[.346,.28,white],
 [.381,.293,ash],[.454,.35,white],[.524,.38,pearl],[.551,.016,white]]
const jamb=[[0,.06],[.101,.18,stone],[.181,.209,white],[.242,.174,shell],[.38,.23,pearl],[.406,.073,beige]]
function portalKit(g){
 const {face,box,panel,trim,rod,arc,vault,band,turn}=g
 function pilaster(x,v,y,height,w,decoration){
   const a=w*.5
   trim(x,v-.126,y,w,.15,height,white)
   trim(x,v-.245,y+.27,w*.68,.129,height-.68,pearl)
   trim(x,v-.346,y,w*1.207,.37,.247,stone)
   trim(x,v-.306,y+.236,w*1.112,.315,.117,shell)
   const Y=y+height
   trim(x,v-.329,Y-.584,w*1.153,.343,.095,shell)
   trim(x,v-.26,Y-.49,w*1.104,.273,.386,decoration?rose:pearl)
   if(decoration)for(let i=-2;i<=2;i++){
     const u=x+i*a*.396
     face([[u-a*.128,v-.35,Y-.477],[u+a*.132,v-.35,Y-.477],
       [u+a*.166,v-.36,Y-.136],[u,v-.284,Y-.155]],white)
     face([[u-a*.128,v-.35,Y-.477],[u-a*.152,v-.36,Y-.148],[u,v-.284,Y-.155]],shell)
   }
   trim(x,v-.375,Y-.134,w*1.228,.391,.114,white)
   trim(x,v-.39,Y-.033,w*1.416,.402,.103,pearl)
 }
 function fan(x,v,y,r,n=6,glass=false){
   arc(x,v,y,0,r,glass?0x416562:ink,18)
   for(let k=1;k<n;k++)rod([x,v-.031,y],[x+r*cos(PI*k/n),v-.031,y+r*sin(PI*k/n)],.027,glass?beige:oak,4,.043)
   arc(x,v-.064,y,0,r*.303,glass?jade:rose,10)
 }
 function clerestory(x,v,y,r,h){
   const d=v-.019
   panel(x,d,y,2*r,h,jade,.95,'glass')
   arc(x,d,y+h,0,r,0x466a67,10)
   vault(x,d,y+h,y,r,[[0,0],[.097,.13,beige],[.186,.17,pearl],[.256,.013,white]],10)
   trim(x,d-.14,y-.166,2*r+.32,.224,.221,beige)
   trim(x,d-.081,y,.044,.09,h+r,beige)
   trim(x,d-.081,y+h*.68,r*2,.09,.044,beige)
 }
 function pediment(x,d,y,w,h,key){
   const a=w/2
   face([[x-a,d,y],[x+a,d,y],[x,d,y+h]],rose)
   face([[x-a*.807,d-.026,y+.074],[x+a*.807,d-.026,y+.074],[x,d-.026,y+h*.895]],coral)
   trim(x,d-.29,y-.15,w+.235,.32,.158,pearl)
   for(let s of sides){
     const end=x+a*s
     for(const [dist,z,k,c] of [[.19,0,.19,shell],[.262,.143,.105,white],[.143,.274,.074,beige]]){
       face([[end,d-dist,y+z],[x,d-dist,y+h+z],[x,d-dist,y+h+z+k],[end,d-dist,y+z+k]],c)
       face([[end,d-dist,y+z+k],[x,d-dist,y+h+z+k],[x,d+.04,y+h+z+k],[end,d+.04,y+z+k]],white)
       face([[end,d-dist,y+z],[x,d-dist,y+h+z],[x,d+.04,y+h+z],[end,d+.04,y+z]],stone)
     }
     face([[end,d,y],[x,d,y+h],[x,d+1.12,y+h],[end,d+1.12,y]],ash)
   }
   if(key)panel(x,d-.053,y+.146,w*.373,h*.552,white,1,key)
 }
 function stonebase(L){
   for(let i=0,n=Math.ceil(L/3.7);i<n;i++){
     panel(L*(i+.5)/n,-.018,.047,L/n,1.91,0xb2a59b,[.54,.54,.91,.91],'courses')
   }
   trim(L/2,-.096,1.982,L,.12,.117,grey)
   trim(L/2,-.142,2.1,L+.072,.161,.074,white)
 }
 function wicket(x,d,y,r,h){
   panel(x,d-.131,y,r*2,h,steel,.83,'glass')
   fan(x,d-.131,y+h,r,6,true)
   vault(x,d-.177,y+h,y,r,[[0,.021],[.063,.065,jade],[.118,.043,white],[.21,.124,white],[.258,.006,beige]],12)
   for(let j=-2;j<=2;j++)trim(x+r*.353*j,d-.212,y,.036,.082,h,jade)
   for(let j=1;j<=4;j++)trim(x,d-.224,y+j*h*.25,r*2,.095,.041,beige)
   trim(x,d-.265,y-.117,2*r+.46,.262,.153,stone)
   trim(x,d-.239,y+h-.041,2*r+.27,.2,.089,jade)
 }
 const steel=0xa8cabf
 function portal(x,d,width,H){
   const r=width/2,h=H-r
   trim(x,d-.185,.074,width+.46,.201,h,black)
   panel(x,d-.203,.234,width*.934,h-.237,0xb09a81,.96,'door2')
   fan(x,d-.195,h,r,7)
   vault(x,d-.258,h,.104,r,jamb)
   for(const s of sides){
     const p=x+s*(r+.277)
     trim(p,d-.611,.097,.602,.656,1.872,ash)
     trim(p,d-.646,1.951,.687,.657,.117,grey)
     trim(p,d-.665,h-.134,.666,.677,.178,shell)
     trim(x+s*.122,d-.245,1.315,.097,.116,.391,bronze)
     trim(x+s*.122,d-.272,1.36,.047,.132,.312,gold)
   }
   trim(x,d-.424,h-.053,width+.332,.112,.109,wood)
   trim(x,d-.513,H-.08,.375,.516,.649,stone)
   trim(x,d-.541,H+.386,.517,.56,.183,white)
 }
 function rail(x,d,y,L,n){
   for(const t of [0,.756])trim(x,d-.121,y+t,L,.28,.172,white)
   for(let i=0;i<n;i++){
     const a=x+L*((i+.5)/n-.5)
     const f=i%6===2
     trim(a,d-.064,y+.165,f?.289:.077,.19,.61,f?white:grey)
     if(!f)trim(a,d-.114,y+.267,.142,.195,.222,shell)
   }
 }
 return {fan,clerestory,pediment,stonebase,portal,wicket,pilaster,rail}
}

export function iglesia(materials){
 const g=artisan('Iglesia',materials,4319)
 const {face,box,panel,trim,rod,arc,vault,band,turn,frame,edge}=g
 const {clerestory,pediment,stonebase,portal,wicket,pilaster,rail}=portalKit(g)
 edge(A,B,L=>{
   const x=L*.5
   box(x,25.4,0,L,50.8,10.87,0xfff7ea)
   // Upper nave and pitched clay roof between the raised stone parapets.
   box(x,26,10.8,10.8,48,3.9,pearl)
   for(const s of sides){
     const u=x+s*5.58
     face([[u,2,14.81],[x,2,17.26],[x,52,17.26],[u,52,14.81]],0xe9c8a8,1,'roof',[0,0,1.6,0,1.6,13,0,13])
     face([[u,2,14.81],[x,2,17.26],[x,2,14.81]],pearl)
     face([[u,52,14.81],[x,52,17.26],[x,52,14.81]],pearl)
   }
   frame(L,0,0,1,()=>{
     trim(24.5,-.016,0,49,.042,10.88,white)
     band(25.3,.014,10.428,50.61,mould,true)
     for(let i=0;i<6;i++){
       const p=5.3+7.75*i
       const d=4.07
       arc(p,d,11.23,0,2.19,shell,14,.97)
       vault(p,d,11.23,10.98,2.19,[[0,0],[.086,.124,grey],[.19,.194,white],[.241,0,shell]],14,.97)
       for(let k=-1;k<=1;k++)clerestory(p+1.346*k,d,11.02,.397,k?1.228:1.842)
     }
     band(25.8,4,13.644,47.9,mould,true)
     rail(25.8,4.123,14.22,47.8,104)
     for(let i=0;i<11;i++){
       const p=2.19+4.707*i
       box(p,4.043,14.1,.481,.597,1.132,pearl)
       turn(p,4.021,15.23,[[0,.049],[.148,.136,ash],[.282,.024,stone]],6)
     }
     // A low row of terracotta pantiles sheds water over the north aisle.
     face([[1,-.188,10.915],[50,-.188,10.915],[50,4.244,11.387],[1,4.244,11.387]],0xf4d0bb,1,'roof',[0,0,14,0,14,1.3,0,1.3])
   })
   // Lower east portal and pilaster bays.
   panel(x,-.04,.03,L,10.846,white,[.63,.63,1,1])
   stonebase(L)
   band(x,-.091,8.9,L,mould,true)
   for(let s of sides){
     for(let off of [3.108,4.233,8.59])pilaster(x+s*off,-.17,2.074,6.83,.83,true)
     portal(x+s*6.261,-.114,1.959,4.083)
     wicket(x+s*6.261,-.196,5.484,.626,1.569)
     pediment(x+s*6.261,-.415,7.89,2.211,.48)
     trim(x+s*6.57,-.22,9.681,4.357,.209,.662,rose)
   }
   portal(x,-.096,3.573,6.287)
   wicket(x,-.15,7.151,.759,.663)
   pediment(x,-.482,9.517,7.612,1.868)
   band(x,0,10.55,L,mould,true)
   const t=19
   // Clock tower above the paired aisles. Four independently oriented
   // sides keep the same masonry readable from the square and the roofs.
   frame(x,3.365,1,0,()=>{
     box(0,0,9.86,6.314,6.312,16.493,white)
     for(let i=0;i<4;i++){
       const a=i*PI/2,n=cos(a),m=sin(a)
       frame(m*3.161,-n*3.161,n,m,()=>{
         trim(0,-.054,10.78,6.36,.08,5.51,white)
         for(const s of sides){
           pilaster(2.527*s,-.114,10.65,5.416,.754,true)
           pilaster(2.393*s,-.097,16.69,8.254,.683,true)
           pilaster(2.967*s,-.127,16.69,8.254,.413,true)
           trim(2.393*s,-.352,17.435,.224,.037,6.51,rose)
         }
         // Oculus in relief above the tympanum.
         for(let j=0;j<2;j++)g.transform(([u,d,y])=>[u,d,j===0?y:26.69-y],()=>{
           arc(0,-.067,13.345,0,1.429,ink,22)
           vault(0,-.09,13.345,13.345,1.413,[[0,.04],[.11,.169,shell],[.226,.122,rose],
             [.323,.243,white],[.418,.261,pearl],[.47,.02,beige]],20)
         })
         // Rectangular UV clipping is masked by the raised circular surround.
         const uv=g.art('tracery')
         for(let k=0;k<28;k++){
           const p=j=>[cos(j*tau/28),sin(j*tau/28)]
           const q=[[0,0],p(k),p(k+1)]
           face(q.map(([a,b])=>[a*1.467,-.186,13.345+b*1.467]),white,.62,'atlas',q.flatMap(([a,b])=>[(uv[2]+uv[0]+a*(uv[2]-uv[0]))/2,(uv[5]+uv[1]+b*(uv[5]-uv[1]))/2]))
         }
         band(0,-.107,15.816,6.281,mould)
         trim(0,-.416,16.346,6.796,.627,.217,stone)
         trim(0,-.389,16.567,6.768,.501,.116,coral)
         trim(0,-.24,16.674,6.431,.47,.179,white)
         for(const s of sides){
           const u=.899*s
           trim(u,-.059,17.51,1.473,.123,2.96,black)
           arc(u,-.08,20.467,0,.747,black,14)
           vault(u,-.103,20.467,17.506,.742,[[0,.116],[.081,.163,beige],[.174,.237,white],[.241,.023,shell]],13)
           for(let k=0;k<16;k++)trim(u,-.147,17.56+.179*k,1.463,.097,.04,0x382e2b)
           trim(u,-.172,17.216,1.451,.206,.215,rose)
         }
         vault(0,-.11,22.21,20.67,1.731,[[0,.028],[.102,.148,white],[.18,.166,shell],[.259,.082,rose],[.33,0,coral]],16)
         turn(0,-.221,17.55,[[0,.249],[.229,.251,grey],[.319,.173,white],[2.613,.147,white],[2.81,.255,beige],[2.938,.277,white]],9)
         const d=g.art('dial')
         for(let k=0;k<32;k++){
           const p=j=>[cos(j*tau/32),sin(j*tau/32)]
           const q=[[0,0],p(k),p(k+1)]
           face(q.map(([a,b])=>[a*1.042,-.123,22.676+b*1.042]),white,1,'atlas',q.flatMap(([a,b])=>[(d[2]+d[0]+a*(d[2]-d[0]))/2,(d[5]+d[1]+b*(d[5]-d[1]))/2]))
           const R=(v,k)=>[v*cos(k*tau/32),-.185,22.676+v*sin(k*tau/32)]
           face([R(1.008,k),R(1.105,k),R(1.105,k+1),R(1.008,k+1)],coral)
         }
         band(0,-.068,24.817,6.152,mould)
         trim(0,-.238,25.367,6.465,.437,.61,rose)
         panel(0,-.248,25.386,5.989,.566,pearl,1,'latín')
         trim(0,-.304,25.97,6.749,.6,.239,shell)
         for(let k=-8;k<=8;k++)trim(.396*k,-.474,26.196,.18,.52,.193,white)
         pediment(0,-.39,26.44,6.91,1.713)
         for(let j=0;j<11;j++){
           const u=(j-5)*.421
           arc(u,-.432,26.58,0,.104,j%2?ash:coffeeTone,6)
         }
       })
     }
     turn(0,0,26.152,[[0,4.473],[.22,4.586,grey],[1.442,3.307,0x827a70],[2.815,1.348,0x9b9184],[2.971,1.476,white]],8,PI/8,PI/8+tau)
     for(let i=0;i<8;i++){
       const a=i*PI/4
       rod([3.17*cos(a),3.17*sin(a),26.793],[1.322*cos(a),1.322*sin(a),29.063],.084,shell,6)
       frame(sin(a)*1.19,-cos(a)*1.19,cos(a),sin(a),()=>{
         panel(0,0,29.106,1.007,2.041,slate)
         pilaster(.476,-.073,29.09,1.936,.172,false)
         arc(0,-.021,30.463,0,.38,ink,7)
         vault(0,-.044,30.463,29.32,.356,[[0,0],[.074,.093,rose],[.123,.064,white]],8)
       })
     }
     turn(0,0,31.021,[[0,1.292],[.147,1.487,white],[.321,1.477,beige],[.467,1.385,shell],[.956,1.056,slate],
       [1.451,.347,0x82756b],[1.49,.352,white],[1.675,.19,slate],[1.754,.04,gold]],12)
     rod([0,0,32.694],[0,0,34.647],.057,ink,6)
     rod([-.511,0,34.019],[.511,0,34.019],.062,ink)
     rod([0,-.491,34.019],[0,.491,34.019],.062,ink)
     turn(0,0,33.08,[[0,.06],[.12,.166,gold],[.31,.06,bronze]],8)
   })
 })
 // Short public elevation beside the forecourt. The projecting transept
 // stops at the edge of the attached buildings along Presidente Córdova.
 edge(B,C,L=>{
   trim(L/2,-.049,.043,L,.247,9.117,pearl)
   stonebase(L)
   for(const u of [.347,4.325,L-.536])pilaster(u,-.158,2.097,6.25,.681,true)
   for(const u of [5.271,8.163,13.95,17.176])pilaster(u,-.061,2.061,4.213,.528,true)
   wicket(2.261,-.142,2.889,.617,1.856)
   wicket(2.261,-.142,6.322,.58,.703)
   wicket(6.728,-.13,2.753,.626,1.876)
   wicket(15.576,-.13,2.753,.626,1.876)
   portal(11.067,-.162,3.44,5.062)
   pediment(11.067,-.209,7.651,5.28,1.12,'founded')
   band(11.695,-.089,6.319,14.177,mould)
   band(L/2,.014,8.936,L,mould,true)
   rail(2.311,.03,9.497,4.74,14)
   trim(2.311,-.202,8.432,3.817,.252,.341,rose)
   trim(11.702,-.117,7.057,13.787,.213,.184,coral)
   for(let j=0;j<45;j++)trim(4.796+j*.30,-.386,6.711,.104,.462,.181,oak)
   face([[4.571,-.655,6.918],[18.546,-.655,6.918],[18.546,.211,7.263],[4.571,.211,7.263]],white,1,'roof',[0,0,4,0,4,.44,0,.44])
 })
 return g.finish()
}
const coffeeTone=0x624139
