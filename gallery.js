import {$,q,clamp,mod,icon,two,saveImage,credit} from './common.js'
import {captionsES,messages} from './language.js'
import {views,vantage} from './views.js'
import {contactBook} from './gallery-book.js'
import {galleryTour} from './gallery-tour.js'

const lights=[
  ['sun','Daylight','Luz del día'],
  ['sunset','Golden hour','Hora dorada'],
  ['moon','Blue hour','Hora azul']
]
const aspect=()=>Math.max(1,innerWidth)/Math.max(1,innerHeight)

export function gallery({
  leave,enter,render,animate=()=>false,language=()=>'en',
  options=()=>({}),notify=()=>{},toggleMute=()=>{}
}){
  const loc=(en,es)=>language()==='es'?es:en
  const stage=$('look'),scene=$('scene'),travel=$('lookMove')
  const title=$('photoName'),caption=$('photoNote'),saveButton=$('lookSave')
  const pointers=new Map()
  let index=0,sky=0,yaw=0,pitch=0,zoom=1,rail=50
  let dirty=true,saving=false,session=0,elapsed=0,drawTime=0,lastTick=null,lag=0
  const sensitivity=()=>clamp((options().sensitivity??100)/100,.25,2)
  const direction=()=>options().invert?-1:1
  const isPad=()=>document.body.classList.contains('pad')
  const free=()=>!stage.hidden&&!tour.active&&!book.visible
  const tour=galleryTour({render,options,loc,notify,toggleMute,finish(id){
    book.reset()
    select(id)
    resize()
  }})
  const book=contactBook({select,tour:tour.begin,changed:resize,loc})

  // Keep all translated template controls and their original focus targets.
  // Only the additional time selector and the optical readout are dynamic.
  const tools=q('.photoTools',stage)
  const lightBar=document.createElement('div')
  lightBar.id='lookLight';lightBar.setAttribute('role','group')
  const lightLabel=document.createElement('span')
  lightLabel.setAttribute('aria-live','polite')
  const lightButtons=lights.map(([id],i)=>{
    const b=document.createElement('button')
    b.id='lookLight'+i;b.type='button';b.innerHTML=icon(id)
    b.onclick=()=>setLight(i,true)
    lightBar.appendChild(b)
    return b
  })
  lightBar.appendChild(lightLabel)
  tools.insertBefore(lightBar,q('.photoActions',tools))
  const lens=document.createElement('div')
  lens.id='lookLens'
  const zoomLabel=document.createElement('span')
  zoomLabel.id='lensPower'
  $('lookOut').before(lens)
  lens.append($('lookOut'),zoomLabel,$('lookIn'),$('lookReset'))
  q('.travel',tools).insertAdjacentHTML('afterbegin',icon('photo'))
  const category=document.createElement('span')
  category.id='photoCategory'
  $('photoCount').before(category)
  const indexLabel=document.createElement('span')
  $('lookIndex').appendChild(indexLabel)
  const hint=q('.lookHint',stage)
  const arrows=document.createElement('div')
  arrows.id='lookPaging'
  $('lookBack').before(arrows)
  arrows.append($('lookBack'),$('lookNext'))

  function labels(){
    const t=messages(language())
    lightBar.setAttribute('aria-label',loc('Time of day','Hora del día'))
    for(let j=0;j<lightButtons.length;j++){
       const b=lightButtons[j],label=loc(lights[j][1],lights[j][2])
       b.title=label+' (L)';b.setAttribute('aria-label',label)
    }
    indexLabel.textContent=t('All views')
    hint.innerHTML='<span>'+loc('Drag to look around','Arrastra para mirar')+'</span>'+
      '<span>'+loc('Drag to look · Pinch to zoom','Arrastra para mirar · Pellizca para acercar')+'</span>'+
      '<span>'+loc('RS  Look     ·     LT / RT  Zoom','RS  Mirar     ·     LT / RT  Zoom')+'</span>'
    saveButton.title=t('Save photograph')+' (P)'
    $('lookBack').title=t('Previous view')+' (←)'
    $('lookNext').title=t('Next view')+' (→)'
    $('lookIndex').title=t('All views (G)')
    for(const [id,key] of [
      ['lookExit','Escape'],['lookIndex','G'],['lookBack','ArrowLeft'],['lookNext','ArrowRight'],
      ['lookReset','0'],['lookMusic','N'],['lookSave','P'],['lookHide','H'],['playReel','T']
    ])$(id).setAttribute('aria-keyshortcuts',key)
  }
  function setLight(value,announce=false){
    sky=mod(value,lights.length)
    const label=loc(lights[sky][1],lights[sky][2])
    lightLabel.textContent=label
    lightButtons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===sky)))
    lightBar.dataset.hour=String(sky)
    if(announce&&lightLabel.offsetWidth===0)notify(label,1200)
    dirty=true
  }
  function setRail(value){
    rail=clamp(value,0,100)
    travel.valueAsNumber=rail
    travel.style.setProperty('--track',rail+'%')
    dirty=true
  }
  function setZoom(value){
    zoom=clamp(value,.82,3.75)
    zoomLabel.textContent=zoom.toFixed(1).replace('.',loc('.',','))+'×'
    $('lookIn').disabled=zoom>=3.75
    $('lookOut').disabled=zoom<=.82
    dirty=true
  }
  travel.step='.01'
  travel.oninput=()=>setRail(travel.valueAsNumber)
  travel.ondblclick=()=>setRail(50)
  travel.onchange=()=>{if(!travel.matches(':focus-visible'))travel.blur()}
  travel.addEventListener('keydown',e=>{
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1}[e.code]
    if(!delta)return
    e.preventDefault()
    setRail(rail+delta*(e.shiftKey?10:2))
  })
  function reset(){
    yaw=pitch=0
    setZoom(1);setRail(50)
  }
  function select(id){
    index=Number.isFinite(id)?mod(Math.trunc(id),views.length):0
    const [name,,,,,,note]=views[index]
    title.textContent=name
    caption.textContent=language()==='es'?(captionsES[name]??note):note
    title.dataset.long=String(name.length>16)
    $('photoCount').textContent=book.count(index)
    category.textContent=book.category()
    category.hidden=!category.textContent
    reset()
  }
  function pose(){
    const p=vantage(index,rail/100,aspect())
    p.t=drawTime
    p.sky=sky
    p.yaw+=yaw
    p.pitch=clamp(p.pitch+pitch,-1.45,1.46)
    p.fov=clamp(p.fov/zoom,8,92)
    return p
  }
  function turn(u,v){
    yaw=mod(yaw+u+Math.PI,Math.PI*2)-Math.PI
    const base=vantage(index,rail/100,aspect()).pitch
    pitch=clamp(base+pitch+v*direction(),-1.45,1.46)-base
    dirty=true
  }
  function resize(){
    dirty=true;lastTick=null
    tour.invalidate()
  }
  function showControls(hide){
    stage.classList.toggle('minimal',hide)
    $('lookHide').setAttribute('aria-pressed',String(hide))
  }
  function toggleControls(){showControls(!stage.classList.contains('minimal'))}
  function showBook(){if(free()){pointers.clear();showControls(false);book.open(index,sky)}}
  function playTour(){if(free()){pointers.clear();showControls(false);tour.begin()}}

  // Capture the same light, time and lens on a separate high-resolution
  // canvas. The asynchronous readback can finish after the view has changed.
  async function save(){
    if(!free()||saving)return
    const id=index,frame=pose(),token=session,t=messages(language())
    const file='Cuenca-'+two(id+1)+'-'+views[id][0].replaceAll(' ','-')+'.jpg'
    saving=true
    saveButton.disabled=true
    saveButton.setAttribute('aria-busy','true')
    try{
      const canvas=await render(frame,true)
      const ctx=canvas?.getContext('2d')
      if(!ctx||!canvas.width||!canvas.height)throw Error('No capture')
      const size=clamp(canvas.width/95,13,24)
      ctx.save()
      ctx.font=size+'px Barlow, sans-serif'
      ctx.textAlign='right';ctx.fillStyle='#fffef1e6'
      ctx.shadowColor='#09151c';ctx.shadowBlur=3
      ctx.fillText('Aftershock  /  Cuenca, Ecuador     •     '+t(credit),canvas.width-size,canvas.height-size,canvas.width-2*size)
      ctx.restore()
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.976))
      if(!blob)throw Error('No JPEG')
      saveImage(blob,file)
      if(session===token)notify(loc('Photo ready','Foto lista')+'   ·   '+canvas.width+' × '+canvas.height,1700)
    }catch{
      if(session===token)notify(loc('Could not export the photo. Try again.','No se pudo guardar la foto. Inténtalo de nuevo.'))
    }finally{
      saveButton.disabled=false
      saveButton.removeAttribute('aria-busy')
      saving=false;resize()
    }
  }
  function open(id=0){
    session++
    book.close()
    tour.reset()
    pointers.clear()
    enter()
    stage.hidden=false
    book.reset();labels();tour.mute()
    showControls(false)
    elapsed=drawTime=lag=0
    setLight(clamp(Math.round(options().clock??0),0,2))
    select(id)
    resize()
  }
  function close(keyboard=true){
    if(stage.hidden)return
    session++
    book.close()
    tour.reset()
    pointers.clear()
    showControls(false)
    stage.hidden=true
    leave(!!keyboard)
  }
  $('lookExit').onclick=e=>close(e.detail===0)
  $('lookBack').onclick=()=>book.step(index,-1)
  $('lookNext').onclick=()=>book.step(index,1)
  $('lookIndex').onclick=showBook
  $('lookOut').onclick=()=>setZoom(zoom*.81)
  $('lookIn').onclick=()=>setZoom(zoom*1.235)
  $('lookReset').onclick=reset
  saveButton.onclick=save
  $('lookHide').onclick=toggleControls

  // One-finger rotation and a two-finger pinch share a moving midpoint,
  // avoiding a yaw discontinuity when one of the fingers is released.
  function gesture(){
    const [a,b]=pointers.values()
    if(!b)return a
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  scene.addEventListener('pointerdown',e=>{
    if(!free()||e.button!==0||pointers.size>1)return
    e.preventDefault()
    scene.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  for(const name of ['lostpointercapture','pointercancel','pointerup'])scene.addEventListener(name,e=>pointers.delete(e.pointerId))
  scene.addEventListener('pointermove',e=>{
    if(!free()||!pointers.has(e.pointerId))return
    const old=gesture()
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const next=gesture()
    if(old.span>12&&next.span>12)setZoom(zoom*next.span/old.span)
    const scale=Math.PI*pose().fov*sensitivity()/(180*Math.max(1,innerHeight))
    turn(scale*(next.x-old.x),scale*(next.y-old.y))
  })
  scene.addEventListener('wheel',e=>{
    if(!free())return
    e.preventDefault()
    const scale=e.deltaMode===2?innerHeight:e.deltaMode===1?16:1
    setZoom(zoom*Math.exp(-e.deltaY*scale*(e.ctrlKey?.006:.00125)))
  },{passive:false})
  scene.addEventListener('dblclick',()=>{if(free())reset()})
  document.addEventListener('visibilitychange',()=>{pointers.clear();lastTick=null})

  const actions={
    Escape:()=>close(true),ArrowLeft:()=>book.step(index,-1),ArrowRight:()=>book.step(index,1),
    KeyG:showBook,KeyT:playTour,KeyH:toggleControls,Digit0:reset,Numpad0:reset,
    KeyN:tour.toggleMusic,KeyL:()=>setLight(sky+1,true),KeyP:save,
    Equal:()=>setZoom(zoom*1.235),Minus:()=>setZoom(zoom*.81)
  }
  const aliases={ArrowDown:'Minus',ArrowUp:'Equal',NumpadSubtract:'Minus',NumpadAdd:'Equal'}
  const padKeys={
    a:'KeyG',b:'Escape',x:'KeyP',y:'KeyL',left:'ArrowLeft',right:'ArrowRight',up:'Equal',down:'Minus',
    lb:'ArrowLeft',rb:'ArrowRight',ls:'KeyN',rs:'Digit0',select:'KeyH',start:'KeyT'
  }
  function key(e){
    if(stage.hidden||book.visible||e.defaultPrevented)return
    if(tour.active)return tour.key(e)
    if(e.shiftKey&&e.code.startsWith('Arrow')){
      e.preventDefault()
      const step=pose().fov*.0015*sensitivity()
      const dx=e.code==='ArrowLeft'?1:e.code==='ArrowRight'?-1:0
      const dy=e.code==='ArrowUp'?1:e.code==='ArrowDown'?-1:0
      turn(dx*step,dy*step)
      return
    }
    if(e.code==='KeyA'||e.code==='KeyD'){
      e.preventDefault()
      setRail(rail+(e.code==='KeyA'?-1:1)*(e.shiftKey?10:2))
      return
    }
    const code=aliases[e.code]||e.code
    const act=actions[code]
    if(!act)return
    e.preventDefault()
    if(!e.repeat||code.startsWith('Arrow')||code==='Equal'||code==='Minus')act()
  }
  function pad(name,pressed,stick={}){
    if(!pressed||stage.hidden||book.visible)return
    // The menu handler also converts held left-stick axes to D-pad taps.
    if(['left','right','up','down'].includes(name)&&Math.max(Math.abs(stick.x||0),Math.abs(stick.y||0))>=.57)return
    if(tour.active)return tour.pad(name)
    actions[padKeys[name]]?.()
  }
  function axis({x=0,y=0,rx=0,ry=0,zoom:wheel=0},dt){
    if(!free())return
    dt=clamp(dt,0,.1)
    if(wheel)setZoom(zoom*Math.exp(wheel*dt*1.07))
    const offset=Math.abs(x)>Math.abs(y)?x:-y
    if(offset)setRail(rail+offset*dt*36)
    if(!rx&&!ry)return
    const speed=Math.min(2.5,pose().fov*.035)*sensitivity()*dt
    turn(-rx*speed,-ry*speed)
  }
  function draw(now=performance.now()){
    if(stage.hidden||book.visible)return
    if(tour.active)return tour.draw(now,sky)
    if(animate()&&!options().reduced){
      const dt=lastTick===null?0:clamp(now-lastTick,0,100)
      lastTick=now;elapsed+=dt/1000;lag+=dt
      if(lag>=1000/24){dirty=true;lag%=1000/24}
    }else lastTick=null
    if(!dirty)return
    drawTime=elapsed
    dirty=render(pose(),false)===false
  }
  return {open,close,key,draw,resize,pad,axis,mute:tour.mute}
}
