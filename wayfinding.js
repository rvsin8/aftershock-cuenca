import {projection,stylePlan,planLabels,mapPlayer,mapScale} from './map-art.js'
import {sealIcon} from './trail-stamps.js'
import {artisans,stops,subjects,estimatePath,hours,numberView,districts} from './postcards.js'
import {createWalkmesh} from './walkmesh.js'
import {$,q,qa,icon,back,flag,clamp,mod,tool,length2,toast} from './common.js'
import plates from './bake/streets.js'
import {turn,bearing} from './walker.js'
const {sin,cos,atan2,PI,hypot,abs,max,min,round}=Math
const ink='#061e26',gold='#ffc247',paper='#fff8dc',mint='#73efdb'

function drawPath(c,P,path,size){
 if(path?.length<2)return
 c.save()
 c.beginPath()
 for(let i=0;i<path.length;i++){
   const [x,y]=P.to(...path[i])
   if(i===0)c.moveTo(x,y)
   else c.lineTo(x,y)
 }
 c.lineJoin=c.lineCap='round'
 c.strokeStyle='#00171beb';c.lineWidth=size*2.1;c.stroke()
 c.strokeStyle=gold;c.lineWidth=size;c.stroke()
 c.restore()
}
function circle(c,x,y,r,col,line=null,width=1){
 c.beginPath();c.arc(x,y,r,0,PI*2)
 c.fillStyle=col;c.fill()
 if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
}
function photoPin(c,x,y,s,on){
 const col=on?mint:paper
 c.save()
 c.translate(x,y);c.scale(s,s)
 circle(c,0,0,11.5,ink,col,1.6)
 c.fillStyle=col
 if(on){
   c.beginPath();c.moveTo(-5,0);c.lineTo(-1,4);c.lineTo(6,-4);c.lineJoin=c.lineCap='round';c.lineWidth=2.25;c.strokeStyle=mint;c.stroke()
 }else{
   c.fillRect(-6.8,-3.7,13.6,8.7);c.fillRect(-3.6,-5.55,7.2,3)
   circle(c,0,.5,3.52,ink);circle(c,0,.5,2,col)
 }
 c.restore()
}
function sealPin(c,x,y,s,done=false){
  c.save();c.translate(x,y);c.rotate(PI/4)
  c.fillStyle=done?mint:'#ffbd46';c.strokeStyle=ink;c.lineWidth=2.5*s
  c.fillRect(-7.7*s,-7.7*s,15.4*s,15.4*s);c.strokeRect(-7.7*s,-7.7*s,15.4*s,15.4*s)
  circle(c,0,0,3.2*s,ink)
  c.restore()
}
function selectedPin(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 c.shadowColor='#041215c2';c.shadowBlur=7
 c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-4,-4,-14,-14,-14,-23)
 c.arc(0,-23,14,PI,Math.PI*2)
 c.bezierCurveTo(14,-14,4,-4,0,1);c.closePath()
 c.strokeStyle=ink;c.lineWidth=2.55;c.stroke()
 c.fillStyle=gold;c.fill();c.shadowBlur=0
 circle(c,0,-22,6,ink)
 c.restore()
}
// Keep the underlay cached in map coordinates. A walk frame draws one
// bitmap and a handful of dots, independent of the number of roof outlines.
let tile,plan
function backdrop(mesh){
 if(tile)return
 tile=document.createElement('canvas');tile.width=2346;tile.height=1860
 plan=projection(tile,{x:42,d:14,spanX:336,spanD:421,mini:true,zoom:1})
 stylePlan(tile.getContext('2d'),plan,mesh.contours(),{labels:false})
}
export function drawMini(canvas,mesh,p,book,goal,path,press){
 backdrop(mesh)
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const [cx,cy]=plan.to(p.x,p.d),size=58
 const src=size*plan.scale
 const P=projection(canvas,{x:p.x,d:p.d,spanX:size,spanD:size,mini:true})
 const f=w/310
 ctx.clearRect(0,0,w,h)
 ctx.save()
 ctx.drawImage(tile,cx-src/2,cy-src/2,src,src,0,0,w,h)
 const fade=ctx.createRadialGradient(w/2,h/2,w*.18,w/2,h/2,w*.5)
 fade.addColorStop(0,'#051a2200');fade.addColorStop(1,'#08182160')
 ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
 for(const s of subjects)if(s!==goal&&length2(p,s)<=27)photoPin(ctx,...P.to(s.x,s.d),1.23*f,book.get(s))
 for(const s of artisans)if(s!==goal&&length2(p,s)<=27)sealPin(ctx,...P.to(s.x,s.d),1.33*f,press?.get(s))
 if(goal){
   drawPath(ctx,P,path,5.8*f)
   if(length2(goal,p)<28)selectedPin(ctx,...P.to(goal.x,goal.d),1.21*f)
 }
 mapPlayer(ctx,P,p.x,p.d,p.yaw,16.4*f)
 ctx.restore()
}
export function navTrail(mesh){
 let path=[],dest=null,waypoint,age=0,dist=0,source
 function mark(stop){dest=stop;path=[];age=1e5;dist=0;waypoint=null}
 function update(p,dt,force=false){
   if(!dest)return
   const t=length2(dest,p)
   age+=dt
   if(t<1.2&&mesh.visible(p.x,p.d,dest.x,dest.d)){
      path=[[p.x,p.d],[dest.x,dest.d]]
      waypoint=null;dist=t;return
   }
   if(force||!path.length||age>.23&&length2(p,source)>.74){
      source={x:p.x,d:p.d}
      path=mesh.route(p.x,p.d,dest.x,dest.d);age=0
   }
   if(!path.length)return
   path[0]=[p.x,p.d]
   dist=estimatePath(path)
   const next=path[1]||path[0]
   const [x,d]=path.length>2&&hypot(next[0]-p.x,next[1]-p.d)<.92?path[2]:next
   waypoint={x,d,yaw:bearing(p.x,p.d,x,d)}
 }
 function aim(p){
   if(!dest)return
   const final=!waypoint||dist<(dest.radius||2.6)
   const yaw=final?bearing(p.x,p.d,...dest.target):waypoint.yaw
   return {yaw,final,bearing:-turn(p.yaw,yaw),distance:Math.ceil(dist)}
 }
 return {mark,update,aim,get target(){return dest},get path(){return path},get distance(){return Math.ceil(dist)}}
}
export function atlas(a,r){
 const {p,loc,ui}=a
 let stop,filter='all',zoom=1,x=42,d=14,canvas,points=[],P,path
 const pointer=new Map()
 let lastSpan=0
 const mesh=createWalkmesh()
 // The point order never changes as distances fill in. Only plan the
 // selected route synchronously. The other 40 trips share short idle
 // slices, and a change of filter or origin cancels the remaining work.
 const routes=new Map()
 let epoch=0
 function trip(s){
    if(!routes.has(s)){
       const h=here()
       routes.set(s,mesh.route(h.x,h.d,s.x,s.d))
    }
    return routes.get(s)
 }
 function distance(s){return Math.ceil(estimatePath(trip(s)))+' m'}
 function fillDistances(){
    const stamp=++epoch,rows=qa('#stopList button')
    function batch(){
       if(epoch!==stamp||a.getMode()!=='atlas')return
       const end=performance.now()+3
       do{
          const b=rows.shift()
          q('b',b).textContent=distance(stops[+b.dataset.i])
       }while(rows.length&&performance.now()<end)
       if(rows.length)requestAnimationFrame(batch)
    }
    if(rows.length)requestAnimationFrame(batch)
 }
 const here=()=>r.walker
 const list=()=>filter==='stamps'?artisans:filter==='all'?stops:filter==='new'?subjects.filter(s=>!r.book.get(s)):subjects
 function center(){
    zoom=1;x=42;d=14
 }
 function render(){
    if(!canvas||canvas.offsetWidth<10)return
    const c=canvas.getContext('2d')
    const width=canvas.width,height=canvas.height
    const portrait=false
    P=projection(canvas,{x,d,spanX:282,spanD:368,zoom,portrait})
    const scale=min(width/880,height/520),s=clamp(scale,1,4)
    stylePlan(c,P,mesh.contours(),{labels:false})
    planLabels(c,P,{motion:true})
    const h=here()
    drawPath(c,P,path,s*3.37)
    points=[]
    const consider=list().slice().sort((a,b)=>(a.number>=0)-(b.number>=0)||a.number-b.number)
    const placed=[]
    for(const item of consider){
       const [x,y]=P.to(item.x,item.d)
       if(x<0||x>width||y<0||y>height)continue
       const o={x,y,item};points.push(o)
       if(item===stop)continue
       if(item.imprint!=null)sealPin(c,x,y,s,r.press.get(item))
       else if(item.number<0)circle(c,x,y,3.95*s,paper,ink,1.77*s)
       else{
          // A short leader keeps the two neighboring market stalls legible.
          let u=x,v=y
          if(placed.some(pt=>hypot(u-pt.x,v-pt.y)<23.6*s)){
             let angle=0
             for(let j=0;j<16;j++){
                angle=j*PI/8
                u=x+25*s*cos(angle);v=y+25*s*sin(angle)
                if(placed.every(pt=>hypot(u-pt.x,v-pt.y)>23.65*s))break
             }
             c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=2*s;c.strokeStyle=paper;c.stroke()
             o.x=u;o.y=v
          }
          placed.push(o)
          photoPin(c,u,v,s,r.book.get(item))
       }
    }
    if(stop)selectedPin(c,...P.to(stop.x,stop.d),s)
    mapPlayer(c,P,h.x,h.d,h.yaw,11.9*s)
    mapScale(c,P,p.lang)
    $('zoomMore').disabled=zoom>7.98
    $('zoomLess').disabled=zoom<=1
 }
 function fit(){
   if(!canvas||!canvas.clientWidth||a.getMode()!=='atlas')return
   const factor=clamp(1600/canvas.clientWidth,1,3.3)
   canvas.width=round(canvas.clientWidth*factor)
   canvas.height=round(canvas.clientHeight*factor)
   render()
 }
 function setZoom(amt,origin){
   const u=clamp(zoom*amt,1,8)
   if(u===1)center()
   else{
     if(origin){
       const f=zoom/u
       x=origin[0]*(1-f)+x*f;d=origin[1]*(1-f)+d*f
     }else if(zoom===1){x=stop.x;d=stop.d}
     zoom=u
   }
   render()
 }
 function choose(s,follow=false,scroll=false){
   if(!s)return
   stop=s
   const h=here()
   path=trip(s)
   if(zoom>1&&follow){x=s.x;d=s.d}
   const rows=qa('#stopList button')
   for(const b of rows){
      const now=+b.dataset.i===s.index
      b.setAttribute('aria-pressed',String(now))
      if(now&&scroll)b.scrollIntoView({block:'nearest',behavior:'instant'})
   }
   $('mapPicture').src=r.book.get(s)?.thumb||plates[s.index]
   $('mapName').textContent=s.name
   $('mapDistance').innerHTML=icon('walk')+Math.ceil(estimatePath(path))+' m'
   const inList=rows.find(b=>+b.dataset.i===s.index)
   if(inList)q('b',inList).textContent=Math.ceil(estimatePath(path))+' m'
   $('mapSub').textContent=districts[s.area]+(s.imprint!=null?'  ·  '+loc('Stamp ','Sello ')+numberView(s.imprint):s.number>=0?'  ·  '+loc('Postcard ','Postal ')+numberView(s.number):'')
   const on=r.trail.target===s
   $('trace').innerHTML=icon(on?'closeIcon':'pin')+(on?loc('Clear','Borrar'):loc('Set route','Trazar ruta'))
   render()
 }
 function filterList(kind,selected){
   filter=kind
   const options=list()
   if(!options.length){filter='photos';return filterList(filter,selected)}
   for(const b of qa('#filters button'))b.setAttribute('aria-pressed',String(b.dataset.kind===filter))
   $('stopList').innerHTML=options.map(s=>{
     const done=s.imprint!=null?r.press.get(s):r.book.get(s)
     const img=done?icon('check'):s.imprint!=null?sealIcon:s.number>=0?icon('photo'):icon('pin')
     return '<button data-i="'+s.index+'"'+(done?' class="marked"':'')+'>'+img+'<span>'+s.name+'</span>'+
        '<b>'+(routes.has(s)?distance(s):'…')+'</b></button>'
   }).join('')
   for(const b of qa('#stopList button')){
      const s=stops[+b.dataset.i]
      b.onclick=()=>{choose(s,true);if(ui.pad)ui.select($('trace'))}
      b.onfocus=()=>{if(document.body.classList.contains('navigating'))choose(s,true)}
   }
   choose(options.includes(selected)?selected:options[0],true,true)
   fillDistances()
 }
 function hitpos(e){
    const box=canvas.getBoundingClientRect()
    return [(e.clientX-box.left)*canvas.width/box.width,(e.clientY-box.top)*canvas.height/box.height]
 }
 function span(){
    const [a,b]=pointer.values()
    return a&&b?hypot(a.x-b.x,a.y-b.y):0
 }
 function wire(){
    canvas.onwheel=e=>{e.preventDefault();setZoom(Math.exp(-e.deltaY*.00135),P.from(...hitpos(e)))}
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId)
      const [x,y]=hitpos(e)
      pointer.set(e.pointerId,{x,y,delta:0})
      lastSpan=span()
    }
    canvas.onpointermove=e=>{
      const a=pointer.get(e.pointerId)
      if(!a)return
      const [u,v]=hitpos(e),du=u-a.x,dv=v-a.y
      a.delta+=hypot(du,dv);a.x=u;a.y=v
      if(pointer.size>1){
        const n=span()
        if(lastSpan>18&&n>18)setZoom(n/lastSpan,P.from(u,v))
        lastSpan=n;return
      }
      if(zoom<=1)return
      x=clamp(x-dv/P.scale,-88,181);d=clamp(d-du/P.scale,-158,187)
      render()
    }
    canvas.onpointerup=e=>{
       const a=pointer.get(e.pointerId)
       pointer.delete(e.pointerId)
       if(!a||a.delta>canvas.width/62)return
       const [x,y]=hitpos(e)
       const rank=points.map(o=>({stop:o.item,d:hypot(o.x-x,o.y-y)})).sort((a,b)=>a.d-b.d)
       if(rank.length&&rank[0].d<canvas.width*.048){
         choose(rank[0].stop,false,true);aCue()
       }
    }
    canvas.onlostpointercapture=e=>pointer.delete(e.pointerId)
 }
 function aCue(){a.cue('pin')}
 function show(selected){
    r.press.leave()
    a.mode('atlas')
    center();pointer.clear();routes.clear()
    const unseen=subjects.length-r.book.count()
    $('atlas').innerHTML='<div class="shell atlasShell">'+
      '<header>'+back(loc('Back','Volver'),'mapExit')+'<span class="location">'+flag+'Cuenca &nbsp; / &nbsp; Ecuador</span>'+
      '<button id="toJournal" class="plain">'+icon('book')+loc('Journal','Diario')+'</button></header>'+
      '<div class="atlasHead"><h2>'+loc('Historic center','Centro histórico')+'</h2><span class="caps">'+icon('photo')+r.book.count()+' / '+subjects.length+'</span></div>'+
      '<div class="atlasGrid"><div class="atlasChart"><canvas id="cityPlan"></canvas>'+
      '<div class="mapZoom">'+tool('zoomMore','zoomIn',loc('Zoom in','Acercar'))+tool('zoomLess','zoomOut',loc('Zoom out','Alejar'))+tool('mapReset','compass',loc('Center map','Centrar mapa'))+'</div></div>'+
      '<div class="atlasAside"><nav id="filters">'+
       [['all',loc('All','Todo')],['photos',loc('Postcards','Postales')],['new',loc('Missing','Pendientes')],['stamps',loc('Stamps','Sellos')]].map(([id,v])=>'<button class="plain" data-kind="'+id+'"'+(id==='new'&&!unseen?' disabled':'')+'>'+v+'</button>').join('')+
       '</nav><div id="stopList" class="scroll"></div></div></div>'+
      '<footer class="atlasFooter route-controls"><div><img id="mapPicture" alt=""><div><h3 id="mapName"></h3><small id="mapSub"></small></div>'+
       '<span id="mapDistance" class="caps"></span></div><div class="actions"><button class="plain bordered" id="trace"></button>'+
       '<button class="paint" id="travel">'+icon('fast')+loc('Fast travel','Viajar')+'</button></div></footer></div>'
    $('mapExit').onclick=()=>r.returnWalk()
    $('toJournal').onclick=()=>stop.imprint!=null?r.press.show(stop.imprint):r.journal(stop.number)
    $('zoomMore').onclick=()=>setZoom(1.48)
    $('zoomLess').onclick=()=>setZoom(.68)
    $('mapReset').onclick=()=>{center();render()}
    $('trace').onclick=()=>{r.mark(r.trail.target===stop?null:stop)}
    $('travel').onclick=()=>r.travel(stop)
    canvas=$('cityPlan')
    const defaultSpot=r.trail.target||r.book.next()||stops.find(s=>s.area===here().tile.area)||stops[0]
    filterList(selected?.imprint!=null?'stamps':selected?.number>=0?'photos':'all',selected||defaultSpot)
    for(const b of qa('#filters button'))b.onclick=()=>filterList(b.dataset.kind,stop)
    fit()
    wire()
    a.cue('map')
    ui.select($('trace'))
 }
 function key(code){
   if(code==='Equal'||code==='NumpadAdd')setZoom(1.48)
   else if(code==='Minus'||code==='NumpadSubtract')setZoom(.68)
   else if(code==='Digit0'){center();render()}
   else if(code==='KeyG')$('travel').click()
   else return false
   return true
 }
 function pad(name,pressed){
   if(!pressed)return false
   if(name==='lb'||name==='rb'){
     const options=list()
     choose(options[mod(options.indexOf(stop)+(name==='lb'?-1:1),options.length)],true,true)
     ui.select($('trace'));aCue()
   }else if(name==='y')$('travel').click()
   else if(name==='x')$('trace').click()
   else if(name==='rs')$('toJournal').click()
   else if(name==='select')r.returnWalk()
   else if(name==='rt'||name==='lt')setZoom(name==='rt'?1.45:.69)
   else return false
   return true
 }
 return {show,fit,key,pad}
}
