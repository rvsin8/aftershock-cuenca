// Pasaje León. The overall envelope follows building 1184053927.
// The shops, tessellated floor and glazed roof inside are imagined.
import {artisan,white,stone,shell,beige,wood,oak,slate,ink,gold,bronze,blue,maroon,sides} from './extension-geometry.js'
import {galleryD} from './extension-plan.js'
const {cos,sin,PI}=Math
const rose=0xce714c,peach=0xf6b690,light=0xffedd5,timber=0x43302e,felt=0x37544c
const arch=[[0,-.184],[0,.101,wood],[.078,.174,shell],[.169,.127,beige],[.207,.131,white],
 [.254,.192,shell],[.291,.196,white],[.345,.104,beige],[.352,.018,stone]]
export function leon(materials){
 const g=artisan('Pasaje León',materials,44158)
 const {frame,face,flat,panel,trim,turn,plate,vault,arc,rod,band}=g
 function lightWell(u,v){
   turn(u,v,3.779,[[0,.035],[.107,.125,bronze],[.151,.124,oak],[.434,.172,0xffdf99],[.512,.195,gold],
     [.61,.093,bronze],[.683,.028,bronze],[3.62,.019,ink]],8)
   for(let j=0;j<8;j++){
     const p=a=>[u+.158*cos(a*PI*.25),v+.158*sin(a*PI*.25),4.083]
     const a=p(j),b=p(j+1)
     face([[a[0],a[1],3.934],[b[0],b[1],3.934],[b[0],b[1],4.213],[a[0],a[1],4.213]],0xffcf7f,.897,'lamp')
   }
 }
 function shop(x,n,k){
   const name=['jewel','hats','bakery','coffee','gallery','artesanias','clothes','shoes','ropa','otavalo'][k]
   const c=[maroon,felt,blue,timber,oak][(k+n)%5]
   trim(x,-.147,.187,3.498,.153,2.987,c)
   panel(x,-.154,.234,1.179,2.308,white,1,'door'+(k+n)%3)
   for(let s of sides){
     const u=x+s*1.092
     trim(u,-.167,.365,.969,.059,2.165,wood)
     panel(u,-.178,.452,.887,1.946,white,.94,['glass','grille','stall0','stall2'][(k+n)%4])
     for(let j=0;j<3;j++)trim(u,-.201,.457+.627*j,.92,.055,.034,gold)
     trim(u,-.293,.299,1.041,.229,.138,oak)
   }
   plate(x,-.183,2.593,1.674,.498,name)
   trim(x,-.361,3.159,3.731,.392,.147,white)
   panel(x,-.112,3.379,3.531,.408,white,.87,'floral')
   trim(x,-.17,3.8,3.84,.204,.107,beige)
   panel(x,-.019,4.142,2.17,1.819,white,.824,'glass')
   for(let i=-2;i<=2;i++)trim(x+i*.537,-.051,4.115,.067,.059,1.862,felt)
   for(let i=0;i<3;i++)trim(x,-.056,4.108+i*.914,2.323,.063,.08,felt)
   trim(x,-.31,4.058,2.47,.343,.125,stone)
   for(let j=0;j<10;j++)panel(x+(j-4.5)*.239,-.274,4.174,.033,.734,ink)
   trim(x,-.324,4.862,2.428,.091,.081,ink)
 }
 function archway(){
   const w=8.636
   const H=10.722
   for(let s of sides){
     const x=s*(2.233+w)/2
     trim(x,-.022,.143,w-2.233,.862,H,peach)
     panel(x,-.034,.171,w-2.24,1.136,white,.84,'courses')
     trim(x,-.158,1.291,w-2.24,.168,.161,white)
     for(let k=0;k<2;k++){
       const u=s*(4.164+2.891*k)
       trim(u,-.197,.21,2.041,1.871,3.9,beige)
       panel(u,-.206,.218,1.841,3.553,white,1,'door'+(k+1))
       vault(u,-.219,3.714,.192,.902,arch,12,.668)
       arc(u,-.231,3.714,0,.902,ink,12,.668)
       trim(u,-.617,5.143,2.611,.668,.174,shell)
       panel(u,-.174,5.33,1.597,2.375,white,.89,'glass')
       arc(u,-.165,7.674,0,.801,felt,12)
       vault(u,-.17,7.674,5.353,.81,arch,12)
       for(let h=0;h<=4;h++){
         const a=h*PI/4
         rod([u,-.211,7.688],[u+.796*cos(a),-.211,7.688+.796*sin(a)],.026,shell)
       }
       for(let i=0;i<12;i++){
         const a=u+(i-5.5)*.188
         rod([a,-.627,5.32],[a,-.627,6.189],.026,slate)
       }
       trim(u,-.686,6.131,2.173,.131,.075,ink)
       panel(u,-.059,9.365,2.48,.672,white,1,'floral')
     }
     for(let u of [2.494,8.443]){
       trim(s*u,-.464,.21,.517,.512,10.201,shell)
       trim(s*u,-.501,1.168,.239,.02,8.361,white)
       trim(s*u,-.567,.21,.722,.574,.943,stone)
       trim(s*u,-.601,9.817,.751,.614,.533,white)
       turn(s*u,-.107,10.778,[[0,.327],[.46,.269,beige],[.489,.242,white],[.662,.309,stone],[.878,.228,white],[.971,0,shell]],10)
     }
     trim(x,-.611,4.966,w-2.224,.633,.167,shell)
     trim(x,-.504,8.998,w-2.21,.501,.142,white)
   }
   for(let i=0;i<24;i++){
     const q=j=>[2.246*cos(j*PI/24),-.053,4.162+2.246*sin(j*PI/24)]
     const a=q(i),b=q(i+1)
     face([a,b,[b[0],b[1],7.142],[a[0],a[1],7.142]],rose)
   }
   vault(0,-.057,4.162,.181,2.243,arch,24)
   trim(0,-.106,7.121,4.981,.967,3.604,rose)
   plate(0,-.151,7.226,3.303,.87,'leon')
   panel(0,-.141,8.312,1.668,1.664,white,1,'tracery')
   band(0,-.041,10.312,17.366,[[0,.1],[.119,.37,beige],[.295,.55,white],[.384,.521,beige],[.551,.74,shell],[.585,-.661,shell]],true)
   arc(0,-.286,10.854,0,2.213,rose,18,.612)
   vault(0,-.319,10.854,10.854,2.206,arch,18,.611)
   plate(0,-.403,11.149,1.749,.664,'leon')
 }
 frame(139.226,galleryD(139.226),-.06944,-1,()=>{
   archway()
   const A=2.377,L=40.619
   flat(0,L/2,.212,A*2+.259,L,stone)
   for(let k=0;k<21;k++){
     const y=.226+.001*(k%2)
     flat(0,k*1.924+.983,y,3.726,1.93,k%2?0xe8c9ac:0xcca78d)
     for(let s of sides){
       flat(1.744*s,k*1.924+.983,y+.003,.519,1.916,white,1,'mosaic')
       flat(1.397*s,k*1.924+.983,y+.005,.089,1.917,timber)
     }
     flat(0,k*1.924+.983,y+.006,.504,.504,white,1,'tracery')
   }
   for(let s of sides)frame(s*A,s>0?L:0,0,-s,()=>{
     panel(L/2,0,.211,L,6.246,light,[.615,.675,.826,.815])
     for(let k=0;k<10;k++){
       const u=1.772+k*3.97
       shop(u,s>0?1:2,k)
       const x=u+1.995
       turn(x,-.239,.212,[[0,.199],[.392,.198,stone],[.535,.147,gold],[2.96,.113,slate],
        [3.045,.149,bronze],[3.21,.243,stone],[3.422,.184,beige],[5.882,.166,slate],[6.183,.231,stone]],8)
     }
     trim(L/2,-.219,6.149,L,.243,.21,oak)
   })
   const at=(j,v)=>[A*cos(PI*j/12),v,6.269+1.493*sin(PI*j/12)]
   for(let k=0;k<10;k++){
     const a=k*4.0619,b=a+4.0619
     for(let j=0;j<12;j++){
       face([at(j,a),at(j+1,a),at(j+1,b),at(j,b)],(k+j)%2?0x81bcb8:0x80a7b2,[.82,.966,.876,.952])
       rod(at(j,a),at(j,b),.044,slate)
       rod(at(j,a),at(j+1,a),.078,ink)
     }
     if(k%2===0)lightWell(0,a+1.964)
   }
   panel(0,L,.215,4.911,7.672,peach)
   panel(0,L-.042,.211,3.511,3.411,white,1,'door1')
   arc(0,L-.069,3.597,0,1.707,ink)
   vault(0,L-.096,3.597,.2,1.71,arch)
   panel(0,L-.156,4.241,1.652,1.642,white,1,'tracery')
   plate(0,L-.081,2.136,1.441,.506,'leon')
 })
 return g.finish()
}
