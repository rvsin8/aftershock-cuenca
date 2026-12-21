import {$,q,qa,flag,icon,keycap,tool,toast,transition,clamp,mod,length2,two} from './common.js'
import {keyName,padNames} from './preferences.js'
import {vantage} from './views.js'
import {Walker,movement,turn} from './walker.js'
import {stops,subjects,nearest,hours,districts,book,total,numberView} from './postcards.js'
import {atlas,drawMini,navTrail} from './wayfinding.js'
import {journal} from './journal.js'
import {cameraMode} from './photo-mode.js'
import {GuidedWalk} from './guided.js'
import {birding} from './birding.js'
import {stampBook,sealIcon} from './trail-stamps.js'
import {Kite} from './kite.js'

const aspect=()=>innerWidth/innerHeight
const {PI,abs,hypot,atan2,cos,sin,min,max}=Math
export function exploration(a){
 const {p,loc,ui}=a
 let walker=null,cache=null,hidden=false,trail,needs=true,follow=null
 let pose,near,mode='walk',filter='',sky=0
 let lastDraw=0,lastX=1e6,lastD=1e6,lastYaw=0
 let arrow='',activeArea='',intro=false
 let joy={},pad=-1,drag=new Map(),priorPinch=0
 const photos=book()
 const r={
   book:photos,mark,returnWalk,travel,stopMove,fly,light,
   journal:index=>album.show(index),atlas:s=>map.show(s),
   guideTo:s=>{mark(s);automatic()}, 
   get trail(){return trail},get walker(){return walker},get aerial(){return !!cache}
 }
 const survey=r.survey=birding(a,r)
 const press=r.press=stampBook(a,r)
 const map=atlas(a,r),album=journal(a,r),lens=cameraMode(a,r)
 function begin(){
    cache=follow=null;hidden=false;press.leave();survey.assign();survey.leave()
    walker=new Walker();trail=navTrail(walker.mesh)
    pose=walker.pose(p,aspect())
    return pose
 }
 function leave(){
    stopMove()
    if(a.getMode()==='camera')lens.exit()
    if(document.pointerLockElement===$('scene'))document.exitPointerLock()
    walker=pose=cache=null;hidden=false
    $('streets').replaceChildren()
 }
 function automatic(){
   if(follow){
     follow.cancel();follow=null;arrow='';needs=true
     if($('compassRose'))$('compassRose').hidden=true
     return
   }
   if(!trail?.target||cache||walker.jump>0||walker.launch>0)return
   follow=new GuidedWalk(walker,trail.target)
   arrow='';needs=true
 }
 function stopMove(){
   if(follow){follow.cancel();follow=null}
   for(const k of Object.keys(a.keys))delete a.keys[k]
   drag.clear();joy={};pad=-1;priorPinch=0
   if(!walker)return
   walker.vx=walker.vd=walker.speed=0
   if(cache)walker.lift=0
   if($('thumb'))$('thumb').style.transform=''
 }
 function unfocus(next){
    stopMove()
    if(a.getMode()==='camera'&&next!=='camera')lens.exit()
    if(document.pointerLockElement===$('scene'))document.exitPointerLock()
 }
 function stringKey(action){
    return keycap(ui.pad?padNames[action]:keyName(p.keys[action],p.lang==='es'),ui.pad)
 }
 function hintKey(name){return ui.touch?'':stringKey(name)}
 function bar(name,id,symbol,text){
   return '<button id="'+id+'" class="walkLink" title="'+text+'" aria-label="'+text+'">'+icon(symbol)+'<span>'+text+'</span>'+hintKey(name)+'</button>'
 }
 function drawControls(){
   const flying=!!cache
   const skyIcon=hours[p.clock][2]
   const next=hours[mod(p.clock+1,3)][+(p.lang==='es')]
   const current=hours[p.clock][+(p.lang==='es')]
   const count=photos.count()
   const root=$('streets')
   root.innerHTML=
    '<div class="shadeTop"></div><div class="shadeBottom"></div>'+
    '<div id="walkLabel">'+(flying?'<span class="airTag">'+icon('peak')+'</span>':(
     '<button id="mini" title="'+loc('Map','Mapa')+'" aria-label="'+loc('Map','Mapa')+'">'+
      '<canvas id="miniPlan" width="384" height="384"></canvas><b>N</b></button>'))+
     '<div class="placeName"><span id="placeCity" class="caps">'+flag+' Cuenca <i></i> Ecuador</span><h3 id="blockName"></h3>'+
     '<span id="roadSign" hidden></span></div></div>'+
    '<nav class="streetTools">'+
      '<button class="walkLink" id="sunTime" title="'+next+'" aria-label="'+next+'">'+icon(skyIcon)+'<span>'+current+'</span>'+hintKey('day')+'</button>'+
      (flying?'<button id="touchDown" class="walkLink">'+icon('walk')+'<span>'+loc('Land','Aterrizar')+'</span></button>':
       '<button class="walkLink" id="openJournal" title="'+loc('Journal','Diario')+'" aria-label="'+loc('Journal','Diario')+'">'+icon('book')+'<b>'+count+' / '+total+'</b>'+hintKey('journal')+'</button>')+
      tool('stopWalk','pause',loc('Pause','Pausa'))+
    '</nav>'+
    '<button id="compassRose" class="noHover" hidden><span>'+icon('east')+'</span><b></b><small>'+(ui.touch?'':ui.pad?keycap('LS',true):!Object.values(p.keys).includes('KeyG')?keycap('G'):'')+(follow?loc('Stop','Detener'):loc('Follow','Seguir'))+'</small></button>'+
    '<div id="sightLine" hidden></div><div id="pointCard" hidden></div>'+
    '<div id="walkFooter">'+
     (flying?'<span class="caps" id="heightKeys">'+stringKey('jump')+loc('Up','Subir')+stringKey('slide')+loc('Down','Bajar')+'</span>':
        bar('map','mapBtn','mapIcon',loc('Map','Mapa')))+
     bar('camera','camBtn','photo',loc('Camera','Cámara'))+
     (!flying&&count>=4?'<button class="walkLink" id="freeFlight">'+icon('peak')+'<span>'+loc('Aerial','Aérea')+'</span></button>':'')+
    '</div>'+
    '<div id="handSlots">'+
      '<button id="stick" class="noHover" aria-label="'+loc('Walk','Caminar')+'"><span id="thumb"></span></button>'+
      '<button id="duckBtn" class="noHover" aria-label="'+loc('Crouch','Agacharse')+'">'+icon(flying?'left':'slide')+'</button>'+
      '<button id="leapBtn" class="noHover" aria-label="'+loc('Jump','Saltar')+'">'+icon(flying?'right':'jump')+'</button></div>'+
    '<div id="walkGuideHint" class="caps" hidden></div>'+
    '<button id="restoreWalk" class="noHover" title="'+loc('Show controls','Ver controles')+'">'+icon('eyes')+'</button>'
   root.classList.toggle('aerial',flying)
   root.classList.toggle('clean',hidden)
   $('stopWalk').onclick=a.pause
   $('sunTime').onclick=light
   $('camBtn').onclick=()=>lens.show()
   $('restoreWalk').onclick=showHUD
   if(!flying){
     $('mini').onclick=$('mapBtn').onclick=()=>map.show()
     $('openJournal').onclick=()=>album.show()
     if($('freeFlight'))$('freeFlight').onclick=fly
   }else $('touchDown').onclick=land
   $('compassRose').onclick=automatic
   $('stick').onpointerdown=e=>{
      e.preventDefault()
      $('stick').setPointerCapture(e.pointerId);pad=e.pointerId;controlStick(e)
   }
   $('stick').onpointermove=e=>{if(e.pointerId===pad)controlStick(e)}
   $('stick').onlostpointercapture=e=>{
     if(pad!==e.pointerId)return
     pad=-1;joy={};$('thumb').style.transform=''
   }
   for(const [id,key] of [['leapBtn','jump'],['duckBtn','slide']]){
      const el=$(id)
      el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);a.action(key,true)}
      el.onlostpointercapture=()=>a.action(key,false)
   }
   needs=false;filter=activeArea=arrow='';lastDraw=-10000;lastX=1e6
   if(intro&&!flying){
      $('walkGuideHint').hidden=false
      $('walkGuideHint').innerHTML=ui.touch?loc('Left thumb to move &nbsp; · &nbsp; Swipe to look','Pulgar izquierdo para caminar &nbsp; · &nbsp; Desliza para mirar'):
        ui.pad?keycap('LS',true)+loc('Move','Caminar')+keycap('RS',true)+loc('Look','Mirar'):
        [p.keys.run,p.keys.left,p.keys.back,p.keys.right].map(code=>keycap(keyName(code))).join('')+
          loc('Move &nbsp; · &nbsp; Drag to look','Caminar &nbsp; · &nbsp; Arrastra para mirar')
      clearTimeout(drawControls.timer)
      drawControls.timer=setTimeout(()=>{intro=false;if($('walkGuideHint'))$('walkGuideHint').hidden=true},6800)
   }
 }
 function showHUD(){
    hidden=!hidden
    $('streets').classList.toggle('clean',hidden)
    if(!hidden){lastX=1e6;lastDraw=-1e4}
 }
 function controlStick(e){
    const box=$('stick').getBoundingClientRect()
    const u=(e.clientX-box.left-box.width/2)/(box.width*.45)
    const v=(e.clientY-box.top-box.height/2)/(box.height*.45)
    const amount=hypot(u,v),norm=clamp((amount-.08)/.85)/max(.01,amount)
    joy={x:u*norm,y:v*norm,sprint:amount>.92}
    $('thumb').style.transform='translate('+u*norm*80+'%,'+v*norm*80+'%)'
 }
 function returnWalk(welcome=false,added=null){
   survey.leave();press.leave()
   a.mode('walk');hidden=false
   intro=welcome
   drawControls()
   pose=walker.pose(p,aspect());trail.update(pose,0,true)
   refresh(pose,performance.now())
   if(added){
     const next=photos.next(added.number+1)
     if(photos.count()===4)toast(loc('Aerial camera unlocked in your journal.','Cámara aérea desbloqueada en tu diario.'),3650)
     else if(next&&!trail.target)toast(loc('Next postcard','Siguiente postal')+'   ·   '+next.name,2750)
   }
 }
 function mark(stop,site){
   survey.assign(site)
   if(cache)land(false)
   trail.mark(stop)
   returnWalk()
   a.cue(stop?'pin':'back')
   if(stop)look()
 }
 function travel(stop,site){
   survey.assign(site)
   if(cache)land(false)
   walker.teleport(stop)
   if(site)walker.aim(survey.focus(walker)?.point||stop.target,true)
   trail.mark(stop)
   a.cue('pin')
   returnWalk()
   transition()
 }
 function fly(){
   if(photos.count()<4)return
   if(cache)return land()
   cache=walker;walker=new Kite()
   returnWalk();transition();a.cue('page')
 }
 function land(resume=true){
   if(!cache)return
   walker=cache;cache=null
   if(resume){returnWalk();transition();a.cue('page')}
 }
 function light(){
    p.clock=mod(p.clock+1,3);a.save('clock');a.cue('page')
    if(a.getMode()==='walk')needs=true
    transition()
 }
 function look(){
   if(cache){walker.aimCity();return}
   const bird=survey.focus(walker)
   if(bird){walker.aim(bird.point,p.reduced);return}
   const s=nearStop()
   if(s){walker.aim(s.target,p.reduced);return}
   const to=trail.aim(pose)
   if(to){
     if(to.final)walker.aim(trail.target.target,p.reduced)
     else walker.aim([walker.x-sin(to.yaw)*5,walker.d+cos(to.yaw)*5,walker.ground+1.45],p.reduced)
   }else{
     const target=photos.next()
     if(target)mark(target)
   }
 }
 function nearStop(){
    if(!pose||cache)return null
    const goal=trail?.target
    if(survey.reached(pose))return survey.tracking.anchor
    if(goal&&goal.exterior===pose.exterior&&length2(goal,pose)<(goal.radius||2.6))return goal
    return nearest(pose)
 }
 function label(){
   if(!walker)return 'Cuenca'
   if(cache)return loc('Aerial camera','Cámara aérea')+'   ·   '+Math.round(1.64+walker.ground)+' m'
   return districts[walker.tile.area]||'Cuenca'
 }
 function refresh(v,now){
    if(needs)drawControls()
    if(hidden)return
    const goal=trail.target
    const area=label()
    if(activeArea!==area){
       activeArea=area;$('blockName').textContent=area
    }
    if(cache)return
    if(now-lastDraw>48&&(abs(lastX-v.x)+abs(lastD-v.d)>.022||abs(lastYaw-v.yaw)>.01)){
       drawMini($('miniPlan'),walker.mesh,v,photos,goal,trail.path,press)
       lastDraw=now;lastX=v.x;lastD=v.d;lastYaw=v.yaw
    }
    const near=nearStop()
    const n=trail.aim(v)
    const dist=n?.distance??0
    const bird=near&&near===survey.tracking?.anchor&&survey.focus(walker)
    const steer=n&&((!n.final&&(near!==goal||survey.tracking&&!bird))||!!follow)
    const nav=steer?goal.name+' · '+dist+' m':''
    if(nav!==arrow){
       arrow=nav
       $('roadSign').hidden=!nav
       $('roadSign').textContent=nav
       $('compassRose').hidden=!nav
       q('b',$('compassRose')).textContent=dist+' m'
    }
    if(steer)q('span',$('compassRose')).style.transform='rotate('+(n.bearing-PI/2)+'rad)'
    const id=(bird?'bird':'')+(near?.id||'')+'-'+(steer?goal.id:'')+'-'+(photos.get(near)?1:0)
    if(filter!==id){
       filter=id
       const card=$('pointCard')
       card.hidden=!near||!!steer;card.replaceChildren()
       if(!card.hidden){
         if(near.imprint!=null){
           const done=press.get(near)
           const caption=done?loc('Collected','Conseguido'):loc('Stamp','Sello')+' '+two(near.imprint+1)+' / 06'
           card.innerHTML='<button id="focusShot">'+(done?icon('check'):sealIcon)+
             '<span><small class="caps">'+caption+'</small><strong>'+near.name+'</strong></span></button>'+
             '<button id="makeShot">'+hintKey('grab')+(done?loc('View','Ver'):loc('Collect','Recoger'))+'</button>'
           $('focusShot').onclick=look
           $('makeShot').onclick=()=>press.collect(near)
           return
         }
         const photo=bird||near.number>=0,done=bird?survey.get(survey.tracking):photos.get(near)
         const count=photo?numberView(near.number)+' / 16':''
         const top=bird?loc('Hummingbird','Colibrí')+' '+two(survey.tracking.index+1)+' / 03':done?loc('In your journal','En tu diario'):photo?loc('Postcard','Postal')+' '+count:loc('Viewpoint','Mirador')
         card.innerHTML='<button id="focusShot">'+icon(done?'check':photo?'photo':'pin')+
          '<span><small class="caps">'+top+'</small><strong>'+near.name+'</strong></span></button>'+
          '<button id="makeShot">'+hintKey('camera')+loc('Frame','Encuadrar')+'</button>'
         $('focusShot').onclick=look
         $('makeShot').onclick=()=>lens.show()
       }
    }
 }
 function frame(dt,now){
   if(a.getMode()==='camera')return lens.frame(dt)
   if(!walker)return
   const before=walker.tile.exterior
   const input=movement(a.keys,ui.pad&&ui.axis,joy)
   if(cache)input.jump=a.keys.jump
   if(follow&&(abs(input.forward)+abs(input.right)+abs(input.look)+abs(input.pan)>.15||input.crouch||a.keys.jump))automatic()
   if(follow){
      if(follow.step(dt,input.sprint,p.reduced)){
        if(follow.lost)toast(loc('Path interrupted. Replan on the map.','Paseo interrumpido. Consulta el mapa.'))
        else a.cue('pin')
        follow=null;needs=true
      }
   }else walker.advance(dt,input,p)
   if(walker.tile.exterior!==before)transition()
   pose=walker.pose(p,aspect(),dt)
   if(!cache)trail.update(pose,dt)
   refresh(pose,now)
   return pose
 }
 function action(name,on){
   if(!on||a.getMode()!=='walk')return
   switch(name){
    case 'jump':if(follow)automatic();if(!cache)walker.leap();break
    case 'grab':{
       if(follow)automatic()
       const s=nearStop()
       if(s?.imprint==null||!press.collect(s))look()
       break
    }
    case 'camera':lens.show();break
    case 'map':if(cache)land(false);map.show();break
    case 'journal':if(cache)land(false);album.show();break
    case 'day':light();break
   }
 }
 function key(code,name){
   const v=a.getMode()
   if(v==='camera')return lens.key(code,name)
   if(v==='walk'){
     if(code==='KeyG'&&!name&&!cache&&trail.target){automatic();return true}
     if(code==='KeyH'){showHUD();return true}
     if(code==='Enter'&&cache){land();return true}
     return false
   }
   if(name==='map'){if(v==='atlas')returnWalk();else map.show();return true}
   if(name==='journal'){if(v==='journal')returnWalk();else album.show();return true}
   if(v==='atlas')return map.key(code)
   if(v==='journal')return press.page?press.key(code):survey.page?survey.key(code):album.key(code)
   return false
 }
 function back(){
   if(a.getMode()==='journal'&&press.page)press.close()
   else if(a.getMode()==='journal'&&survey.page)survey.close()
   else if(a.getMode()==='camera')lens.back()
   else returnWalk()
 }
 function gamepad(name,on){
   const v=a.getMode()
   if(v==='camera')return lens.pad(name,on)
   if(v==='atlas')return map.pad(name,on)
   if(v==='journal')return press.page?press.pad(name,on):survey.page?survey.pad(name,on):album.pad(name,on)
   if(v==='walk'&&on){
     if(name==='rs'){showHUD();return true}
     if(name==='ls'){if(cache)land();else automatic();return true}
   }
   return false
 }
 const scene=$('scene')
 function pinch(){
    const [a,b]=drag.values()
    return a&&b?hypot(a.x-b.x,a.y-b.y):0
 }
 function turnBy(dx,dy){
    if(a.getMode()==='camera')return lens.rotate(dx,dy)
    if(follow)automatic()
    const k=p.sensitivity*.01*min(.0065,max(.00145,1.76/innerHeight))
    walker.rotate(dx*k,dy*k*(p.invert?-1:1))
 }
 scene.addEventListener('pointerdown',e=>{
    if(!['walk','camera'].includes(a.getMode())||e.button!==0)return
    e.preventDefault()
    scene.setPointerCapture(e.pointerId)
    drag.set(e.pointerId,{x:e.clientX,y:e.clientY})
    priorPinch=pinch()
 })
 scene.addEventListener('pointermove',e=>{
   if(!['walk','camera'].includes(a.getMode()))return
   if(document.pointerLockElement===scene)return turnBy(e.movementX,e.movementY)
   const a0=drag.get(e.pointerId)
   if(!a0)return
   const dx=e.clientX-a0.x,dy=e.clientY-a0.y
   a0.x=e.clientX;a0.y=e.clientY
   if(a.getMode()==='camera'&&drag.size>1){
     const n=pinch()
     if(n>12&&priorPinch>12)lens.zoom(Math.log(priorPinch/n))
     priorPinch=n
   }else turnBy(dx,dy)
 })
 scene.addEventListener('lostpointercapture',e=>{drag.delete(e.pointerId);priorPinch=pinch()})
 scene.addEventListener('dblclick',e=>{
    if(a.getMode()==='walk'&&!ui.touch&&scene.requestPointerLock){
      e.preventDefault()
      scene.requestPointerLock()?.catch(()=>toast(loc('Drag to look around.','Arrastra para mirar.')))
    }
 })
 scene.addEventListener('wheel',e=>{
   if(a.getMode()!=='camera')return
   e.preventDefault()
   lens.zoom(e.deltaY*.00138)
 },{passive:false})
 return {begin,leave,returnWalk,label,frame,action,key,back,pad:gamepad,unfocus,
   galleryPose:i=>({...vantage(i,.5,aspect()),sky:p.clock}),device(){needs=true},
   resize(){if(a.getMode()==='atlas')map.fit();else needs=true},
   get walker(){return walker},map,lens,album,travel,mark,photos,fly,survey,press,get trail(){return trail},get follow(){return follow}}
}
