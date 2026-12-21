import {shapes,mix} from './bird-shapes.js'
import {birdAt} from './bird-path.js'

const {sin,cos,PI}=Math,tau=2*PI
const moss=0x42652b,leafGreen=0x568834,petiole=0x736331,bark=0x764631
const pink=0xec2554,red=0xae1e34,orange=0xff743e,yellow=0xffd447
// A fuchsia sprig in the rose pail, a flowering hedge and a shrub in the
// southeast planter. Work in the feeding frame, with the flower opening
// at the same point relative to the feeding bird for all three locations.
export function sprig(site,material){
 const g=shapes(),base=g.bone(null)
 const {grid,pipe,oval}=g
 const {side:s,yaw,root}=site
 const c=cos(yaw),l=sin(yaw)
 const frame=(x,d,y)=>[(c*(x-site.x)+l*(d-site.d))*1000,(y-site.y)*1000,
    (l*(x-site.x)-c*(d-site.d))*1000]
 const [x,y,z]=frame(...root)
 const settled=birdAt(site,0,2)
 const [px,py,pz]=frame(settled.x,settled.d,settled.y-.02597)
 const angle=settled.yaw-yaw
 const onPerch=d=>[px+d*cos(angle),py,pz-d*sin(angle)]
 const branch=onPerch(-s*36)
 const short=site.id==='roses'
 const canopy=site.id==='courtyard'
 const stalk=short?petiole:bark
 const flower=canopy?orange:pink
 const support=[-.58*s*133,-147,-139]
 const path=[
   [x,y,z,short?3.4:8,.63],[x*.96,y*.8,z*.93,short?3.45:7.2],
   [x*.72,y*.55,z*.67-51,short?3.5:6],[...support,4.5],[-s*68,-47,-145,3.93],
   [-s*61,16,-157,3.67],[-s*54,65,-150,3.08],[-s*36,113,-139,2.3]
 ]
 pipe(base,path,stalk,6)
 pipe(base,[[...support,3.3],[-s*51,-128,-58,3.21],[...branch,2.63],
    [...onPerch(-s*12),2.36],[...onPerch(s*14),2.27],[...onPerch(s*33),1.72],
    [...onPerch(s*44),.84]],stalk,6)
 // Fold each leaf about its midrib. The varying edge height and width
 // keep the opposite leaf pairs distinct at the silhouette.
 function leaf(p,a,L,rise,index){
   const [x,y,z]=p,C=cos(a),S=sin(a),q=index*.431
   const w=L*(.199+.05*sin(index))
   grid(base,2,6,(u,v)=>{
      const k=2*u-1
      const spread=w*k*(.021+.98*sin(PI*v)**.81)
      const bend=rise*v+L*(.283-.087*k*k)*sin(PI*v)
      return [x+C*v*L+S*spread,y+bend+.09*spread*cos(q),z+S*v*L-C*spread,
       index%3===1?0x78952f:index%3?leafGreen:moss,.51+.427*v+.246*(1-u)+.13*sin(8*q+v),6,k,v]
   })
   if(index%2===0)pipe(base,[[x,y,z,1.04],[x+.47*L*C,y+.47*rise+.285*L,z+.47*L*S,.86],
     [x+.84*L*C,y+.84*rise+.139*L,z+.84*L*S,.313]],0xa7b540,3)
 }
 for(let i=0;i<path.length-1;i++){
    for(let k of [0,1]){
       const a=i*1.69+site.seed+k*PI
       leaf(path[i],a,69+16*sin(a*3),18*cos(a),i*2+k)
    }
 }
 leaf(onPerch(s*32),s===1?.237:2.87,54,-29,15)
 leaf(onPerch(s*38),s===1?-.71:3.97,36,-22,16)
 for(let i=0;i<4;i++){
    const a=1.27*i
    leaf(support,a,65+12*sin(a),-39+18*cos(a),i+21)
 }
 function bloom(mouth,size,tilt,high=false){
    const [x,y,z]=mouth,A=sin(tilt),B=cos(tilt)
    const point=(u,h,v)=>[x+size*u,y+size*(h*B+v*A),z+size*(-h*A+v*B)]
    const radial=(a,r,h)=>point(cos(a)*r,h,sin(a)*r)
    const neck=point(0,52,0)
    const apical=[neck[0]-s*11,neck[1]+21,neck[2]-18]
    const attach=high?path.at(-1):path[5]
    pipe(base,[[...attach,1.51],[mix(attach[0],apical[0],.42),apical[1]+13,apical[2]-17,1.37],
       [...apical,1.24],[...neck,1.18]],moss,5)
    const stalkRows=[[1,8.3],[8,8.36],[11,7.72],[24,4.47],[39,3.41],[48,2.75],[52,1.53]]
    grid(base,high?9:6,stalkRows.length-1,(u,v,i,j)=>{
       const [h,r]=stalkRows[j]
       return [...radial(u*tau,r,h),j===6?moss:j===5?red:flower,.863+.208*sin(u*tau)]
    },true)
    for(let j=0;j<4;j++){
       const a=PI*.5*j+.437
       // Swept-back scarlet sepals surround the pendant corolla.
       grid(base,2,high?5:3,(u,t)=>{
          const k=2*u-1,angle=a+k*(.889-.841*t)
          const r=7.3+20*t**1.46+1.31*sin(PI*t)-k*k
          const h=8-27.5*t+6*t**4+2.69*cos(3*a)*t+1.19*k*k
          return [...radial(angle,r,h),j%2?flower:canopy?0xfc8332:0xff355e,.74+.48*t-.114*k,7,k,t]
       })
       grid(base,2,high?4:3,(u,t)=>{
          const k=2*u-1
          const angle=a+.851+k*1.038+.17*t
          const r=4.8+1.53*t+4.62*sin(PI*t*.697)-k*k
          const h=4.3-18*t+3.1*k*k
          return [...radial(angle,r,h),canopy?0xb01637:j%2?0x752194:0xa02e9f,.43+.663*t+.147*k*k,7,k,t]
       })
    }
    for(let i=0;i<(high?7:4);i++){
      const a=2.399*i+.74
      const h=i?-23.1-2.88*cos(i*11.3):-29.6
      const end=radial(a,i?10.19:1.44,h)
      pipe(base,[[...radial(a,i?4:1,-7),.61],[...radial(a,i?6:1,-15),.45],[...end,.39]],0xff8b77,3)
      oval(base,...end,1.1*size,1.72*size,1.1*size,i?yellow:0xffdaba,0,4,3)
    }
 }
 bloom([0,28.7,-55.1],1,.846,true)
 bloom([-s*72,-28,-116],.864,.265)
 bloom([-s*119,48,-132],.743,.432)
 pipe(base,[[-s*35,110,-137,2.03],[-s*61,134,-137,1.3],[-s*96,126,-130,1.08],
    [-s*111,112,-139,1.01]],moss,5)
 oval(base,-s*111,101,-139,5.71,13.1,5.7,flower,0,6,5)
 leaf([-s*61,134,-137],s>0?3.49:.51,53,11,8)
 leaf([-s*61,134,-137],s>0?2.91:1,65,-6.1,9)
 const mesh=g.finish(material,'Pendientes de fucsia',true)
 mesh.position.set(site.x,site.y,-site.d)
 mesh.rotation.y=site.yaw
 return mesh
}
