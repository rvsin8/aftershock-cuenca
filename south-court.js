// In the walking set only the perimeter of the Carmelite convent is seen.
// At pulley height both patios, the back of the houses and half a block of
// roofscape are in view. Place their eaves on the existing shell datums.
import {side,random,wood,navy,night,iron,steel,brass,white,cream,aqua,amber,sea,oxide,coral} from './south-kit.js'
import {path} from './south-path.js'
const {PI,sin,cos,ceil,floor,abs}=Math

export function courtyards(k){
  const {at,absolute,place,world,near,local,front,flat,shade,box,rod,shaft,cable}=k
  const r=random(22874)
  const green=[0x3b663e,0x556421,0x709033,0x92993c,0x266038]
  const petals=[0xffab20,0xe52e50,0xfb7547,0xed457d,0xffe6bb]
  const tiles=[0xe6a08b,0xffe1cf,0xe4b69b,0xf3d1b8,0xdab4a9]
  function pot(x,y,d,size,bloom){
    place(x,y,d,0,0,0,()=>{
      const s=size
      shade(0,.012,0,1.63*s,1.356*s)
      shaft(0,0,0,[[0,.21],[.086,.24],[.389,.291],[.432,.321,cream],
          [.552,.329],[.585,.352],[.629,.358],[.639,.003,0x473029]].map(([h,r,c])=>[h*s,r*s,c]),r()<.5?oxide:aqua,8,'plaster')
      for(let i=0;i<23;i++){
        const a=i*2.3999,reach=s*(.209+.392*r()),w=s*(.043+r()*.084)
        const y=s*(.792+r()*.313),H=(r()-.6)*.28*s
        const leaf=(t,q,h)=>[cos(a)*reach*t+sin(a)*w*q,h,sin(a)*reach*t-cos(a)*w*q]
        const color=green[i%5],tip=leaf(1,0,y+H)
        const base=leaf(.139,0,s*.586),mid=leaf(.62,0,y)
        for(const j of side)local([base,leaf(.48,j,y-.052*s),tip,mid],color,'plain',[.47,.76,1.32,1],false,0,[0,.19,.426,.19])
        if(!bloom||i%3)continue
        const [X,Y,Z]=mid
        rod(mid,[X,Y+.138*s,Z],.013,green[i%4],'plain',3)
        for(let n=0;n<5;n++){
          const t=n*2.514,R=.09*s,W=.041*s
          const p=(q,h)=>[X+R*q*cos(t)+W*h*sin(t),Y+.153*s+q*.044*s,Z+R*q*sin(t)-W*h*cos(t)]
          local([p(0,0),p(.733,-1),p(1,0),p(.733,1)],bloom,'plain',[.67,.97,1.47,1.24])
        }
      }
    })
  }
  function roof(x0,x1,d0,d1,y,h,axis=0){
    const span=axis?d1-d0:x1-x0,depth=axis?x1-x0:d1-d0
    const w=span*.5+.241,L=depth*.5+.346
    absolute((x0+x1)*.5,y,(d0+d1)*.5,axis?PI/2:0)
    const n=ceil(w*2/2.24),m=ceil(L/1.978)
    for(const j of side){
      box(0,-.028,j*(L-.139),2*w,.166,.371,wood,'wood1')
      const pt=(u,v)=>[w*(u*2-1),h*v+.037,j*L*(1-v)]
      for(let a=0;a<n;a++)for(let b=0;b<m;b++){
        const u=a/n,v=(a+1)/n,q=b/m,t=(b+1)/m
        local([pt(u,q),pt(v,q),pt(v,t),pt(u,t)],tiles[floor(r()*tiles.length)],'tile',[.878,.909,1,1])
      }
      local([[j*w,-.11,-L],[j*w,-.11,L],[j*w,h+.038,0]],0xe8c4a3,'plaster')
      for(const sign of side)rod([j*w,h+.053,0],[j*w,-.043,L*sign],.116,0xaa5136,'metal',6)
    }
    rod([-w,h+.051,0],[w,h+.051,0],.172,0x9e4a2e,'metal',8,.172,true)
    for(let i=1;i<n;i++){
      const x=(2*i/n-1)*w
      if(i%5===1){
        const z=(i%2?.41:-.43)*L,top=h+1.12*r()
        box(x,top/2,z,.612,top+.128,.568,0xd6a57d,'plaster')
        box(x,top+.091,z,.691,.087,.602,wood,'wood2')
        box(x,top+.171,z,.568,.104,.467,night)
        box(x,top+.332,z,.842,.241,.744,cream,'tile')
      }
      for(const j of side)box(x,-.129,j*(L-.238),.114,.153,.617,wood,'wood2')
    }
  }
  roof(72.11,94.1,-19.264,5.91,7.181,2.21)
  roof(83.406,108.1,-3.919,24.05,7.771,2.78,1)
  roof(48.218,95.1,22.66,35.21,8.827,1.883)
  roof(48.218,95.1,35.29,49.09,8.827,1.99)
  // Raised lanterns over the service stair and an irregular arcade along
  // the inner court. The piers flank actual openings below the trapèze.
  for(const x of [62.7,86.63]){
    absolute(x,8.762,29.4)
    shaft(0,0,0,[[0,1.37],[1.622,1.23],[1.756,1.427,wood],[1.93,1.405],
      [2.039,1.257],[3.693,1.258],[3.798,1.347,wood],[3.929,1.491],
      [4.034,1.427,oxide],[4.972,.17,oxide],[5.211,.06,brass],[5.373,.003,brass]],cream,8,'plaster')
    for(let i=0;i<8;i++)place(0,0,0,0,0,(i+.5)*PI/4,()=>{
      front(0,2.821,-1.172,.598,1.204,white,'shutter')
      box(0,2.136,-1.18,.714,.082,.219,wood,'wood0')
      rod([.538,4.034,-1.321],[.028,4.987,-.113],.037,0x733624)
    })
  }
  function colonnade(x,d,yaw,n,h,step,balcony){
    absolute(x,0,d,yaw)
    const ext=step*n
    for(let i=0;i<n;i++){
      const x0=(i+.5)*step
      place(x0,0,0,0,0,0,()=>{
        box(0,h/2,0,step+.012,h,.126,i%4===0?0xf4dcb7:0xfff1e1,'plaster')
        box(0,1.783,-.087,step*.61,3.546,.091,wood,'wood3')
        front(0,1.846,-.138,step*.592,3.061,white,'shutter')
        box(0,3.511,-.137,step*.694,.153,.29,wood,'wood2')
        const level=h-2.672
        box(0,level,-.087,1.482,2.381,.161,0x925339,'wood1')
        front(0,level,-.176,1.351,2.196,white,i%3?'window':'shutter')
        box(0,level+1.197,-.189,1.74,.133,.362,cream,'plaster')
        if(balcony&&i%3!==2){
          box(0,level-1.218,-.462,2.18,.182,.912,wood,'wood1')
          for(let q=0;q<=9;q++){
            const X=(q/9-.5)*2.064
            rod([X,level-1.156,-.882],[X,level-.244,-.882],.019,night,'metal',4)
          }
          for(const z of [-.241,-.861])box(0,level+z,-.884,2.113,.052,.047,iron,'metal')
          for(const j of side)box(j*1.024,level-.258,-.459,.055,.052,.786,iron,'metal')
          if(i%3===0)pot(.619,level-1.126,-.518,.762,petals[i%5])
          if(i%3===1)front(-.3,level-.693,-.909,1.216,.821,white,'textile',false,1,0,[.62,.62,0,0])
        }else box(0,level-1.196,-.182,1.874,.123,.451,cream,'plaster')
      })
    }
    for(const H of [.287,3.867,h-.419,h-.164])box(ext*.5,H,-.12,ext,H<1?.518:.185,.359,H<1?0xccbbaa:0xe1c7a4,'plaster')
  }
  colonnade(90,49.109,PI,13,8.81,3.224,true)
  colonnade(48.189,49.099,-PI/2,8,8.811,3.302,true)
  colonnade(48.219,22.623,0,13,8.811,3.204,false)
  colonnade(82.85,5.977,PI,5,7.192,3.568,false)
  colonnade(83.388,22.391,-PI/2,5,7.768,3.537,false)
  // Behind the Calderón arcades, shuttered rooms face the service lane.
  absolute(42.947,0,75.566,-.034)
  for(let j=0;j<5;j++){
    for(let i=0;i<6;i++){
      const x=(i+.5)*3.249,y=1.876+j*3.133
      box(x,y,-.291,1.927,2.533,.14,0xb67f5c,'stone')
      front(x,y,-.371,1.667,2.198,white,i%3===0?'shutter':'window')
      box(x,y-1.24,-.387,2.093,.181,.412,cream,'plaster')
    }
    box(9.65,3.29+j*3.133,-.299,19.51,.169,.49,cream,'plaster')
  }
  // A pair of flower stalls hanging over the temporary street gallery.
  for(const s of [389,391.64,394.27,405.61,408.226,410.81]){
    const j=s<397?1:-1
    at(s)
    place(2.954*j,0,0,0,0,-j*PI/2,()=>{
      box(0,.147,.52,2.377,.276,1.357,wood,'wood1')
      box(0,.519,.319,2.171,.703,1.076,cream,'reed')
      front(0,.661,-.228,2.167,.387,cream,'textile',false,1,0,[.351,.351,0,0])
      for(let q=-1;q<=1;q++)pot(q*.731,.849,.238,.796,petals[(floor(s)+q)%5])
      for(const i of side)rod([i*1.144,.261,.44],[i*1.144,2.491,.44],.038,iron,'metal')
      for(let q=0;q<9;q++){
        const x=(q-4)*.288,color=q%2?cream:s<400?coral:aqua
        box(x,2.519,.503,.287,.049,1.778,color,'cloth',0,-.219)
        front(x,2.237,-.362,.287,.208,color,'cloth',false,1,0,[.47,.47,0,0])
      }
    })
  }
  // The tricolor flies from the parapets, with its double-width gold band.
  for(const [s,j] of [[5,-1],[23,1],[54,-1],[73,1],[128,-1],[152,1],[183,-1],[204,1],[221,-1],[277,-1],[397,1]]){
    at(s)
    const x=j*2.86
    rod([x,.023,0],[x,3.39,0],.032,iron,'metal',7,.022,true)
    rod([x,3.385,0],[x,3.496,0],.066,brass,'metal',7,.007)
    for(let i=0;i<12;i++){
      const f=(t,y)=>[x+j*t*1.569,y-.151*t,-.209*t+.093*sin(9*t)]
      for(const [hi,lo,c] of [[3.27,2.794,amber],[2.794,2.556,0x213e8c],[2.556,2.318,0xcf202e]]){
        const a=i/12,b=(i+1)/12
        local([f(a,lo),f(b,lo),f(b,hi),f(a,hi)],c,'cloth',1,false,0,[a,b,b,a])
      }
    }
  }
  // Bunting runs between tied posts. Wind affects the free tips only.
  for(const s of [135.8,151,181,331.9,341.8,392.5,410.9]){
    const road=s>300&&s<350
    at(s)
    const w=road?3.521:2.877,h=road?4.93:5.47
    for(const j of side){
      rod([j*w,-.182,0],[j*w,h+.21,0],.038,road?wood:steel,'metal',6,.024,true)
      rod([j*w,h-.114,0],[j*w,h+.102,0],.053,amber,'rope')
    }
    cable([-w,h,0],[w,h,0],.684,.018,night,18)
    for(let i=0;i<15;i++){
      const x=w*(i-7)/7.47,y=h-.684*(1-(x/w)**2),u=w/18.2,z=.181*r()
      local([[x-u,y-u*1.368*x/(w*w),0],[x+u,y+u*1.368*x/(w*w),0],[x+.056,y-.407-r()*.158,z]],
        [amber,coral,sea,cream,0x18769d][i%5],'cloth',1.16,false,0,[0,0,1])
    }
  }
  // Detailed return along Mariscal Sucre. The walking scene's alternate
  // corner fills this lane, so only use the wall and road datums here.
  absolute(28.907,.019,0,-.06769)
  for(let q=0;q<21;q++){
    const d=(q+.5)*2.016
    for(const j of side){
      flat(j*1.304,0,d,2.608,2.014,0x726e6b,'stone',q%2===1,.57+r()*.122)
      flat(j*3.411,.049,d,1.526,2.009,0xbfb9b4,'stone',false,.83)
      flat(j*2.454,.006,d,.116,1.984,amber,'metal',false,.694)
      if(q%5===2){
        flat(j*2.176,.009,d,.264,.553,night)
        for(let p=0;p<7;p++)flat(j*2.176,.013,d+.072*(p-3),.227,.031,steel)
      }
    }
  }
  absolute(34.032,0,-.124,0)
  for(let i=0;i<10;i++){
    const d=2.009+4.194*i
    // The original shell's boundary is fixed at X=34.468. Add a
    // continuous coping behind the patches of white lime plaster.
    place(.096,0,d,0,0,-PI/2,()=>{
      box(0,2.807,.091,4.196,5.613,.278,0xfff6e6,'plaster')
      box(0,.486,-.101,4.196,.961,.193,0xc79e82,'stone')
      box(0,1.016,-.155,4.197,.101,.217,cream,'plaster')
      box(0,5.489,-.129,4.196,.198,.341,wood,'wood0')
      for(let q=-2;q<=2;q++)box(q*.818,5.311,-.155,.213,.247,.579,wood,'wood3')
      if(i===3||i===7){
        box(0,1.645,-.248,1.873,3.362,.186,wood,'wood0')
        for(const j of side){
          front(.434*j,1.618,-.346,.835,3.128,cream,'shutter')
          rod([j*.119,1.609,-.353],[j*.119,1.609,-.426],.048,brass,'metal',8,.047,true)
        }
        box(0,3.482,-.339,2.092,.203,.577,cream,'plaster')
        front(0,3.897,-.084,1.527,.401,white,'market')
      }else{
        front(0,2.928,-.061,.993,1.259,cream,'shutter')
        box(0,2.263,-.183,1.197,.17,.395,cream,'plaster')
        if(i%2===0)pot(.591,.052,-.682,1.426,petals[i%5])
      }
      if(i%3===0){
        rod([-1.743,.093,-.279],[-1.743,5.438,-.279],.071,iron,'metal',8)
        for(let n=0;n<4;n++)box(-1.741,.693+n*1.387,-.271,.169,.047,.187,brass,'metal')
      }
    })
  }
}
