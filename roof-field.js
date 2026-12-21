import {brass,steel,iron,white,teal,ink,pale,side,yellow} from './roof-kit.js'
import {grade,length} from './roof-path.js'

// Small, human-scale evidence of the interrupted restoration. Keep tools
// and lashings within the edges of the deck, outside the runner's lanes.
export function works(root,k){
 const {at,box,rod,shaft,place,front,shadow,quad,finish}=k
 const {cos,sin,PI,atan}=Math
 const cord=0xcc914b,clay=0x9e5233,tomato=0xc44928
 function whip(a,b,r,c=cord){
   rod(a,b,r,c,'metal',4)
 }
 function bucket(x,z,c,b){
    shadow(x,.005,z,.6,.59)
    shaft(x,.037,z,[[0,.107],[.034,.139,steel],[.197,.156,c],[.213,.16,steel],
        [.282,.17,c],[.314,.176,steel],[.319,.151,iron],[.296,.144,ink],[.298,.004,b]],c,9)
    for(let j of side){
       rod([x+.142*j,.276,z],[x+.112*j,.471,z],.009,ink,'metal',4)
       box(x+.156*j,.276,z,.042,.043,.055,steel)
    }
    box(x,.472,z,.227,.031,.035,ink)
    rod([x-.049,.298,z-.037],[x+.089,.643,z+.094],.019,cord)
    rod([x+.091,.643,z+.094],[x+.1,.667,z+.105],.019,b)
 }
 function coil(s,sign,H=.75){
    at(s)
    place(sign*2.754,0,0,0,0,sign*PI/2,()=>{
       box(0,H,.121,.13,.142,.171,iron)
       box(0,H+.037,.055,.179,.089,.097,brass)
       const n=14
       for(let j=0;j<3;j++){
          const pt=i=>{
             const a=i*2*PI/n
             return [(j*.02+.116)*sin(a),H-(j*.013+.261)*(1-cos(a)),.052-.036*j-.014*sin(2*a)]
          }
          for(let i=1;i<=n;i++)whip(pt(i-1),pt(i),.021,j===1?0x896339:cord)
       }
       for(let i=0;i<3;i++)box(0,H-.066-i*.032,-.002,.179,.026,.14,i===1?teal:0x54422d)
       whip([.02,H-.171,-.076],[.044,H-.55,-.089],.014)
       whip([.044,H-.55,-.089],[.087,H-.612,-.02],.014,ink)
    })
 }
 function gear(s,sign,id){
    at(s)
    place(2.635*sign,.019,0,0,-atan(grade(s)),0,()=>{
       const b=id%2?clay:teal
       bucket(0,-.562,white,b)
       shadow(0,0,0,.86,1.91)
       if(id%3===0){
          bucket(.022,.058,b,pale)
          bucket(-.006,.47,0xdd9c3d,teal)
       }else{
          // Weatherproof case, latches, folding handle and a small wrench.
          box(0,.174,.182,.342,.306,.796,b,'canvas')
          box(0,.338,.182,.356,.072,.825,b)
          box(0,.309,.182,.361,.033,.834,iron)
          for(let j of side){
             box(0,.196,j*.232+.182,.357,.359,.037,ink)
             box(-sign*.181,.219,j*.232+.182,.037,.064,.076,brass)
             box(j*.066,.405,.182,.021,.065,.075,steel)
          }
          box(0,.456,.182,.153,.034,.053,ink)
          const z=.51
          rod([-.148,.382,z-.11],[.1,.38,z],.011,steel,'metal',6)
          box(.11,.384,z,.042,.027,.065,iron,'metal',0,0,.24)
       }
       for(let j=0;j<4;j++){
          // Short offcuts banked against the edge.
          box(sign*.054,.062+j*.063,.861-.019*j,.241,.066,.535,0xbf7558,'stone',0,j*.012,.12*cos(j))
       }
    })
 }
 function ladder(s,j,id){
    at(s)
    const c=id%2?teal:0x9f5637
    // Rope-secured access ladder projects outboard over the scaffold.
    place(j*3.166,.32,0,0,0,j*PI/2,()=>{
       for(let a of side){
          const x=a*.321
          box(x,-.29,0,.076,5.99,.118,c)
          box(x,2.669,0,.084,.121,.126,ink)
          box(x,2.46,0,.081,.086,.127,white,'grip')
          for(let h of [.35,-.48]){
             box(x,h,-.131,.079,.089,.324,steel)
             box(x,h,-.268,.143,.126,.087,iron)
             front(x,h,-.315,.088,.086,pale,'rivet')
          }
          for(let n=0;n<4;n++)box(x,.227+n*.039,-.022,.107,.031,.152,cord)
       }
       for(let n=-9;n<9;n++){
          const y=.054+n*.299
          rod([-.343,y,0],[.343,y,0],.021,steel,'metal',6)
          if(n===4||n===7)rod([-.248,y,0],[.248,y,0],.024,yellow,'metal',6)
       }
       const x0=.37
       whip([-x0,2.19,0],[x0,1.336,.036],.021)
       whip([x0,2.19,0],[-x0,1.336,.036],.021)
       box(0,1.724,-.036,.544,.504,.074,ink)
       front(0,1.724,-.076,.504,.467,white,'warning')
    })
 }
 ;[[16.8,1],[34.86,-1],[54.1,1],[79.95,1],[118.76,-1],[141.08,-1],
    [177.61,-1],[217.49,1],[235.42,1],[265.21,-1]].forEach(([s,j],i)=>gear(s,j,i))
 ;[[51.04,-1],[84.75,1],[134.74,1],[221.39,-1]].forEach(([s,j],i)=>ladder(s,j,i))
 for(const [s,j] of [[14.64,1],[32.08,-1],[52.66,-1],[78.16,1],[120.96,-1],[143.28,-1],
                      [175.41,-1],[216.05,1],[236.97,1],[267.83,-1]])coil(s,j,s<43?.778:1.035)
 finish(root,'Workshop tools and access ladders')

 // Assembly point in the paved strip west of the Calderón monument.
 // The tent faces back toward the street, with supplies along the sides.
 function aid(x,y,z,size){
    box(x,y,z,size,size,.027,0x167151,'solid')
    front(x,y,z-.016,size*.201,size*.736,white,'solid')
    front(x,y,z-.017,size*.737,size*.201,white,'solid')
 }
 function kitBag(x,y,z,size,color){
    box(x,y+size*.251,z,size,.505*size,.533*size,color,'canvas')
    for(let a of side){
       box(x+size*.337*a,y+size*.273,z,.047,.55*size,.581*size,ink)
       box(x+size*.113*a,y+size*.585,z,.028,.157*size,.067,steel)
    }
    box(x,y+size*.653,z,.245*size,.043,.071,ink)
    aid(x,y+size*.285,z-size*.274,size*.312)
 }
 at(length)
 place(-5.243,-.014,2.19,0,0,0,()=>{
   shadow(0,.004,-.12,6.5,5.946)
   shadow(0,.004,0,4.764,4.712)
   const W=1.58,H=2.09
   for(let j of side){
      for(let a of side){
         const x=j*W,z=a*W
         box(x,.069,z,.244,.117,.246,iron)
         box(x,H/2,z,.065,H,.066,steel)
         for(let y of [.321,1.212,1.894])box(x,y,z,.082,.113,.086,teal)
         rod([x,H,z],[0,2.974,0],.035,iron,'metal',5)
         whip([x,1.61,z],[x-j*.41,H,z],.029,steel)
         whip([x,1.61,z],[x,H,z-a*.41],.029,steel)
      }
      // Raised ridge, folded canvas and a double seam at the valance.
      for(let n=0;n<2;n++){
         const a=(n-1)*1.71,b=n*1.71
         quad([a,H,1.684*j],[b,H,1.684*j],[b,2.988,0],[a,2.988,0],0x317c7b,'canvas')
         quad([a,H-.336,1.68*j],[b,H-.336,1.68*j],[b,H,1.68*j],[a,H,1.68*j],teal,'canvas')
      }
      box(0,H-.329,j*1.688,3.395,.049,.039,pale)
      box(j*1.68,H-.177,0,.037,.341,3.385,teal,'canvas')
      for(let a of side){
         const x=j*1.68
         quad([x,H,0],[x,H,a*1.68],[x,2.941,a*.081],[x,2.941,0],0x549490,'canvas')
      }
   }
   box(0,2.982,0,3.51,.077,.077,pale)
   box(0,1.871,-1.713,1.11,.528,.044,pale,'canvas')
   aid(0,1.872,-1.759,.468)
   for(let x of [-1.02,1.024])for(let z of [-.33,.398]){
      box(x,.362,z,.052,.718,.052,iron)
   }
   box(0,.738,0,2.352,.086,.939,pale,'canvas')
   for(let j of side){
      kitBag(.566*j,.781,0,.785,j<0?teal:0xfa6727)
      kitBag(1.214*j,.037,-.877,.693,tomato)
   }
   for(let i=0;i<5;i++){
      const x=(i-2)*.158
      shaft(x,.806,.25,[[0,.054],[.183,.053,0x508698],[.224,.022,white],[.25,.024,teal],[.26,.001,teal]],pale,6)
   }
 })
 for(let j of side){
    for(let i=0;i<2;i++)kitBag(j*3.266,.51,2.69+i*1.045,.733,i?teal:0xe25c21)
 }
 finish(root,'Puesto de socorro')
}
