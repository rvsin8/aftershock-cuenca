// Tailored resident silhouettes. Seams, pockets, embroidery and accessories
// are part of the same skin as the garment so a full outfit costs one draw.
import {tailor,smooth,blend,dye} from './life-rig.js'
import {sculptFace,pigment} from './life-faces.js'
import {SKIN,LEATHER,METAL,TWILL,WOVEN,LINEN} from './cast-detail.js'
import {fitProp} from './life-props.js'

const {sin,cos,PI,abs,max,min}=Math
const both=[-1,1],tau=2*PI,steel=0xb3b3a5,brass=0xb79053,cream=0xf5e9cd,ebony=0x282326
const espresso=0x492922
const fall=(x,k)=>Math.exp(-x*x/(k*k))
export const thighLength=428,shinLength=416,heel=77,upper=299,foreLength=257
function coat(rig,s,spine,pelvis,W){
 const {ring,pipe,oval,slab,lod}=rig
 const {shirt,trim,face,feminine,hood,blouse,apron,puffer,jacket,tshirt,scarf,shawl,pack,bulk,skirt}=s
 const skin=pigment(face),cloth=dye(shirt,.84)
 const brassTrim=0xc6a375
 const width=W*bulk

 const roll=(p,a,j)=>{
   const facet=sin(5*a-j*.53)+.6*sin(8*a+j*.28)
   const h=(p.y-45)/345,fold=(.5+.5*sin(4*a+2*h))*sin(p.y*.056+3*sin(a))
   let deepen=fall(p.y-113,102)
   const ff=1+.014*facet+fold*.022*deepen
   p.z*=ff;p.x*=ff
   p.y+=4*sin(a*3+j*.28)
   p.h*=.94+.069*facet+.13*fold*deepen+.09*sin(2*a+h)
   p.h*=1-.36*fall(abs(sin(a))-1,.052)*smooth(124,295,p.y)
   p.h*=1-.24*fall(p.x,112)*smooth(344,483,p.y)
   p.h*=1-.18*fall(abs(p.x)-114,63)*fall(p.y-83,58)
 }
 const depthScale=feminine?.966:1.038
 const yBase=skirt?32:blouse?-24:puffer||hood?-86:tshirt?-60:-2
 let body=[
    [yBase-4,.801,109,1,.57,.94],[yBase,.948,127,5,.87,.88],
    [yBase+15,.954,129,7,.97,.84],[yBase+28,.938,127,5,.86,.72],[yBase+33,.937,120,7,.69,.68],
    [yBase+47,.96,127,8,1,.58],[yBase+59,.95,125,8,.93,.43],
    [101,feminine?.851:.915,114,4,.95,.31],[136,feminine?.808:.878,116,1,.94,.22],
    [170,feminine?.826:.879,109,0,.89,.15],[192,feminine?.82:.894,110,2,1,.12],
    [235,.888,116,0],[274,.938,120,-4],[314,.941,122,-4],
    [342,.936,120,-4],[371,.974,119,-3],[399,1,115,-1,.94],
    [425,1.063,108,0],[447,1.048,104,-2],[471,.944,96,-7],[485,.779,85,-12],
    [499,.574,73,-13],[503,.36,59,-14,.76]
 ]
 if(lod)body=body.filter((r,j)=>[0,2,5,8,11,13,16,18,20,22].includes(j))
 const profile=body.map(([y,w,d,z,b=1,m=0])=>{
   const hem=(tshirt||hood)&&y<67
   return [y-15*smooth(369,454,y),w*width*(hem?1.112:1),d*depthScale*bulk*(hem?1.17:1),z,0,b,m]
 })
 if(!jacket&&!puffer)ring(spine,shirt,profile,21,hood||blouse?WOVEN:LINEN,(p,a,k)=>{
   p.y-=34*smooth(318,434,p.y)*Math.pow(abs(sin(a)),1.46)
   if(cos(a)>0&&feminine)p.z-=fall(p.y-305,58)*19*(.62+.58*abs(sin(a*2)))
   roll(p,a,k)
 })
 // Neck, clavicles and folds of the collar.
 ring(spine,skin,[[452,69,69,-13,0,.52],[482,57,59,-15,0,.82],[537,48,55,-19,0,.68],[575,52,61,-15,0,.6],[612,58,56,-13,0,.63]],14,SKIN)
 const collar=tshirt?cloth:blouse?cream:shirt
 ring(spine,collar,tshirt||blouse?
     [[482,94,82,-13],[496,89,79,-14],[505,80,71,-14]]:
     [[483,85,92,-16],[510,78,79,-15],[530,71,77,-15]],17,LINEN,(p,a,j)=>{
   p.y-=22+(tshirt||blouse?17:6)*smooth(.62,1,cos(a))
   p.h*=.9+.075*sin(6*a)
 })
 if(!hood&&!blouse&&!tshirt&&!scarf&&!shawl&&!puffer&&!jacket){
    for(let side of both){
      ring(spine,dye(shirt,1.14),[[405,3,4,-119,side*63],[441,36,10,-105,side*62],[472,32,17,-91,side*50],[498,12,12,-79,side*56]],9,LINEN)
    }
 }
 if(!lod&&!skirt&&!puffer&&!apron&&!hood&&!tshirt&&!jacket&&!shawl){
   // Button band follows the same folds as the cloth under it.
   let path=profile.slice(3,-2).map(([y,w,d,z,x,h,t],i)=>{
     let p={x:0,z:z-d,y,h}
     roll(p,0,i+3)
     return [0,p.y,p.z-2-(feminine?fall(y-305,58)*16:0),8,t]
   })
   pipe(spine,cloth,8,path,6)
   for(let i of [1,4,7,9,11,13,15]){
     let [x,y,z]=path[i]
     oval(spine,cream,0,y,z-8,5.2,5.2,2.5,6,METAL)
   }
   if(!feminine){
     ring(spine,cloth,[[260,13,9,-120,87],[282,48,14,-114,87],[349,48,17,-111,87]],9,LINEN)
     ring(spine,shirt,[[316,36,11,-123,87],[344,49,15,-116,87],[355,51,11,-116,87]],8,LINEN)
     oval(spine,cream,88,329,-138,5,5,2.8,5,METAL)
   }
 }
 if(jacket||puffer){
   // Vertical opening exposes a lighter lining. Each quilted panel
   // rises between the narrow compression seams.
   let layers=profile.slice()
   const detail=[]
   if(puffer){
     layers=[]
     for(let i=0;i<7;i++){
       const y0=-68+i*78
       const ww=(.94+.075*sin(.7+i))*(i===6?1.02:1)
       for(let [y,h,c] of (lod?[[0,.96,.78],[38,1,.98]]:[[0,.93,.53],[9,.98,.87],[37,1,1],[66,.98,.92]])){
         layers.push([y+y0,ww*width*h+34,135*h+26,4,0,c,.66*smooth(117,-58,y+y0)])
       }
     }
     layers.push([456,width*.93,105,0],[486,width*.52,89,-8],[493,width*.33,61,-12])
   }
   const divisions=lod?18:32
   ring(spine,trim,layers,divisions,TWILL,(p,a,i,j)=>{
      if(!puffer){p.x*=1.061;p.z*=1.08}
      p.y-=32*smooth(318,434,p.y)*Math.pow(abs(sin(a)),1.46)
      p.h*=1-.22*fall(p.x,143)*smooth(348,470,p.y)
      const column=min(j,divisions-j)
      const side=j<divisions/2?1:-1
      p.h*=.95+.057*sin(5*a+i*.38)
      p.y+=3*cos(3*a+.22*i)
      if(column<=2){
        const t=smooth(46,480,p.y)
        const edge=(puffer?22:24)+16*t
        if(column<2){
          p.x=column*(edge-3)*side
          p.z=blend(-128,-98,smooth(388,470,p.y))
          p.c=shirt
          p.h=.91+.06*sin(3*a+i*.49)
        }else{
          p.x=(edge+1)*side
          p.z-=puffer?3:11
          p.h*=.83
          if(j<4)detail.push([p.x,p.y,p.z,5+3*t,p.w])
        }
      }
   },false)
   for(let side of both){
     const path=detail.map(([x,y,z,r,w])=>[x*side,y,z,r,w])
     pipe(spine,dye(trim,.86),6,path,5,TWILL)
     if(!lod)pipe(spine,dye(trim,1.39),2.1,path.map(([x,y,z,r,w])=>[x,y,z-r,2.1,w]),4,LEATHER)
   }
   if(!lod)slab(spine,brassTrim,-44,228,-165,9,24,4,METAL)
 }
 if(hood){
   ring(spine,cloth,[[246,14,18,131],[278,99,54,132],[364,169,86,121],[437,196,114,78],[487,171,104,57],[532,120,67,42]],20,WOVEN,roll)
   ring(spine,shirt,[[433,149,121,-14],[463,138,115,-8],[489,113,106,-2],[508,84,82,1]],16,WOVEN,roll)
   for(let side of both){
     pipe(spine,cream,2.8,[[23*side,476,-136],[26*side,387,-140],[34*side,327,-147]],5,WOVEN)
     if(!lod)slab(spine,steel,side*33,320,-147,6,18,6,METAL)
   }
   ring(spine,cloth,[[3,142,16,-142,0,.71,.76],[72,152,39,-106,0,1,.42],[152,87,22,-119]],11,WOVEN)
 }
 if(scarf){
    const scarfEdge=0xeddbb0
    // A continuous strip along the collar keeps the contrasting thread
    // bands attached as the cloth rises across the shoulders.
    ring(spine,trim,[[362,61,49,-101],[384,86,84,-71],[411,114,131,-25],
      [437,139,133,-8],[441,144,135,-8],[444,145,135,-8],[449,149,136,-6],
      [456,151,136,-5],[461,152,136,-4],[466,149,135,-4],[477,134,125,-5],[493,102,103,-8],[504,79,81,-12]],23,WOVEN,(p,a,i)=>{
       p.y+=11*cos(2*a+.73)+6*sin(a+.37)+30*smooth(.46,-.86,cos(a))*smooth(10,0,i)
       p.h*=.97+.11*sin(5*a+.41*i)+.13*sin(7*a+i*.71)
       if(i<=2)p.z+=13*(1-cos(a))
       if(i===4||i===5||i===8)p.c=scarfEdge
    })
    for(let side of both){
      const y=side<0?154:203
      ring(spine,trim,[[y,33,10,-144,side*89],[y+36,38,19,-145,side*71],[295,39,24,-154,side*64],[334,38,24,-154,side*59],[388,41,25,-152,side*54],[421,40,16,-126,side*61]],9,WOVEN,roll)
      if(!lod){
        for(let q=-3;q<=3;q++)pipe(spine,q%2?scarfEdge:trim,3,[[side*89+q*11,y+5,-144],[side*87+q*11,y-17,-153],[side*96+q*11,y-38+sin(q)*7,-150,2]],4,WOVEN)
        for(let j=1;j<=2;j++)ring(spine,scarfEdge,[[y+j*10,40,21,-149,side*82],[y+j*10+4,40,21,-149,side*82]],12,WOVEN)
      }
    }
 }
 if(shawl){
   const wave=(p,a,i)=>{
     p.y-=17+42*cos(a)+7*sin(a*2-1.2)
     p.h*=.96+.09*sin(6*a+.5)
   }
   ring(spine,trim,[[314,84,144,-9,0,.62],[337,132,148,-12],[394,191,141,-12],[434,232,142,-12],[463,213,137,-11],[509,151,126,-9],[535,92,103,-16]],26,WOVEN,wave)
   const thread=[cream,0xc48146,0x743528,0x1b4245,trim]
   for(let [y,w,d,h,c] of [[340,144,154,7,0],[362,168,154,6,1],[394,199,148,7,0],[404,215,153,4,2],[446,233,153,10,1],[484,204,147,5,3],[497,179,141,7,0],[513,151,133,6,1]]){
      if(lod&&h<7)continue
      ring(spine,thread[c],[[y,w,d,-12],[y+h,w,d,-12]],30,WOVEN,wave)
   }
   if(!lod){
      ring(spine,trim,Array.from({length:7},(_,i)=>[412+4.2*i,220+2.93*i,154-i*.57,-12]),96,WOVEN,(p,a,k,i)=>{
         wave(p,a,k)
         const v=abs(i%8-4)+abs(k-3)
         p.c=thread[v<1?1:v<3?3:v<4?0:2]
      },false)
      for(let i=-10;i<=10;i++){
         const a=i*.089,x=97*sin(a),z=-12-144*cos(a),y=302-42*cos(a)-7*sin(a*2-1.2)
         pipe(spine,i%3?trim:cream,3,[[x,y,z],[x+4,y-14,z-1],[x-4,y-38,z+3,2]],5,WOVEN)
      }
   }
   oval(spine,brassTrim,2,308,-166,17,21,9,8,METAL)
   oval(spine,0x417a71,2,307,-171,10,13,6,7,METAL)
 }
 if(blouse&&!lod){
   const petal=[0xb33432,0x28544e,0xda892d,trim]
   for(let i=-6;i<=6;i++){
     let a=i*.193,x=124*sin(a),y=426+43*(1-cos(a)),z=-129+40*(1-cos(a)),c=petal[(i+8)%4]
     for(let j=0;j<5;j++){
       const t=j*tau/5
       oval(spine,c,x+8*sin(t),y+8*cos(t),z,6,6,3,5,WOVEN)
     }
     oval(spine,0xffcf69,x,y,z-3,5,5,3,5,WOVEN)
   }
 }
 if(apron){
   for(let side of both)pipe(spine,trim,13,[[side*94,291,-126],[side*86,410,-123],[side*98,453,-95],[side*101,469,-36],[side*89,462,45],[side*63,409,116],[side*38,211,99]],7,TWILL)
   ring(spine,trim,[[-188,195,42,-139,0,.84,.93],[-62,185,47,-131,0,1,.84],[42,174,33,-133,0,.88,.63],[80,166,32,-135,0,1,.44],[209,137,28,-124],[357,117,22,-124]],18,TWILL,roll)
   ring(spine,dye(trim,.69),[[62,183,175,0,0,1,.51],[92,181,172,0,0,1,.41]],18,TWILL)
   if(!lod){
     slab(spine,espresso,7,275,-151,106,52,9,LEATHER)
     for(let x of [-31,45])oval(spine,brass,x,276,-157,4,4,2,6,METAL)
     for(let x of [-8,5,19])oval(spine,cream,x,272,-157,5,x===5?13:8,2,6,WOVEN)
   }
 }
 if(s.purse){
   const leather=0x643522,seam=0xb27245
   // Strap starts and ends at the same hip, crossing below the woven scarf.
   const path=[[-162,-5,-82,9,.97],[-153,69,-108,10,.67],[-108,181,-145,10,.27],
     [-55,250,-173],[14,334,-178],[62,405,-152],[102,445,-99],[119,463,-63],[113,470,-21],
     [103,454,55],[60,427,112],[13,338,143],[-52,233,106],[-101,167,92,10,.17],
     [-131,106,87,10,.42],[-149,46,66,10,.75],[-168,-2,23,10,.93]]
   if(scarf){
     path[2][2]=-117;path[3][2]=-132;path[4][2]=-139
     path[5][2]=-113;path[6][2]=-74
   }
   pipe(spine,leather,10,path,7,LEATHER)
   if(!lod)pipe(spine,seam,2.1,path.map(([x,y,z,r,w])=>[x-5,y,z+(z>1?7:-7),2.1,w]),5,LEATHER)
   ring(pelvis,leather,[[-146,28,68,-41,-174],[-122,58,108,-38,-172],[21,53,113,-36,-174],[62,42,94,-35,-172]],13,LEATHER)
   ring(pelvis,dye(leather,1.28),[[-45,17,47,-43,-214],[-19,31,91,-41,-201],[32,37,115,-36,-187],[62,28,98,-31,-188]],13,LEATHER)
   slab(pelvis,brass,-233,-21,-38,8,23,28,METAL)
   if(!lod){
     for(let j=0;j<3;j++)slab(pelvis,0xe09b50,-237,-47-j*13,-37,5,7,11,METAL)
     for(let i of both)oval(pelvis,brass,-178,48,-35+93*i,11,11,11,7,METAL)
   }
 }
 if(pack){
   const canvas=s.bag||0x94582c,edge=0x543523
   for(let side of both){
     pipe(spine,canvas,20,[[side*143,106,116],[side*177,171,29],[side*116,262,-107],[side*124,365,-119],[side*126,437,-85],[side*122,458,-24],[side*107,451,56],[side*109,427,129]],8,TWILL)
     slab(spine,edge,120*side,321,-124,46,24,29,LEATHER)
     if(!lod)slab(spine,steel,120*side,319,-141,42,12,4,METAL)
   }
   ring(spine,canvas,[[36,123,62,146],[54,158,101,156],[122,167,102,160],[357,157,98,155],[398,137,82,152],[424,89,65,130]],18,TWILL)
   ring(spine,edge,[[37,129,71,154],[47,161,103,156],[90,166,106,157]],16,LEATHER)
   ring(spine,dye(canvas,1.2),[[269,136,83,189],[333,164,99,178],[391,151,87,162],[416,90,78,147]],16,TWILL)
   slab(spine,canvas,0,163,252,209,114,88,TWILL,26)
   if(!lod){
      pipe(spine,edge,9,[[-54,409,164],[-34,449,166],[34,449,166],[52,409,164]],7,LEATHER)
      for(let k of both){
        slab(spine,edge,k*85,288,266,24,85,18,LEATHER)
        slab(spine,brass,k*85,298,277,31,21,6,METAL)
      }
      slab(spine,cream,0,329,278,74,33,4,WOVEN)
      slab(spine,edge,0,329,281,52,14,3,LEATHER)
   }
 }
}

function cuffs(rig,limb,s){
 const {arm,fore,wrist,side}=limb
 const {pipe,oval,ring,slab,lod}=rig
 const {shirt,trim,face,feminine,puffer,jacket,tshirt,rolled,blouse,apron,watch,skirt,hood}=s
 const skin=pigment(face),sleeve=puffer||jacket?trim:shirt
 const radius=(feminine?.953:1.034)*(puffer?1.2:jacket?1.075:1)
 const fold=(p,a,i)=>{
   const gather=cos(5*a+p.y*.022)+.46*sin(7*a+i*.72)
   p.x*=radius*(1+.029*gather)
   p.z*=radius*(1+.038*gather)
   p.y+=2.8*sin(a*3+i*.62)
   p.h*=.98+.11*gather+.056*sin(a+i)
   p.h*=1-.26*smooth(0,-1,sin(a)*side)*smooth(-309,-108,p.y)
 }
 // At the articulation the last two hoops of the lower arm also follow
 // the humerus, forming a continuous fold instead of a gap.
 const edge=dye(sleeve,.68)
 const under=tshirt?-175:-319
 const shoulder=[[under,56,59,0,0,.63],[under+9,58,59],[under+30,57,61],[under+41,62,66],
   [-236,60,66,1,0,.74],[-217,63,69],[-189,60,64],[-169,66,69],
   [-161,65,66,1,0,.83],[-116,65,71],[-91,68,76],[-37,68,78],
   [9,65,72,1,0,.98,.18],[33,47,52,3,-side*9,.91,.3],[46,31,27,0,-side*20,.78,.5]]
 const profile=shoulder.filter((p,j)=>!(tshirt&&j>=4&&j<9)&&(!lod||[0,1,3,7,9,11,13,14].includes(j)))
 ring(arm,sleeve,profile,15,tshirt?LINEN:TWILL,fold)
 if(tshirt){
   ring(arm,skin,[[-324,45,48],[-292,52,54],[-223,51,53],[-161,44,45,0,0,.57]],11,SKIN)
   ring(arm,edge,[[under,55,59],[under+10,58,62]],15,TWILL,fold)
 }else{
   const hem=rolled||blouse||apron?-79:-235
   const profile=[[hem,42,45],[hem+22,45,47],[hem+28,46,49],[hem+34,43,46,0,0,.66],[hem+43,54,53]]
   if(hem< -100)profile.push([-149,50,49],[-108,55,54],[-82,57,59],[-63,56,55,0,0,.72])
   profile.push([-31,56,59,0,0,.95,.19],[0,52,56,0,0,.88,.52],[24,46,49,0,0,.82,.8])
   ring(fore,sleeve,profile.filter((p,i)=>!lod||i===0||i>3),13,TWILL,fold)
   if(!lod||hem===-79){
     const detail=hem===-79?dye(shirt,.87):hood?dye(sleeve,.61):edge
     ring(fore,detail,[[hem,46,51],[hem+12,50,53],[hem+25,48,51],[hem+31,51,54]],14,WOVEN,fold)
     if(blouse){
       ring(fore,trim,[[hem+9,52,55],[hem+18,51,53]],14,WOVEN,fold)
     }
     if(!lod)oval(fore,brass,radius*side*48,hem+16,0,5,5,5,7,METAL)
   }
 }
 const bare=[[-263,29,34],[-236,31,36],[-183,35,41],[-125,42,46],[-88,40,43],[-61,36,41,0,0,.94,.03],[0,51,52,0,0,.96,.51],[18,42,45,0,0,.87,.8]]
 ring(fore,skin,tshirt?bare:rolled||blouse||apron?bare.slice(0,6):bare.slice(0,3),13,SKIN)
 if(side===1&&watch){
   ring(fore,espresso,[[-252,34,37],[-232,35,38]],11,LEATHER)
   oval(fore,steel,32,-243,0,6,19,19,8,METAL)
   if(!lod)oval(fore,ebony,37,-243,0,4,15,15,8,METAL)
 }
 // Fingers curl toward the thumb. A grasp and a relaxed hand have
 // distinct first and second phalanx lengths and joint silhouettes.
 const hard=s.prop&&!(s.prop==='phone'&&side===1)&&!(s.prop==='basket'&&side<0)
 const scale=feminine?.94:1
 const pads=p=>{p.x*=scale;p.z*=scale}
 ring(wrist,skin,[[-95,14,31],[-82,21,42],[-61,23,45],[-26,24,41],[-5,27,34,0,0,.95,.44],[16,28,32,0,0,.93,.75]],13,SKIN,pads)
 oval(wrist,skin,-side*18,-41,-23,16,30,18,9,SKIN)
 pipe(wrist,skin,12,[[-side*18,-30,-19],[-side*32,-49,-37],[-side*48,-68,-39,10],[-side*52,-78,-31,8],[-side*54,-81,-26,4]],7,SKIN)
 if(lod){
   ring(wrist,skin,[[-143,10,32,1,-side*26],[-127,23,36,0,-side*13],[-96,19,41,0],[-73,18,36,0]],7,SKIN)
 }else{
   // Open the fingers a little as the palm rises into a wave. Keeping the
   // bases on the palm and skinning the first knuckles avoids gaps.
   if(s.hello&&!hard&&(s.prop==='basket'?side<0:side>0))limb.digits=[]
   for(let j=0;j<4;j++){
      const z=(-31+20*j)*scale,reach=[0,7,1,-11][j]
      const x=hard?-44:-19
      const P=[[-side*2,-76,z,11],[side*6,-94,z,10.3],[(hard?-3:2)*side,-118-reach,z,9.5],
        [x*side*.65,-138-reach,z,8],[x*side,-(hard?129:150)-reach,z,7.5],[(x-8)*side,-(hard?118:155)-reach,z-1,5]]
      let digit=wrist
      if(limb.digits){
        digit=rig.bone(wrist,0,-84,z)
        limb.digits.push(digit)
        for(let [i,pt] of P.entries()){
           pt[1]+=84;pt[2]-=z
           pt[4]=i===0?1:i===1?.38:0
        }
      }
      pipe(digit,skin,9,P,7,SKIN)
      const tip=P[4]
      oval(digit,dye(skin,1.18),tip[0]+side*4.9,tip[1]+(hard?-2:1),tip[2],3.6,6.8,4.9,6,SKIN)
   }
 }
}
function lower(rig,s,pelvis){
 const {ring,pipe,slab,lod}=rig
 const {pants,skirt,trim}=s
 const leather=0x503425
 ring(pelvis,pants,[[-101,106,61,8,0,.47],[-74,147,98,14,0,.77],[-29,161,113,17],[31,162,121,9],[71,151,103,1]],16,TWILL)
 if(!s.hood&&!s.tshirt)ring(pelvis,leather,[[40,161,119,6],[74,153,116,1]],17,LEATHER)
 if(!lod&&!skirt&&!s.hood&&!s.tshirt){
   slab(pelvis,brass,0,57,-117,55,31,8,METAL)
   slab(pelvis,leather,0,57,-123,44,21,7,LEATHER)
   for(let side of both){
     for(let a of [.74,1.62,2.41]){
       const x=side*157*sin(a),z=3-119*cos(a)
       ring(pelvis,pants,[[27,11,11,z,x],[86,12,12,z,x*.97]],7,TWILL)
     }
   }
 }
 if(skirt){
   const wave=(p,a,k)=>{
     let pleat=cos(18*a)+.71*sin(12*a)
     const f=1+(.022+.032*smooth(-66,-602,p.y))*pleat
     p.x*=f;p.z*=f
     p.y+=5*sin(5*a)+7*cos(2*a)
     p.h*=.92+.23*pleat+.107*sin(6*a)
   }
   ring(pelvis,pants,[[-551,321,266],[-546,326,272],[-498,318,271],[-391,292,239],[-151,242,193],[-35,191,165],[41,179,132],[69,167,123]],lod?22:72,WOVEN,wave,false)
   for(let [y,w,d,h,c] of [[-552,329,277,12,trim],[-534,331,279,6,cream],[-517,329,278,8,0xfbb359],[-449,312,266,7,cream],[-438,309,264,9,trim]]){
      if(lod&&h<11)continue
      ring(pelvis,c,[[y,w,d],[y+h,w-2,d-2]],lod?22:72,WOVEN,wave,false)
   }
   if(lod)ring(pelvis,cream,[[-515,334,283],[-477,331,274]],22,WOVEN,wave,false)
   if(!lod){
     const thread=[trim,cream,0xcb6041,0x3d8580,0xf0ab4e]
     ring(pelvis,trim,Array.from({length:9},(_,i)=>[-505+i*5.7,327-i*1.8,280-i*1.5]),144,WOVEN,(p,a,k,i)=>{
       wave(p,a,k)
       const v=abs(i%12-6)+abs(k-4)
       p.c=thread[v<2?0:v===2?4:v===3?1:v===4?2:3]
     },false)
   }
 }
}
function shoes(rig,s,limb){
 const {pipe,oval,ring,lod}=rig
 const {thigh,calf,foot,side}=limb
 const {pants,trim,skirt,face,boots,leather,feminine}=s
 const skin=pigment(face)
 const trouser=(p,a,k)=>{
   const creases=cos(4*a+p.y*.014)+.83*sin(6*a+k*.42)
   p.x*=1+.023*creases
   p.z*=1+.037*creases
   p.y+=4*sin(3*a+k*.67)
   p.h*=.97+.091*creases-.2*fall(abs(cos(a)),.16)
 }
 if(!skirt){
   let profile=[[-449,45,51],[-419,68,68],[-405,64,68,0,0,.72],[-390,69,70,-3],[-367,68,71],[-335,72,75],
     [-298,73,82],[-218,81,87],[-143,82,93],[-112,86,99,1,0,.91],[-85,92,103,4,-side*8],[-35,93,106,8,-side*9,.95,.25],
     [-5,86,106,9,-side*12,.87,.58],[43,73,81,1,-side*17,.72,.84]]
   ring(thigh,pants,profile.filter((p,i)=>!lod||[1,3,5,8,10,12,13].includes(i)),16,TWILL,trouser)
   if(!lod){
      // Topstitched pocket openings.
      pipe(thigh,dye(pants,.71),4.4,[[side*43,-11,-78,4,.42],[side*63,-56,-58,4,.22],[side*76,-116,-11,4],[side*74,-242,4,3],[side*61,-374,3,2.8]],5,TWILL)
      oval(thigh,brass,side*75,-111,-17,5,5,6,6,METAL)
   }
 }
 const stack=boots?-324:skirt?-201:-411
 const prof=[[stack,55,58,-7,0,.57],[stack+13,61,62,-8],[stack+34,63,63,-6],[stack+49,56,57,-2,0,.81],
  [-333,59,59],[-310,56,54,3,0,.72],[-278,60,57,5],[-241,57,60,5],[-163,63,67,7],[-111,69,72,8],
  [-62,64,69,6,0,.87,.13],[-12,69,66,0,0,.93,.44],[23,58,57,0,0,.9,.78]]
 if(!skirt)ring(calf,pants,prof.filter((p,i)=>(i<4||p[0]>stack+49)&&(!lod||[0,2,8,10,11,12].includes(i))),14,TWILL,trouser)
 else ring(calf,skin,[[-419,35,34,0,0,.76],[-369,33,34],[-297,40,41,4],[-222,51,54,12],[-111,58,61,15,0,.64],[0,46,48,0,0,.54,.47]],12,SKIN)
 const shoe=boots?0x674333:leather||skirt?0x452d22:s.shoes||0x292c32
 const sole=leather||boots||skirt?0x251f21:0xe5ddc7
 ring(foot,sole,[[-heel,51,132,-68,0,.69],[-71,54,135,-68],[-55,56,136,-68]],14,LEATHER)
 const toe=[[ -57,54,134,-68],[-43,55,130,-66],[-27,53,114,-55],[0,46,66,-12],[22,43,56,-4,0,.65,.14]]
 ring(foot,shoe,toe,14,LEATHER)
 if(boots)ring(foot,shoe,[[0,47,62,-7],[54,48,56,1,0,.87,.41],[99,54,59,2,0,.87,.76],[128,50,54,2,0,.7,1]],12,LEATHER)
 if(!lod){
   ring(foot,dye(sole,.69),[[-65,55,137,-68],[-60,57,138,-68]],18,LEATHER)
   for(let j=0;j<4;j++){
     const z=-81-j*17,y=2-6*j
     pipe(foot,leather||skirt?espresso:cream,2.6,[[-25,y-4,z],[0,y,z-9],[26,y-3,z-4]],4,WOVEN)
   }
   for(let j=0;j<7;j++){
     const z=-163+j*31
     ring(foot,0x241f22,[[-78,35,10,z],[-73,41,11,z]],6,LEATHER)
   }
 }
}
export function dress(material,s,lod=0){
 const rig=tailor(material,lod)
 const {bone}=rig
 const pelvis=bone(null)
 const spine=bone(pelvis,0,60)
 const head=bone(spine,0,529,-27)
 const {eyelid,mandible,cheeks,brow}=sculptFace(rig,head,s)
 let shoulder=s.feminine?165:184
 lower(rig,s,pelvis)
 coat(rig,s,spine,pelvis,shoulder)
 const limbs=both.map(side=>{
   const arm=bone(spine,side*shoulder*s.bulk,383,-3)
   const fore=bone(arm,0,-upper)
   const wrist=bone(fore,0,-foreLength)
   const thigh=bone(pelvis,side*91,0)
   const calf=bone(thigh,0,-thighLength)
   const foot=bone(calf,0,-shinLength)
   const limb={side,arm,fore,wrist,thigh,calf,foot}
   cuffs(rig,limb,s)
   shoes(rig,s,limb)
   return limb
 })
 const prop=s.prop?fitProp(rig,s,spine):null
 const mesh=rig.finish()
 head.scale.setScalar(1.033)
 mesh.name=s.name
 mesh.scale.setScalar(.001*s.scale)
 return {mesh,pelvis,spine,head,limbs,eyelid,mandible,cheeks,brow,prop,lod}
}
