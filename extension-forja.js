// A little repoussé bird in a forged scroll on Padre Aguirre, assembled
// from individual wing and tail feathers rather than a painted cutout.
import {artisan,wood,white,gold,slate,ink,bronze,copper,onyx,jade,tau,sides} from './extension-geometry.js'
const {sin,cos,PI,hypot}=Math
export function forja(materials){
 const g=artisan('Forja',materials,45405)
 const {frame,face,box,transform,arc,vault,panel,plate}=g
 const brass=0xf6b751,honey=0xffd480,peacock=0x209d8e,blue=0x1a687a,bright=0xffe1a5
 frame(70,-44.709,-1,-.018,()=>{
   panel(0,-.039,.458,1.782,2.406,0x86aab1,.46,'glass')
   arc(0,-.043,2.833,0,.897,ink)
   vault(0,-.037,2.83,.368,.872,[[0,0],[.039,.06,wood],[.098,.071,gold],[.134,.128,wood]],20)
   panel(0,-.059,.432,1.706,.43,white,1,'floral')
   box(0,-.131,.85,1.805,.294,.11,slate)
   for(let j=-4;j<=4;j++){
     const u=j*.187
     const y=Math.sqrt(.817**2-u*u)
     if(Math.abs(j)>1)box(u,-.085,.943,.026,.034,1.901+y,ink)
     else for(const [h,t] of [[.948,.35],[2.06,.79+y]])box(u,-.085,h,.024,.031,t,ink)
     for(let h of [1.027,2.268,2.741])box(u,-.098,h,.037,.052,.054,bronze)
   }
   for(let h of [.993,2.28,2.721,2.934])box(0,-.1,h,1.752,.038,.031,ink)
   // Standing turns drawn as tapered flat bar, rolled through 1 1/3 turns.
   function strip(path,w,depth,c,n){
     let last
     for(let i=0;i<=n;i++){
       const t=i/n
       const [x,d,z]=path(t),[a,b,h]=path(t+.001),r=hypot(a-x,h-z)||1
       const u=(z-h)*w/r,v=(a-x)*w/r
       const now=[[x-u,d,z-v],[x+u,d,z+v],[x+u,d+depth,z+v],[x-u,d+depth,z-v]]
       if(last)for(let k=0;k<4;k++){
         const j=(k+1)%4
         face([last[k],last[j],now[j],now[k]],k===0?c:slate,[.75,1,1,.75],'brass')
       }
       last=now
     }
   }
   for(let s of sides)for(let t of sides){
     strip(k=>{
       const r=.13-.099*k,a=k*8.833
       return [s*(.315-r*cos(a)),-.158,1.672+t*(.129+r*sin(a))]
     },.011,.033,slate,26)
     strip(k=>{
       const r=.092-.071*k,a=k*8
       return [s*(.133+r*cos(a)),-.142,1.672+t*(.348+r*sin(a))]
     },.01,.024,ink,23)
     for(let m=0;m<2;m++)strip(k=>{
       const r=.097-.073*k,a=k*7.658
       return [s*(.556+.171*m-r*cos(a)),-.137,1.672+t*(.091+r*sin(a))]
     },.01,.024,ink,18)
   }
   strip(k=>[.244*cos(k*tau),-.176,1.672+.239*sin(k*tau)],.012,.033,ink,60)
   strip(k=>[.23*cos(k*tau),-.178,1.672+.224*sin(k*tau)],.003,.01,brass,60)
   transform(([u,v,h])=>[u,v-.196,h+1.672],()=>{
     function leaf(x,y,u,v,t,w,c,back,d){
       const L=hypot(u-x,v-y)
       const p=(k,f)=>{
         const b=sin(PI*(k**t))*w*f
         return [x+(u-x)*k+(y-v)*b/L,d-.012*sin(k*PI)*(1-Math.abs(f)),y+(v-y)*k+(u-x)*b/L]
       }
       for(let j=0;j<10;j++){
         const a=j/10,b=a+.1
         for(let s of sides)face([p(a,0),p(a,s),p(b,s),p(b,0)],s<0?c:back,[1,.69,.83,1],'brass')
       }
     }
     function coin(x,y,r,d,c){
       const pt=(k,f)=>[x+r*cos(k*tau/24)*f,d+r*f*.36,y+r*sin(k*tau/24)*f]
       for(let k=0;k<24;k++){
         face([[x,d,y],pt(k,.64),pt(k+1,.64)],c,1,'brass')
         face([pt(k,.64),pt(k,1),pt(k+1,1),pt(k+1,.64)],c,[.94,.53,.63,.93],'brass')
       }
     }
     for(let j=0;j<6;j++)leaf(-.009,.008,.025-.035*j,.213-.019*j,.67,.017,honey,copper,.019-j*.002)
     for(let j=0;j<5;j++)leaf(-.027,-.025,-.156+.028*j,-.141-.013*j,.794,.013,j%2?brass:blue,honey,.009-j*.002)
     for(let j=0;j<8;j++)leaf(-.007,.006,-.119-.016*j,.178-.021*j,.65,.0122,j%2?brass:honey,bronze,-.007+j*.0012)
     for(let j=0;j<7;j++)leaf(-.014,.001,-.085-.012*j,.117-.017*j,.67,.0091,j%2?jade:peacock,gold,-.013+j*.00071)
     leaf(-.087,-.096,.071,.047,1.65,.047,brass,honey,-.016)
     leaf(-.076,-.087,.045,.042,1.65,.036,peacock,blue,-.022)
     leaf(.069,.032,.224,.008,.57,.006,bronze,bright,-.024)
     coin(.054,.028,.047,-.039,honey)
     coin(.057,.031,.039,-.044,peacock)
     coin(.063,.039,.014,-.046,honey)
     coin(.064,.04,.01,-.049,onyx)
     coin(.067,.043,.0028,-.051,white)
     for(let i=0;i<6;i++){
       const a=i*tau/6
       leaf(.298,-.003,.298+.053*cos(a),-.003+.053*sin(a),1.12,.014,honey,copper,-.017)
     }
     coin(.298,-.003,.019,-.032,brass)
     coin(.298,-.003,.011,-.034,0xbb3027)
     for(let j=0;j<12;j++)coin(.238*sin(j*tau/12),.231*cos(j*tau/12),.009,-.001,brass)
   })
 })
 return g.finish()
}
