import {portalesBlocks} from './extension-lamps.js'
// Street-side additions sit just forward of the very low detail OSM
// building shells. Keep the original massing and stepped roof line.
import {artisan,white,stone,shell,beige,ash,wood,oak,slate,ink,gold,bronze,blue,rust,jade,maroon,sides,tau} from './extension-geometry.js'
const {sin,cos,PI,round}=Math
const spice=0xbd6034,bluegrey=0x91b5b6,pollen=0xe9bc72,rose=0xdd906d,ivory=0xf9ead4,cream=0xfef1cd,coffee=0x41251d,red=0xa63f31
const facades=[ivory,pollen,0xe8ccb0,bluegrey,0xf4d8bb,0xead8cf,0xf9f2e4,0xc89074]
function shopkit(g){
 const {face,panel,plate,box,flat,trim,band,rod,turn,contact,r}=g
 function cantilever(x,y,w,c){
   const d=-1.017
   for(let j=0;j<9;j++){
     const a=x-w/2+w*j/9,b=a+w/9,k=j%2?cream:c
     face([[a,-.133,y],[a,d,y-.374],[b,d,y-.374],[b,-.133,y]],k)
     face([[a,d,y-.374],[a,d,y-.527],[b,d,y-.527],[b,d,y-.374]],k)
   }
   for(let s of sides){
     const u=x+s*w*.447
     rod([u,-.131,y-.847],[u,d,y-.383],.026,ink)
   }
 }
 function balustrade(x,d,y,w,c){
   for(let i=0;i<12;i++){
     const a=x+w*(i/11-.5),h=i%11===0?.054:.022
     // Fold the iron upright through the light in two facets.
     face([[a-h,d,y],[a,d-.022,y],[a,d-.022,y+.884],[a-h,d,y+.884]],c)
     face([[a+h,d,y],[a,d-.022,y],[a,d-.022,y+.884],[a+h,d,y+.884]],slate)
   }
   trim(x,d-.041,y+.134,w+.069,.092,.051,c)
   trim(x,d-.056,y+.843,w+.108,.121,.078,c)
   for(let s of sides)box(x+s*w/2,d/2,y+.852,.058,-d,.06,c)
 }
 function window(x,y,w,balcony=0,color=wood){
   const h=balcony?2.133:1.87
   trim(x,-.116,y-.105,w+.196,.172,h+.191,ivory)
   panel(x,-.131,y,w,h,white,.85,'glass')
   panel(x,-.144,y,.061,h,color)
   panel(x,-.145,y+h*.733,w,.057,color)
   if(balcony){
     panel(x,-.148,y,w,.57,white,.98,'door0')
     if(balcony===1){
       trim(x,-.818,y-.17,w+.598,.914,.163,stone)
       balustrade(x,-.739,y,w+.45,ink)
     }
   }else trim(x,-.219,y-.104,w+.33,.273,.104,shell)
   trim(x,-.213,y+h+.064,w+.338,.23,.116,white)
 }
 function windowboxes(x,d,y){
   box(x,d,y,.847,.24,.207,rust)
   for(let j=0;j<24;j++){
     const u=x+(r()-.5)*.87,f=d+(r()-.5)*.271,h=y+.275+r()*.203
     face([[u,f,y+.164],[u-.072,f-.056,h-.067],[u,f,h],[u+.065,f+.063,h-.082]],j%2?0x3f6a35:0x798936)
     if(j%2===0)face([[u-.059,f-.042,h],[u,f-.017,h+.061],[u+.048,f,h+.021],[u,f-.068,h-.059]],j%4?0xee4260:0xff9274)
   }
 }
 function shop(x,w,name,k=0,shade=false){
   const W=w*.73
   trim(x,-.073,.187,W+.26,.092,2.993,stone)
   trim(x,-.129,.214,W+.097,.104,2.857,coffee)
   panel(x,-.135,.226,W,2.754,white,1,name==='clothes'||name==='ropa'||name==='otavalo'?'stall'+k%4:'door'+k%6)
   trim(x,-.182,3.137,W+.419,.248,.126,shell)
   trim(x,-.235,.175,W+.354,.252,.132,ash)
   if(name)plate(x,-.16,2.456,Math.min(w*.57,1.656),.496,name)
   if(shade)cantilever(x,3.407,w*.883,[red,blue,jade,maroon][k%4])
 }
 function cornice(L,y,overhang=.557){
   band(L/2,.032,y,L,[[0,0],[.114,.196,cream],[.237,.215,ivory],[.301,overhang,coffee],[.429,overhang,oak],[.451,0,oak]],true)
   face([[0,-overhang,y+.419],[L,-overhang,y+.419],[L,.277,y+.876],[0,.277,y+.876]],white,1,'roof')
 }
 return {window,shop,balustrade,windowboxes,cornice}
}
export function portales(materials){
 const g=artisan('Portales',materials,2105)
 const {edge,face,turn,trim,panel,box,contact,plate,rod,vault,band,r}=g
 const {window,shop,balustrade,windowboxes,cornice}=shopkit(g)
 for(let [a,b,count,n,j] of portalesBlocks)edge(a,b,L=>{
   const c=facades[j],w=L/count
   // The balcony doubles as a covered pedestrian way. Wooden corbels,
   // cast bases and the scalloped arch spring from independent columns.
   panel(L/2,0,.15,L,3.905,c,[.39,.39,.777,.777])
   trim(L/2,-1.803,3.787,L,.122,.414,wood)
   trim(L/2,-1.931,4.149,L,1.972,.183,coffee)
   trim(L/2,-1.975,4.285,L,2.011,.13,oak)
   const H=4.173+(n-1)*3.133
   panel(L/2,-.072,4.22,L,H-4.22,c)
   cornice(L,H-.194,n===2?2:.642)
   for(let i=0;i<=count;i++){
     const u=w*i
     contact(u,-1.581,.232,1.6,1.764)
     turn(u,-1.581,.21,[[0,.273],[.226,.273,ash],[.281,.233,beige],[.533,.232,stone],[.584,.207,shell],
       [.665,.159,wood],[2.356,.151,wood],[2.425,.179,oak],[2.492,.178,beige],[2.55,.24,oak],[2.66,.248,wood]],8,PI/8,PI*2+PI/8)
     trim(u,-1.824,2.791,.453,.49,1.238,wood)
     trim(u,-1.867,2.783,.598,.583,.147,oak)
     trim(u,-1.889,3.92,.478,1.985,.223,coffee)
     if(i===count)continue
     const x=u+w*.5
     vault(x,-1.559,2.829,2.829,w*.472,[[0,-.041],[.021,.263,wood],[.169,.268,oak],[.192,.07,coffee]],14,.553)
     shop(x,w*.94,['otavalo',null,'hats','ropa','artesanias','clothes',null][(i+j*2)%7],(i+j)%4)
     // The wall lamps hang at the centre of the shallow barrel vaults.
     rod([x,-.953,4.153],[x,-.953,3.152],.024,coffee)
     turn(x,-.953,2.836,[[0,.037],[.048,.097,bronze],[.271,.117,0xffdaad],[.292,.158,wood],[.404,.031,slate]],6)
     box(x,-1.07,4.073,.167,2.251,.091,oak)
     for(let k=0;k<9;k++)trim(x+(k-4)*w*.108,-1.081,4.04,.036,1.111,.026,wood)
     balustrade(x,-1.798,4.411,w-.036,coffee)
     if(i%2===0)windowboxes(x-.5,-1.865,4.992)
     for(let k=0;k<n-1;k++){
       const y=4.586+k*3.122
       window(x,y,1.432,k===0?2:0)
       if(!k){
         for(let s of sides)panel(x+s*.965,-.167,y,.371,2.166,white,1,'door3')
         const h=Math.min(7.45,H)
         trim(u,-1.851,4.327,.142,.149,h-4.327,wood)
         trim(x,-1.837,h-.237,w,1.943,.154,oak)
       }
     }
     if(j===1&&i===0)plate(x,-1.983,3.831,2.202,.466,'francisco')
   }
 })
 return g.finish()
}

export function calle(materials){
 const g=artisan('Padre Aguirre',materials,2983)
 const {plate,frame,edge,panel,turn,box,trim,face,contact,rod,arc,vault}=g
 const {window,shop,cornice,windowboxes}=shopkit(g)
 // White-painted side wall of the convent at the flower market.
 edge([49.243,-36.062],[91.629,-36.062],L=>{
    panel(L*.5,0,.035,L,8.735,white,[.633,.688,1,.976])
    cornice(L,8.512)
    for(let j=0;j<13;j++){
      const x=(j+.5)*L/13
      panel(x,-.009,.082,L/13,.883,stone,.95,'courses')
      trim(x,-.114,.92,L/13,.134,.113,beige)
      trim(x-L/26,-.121,.115,.212,.149,8.43,shell)
      trim(x,-.083,4.126,L/13,.116,.117,stone)
      for(let k=0;k<2;k++){
        const y=2.168+k*3.438,w=.869+k*.242
        if(k===0&&j%3===1){
          shop(x,2.717,null,0);continue
        }
        trim(x,-.107,y-.139,w+.237,.169,1.434,shell)
        panel(x,-.114,y,w,1.118,white,.968,'door3')
        trim(x,-.209,y-.158,w+.25,.233,.137,oak)
        trim(x,-.206,y+1.128,w+.21,.27,.145,wood)
        for(let i=-2;i<=2;i++)panel(x+w*.183*i,-.167,y,.025,1.141,ink)
        if(k&&j%3===0)windowboxes(x,-.173,y-.044)
      }
    }
    plate(34.746,-.131,2.447,1.337,.528,'aguirre')
 })
 // Carved wooden shops facing the convent. The grilled window at 70 m
 // has its own high-detail brass and iron furniture.
 frame(70,-44.749,-1,-.019,()=>{
   const w=3.269
   for(let j=-4;j<=4;j++){
     const x=j*w,c=facades[1+Math.floor((j+4)/2)]
     panel(x,0,.054,w+.006,7.686,c)
     panel(x,-.021,.063,w,.812,white,.91,'courses')
     trim(x,-.133,.836,w,.15,.093,beige)
     trim(x,-.257,3.871,w,.286,.153,shell)
     trim(x,-.299,4.017,w,.316,.133,oak)
     if(j)shop(x,w,j%2?['artesanias','jewel','bakery','hats'][(j+3)/2]:null,Math.abs(j+4),j===3||j===-2)
     else plate(1.317,-.036,2.434,.481,.139,'plate3')
     window(x,4.376,1.489,1)
     if(j%3===0)windowboxes(x+.121,-.768,4.986)
     if(j%2===0){
       trim(x-w/2,-.151,.103,.201,.178,7.239,shell)
       rod([x-w/2,-.184,.141],[x-w/2,-.184,7.209],.048,ash,7)
     }
   }
   frame(-4.5*w,0,1,0,()=>cornice(9*w,7.147))
 })
 return g.finish()
}

export function cordovaStreet(materials){
 const g=artisan('Presidente Córdova',materials,461)
 const {frame,edge,panel,trim,plate,box,rod,face}=g
 const {window,shop,cornice,windowboxes}=shopkit(g)
 function facade(a,b,n,floors,j,sign){
   edge(a,b,L=>{
     const w=L/n,H=4+3.159*(floors-1)
     panel(L/2,0,.088,L,H,facades[j])
     trim(L/2,-.084,.126,L,.115,.657,stone)
     trim(L/2,-.166,3.795,L,.195,.161,white)
     for(let i=0;i<n;i++){
       const x=w*(i+.5)
       shop(x,w,[null,'clothes','coffee','ropa',null,'farmacia','bakery','jewel','shoes','hats'][(i+j)%10],i+j,(i+j)%4===1)
       trim(x-w*.5,-.133,.215,.149,.18,3.614,white)
       if(i===0&&sign)plate(.493,-.163,3.344,1.06,.383,sign)
       for(let k=1;k<floors;k++){
         window(x,.974+k*3.164,1.428,k===1?1:0)
         if(k===1&&i%3===2)windowboxes(x,-.743,4.802)
       }
     }
     cornice(L,H-.316)
   })
 }
 facade([143.8,-18.34],[144.065,-37.394],5,4,3,'cordova')
 facade([144.065,-37.394],[158.324,-36.916],4,4,3,'aguirre')
 facade([158.324,-36.916],[173.899,-36.921],4,3,0)
 facade([173.899,-36.921],[191.851,-35.691],5,2,2)
 facade([184.279,-45.03],[183.136,-56.61],3,2,1)
 facade([155.67,-73.76],[142.268,-73.438],3,2,0)
 facade([142.268,-73.438],[141.37,-93.406],5,2,0,'cordova')
 facade([141.37,-93.406],[139.575,-118.451],6,2,6)
 facade([139.11,-135.395],[138.348,-149.46],4,2,7,'torres')
 // Ground floor of the two modern buildings by the Aguirre crossing.
 for(const [a,b,n] of [[[91.347,-36.084],[121.866,-36.013],8],[[121.866,-36.013],[136.62,-35.986],4]]){
   edge(a,b,L=>{
     const w=L/n
     panel(L/2,0,.052,L,3.837,beige)
     trim(L/2,-.527,3.567,L,.582,.191,shell)
     for(let i=0;i<n;i++){
       const x=(i+.5)*w
       shop(x,w,['coffee','jewel','hotel','shoes','farmacia','ropa','clothes','artesanias'][i],i,i%3===0)
       trim(i*w,-.239,.169,.249,.253,3.421,white)
     }
   })
 }
 return g.finish()
}
