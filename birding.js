import {$,q,qa,tool,flag,icon,back,clamp,length2,two,mod,saveImage,credit,toast} from './common.js'
import {stops,districts,hours} from './postcards.js'
import {project} from './walker.js'
import {storage} from './preferences.js'
import {birdAt,birdSites} from './bird-path.js'

// The badge is drawn here so that a printed version can be rendered in
// the same colors and contours as the version in the live fieldbook.
const silhouette='M5 99 Q35 82 53 64 Q58 47 67 42 L64 30 L44 7 Q65 14 76 29 L86 40 L99 36 Q106 15 133 21 L152 28 L214 10 L154 33 Q145 40 139 45 Q137 64 118 75 L89 80 L62 88 L29 111 L32 102 L15 108 L20 101 Z'
const wing='M87 64 C60 61 23 49 6 5 Q20 15 44 19 Q92 29 100 54 Z'
export const birdMark='<svg class="birdMark" aria-hidden="true" viewBox="0 0 218 114"><path fill="currentColor" stroke="none" d="'+silhouette+'"/><path fill="currentColor" stroke="none" d="'+wing+'"/><circle cx="133" cy="29" r="3.5" stroke="none" fill="#0b242a"/></svg>'

const guide={
 roses:{
  district:'Plaza de las Flores',
  tip:['The bird hovers near the roses in the flower market.','Busca al colibrí entre las rosas del mercado de flores.'],
  note:['In the flower market, the long bill slips past the petals to reach nectar.','En el mercado de flores, el pico largo alcanza el néctar entre los pétalos.']
 },
 gardens:{
  district:'Parque Calderón',
  tip:['Look for fuchsias among the plants in the park.','Busca los aretes de reina en los jardines del parque.'],
  note:['In the park, a turn of the head is enough to make the violet ear patch flash.','Un giro de la cabeza basta para que destellen las plumas violetas junto al oído.']
 },
 courtyard:{
  district:'Seminario San Luis',
  tip:['Watch the flowers in the seminary courtyard.','Mira las flores del patio del seminario.'],
  note:['The long, narrow flowers in the courtyard are a natural fit for a hummingbird’s bill.','Las flores largas y estrechas del patio se ajustan al pico de un colibrí.']
 }
}
const siteList=birdSites.map((s,i)=>({
 ...s,...guide[s.id],bird:true,index:i,anchor:stops.find(a=>a.id===s.stop),name:guide[s.id].district,notes:guide[s.id].note
}))
function target(site,t,sky){
 const b=birdAt(site,t,sky)
 return [b.x,b.d,b.y]
}
function inReach(site,p){
 return !!site&&p.exterior!==false&&(length2(p,site.anchor)<(site.reach||2.1)||length2(p,site)<3.1)
}
export function birding(a,r){
 const {p,loc,ui}=a
 const lang=()=>+(p.lang==='es')
 const records={}
 const cache=storage.get('wildlife',{})
 for(const site of siteList){
   const rec=cache?.[site.id]
   if(typeof rec?.thumb==='string'&&rec.thumb.length<375000&&/^data:image\/jpeg;base64,/.test(rec.thumb)&&[0,1,2].includes(rec.sky))records[site.id]=rec
 }
 let tracking=null,page=false,index=0
 const count=()=>Object.keys(records).length
 const get=s=>records[s?.id]
 function add(s,thumb,sky,filter,fov){
   const fresh=!get(s)
   records[s.id]={thumb,sky,filter,fov:Math.round(fov)}
   return {fresh,complete:count()===siteList.length,saved:storage.put('wildlife',records)}
 }
 function reached(w){return inReach(tracking,w)}
 function assign(site=null){
   tracking=site
 }
 function focus(w,sky=p.clock){
    if(!inReach(tracking,w))return null
    const point=target(tracking,w.t,sky)
    const dist=Math.hypot(point[0]-w.x,point[1]-w.d,point[2]-w.ground-1.64+.65*w.crouch-w.jump)
    const ratio=Math.min(1,innerWidth/innerHeight)
    return {point,fov:clamp(2*Math.atan(.32/(ratio*dist))*180/Math.PI,6,55)}
 }
 function frame(pose){
    const site=inReach(tracking,pose)?tracking:siteList.find(s=>inReach(s,pose))
    if(!site)return null
    const point=project(pose,target(site,pose.t,pose.sky))
    const centered=point.z>.17&&Math.abs(point.u-.5)<.31&&Math.abs(point.v-.5)<.3
    const extent=2*Math.max(0,point.z)*Math.tan(pose.fov*Math.PI/360)*Math.min(1,pose.aspect)
    const large=extent<1.72&&point.dist<=7
    const inside=centered&&large
    if(!inside&&tracking!==site)return null
    return {subject:site,point,inside,zoom:centered&&!large}
 }
 function visit(direct){
   const site=siteList[index]
   page=false
   if(direct)r.travel(site.anchor,site)
   else r.mark(site.anchor,site)
 }
 function close(){page=false;r.journal()}
 function select(i,focus=false){
   index=mod(i,siteList.length)
   for(const b of qa('#birdCards button')){
      const selected=+b.dataset.site===index
      b.setAttribute('aria-pressed',String(selected))
      if(selected&&focus)ui.select(b)
   }
   const site=siteList[index]
   $('birdHint').textContent=(get(site)?site.note:site.tip)[lang()]
 }
 function show(pick){
   a.mode('journal')
   page=true
   const done=count(),complete=done===siteList.length
   const filled=siteList.findIndex(s=>!get(s))
   $('journal').innerHTML='<div class="shell migration"><header>'+
     back(loc('Journal','Diario'),'birdExit')+
     '<span class="location">'+flag+'Cuenca &nbsp; / &nbsp; Ecuador</span>'+
     (complete?'<button id="triptych" class="plain">'+icon('save')+loc('Save print','Guardar lámina')+'</button>':'<span class="caps">'+icon('photo')+done+' / '+siteList.length+'</span>')+
     '</header><div class="birdHead"><h2>'+loc('Hummingbirds','Colibríes')+'</h2><p>'+
     loc('Find a sparkling violetear at each stop. Frame the bird with your camera.','Encuentra una orejivioleta ventriazul en cada parada. Encuadra el ave con tu cámara.')+'</p></div>'+
     '<div id="birdCards">'+siteList.map((s,i)=>{
       const record=get(s)
       return '<button data-site="'+i+'"><figure class="stampPlate">'+
         (record?'<img alt="" src="'+record.thumb+'">':'<div class="blankPlate">'+birdMark+'</div>')+
         '<span class="plateNumber">'+two(i+1)+'</span>'+
         (record?'<span class="plateIcon">'+icon('check')+'</span>':'')+
         '</figure><span class="plateCaption"><b>'+s.district+'</b><small>'+
          (record?hours[record.sky][lang()]+' &nbsp; / &nbsp; '+record.fov+'°':loc('Find this view','Busca esta vista'))+
          '</small></span></button>'
     }).join('')+'</div>'+
     '<footer class="route-controls"><p id="birdHint"></p><div class="actions">'+
     '<button id="birdTrail" class="plain bordered">'+icon('pin')+loc('Set route','Trazar ruta')+'</button>'+
     '<button id="birdVisit" class="paint">'+icon('fast')+loc('Fast travel','Viajar')+'</button>'+
     '</div></footer></div>'
   $('birdExit').onclick=close
   $('birdTrail').onclick=()=>visit(false)
   $('birdVisit').onclick=()=>visit(true)
   if(complete)$('triptych').onclick=async()=>{
     try{saveImage(await print(records,p.lang),'Cuenca-Colibries.jpg',.97)}
     catch{toast(loc('Unable to prepare the print.','No se pudo preparar la lámina.'))}
   }
   for(const b of qa('#birdCards button')){
      b.onfocus=()=>select(+b.dataset.site)
      b.onclick=()=>select(+b.dataset.site)
   }
   select(pick??(filled>=0?filled:index),true)
   a.cue('page')
 }
 function key(code){
    if(code==='KeyG'){visit(true);return true}
    if(code==='KeyB'){close();return true}
    if(code==='PageUp'||code==='PageDown'){
      select(index+(code==='PageUp'?-1:1),true);return true
    }
    return false
 }
 function pad(name,on){
    if(!on)return false
    if(name==='lb'||name==='rb')select(index+(name==='lb'?-1:1),true)
    else if(name==='x')visit(false)
    else if(name==='y')visit(true)
    else if(name==='select')close()
    else return false
    return true
 }
 return {show,count,get,frame,focus,reached,add,assign,key,pad,close,leave(){page=false},get page(){return page},get tracking(){return tracking}}
}


async function print(records,lang){
 const es=lang==='es'
 const out=document.createElement('canvas')
 out.width=2560;out.height=1430
 const c=out.getContext('2d')
 const ink='#142e2d',red='#c65231',paper='#f4ecdc'
 const label=(text,x,y,size,color=ink,font='Strong',align='left',limit=2200)=>{
    c.fillStyle=color;c.font=size+'px '+font;c.textAlign=align
    c.fillText(text,x,y,limit)
 }
 const stroke=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 stroke(0,0,out.width,out.height,paper)
 stroke(100,95,2360,5,ink)
 stroke(100,95,250,5,red)
 label('CUENCA      /      ECUADOR',100,170,41,red)
 label('COLIBRI CORUSCANS',2460,170,41,ink,'Strong','right')
 label(es?'COLIBRÍES DE CUENCA':'HUMMINGBIRDS OF CUENCA',90,353,175,ink,'Impacta','left',1930)
 c.save();c.translate(2147,221);c.scale(1.4,1.4);c.fillStyle=red
 c.fill(new Path2D(silhouette));c.fill(new Path2D(wing));c.restore()
 for(const [i,site] of siteList.entries()){
    const x=100+i*800,y=445,w=760
    const image=new Image()
    const record=records[site.id]
    image.src=record.thumb;await image.decode()
    const factor=w/Math.min(image.width,image.height)
    c.save();c.beginPath();c.rect(x,y,w,w);c.clip()
    c.drawImage(image,x+(w-image.width*factor)/2,y+(w-image.height*factor)/2,image.width*factor,image.height*factor)
    c.restore()
    label(two(i+1),x,y-12,34,red)
    label(hours[record.sky][+es].toUpperCase(),x+w,y-12,28,ink,'Strong','right')
    label(site.district,x,y+w+57,45,ink,'Barlow','left',w)
 }
 stroke(100,1291,2360,2,'#b8a894')
 label('AFTERSHOCK     /     CUENCA',100,1347,35,ink,'Impacta')
 label(credit,2460,1347,25,ink,'Barlow','right')
 return out
}

