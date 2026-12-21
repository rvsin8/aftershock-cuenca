// Extruded steel lettering on a low rail. The U and inverted U have the
// same outer contour, with a smaller gold arch set inside the latter.
import {ShapeUtils,Vector2} from 'three'
import {artisan,tau,slate,bronze,sides} from './extension-geometry.js'
const {cos,sin,PI}=Math
const scarlet=0xd41e24,crimson=0x9b1017,edge=0xff5544
export function letters(materials){
 const g=artisan('Letras',materials,6171),{box,frame,face,contact}=g
 frame(111.4,-72,1,-.027,()=>{
   const line=(a,b,m)=>Array.from({length:m+1},(_,k)=>a+(b-a)*k/m)
   const arc=(x,y,r,a,b,m)=>line(a,b,m).map(t=>[x+r*cos(t),y+r*sin(t)])
   function cut(x,loop,holes=[],color=scarlet,side=crimson,lip=edge,depth=.37){
     const poly=loop.map(p=>new Vector2(...p))
     const gaps=holes.map(row=>row.map(p=>new Vector2(...p)))
     const facets=ShapeUtils.triangulateShape(poly,gaps)
     const points=[poly,...gaps].flat()
     const pos=({x:u,y},v)=>[x+u,v,y+1.166]
     for(const tri of facets){
       face(tri.map(i=>pos(points[i],-depth*.5)),color)
       face(tri.map(i=>pos(points[i],depth*.5)),side)
     }
     for(const row of [poly,...gaps]){
       for(let i=0;i<row.length;i++){
         const a=row[i],b=row[(i+1)%row.length]
         for(const [f,t,c] of [[-.5,-.467,lip],[-.467,.5,side]])
           face([pos(a,f*depth),pos(b,f*depth),pos(b,t*depth),pos(a,t*depth)],c)
       }
     }
   }
   const c=[...arc(0,0,.864,.694,tau-.693,40),...arc(0,0,.525,tau-.706,.706,30)]
   cut(-4.352,c)
   const u=(r,h)=>[[-r,h],...arc(0,-.065,r,PI,tau,26),[r,h],[r-.329,h],
      ...arc(0,-.065,r-.329,tau,PI,24),[-r+.329,h]]
   cut(-2.753,u(.792,.856))
   cut(-.99,[...arc(0,0,.864,0,tau-.64,45),...arc(0,0,.543,tau-.676,PI+.134,18),[.864,-.073]],
     [[...arc(0,0,.543,PI-.38,.38,14)]])
   cut(.748,u(.79,.858).map(([a,b])=>[a,-b]))
   cut(.748,u(.421,.535).map(([a,b])=>[a,-b-.015]),[],0xffca24,0xc87812,0xffe981,.28)
   cut(2.474,c)
   cut(4.11,[...arc(0,0,.864,0,tau-.691,41),[.666,-.853],[.859,-.853]],
     [arc(0,0,.535,0,tau-.001,36)])
   box(0,0,.213,10.789,.543,.092,slate)
   for(const s of sides)box(0,s*.262,.282,10.72,.027,.014,bronze)
   contact(0,0,.233,12.2,1.47)
   for(let k=0;k<6;k++)contact(-4.211+k*1.69,0,.236,2.31,1.179)
 })
 return g.finish()
}
