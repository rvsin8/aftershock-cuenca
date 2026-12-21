import {$,qa,icon,back,mod,two,flag,toast,saveImage,length2} from './common.js'
import {storage} from './preferences.js'
import {artisans} from './postcards.js'
import {emblem,atlasPrint} from './impressions.js'
import previews from './bake/streets.js'

const lessons=[
 ['Look for a brass hummingbird in the iron scrolls on Padre Aguirre.','Busca un colibrí de latón entre las volutas de hierro de Padre Aguirre.',
 'The brass bird sits in a tangle of dark iron. The smith repeats the curve of its wing in the twists of the grille.',
 'Un colibrí de latón entre el hierro oscuro. La curva de sus alas se repite en las volutas de la reja.'],
 ['Stand just west of the big red letters on the square.','Ubícate al oeste de las letras rojas de la plaza.',
 'Seen from the side, the letters fold into a single red ribbon. Step back to read the name of the city.',
 'De perfil, las letras forman una cinta roja. Aléjate un poco para leer el nombre de la ciudad.'],
 ['Find the shallow steps that circle the water jets.','Busca los escalones bajos que rodean los chorros de agua.',
 'Look down at the concentric rings. Three shallow steps lead from the paving to the bed of the fountain.',
 'Mira los anillos concéntricos. Tres escalones bajos descienden desde el adoquín hasta el fondo de la pileta.'],
 ['Find the glazed pottery in the west row of market stalls.','Busca la cerámica esmaltada en los puestos del lado oeste.',
 'Follow the cobalt pattern around the rim. As the pot curves inward, the painted shapes get smaller.',
 'Sigue el dibujo de cobalto alrededor del borde. Las formas pintadas se hacen más pequeñas cerca del cuello.'],
 ['Look up from the stalls towards the timber balconies.','Desde los puestos, alza la vista hacia los balcones de madera.',
 'The upper floor reaches out over the pavement. The shaded passage below gives shoppers a dry place to stop when it rains.',
 'La planta alta se proyecta sobre la acera. El portal cubierto da a los visitantes un lugar donde resguardarse de la lluvia.'],
 ['Face the clock tower across Presidente Córdova.','Busca la torre del reloj al otro lado de Presidente Córdova.',
 'The tower narrows above the paired bell openings. The clock sits just below a small lantern crowned with a cross.',
 'La torre se estrecha sobre los vanos gemelos del campanario. Sobre el reloj se alza una pequeña linterna coronada por una cruz.']
]
export const sealIcon='<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M8 11C5 6 9 3 14 3s9 3 6 8l-2 4 5 2v4H5v-4l5-2zM5 25h18"/></svg>'
const key='francisco.trail'
export function stampBook(a,r){
 const {p,loc,ui}=a
 const saved=storage.get(key,[])
 const seen=new Set(artisans.filter(s=>Array.isArray(saved)&&saved.includes(s.id)).map(s=>s.id))
 let page=false,index=0,arrived=false
 const get=s=>seen.has(s.id)
 const count=()=>seen.size
 const es=()=>p.lang==='es'
 const next=(from=0)=>{for(let i=0;i<artisans.length;i++){
    const s=artisans[mod(i+from,artisans.length)]
    if(!get(s))return s
 }}
 function collect(s){
    const w=r.walker
    if(!w||r.aerial||!artisans.includes(s)||!w.tile.exterior||length2(w,s)>s.radius+.01)return false
    const fresh=!get(s)
    let held=true
    if(fresh){seen.add(s.id);held=storage.put(key,[...seen])}
    if(s===r.trail.target)r.trail.mark(null)
    show(s.imprint,true,fresh)
    if(!held)toast(loc('The stamp is saved for this session.','El sello se guardó para esta sesión.'))
    return true
 }
 function close(){page=false;if(arrived)r.returnWalk();else r.journal()}
 function leave(){page=false}
 function select(i,focus=false,fresh=false){
   index=mod(i,artisans.length)
   const s=artisans[index],done=get(s)
   const list=qa('#seals button')
   for(const [n,b] of list.entries())b.setAttribute('aria-pressed',String(n===index))
   if(focus)ui.select(list[index])
   $('sealPhoto').src=previews[s.index]
   $('sealName').textContent=s.name
   $('sealPhoto').alt=s.name
   $('sealStory').textContent=lessons[index][(done?2:0)+(+es())]
   $('sealState').innerHTML=icon(done?'check':'pin')+(fresh?loc('Stamp collected','Sello conseguido'):done?loc('Collected','Conseguido'):loc('Find this stamp','Busca el sello'))
   $('sealState').classList.toggle('hasSeal',done)
   const btn=$('sealWalk'),target=next(index+1)
   const here=r.walker&&!r.aerial&&length2(s,r.walker)<=s.radius
   if(done&&target){
     btn.onclick=()=>r.guideTo(target)
     btn.innerHTML=icon('walk')+loc('Walk to next','Ir al siguiente')
   }else if(here&&!done){
     btn.innerHTML=sealIcon+loc('Collect','Recoger')
     btn.onclick=()=>collect(s)
   }else if(!target){
     btn.innerHTML=icon('save')+loc('Save print','Guardar lámina')
     btn.onclick=()=>{saveImage(atlasPrint(es()),'Cuenca-San-Francisco.jpg',.98);a.cue('page')}
   }else{
     btn.innerHTML=icon('walk')+loc('Walk there','Ir a pie')
     btn.onclick=()=>r.guideTo(s)
   }
   $('sealMap').onclick=()=>{leave();r.atlas(s)}
   $('sealVisit').onclick=()=>{leave();r.travel(s)}
   const b=$('sealMark')
   b.hidden=!done
   if(done){
     const c=b.getContext('2d')
     c.clearRect(0,0,520,520)
     emblem(c,index,260,260,265,es())
     if(fresh&&!p.reduced)b.animate([
       {transform:'rotate(-21deg) scale(2.1)',opacity:0},
       {transform:'rotate(-13deg) scale(.92)',opacity:1,offset:.62},
       {transform:'rotate(-12deg) scale(1)',opacity:1}
     ],{duration:405,easing:'cubic-bezier(.13,.48,.4,1)'})
   }
 }
 function show(n,immediate=false,fresh=false){
   r.survey.leave();arrived=immediate
   a.mode('journal');page=true
   const done=count(),complete=done===artisans.length
   $('journal').innerHTML='<div class="shell imprintShell">'+
    '<header>'+back(immediate?loc('Back','Volver'):loc('Journal','Diario'),'sealExit')+
    '<span class="location">'+flag+'Cuenca &nbsp; / &nbsp; Ecuador</span>'+
    '<span class="caps">'+sealIcon+done+' / '+artisans.length+'</span></header>'+
    '<div class="stampHeader"><h2>San Francisco</h2><p>'+
    (complete?loc('All six stamps collected. Save your illustrated print.','Ya reuniste los seis sellos. Guarda tu lámina ilustrada.'):
     loc('Explore the square. Collect each stamp on site to unlock a print.','Explora la plaza. Recoge los sellos en cada lugar para desbloquear una lámina.'))+'</p></div>'+
    '<div class="pressAlbum"><div id="seals">'+artisans.map((s,i)=>
       '<button data-stamp="'+i+'" class="sealTile'+(get(s)?' found':'')+'" aria-label="'+s.name+'">'+
       '<canvas width="370" height="370"></canvas><span>'+two(i+1)+'</span>'+(get(s)?icon('check'):'')+'</button>').join('')+
     '</div><article class="stampProfile"><div class="stampFrame"><img id="sealPhoto"><canvas id="sealMark" width="520" height="520" hidden></canvas></div>'+
     '<div class="stampCaption"><span id="sealState" class="caps"></span><h3 id="sealName"></h3><p id="sealStory"></p></div></article></div>'+
     '<footer class="route-controls"><button class="plain" id="sealMap">'+icon('pin')+loc('Map','Mapa')+'</button><div class="actions">'+
     '<button class="plain bordered" id="sealVisit">'+icon('fast')+loc('Fast travel','Viajar')+'</button><button class="paint" id="sealWalk"></button></div></footer></div>'
   $('sealExit').onclick=close
   const initial=n??next()?.imprint??index
   for(const [i,b] of qa('#seals button').entries()){
      const c=b.querySelector('canvas').getContext('2d')
      emblem(c,i,185,185,184,es(),!get(artisans[i]))
      b.onclick=()=>{select(i);a.cue('pin')}
      b.onfocus=()=>{if(page&&i!==index)select(i)}
   }
   a.cue(fresh?'pin':'page')
   select(initial,true,fresh)
 }
 function key(code){
   if(code==='PageUp'||code==='PageDown')select(index+(code==='PageUp'?-1:1),true)
   else if(code==='KeyG')$('sealWalk').click()
   else if(code==='KeyV')$('sealVisit').click()
   else return false
   return true
 }
 function pad(name,on){
   if(!on)return false
   if(name==='lb'||name==='rb')select(index+(name==='lb'?-1:1),true)
   else if(name==='y')$('sealVisit').click()
   else if(name==='x')$('sealMap').click()
   else if(name==='ls')$('sealWalk').click()
   else return false
   return true
 }
 return {get,count,collect,next,select,show,key,pad,leave,close,get page(){return page}}
}
