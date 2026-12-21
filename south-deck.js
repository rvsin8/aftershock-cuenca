import {random,side,navy,iron,steel,tin,brass,amber,cream,white,aqua,sea,oxide,wood} from './south-kit.js'
import {path,ground,sections,bends,hurdles} from './south-path.js'

const {PI,min,max,abs,ceil,floor,cos,sin}=Math
const W=2.93
const stair=s=>s===44||s===210||s===351
function edge(s,lift=0){
  const {x,y,d,yaw}=path(s),a=cos(yaw),b=sin(yaw)
  return (X,Y=0)=>[x+a*X,y+lift+Y,d+b*X]
}
export function walkway(k){
  const {face,at,absolute,place,world,near,front,flat,shade,box,rod,shaft,cable}=k
  const rand=random(251413)
  function span(a,b,l,r,h,co,tile='plain',light=1,style=0,flip=false){
    face([a(l,h),a(r,h),b(r,h),b(l,h)],co,tile,light,flip,style)
  }
  function curb(a,b,l,r,h,y,c,tile){
    span(a,b,l,r,h,c,tile)
    for(const x of [l,r])face([a(x,y),b(x,y),b(x,h),a(x,h)],c,tile,.77)
  }
  // The walkable surface is ruled between exact route normals. The same
  // cross sections describe both edges of the easing ramps and curved gaps.
  function floorSkin(start,end,surface){
    const clay=surface==='tile',stone=surface==='stone',plank=surface==='plank'
    const count=ceil((end-start)/(plank?.322:stone?1.442:clay?1.07:.76))
    const width=(end-start)/count
    function atEdge(s){return edge(s,stair(end)&&abs(s-end)<1e-6?-2.82:0)}
    const rim=clay?oxide:stone?0xd9bc95:plank?wood:iron
    for(let i=0;i<count;i++){
      const s=start+width*i,t=start+width*(i+1)
      const a=atEdge(s),b=atEdge(t),u=atEdge(s+.005),v=atEdge(t-.005)
      span(a,b,-W,W,-.027,plank?0x3b241b:0x40322b)
      const join=plank?([-.4,.2,-.2,.5][floor(i/7)%4]):0
      const texture=stone?'stone':plank?'wood'+floor(rand()*4):clay?'tile':'tread'
      for(const j of side){
        const startX=join+j*.005
        const limit=j*W
        const lum=.9+rand()*.13
        const color=plank?0xffefdc:stone?0xf5e2c7:clay?0xffeee2:0xcfd8db
        if(plank||stone){
          span(u,v,startX,limit,0,color,texture,[lum,lum*.64,lum*.74,lum],0,i%2===1)
        }else{
          const parts=clay?2:3
          for(let q=0;q<parts;q++){
            const l=startX+(limit-startX)*q/parts
            const r=startX+(limit-startX)*(q+1)/parts
            span(u,v,l,r-j*.008,0,color,texture,[lum,lum*.88,lum*.93,lum*.98],clay?.07:.37)
          }
        }
        face([a(limit,-.293),b(limit,-.293),b(limit,.004),a(limit,.004)],rim,plank?texture:'metal',.81)
        if(!plank||i%2===0)curb(u,v,j*2.741,j*W,.044,-.033,rim,plank?texture:stone?'plaster':'metal')
        if(!stone){
          span(a,b,j*2.6,j*2.686,.008,aqua,'metal',1.14)
          if(plank?i%6!==5:i%4!==3)span(u,v,j*2.44,j*2.55,.009,amber,'metal',1.13,-.043)
        }else{
          span(u,v,j*2.44,j*2.724,.006,navy,'metal',.91)
          const half=width*.5
          for(let q=0;q<2;q++){
            const m=s+(q+.5)*half
            span(atEdge(m-.103),atEdge(m+.103),j*2.474,j*2.688,.012,white,'rose')
          }
          span(u,v,j*2.389,j*2.429,.007,brass,'metal')
        }
        if(clay){
          const g=j*2.94,out=j*4.16
          face([a(g,.04),a(out,-.54),b(out,-.54),b(g,.04)],white,'tile')
          face([a(out,-.728),b(out,-.728),b(out,-.54),a(out,-.54)],wood,'wood0')
          world()
          for(let q=0;q<6;q++){
            const x=s+width*(q+.5)/6
            const pos=edge(x)
            rod(pos(g,.036),pos(out,-.55),.082,q%2?0xc16845:0xb25734,'metal',5,.091)
          }
        }
      }
    }
    for(const s of [start,end]){
      const a=atEdge(s)
      for(const j of side){
        face([a(0,-.3),a(j*W,-.3),a(j*W,0),a(0,0)],rim,plank?'wood1':'metal')
        if(clay)face([a(j*W,-.7),a(j*4.16,-.7),a(j*4.16,-.54),a(j*W,.04)],wood,'wood1')
      }
    }
  }
  function railing(start,end,kind){
    const sandstone=kind==='stone',clay=kind==='tile'
    const n=ceil((end-start)/(sandstone?3.61:2.76))
    for(let i=0;i<=n;i++){
      const station=t=>start+.124+(end-start-.248)*t/n
      const s=station(i),t=station(i+1),a=edge(s),b=edge(t)
      const turn=bends.find(p=>s>=p.s-1.82&&s<p.exit+1)
      const arch=sandstone||clay,high=arch?.812:1.012
      const pigment=clay?0xe6c497:sandstone?0xd4aa83:turn?amber:aqua
      for(const j of side){
        const x=j*2.86,[X,Y,D]=a(x)
        const base=s<85?18:s>121&&s<159?5:s>181&&s<225?6:.01
        const post=Y-base
        at(s)
        if(post>.4){
          box(x,-post*.5-.1,0,arch?.245:.149,post-.16,arch?.248:.143,arch?0x97786b:iron,arch?'stone':'metal')
          if(!base||base<.1){
            box(x,-post+.089,0,.472,.161,.469,iron,'metal')
            shade(x,-post+.074,0,1.7,1.3)
          }
        }
        if(arch){
          box(x,.115,0,.321,.218,.331,0x986344,'stone')
          box(x,.448,0,.232,.58,.234,pigment,'plaster')
          box(x,.728,0,.323,.168,.341,pigment,'stone')
          box(x,.845,0,.382,.072,.366,cream,'plaster')
          if(i%2===0)shaft(x,.875,0,[[0,.113],[.059,.142],[.102,.074,brass],[.23,.102],[.302,.054],[.366,.004,brass]],pigment,6,'plaster')
          near(()=>{
            for(const yaw of [j*PI/2,0])place(x,.456,0,0,0,-yaw,()=>{
              front(0,0,-.119,.159,.319,0xa16b4d)
              front(0,0,-.122,.141,.151,white,'rose')
            })
          })
        }else{
          box(x,.066,0,.202,.148,.204,iron,'metal')
          rod([x,-.29,0],[x,high+.054,0],.051,pigment,'metal',6,.051,true)
          box(x,high-.125,0,.114,.122,.122,amber,'metal')
        }
        shade(x,.055,0,.721,.81)
        if(i===n)continue
        world()
        if(s>78&&s<85){
          rod(a(x,18-Y),b(x,18-ground(t)),.112,iron,'metal',4)
        }
        if(post>.85){
          rod(a(x,-.301),b(x,-.312),.116,arch?wood:iron,'metal',4)
          if(post>1.912&&ground(t)>1.7){
            const A=a(x,-.343),B=b(x,-.343)
            const depth=min(3.68,post-.45,ground(t)-.49)
            if(depth>.6)rod(i%2?A:B,i%2?b(x,-depth):a(x,-depth),.061,arch?wood:iron,'metal',4)
          }
        }
        if(arch){
          rod(a(x,.674),b(x,.674),.067,brass,'bronze',6)
          rod(a(x,.18),b(x,.18),.051,wood,'metal',4)
          const m=edge((s+t)/2)
          for(const c of [a,b]){
            rod(c(x,.649),m(x,.184),.029,wood,'metal',4)
            rod(c(x,.184),m(x,.649),.029,wood,'metal',4)
          }
        }else{
          rod(a(x,high),b(x,high),.048,turn?amber:steel,'metal',5)
          cable(a(x,.54),b(x,.54),.113,.021,cream,5,'rope')
        }
        if(turn&&j===turn.bend&&i%2===1){
          at(s)
          place(x,1.24,0,0,0,-j*.65,()=>{
            box(0,0,0,.579,.567,.072,iron,'metal')
            front(0,0,-.038,.544,.545,white,'right',j>0,1,-.207)
          })
        }
      }
    }
  }
  for(const [a,b,,type] of sections){
    // Street runs retain the paving and painted kerbs of the shared city.
    if(a>=439||a===295)continue
    floorSkin(a,b,type)
    if(a!==351)railing(a,b,type)
  }
  world()
  for(const j of side){
    const a=edge(79.8),b=edge(84.876)
    for(const y of [-3.162,-9.04]){
      rod(a(j*2.86,y),b(j*2.86,-.387),.123,aqua,'metal',6)
    }
  }
  // Movable barricade markings are distinct from permanent curb inlays.
  for(const [s,type] of hurdles){
    const grab=type==='climb'||type==='zip'||type==='swing'
    const z=s-(grab?3.47:type==='gap'?2.38:3.82)
    const arrow=type==='right'||type==='left'
    const tile=arrow?'right':type==='slide'?'down':type==='zip'?'ride':type==='swing'?'swing':'up'
    const x=arrow?(type==='left'?-1.52:1.52):0
    const h=z>295&&z<351||z>439?.019:.021
    span(edge(z-.5),edge(z+.5),x-.48,x+.48,h,white,tile,1,-.139,type==='left')
    if(!grab&&type!=='gap')continue
    for(const sign of side){
      const a=edge(s-.504),b=edge(s-.109)
      span(a,b,sign*.02,sign*2.72,.015,white,'caution',1,-.133)
    }
  }
}
