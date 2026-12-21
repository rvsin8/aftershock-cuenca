import {dye} from './life-rig.js'
import {LEATHER,METAL,POLISH,WOVEN,LINEN} from './cast-detail.js'
const {PI,sin,cos}=Math
const dark=0x22242a, silver=0xb6b8b1, bronze=0xaa7542,red=0xbc4434,ivory=0xefe3c9
function camera(r,p){
 const {ring,pipe,slab,oval,lod}=r
 const vinyl=0x383334
 slab(p,dark,0,0,0,151,89,53,LEATHER,8)
 slab(p,vinyl,-52,-5,-29,39,77,21,LEATHER,7)
 slab(p,silver,0,35,-2,154,25,58,METAL,7)
 slab(p,silver,0,-41,-1,152,7,54,METAL,6)
 slab(p,dark,10,-3,27,101,65,6,METAL)
 slab(p,0x3e505a,10,-4,31,92,59,4,POLISH)
 slab(p,dark,43,36,1,34,27,65,METAL)
 slab(p,0x364754,43,36,-33,21,16,5,POLISH)
 slab(p,0x26272c,43,36,35,25,20,3,POLISH)
 slab(p,0x91b5ad,43,36,38,18,12,3,POLISH)
 ring(p,dark,[[45,15,15,-7,-45],[56,15,15,-7,-45]],14,METAL)
 ring(p,silver,[[56,7,7,-7,-45],[60,7,7,-7,-45]],10,METAL)
 const cylinder=(co,front,back,rad,kind=METAL)=>pipe(p,co,rad,[[9,-3,back],[9,-3,front]],lod?10:32,kind)
 cylinder(silver,-35,-21,42)
 cylinder(dark,-104,-35,41)
 cylinder(silver,-99,-97,42)
 cylinder(0x2e484f,-107,-103,35,POLISH)
 cylinder(0x14191c,-108,-107,28,POLISH)
 cylinder(0x223338,-110,-108,21,POLISH)
 cylinder(0x12131a,-111,-110,17,POLISH)
 // The strap is weighted between the camera body and the neck.
 for(let side of [-1,1]){
   const strap=[[side*76,18,2,4,0],[side*84,-26,4,5,.07],[side*116,-86,19,9,.22],
     [side*132,-129,15,10,.4],[side*139,-122,15,11,.604],[side*115,-73,7,12,.78],
     [side*94,1,46,12,.93],[side*81,45,113,11,1],[side*79,63,142,10,1],[side*56,45,194,8,1]]
   pipe(p,0x342824,10,strap,6,LEATHER)
   if(!lod)pipe(p,0xa96a3b,3,strap.map(([x,y,z,r,w])=>[x+side*r*.98,y,z,2.2,w]),5,LEATHER)
 }
 if(lod)return
 cylinder(red,-47,-44,42)
 oval(p,red,-11,35,-33,8,8,3,10,POLISH)
 for(let j=0;j<42;j++){
   let a=j*PI/21,x=9+41*sin(a),y=-3+41*cos(a)
   pipe(p,dark,1.45,[[x,y,-86],[x,y,-57]],5,LEATHER)
 }
 for(let i=0;i<4;i++){
   oval(p,i===1?0xffffff:0x689eaf,23-i*3.2,9+2*i,-111,1.3,1.9,1.3,5,POLISH)
   oval(p,i===3?red:steelColor,-56,21-i*14,29,5,5,3,6,METAL)
 }
 for(let s of [-1,1]){
   pipe(p,silver,2,[[s*76,25,2],[s*82,27,2],[s*82,21,2],[s*76,21,2]],6,METAL)
 }
}
const steelColor=0x82857d
function bouquet(r,p){
 const {ring,pipe,slab,oval,lod}=r
 const paper=0xd4a461,jade=0x4d6b36
 // Kraft paper, twine, and individually splayed rose petals.
 ring(p,paper,[[-112,24,22],[-27,23,21],[33,38,35],[118,89,76],[154,101,92],[148,94,83],[132,82,74]],20,LINEN,(q,a,i)=>{
    q.h*=.96+.128*sin(a*7);if(i>3)q.y+=26*cos(a*3+.53)+18*cos(a)
 })
 ring(p,0xb84237,[[-19,27,25],[0,31,29],[12,34,31]],13,WOVEN)
 for(let s of [-1,1]){
    pipe(p,0xc15137,6,[[0,0,-31],[34*s,26,-32],[39*s,4,-34],[0,-6,-33],[24*s,-18,-32],[32*s,-47,-33]],5,WOVEN)
 }
 for(let i=0;i<(lod?6:12);i++){
   let a=i*2.399,rr=94*Math.sqrt(i/12),x=rr*sin(a),z=rr*cos(a),y=239-rr*.69+8*sin(i*4.1)
   const rose=[0xd7293e,0xf09077,0xf9e4bf,0xc72b3a][i%4]
   pipe(p,jade,3,[[x*.18,-154,z*.18],[x*.15,-69,z*.15],[x*.22,42,z*.22],[x,y,z]],5,LINEN)
   oval(p,rose,x,y,z,lod?46:25,lod?45:26,lod?43:26,7,LINEN)
   if(!lod){
      for(let k=0;k<6;k++){
        let t=k*2.399+i,r=16+k*1.8
        const pc=dye(rose,.73+k*.088)
        oval(p,pc,x+r*cos(t),y+10-k*1.8,z+r*sin(t),13,20,13,5,LINEN)
      }
      oval(p,dye(rose,1.17),x,y+21,z,10,9,10,5,LINEN)
   }
   if(i>3)pipe(p,i%2?jade:0x769038,10,[[x*.5,98,z*.55,6],[x*1.26,168,z*1.26,19],[x*1.62,203,z*1.62,1]],5,LINEN)
 }
}
function folded(r,p){
 const {ring,pipe,lod}=r
 const lines=[0xffdf92,0x9b3228,0x267170,0x783630,0xf8c17b]
 const wave=(q,a)=>{q.y+=6*sin(a*3)+2*sin(a*6);q.h*=.96+.12*sin(a*7)}
 ring(p,0x2e5459,[[-112,142,32],[-88,150,34],[3,148,39],[83,144,36],[116,149,29]],23,WOVEN,wave)
 for(let i=-3;i<=3;i++){
    let y=i*32
    ring(p,lines[(i+4)%5],[[y,151,41],[y+13,151,41]],23,WOVEN,wave)
 }
 if(!lod){
   for(let i=-9;i<10;i++){
     const x=i*15,y=-106+4*sin(i*.77)
     pipe(p,i%2?ivory:0xa64938,4.5,[[x,y,-6],[x+4,y-17,-6],[x+2,y-26,-2],[x-5,y-49,-9,3]],5,WOVEN)
   }
 }
}
function book(r,p){
 const {slab,pipe,lod}=r
 const walnut=0x7d422b
 for(let side of [-1,1]){
   slab(p,walnut,side*69,0,-4,137,184,21,LEATHER)
   slab(p,0xe9d8ae,side*68,0,3,131,176,15,LINEN)
   if(lod)continue
   const tone=side<0?0x313334:0x915737
   slab(p,tone,side*67,73,12,95,7,2,LINEN)
   for(let i=0;i<14;i++){
     slab(p,tone,side*(71+i%3),55-i*9,12,85+12*sin(i*6),2.5,2,LINEN)
   }
 }
 pipe(p,walnut,6,[[0,-90,4],[0,92,4]],7,LEATHER)
 if(lod)return
 // Two folds allow the turning page to curl. The surface on each
 // side carries its own paragraph and a terracotta chapter heading.
 const fold=r.bone(p,0,0,15),edge=r.bone(fold,67,0,0)
 p.leaf={fold,edge}
 for(let part of [fold,edge]){
    slab(part,0xf5e7cb,33,0,0,67,171,1.24,LINEN)
    for(let side of [-1,1]){
       slab(part,0x975339,part===fold?39:22,68,side*.86,part===fold?56:44,4.7,.6,LINEN)
       for(let row=0;row<14;row++){
          const w=part===fold?53:row%6===4?17:45+5*sin(6*row+side)
          slab(part,0x3e3b34,part===fold?40:w/2,54-9*row,side*.85,w,1.9,.56,LINEN)
       }
    }
 }
}
function phone(r,p){
 const {slab,oval,lod}=r
 slab(p,0x3a5f62,0,0,0,76,145,12,LEATHER,4)
 slab(p,dark,0,0,5,71,138,6,METAL)
 slab(p,0x92b7bc,0,0,8,67,133,2,POLISH)
 if(!lod){
   slab(p,0x314c4e,-18,53,-7,28,27,5,METAL)
   for(let i=0;i<2;i++)oval(p,0x19181a,-25+i*11,57-i*9,-11,7,7,3,10,POLISH)
   slab(p,dark,0,-62,10,29,2,1,POLISH)
   slab(p,ivory,0,57,10,24,4,1,POLISH)
 }
}
function basket(r,p){
 const {ring,pipe,oval,lod}=r
 // A market shopper's reed basket. The groceries sit below the swinging
 // point and the handles flex at two brass rivets.
 const reed=0xc98e56,reedDark=0x975c35
 const plait=(v,a,k)=>{v.h*=.98+.147*cos(18*a+PI*k)}
 ring(p,reed,[[-396,59,115,0,0,.52],[-382,73,129],[-248,96,168],[-225,99,171],[-218,94,165],[-238,89,154]],24,WOVEN,plait)
 for(let i=0;i<2;i++){
   const side=i?-1:1
   pipe(p,reedDark,11,[[side*46,-252,-148],[side*45,-184,-125],[side*27,-68,-87],[side*10,-4,-53],[side*8,0,2],[side*10,-4,49],[side*27,-60,89],[side*42,-182,133],[side*42,-253,152]],7,LEATHER)
 }
 if(!lod){
   for(let i=0;i<14;i++){
      const y=-382+i*11,w=74+i*1.84,d=131+i*3.04
      ring(p,i%3?dye(reed,.91):reedDark,[[y,w,d],[y+4,w+1,d+1]],20,WOVEN,plait)
   }
   ring(p,reedDark,[[-237,101,174],[-225,102,174],[-217,99,172]],28,WOVEN)
   for(let s of [-1,1])for(let z of [-1,1])oval(p,bronze,46*s,-250,z*160,7,7,7,6,METAL)
 }
 for(let i=0;i<7;i++){
    let x=39*sin(i*2),z=-111+37*i,y=-224+12*sin(i+.97)
    oval(p,[0xe79823,0x9dba37,0xde752d,0xc03629][i%4],x,y,z,42,44,41,8,LINEN)
    if(!lod)oval(p,0x535525,x,y+43,z,8,5,7,6,LINEN)
 }
 for(let i=0;i<5;i++){
   let x=41*sin(i*1.66),z=125+36*cos(i*1.035)
   pipe(p,i%2?0x4c6929:0x799640,10,[[0,-284,81,6],[x*.87,-197,z,16],[x*1.23,-132,z*1.08,23],[x*1.42,-85+19*cos(i),z*1.17,1]],6,LINEN)
 }
}
export function fitProp(rig,style,spine){
 const p=style.prop==='camera'?rig.bone(spine,0,452,-174):rig.bone(spine)
 ;({camera,bouquet,folded,book,phone,basket})[style.prop](rig,p)
 return p
}
