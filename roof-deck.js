import {path,sections,bends,hurdles,checkpoints} from './roof-path.js'
import {side,steel,iron,white,teal,brass,pale,ink,primer,yellow,world} from './roof-kit.js'
import {random} from './route.js'

const {max,PI}=Math

export function scaffold(root,k){
 const {surface,rod,box,front,worldSpace,at,flat,shadow,place,finish,shaft}=k
 const r=random(70941)
 const W=2.91
 const point=(s,x,y=0)=>world(s,x,y)
 function strip(a,b,x,z,tile,col,y=.009,shine=1){
    surface([point(a,x,y),point(a,z,y),point(b,z,y),point(b,x,y)],col,tile,shine)
 }
 function edging(a,b,x,u,h,t,co,tile){
    const p=(s,x,y)=>point(s,x,y)
    const A=p(a,x,h),B=p(a,u,h),C=p(b,u,h),D=p(b,x,h)
    const a0=p(a,x,h-t),b0=p(a,u,h-t),c0=p(b,u,h-t),d0=p(b,x,h-t)
    surface([A,B,C,D],co,tile)
    surface([a0,b0,B,A],co,tile,.79)
    surface([b0,c0,C,B],co,tile,.86)
    surface([c0,d0,D,C],co,tile,.79)
    surface([d0,a0,A,D],co,tile,.82)
 }
 function deck(a,b,style){
   const stone=style==='stone',tile=style==='tile',metal=style==='metal'
   const plank=!stone&&!tile&&!metal
   const n=Math.ceil((b-a)/(stone?2.53:tile?1.3:metal?.85:.387))
   const g=(b-a)/n
   for(let i=0;i<n;i++){
     const s=a+g*i,e=s+g
     const seam=stone?.009:.011
     strip(s,e,-W,W,'solid',stone?0x693d30:ink,stone?-.022:-.28)
     if(stone||tile){
       for(let j of side)strip(s+seam,e-seam,W*j,0,'terrace',stone?0xffddc7:0xfff6da,0,[.84,.99,.99,.83])
       for(let j of side)edging(s+.008,e-.008,(W-.25)*j,W*j,.036,.284,stone?0xf0d6b9:0xa65b42,'stone')
     }else if(metal){
       strip(s,e,-W,W,'metal',0x666d74,-.109)
       const seamx=(i%2?.64:-.68)
       for(let j of side){
         const x0=seamx,x1=W*j
         for(let z=0;z<3;z++){
           strip(s+z*g/3+.009,s+(z+1)*g/3-.009,x0,x1,'plank'+Math.floor(r()*6),0xffecdc,0)
         }
         edging(s+.004,e-.004,j*(W-.22),j*W,.034,.223,teal,'metal')
       }
     }else{
       const seamx=Math.floor(i/7)%2?.65:-.89
       for(let j of side){
         strip(s+.004,e-.004,seamx+j*.003,W*j,'plank'+Math.floor(r()*6),0xfff6df,0,[1,.91,.88,.91])
       }
     }
     for(let j of side){
       surface([point(s,j*W,-.275),point(e,j*W,-.275),point(e,j*W,0),point(s,j*W,0)],
         stone?0x977b69:0x454648,'metal',.83)
       if(stone||tile)strip(s+.013,e-.013,j*(W-.304),j*(W-.461),'stone',0xffdcad)
       if(stone){
          strip(s+.012,e-.012,j*(W-.328),j*(W-.44),'solid',0x39537a,.014)
          for(let n=0;n<5;n++){
             const v=s+g*(n+.5)/5,x=(W-.383)*j
             strip(v-.052,v+.052,x-.052,x+.052,'rosette',0xfff8e1,.021)
          }
       }
       if((plank||metal)&&i%6!==4){
         strip(s+.01,e-.01,j*(W-.325),j*(W-.45),metal?'metal':'solid',yellow,.006,.94)
       }
     }
     // Raked color at the edge conveys the depth of the gaps between
     // boards without spending triangles on timbers viewed edge-on.
     if(!stone&&!tile)for(let j of side){
       surface([point(s,j*(W-.12),.005),point(s,j*(W-.71),.005),point(e,j*(W-.71),.005),point(e,j*(W-.12),.005)],
           0x55311e,'shade',.5,false,'shade')
     }
   }
   for(const s of [a,b]){
     const n=3
     for(let j=0;j<n;j++){
       const x=W*(j*2/n-1),y=W*((j+1)*2/n-1)
       surface([point(s,x,-.277),point(s,y,-.277),point(s,y,.014),point(s,x,.014)],iron,'metal',.75)
     }
   }
 }
 function post(s,j,station,stone,target){
   const h=stone?.78:1.04
   const q=point(s,j*W)
   const {x,d,y}=path(s,j*W)
   if(stone){
      at(s)
      box(j*W,.102,0,.41,.194,.416,0xc7ae8c,'stone')
      box(j*W,.212,0,.374,.066,.377,0x927765,'stone')
      box(j*W,.462,0,.305,.496,.309,0xe7d4bb,'stone')
      box(j*W,.739,0,.346,.127,.347,0xb09278,'stone')
      box(j*W,.835,0,.379,.075,.396,0xf9dfb6,'stone')
      // Carved recesses, bronze bosses and urns use the same scale and
      // alternating ochre/cream trim as the nearby cupola drum.
      for(const a of [-PI/2,0,PI/2]){
        place(j*W,.471,0,0,0,a,()=>{
          front(0,0,-.156,.245,.368,0xb68b6a,'stone')
          front(0,0,-.158,.209,.334,0xd4ab88,'stone')
          front(0,0,-.161,.163,.163,white,'rosette')
        })
      }
      box(j*W,.783,0,.356,.026,.352,0x714e37,'stone')
      if(station%3===1||station%3===0&&j>0){
        shaft(j*W,.873,0,[[0,.136],[.054,.139,0xb48360],[.09,.087,pale],
          [.142,.097,0xba805c],[.167,.149,0x917053],[.214,.15,pale],
          [.309,.08,brass],[.327,.036,0x87613c],[.361,.001,brass]],0xd7be9c,8,'stone')
      }
      shadow(j*(W-.078),.036,0,.58,.87)
      worldSpace()
   }else{
      const color=station%3?steel:teal
      rod(point(s,j*W,-.315),point(s,j*W,h+.028),.055,color,'metal',6,.055,true)
      rod(point(s,j*W,.835),point(s,j*W,.974),.069,station%2?yellow:primer,'solid')
      at(s);box(j*W,.062,0,.185,.147,.186,iron)
      shadow(j*(W-.038),.01,0,.67,.43)
      worldSpace()
   }
   if(station%2===1&&y>5&&!stone)return
   if(y<1)return
   const patio=d>36&&d<46&&x< -53&&x> -60
   const floor=patio?.1:d<-.1&&x>-24?18.3:d<63?(x>-23?18.14:x< -28?10.58:0):0
   const H=max(.22,y-floor)
   const r=stone?.16:.082

   // The whole gantry is held up. Inner shores land just inside the
   // terracotta roofs. Taller stays carry diagonal cable bracing.
   rod(q,[x,y-H,d],r,stone?0x9c795b:iron,stone?'stone':'metal',6)
   if(!stone&&floor<1){
      // Wide spreader plates support the taller legs on the patio paving.
      box(x,floor+.111,d,.588,.157,.53,iron)
      box(x,floor+.214,d,.389,.081,.382,steel)
      rod([x,floor+.235,d],[x,floor+.864,d],.127,teal,'metal',8)
      rod([x,floor+.647,d],[x,floor+.772,d],.129,yellow)
      for(let j of side)flat(x+j*.253,floor+.193,d,.049,.049,steel,'rivet')
      shadow(x,floor+(d>73?.036:.008),d,1.95,1.54)
   }
   if(!stone&&H>2.2){
      for(let k of [1.089,2.288])rod(point(s,j*W,-k),point(s,j*W,-k-.125),.11,primer)
      if(H>4&&target){
        const ahead=path(target,j*W)
        rod(point(s,j*W,-.3),[ahead.x,max(y-H+.42,ahead.y-3.95),ahead.d],.042,iron,'metal',4)
        if(d>65&&H>5&&ahead.y>4.2){
          rod([x,1.061,d],[ahead.x,ahead.y-1.687,ahead.d],.058,steel)
          rod([x,y-1.595,d],[ahead.x,1.16,ahead.d],.052,iron)
        }
      }
   }
 }
 function rails(a,b,style){
   const stone=style==='stone',tile=style==='tile'
   const n=Math.ceil((b-a)/(stone?3.83:2.61))
   for(let i=0;i<=n;i++){
     const s=a+(b-a)*i/n,e=s+(b-a)/n
     const turn=bends.find(t=>s>t.s-1&&s<t.exit+.7)
     for(let j of side){
       post(s,j,i,stone,i<=n-2?s+(b-s)*2/(n-i):null)
       if(i===n)continue
       const height=tile?.71:stone?.76:1.04
       const paint=stone?0x887966:turn?yellow:tile?0xbe7848:steel
       if(stone){
         edging(s,e,j*(W-.095),j*(W+.096),.24,.33,0xb39375,'stone')
         for(let z=1;z<=7;z++){
           const u=s+(e-s)*z/8
           rod(point(u,j*W,.24),point(u,j*W,.69),.022,0x433730,'metal',4)
           if(z%2===0)rod(point(u,j*W,.687),point(u,j*W,.798),.053,brass,'metal',6,.039,true)
         }
         for(let z=0;z<4;z++){
           const u=s+(e-s)*z/4,v=s+(e-s)*(z+1)/4
           surface([point(u,j*W,.24),point(v,j*W,.24),point(v,j*W,.691),point(u,j*W,.691)],white,'ironwork')
         }
       }
       rod(point(s,j*W,height),point(e,j*W,height),.041,paint)
       if(s<247||s>=282)rod(point(s,j*W,height-.219),point(e,j*W,height-.219),.022,iron,'metal',4)
       if(!stone){
         const mid=(s+e)*.5
         const hue=j===1?0xabc8ba:0xcc9a5a
         if(turn||i%4===2)surface([point(s,j*W,.156),point(e,j*W,.156),
            point(e,j*W,height-.06),point(s,j*W,height-.06)],hue,'mesh',.66)
         if(i%3!==2){
            const low=s<55||tile?.059:.099
            rod(point(s,j*W,low),point(e,j*W,low),.042,iron,'metal',4)
         }
         rod(point(s,j*(W-.19),-.16),point(e,j*(W-.19),-.16),.175,iron,'metal',4)
         if(!turn&&i%2===1){
           rod(point(s,j*W,height-.16),point(mid,j*W,height-.33),.013,0x393b3c,'solid',4)
           rod(point(mid,j*W,height-.33),point(e,j*W,height-.16),.013,0x393b3c,'solid',4)
         }
       }
     }
     if(i%2===0||stone)rod(point(s,-W-.07,-.24),point(s,W+.07,-.24),stone?.15:.089,iron,'metal',6)
   }
 }
 for(const [a,b,title,style] of sections){
   // A step is a true vertical discontinuity. Sample the lower mesh just
   // short of its top edge so its final board cannot stretch into a ramp.
   const e=b-.0001
   deck(a,e,style);rails(a,e,style)
   finish(root,title)
 }
 // Fine branches follow the joints in the old terrace tiles. The two
 // colored ribbons along each branch catch light on one edge of the split.
 function crack(s,x,total,dir,w=1){
   const v=random(Math.floor((s+53)*490))
   function line(s,x,n,dir,w,a){
     for(let i=0;i<n;i++){
       const t=.068+v()*.172
       a=a*.71+.931*(v()-.51)
       const u=s+t*Math.sin(a),z=x+t*dir*Math.cos(a)
       if(Math.abs(z)>2.39||u>=42.69)return
       const R=(.012+.015*v())*w*(n-i)/n
       const b=(s,y)=>point(s,y,.004)
       surface([b(s-R,x),b(s+.75*R,x),b(u+.44*R,z),b(u-R,z)],0x532a20,'solid')
       surface([b(s+.75*R,x),b(s+1.33*R,x),b(u+1.02*R,z),b(u+.44*R,z)],0xdab08c,'solid')
       if(n>7&&i%5===2)line(u,z,5,dir,.45*w,a+1.748*(i%2?1:-1))
       s=u;x=z
     }
   }
   line(s,x,total,dir,w,.11)
 }
 crack(2.24,2.32,11,-1,.638)
 crack(10.5,-2.34,21,1,1.1)
 crack(13.02,2.37,8,-1)
 crack(25.77,-2.33,18,1,.781)
 crack(28.31,2.24,9,-1,.84)
 crack(40.46,2.32,17,-1,.867)
 function arrows(s,offset,n=2,col=yellow){
    for(let i=0;i<n;i++){
      const a=s+1.095*i
      const W=.695+i*.038
      strip(a,a+.92,offset-W,offset+W,'arrow',col,.022,1.29)
    }
 }
 for(const {s,exit,bend} of bends){
    const inside=-bend
    for(const ratio of [.3,.68]){
      const q=s+(exit-s)*ratio
      at(q)
      box(3.086*bend,.841,0,.662,.077,.175,steel)
      place(3.244*bend,1.138,0,0,0,bend*1.081,()=>{
        box(0,0,0,1.935,.46,.046,ink)
        front(0,0,-.025,1.909,.418,white,'turn',inside<0)
        box(0,-.087,.061,.084,.548,.073,steel)
      })
      worldSpace()
    }
    if(!hurdles.some(([t])=>Math.abs(s+1-t)<7))arrows(s+.62,inside*.17)
 }
 for(const i of checkpoints.keys()){
   const q=[1.42,49.3,103.1,156.5,205.3,237][i]
   at(q)
   const k=[1,-1,1,1,-1,1][i]
   place(k*2.85,1.47,0,0,0,k*.378,()=>{
      box(0,-.36,.065,.09,2.216,.097,teal)
      box(0,0,0,.661,1.056,.071,ink)
      front(0,0,-.039,.631,1.019,white,'stage'+i)
      for(let j of side)front(0,j*.409,-.042,.044,.044,white,'rivet')
   })
   worldSpace()
 }
 for(const [s,type] of hurdles){
    if(type==='left'||type==='right')arrows(s-3.18,(type==='left'?-1:1)*1.862,2)
    else arrows(s-(type==='slide'?6.54:5.74),0,type==='climb'?1:2)
 }
 for(let s of [1.82,33.74,78.2,94.41,118,134,159.4,220])arrows(s,0,1,0xffe3a1)
 finish(root,'Directions on the course')
}
