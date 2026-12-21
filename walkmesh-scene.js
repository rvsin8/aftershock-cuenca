// Walk-only connective architecture for the historic centre.
// The passage is a game interpretation of the way from Benigno Malo to
// the patio. It shares the existing arcade and its mapped footprint.
import * as T from 'three'
import {Batch} from './city.js'
import {panels,clay,cobbles,sequence,softEdge,windowGlass} from './walkmesh-craft.js'
import {walkLamps} from './walkmesh-lamps.js'
import {nearCarmen} from './walkmesh-areas.js'
import {installFrancisco} from './extension-scene.js'
const {PI,sin,cos,min,max,hypot}=Math,tau=2*PI
const sides=[-1,1],ivory=0xf9eee2,ochre=0xc79667,umber=0x704331,wood=0x67382a,oak=0x9f684b,
      ash=0x8a7667,sand=0xccac88,shadow=0x4a3934,cream=0xffedce,iron=0x243638,
      copper=0x987042,gold=0xd6a45d,blue=0x2b566b,green=0x316656,oxide=0x934233,black=0x191b1a
function textures(){
 const {texture,cells}=panels(),stone=clay(),street=cobbles(false),tile=cobbles(true)
 cells.pane=[0,0,1,0,1,1,0,1]
 const opts={vertexColors:true,side:T.DoubleSide}
 const mats={
   finish:new T.MeshLambertMaterial({...opts,map:stone}),
   paving:new T.MeshLambertMaterial({...opts,map:tile}),
   pavers:new T.MeshLambertMaterial({...opts,map:street}),
   enamel:new T.MeshPhongMaterial({...opts,map:texture,specular:0x403836,shininess:20}),
   window:new T.MeshLambertMaterial({...opts,map:windowGlass(),name:'Vidrios del Carmen'}),
   occlusion:new T.MeshBasicMaterial({...opts,map:softEdge(),transparent:true,opacity:.79,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.71}),
   glass:new T.MeshBasicMaterial({...opts,name:'Faroles del Carmen',toneMapped:false})
 }
 return {mats,cells}
}
function builder(group,tex,seed){
 const r=sequence(seed)
 const batches=Object.fromEntries(Object.entries(tex.mats).map(([key,mat])=>[key,new Batch(mat)]))
 let at=([x,d,y])=>[x,y,-d]
 function align(x,d,a,b,fn){
   const old=at
   at=([u,v,y])=>old([x+a*u-b*v,d+b*u+a*v,y])
   fn();at=old
 }
 function skew(fn,f){
   const old=at
   at=p=>old(fn(p));f();at=old
 }
 function face(verts,color,shade=1,m='finish',uv){
   if(!uv&&m!=='glass'){
      const width=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      const x=r(),y=r(),u=x+width(verts[1],verts[0])*.71,v=y+width(verts.at(-1),verts[0])*.71
      uv=[x,y,u,y,u,v,x,v]
   }
   if(verts.length===3&&uv)uv=uv.slice(0,6)
   batches[m].face(verts.map(at),color,uv,Array.isArray(shade)?shade:[shade,shade,shade,shade])
 }
 function panel(x,d,y,w,h,color,m='finish',shade=1,art){
   const a=x-w/2,b=x+w/2
   face([[a,d,y],[b,d,y],[b,d,y+h],[a,d,y+h]],color,shade,m,tex.cells[art])
 }
 function flat(x,d,y,w,l,color,shade=1,m='finish',art){
   const a=x-w/2,b=x+w/2,c=d-l/2,e=d+l/2
   face([[a,c,y],[b,c,y],[b,e,y],[a,e,y]],color,shade,m,tex.cells[art])
 }
 function contact(x,d,y,w,l){
   const a=x-w/2,b=x+w/2,c=d-l/2,e=d+l/2
   face([[a,c,y],[b,c,y],[b,e,y],[a,e,y]],0xffffff,1,'occlusion',[0,0,1,0,1,1,0,1])
 }
 function box(x,d,y,w,l,h,color,shade=1){
   const a=x-w/2,b=x+w/2,c=d-l/2,e=d+l/2
   const lo=[[a,c,y],[b,c,y],[b,e,y],[a,e,y]],hi=lo.map(([x,d])=>[x,d,y+h])
   const shadeSide=[shade*.81,shade*.81,shade,shade]
   for(let i=0;i<4;i++)face([lo[i],lo[(i+1)%4],hi[(i+1)%4],hi[i]],color,shadeSide)
   face(hi,color,shade);face(lo,color,shade*.55)
 }
 function turn(x,d,y,rows,n=8,m='finish'){
   const v=(k,i)=>[x+cos(i*tau/n)*rows[k][1],d+sin(i*tau/n)*rows[k][1],y+rows[k][0]]
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
     const p=[v(j-1,i),v(j-1,i+1),v(j,i+1),v(j,i)]
     if(!rows[j-1][1])p.shift()
     if(!rows[j][1])p.pop()
     face(p,rows[j][2],[.82,.82,1,1],m)
   }
 }
 function plaque(x,d,y,w,h,art,tone=0xfffcf6){
   box(x,d,y-.024,w+.048,.049,h+.048,shadow)
   box(x,d-.022,y-.013,w+.026,.02,h+.026,ochre)
   panel(x,d-.034,y,w,h,tone,'enamel',1,art)
 }
 function cornice(x,d,y,width,profile,light=1){
   const q=(i,s)=>[x+s*(width*.5+profile[i][1]),d-profile[i][1],y+profile[i][0]]
   const z=(i,s)=>[x+s*(width*.5+profile[i][1]),d+.016,y+profile[i][0]]
   for(let i=1;i<profile.length;i++){
     face([q(i-1,-1),q(i-1,1),q(i,1),q(i,-1)],profile[i][2],light)
     for(let s of sides)face([z(i-1,s),q(i-1,s),q(i,s),z(i,s)],profile[i][2],light*.78)
   }
 }
 function arch(x,d,y,base,radius,profile,n=16){
   const q=(i,k)=>[x+(radius+profile[k][0])*cos(i*PI/n),d-profile[k][1],y+(radius+profile[k][0])*sin(i*PI/n)]
   for(let j=1;j<profile.length;j++){
     for(let i=0;i<n;i++)face([q(i,j-1),q(i+1,j-1),q(i+1,j),q(i,j)],profile[j][2])
     if(y>base)for(let i of [0,n]){
       const a=q(i,j-1),b=q(i,j)
       face([a,b,[b[0],b[1],base],[a[0],a[1],base]],profile[j][2],[1,1,.72,.72])
     }
   }
 }
 function lantern(x,d,y,pendant=false){
   if(pendant){
     turn(x,d,y,[[.219,.016],[.49,.017,black],[.49,.101,copper],[.566,.124,iron]])
   }else{
     turn(x,d,.049,[[0,.173],[.077,.175,iron],[.103,.137,green],[.188,.137,iron],[.216,.11,gold],
      [.666,.087,iron],[.707,.115,copper],[.769,.114,iron],[.842,.075,green],
      [.895,.079,iron],[.911,.071,copper],[3.012,.055,iron],[3.04,.085,gold],[3.131,.085,green],
      [3.162,.058,iron],[3.209,.111,copper],[3.24,.076,iron],[3.276,.086,gold],[3.433,.051,iron]],10)
   }
   turn(x,d,y,[[-.363,.025],[-.331,.081,iron],[-.289,.081,copper],[-.25,.205,iron],[-.224,.203,green],[-.208,.159,gold]],8)
   turn(x,d,y,[[-.209,.149],[.218,.215,0xffe9bf]],8,'glass')
   turn(x,d,y,[[.208,.244],[.221,.259,gold],[.25,.254,iron],[.332,.079,green],[.364,.061,copper],[.397,.015,iron]],8)
   for(let j=0;j<8;j++){
     const c=cos(tau*j/8),s=sin(tau*j/8)
     align(x,d,c,s,()=>{
       for(let a of [-.009,.009])face([[.136,a,-.209+y],[.177,a,y-.209],[.243,a,y+.216],[.201,a,y+.216]],iron)
       face([[.177,-.009,y-.209],[.177,.009,y-.209],[.243,.009,y+.216],[.243,-.009,y+.216]],iron)
     })
   }
 }
 function finish(){
   for(let [name,batch] of Object.entries(batches)){
      if(!batch.xyz.length)continue
      batch.add(group)
      group.children.at(-1).name=group.name+' · '+name
   }
 }
 return {face,panel,flat,contact,box,turn,plaque,cornice,arch,lantern,align,skew,r,finish}
}

// The front arcades and inner gallery are slightly offset. Skew the vault
// along the centreline so the masonry follows the two surveyed openings.
function passage(scene,tex){
 const root=new T.Group();root.name='Pasaje San Luis'
 const {face,panel,flat,box,plaque,cornice,arch,lantern,align,skew,finish}=builder(root,tex,41019)
 const X=d=>-50.27+.067*(d-54.34)
 // The courtyard perimeter and paving extend under the arcaded gallery.
 const ring=[[-61.62,27.79],[-39.96,27.18],[-39.61,54.71],[-60.86,54.39]]
 const inner=[[-59.74,29.86],[-41.74,29.86],[-41.74,51.82],[-59.74,51.82]]
 for(let i=0;i<4;i++){
   const j=(i+1)%4
   const pts=[ring[i],ring[j],inner[j],inner[i]]
   face(pts.map(q=>[...q,.148]),0xfbf2e7,[.42,.42,.92,.92],'paving',pts.flatMap(([x,d])=>[x/2,d/2]))
 }
 const a=54.05,b=61.035,h=2.676
 skew(([u,d,y])=>[u+X(d),d,y],()=>{
   // Checkerboard floor with slim borders of coloured ceramic.
   flat(0,(a+b)*.5,.168,2.37,b-a+.11,shadow,.68)
   for(let j=0;j<24;j++)for(let k=-3;k<=3;k++){
      const l=(b-a+.12)/24,d=a-.06+(j+.5)*l
      const light=.83-Math.abs(k)*.087+.12*cos((d-55.94)*2.16)
      if(Math.abs(k)===3||!k&&j%6===3){
        flat(k*.302,d,.172,.296,l-.005,ivory,light,'enamel',Math.abs(k)===3?'mosaic':'sun')
      }else flat(k*.302,d,.172,.296,l-.005,(k+j)%2?0xe5d5be:0xc29a80,light)
   }
   // Stone barrel vault. The keystone and the ribs stand proud of
   // the painted panels. Vertex shade describes the occluded shoulders.
   for(let i=0;i<24;i++){
     const pt=(k,d)=>[1.122*cos(PI*k/24),d,h+1.122*sin(PI*k/24)]
     const c=sin(PI*(i+.5)/24)
     face([pt(i,a),pt(i,b),pt(i+1,b),pt(i+1,a)],ivory,.31+.26*c)
   }
   for(const s of sides){
     align(s*1.129,(a+b)/2,0,-s,()=>{
       // Local positive d points out through the wall at either side.
       panel(0,0,.124,b-a+.21,h-.119,0xf0d499,'finish',[.352,.352,.753,.753])
       panel(0,-.014,.174,b-a,.893,shadow,'finish',.62)
       for(let j=-12;j<12;j++)for(let i=0;i<3;i++){
         panel((j+.5)*(b-a)/24,-.018,.189+i*.247,(b-a)/24-.004,.244,ivory,'enamel',.86,(j+i)%2?'sun':'mosaic')
       }
       for(const [y,col,H] of [[.136,umber,.12],[.253,oak,.027],[.863,oak,.043],[.904,wood,.137],[1.039,ochre,.032],[1.071,oak,.019],[2.61,oak,.074],[2.67,copper,.019]]){
          box(0,-.038,y,b-a,.084,H,col,.8)
       }
       for(let i=-1;i<=1;i++){
         const z=i*2.098
         box(z,-.023,1.247,1.643,.113,1.177,wood,.87)
         box(z,-.082,1.272,1.591,.071,1.127,copper)
         box(z,-.127,1.311,1.499,.053,1.049,cream,.93)
         const series=s===1?['city','river','colibri']:['lagoon','weave','roses']
         plaque(z,-.164,1.468,1.297,.697,series[1+i*s],0xfff8e8)
         cornice(z,-.046,2.396,1.438,[[0,.065],[.044,.074,umber],[.066,.119,oak],[.078,.146,gold],[.121,.146,wood],[.121,0,oak]],.77)
       }
     })
   }
   for(const d of [a+.267,a+2.434,b-2.434,b-.267]){
     arch(0,d,h,.17,.99,[[.125,-.127],[.039,-.127,0xc7a87c],[.039,-.105,oak],[.011,-.095,ochre],
       [.011,-.067,copper],[0,-.051,wood],[0,.047,umber],[.011,.065,oak],[.011,.095,copper],[.039,.105,oak],
       [.039,.127,ochre],[.125,.127,0xd3b689]])
     for(let s of sides){
       box(s*1.045,d,.147,.183,.296,.203,wood)
       box(s*1.045,d,2.533,.237,.327,.077,oak)
       box(s*1.045,d,2.61,.29,.357,.078,copper)
     }
   }
   // Two lintels, with the name of the destination read from each side.
   for(let s of sides){
     const d=s===1?a:b
     align(0,d,s,0,()=>{
       for(let i=0;i<22;i++){
         const p=k=>[.99*cos(k*PI/22),0,h+.99*sin(k*PI/22)]
         const A=p(i),B=p(i+1)
         face([A,B,[B[0],0,4.43],[A[0],0,4.43]],0xeed1ad)
       }
       for(let k of sides){
          box(k*1.115,.134,.136,.272,.27,4.284,0xeed1ad)
          box(k*1.116,.042,.129,.333,.155,.363,wood)
       }
       arch(0,0,h,.164,.983,[[.068,-.257],[.022,-.257,cream],[0,-.087,ochre],[0,.027,umber],
         [.057,.077,oak],[.102,.077,gold],[.115,.116,wood],[.151,.106,oak],[.164,.126,cream],[.202,.139,umber],[.232,.11,oak],[.232,0,wood]],22)
       for(let k of sides){
          box(k*1.112,-.078,2.541,.318,.204,.098,ochre)
          box(k*1.112,-.079,2.641,.358,.205,.06,wood)
       }
       for(let i=-4;i<=4;i++){
          const u=i*.226
          const A=k=>[1.132*sin(u+k*.051),-.127,h+1.132*cos(u+k*.051)]
          const B=k=>[1.216*sin(u+k*.051),-.133,h+1.216*cos(u+k*.051)]
          face([A(-1),A(1),B(1),B(-1)],i%2?gold:cream)
       }
       box(0,.118,3.886,2.492,.259,.532,0xd1b99a)
       plaque(0,-.076,3.934,1.418,.426,s===1?'park':'patio')
       cornice(0,-.041,4.404,2.281,[[0,.037],[.045,.085,oak],[.057,.108,gold],[.102,.148,wood],[.102,0,umber]])
     })
   }
 })
 for(let i=11;i<walkLamps.length;i++)lantern(...walkLamps[i],true)
 finish()
 scene.add(root)
 return root
}

// Preserve the saved irradiance charts on the arcade. A uniform controls a
// narrow cut through two shopfronts without altering the original indices.
function doorCut(scene,enabled){
 const installed=new Set()
 scene.traverse(o=>{
   if(!o.isMesh||!o.name.startsWith('Seminario y convento · ')||!/ · (plain|plaster|ornament|wall)$/.test(o.name))return
   const m=o.material
   if(installed.has(m))return
   installed.add(m)
   const original=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-walk-opening'
   m.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer)
      shader.uniforms.gateOpen=enabled
      shader.vertexShader='varying vec3 gatePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gatePoint=position;')
      shader.fragmentShader='uniform float gateOpen; varying vec3 gatePoint;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',[
        '#include <clipping_planes_fragment>',
        'float panelX=gatePoint.x+50.27+.067*(gatePoint.z+54.34);',
        'if(gateOpen>.5 && abs(panelX)<1.174 && gatePoint.z< -54.071 && gatePoint.z> -61.03 && gatePoint.y<3.958 && gatePoint.y>.109) discard;'
      ].join('\n'))
   }
   m.needsUpdate=true
 })
}

// Two adjoining streets. The cross-section follows the named ways in
// mapped.json. The near paving meets the existing market and park slabs.
function streets(scene,tex,west){
 const root=new T.Group();root.name='Calles del Carmen'
 const {face,panel,flat,contact,box,turn,plaque,cornice,arch,lantern,align,skew,r,finish}=builder(root,tex,west?515744:70295)
 const pavingHeight=west?.072:.073
 const colors=[0xf1e7d2,0xd8a059,0xc77857,0xf2daa4,0xe1d8cc]
 function between(a,b,fn){
   const dx=b[0]-a[0],dd=b[1]-a[1],L=hypot(dx,dd)
   align(a[0],a[1],dx/L,dd/L,()=>fn(L))
 }
 function carpet(x0,x1,y,j,k,mat,C,shade=[1,1,1,1]){
   const unit=mat==='paving'?3.2:3.58
   const pts=[[x0,j,y],[x1,j,y],[x1,k,y],[x0,k,y]]
   face(pts,C,shade,mat,pts.flatMap(([x,d])=>[x/unit,d/unit]))
 }
 function road(l,L,y,left,right){
   const w=2.643
   carpet(l,L,y,-w,w,'pavers',0xd1c7bf,[.91,.91,.88,.88])
   // Wheel wear, drainage channels and light catching the crest of the lane.
   for(const s of sides){
      for(const [a,b,c] of [[.63,.96,0xf4ece4],[1.79,2.13,0xede5de],[2.48,2.64,0x7d766c]]){
         carpet(l,L,y+.003,a*s,b*s,'pavers',c,[.89,.89,.75,.75])
      }
      // Abraded no-parking strip, with exposed joints at the drains.
      for(let u=l+.058;u<L-.06;u+=1.072){
         const v=min(u+1.067,L-.056)
         if(v-u<.01)continue
         flat((u+v)*.5,2.413*s,y+.004,v-u,.112+r()*.016,0xe3b457,.64+r()*.26)
      }
      for(let x=l;x<L;x+=.78){
        const end=min(L,x+.769)
        if(end<=x+.01)continue
        carpet(x,end,y+.062,(w+.232)*s,(w+.011)*s,'paving',0xe2cfc0,[.83,.83,1,1])
        face([[x,w*s,y],[x,w*s,y+.062],[end,w*s,y+.062],[end,w*s,y]],ash,.69)
      }
      for(let x=l+3;x<L-3;x+=8.94){
        flat(x,2.412*s,y+.006,.663,.297,iron)
        for(let j=-4;j<=4;j++)flat(x+.072*j,2.412*s,y+.007,.029,.263,0x6f6359)
      }
      const depth=(s<0?left:right)*s
      carpet(l,L,y+.057,w*s,depth,'paving',0xfff7ef,[1,1,.54,.54])
      carpet(l,L,y+.059,3.22*s,3.31*s,'paving',0xb29279)
   }
   // Round service covers with a worn patina and two cast grip rings.
   for(let x=l+5.28;x<L-1;x+=19.5){
      turn(x,.14,y,[[0,.414],[.009,.421,ash],[.012,.383,shadow],[.014,.322,iron],[.019,.318,ash],
        [.021,.276,iron],[.022,.177,0x494b43],[.023,.159,ash],[.024,0,iron]],22)
      for(let s of sides)flat(x,.14+.225*s,y+.025,.142,.048,black)
   }
 }
 function screen(x,y,w,h){
   box(x,-.049,y-.067,w+.137,.113,h+.128,wood)
   panel(x,-.113,y,w,h,black)
   for(let i=0;i<8;i++){
     const u=x+(i-3.5)*w/8
     panel(u,-.116,y,w/8-.013,h,i%2?oak:umber,'finish',[.33,.33,.097,.097])
     box(u,-.167,y-.066,.018,.022,h+.142,iron)
   }
   for(let k=0;k<3;k++)box(x,-.181,y+(.147+k*.35)*h,w+.125,.038,.024,iron)
   for(const s of sides){
      box(x+s*(w/2+.064),-.097,y-.135,.093,.177,h+.27,oak)
      box(x,-.105,y+(s<0?-.147:h+.025),w+.365,.23,.129,s<0?sand:wood)
   }
   cornice(x,-.065,y+h+.151,w+.133,[[0,.063],[.06,.161,cream],[.112,.173,ochre],[.112,.01,ivory]])
 }
 function doors(x,w,h,tone=wood){
   const stone=0xcfb395
   contact(x,-.124,pavingHeight,w+1.28,.91)
   panel(x,-.026,.052,w+.28,h+.077,shadow)
   box(x,-.129,.05,w+.33,.319,.093,ash)
   for(const s of sides){
     const u=x+s*w*.244
     box(x+s*(w/2+.043),-.084,.149,.172,.182,h-.048,stone)
     box(x+s*(w/2+.043),-.113,.11,.239,.239,.452,ash)
     box(u,-.063,.142,w*.485,.119,h-.124,tone)
     for(let i=0;i<4;i++){
       const a=.211+i*(h-.16)/4
       box(u,-.126,a,.431*w,.048,(h-.39)/4,oak,.71)
       box(u,-.162,a+.049,.381*w,.039,(h-.769)/4,tone)
       for(const k of sides)box(u+k*.197*w,-.186,a+.081,.017,.016,(h-.92)/4,oak)
     }
     box(x+s*.122,-.197,1.119,.077,.053,.376,copper)
     box(x+s*.122,-.221,1.17,.036,.068,.268,gold)
   }
   cornice(x,-.12,h,w+.235,[[0,.084],[.063,.157,stone],[.118,.171,cream],[.174,.202,ochre],[.215,.24,stone],[.215,.01,cream]])
 }
 function drain(x,h){
    turn(x,-.177,.045,[[0,.087],[.12,.088,iron],[.174,.069,green],[.863,.063,green],[.91,.074,copper],
      [.97,.068,iron],[1.034,.053,copper],[h,.053,green],[h+.11,.149,iron]],7)
    for(let j=.622;j<h;j+=1.39)box(x,-.142,j,.177,.211,.045,iron)
 }
 function shutter(x,y,w,h,balcony){
   box(x,-.057,y-.096,w+.123,.117,h+.195,wood)
   panel(x,-.122,y,w,h,0xe5e5e9,'window',[.61,.89,1,.78],'pane')
   for(const s of sides){
     box(x+s*(w/2+.077),-.112,y-.135,.111,.076,h+.268,ivory)
   }
   box(x,-.135,y,.048,.071,h,wood)
   for(let j=0;j<4;j++)box(x,-.14,y+h*j/3,w,.052,.043,wood)
   box(x,-.107,y+h+.086,w+.351,.237,.129,cream)
   const depth=balcony?.74:.234
   box(x,-depth/2,y-.189,w+.419,depth,.161,balcony?0xa78669:cream)
   if(!balcony)return
   for(let k=0;k<11;k++)box(x+(k-5)*(w+.291)/10,-.701,y-.041,.024,.024,.871,iron)
   for(let h of [y+.154,y+.709,y+.837]){
      box(x,-.7,h,w+.386,.056,.046,iron)
      for(let s of sides)box(x+s*(w+.283)*.5,-.392,h,.049,.629,.052,iron)
   }
 }
 function stripedAwning(x,w,h,co){
   const n=11,L=w/n
   contact(x,-.374,pavingHeight,w+.852,2.66)
   for(let i=0;i<n;i++){
     const a=x-w/2+L*i,b=a+L,c=i%2?cream:co
     face([[a,-.196,h],[a,-1.19,h-.321],[b,-1.19,h-.321],[b,-.196,h]],c,[.6,1,1,.6])
     const p=j=>[a+L*j/6,-1.19,h-.484-.059*sin(j*PI/6)]
     for(let j=0;j<6;j++)face([[a+L*j/6,-1.19,h-.32],[a+L*(j+1)/6,-1.19,h-.32],p(j+1),p(j)],c)
   }
   for(let s of sides){
     const a=x+s*w/2
     face([[a,-.097,h],[a,-1.197,h-.324],[a,-.098,h-.324]],co)
   }
 }
 function leafCluster(x,d,y,R,H,blossoms=false){
   const greens=[0x344c2d,0x597842,0x73914a,0x8f9e46]
   for(let j=0;j<8;j++){
     const a=tau*j/8
     const v=(u,h)=>[x+u*R*cos(a),d+u*R*sin(a),y+h*H]
     const q=(u,h)=>[x+u*R*cos(a+PI/4),d+u*R*sin(a+PI/4),y+h*H]
     face([v(.5,-.69),q(.5,-.69),q(.99,.07),v(.99,.07)],greens[~~(r()*2)],[.4,.4,.74,.74])
     face([v(.99,.07),q(.99,.07),[x,d,y+H*.84]],greens[1+~~(r()*2)],[.89,.84,1.18])
   }
   for(let i=0;i<42;i++){
      const a=i*2.399,l=R*(.75+r()*.43),u=x+cos(a)*l*.64,v=d+sin(a)*l*.64
      const b=y+H*(r()-.5),s=sin(a)*R*.235,g=cos(a)*R*.235,h=H*(.31+r()*.37)
      const c=greens[~~(r()*4)]
      face([[u,v,b],[u+g-s,v+s+g,b+h*.86],[x+cos(a)*l,v+sin(a)*l*.38,b+h],[u+g+s,v+s-g,b+h*.9]],c,[.53,.87,1,.94])
      if(blossoms&&i%3===0){
        const X=u+g,Z=v+s,Y=b+h
        for(let k=0;k<3;k++){
          const q=k*tau/3,w=R*.16
          face([[X,Z,Y-w],[X+w*cos(q),Z+w*sin(q),Y],[X,Z,Y+w],[X-w*cos(q),Z-w*sin(q),Y]],blossoms)
        }
      }
   }
 }
 function planter(x,d,s,tone,flower){
   contact(x,d,pavingHeight,1.07*s,1.07*s)
   contact(x+.071*s,d-.119*s,pavingHeight,1.46*s,1.57*s)
   turn(x,d,.048,[[0,.229*s],[.051*s,.227*s,ash],[.12*s,.263*s,0xb87048],[.413*s,.31*s,tone],
      [.459*s,.337*s,cream],[.496*s,.31*s,tone],[.575*s,.316*s,tone],[.609*s,.347*s,ochre],[.669*s,.339*s,tone],[.676*s,.278*s,umber],[.637*s,.259*s,shadow],[.633*s,0,shadow]],12)
   leafCluster(x,d,.048+.791*s,.417*s,.336*s,flower)
 }
 // Carefully aligned drain covers, lamps and coloured tile bands break up
 // the repeated bays along the convent wall. The passage still reads as a
 // long enclosure, as on Mariscal Sucre.
 function conventWall(){
    between([35.63,42.04],[34.2,-3.27],L=>{
      panel(L/2,-.011,.052,L,5.716,ivory,'finish',[.87,.91,.86,.93])
      panel(L/2,-.039,.056,L,1.094,0xbca393,'finish',[.81,.81,1,1])
      for(let i=0;i<2;i++){
         const x=i===0?L*.205:L*.705
         doors(x,1.685,3.124,i===0?green:wood)
         arch(x,-.021,3.224,3.224,.749,[[.018,.033,umber],[.067,.088,cream],[.103,.126,ochre],[.139,.12,sand],[.168,.036,cream]])
         for(let j=0;j<16;j++){
           const v=k=>[x+.773*cos(PI*k/16),-.066,3.224+.773*sin(PI*k/16)]
           face([[x,-.066,3.224],v(j),v(j+1)],j%2?wood:umber)
         }
      }
      for(let j=0;j<9;j++){
        const x=2.35+j*4.79
        if([1,2,6].includes(j))continue
        screen(x,2.592,.824,.947)
        panel(x,-.055,1.187,1.452,.371,ivory,'enamel',.97,'band0')
      }
      for(let j=0;j<3;j++){
        const x=.532+j*(L-1.064)/2
        drain(x,5.413)
      }
      box(L/2,-.062,.088,L,.181,.223,ash)
      box(L/2,-.061,1.109,L,.094,.071,sand)
      box(L/2,-.069,5.417,L,.38,.133,oak)
      box(L/2,-.123,5.539,L,.464,.14,wood)
      for(let j=0;j<52;j++)box((j+.5)*L/52,-.249,5.315,.108,.463,.141,wood)
      plaque(L-1.428,-.125,2.057,.978,.489,'street0')
      for(const z of [5.4,11.38,28.4,35.06,43.35]){
        planter(z,-.671,.88,0xba623c,z===28.4?0xe3bb44:0xde563e)
      }
    })
    // A public-facing two-storey corner meets the lower, enclosed wall.
    function wing(L,n){
      const w=L/n
      panel(L/2,0,.012,L,8.53,0xfcf4df,'finish',[.75,.75,.93,.93])
      panel(L/2,-.014,.026,L,.716,0xb5a396)
      for(let i=0;i<n;i++){
        const x=(i+.5)*w
        doors(x,w*.543,3.63,i%3===1?green:wood)
        shutter(x,4.865,w*.389,2.344,i%2===1)
        if(i%3===1)stripedAwning(x,w*.796,3.862,i%2?oxide:green)
        if(i===0)drain(.364,8.036)
      }
      for(let h of [.213,4.079,7.68,8.195]){
        box(L/2,-.051,h,L,.29,.137,h===.213?ash:cream)
        box(L/2,-.089,h+.138,L,.334,.058,sand)
      }
      box(L/2,-.232,8.227,L,.69,.168,wood)
      box(L/2,-.274,8.38,L,.786,.107,0xac573d)
    }
    between([41.4,67.19],[40.81,41.84],L=>wing(L,7))
    between([40.911,42.06],[35.44,42.06],L=>wing(L,2))
    between([61.606,66.62],[41.35,67.2],L=>wing(L,6))
    // Side return and pitched roof over the opening. The street silhouette
    // closes off the flat placeholder block behind this part of the city.
    box(51.43,54.441,.002,20.011,23.5,8.14,ivory)
    face([[40.68,41.46,8.44],[52,44,10.29],[52,63,10.29],[41,67.59,8.441]],0xb8543b)
    face([[41,67.59,8.441],[52,63,10.29],[61.88,66.97,8.44]],0xc36240)
    for(let i=0;i<18;i++){
       const d=44.2+i*1.15
       box(40.94+.022*(d-44),d,7.98,.825,.14,.219,wood)
    }
    align(38.18,42.149,-1,0,()=>plaque(0,0,2.193,.779,.389,'street2'))
    for(const [x,d,s] of [[39.95,44.54,.97],[40.12,55.97,1.18],[40.4,64.03,1.02]]){
      planter(x,d,s,blue,0xf2bc58)
    }
 }
 function aguirre(){
   // Retain mapped lot lines across the street. Only the lower storeys
   // receive new carved timber, shop awnings and balcony ironwork.
   const blocks=[[-35.3,-49.1,-22.9,-50.2,3],[-22.4,-48.4,-10.1,-48,3],[-9.2,-49.6,-2,-49.6,2],
       [-2,-49.6,6.7,-49.3,2],[6.9,-46.3,20.6,-45.6,4]]
   for(const [i,[x,d,X,D,n]] of blocks.entries()){
     between([X,D+.1],[x,d+.1],L=>{
       panel(L/2,-.038,0,L,4.034,colors[i])
       const w=L/n
       for(let k=0;k<n;k++){
         const u=w*(k+.5)
         doors(u,1.974,3.074,(k+i)%3===0?green:wood)
         if((k+i)%2===0)stripedAwning(u,w*.856,3.431,[green,blue,oxide][i%3])
         if((k+i)%3===0)plaque(u,-.219,2.156,1.019,.489,['river','city','colibri'][(k+2*i)%3])
       }
       box(L/2,-.133,3.96,L,.491,.191,cream)
       box(L/2,-.196,4.14,L,.619,.163,oak)
       for(let k=0;k<n;k++){
         const u=(k+.5)*w
         for(let j=0;j<10;j++)box(u+(j-4.5)*w*.085,-.413,4.231,.031,.031,.841,iron)
         for(let y of [4.347,4.952,5.041])box(u,-.416,y,w*.917,.056,.039,iron)
       }
       drain(.203,5.91)
       for(let s of sides)planter(L*.5+s*(L*.5-.446),-1.198,.951,0xc96844,i%2?0xf0b846:0xe2577c)
     })
   }
   between([-20.7,-35.59],[19.7,-35.59],L=>{
      plaque(L-2.46,-.071,2.23,1.024,.512,'street1')
      for(let j=0;j<9;j++){
         const x=1.15+4.74*j
         flat(x,-.616,.071,.526,.426,iron)
         for(let k=0;k<8;k++)flat(x,-.783+k*.049,.072,.43,.021,copper)
      }
   })
   for(let x of [-19.6,-16.9,-7.42,4.73,13.35,16.6]){
     planter(x,-36.54,1.08,0xb97a51,x>0?0xe76649:0xf7c84f)
   }
 }
 if(west){
    skew(([u,v,y])=>[u,-40.5+(u-26.75)*.012+v,y],()=>road(-34,21.22,.011,11,6.01))
    aguirre()
 }else{
    skew(([u,v,y])=>[28.907+.0678*u-v,u,y],()=>road(-.016,66.77,.012,8.2,11.4))
    conventWall()
 }
 for(let i=west?6:0;i<(west?11:6);i++){
    lantern(...walkLamps[i])
    const [x,d]=walkLamps[i]
    contact(x,d,pavingHeight+.003,.86,.86)
 }
 finish()
 scene.add(root)
 return root
}

// The existing distant-model wall is parallel to the wrong axis for the
// taper of Mariscal Sucre. For walking, replace the two occluding triangles
// and the stock shutters that would overlap the detailed timber entrances.
// The source models are restored when returning to a gallery view.
function backingWall(scene){
 const swaps=[]
 for(const mat of ['stone','metal','poster','wood']){
   const object=scene.getObjectByName('Plaza de las Flores · '+mat)
   if(!object?.geometry.index)continue
   const g=object.geometry,position=g.attributes.position
   const I=g.index.array,keep=[]
   const onWall=j=>Math.abs(position.getX(j)-34.468)<.002
   const onShutter=j=>{
      const d=-position.getZ(j),y=position.getY(j)
      return d> -1.31&&d<41.99&&y>2.48&&y<3.84&&
        Math.abs(position.getX(j)-35.67-(d-42.04)*1.43/45.31)<.433
   }
   for(let i=0;i<I.length;i+=3){
     const a=I[i],b=I[i+1],c=I[i+2]
     if(mat==='stone'&&onWall(a)&&onWall(b)&&onWall(c))continue
     if(onShutter(a)&&onShutter(b)&&onShutter(c))continue
     keep.push(a,b,c)
   }
   if(keep.length===I.length)continue
   const trimmed=new T.BufferGeometry()
   for(const [k,v] of Object.entries(g.attributes))trimmed.setAttribute(k,v)
   trimmed.setIndex(keep)
   swaps.push({object,g,trimmed})
 }
 if(!swaps.length)return null
 return show=>{
   for(const {object,g,trimmed} of swaps)object.geometry=show?trimmed:g
 }
}

export function installWalkways(scene){
 const enabled={value:0}
 const francisco=installFrancisco(scene)
 doorCut(scene,enabled)
 let texturesForWalk,court,sucre,aguirre,wall,cached=0
 return p=>{
   const active=!!(p.walk&&p.exterior)
   const around=active&&p.x< -15&&p.d<109
   enabled.value=around?1:0
   if(around&&!court)court=passage(scene,texturesForWalk??=textures())
   if(court)court.visible=around
   const S=active&&nearCarmen(p)
   const A=active&&p.d<9
   if(S&&!sucre)sucre=streets(scene,texturesForWalk??=textures(),false)
   if(A&&!aguirre)aguirre=streets(scene,texturesForWalk??=textures(),true)
   if(sucre)sucre.visible=S
   if(aguirre)aguirre.visible=A
   if(!wall&&scene.children.length!==cached){
     cached=scene.children.length
     wall=backingWall(scene)
   }
   if(wall)wall(active)
   francisco(p)
 }
}
