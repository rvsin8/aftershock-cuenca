import {opening} from './storm/opening.js'
import {bindMenu,messages} from './language.js'
import {$,q,qa,icon,keycap,tick,clamp,toast,flag,transition} from './common.js'
import {mark,swatch} from './brand.js'
import {display} from './display.js'
import {qualityController} from './performance.js'
import {gameSound} from './audio.js'
import {gallery} from './gallery.js'
import {load,persist,keyName} from './preferences.js'
import {heldKeys,navigatorUI} from './controls.js'
import {Race,titles,courses} from './race.js'
import {hud} from './hud.js'
import {challenges} from './screens.js'
import {configuration} from './settings.js'
import {exploration} from './roam.js'

const p=load()
const loc=(en,es)=>p.lang==='es'?es:en
const updateMenu=bindMenu($('game'))
const c=$('hud').getContext('2d')
const keys=Object.create(null)
const panels=['home','overlay','missions','guide','settingsPage','routePage','streets','atlas','journal','camera','look','boot']
const aliases={walk:'streets',gallery:'look'}
let view='',race=null,paused=false,controlTop=1,progress=0,session=0,loaded,failMessage,walkSession=false
let held,lookout,ui,roam,tour,config,routes,d,perf,fx
let menuChoice='play',frozenView=null
let safe={}
const getMode=()=>view
const a={
 p,loc,getMode,mode,save,home,pause,resume,restart,backOverlay,action,
 start,photo,keys,race:()=>race,guide:(...args)=>config.guide(...args),
 settings:from=>config.settings(from),cue:name=>fx.cue(name),
 walkLabel:()=>roam.label(),missions:()=>routes.chooseRoute(),
 repaint:()=>perf.reset(view),gallery:i=>openGallery(i)
}
const live=()=>view==='walk'||view==='play'
const stopped=()=>['fail','win'].includes(race?.m.status)
function focusRoot(){
  if($('contactSheet').open)return $('contactSheet')
  if(view==='home')return $('game')
  return $(aliases[view]||view)||$('game')
}
function save(key){
  persist(p)
  if(key==='storm'||key==='reset')document.body.dataset.weather=p.storm?'storm':'clear'
  if(key==='lang'||key==='reset')language()
  if(['storm','reset','muted','music','effects'].includes(key)){
    fx.apply();icons()
    tour?.mute?.()
    const b=$('opt-muted')
    if(b&&key==='muted')q('b',b).textContent=p.muted?loc('On','Sí'):loc('Off','No')
  }
  if(['reset','reduced','contrast'].includes(key)){
    document.body.dataset.motion=p.reduced?'low':'full'
    document.body.classList.toggle('highContrast',p.contrast)
  }
  if(['scale','quality','limit','reset','frameTime'].includes(key))perf?.reset(view)
}
function icons(){
  const t=messages(p.lang)
  function label(id,icon,str){
    const b=$(id)
    q('use',b).setAttribute('href','#'+icon)
    b.title=t(str);b.setAttribute('aria-label',b.title)
  }
  label('volume',p.muted?'mute':'speaker',p.muted?'Unmute audio (M)':'Mute audio (M)')
  label('screen',document.fullscreenElement?'contract':'expand',document.fullscreenElement?'Exit fullscreen (F)':'Enter fullscreen (F)')
}
function language(){
  const es=p.lang==='es'
  document.documentElement.lang=es?'es-EC':'en'
  updateMenu(p.lang)
  lookout?.help()
  const btn=$('language')
  q('span',btn).textContent=es?'ES':'EN'
  btn.title=es?'Switch to English':'Cambiar a español'
  btn.setAttribute('aria-label',btn.title)
  icons()
  if(view==='overlay')routes.results(paused)
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})
 else document.documentElement.requestFullscreen?.().catch(()=>toast(loc('Fullscreen is unavailable.','Pantalla completa no disponible.')))
}
function toggleMute(){
  p.muted=!p.muted;save('muted')
  if(view!=='home'&&view!=='settingsPage')toast(p.muted?loc('Sound off','Sonido desactivado'):loc('Sound on','Sonido activado'),1300)
}
function measure(){
 const el=$('touch')
 controlTop=el.hidden?1:el.getBoundingClientRect().top/Math.max(1,innerHeight)
}
function clearKeys(){
  for(const k in keys)delete keys[k]
  for(const button of qa('#touch button'))button.classList.remove('down')
}
// Only steering carries over. A held jump, grab or slide needs a new press.
function holdKeys(){
  for(const code of held){
    const name=direction[code]||actionCode(code)
    if(['run','left','right'].includes(name))keys[name]=true
  }
}
function touch(){
  const m=race?.m
  $('pauseBtn').hidden=view!=='play'||stopped()
  $('skip').hidden=view!=='play'||m?.status!=='intro'
  const tryNow=$('tryStage')
  tryNow.hidden=view!=='play'||!race?.preview
  if(!tryNow.hidden)tryNow.innerHTML=(ui.touch?'':keycap(ui.pad?'A':'↵',ui.pad))+loc('Try now','Practicar')
  $('touch').hidden=view!=='play'||!ui.touch||race?.demo||m?.status==='intro'||stopped()
  measure()
}
function device(kind){
  if(kind==='pad')fx.unlock()
  if(view==='home'&&kind==='pad')ui.select(q('#menu .chosen')||$('play'))
  touch()
  if(walkSession)roam?.device()
}
function mode(next){
  frozenView=null
  if(view==='walk'||view==='camera')roam?.unfocus(next)
  ui.reset();clearKeys()
  view=next
  if(next==='play')holdKeys()
  lookout?.change(next)
  document.body.dataset.mode=view
  const panel=aliases[view]||view
  for(const id of panels)$(id).hidden=id!==panel
  $('utilities').hidden=next!=='home'
  $('hud').hidden=next!=='play'
  $('statusMsg').hidden=true
  touch()
  perf.reset(next)
  fx.scene(next==='home'||next==='missions'||!walkSession&&!race&&['guide','settingsPage','routePage'].includes(next)?'home':
    next==='walk'||next==='camera'||next==='atlas'||next==='journal'?'walk':'quiet')
}
function home(){
  session++
  if(walkSession)roam.leave()
  fx.stop();race=null;walkSession=paused=false
  mode('home')
  ui.select($(menuChoice)||$('play'))
}
function repaintHud(){
  if(!race)return
  hud(c,race.m,{language:p.lang,race,mobile:ui.touch&&(!race.demo||race.preview),pad:ui.pad,prefs:p,controlTop,safe})
}
function resize(){
 frozenView=null
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
 const dpi=Math.min(2,devicePixelRatio||1,Math.sqrt(8294400/(w*h)))
 c.canvas.width=Math.round(w*dpi);c.canvas.height=Math.round(h*dpi)
 perf.reset(view);measure()
 const style=getComputedStyle($('game'))
 safe={left:(parseInt(style.paddingLeft)||0)/w,top:(parseInt(style.paddingTop)||0)/h}
 if(view==='play')repaintHud()
 if(['overlay','play'].includes(view)&&race&&d.stats&&!d.busy())d.draw(race.pose(p,w/h))
 if(view==='gallery')tour.resize()
 if(walkSession)roam.resize()
 if(view==='routePage')routes.resize?.()
}
function progressBar(value){
 progress=Math.floor(value)
 for(const bar of qa('#loadingLine i,#boot .loadingTrack i'))bar.style.width=value+'%'
 $('loadingLine').hidden=value>=100||view==='boot'
 $('loading').textContent=value>=94?loc('Preparing the scene…','Preparando la escena…'):
   (value<40?loc('Building the streets','Trazando las calles'):value<=78?loc('Lighting the cathedral','Iluminando la Catedral'):loc('Preparing the route','Preparando la ruta'))+'  ·  '+progress+'%'
}
function failure(err){
 failMessage=err
 console.error('3D renderer',err)
 if(view==='home'||view==='missions'||view==='guide'||view==='settingsPage')return
 if(view!=='boot')mode('boot')
 $('loadTitle').innerHTML=flag+'Cuenca, Ecuador'
 $('loadPlace').textContent=loc('Graphics unavailable','Gráficos no disponibles')
 $('loadTip').textContent=loc('Open the game in a browser with WebGL 2 and hardware acceleration.','Abre el juego en un navegador con WebGL 2 y aceleración por hardware.')
 $('loading').textContent=loc('Reload the game to try again.','Vuelve a cargar el juego para reintentar.')
}
function restore(lost){
 if(lost)pause()
 $('notice').textContent=loc('Restoring the graphics device…','Restaurando los gráficos…')
 $('notice').hidden=!lost
 if(!lost){resize();toast(loc('Graphics restored','Gráficos restaurados'))}
}
async function photo(pose,side=3840){
 const ratio=innerWidth/innerHeight
 const max=Math.min(side,d.stats?.compact?2560:3840,d.stats?.maxTexture||4096)
 const w=Math.round(Math.min(max,max*ratio))
 return d.photo(pose,w,Math.round(w/ratio))
}
async function openScene(label,tip,makePose,begin,audioReady){
  const token=++session
  paused=false
  fx.stop()
  mode('boot')
  $('loadTitle').innerHTML=flag+'Cuenca &nbsp; / &nbsp; Ecuador'
  $('loadPlace').textContent=label
  $('loadTip').textContent=tip
  progressBar(progress)
  if(!loaded)init3D()
  try{
    await loaded
    if(session!==token)return
    if(failMessage)throw failMessage
    const pose=makePose()
    perf.reset(pose.walk?'walk':pose.inspection&&!pose.roof&&!pose.south?'gallery':'play')
    await d.render(pose,true)
    if(session!==token)return
    // Browsers can defer audio initialization. Keep the escape start
    // responsive even when permission or a device is unavailable.
    if(audioReady)await Promise.race([audioReady,new Promise(done=>setTimeout(done,430))])
    if(session!==token)return
    await tick()
    if(session!==token)return
    begin();transition()
  }catch(err){if(session===token)failure(err)}
}
function start({demo=false,replay=false,practice=-1}={}){
  menuChoice='play'
  race=null;walkSession=false
  const route=p.route,pace=p.pace
  const name=titles[route][+(p.lang==='es')]
  const tip=loc('Jump, grab in midair, then jump again to pull up or launch.','Salta, agárrate en el aire y vuelve a saltar para subir o impulsarte.')
  const audioReady=Promise.allSettled([fx.ready,route&&fx.prepareRoof(route)])
  openScene(name,tip,()=>{
    race=new Race({route,pace,demo,replay,practice,onEvent:fx.event})
    return race.pose(p,innerWidth/innerHeight)
  },()=>{
    mode('play')
    fx.begin(route,race.m.t)
    if(practice>=0&&!demo)prepareResume(true)
    if(race.m.status==='intro')fx.event('intro')
    repaintHud()
  },audioReady)
}
function openWalk(){
  menuChoice='roam';race=null
  openScene(loc('Explore Cuenca','Explorar Cuenca'),
    loc('Find viewpoints on the map and photograph them for your journal.','Busca lugares en el mapa y saca fotos para tu diario.'),
    ()=>{walkSession=true;return roam.begin()},
    ()=>roam.returnWalk(true))
}
function openGallery(i){
  menuChoice='explore';race=null
  if(walkSession)roam.leave()
  walkSession=false
  openScene(loc('Gallery','Galería'),loc('Drag to look around. Scroll or pinch to zoom.','Arrastra para mirar. Desplaza o pellizca para acercarte.'),
    ()=>roam.galleryPose(i??0),()=>{mode('gallery');tour.open(i)})
}
function backOverlay(){
  mode('overlay');routes.results(paused)
}
function exitPreview(){
 const stage=race.practice
 fx.stop()
 race=null
 routes.mapScreen(false,stage)
}
function trySection(){
 if(view==='play'&&race?.preview)start({practice:race.practice})
}
function pause(){
 if(view==='play'&&race?.preview)return exitPreview()
 if(!live()||stopped())return
 paused=true
 fx.pause(true)
 backOverlay()
}
// Give the player time to find the controls after an interruption.
// The mission clock, its audio timeline and recorded inputs remain frozen.
function prepareResume(retry=false){
 const active=!race.demo&&(ui.touch||p.auto||!retry&&race.m.status==='run')
 race.countIn=active?1.86:0
 race.redraw=active
 fx.pause(active)
}
function readyNow(){
 race.countIn=0
 fx.pause(false)
 fx.cue('pin')
}
function resume(){
 if(view!=='overlay')return
 if(!paused){
   if(race.demo)return start({})
   if(race.m.status==='fail')return retry()
   return restart()
 }
 paused=false
 if(walkSession){fx.pause(false);roam.returnWalk()}
 else{prepareResume();mode('play');repaintHud()}
}
function retry(){
 if(!race)return
 paused=false
 if(race.m.status==='fail')race.retry()
 else race.restart()
 fx.begin(race.route,race.m.t+race.m.elapsed)
 prepareResume(true);mode('play');transition();repaintHud()
}
function restart(){
 if(!race)return
 paused=false
 race.restart()
 fx.begin(race.route,race.m.t)
 prepareResume(true);mode('play');transition();repaintHud()
}
function skip(){
 if(view!=='play'||race.m.status!=='intro')return
 race.restart()
 race.countIn=0
 fx.begin(race.route,race.m.t)
 touch();perf.reset(view);repaintHud()
}
function finished(){
 paused=false
 backOverlay()
}
function pulse(name){
 if(!p.haptics||!ui.pad)return
 const hit=({quake:[.58,380],crash:[.42,180],land:[.54,107],jump:[.145,75],swing:[.27,145],grab:[.38,114],fail:[.84,296],win:[.21,215]})[name]
 if(hit)ui.vibrate(...hit)
}
function action(name,pressed=true){
  keys[name]=pressed
  if(view==='play'){
    if(pressed&&!race.demo){
      if(race.countIn>0&&['run','left','right','jump','slide','grab'].includes(name)){
        readyNow()
        if(race.m.status==='ready')return
      }
      if(name==='jump')race.m.jump()
      else if(name==='grab')race.m.grab()
      else if(name==='slide')race.m.slide()
    }
    if(name==='retry'&&pressed)retry()
  }else if(view==='walk'||view==='camera')roam.action(name,pressed)
}
function actionCode(code){
 const name=Object.keys(p.keys).find(k=>p.keys[k]===code)
 return name||({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'turnLeft',ArrowRight:'turnRight'})[code]
}
function back(){
  if($('contactSheet').open){$('contactSheet').close();return}
  switch(view){
    case 'home':return
    case 'missions':return home()
    case 'boot':return home()
    case 'overlay':return paused?resume():routes.chooseRoute()
    case 'settingsPage':return config.leave()
    case 'guide':return config.guideBack()
    case 'routePage':return routes.closeMap()
    case 'play':case 'walk':return pause()
    case 'gallery':return tour.close()
    default:return roam.back()
  }
}
const direction={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'run',ArrowDown:'slide'}
function key(e){
 if(lookout.key(e))return
 const code=e.code
 if(e.metaKey||e.altKey||e.ctrlKey&&!code.startsWith('Control'))return
 if(config.waiting){if(!e.repeat)config.bind(code);e.preventDefault();return}
 if(code==='KeyM'||code==='KeyF'){
   if(!e.repeat)(code==='KeyM'?toggleMute:fullscreen)()
   e.preventDefault();return
 }
 if(view==='gallery'){
   if($('contactSheet').open){
     if(code==='Escape')return
     ui.keyboardMenu(e)
   }else tour.key(e)
   return
 }
 if(code==='Escape'){if(!e.repeat)back();e.preventDefault();return}
 if(view==='boot')return
 if(view==='overlay'&&code===p.keys.retry&&!e.repeat&&race){
   if(paused)restart();else resume()
   e.preventDefault();return
 }
 if(view==='routePage'&&code==='KeyT'&&$('previewStage')){
   e.preventDefault()
   if(!e.repeat)$('previewStage').click()
   return
 }
 if(view==='missions'&&!e.repeat&&routes.key(code)){
   e.preventDefault()
   return
 }
 if(view==='play'||view==='walk'||view==='camera'){
   e.preventDefault()
   if(e.repeat)return
   const k=(view==='play'&&direction[code])||actionCode(code)
   if(view==='play'){
     if(race.preview&&code==='Enter')return trySection()
     if(code==='Enter'||k==='jump'){
       if(race.m.status==='intro'){skip();return}
       if(code==='Enter')return pause()
     }
     if(k)action(k)
   }else{
     if(!roam.key(code,k)&&k)action(k)
   }
   return
 }
 if(['atlas','journal'].includes(view)&&roam.key(code,actionCode(code))){
    e.preventDefault();return
 }
 ui.keyboardMenu(e)
}
function release(e){
 const name=actionCode(e.code)
 if(name)action(name,false)
 if(direction[e.code])keys[direction[e.code]]=false
}
function pad(name,pressed,stick){
 if(lookout.shown){if(pressed)lookout.exit();return}
 if(view==='gallery'&&!$('contactSheet').open){tour.pad?.(name,pressed,ui.axis);return}
 if(['play','walk','camera'].includes(view)){
   if(name==='start'&&pressed)return view==='camera'?roam.back():pause()
   if(view==='play'&&race.preview&&pressed){
      if(name==='a')return trySection()
      if(name==='b')return exitPreview()
   }
   if(view==='play'&&name==='a'&&pressed&&race.m.status==='intro')return skip()
   if(view==='camera'||view==='walk'){
      if(roam.pad(name,pressed))return
   }
   const act=({a:'jump',x:'grab',b:'slide',y:view==='play'?'retry':'camera',rb:'day',lb:'journal',select:'map',lt:'sprint',up:'run',left:'left',right:'right',down:'back'})[name]
   if(act)action(act,pressed)
   return
 }
 if(!pressed)return
 if(name==='b')return back()
 if(view==='home'&&name==='y')return $('quickWatch').click()
 if(view==='routePage'&&name==='y'&&$('previewStage'))return $('previewStage').click()
 if(view==='routePage'&&(name==='lb'||name==='rb')){
   const current=q('#stationList button.selected')
   const next=name==='lb'?current?.previousElementSibling:current?.nextElementSibling
   if(next)next.click()
   return
 }
 if(name==='start'){
   if(view==='overlay'&&paused)return resume()
   if(view==='missions')return start({})
 }
 if(view==='missions'){
   if(name==='select')return a.guide('missions')
   if(name==='rb'||name==='lb')return routes.level(name==='lb'?-1:1)
   if(name==='x')return routes.mapScreen(false)
   if(name==='y')return routes.watch()
   if((name==='left'||name==='right')&&document.activeElement?.id==='start')return routes.pick((p.route+(name==='left'?-1:1)+courses.length)%courses.length)
 }
 if(['atlas','journal'].includes(view)&&roam.pad(name,true))return
 ui.menu(name)
}
function events(){
 document.addEventListener('keydown',key)
 document.addEventListener('keyup',release)
 document.addEventListener('contextmenu',e=>{if(live()||view==='camera')e.preventDefault()})
 addEventListener('blur',()=>{clearKeys();pause()})
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){clearKeys();pause()}
   else perf.reset(view)
 })
 addEventListener('resize',resize)
 document.addEventListener('fullscreenchange',icons)
 document.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||b.classList.contains('noHover')||b.closest('#touch')||b.disabled)return
   fx.cue(b.classList.contains('back')||b.id==='quit'?'back':'confirm')
 },true)
 $('volume').onclick=toggleMute
 $('screen').onclick=fullscreen
 $('screen').hidden=!document.fullscreenEnabled
 $('language').onclick=()=>{p.lang=p.lang==='en'?'es':'en';save('lang')}
 $('play').onclick=()=>{menuChoice='play';race=null;routes.chooseRoute()}
 $('options').onclick=()=>{menuChoice='options';config.settings()}
 $('quickWatch').onclick=()=>start({demo:true})
 $('roam').onclick=openWalk
 $('explore').onclick=()=>openGallery()
 $('pauseBtn').onclick=pause
 $('loadCancel').onclick=home
 $('skip').onclick=skip
 $('tryStage').onclick=trySection
 for(const button of qa('#touch button')){
    const id=button.dataset.key
    button.onpointerdown=e=>{
      e.preventDefault()
      if(view!=='play')return
      button.setPointerCapture(e.pointerId)
      button.classList.add('down')
      action(id)
    }
    button.onlostpointercapture=()=>{button.classList.remove('down');action(id,false)}
 }
}
function play(dt){
 const m=race.m,was=m.status
 if(race.countIn>0){
   const old=Math.ceil(race.countIn/.62)
   race.countIn=Math.max(0,race.countIn-dt)
   if(!race.countIn)readyNow()
   else if(Math.ceil(race.countIn/.62)!==old)fx.cue('hover')
   if(race.redraw){
     if(d.draw(race.pose(p,innerWidth/innerHeight)))race.redraw=false
   }
   repaintHud()
   return
 }
 const input=ui.pad?{...keys,run:keys.run||ui.axis.y<-.31,left:keys.left||ui.axis.x<-.28,right:keys.right||ui.axis.x>.28}:keys
 race.play(dt,input,p.auto||ui.touch)
 if(race.previewDone)return exitPreview()
 if(was!==m.status)touch()
 for(const event of race.eventList())pulse(event.name)
 const pose=race.pose(p,innerWidth/innerHeight)
 fx.weather(pose)
 d.draw(pose)
 repaintHud()
 if(m.end>(m.status==='win'?1.35:.76))finished()
}
function frame(now){
 requestAnimationFrame(frame)
 if(document.hidden)return
 ui.poll(now)
 if(view!=='walk')fx.update()
 if(!['play','walk','camera','gallery'].includes(view)||d.busy())return
 // The countdown holds one still picture, so its frames cost nothing to draw.
 const dt=perf.frame(now,view!=='play'||!(race.countIn>0))
 if(dt<0)return
 if(view==='play')play(dt)
 else if(view==='gallery'){
   if(ui.pad&&!$('contactSheet').open)tour.axis?.(ui.axis,dt)
   tour.draw(now)
 }else{
   const pose=roam.frame(dt,now)
   if(pose){
     fx.update(pose)
     if(view==='camera'){
        // Photographing freezes walkers and weather. No GPU work is needed
        // until the player changes aim, lens, light or viewport dimensions.
        if(!frozenView||!sameFrame(pose,frozenView)){
          if(d.draw({...pose,photo:true}))frozenView=pose
        }
     }else d.draw(pose)
   }
 }
}
function sameFrame(p,q){
 return p.yaw===q.yaw&&p.pitch===q.pitch&&p.fov===q.fov&&p.sky===q.sky&&p.t===q.t
   &&p.x===q.x&&p.d===q.d&&p.y===q.y&&p.roll===q.roll&&p.quality===q.quality
}
function init3D(){
 if(loaded)return
 loaded=d.start().then(()=>{perf.reset(view)}).catch(failure)
}
function boot(){
 d=display($('scene'),{progress:progressBar,fail:failure,restore,edges:()=>p.edges})
 perf=qualityController(d,p)
 document.body.dataset.weather=p.storm?'storm':'clear'
 fx=gameSound(p)
 lookout=opening(p,loc,getMode)
 held=heldKeys()
 ui=a.ui=navigatorUI({getMode,focusRoot,activity:device,feedback:fx.cue,onPress:pad,lost:pause})
 config=configuration(a)
 routes=challenges(a)
 roam=exploration(a)
 tour=gallery({enter(){},leave:home,language:()=>p.lang,animate:()=>!d.stats?.slow&&!p.reduced,
   options:()=>p,notify:toast,toggleMute,render:(pose,saveIt)=>saveIt?photo(pose):d.draw({...pose,quality:p.quality})})
 document.documentElement.style.setProperty('--sweep',swatch())
 document.body.dataset.motion=p.reduced?'low':'full'
 document.body.classList.toggle('highContrast',p.contrast)
 mark($('wordmark'))
 document.fonts.ready.then(()=>mark($('wordmark')))
 for(const name of ['Barlow','Strong','Title','Impacta'])document.fonts.load('21px '+name).catch(()=>{})
 language();events();home();resize()
 requestAnimationFrame(frame)
 requestAnimationFrame(()=>requestAnimationFrame(init3D))
 if(typeof __TEST__!=='undefined'&&__TEST__)window.examine={a,d,fx,ui,routes,config,roam,tour,step:play,skip,get keys(){return {...keys}}}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true})
else boot()
