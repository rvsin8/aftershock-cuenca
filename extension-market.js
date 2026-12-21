// Each of the nine covered market islands follows its mapped four edges.
// Their long sides carry woven ponchos and shawls. One stall at the west
// end has a potter's table for the detail photograph.
import district from './district.json' with {type:'json'}
import {artisan,white,shell,stone,wood,oak,slate,copper,bronze,onyx,sides,tau} from './extension-geometry.js'
const {cos,sin,PI,round}=Math
const chalk=0xfffbef,canopy=0x31343a,metal=0x282428
const inks=[0x952537,0x235882,0x224c47,0xa73974,0xc55828,0x814b35,0xddddcf,0x373649]

function cloth(g,x,d,y,w,h,index,n=8,poncho=false){
 const {art,face}=g
 const [u,v,U,,,V]=art('weave'+index)
 const at=(i,top)=>{
   const q=i/n-.5,W=top&&poncho?w*.43:w
   const y0=poncho?y+.293*Math.abs(q):y
   return [x+q*W,d+sin(i*2.46)*.029+(top?.046:0),top?y+h-.037*Math.abs(q):y0+.014*sin(i*1.9)]
 }
 for(let i=0;i<n;i++){
   const p=at(i,0),q=at(i+1,0)
   const a=u+(U-u)*i/n,b=u+(U-u)*(i+1)/n
   const k=.84+.12*cos(i*2.46)
   face([p,q,at(i+1,1),at(i,1)],white,[k*.79,k*.89,k,k*.92],'atlas',[a,v,b,v,b,V,a,V])
   const drop=([x,d,y],dx)=>[x+dx,d,y-.07-.027*sin(i*2.99)]
   face([p,drop(p,.009),drop(p,-.014)],i%2?shell:inks[index])
 }
}
const islands=district.blocks.filter(([id])=>id>=1188758461&&id<=1188758469)
export function mercado(materials){
 const g=artisan('Tejidos',materials,12911)
 const {face,edge,panel,trim,plate,contact,r}=g
 const signs=['ropa','shoes','gallery','hats','clothes','otavalo','artesanias','shoes','clothes']
 for(const [id,,corners] of islands){
   const k=id-1188758461
   const centre=corners.reduce(([x,d],[u,v])=>[x+u/4,d+v/4],[0,0])
   // Raised ridge with a slight hip. Both endpoints sit inside the roof.
   const ridge=[1,3].map(n=>{
     const [u,v]=corners[n],[x,d]=corners[(n+1)%4]
     return [(u+x)*.317+centre[0]*.366,(v+d)*.317+centre[1]*.366,3.73]
   })
   const outer=corners.map(([x,d])=>[x+Math.sign(x-centre[0])*.438,d+Math.sign(d-centre[1])*.438,3.098])
   for(let j=0;j<4;j++){
     const next=(j+1)%4,side=!!(j%2)
     const p=outer[j],q=outer[next]
     face(side?[p,q,ridge[j>>1]]:[p,q,ridge[j?1:0],ridge[j?0:1]],canopy)
     edge(p,q,L=>{
        trim(L*.5,-.005,2.936,L,.12,.164,metal)
        panel(L*.5,-.007,2.974,L,.018,0xa39a8b)
        for(let i=0;i<L;i+=1.08)panel(i,-.008,3.014,.038,.034,bronze)
     })
     edge(corners[j],corners[next],L=>{
       const bays=round(L/2.71),w=L/bays
       panel(L*.5,0,.205,L,2.862,onyx)
       contact(L*.5,-.072,.232,L*1.23,1.529)
       trim(L*.5,-.109,.214,L,.134,.137,slate)
       trim(L*.5,-.104,2.721,L,.118,.232,canopy)
       for(let i=0;i<bays;i++){
         const a=(i+.5)*w,pottery=k===2&&j===2&&(i===1||i===2)
         const dark=r()<.169&&!pottery
         const name=dark?'door'+(3+~~(3*r())):pottery?'door2':'stall'+~~(4*r())
         panel(a,-.033,.336,w-.061,2.403,white,[.71,1,1,.55],name)
         trim(w*i,-.162,.224,.102,.179,2.797,metal)
         if(dark||pottery)continue
         trim(a,-.232,.383,w*.9,.189,.34,wood)
         // Changing the number, height and colour of the textiles breaks
         // up the long roof edges without a mesh or material per garment.
         if((i+j)%2===0){
           cloth(g,a-.43,-.212,1.176,.832,1.396,~~(r()*8),5,r()>.37)
           cloth(g,a+.45,-.188,1.401,.752,1.193,~~(r()*8),5)
         }else cloth(g,a+.48*(r()-.5),-.211,1.047,1.213,1.537,~~(r()*8),7,true)
         for(let n=-1;n<=1;n++){
           const u=a+n*w*.281
           for(let t=0;t<2;t++){
             const W=w*(.229+r()*.043)
             const z=.735+t*.135
             panel(u,-.274+t*.044,z,W,.137,chalk,.824,'weave'+~~(r()*8))
             face([[u-W/2,-.275,z+.136],[u+W/2,-.275,z+.136],[u+W/2,-.033,z+.136],[u-W/2,-.033,z+.136]],inks[~~(r()*8)])
           }
         }
       }
       if(side||k===2&&j===2){
         const label=signs[k]
         plate(k===2&&j===2?4.941:L*.5,-.487,2.564,1.635,.519,label)
       }
     })
   }
 }
 return g.finish()
}

export function ceramica(materials){
 const g=artisan('Cerámica',materials,4418)
 const {face,art,box,flat,contact,frame,rod,plate,r}=g
 // The cobalt and copper glazes wrap all the way around the jar, including
 // the back. The lip, inside reveal, exposed foot and handle are solid.
 const cobalt=0x144a84,sky=0x70acbb,jade=0x24796d,amber=0xd99836
 function vessel(x,d,y,h,w,style,shape,n,handle){
   const tone=style?jade:cobalt
   const [u,v,U,,,V]=art('ceramic'+style)
   const contour=shape===0?
    [[0,.55],[.045,.562,copper],[.066,.536,shell],[.104,.558,tone],[.167,.712,white],
     [.245,.869,0],[.388,.998,0],[.494,1,0],[.624,.912,0],[.713,.732,0],[.755,.608,white],
     [.774,.542,tone],[.855,.476,chalk],[.907,.47,tone],[.931,.541,white],[.957,.556,tone],
     [.993,.547,tone],[1,.51,sky],[.988,.433,tone],[.879,.409,shell],[.783,.442,stone],[.709,0,0x725844]]:
    shape===1?[[0,.509],[.083,.48,copper],[.126,.542,tone],[.186,.598,chalk],[.324,.677,0],[.819,.964,0],
     [.921,.996,shell],[.975,1,tone],[1,.974,sky],[.999,.931,tone],[.821,.869,chalk],[.51,.676,0],
     [.32,.605,0],[.223,.415,tone],[.219,0,white]]:
     [[0,.682],[.082,.714,copper],[.104,.693,tone],[.159,.882,white],[.338,.947,0],[.858,.975,0],
      [.913,.997,white],[.984,1,tone],[1,.936,sky],[.986,.859,tone],[.354,.832,shell],[.176,0,stone]]
   const at=(i,k)=>[x+w*contour[k][1]*cos(i*tau/n),d+w*contour[k][1]*sin(i*tau/n),y+h*contour[k][0]]
   const repeats=shape===0?2:3
   for(let k=1;k<contour.length;k++){
     const [,a,c]=contour[k]
     for(let j=0;j<n;j++){
       const b=at(j,k-1),e=at(j+1,k-1),q=at(j+1,k),p=at(j,k)
       const m=j%(n/repeats),A=u+(U-u)*m*repeats/n,B=A+(U-u)*repeats/n
       const vert=i=>v+(V-v)*(contour[i][0]-(shape===0?.167:shape===1?.186:.159))/(shape===0?.546:shape===1?.633:.699)
       const S=vert(k-1),T=vert(k)
       const tint=[.809,.809,.927,.927].map(f=>f*(.937+.113*cos(j*tau/n+1.24)))
       if(c)face(a?[b,e,q,p]:[b,e,p],c,tint,'brass')
       else face([b,e,q,p],white,tint,'glaze',[A,S,B,S,B,T,A,T])
     }
   }
   if(handle)for(let j=0;j<16;j++){
     const path=i=>{
       const a=PI*i/16
       return [x+handle*w*((shape?.9:.737)+.664*sin(a)-.199*cos(a)),d,y+h*(.598+.268*cos(a))]
     }
     rod(path(j),path(j+1),w*.115,j===4||j===11?amber:tone,8)
   }
   contact(x,d,y+.002,2.66*w,2.64*w)
 }
 frame(110.1,-136.94,-1,.032,()=>{
   const y=.996
   box(0,.068,.246,2.664,.561,.67,wood)
   box(0,.031,.916,2.803,.664,.072,oak)
   for(let i=-2;i<=2;i++)flat(i*.56,.03,.992,.561,.65,white,1,'weave'+(i%2?4:0))
   for(let i=-2;i<=2;i++)cloth(g,i*.56,-.312,.419,.565,.577,i%2?4:0,14)
   vessel(0,0,y,.493,.181,0,0,48,1)
   vessel(.438,-.072,y,.19,.112,1,2,30,1)
   vessel(-.52,.04,y,.376,.155,1,0,30,-1)
   vessel(-.296,-.167,y,.097,.123,0,1,30)
   vessel(.802,.018,y,.144,.167,0,1,24)
   vessel(1.126,.154,y,.331,.134,0,0,24,1)
   vessel(-1.061,.018,y,.284,.171,1,1,24)
   // Slanted letterpress card.
   box(.525,-.124,y,.014,.051,.193,oak)
   plate(.525,-.149,y+.047,.171,.117,'price')
   for(let j=0;j<3;j++){
     const h=1.015+j*.516
     box(0,.416,h,2.861,.243,.063,oak)
     for(let i=0;i<9;i++){
       const u=(i-4)*.307
       vessel(u,.395,h+.063,.162+r()*.259,.085+r()*.048,(j+i)%2,~~(r()*3),12,false)
     }
   }
   for(const s of sides){
     box(s*1.425,.387,.225,.068,.26,2.433,wood)
     cloth(g,s*1.689,.24,.661,.417,1.953,s+4,12)
   }
 })
 return g.finish()
}
