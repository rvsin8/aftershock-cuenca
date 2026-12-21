import {$,q,qa,keycap,mod,two,clamp,mix,icon,tool,flag,saveImage,credit,toast,transition} from './common.js'
import {keyName} from './preferences.js'
import {nearest,match,defaultFov,hours,total,districts,numberView} from './postcards.js'
import {movement} from './walker.js'

const looks=[
 ['Natural','Natural',''],
 ['Amber','Ámbar','sepia(.32) saturate(1.3) contrast(1.09)'],
 ['Lagoon','Laguna','hue-rotate(9deg) saturate(.88) contrast(1.15)'],
 ['Noir','Noir','grayscale(1) contrast(1.18)'],
 ['Faded','Antiguo','sepia(.67) contrast(.94)']
]
const fxString=(index,ev)=>('brightness('+Math.pow(2,ev/16).toFixed(3)+') '+looks[index][2]).trim()
const zoomDeg=(fov,delta)=>clamp(fov*Math.exp(delta),6,87)
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w\-]+/g,'-')
const actions=(id,label,key)=>'<button id="'+id+'" class="plain camLink">'+key+label+'</button>'
const cameraLook=(w,fov,sens)=>fov/Math.max(innerHeight,1)*Math.PI/180*sens*.01
const firstTimeLabel=v=>(v===0?'0':(v>0?'+':'')+(v/16).toFixed(1))+' EV'
function canvas(w,h){
   const out=document.createElement('canvas')
   out.width=w;out.height=h
   return out
}
function stamp(raw,filter,ev,s,l){
 const w=raw.width,h=raw.height,sf=Math.max(14,Math.min(w/65,h/45,35))
 const photo=canvas(w,h)
 const c=photo.getContext('2d')
 c.filter=fxString(filter,ev)
 c.drawImage(raw,0,0)
 c.filter='none'
 c.font=sf*.73+'px Barlow,sans-serif'
 c.fillStyle='#ffffffd9';c.textBaseline='bottom';c.textAlign='right'
 c.shadowColor='#041823';c.shadowBlur=3
 c.fillText('Aftershock   /   Cuenca, Ecuador     •     '+credit,w-sf*.96,h-sf*.68,w-sf*1.93)
 return photo
}
// The field book prints square photographs. Preserve a tight crop around
// the bird while the download retains the player's original composition.
function wildlifePrint(full,point,pose){
   const card=canvas(768,768)
   const c=card.getContext('2d')
   const extent=2*point.z*Math.tan(pose.fov*Math.PI/360)
   const span=Math.min(.45*full.height/extent,Math.min(full.width,full.height))
   const x=clamp(point.u*full.width-.5*span,0,full.width-span)
   const y=clamp(point.v*full.height-.5*span,0,full.height-span)
   c.imageSmoothingQuality='high'
   c.drawImage(full,x,y,span,span,0,0,card.width,card.height)
   for(const quality of [.91,.82,.72,.58]){
     const data=card.toDataURL('image/jpeg',quality)
     if(data.length<370000)return data
   }
   return thumbnail(card)
}
function thumbnail(full){
 const wide=full.width>=full.height
 const f=448/Math.max(full.width,full.height)
 const small=canvas(Math.max(1,Math.round(full.width*f)),Math.max(1,Math.round(full.height*f)))
 const ctx=small.getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(full,0,0,small.width,small.height)
 return small.toDataURL('image/jpeg',.86)
}
export function cameraMode(a,r){
 const {loc,ui,p}=a
 let preset=0,ev=0,fov=55,grid=false
 let trip=0,preview=null,active=false,busy=false,prior='',ceiling
 let current=null,pose=null
 const lang=()=>+(p.lang==='es')
 const root=$('camera')
 const flash=()=>{
   if(p.reduced)return
   $('flash').animate?.([{opacity:.76},{opacity:0}],{duration:260,easing:'ease-out'})
 }
 function apply(){
   if(!active||preview)return
   for(const el of qa('#scene,#localScene')){
      el.style.filter=ev===0&&preset===0?'':fxString(preset,ev)
   }
   $('ev').textContent=firstTimeLabel(ev)
   $('zoomMM').textContent=Math.round(12/Math.tan(fov*Math.PI/360))+' mm'
   $('gridLines').hidden=!grid
   $('camGrid').setAttribute('aria-pressed',String(grid))
   $('lookLabel').textContent=looks[preset][lang()]
   $('camTime').innerHTML=icon(hours[p.clock][2])
   $('camTime').title=hours[p.clock][lang()]
   $('camTime').setAttribute('aria-label',$('camTime').title)
 }
 function changeFilter(dir){preset=mod(preset+dir,looks.length);apply()}
 function exposure(dir){ev=clamp(ev+dir*2,-16,16);apply()}
 function zoom(amount){
    if(busy||preview)return
    fov=zoomDeg(fov,amount);apply()
 }
 function reset(){
    if(busy||preview)return
    const w=r.walker
    if(r.aerial){w.aimCity();fov=53;apply();return}
    const bird=r.survey.focus(w)
    if(bird){w.aim(bird.point,true);fov=bird.fov;apply();return}
    const s=nearest({...w,exterior:w.tile.exterior},r.trail.target,1.6)
    if(s){
      w.aim(s.target,true)
      fov=clamp(defaultFov(s)+Math.max(0,1.1-innerWidth/innerHeight)*25,12,83)
    }else fov=clamp(p.walkFov,25,72)
    apply()
 }
 function show(){
    const w=r.walker
    a.mode('camera')
    r.stopMove()
    active=true;preview=null;prior='';current=null
    const snapLabel=loc('Take photo','Sacar foto')
    const back=loc('Back','Volver')
    const cue=ui.pad?'A':keyName(p.keys.jump,lang())
    root.innerHTML='<div id="gridLines"></div><div id="frameTicks"><i></i><i></i><i></i><i></i></div>'+
     '<div id="flash"></div><div id="lensUI"><header class="cameraBar">'+
       actions('closeCam',back,icon('west'))+
       '<span class="caps camBrand">'+flag+'Cuenca &nbsp; / &nbsp; Ecuador</span>'+
       '<div class="camTools">'+tool('camTime','sun',loc('Change time','Cambiar hora'))+
        tool('camGrid','gridIcon',loc('Grid','Cuadrícula'))+
        tool('camReset','cross',loc('Focus on subject','Enfocar objeto'))+'</div></header>'+
      '<div class="meter" id="meter"><span></span><i></i><i></i><i></i><i></i></div>'+
      '<div id="camFocus"><strong></strong><span></span></div>'+
      '<footer class="cameraBar"><div class="camMeasures">'+
        '<div>'+tool('evDown','left',loc('Darker','Más oscuro'))+'<b id="ev"></b>'+tool('evUp','right',loc('Lighter','Más claro'))+'</div>'+
        '<div>'+tool('wider','zoomOut',loc('Zoom out','Alejar'))+'<b id="zoomMM"></b>'+tool('closer','zoomIn',loc('Zoom in','Acercar'))+'</div>'+
      '</div><button id="shutter" class="noHover" title="'+snapLabel+' ('+cue+')" aria-label="'+snapLabel+'"><span></span></button>'+
      '<div class="grade">'+tool('lookPrev','left',loc('Previous filter','Filtro anterior'))+
         '<button class="plain" id="lookLabel"></button>'+tool('lookMore','right',loc('Next filter','Filtro siguiente'))+
      '</div></footer></div>'+
      '<div id="busyShot" class="caps" hidden></div><div id="review" hidden></div>'
    $('closeCam').onclick=()=>r.returnWalk()
    $('camTime').onclick=()=>{r.light();if(r.survey.tracking)reset();else apply()}
    $('camGrid').onclick=()=>{grid=!grid;apply()}
    $('camReset').onclick=reset
    $('lookPrev').onclick=()=>changeFilter(-1)
    $('lookMore').onclick=$('lookLabel').onclick=()=>changeFilter(1)
    $('evDown').onclick=()=>exposure(-1)
    $('evUp').onclick=()=>exposure(1)
    $('wider').onclick=()=>zoom(.15)
    $('closer').onclick=()=>zoom(-.15)
    $('shutter').onclick=shoot
    fov=p.walkFov
    reset()
    pose=frame(0)
    if(!storageNote){
       toast(ui.touch?loc('Drag to frame. Pinch to zoom.','Arrastra para encuadrar y pellizca para acercar.'):
        ui.pad?loc('RS to aim    ·    Triggers to zoom    ·    A to shoot','RS para enfocar    ·    Gatillos para acercar    ·    A para la foto'):
        loc('Drag to aim    ·    Scroll to zoom    ·    '+cue+' to shoot','Arrastra para apuntar    ·    Rueda para acercar    ·    '+cue+' para la foto'),2750)
       storageNote=true
    }
 }
 let storageNote=false
 function adjustView(){
   qa('#localScene,#scene').forEach(el=>el.style.filter='')
 }
 function clearPreview(){
    if(preview?.full){preview.full.width=1;preview.full.height=1}
    preview=null
 }
 function exit(){
   active=false;trip++;busy=false
   adjustView()
   preview=null;pose=null
   root.replaceChildren()
 }
 function back(){
    if(busy)return
    if(preview)retake()
    else r.returnWalk()
 }
 function frame(dt){
    if(!active||busy||preview)return
    const w=r.walker
    const axis=ui.pad?ui.axis:{}
    const input=movement(a.keys,axis)
    const k=fov/68
    w.rotate(dt*1.45*input.pan*k*p.sensitivity/100,dt*1.2*input.look*k*p.sensitivity/100*(p.invert?-1:1))
    if(ui.pad&&Math.abs(axis.zoom)>.12)zoom(-axis.zoom*dt)
    pose=w.pose(p,innerWidth/innerHeight,dt,fov)
    current=r.aerial?null:match(pose,r.trail.target)
    if(!r.aerial){
      const bird=r.survey.frame(pose)
      if(bird&&(r.survey.tracking||!current?.inside||fov<20))current=bird
    }
    const key=current?.subject.id+'-'+current?.inside+'-'+current?.subject.bird+'-'+current?.zoom
    if(key!==prior){
      prior=key
      const line=$('camFocus')
      line.hidden=!current
      if(current){
        const s=current.subject
        q('strong',line).textContent=s.bird?loc('Hummingbird','Colibrí'):s.name
        const text=s.bird?(current.inside?loc('Bird in frame','Ave encuadrada'):current.zoom?loc('Zoom in','Acércate con el zoom'):loc('Center the bird','Centra el ave')):current.inside?r.book.get(s)?loc('Already in journal','Ya está en el diario'):loc('Postcard in frame','Postal encuadrada'):
           loc('Center the subject','Centra el motivo')
        q('span',line).textContent=text
      }
      $('meter').classList.toggle('inside',!!current?.inside)
      line.classList.toggle('inside',!!current?.inside)
    }
    return pose
 }
 async function shoot(){
    if(!pose||!active||busy||preview)return
    const shot=++trip
    const s=current?.inside?current.subject:undefined
    const point=current?.point
    const frozen={...pose}
    const look=preset,e=ev
    busy=true
    a.cue('shutter');flash()
    $('statusMsg').hidden=true
    $('lensUI').hidden=true
    $('gridLines').hidden=true
    $('busyShot').textContent=loc('Developing photo…','Revelando foto…')
    $('busyShot').hidden=false
    try{
      const raw=await a.photo(frozen)
      if(!active||shot!==trip)return
      const full=stamp(raw,look,e,s,p.lang)
      raw.width=raw.height=1
      const thumb=s?.bird?wildlifePrint(full,point,frozen):thumbnail(full)
      const result=s?(s.bird?r.survey:r.book).add(s,thumb,frozen.sky,look,fov):null
      preview={full,s,result,look,e}
      if(result?.fresh){
         a.cue(result.complete?'complete':'discover')
         if(p.haptics)ui.vibrate(.26,120)
      }
      review(thumb)
    }catch(err){
      console.warn('Photo unavailable',err.message)
      if(!active||shot!==trip)return
      toast(loc('The photo could not be saved. Try again.','No se pudo guardar la foto. Inténtalo otra vez.'))
      retake()
    }finally{
      if(active&&shot===trip){$('busyShot').hidden=true;busy=false}
    }
 }
 function review(thumb){
   const {s,result,full,look,e}=preview
   const t=result?.complete&&result.fresh?loc('Collection complete','Colección completa'):
      s?.bird?loc('Hummingbird','Colibrí'):result?.fresh?loc('New postcard','Nueva postal'):s?loc('Postcard updated','Postal actualizada'):loc('Photograph','Fotografía')
   const n=s?s.name:districts[r.walker.tile.area]
   const line=s?s.notes[lang()]:loc('Save this photo to your device or return to the viewfinder.','Guarda esta foto en tu dispositivo o vuelve al visor.')
   const sub=s?numberView(s.number)+'   /   '+total:'Cuenca'
   const journal=$('review')
   journal.innerHTML='<div class="proofImage"><div id="photoProof"></div>'+
     '<footer><b>'+n+'</b><span class="flag"></span></footer></div><div class="proofText">'+
     '<div class="caps">'+flag+t+'</div><h2>'+n+'</h2>'+
     '<p>'+line+'</p><span class="proofMeta">'+looks[look][lang()]+' &nbsp; / &nbsp; '+full.width+' × '+full.height+'</span>'+
     '<div class="proofButtons">'+
     '<button class="paint" id="finishPhoto">'+(result?.complete&&result.fresh?loc('Open journal','Ver diario'):loc('Continue','Continuar'))+icon('east')+'</button>'+
     '<button class="plain" id="downloadShot">'+icon('save')+loc('Save image','Guardar foto')+'</button>'+
     '<button class="plain" id="retake">'+icon('restart')+loc('Retake','Repetir')+'</button></div>'+
     (s?'<div class="stampCount">'+icon('book')+(s.bird?r.survey.count()+' / 3':r.book.count()+' / '+total)+'</div>':'')+
     '</div>'
   $('photoProof').appendChild(full)
   journal.hidden=false
   $('finishPhoto').onclick=()=>{
       if(s?.bird){
          if(r.trail.target===s.anchor)r.trail.mark(null)
          r.survey.assign()
          r.survey.show(result.fresh&&!result.complete?undefined:s.index)
          return
       }
       if(result?.fresh&&r.trail.target===s)r.trail.mark(null)
       if(result?.fresh&&result.complete)r.journal(s.number)
       else r.returnWalk(false,result?.fresh?s:null)
   }
   $('retake').onclick=retake
   $('downloadShot').onclick=()=>saveImage(full,'Cuenca-'+slug(n)+'-'+(new Date().toISOString().slice(0,19).replace(/[T:]/g,'-'))+'.jpg',.975)
   ui.select($('finishPhoto'))
   if(result?.saved===false)toast(loc('Postcard saved for this session. Local storage unavailable.','La postal se guardó para esta sesión. Almacenamiento local no disponible.'))
 }
 function retake(){
    clearPreview();prior=''
    $('review').hidden=true;$('review').replaceChildren()
    $('lensUI').hidden=false
    apply();ui.reset()
 }
 function key(code,k){
    if(busy)return true
    if(preview){
       if(code==='KeyS')$('downloadShot').click()
       else if(code==='KeyR')retake()
       else if(code==='Enter'||code==='Space')ui.menu('a')
       else if(code.startsWith('Arrow'))ui.menu(code.slice(5).toLowerCase())
       else if(k==='camera')r.returnWalk()
       return true
    }
    if(k==='camera')r.returnWalk()
    else if(k==='jump'||code==='Enter')shoot()
    else if(k==='grab'||code==='Digit0')reset()
    else if(k==='day')$('camTime').click()
    else if(code==='Equal'||code==='NumpadAdd')zoom(-.14)
    else if(code==='Minus'||code==='NumpadSubtract')zoom(.14)
    else if(code==='BracketLeft'||code==='BracketRight')changeFilter(code==='BracketLeft'?-1:1)
    else if(code==='KeyG')$('camGrid').click()
    else if(!code.startsWith('Arrow'))return true
    else return false
    return true
 }
 function pad(name,pressed){
    if(!pressed||busy)return true
    if(name==='b'){back();return true}
    if(preview){
      if(name==='x')$('downloadShot').click()
      else if(name==='y')retake()
      else ui.menu(name)
    }else if(name==='y')r.returnWalk()
    else if(name==='a')shoot()
    else if(name==='x')reset()
    else if(name==='rb'||name==='lb')changeFilter(name==='rb'?1:-1)
    else if(name==='up'||name==='down')exposure(name==='up'?1:-1)
    else if(name==='ls')$('camGrid').click()
    else if(name==='rs')$('camTime').click()
    return true
 }
 function rotate(dx,dy){
   if(!active||busy||preview)return
   const k=cameraLook(r.walker,fov,p.sensitivity)
   r.walker.rotate(dx*k,dy*k*(p.invert?-1:1))
 }
 return {show,frame,back,exit,zoom,key,pad,rotate,shoot,apply,get preview(){return preview},get busy(){return busy}}
}
