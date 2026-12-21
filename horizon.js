import * as T from 'three'
import district from './district.json' with {type:'json'}
import {tiles,Batch} from './city.js'
import {random,tex} from './route.js'

// The blocks outside the playable corridor use projected OSM footprints.
// Each street front has its own bay spacing, floor count, plaster and eaves.
const {PI,cos,sin,round,min,max,hypot,abs}=Math
function shopfronts(r){
 return tex(1536,1024,(c,w,h)=>{
   const colors=['#edddc1','#a8674d','#d19a65','#ffd993','#dbc8b4','#eee2ce','#dad3ca','#dca087','#d9b1a3','#cadace','#efdfd0','#efe6d1']
   for(let i=0;i<12;i++){
     const x=i%6*256,y=Math.floor(i/6)*512
     c.save();c.translate(x,y)
     const panel=(u,v,b,l,color)=>{c.fillStyle=color;c.fillRect(u,v,b,l)}
     panel(0,0,256,512,colors[i])
     for(let k=0;k<470;k++)panel(r()*247,r()*484,2+r()*8,6+r()*24,r()>.5?'#5944310b':'#ffffff12')
     for(let j=0;j<4;j++){
       const y=j*128
       const late=i>8,w=late?98:55,base=x=>panel(x,0,7,506,'#f4e5cb78')
       base(0)
       panel(0,y,256,22,'#32252055')
       panel(0,y,256,9,i%3?'#f1dfc7':'#693f2c')
       panel(0,y+7,256,2,'#5e4538cc')
       for(let cx of [64,192]){
         const glass=['#2d3c46','#51636b','#3b3642','#46372d','#444c50','#5f635e'][Math.floor(r()*6)]
         const height=late?68:77,floor=y+103
         const x=cx-w*.5
         panel(x-6,floor-height-4,w+12,height+14,'#f7eada')
         panel(x,floor-height,w,height,'#59402d')
         panel(x+4,floor-height+4,w-8,height-6,glass)
         panel(x+4,floor-height+4,w-8,22,'#a7c6c64d')
         for(let t of [.32,.67])panel(x+w*t-1,floor-height,3,height,'#d3c1aa')
         panel(x,floor-height+22,w,2,'#ddd6c4')
         panel(x-11,floor+9,w+22,10,'#3c272372')
         panel(x-10,floor+4,w+20,7,'#fff4de')
         if(!late&&j===2){
           panel(x-17,floor-23,w+34,4,'#261e1b')
           for(let q=x-16;q<=x+w+16;q+=6)panel(q,floor-22,2,34,'#211b19')
           panel(x-20,floor+12,w+40,5,'#f6ebe1')
           if(i%2)panel(x-11,floor+5,w*.9,8,'#636335')
         }
         if(j===3){
           panel(x-15,y+26,w+30,106,'#544132')
           panel(x-10,y+32,w+20,100,late?glass:'#322621')
           panel(x-6,y+42,w+12,6,'#baa284')
         }
       }
     }
     c.restore()
   }
 })
}
function cut(poly,dist){
 const a=[]
 for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],u=dist(p),v=dist(q)
    if(u>=0)a.push(p)
    if((u<0)!=(v<0))a.push([p[0]+(q[0]-p[0])*u/(u-v),p[1]+(q[1]-p[1])*u/(u-v)])
 }
 return a
}
function area(points){
 let a=0
 for(let i=0;i<points.length;i++){
   const [x,d]=points[i],[y,z]=points[(i+1)%points.length]
   a+=x*z-d*y
 }
 return a*.5
}
function boundary(p,q){
 const l=hypot(q[0]-p[0],q[1]-p[1])||.01,ax=(q[0]-p[0])/l,az=(q[1]-p[1])/l
 return {l,ax,az,v:(u,y,o=0)=>[p[0]+ax*u+az*o,y,-p[1]-az*u+ax*o],
  proj:([x,d])=>ax*(x-p[0])+az*(d-p[1]),inset:([x,d])=>ax*(d-p[1])-az*(x-p[0])}
}
const pos=([x,d],h)=>[x,h,-d]
function triangles(a){return T.ShapeUtils.triangulateShape(a.map(([x,d])=>new T.Vector2(x,d)),[])}
const church=new Map([
 [302980837,[17,14,0xd5ae79,0x548785,2]],[389946934,[20,16,0xf0cc9f,0x99594e,2]],
 [673333866,[17,11,0xf2eddb,0xc77f68,1]],[699286484,[12,4,0xf7f2df,0xba7b4a,0]],
 [1148691744,[14,8,0xdaa678,0x9d6555,2]],[634473919,[13,4,0xeddfcc,0xa56255,0]]
])
export function horizon(scene){
 const root=new T.Group();scene.add(root)
 root.name='Centro Histórico · manzanas'
 const r=random(637209),pick=a=>a[Math.floor(a.length*r())]
 const mat=(map=null)=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 const palette=[mat(),mat(shopfronts(r)),mat(tiles(r))]
 let solid,facades,roof
 const begin=()=>{[solid,facades,roof]=palette.map(t=>new Batch(t))}
 function flush(name){
   let tile=new T.Group();tile.name=name
   for(let b of [solid,facades,roof])b.add(tile)
   root.add(tile)
 }
 function box(x,y,d,w,h,l,color,cap=true){
   const p=[[x-w/2,d-l/2],[x+w/2,d-l/2],[x+w/2,d+l/2],[x-w/2,d+l/2]]
   if(cap)solid.face(p.map(v=>pos(v,y+h)),color)
   for(let i=0;i<4;i++){
     let q=p[(i+1)%4]
     solid.face([pos(p[i],y),pos(q,y),pos(q,y+h),pos(p[i],y+h)],color,null,[.68,.68,.95,.95])
   }
 }
 function drum(x,y,d,l,low,high,co,n=8){
   const v=(j,y,w)=>[x+w*cos(j*2*PI/n),y,-d-w*sin(j*2*PI/n)]
   for(let i=0;i<n;i++)solid.face([v(i,y,low),v(i+1,y,low),v(i+1,y+l,high),v(i,y+l,high)],co)
 }
 function needle(x,d,base,h,w,col,copper){
   box(x,base,d,w,h,w,col)
   for(let f of [0,.4,.88,1])box(x,base+h*f-.11,d,w+.38,.34,w+.38,0xe6d2b3)
   for(let a=0;a<4;a++){
      const u=cos(a*PI*.5),v=sin(a*PI*.5),l=w*.21
      const pt=(z,y)=>[x+u*(w*.5+.012)+v*z,base+y,-d-v*(w*.5+.012)+u*z]
      solid.face([pt(-l,h*.46),pt(l,h*.46),pt(l,h*.78),pt(-l,h*.78)],0x292725)
      for(let i=0;i<8;i++){
        let arch=j=>pt(l*cos(PI*j/8),h*.78+l*sin(PI*j/8))
        solid.face([pt(0,h*.78),arch(i),arch(i+1)],0x27241f)
      }
   }
   drum(x,base+h+.24,d,w*.27,w*.49,w*.41,copper)
   drum(x,base+h+w*.27+.24,d,w*.87,w*.41,.1,copper)
   box(x,base+h+w*1.14,d,.135,2.42,.135,0x3c342a)
   box(x,base+h+w*1.14+1.55,d,1.37,.13,.13,0x40352a)
 }
 function sanctuary(id,poly,ctr,height){
   const [h,top,color,roof,count]=church.get(id)
   const rang=poly.map(q=>q[0]),dist=poly.map(q=>q[1])
   const xmin=min(...rang),xmax=max(...rang),dmax=max(...dist)
   if(id===673333866)needle(166,-59,height-1,top,6.3,color,roof)
   if(id===389946934)for(const x of [-222,-203])needle(x,-90,height-1,top,7.1,color,roof)
   if(id===302980837)for(const d of [290,302])needle(-76.6,d,height-1,top,5.26,color,roof)
   if(id===1148691744)for(const d of [-288,-278])needle(xmax-4,d,height-1,top,4.1,color,roof)
   if(count){
     const [x,d]=ctr
     drum(x,h,d,3.92,5.33,5.33,color,16)
     for(let j=0;j<5;j++)drum(x,h+3.92+j*1.14,d,1.14,5.51*Math.sqrt(1-(j/5)**2),5.51*Math.sqrt(1-((j+1)/5)**2),roof,16)
     drum(x,h+9,d,2.4,.88,.18,0xf3daba,8)
   }else if(id===699286484){
     for(let i=0;i<3;i++)box(xmin+.56,h+i*1.2,ctr[1],1.6,1.2,9-i*2,color)
   }
 }
 function roofPlanes(q,frames,y,col,flat){
   // Planar hips are the lower envelope of the sloping eaves.
   const good=!flat&&q.length<=14&&frames.every(f=>q.every(p=>f.inset(p)>-.055))
   if(!good){
     for(let t of triangles(q)){
       const p=t.map(i=>q[i])
       if(flat)solid.face(p.map(v=>pos(v,y+.06)),col)
       else roof.face(p.map(v=>pos(v,y+.03)),col,p.flatMap(([x,d])=>[x/5,d/5]))
     }
     return
   }
   const peak=2.74
   for(const f of frames){
     let face=cut(q,p=>peak-f.inset(p)*.42)
     for(let g of frames)if(f!==g)face=cut(face,p=>g.inset(p)-f.inset(p))
     if(face.length<3)continue
     for(let i=1;i<face.length-1;i++){
       const tri=[face[0],face[i],face[i+1]]
       roof.face(tri.map(p=>pos(p,y+.42*max(0,f.inset(p)))),col,tri.flatMap(p=>[f.proj(p)*.23,f.inset(p)*.24]))
     }
   }
   let cap=q
   for(let f of frames)cap=cut(cap,p=>f.inset(p)*.42-peak)
   for(let i=1;i<cap.length-1;i++){
     const tri=[cap[0],cap[i],cap[i+1]]
     roof.face(tri.map(p=>pos(p,y+peak)),col,tri.flatMap(([x,d])=>[x*.25,d*.25]))
   }
 }
 function building([id,given,raw]){
   let q=raw.filter(([x,d],i,a)=>hypot(x-a[(i+a.length-1)%a.length][0],d-a[(i+a.length-1)%a.length][1])>.09)
   if(q.length<3||abs(area(q))<5)return
   if(area(q)<0)q.reverse()
   const frames=q.map((p,i)=>boundary(p,q[(i+1)%q.length]))
   const cx=q.reduce((a,p)=>a+p[0],0)/q.length,cd=q.reduce((a,p)=>a+p[1],0)/q.length
   const sacred=church.has(id),floors=given||pick([1,2,2,2,2,3,3,4])
   const distance=hypot(cx,cd-31),near=distance<142
   let h=sacred?church.get(id)[0]:(3.13+r()*.53)*floors+.39
   const style=pick(floors>=5?[8,9,10,11]:[0,0,1,2,3,4,5,6,7,8])
   const modern=floors>=5||(!sacred&&r()<.216)
   const wall=pick([0xfff7ee,0xfdf0d4,0xfffbea,0xf4f7ff,0xf5ddd0])
   const clay=pick([0xf1cfad,0xf1b293,0xd8b497,0xe6d3bd,0xe5b697,0xffc5a0,0xde937c,0xffe9cc,0xda9c80])
   for(let i=0;i<frames.length;i++){
     const {l,v,ax,az}=frames[i],p=q[i],mid=v(l/2,0)
     const back=mid[0]*az+(mid[2]+27)*ax>0
     const n=back||distance>230?1:max(1,round(l/10.6))
     if(l<2||back&&!near){
       solid.face([v(0,0),v(l,0),v(l,h),v(0,h)],pick([0xbe9070,0xe8d0b1,0xe1c6bf,0xb7b2a4,0xd49674,0xc09d8b]),null,[.32,.32,.92,.92])
     }else{
       const u=(style%6)/6,s=style>=6?0:.5
       for(let part=0;part<n;part++){
         const a=part*l/n,b=a+l/n
         const layers=Math.ceil(floors/4),span=h/layers
         for(let j=0;j<layers;j++){
           const y=span*j,low=s+(j===0?.002:.133),top=s+min(.498,(j===0?.002:.133)+min(.494,floors/layers*.124))
           const w=min(.164,l/n/48)
           facades.face([v(a,y),v(b,y),v(b,y+span),v(a,y+span)],wall,[u+.001,low,u+w,low,u+w,top,u+.001,top],[j?.8:.44,j?.8:.44,.95,.95])
         }
       }
     }
     if(near||l>8&&!back){
       const trim=modern?0xd2cbc0:0x9c6246
       solid.face([v(0,h-.33,.18),v(l,h-.33,.18),v(l,h,.18),v(0,h,.18)],trim)
       solid.face([v(0,h,.18),v(l,h,.18),v(l,h),v(0,h)],0xe1c0a5)
     }
   }
   roofPlanes(q,frames,h,modern?pick([0x939694,0xaaa79f,0xbcbab7,0xbbac95,0x928881]):clay,modern)
   if(sacred){sanctuary(id,q,[cx,cd],h);return}
   if(abs(area(q))>58&&distance<230){
     if(modern){
       box(cx,h,cd,3.3,2.03,4.7,0x9d9b8f)
       box(cx,h+2.03,cd,3.54,.22,4.94,0xdbd6c9)
       if(r()>.37){
         drum(cx,h+2.25,cd,.99,.62,.62,0x413d3d)
         drum(cx,h+3.24,cd,.16,.66,.22,0x37393b)
       }
     }else if(r()<.33){
       box(cx,h+.45,cd,.85,2.62,1.29,0xb99078)
       box(cx,h+3.05,cd,.963,.213,1.487,0xcbaf9b)
     }
     if(r()<.125){
       let y=h+3.65
       box(cx,h,cd,.077,5.56,.077,0x453f37)
       box(cx,y+1.13,cd,.061,.07,2.23,0x595956)
       for(let j=-3;j<=3;j++)box(cx,y+1.18,cd+j*.343,1.0+j*.14,.049,.047,0x5b5b58)
     }
   }
 }
 begin()
 solid.face([[-412,-.097,346],[391,-.097,346],[391,-.097,-401],[-412,-.097,-401]],0x918274)
 for(const [id,name,type,q] of district.streets){
   const w={secondary:8.1,tertiary:6.7,pedestrian:3.13,residential:5.3}[type]
   for(let i=1;i<q.length;i++){
     const {v,l}=boundary(q[i-1],q[i])
     if(l<.004||l>470||q[i].some(v=>Math.abs(v)>340)||q[i-1].some(v=>Math.abs(v)>340))continue
     const width=w*.5
     solid.face([v(-1,-.012,width),v(l+1,-.012,width),v(l+1,-.012,-width),v(-1,-.012,-width)],type==='pedestrian'?0xad9b84:0x625f5d)
     if(type==='pedestrian'||l<8)continue
     for(let s of [-1,1]){
       solid.face([v(0,-.009,width*s),v(l,-.009,width*s),v(l,-.009,(width+1.32)*s),v(0,-.009,(width+1.32)*s)],0xbda993)
       if(l<120)solid.face([v(1,-.008,(width-.08)*s),v(l-1,-.008,(width-.08)*s),v(l-1,-.008,(width-.21)*s),v(1,-.008,(width-.21)*s)],0xd8b974)
     }
   }
 }
 flush('Calles')
 const groups=new Map()
 for(let row of district.blocks){
   let [x,d]=row[2][0],id=Math.floor(x/135)+' / '+Math.floor(d/135)
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push(row)
 }
 for(let [name,blocks] of groups){
   begin()
   for(let b of blocks)building(b)
   flush('Barrio '+name)
 }
 return root
}
