import * as T from 'three'
import {path,swings,pendulum,hurdles,rise,gapLength,quakes} from './roof-path.js'
import {white,brass,steel,ink,iron,pale,teal,primer,side,yellow} from './roof-kit.js'
import {random} from './route.js'

export function bridges(root,k){
 const {rod,box,flat,at,front,finish,shadow,worldSpace}=k
 const r=random(772)
 const {exp,sin,max}=Math
 function stripe(x,y,z,w,h,paint=white,texture='hazard'){
   box(x,y,z,w+.032,h+.035,.053,iron)
   front(x,y,z-.028,w,h,paint,texture)
   for(let j of side)for(let i=0;i<3;i++)front(x*.991+(i-1)*(w*.5-.069),y+j*(h*.5-.036),z-.031,.041,.041,white,'rivet')
 }
 function cable(a,h,z,b,y,v,sag,radius=.016,col=ink,n=12){
   const point=t=>[a+(b-a)*t,h+(y-h)*t-sag*4*t*(1-t),z+(v-z)*t]
   let p=point(0)
   for(let i=1;i<=n;i++){
     const q=point(i/n)
     rod(p,q,radius,col,'metal',5)
     p=q
   }
 }
 function pulley(x,h,z,r){
   const shaft=(a,b,s,c)=>rod([x+a,h,z],[x+b,h,z],s,c,'metal',14,s,true)
   shaft(-.064,.064,r*.91,ink)
   for(const sign of side){
     shaft(sign*.05,sign*.075,r,steel)
     shaft(sign*.077,sign*.083,r*.802,iron)
     shaft(sign*.088,sign*.117,r*.344,primer)
     shaft(sign*.117,sign*.149,r*.17,ink)
   }
 }
 function beacon(x,y,z){
   rod([x,y,z],[x,y+.087,z],.093,ink,'metal',8,.099,true)
   rod([x,y+.087,z],[x,y+.201,z],.076,0xfd6320,'solid',9,.067,true)
   rod([x,y+.137,z],[x,y+.174,z],.079,0xffc829,'solid',9,.077)
 }
 function ledge(s,id){
   at(s)
   const wall=[teal,0x926139,0x506980][id]
   for(let j of side){
     box(j*1.439,-rise*.5,.142,2.875,rise,.163,wall,id===1?'plank4':id===2?'canvas':'metal')
     if(id===0)for(let i=0;i<7;i++){
       const x=j*(.225+i*.373)
       box(x,-1.53,.02,.162,2.314,.127,0x447980)
       box(x+j*.095,-1.53,.037,.039,2.301,.048,0x779696)
     }
     if(id===1)for(let i=0;i<9;i++){
       const y=-.341-i*.276
       box(j*1.429,y,.009,2.73,.267,.12,white,'plank'+((i+(j>0?2:3))%6))
     }
     if(id===2){
       const x=1.452*j
       for(let a of side){
         rod([x+a*1.28,-.23,-.044],[x-a*1.28,-2.64,-.044],.067,iron,'metal',4)
       }
       for(let i=0;i<5;i++){
         const u=x+(i-2)*.561
         for(let t of [-.328,-2.487]){
            front(u,t,.045,.051,.051,pale,'rivet')
         }
       }
     }
     for(let a of [.051,2.705]){
       const x=a*j
       box(x,-1.504,-.043,.092,2.468,.151,iron)
       for(let i=0;i<5;i++){
          box(x,-.428-i*.52,-.129,.136,.076,.064,steel)
          front(x,-.428-i*.52,-.163,.052,.052,white,'rivet')
       }
     }
     for(let x of [.524,1.374,2.274]){
       front(x*j,-.168,-.079,.071,.071,ink,'rivet')
       flat(x*j,.02,.058,.048,.048,ink,'rivet')
     }
     const px=2.043*j
     box(px,-1.386,-.149,.764,.829,.038,ink)
     front(px,-1.386,-.17,.75,.786,white,'warning')
     // A pale wrap at the ends of the exposed lip shows the direction the
     // wrist rotates while lifting the runner over the edge.
     box(j*2.842,-.081,.083,.185,.135,.258,brass)
     front(j*2.84,-.082,-.063,.154,.075,ink,'metal')
   }
   box(0,-2.72,-.054,5.839,.168,.149,ink)
   // Grip tape is wound in individual sleeves, so the closeup still
   // resolves the individual rubber dimples and the bolted clamp strip.
   for(let j=-6;j<6;j++){
      const q=(j+.5)*.485
      box(q,-.227,-.011,.48,.273,.108,iron)
      front(q,-.068,-.033,.478,.132,white,'grip')
      flat(q,.003,.067,.478,.191,white,'grip')
      front(q,-.206,-.072,.057,.057,steel,'rivet')
   }
   stripe(0,-.403,-.048,5.79,.242)
   box(0,-.071,.064,5.85,.14,.184,0x95651c,'metal')
   box(0,-.141,.03,5.85,.023,.159,0x693718)
   flat(0,.002,.086,5.85,.205,white,'grip')
   for(let j of side)stripe(j*1.39,-.688,-.083,2.602,.074,steel,'metal')
   for(let i=0;i<2;i++){
     front(0,-1.51+i*.369,-.207,.737,.433,yellow,'arrow',false,1.34)
   }
   box(-.001,-1.328,-.159,.813,.852,.079,ink)
   for(let x of side){
     shadow(1.33*x,-rise,-.161,3.22,1.62)
     beacon(2.74*x,.041,.38)
   }
 }
 for(const [id,[s]] of hurdles.filter(o=>o[1]==='climb').entries()){
    ledge(s,id);finish(root,'Lift '+(id+1))
 }
 function split(s,L,hang){
   for(let j of [0,1]){
     const t=j?-1:1
     at(s+(j?L:0))
     box(0,-.238,0,5.769,.341,.157,iron)
     stripe(0,-.163,-.084,5.746,.217)
     flat(0,.025,t*-.143,5.78,.278,white,'hazard')
     for(let sign of side){
       box(2.709*sign,-.041,-.024,.277,.187,.18,steel)
       beacon(2.729*sign,.065,-.03)
       const left=sign*(j?.482:.041)
       for(let k=0;k<5;k++){
          const x=sign*(.364+k*.553),l=(.12+.66*r())*(hang?.64:1)
          box(x,-.288-l*.343,t*l*.31,.169+r()*.121,.113,l,white,'plank'+((k+1)%6),r()*.232,t*(.413+r()*.669),left*.07)
       }
       if(!j){
          const anchor=hang?3.5:1.14
          rod([2.47*sign,-.231,0],[2.07*sign,-anchor,hang?1.44:.456],.056,iron)
       }
     }
   }
   if(!hang){
      at(s)
      for(let j of side){
        const x=2.852*j
        cable(x,.39,-.04,x,.23,L+.04,1.761,.024,ink,8)
        cable(x,.78,-.01,x,.98,L,.68,.018,0xde7711,8)
        rod([x,-.383,-.11],[x,-1.622,L*.35],.091,teal)
        rod([x,-1.402,L*.55],[x,-.421,L+.13],.106,steel)
        box(x,.241,0,.144,1.15,.125,teal,'metal',-.1*j)
      }
   }
 }
 // Each shear failure unpins two short, independently hinged spans. The
 // fracture starts at the central joint and the ends swing down below deck.
 // Trigger from simulation time, so pauses and guided mode stay in sync.
 const collapses=[]
 for(const [s] of hurdles.filter(o=>o[1]==='gap')){
    split(s,gapLength,false)
    const impact=quakes.findIndex(q=>q.kind==='gap'&&q.site===s)
    for(const hand of side){
       const offset=hand>0?0:gapLength
       const pivot=path(s+offset)
       const g=new T.Group()
       g.name='Hinged span '+(s+offset)
       g.position.set(pivot.x,pivot.y,-pivot.d)
       g.rotation.order='YXZ';g.rotation.y=pivot.yaw
       root.add(g)
       worldSpace();k.moving()
       const L=gapLength/2-.132
       const z=hand*(.103+L/2),u=hand*(.103+L)
       for(let i=0;i<5;i++){
          const seam=.49*sin(i*7.4),a=hand*(.103+L*(i+.5)/5)
          for(const j of side){
             box((seam+j*2.786)/2,-.063,a,2.779-j*seam,.124,L/5-.008,
                 white,'plank'+((i+2+j+hand)%6))
          }
       }
       for(let j of side){
          box(2.583*j,-.196,z,.212,.145,L+.018,iron)
          box(2.806*j,.018,z,.163,.136,L-.019,teal)
          box(2.812*j,.091,z,.157,.02,L-.021,white,'hazard')
          box(2.848*j,.298,z,.076,.512,.079,steel)
          box(2.846*j,.539,z,.085,.107,L+.07,yellow)
          rod([j*2.797,.474,z],[j*2.797,.058,u],.029,iron)
          for(let x of [.33,1.65,2.334]){
            rod([j*x,-.268,.079*hand],[j*x,-.253,u],.064,iron,'metal',5)
            flat(j*x,.006,z,.069,.069,steel,'rivet')
          }
          box(.39*j,-.19,u,.412,.204,.046,teal)
       }
       box(0,-.225,u,5.405,.177,.108,iron)
       flat(0,.013,u-hand*.091,5.421,.16,white,'tape')
       finish(g,'Limewashed trestle')
       const late=(hand<0)!==(s>200)
       collapses.push({g,hand,impact,delay:late?.189:.085,duration:late?.571:.548,
                     stop:late?1.36:1.23})
    }
 }
 finish(root,'Sheared treads and dangling straps')
 const trapezes=[]
 for(let i=0;i<swings.length;i++){
   const bar=swings[i]
   split(bar.s,bar.deck,true)
   const {s,span,deck,pivot}=bar
   const h=bar.h-path(pivot).y
   const a=s-pivot,b=a+deck
   const enamel=i?0xb54d2a:0x326865
   at(pivot)
   // Two triangulated longitudinal gantries. No post extends down into
   // either the pedestrian passage or the courtyard fountain below it.
   for(let j of side){
     const x=3.032*j
     const left=x-.221*j,right=x+.298*j
     const first=a-.731,last=b+.815
     for(let z of [first,last]){
       const contact=z<0?1:-1
       for(let u of [left,right]){
         rod([u,-.432,z],[u,h+.55,z],.093,enamel,'metal',6)
         for(let y of [.411,2.502,h-1.2,h+.2])rod([u,y,z],[u,y+.135,z],.114,steel)
       }
       for(let n=0;n<5;n++){
         const E=h/5
         rod([n%2?left:right,n*E,z],[n%2?right:left,(n+1)*E,z],.042,iron,'metal',5)
       }
       for(let y of [.11,1.817,h-.09]){
         box(x,y,z,.809,.302,.187,enamel)
         for(let t of side)front(x+t*.24,y,z-.097,.086,.086,pale,'rivet')
       }
       box(x,-.153,z,.743,.267,.772,iron)
       rod([x,-.34,z],[x-j*.318,-1.311,z-1.136*contact],.082,steel)
       box(x,1.85,z-.243,.563,.647,.066,iron)
       front(x,1.85,z-.279,.536,.608,white,'warning')
     }
     const n=i?10:8
     for(let k=0;k<n;k++){
       let z=first+(last-first)*k/n,u=first+(last-first)*(k+1)/n
       let y=h-.32,Y=h+.581
       rod([x,k%2?y:Y,z],[x,k%2?Y:y,u],.055,steel)
       box(x,(y+Y)*.5,z,.134,Y-y,.118,enamel)
       const tint=k%2?yellow:steel
       rod([x,y,z],[x,y,u],.093,tint)
     }
     box(x,h+.62,(first+last)*.5,.198,.211,last-first+.293,enamel)
     rod([x,2.28,first],[x,h-.315,-.3],.056,steel)
     rod([x,h-.315,.3],[x,2.28,last],.056,steel)
     rod([x,-.392,first],[x,-.392,last],.096,iron)
     cable(x,2.21,first,x,2.07,last,1.55,.026,ink,18)
     cable(x,h-.43,first,x,h-.43,last,.922,.016,0x9c653d,16)
     box(x,h+.063,0,.522,.87,.488,iron)
     box(x,h-.064,0,.539,.193,.513,steel)
     pulley(j*2.69,h,0,.413)
     box(j*2.78,h-.307,.041,.484,.136,.254,enamel)
     beacon(j*3.047,h+.713,first)
   }
   for(let y of [h+.297,h+.599]){
     box(0,y,0,6.64,.097,.32,enamel)
     box(0,y+.039,0,6.64,.066,.446,steel)
   }
   rod([-3.34,h,0],[3.34,h,0],.11,iron,'metal',10,.11,true)
   for(let z of [a-.731,b+.815]){
     box(0,h-.19,z,6.49,.363,.298,enamel)
     for(let j of side){
       rod([j*3,h-1.87,z],[j*1.58,h-.17,z],.092,enamel)
       box(j*1.981,h-.193,z-.162,.928,.159,.051,white,'hazard')
     }
   }
   if(i===0){
     box(0,h-.114,b+.815,3.17,1.21,.35,iron)
     front(0,h-.114,b+.637,3.076,1.165,pale,'works')
   }
   finish(root,'Suspended span '+(i+1))
   const g=new T.Group()
   g.name='Swing '+(i+1)
   const anchor=path(bar.pivot)
   g.position.set(anchor.x,bar.h,-anchor.d)
   g.rotation.order='YXZ';g.rotation.y=anchor.yaw
   root.add(g)
   k.moving()
   worldSpace()
   for(let j of side){
     const x=j*2.591
     for(let u of [-1,1]){
       rod([x+j*.063,0,u*.104],[x,-span,u*.046],.0228,0x999089,'metal',6)
       rod([x,-span+.151,u*.046],[x,-span+.314,u*.048],.037,iron)
     }
     box(x,-span+.075,0,.114,.39,.153,enamel)
     box(x,-span+.01,0,.175,.169,.218,steel)
     front(x,-span+.062,-.111,.076,.074,white,'rivet')
     for(let y of [-.782,-span+1.03]){
       box(x,y,0,.077,.783,.159,white,'grip')
       for(let Y of [-.37,.37])box(x,y+Y,0,.088,.073,.161,ink)
     }
   }
   for(let n=-6;n<6;n++){
     const L=.426,x=n*L
     rod([x,-span,0],[x+L,-span,0],.0325,white,'grip',12)
     if(n!==0)rod([x-.018,-span,0],[x+.018,-span,0],.0339,ink,'metal',10)
   }
   finish(g,'Twin cable trapeze')
   trapezes.push(g)
 }
 return p=>{
   for(const {g,hand,impact,delay,duration,stop} of collapses){
     const stamp=p.impacts?.[impact]??-1
     const age=stamp<0?(p.distance<quakes[impact].s?0:5):max(0,p.t-stamp-delay)
     const dt=age-duration
     // A pinned plank accelerates under gravity, then recoils against the
     // retaining cable. The cable's second oscillation is much smaller.
     const angle=dt<0?stop*(age/duration)**2:stop-.226*exp(-4.31*dt)*sin(11.7*dt)
     g.rotation.x=-hand*angle
   }
   for(let i=0;i<trapezes.length;i++){
     const travel=p.swings?.[i]??-1
     const v=travel<0?0:Math.max(0,p.t-travel)
     const swing=pendulum(swings[i],v)
     trapezes[i].rotation.x=swing.angle
   }
 }
}
