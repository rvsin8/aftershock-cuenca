import {$,q,qa,clamp,icon,back,flag,keycap,two,relativeTime,mod} from './common.js'
import {titles,levels,difficulties,courses,goalTime,feedbackText,bestRun} from './race.js'
import {getRecord,keyName,padNames} from './preferences.js'
import naveRain from './art/lluvia-nave.webp'
import roofRain from './art/lluvia-cupulas.webp'
import lineRain from './art/lluvia-linea.webp'
import cathedral from './art/cathedral.webp'
import cable from './art/cable.webp'
import domes from './art/domes.webp'
import {messages} from './language.js'
import {routePlot} from './map-art.js'
import {profileMarkup} from './route-profile.js'

const images=[cathedral,domes,cable],night=[naveRain,roofRain,lineRain]
const span=(a,b='')=>'<span class="'+b+'">'+a+'</span>'
const block=(a,b)=>'<div class="'+a+'">'+b+'</div>'
const txt=(id,label,more='')=>'<button id="'+id+'" '+more+'>'+label+'</button>'
const line=(x,y)=>'<b>'+x+'</b>'+y
const g=(n)=>Number(n.toFixed(1))
const mark=(name,text)=>'<span class="mini">'+icon(name)+text+'</span>'

export function challenges(a){
 const {p,ui,loc}=a
 const name=(route)=>titles[route][+(p.lang==='es')]
 const lvl=()=>levels[p.pace][+(p.lang==='es')]
 const watch=()=>a.start(bestRun(p.route,p.pace)?{replay:true}:{demo:true})
 const pick=n=>{
   p.route=n
   a.save()
   const c=courses[n],get=getRecord(n,p.pace)
   qa('#paths button').forEach((el,i)=>{
     el.setAttribute('aria-pressed',String(n===i))
     el.classList.toggle('selected',n===i)
     q('.r-tick',el).innerHTML=n===i?icon('check'):''
   })
   const tip=n===2?
     loc('Catch two ziplines over the flower market and race down Mariscal Sucre.','Cruza el mercado de flores en dos tirolesas y corre por la Mariscal Sucre.'):n===0?
     loc('Leave Catedral Nueva and cross Parque Calderón as the ground gives way.','Sal de la Catedral Nueva y cruza el parque Calderón mientras el suelo se agrieta.'):
     loc('Cross the seminary rooftops and descend through the scaffolding to the park.','Cruza los tejados del seminario y baja por los andamios hasta el parque.')
   $('routeStory').textContent=tip
   $('routeProfile').innerHTML=profileMarkup(c,p.lang)+span(loc('Game height','Altura del juego'),'route-profile-caption')
   $('routeRecord').innerHTML=icon('time')+span(loc('Best','Récord'))+line(get.best?relativeTime(get.best,p.lang)+' s':'—','')
   $('personalGoal').innerHTML=icon('medal')+span(loc('Gold','Oro'))+line(goalTime(n,p.pace)+' s','')
   $('watch').innerHTML=icon('playIcon')+(bestRun(n,p.pace,get)?loc('Watch best','Ver récord'):loc('Watch','Ver'))
   $('levelName').textContent=lvl()
   $('difficultyTip').textContent=({
     guided:loc('Slower approaches and automatic grabs.','Más tiempo para reaccionar y agarre automático.'),
     standard:loc('Timed prompts and checkpoint retries.','Avisos de acción y reintentos desde los controles.'),
     expert:loc('No action prompts. A fall ends the run.','Sin avisos. Una caída termina la carrera.')
   })[p.pace]
 }
 function level(step=1){
   p.pace=difficulties[mod(difficulties.indexOf(p.pace)+step,3)]
   a.save();pick(p.route)
 }
 function chooseRoute(){
   a.mode('missions')
   const panel=$('missions')
   panel.innerHTML='<div class="shell chapterpage">'+
    '<header>'+back(loc('Back','Volver'))+span(flag+'Cuenca &nbsp; / &nbsp; Ecuador','location')+
    txt('howto',icon('dpad')+loc('Controls','Controles'),'class="plain help"')+'</header>'+
    block('chapterhead','<h2>'+loc('Choose a route','Elige una ruta')+'</h2>'+
     block('scorehead','<div id="routeRecord"></div><div id="personalGoal"></div>'))+
    '<div id="paths">'+courses.map((course,i)=>{
       return '<button class="route-card" data-route="'+i+'">'+
         '<img alt="" src="'+(p.storm?night:images)[i]+'">'+
         span('0'+(i+1),'routeNumber')+
         span('','r-tick')+
         span(span(name(i),'routeTitle')+span(
         course.length+' M '+'<i></i>'+course.hurdles.length+' '+loc('obstacles','obstáculos')+'<i></i>'+course.zones.length+' '+loc('sections','tramos'),'r-details'),'r-cap')+'</button>'
    }).join('')+'</div>'+
    '<div class="route-story"><p id="routeStory"></p><div id="routeProfile" class="route-profile"></div><button id="practice" class="plain">'+icon('mapIcon')+loc('Map & practice','Mapa y práctica')+'</button></div>'+
    block('route-controls',
      block('level-controls','<div class="level-setting"><label id="levelLabel">'+loc('Difficulty','Dificultad')+'</label>'+
      '<div id="levelChoice">'+txt('levelBack',icon('left'),'aria-label="'+loc('Easier','Menor dificultad')+'"')+
      txt('levelName','','aria-labelledby="levelLabel levelName" data-cycle')+txt('levelNext',icon('right'),'aria-label="'+loc('Harder','Mayor dificultad')+'"')+
      '</div></div><p id="difficultyTip"></p>')+
      block('actions',txt('watch',icon('playIcon')+loc('Watch','Ver'),'class="plain bordered"')+
      txt('start',loc('Start escape','Escapar')+icon('east'),'class="paint"')))+
    '</div>'
   $('goBack').onclick=()=>a.home()
   $('start').onclick=()=>a.start({})
   $('watch').onclick=watch
   $('howto').onclick=()=>a.guide('missions')
   $('practice').onclick=()=>mapScreen(false)
   $('levelBack').onclick=()=>level(-1)
   $('levelNext').onclick=$('levelName').onclick=()=>level()
   $('levelName').addEventListener('cycle',e=>level(e.detail))
   for(const [i,el] of qa('#paths button').entries()){
     el.onclick=()=>{pick(i);if(ui.pad)ui.select($('start'))}
     el.onfocus=()=>{if(document.body.classList.contains('navigating'))pick(i)}
   }
   pick(p.route)
   ui.select($('start'))
 }
 function key(k){
   const routeKeys={Digit1:0,Digit2:1,Digit3:2}
   if(Object.hasOwn(routeKeys,k)){pick(routeKeys[k]);ui.select($('start'));return true}
   if(k==='KeyG'){mapScreen(false);return true}
   if(k==='KeyT'){watch();return true}
   if(k==='KeyH'){a.guide('missions');return true}
   if((k==='ArrowLeft'||k==='ArrowRight')&&(!document.activeElement?.closest('.route-controls')||document.activeElement.id==='start')){
     pick(mod(p.route+(k==='ArrowLeft'?-1:1),courses.length))
     ui.select($('start'))
     return true
   }
   return false
 }
 let inSession=false
 function mapScreen(fromRace,fromStage=0){
   inSession=fromRace
   const r=fromRace?a.race():null
   const n=r?.route??p.route,c=courses[n]
   const m=r?.m
   let stage=m?.section??fromStage
   a.mode('routePage')
   const tab=$('routePage')
   tab.innerHTML='<div class="shell planPage"><header>'+back(loc('Back','Volver'),'closePlan')+
      span(flag+'Cuenca &nbsp; / &nbsp; Ecuador','location')+
      span('<span id="stationCount"></span><i></i>'+c.length+' m','caps planProgress')+'</header>'+
      '<h2>'+name(n)+'</h2>'+
      block('plan-body','<div class="chart"><canvas id="routeChart"></canvas></div>'+
      block('stations',span(fromRace?loc('Your route','Tu ruta'):loc('Practice from','Practica desde'),'caps')+
       '<div id="stationList" class="scroll">'+
        c.zones.map((z,j)=>'<button data-stage="'+j+'">'+span(two(j+1))+messages(p.lang)(z)+'<b>'+Math.round(c.checkpoints[j])+' m</b></button>').join('')+
       '</div>'))+
      block('route-controls','<p id="stageBrief">'+ (fromRace?
         (Math.floor(m.d)+' / '+c.length+' m  ·  '+relativeTime(m.elapsed,p.lang)+' s'):
         loc('Practice runs don’t count toward your best.','La práctica no cuenta para el récord.'))+'</p>'+
         block('actions',(fromRace?'':txt('previewStage',icon('playIcon')+loc('Watch section','Ver tramo'),'class="plain bordered"'))+
         txt('launchStage',(fromRace?loc('Back','Volver'):loc('Start practice','Practicar'))+icon('east'),'class="paint"')))+
      '</div>'
   const close=()=>fromRace?a.backOverlay():chooseRoute()
   $('closePlan').onclick=close
   const list=qa('#stationList button')
   const select=i=>{
     stage=i
     $('stationCount').textContent=loc('Section ','Tramo ')+two(i+1)+' / '+two(c.zones.length)
     for(const [j,b] of list.entries()){
       b.classList.toggle('selected',j===stage)
       b.setAttribute('aria-pressed',String(j===stage))
     }
     const canvas=$('routeChart')
     const proj=routePlot(canvas,c,n,stage,m?.d,p.lang)
     canvas.setAttribute('aria-hidden','true')
     canvas.onclick=event=>{
        const r=canvas.getBoundingClientRect()
        // The canvas uses object-fit contain. Exclude any letterboxing
        // before projecting the touch back to local metre coordinates.
        const k=Math.min(r.width/proj.w,r.height/proj.h)
        const [x,d]=proj.from(proj.w/2+(event.clientX-r.left-r.width/2)/k,proj.h/2+(event.clientY-r.top-r.height/2)/k)
        let near=Infinity,pick=-1
        const test=(s,j)=>{
           const pt=c.path(s),delta=Math.hypot(pt.x-x,pt.d-d)
           if(delta<near){pick=j;near=delta}
        }
        c.checkpoints.forEach(test)
        if(near>Math.min(7,48/proj.scale)){
           for(let i=0;i<c.length;i+=1.5)test(i,c.checkpoints.filter(t=>t<=i).length-1)
        }
        if(near<11&&pick>=0){
          select(pick);a.cue('pin')
          list[pick].scrollIntoView({block:'nearest',behavior:'instant'})
        }
     }
     if(!fromRace){
       const start=c.checkpoints[stage],end=c.checkpoints[stage+1]??c.length
       const names={jump:loc('Jump','Salto'),gap:loc('Gap','Vacío'),swing:loc('Swing','Balanceo'),
         climb:loc('Climb','Trepar'),left:loc('Left','Izquierda'),right:loc('Right','Derecha'),
         slide:loc('Slide','Deslizarse'),zip:loc('Zipline','Tirolesa')}
       const cues=c.hurdles.filter(([d])=>d>=start&&d<end)
       $('stageBrief').innerHTML=span(Math.round(end-start)+' m','metres')+
         cues.map(([d,action])=>'<strong><b>›</b>'+names[action]+'</strong>').join('')
     }
   }
   for(const [i,button] of list.entries()){
     button.onclick=()=>{select(i);if(ui.pad)ui.select($('launchStage'))}
     button.onfocus=()=>select(i)
   }
   if(!fromRace)$('previewStage').onclick=()=>a.start({practice:stage,demo:true})
   $('launchStage').onclick=fromRace?close:()=>a.start({practice:stage})
   select(stage)
   list[stage]?.scrollIntoView({block:'nearest',behavior:'instant'})
   ui.select($('launchStage'))
 }
 function results(paused){
   const race=a.race()
   const walking=!race
   const {m,route,pace,summary,course,earlier,splits,demo,practice,failures}=race||{}
   const win=m?.status==='win',miss=m?.status==='fail'
   const t=messages(p.lang)
   const hide=(id,on)=>{$(id).hidden=on}
   const status=m?.status
   $('overlay').dataset.result=paused?'pause':win?'win':'fail'
   $('eyebrow').innerHTML=flag+(walking?loc('Explore Cuenca','Explorar Cuenca'):name(route))+
     (walking?'':' <b>/</b> '+(race.replay?loc('Personal best','Récord personal'):demo?loc('Replay','Recorrido'):practice>=0?loc('Practice','Práctica'):levels[pace][+(p.lang==='es')]))
   $('title').textContent=paused?t('PAUSED'):win?t('ESCAPED'):t(
     m.reason==='swing'||m.reason==='hang'||m.reason==='grip'?'LOST GRIP':
     ['gap','jump','takeoff'].includes(m.reason)?'MISSED JUMP':'PATH BLOCKED')
   if(paused){
     $('message').textContent=walking?a.walkLabel():t(course.zones[m.section])+'  /  '+Math.max(0,Math.ceil(course.length-m.d))+' '+t('m to the safe zone.')
   }else if(win){
     const elapsed=clockSec(m.elapsed,p.lang)
     $('message').textContent=(practice>=0?loc('Practice complete','Práctica terminada'):demo?t('Demo complete'):t('Mission complete'))+'   /   '+(course.length-Math.round(course.checkpoints[practice]||0))+' m   /   '+elapsed
   }else if(miss){
     const key=ui.pad?padNames.jump:keyName(p.keys.jump,p.lang==='es')
     let note=t(feedbackText[m.reason]??feedbackText[course.hurdles[m.next]?.[1]]??'Jump')
     if(m.reason==='hang')note=ui.touch?t('Tap Jump after grabbing to pull yourself up.'):loc('Press '+key+' again to pull up.','Pulsa '+key+' otra vez para subir.')
     if(m.guided&&m.reason==='takeoff')note=loc('Jump from the stripes. Your hands will catch the edge.','Salta desde las franjas para agarrarte al borde.')
     if(pace==='expert'&&['jump','slide'].includes(m.reason))note=loc('Time your next move from the striped edge.','Haz el movimiento al llegar a las franjas.')
     $('message').textContent=note
   }
   const ribbon=$('ribbon'),list=$('splits')
   ribbon.replaceChildren();list.replaceChildren()
   if(win&&summary){
     if(summary.pb)ribbon.innerHTML+=mark('medal',t('Personal best'))
     if(!failures)ribbon.innerHTML+=mark('check',loc('No falls','Sin caídas'))
     if(m.elapsed<=goalTime(route,pace))ribbon.innerHTML+=mark('star',loc('Gold time','Tiempo de oro'))
     if(!ribbon.childNodes.length)ribbon.innerHTML+=mark('restart',failures+' '+loc('retries','reintentos'))
   }
   if(win&&practice<0){
      list.innerHTML='<header>'+span(loc('Section','Tramo'))+span(loc('Split','Tiempo'))+span(loc('vs best','Diferencia'))+'</header>'+
       course.zones.map((z,i)=>{
         const total=splits[i+1]
         const delta=earlier.splits?.[i+1]?total-earlier.splits[i+1]:null
         return '<div>'+span(two(i+1)+'　'+t(z))+span(relativeTime(total,p.lang))+
           span(demo||delta===null?'—':(delta>0?'+':'')+relativeTime(delta,p.lang),delta<0?'ahead':delta>0?'behind':'')+'</div>'
       }).join('')+
       '<footer>'+span(icon('time')+' '+loc('Finish','Meta'))+span(clockSec(m.elapsed,p.lang))+'</footer>'
   }
   const replayable=win&&summary&&bestRun(route,pace,summary.record)
   hide('again',walking||win&&!replayable||miss&&(!m.section||pace==='expert'))
   q('#again span').textContent=replayable?loc('Watch best','Ver récord'):t('Restart')
   q('#again svg use').setAttribute('href',replayable?'#time':'#restart')
   hide('another',walking||!win||demo||practice>=0)
   hide('adjust',!paused&&!miss)
   hide('routeMap',walking||win)
   if(!walking)q('#another span').textContent=name(mod(route+1,courses.length))
   q('#resume span').textContent=paused?t('Resume'):win?t(demo?'Play escape':'Run again'):pace==='expert'&&practice<0?t('Try again'):t('Retry checkpoint')
   $('resume').onclick=a.resume
   $('again').onclick=replayable?()=>a.start({replay:true}):a.restart
   $('another').onclick=()=>{p.route=mod(route+1,courses.length);a.save();chooseRoute()}
   $('adjust').onclick=()=>a.settings('overlay')
   $('routeMap').onclick=()=>mapScreen(true)
   $('quit').onclick=()=>a.home()
   ui.select($('resume'))
 }
 return {chooseRoute,key,watch,mapScreen,level,pick,results,closeMap(){if(inSession)a.backOverlay();else chooseRoute()}}
}
function clockSec(s,lang){return relativeTime(s,lang)+' s'}
