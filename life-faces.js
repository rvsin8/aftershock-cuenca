// Anatomical rings are indexed from the underside of the chin. The twelve
// identities share topology but have independent cheek, jaw, nose, brow,
// orbital and mouth dimensions. UV anchors are in the diffuse atlas pixels.
import {blend,sat,smooth,dye} from './life-rig.js'
import {SKIN,HAIR,METAL,LEATHER,WOVEN} from './cast-detail.js'
const {sin,cos,PI,abs,min,max,pow,exp}=Math
const both=[-1,1]
// Pupil midpoint, half interpupillary spacing, nose, lip seam, chin,
// cutaneous undertone, cheek width, jaw roundness, nose breadth, hair.
const people=[
 [197,133,53,210,246,330,0xb97553,1.05,1.07,1.23,0x291b17],
 [577,135,54,209,250,326,0xcd8764,.98,.91,.89,0x211614],
 [962,134,53,206,246,327,0xa26645,1.028,.98,1.18,0x5a4940],
 [1346,135,54,211,251,329,0xc78765,1,.93,.96,0x201715],
 [195,470,53,544,582,668,0xc98967,1.024,1.02,.98,0x211716],
 [580,465,54,537,578,664,0xab6642,1.05,1.065,1.04,0x201818],
 [963,465,53,552,588,668,0xaa6848,1.035,1.09,1.16,0x534942],
 [1347,464,54,536,576,677,0xb17654,1.065,1.11,1.05,0x433832],
 [196,814,56,889,928,1017,0x945540,1.035,.98,1.21,0x1e1515],
 [581,817,54,892,933,1014,0xd48b69,.994,.89,.94,0x51281a],
 [963,812,59,888,927,1017,0x844b34,1,1.01,1.23,0x201717],
 [1347,808,55,888,929,1018,0xc08467,.99,.97,1,0x281c17]
]
export const pigment=i=>people[i][6]
// y, radius X, forward depth, back depth. Profile sampled more finely
// across the lips, nasal cartilage and orbital rims.
const profile=[
 [0,18,71,38],[4,30,85,44],[10,43,94,51],[16,49,95,58],[24,55,91,66],
 [30,58.5,91,70],[35,60,92,75],[39,61,93,80],[42,62,94,84],[45,63,94,86],
 [48,64,94,88],[51,65,93,90],[56,66,92,93],[61,67,91,95],[65,68,92,96],
 [68,69,92,97],[71,70,91,98],[74,71,91,98],[78,72,91,99],
 [82,73,91,99],[87,74,90,100],[93,75,91,101],[98,75,92,101],
 [103,75,92,101],[107,75,92,102],[111,75,92,102],[115,75,93,102],
 [118,75,94,102],[122,74,95,102],[128,74,96,101],[135,74,96,101],
 [143,75,95,100],[153,76,94,99],[162,76,91,97],[175,74,86,91],
 [186,70,80,86],[199,61,68,76],[211,49,53,65],[221,30,39,47],[226,13,21,30]
]
const reduced=profile.filter((p,i)=>[0,3,5,7,9,13,15,18,21,23,26,29,32,34,37,39].includes(i))
function spot(x,r){return exp(-x*x/(r*r))}
function degree(rows,y){
  for(let i=1;i<rows.length;i++){
    let b=rows[i],a=rows[i-1]
    if(b[0]>=y)return blend(a[1],b[1],sat((y-a[0])/(b[0]-a[0])))
  }
  return rows.at(-1)[1]
}
export function sculptFace(rig,head,style){
 const {ring,pipe,bone,oval,lod}=rig
 const {face:id,hat,glasses,bob,braid,bun,short,curls,cap}=style
 const [cx,cy,pd,nostril,mouth,chin,skin,wide,jaw,nose,hair]=people[id]
 const male=id===4||id===5||id===6||id===7||id>9
 const gray=id===2||id===6||id===7
 const eyelid=bone(head,0,110,-82),mandible=bone(head,0,71,-4)
 const cheeks=lod?null:[bone(head),bone(head)],brow=lod?null:bone(head)
 const depth=[[0,0],[41,0],[54,1],[61,3],[65,6],[68,12],[71,19],[74,23],[78,25],[82,23],[87,19],[98,14],[108,8],[123,1],[135,0]]
 const anchors=[[-16,chin+20],[0,chin],[44,mouth],[68,nostril],[110,cy],[188,cy-pd*2.38]]
 function contour(x,y,z){
    let v=abs(x)
    // corrugator, cheek pads, orbital bowl, eye, nasal tip and alae
    let forward=spot(v-15,28)*spot(y-125,9)*3.4+
       spot(v-43,24)*spot(y-86,23)*6.2-spot(v-30,24)*spot(y-109,10)*5.2+
       spot(v-31,15)*spot(y-110,5)*2.9+
       spot(v,nose*(y<89?9.4:10))*degree(depth,y)
       +spot(v-12*nose,5.4)*spot(y-72,5.5)*12.8
       -spot(v-9*nose,3.3)*spot(y-69,2.2)*5.3
    forward+=spot(v-4,2.9)*spot(y-57,10)*1.32+
      spot(v,19)*(spot(y-48,3.6)*4.25+spot(y-40,3.5)*4.49-spot(y-44,1.5)*3.18)-
      spot(v,21)*spot(y-30,4.8)*4.27-
      spot(v-20-(68-y)*.38,5.4)*spot(y-54,14)*(gray?3.2:1.4)+spot(v-54,15)*spot(y-51,22)*2.32
    return z-forward
 }
 const jawInfluence=y=>1-smooth(34,59,y)
 const cheekScale=y=>blend(jaw,wide,smooth(7,92,y))
 function front(x,y){
    let row=profile.find(p=>p[0]>=y)||profile.at(-1)
    const w=row[1]*cheekScale(y)
    return contour(x,y,-row[2]*pow(max(0,1-(x/w)**2),.346))
 }
 const rows=lod?reduced:profile
 const n=lod?24:76
 ring(head,skin,rows.map(([y,w])=>[y,w,1]),n,SKIN,(p,a,j)=>{
   const f=cos(a),s=sin(a),[y,w,rz,back]=rows[j]
   p.x=s*w*cheekScale(y)
   p.z=f>0?contour(p.x,y,-pow(f,.692)*rz):pow(-f,.848)*back
   p.y=y+smooth(.36,-.84,f)*(1-smooth(3,65,y))*34
   p.h=(.7+.26*smooth(-.42,.86,f))*(.52+.48*smooth(0,24,y))
   p.next=mandible
   p.w=jawInfluence(y)*smooth(.3,.89,f)
   if(cheeks&&f>.43&&y<113){
     const h=abs(p.x)
     p.expression=cheeks[p.x<0?0:1]
     p.lift=min(1,spot(h-29,15)*spot(y-46,17)+.437*spot(h-38,19)*spot(y-74,21))
   }else if(brow&&y>=113&&y<152&&f>.5){
     p.expression=brow
     p.lift=spot(abs(p.x)-29,25)*spot(y-126,8.54)
   }else p.lift=0
   let u=cx-p.x*pd/31.2
   let v=degree(anchors,y)
   if(y<80)u+=id===6?5:2.5
   if(y>66&&y<115)u+=(id===6?6:2)*smooth(110,66,y)
   const fade=smooth(.25,.56,f)*smooth(1,17,y)*(1-smooth(149,172,y))*(1-.85*smooth(43,71,abs(p.x))*smooth(63,130,y))
   // Pack the brim flag into the half-range of u.
   p.uv=[u/3072+(hat||cap?.5:0),1-v/1024,fade]
 },false)
 if(!lod){
   // A pair of nested skin flaps follows the bone as it blinks. This keeps
   // the orbital rim and the cranium stationary even during a full closure.
   for(let s of both){
     let pts=[]
     for(let j=0;j<11;j++){
       const x=15+3.4*j,v=sin(PI*j/10)
       pts.push([s*x,110+6*v,front(x,110)-1,.22+.54*v])
     }
     pipe(head,dye(hair,.58),.6,pts,4,HAIR)
     ring(eyelid,skin,[[-8,1,1],[-4,1,1],[0,1,1],[4,1,1],[8,1,1]],20,SKIN,(p,a,k)=>{
        const x=31+s*18*sin(a)*(1-.0055*p.y*p.y)
        p.x=s*x
        p.z=front(x,110)+82-2.5*cos(a)
        p.h=.59+cos(a)*.18
     })
   }
 }
 for(let s of both){
   const xx=s*wide
   oval(head,skin,79*xx,88,-1,11,29,17,10,SKIN)
   if(!lod){
     oval(head,dye(skin,.51),88*xx,90,-2,4,17,12,9,SKIN)
     pipe(head,dye(skin,.89),3.5,[[86*xx,68,0,1.2],[90*xx,77,6],[91*xx,96,7],[90*xx,108,1],[86*xx,112,-8],[82*xx,104,-15],[82*xx,97,-16,1]],6,SKIN)
     pipe(head,dye(skin,.66),2.8,[[92*xx,86,-12],[92*xx,86,-4],[91*xx,94,1],[91*xx,99,0,1.5]],5,SKIN)
     oval(head,skin,80*xx,65,-8,8,10,8,10,SKIN)
   }
   if(!male){
      const gold=0xeabf77
      oval(head,gold,87*xx,62,-10,3.8,4,4.6,7,METAL)
      if(!lod){
        let points=Array.from({length:17},(_,i)=>{
          let v=i*PI/8
          return [(87+10.8*cos(v))*xx,49+13.1*sin(v),-11-6*cos(v),1.4-.47*sin(v)]
        })
        pipe(head,gold,1.3,points,5,METAL)
        if(style.hat||id===8){
          for(let i=0;i<7;i++){
            let [x,y,z]=points[i+9]
            oval(head,i%2?0x77bea9:gold,x,y-3,z,1.8,3.5,1.9,5,METAL)
          }
          oval(head,0x488478,87*xx,29,-11,3.5,6.5,3.9,7,METAL)
        }
      }
   }
 }
 if(glasses){
   const metal=glasses===2?0x945635:0x372321
   for(let s of both){
      const curve=Array.from({length:21},(_,i)=>{
        let a=i*PI/10
        let x=cos(a),y=sin(a),pow=t=>Math.sign(t)*Math.abs(t)**(glasses===2?.84:.6)
        return [s*(35+26*pow(x)),108+19*pow(y),-105+9*x]
      })
      pipe(head,metal,glasses===2?1.7:2.6,curve,5,METAL)
      pipe(head,metal,2.4,[[s*60,115,-97],[s*68,115,-93],[s*83,116,-50],[s*86,116,1],[s*86,98,14]],6,METAL)
      if(!lod)oval(head,0xd6b080,s*62,115,-99,2.5,2.5,2,7,METAL)
   }
   pipe(head,metal,2.35,[[-10,112,-114],[-5,114,-115],[0,115,-116],[7,113,-115],[10,112,-114]],5,METAL)
 }
 const lock=dye(hair,gray?1.32:1.28)
 // The scalp expands from an irregular hairline around the temples to
 // a continuous crest. Following the cranial profile keeps the nape intact.
 const count=lod?10:20
 const r=Array.from({length:count+1},(_,i)=>[i,1,1])
 const comb=male?short?-.91:1.42:braid?.55:-.39
 ring(head,hair,r,lod?20:62,HAIR,(p,a,k)=>{
    const f=cos(a),s=sin(a),t=k/count
    const temple=smooth(.22,.85,f)
    const widow=(male?4:1)*cos(9*a)+sin(4*a+id)*3
    let roots=blend(43+16*(1+f)+35*smooth(-.77,.12,f),157+(.53+sin(id))*7+13*abs(s)+widow,temple)
    roots-=22*spot(f-.379,.093)
    if(short)roots+=6
    if(gray)roots+=7*temple
    const y=blend(roots,226,t),v=max(1,profile.findIndex(row=>row[0]>=y)),top=profile[v],lower=profile[v-1]
    const interp=i=>blend(lower[i],top[i],sat((y-lower[0])/(top[0]-lower[0])))
    const bulk=(male?6:8)+(short?-3:curls?3:0)
    const fall=sin(a*21+t*comb*9+1.3*sin(9*a+t*4))+1.1*cos(9*a-t*7)
    const rise=smooth(156,226,y)
    const extra=(hat||cap?2:bulk+5*smooth(.11,1,f))*(.72+abs(comb)*.37)
    const thickness=k===0?-3:(2.2+extra+fall*1.13)
    p.x=s*(interp(1)*cheekScale(y)+thickness*(1-.68*rise))+rise*comb*7
    p.y=y+(t>0?1:0)+(extra+3)*rise-.8*fall
    p.z=f>0?-pow(f,.69)*(interp(2)+thickness):pow(-f,.842)*(interp(3)+thickness)
    p.h=.89+.094*fall+.087*cos(26*a+t*11)
 },false,false)
 oval(head,hair,comb*6,221,0,41,21,42,14,HAIR)
 for(let s of both){
   if(!lod&&(gray||short)){
    for(let j=0;j<2;j++){
      let h=j*4,x=wide*s
      pipe(head,j%2?lock:dye(hair,.77),2,[[70*x,113+h,-44,.25],[78*x,132+h,-29],[80*x,138+h,2],[76*x,127+h,42],[61*x,99+h,75],[38*x,71+h,86,.1]],4,HAIR)
    }
   }
 }
 if(!lod&&!hat&&!cap&&!curls&&!(short&&id===11)){
   for(let i=0;i<13;i++){
      const a=(i-6.2)/7,x=a*65,drift=comb*8*a+sin(id)*14
      const y=181+abs(a)*9+3*sin(i*1.06),z=-102+31*a*a
      const q=[[x,y,z+8,.16],[x+drift*.47,187+8*abs(a),z-1.8,3],[x+drift*.97,200,-90+34*a*a,4],[x*.89+drift,222-19*a*a,-58,4.1],[x*.76+drift,231-28*a*a,-18,3],[x*.6,222-32*a*a,42,.5]]
      pipe(head,i%3?lock:hair,3,q,5,HAIR)
   }
 }
 if(curls)for(let i=0;i<(lod?9:45);i++){
   const a=i*2.399,r=Math.sqrt((i+.7)/(lod?9:45)),u=sin(a)*r,v=cos(a)*r
   oval(head,i%3?hair:lock,77*u,236-60*r*r,92*v,23,23,26,6,HAIR)
 }
 if(bun){
    const h=hat?66:135
    oval(head,hair,0,h,116,56,53,42,13,HAIR)
    if(!lod)for(let i=0;i<12;i++){
      let a=i*PI/6
      pipe(head,i%3?hair:lock,7,Array.from({length:6},(_,j)=>{
        const v=a+.39*j,r=21+29*sin(j*PI/5)
        return [r*cos(v),h+r*sin(v),99+13*j,7+2*sin(j*PI/5)]
      }),5,HAIR)
    }
 }
 if(bob){
   for(let s of both){
     ring(head,hair,[[-24,21,24,24,s*82],[3,25,57,34,s*76],[63,20,61,30,s*77],[112,16,59,24,s*75],[159,15,34,22,s*71]],12,HAIR,(p,a,k)=>{
       p.y+=6*sin(a*3+.73*k);p.h=.98+.245*sin(7*a+.24*k)
     })
   }
   oval(head,hair,0,64,82,86,100,38,14,HAIR)
 }
 if(braid){
   // The plaits fall behind the shawl. Weight the ends to the shoulders
   // to let her head turn naturally without pulling them through the wool.
   for(let s of both){
     const n=lod?1:3
     for(let i=0;i<n;i++){
       let trail=Array.from({length:lod?7:29},(_,j)=>{
         const t=j/(lod?6:28),a=2*PI*(i/3+4.6*t)
         const z=79+57*t+71*smooth(.063,.443,t)-21*smooth(.69,1,t)
         return [s*(48+49*t+7*sin(4*t)+8*cos(a)),86-273*t,z+6*sin(a),(lod?24:13)*(1-.35*t),smooth(.04,.55,t)]
       })
       pipe(head,i%2?lock:hair,12,trail,lod?5:7,HAIR)
     }
     oval(head,style.trim,s*91,-172,187,18,10,18,7,WOVEN,p=>p.w=1)
   }
 }
 if(hat){
   const cane=hat===2?0xffecd1:0xf1ce91,edge=hat===2?0x492d23:0x25232a
   const brim=hat===2?176:159
   // Toquilla crown and gently turned-up brim.
   const wave=(p,a,k)=>{p.y+=15+3*sin(3*a+.36)+6*sin(a)+.19*p.z
     if(k<5)p.y+=max(0,(abs(p.x)-106)*.156)
     else if(k>6)p.y-=6*cos(2*a)
     p.h*=.94+.082*sin(23*a)+.045*cos(31*a+k*.65)
   }
   ring(head,cane,[[161,86,106,2,0,.65],[156,brim-51,126],[150,brim-4,brim+18],[151,brim,brim+21],[155,brim-2,brim+20],[160,103,119],[166,98,115],[205,95,112],[241,91,104],[258,84,98],[262,76,91],[254,64,73],[240,38,51]],lod?18:54,WOVEN,wave,false)
   ring(head,edge,[[164,100,117],[174,100,117],[188,99,116],[197,98.7,115]],lod?18:48,WOVEN,(p,a,k)=>wave(p,a,5),false)
   if(!lod){
     ring(head,dye(edge,1.4),[[168,101,118],[170,101,118]],48,WOVEN,(p,a,k)=>wave(p,a,5))
     for(let i=0;i<3;i++){
       let x=100,z=19*(i-1)
       oval(head,dye(edge,1.11),x,195+z*.28,z,6,14,18,10,LEATHER)
     }
   }
 }
 if(cap){
   ring(head,style.trim,[[132,92,115],[156,92,115],[190,90,107],[215,75,95],[235,52,71],[243,26,33]],24,WOVEN)
   ring(head,dye(style.trim,.85),[[145,88,71,-98],[151,88,71,-98]],24,WOVEN,(p,a)=>{
      p.y+=p.z*.086-p.x*p.x*.0014
   })
   oval(head,style.trim,0,245,0,11,8,11,8,WOVEN)
 }
 return {eyelid,mandible,cheeks,brow}
}
