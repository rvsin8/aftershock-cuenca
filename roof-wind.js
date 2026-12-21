import * as T from 'three'
import {path} from './roof-path.js'
import {steel,teal,brass,side} from './roof-kit.js'

// Civic tricolors have a double-width yellow band. Each textile consists
// of 22 linked columns. Integrating the tangent from the mast, rather than
// simply offsetting a flat strip, preserves the length of every seam as a
// traveling fold moves out towards the free edge.
export function flags(root,k){
 const {at,rod,box,finish}=k
 const {sin,cos}=Math
 const v=[],rgb=[],index=[],flags=[]
 const cols=22,rows=8
 function make(s,j,h,size){
   at(s)
   const x=2.914*j,base=path(s,x)
   rod([x,-.046,0],[x,h+.19,0],.038,steel,'metal',8,.028,true)
   for(let z of [.272,.713,h-size,h])box(x,z,.011,.109,.081,.124,teal)
   rod([x,h+.135,0],[x,h+.224,0],.065,brass,'metal',8,.063,true)
   rod([x,h+.224,0],[x,h+.303,0],.063,brass,'metal',8,.008)
   const yaw=base.yaw+j*.27,u=cos(yaw)*j,t=sin(yaw)*j
   const first=v.length
   for(let stripe=0;stripe<3;stripe++){
     const h0=[0,.5,.75][stripe],n=stripe===0?4:2
     const c=new T.Color([0xffce22,0x1e4691,0xd63338][stripe])
     for(let y=0;y<=n;y++){
       const b=h0+y/rows
       for(let x=0;x<=cols;x++){
         const i=v.length/3
         v.push(x,b,0)
         let l=(x===0?.68:x===cols?.85:1)*(b===1||b===0?.78:1)*(.986+sin(x*17+y*329+s)*.014)
         rgb.push(c.r*l,c.g*l,c.b*l)
         if(y<n&&x<cols)index.push(i,i+1,i+cols+1,i+cols+2,i+cols+1,i+1)
       }
     }
   }
   flags.push({first,last:v.length,base,x:base.x,y:base.y+h,d:base.d,u,t,size,phase:s*.645})
 }
 make(6,-1,3.18,1.183);make(19,1,3.09,1.106)
 make(48,1,2.72,.933);make(80,-1,3.41,1.256)
 make(116,1,2.79,.876);make(142,-1,2.8,.91)
 make(173,1,3.224,1.012);make(209,-1,2.972,1.183)
 make(224,1,3.05,.874);make(259,-1,2.92,1.152)
 for(let j of side)make(302,j,4.307,1.368)
 finish(root,'Flag staffs')
 const g=new T.BufferGeometry()
 const attr=new T.Float32BufferAttribute(v,3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',attr)
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(index)
 const cloth=new T.Mesh(g,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true,
                    specular:0x313027,shininess:14,emissive:0x0b0905}))
 cloth.name='The Ecuadorian tricolor'
 cloth.frustumCulled=false
 root.add(cloth)
 return p=>{
   const a=attr.array,time=p.t
   for(const {first,last,x,y,d,u,t,size,phase:q} of flags){
     const gust=.5+.5*sin(time*1.451+q)
     const speed=-time*5.17+q
     const step=size*1.652/cols
     for(let i=first;i<last;i+=3*(cols+1)){
       const b=v[i+1]
       let xx=x,dd=d,yy=y-size*b
       for(let j=0;j<=cols;j++){
         const offset=i+3*j
         a[offset]=xx;a[offset+1]=yy;a[offset+2]=-dd
         const w=j/cols
         const roll=speed+w*9.31+b*.88
         const angle=.22*sin(q+speed*.375)+(.34+w*.29)*sin(roll)+.264*sin(roll*2.22)
         const drop=-.061-.121*(1-gust)+w*(.127*sin(roll*.83+1)+.17*sin(roll*1.88-b*.62))
         const dir=sin(angle),along=cos(angle)
         xx+=step*(u*along-t*dir)
         dd+=step*(t*along+u*dir)
         yy+=step*drop
       }
     }
   }
   attr.needsUpdate=true
 }
}
