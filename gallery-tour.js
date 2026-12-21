import {$,q,icon,clamp,two} from './common.js'
import {dolly,duration,sequence} from './tour-path.js'
import scoreURL from './music/luz.mp3'

const changes=[]
let start=0
for(const [,length] of sequence){changes.push(start);start+=length}
const stamp=t=>Math.floor(t/60)+':'+two(Math.floor(t%60))

// One audio element for the continuous music button and the non-looping
// film. Playback may be unavailable, in which case a monotonic clock still
// drives every camera cut and seek. Pause both clocks on tab suspension.
export function galleryTour({render,finish,options,loc,notify,toggleMute}){
  const stage=$('look'),panel=$('reel'),music=$('lookMusic'),volume=$('reelMute')
  const bar=document.createElement('div')
  bar.id='reelControls'
  bar.innerHTML='<button id="pauseReel">'+icon('pause')+'</button>'+
    '<input id="reelSeek" type="range" min="0" max="'+duration+'" step=".01" value="0">'+
    '<span id="reelTimer"></span>'
  panel.appendChild(bar)
  const pause=$('pauseReel'),seek=$('reelSeek'),timer=$('reelTimer')
  const title=$('reelTitle'),progress=$('reelProgress')
  let audio=null,playing=false,token=0,reel=null
  const gain=()=>clamp((options().music??68)/100)
  const muted=()=>!!options().muted
  function describe(button,label,command,image){
    button.title=label+' ('+command+')'
    button.setAttribute('aria-label',label)
    q('use',button).setAttribute('href','#'+image)
  }
  function mute(){
    const quiet=muted()
    if(audio){audio.volume=gain();audio.muted=quiet}
    const on=playing&&!quiet&&gain()>0
    const label=quiet?loc('Turn on music','Activar música'):
       on?loc('Pause Luz del Tomebamba','Pausar Luz del Tomebamba'):loc('Play Luz del Tomebamba','Reproducir Luz del Tomebamba')
    describe(music,label,'N',quiet?'mute':on?'pause':'scoreIcon')
    music.setAttribute('aria-pressed',String(on))
    describe(volume,quiet?loc('Unmute audio','Activar sonido'):loc('Mute audio','Silenciar'),'M',quiet?'mute':'speaker')
  }
  function play(on){
    const request=++token
    playing=on
    if(on){
      audio??=new Audio(scoreURL)
      audio.loop=!reel
      mute()
      if(document.hidden)return
      audio.play().catch(e=>{
        if(request!==token||e.name==='AbortError')return
        playing=false
        mute()
        notify(loc('Music is unavailable.','La música no está disponible.'))
      })
    }else{
      audio?.pause()
      mute()
    }
  }
  function toggleMusic(){
    if(reel)return
    if(gain()===0){notify(loc('Music volume is set to zero.','El volumen de la música está en cero.'));return}
    if(muted()){toggleMute();play(true)}
    else play(!playing)
  }
  function controls(){
    if(!reel)return
    const stopped=reel.paused
    describe(pause,stopped?loc('Resume tour','Continuar recorrido'):loc('Pause tour','Pausar recorrido'),
      loc('Space','Espacio'),stopped?'playIcon':'pause')
    panel.classList.toggle('held',stopped)
    seek.setAttribute('aria-label',loc('Tour position','Posición del recorrido'))
  }
  function begin(){
    if(reel||stage.hidden)return
    stage.classList.remove('minimal')
    stage.classList.add('touring')
    panel.hidden=false
    progress.style.transform='scaleX(0)'
    title.textContent=''
    audio??=new Audio(scoreURL)
    audio.currentTime=0
    reel={paused:false,time:0,tick:performance.now(),frame:-1,shot:-1,id:0,lastAudio:0,quiet:0}
    controls();play(true)
    pause.focus({preventScroll:true})
  }
  function end(){
    if(!reel)return
    const {id}=reel
    reel=null
    play(false)
    audio.currentTime=0
    stage.classList.remove('touring')
    panel.hidden=true
    finish(id)
  }
  function reset(){
    end()
    play(false)
    if(audio)audio.currentTime=0
  }
  function hold(){
    if(!reel)return
    reel.paused=!reel.paused
    reel.tick=performance.now()
    play(!reel.paused)
    controls()
  }
  function scrub(time){
    if(!reel)return
    reel.time=clamp(time,0,duration-.015)
    audio.currentTime=reel.time
    reel.lastAudio=reel.time;reel.quiet=0
    reel.tick=performance.now()
    reel.frame=-1
  }
  function skip(dir){
    const i=Math.max(0,reel.shot)
    scrub(changes[clamp(i+dir,0,changes.length-1)])
  }
  function invalidate(){if(reel)reel.frame=-1}
  function draw(now,sky){
    if(!reel||document.hidden)return
    // Real audio is the preferred reference. If decoding or playback is
    // unavailable the film can still run to the final frame in silence.
    const dt=Math.max(0,now-reel.tick)/1000
    reel.tick=now
    if(!reel.paused){
      const t=reel.time+dt
      const seeked=audio.currentTime
      reel.quiet=seeked===reel.lastAudio?reel.quiet+dt:0
      reel.lastAudio=seeked
      reel.time=playing&&!audio.paused&&!audio.seeking&&seeked>0&&reel.quiet<.35&&Math.abs(t-seeked)<.45?
        Math.max(reel.time,seeked):t
      if(reel.time>=duration||audio.ended)return end()
    }
    const t=reel.time
    if(reel.frame>=0&&t-reel.frame<1/34)return
    const force=reel.frame<0
    reel.frame=t
    const aspect=innerWidth/innerHeight
    const {p,id,k,label}=dolly(t,aspect)
    const change=k!==reel.shot
    if(change)title.textContent=label
    reel.id=id;reel.shot=k
    seek.valueAsNumber=t
    timer.textContent=stamp(t)+' / '+stamp(duration)
    seek.setAttribute('aria-valuetext',timer.textContent)
    progress.style.transform='scaleX('+t/duration+')'
    bar.style.setProperty('--progress',t/duration*100+'%')
    if(options().reduced){
       if(!force&&!change)return
       const still=dolly(changes[k]+sequence[k][1]*.5,aspect).p
       render({...still,sky},false)
    }else render({...p,sky},false)
  }
  function key(e){
    if(!reel)return
    const action={
      Escape:end,KeyT:end,Space:hold,ArrowLeft:()=>skip(-1),ArrowRight:()=>skip(1),
      Home:()=>scrub(0),End:()=>scrub(changes.at(-1))
    }[e.code]
    if(!action)return
    e.preventDefault()
    if(!e.repeat||e.code.startsWith('Arrow'))action()
  }
  function pad(name){
    if(!reel)return
    const action={
      a:hold,b:end,x:toggleMute,start:hold,left:()=>skip(-1),right:()=>skip(1),
      lb:()=>skip(-1),rb:()=>skip(1)
    }[name]
    action?.()
  }
  document.addEventListener('visibilitychange',()=>{
    if(stage.hidden)return
    if(reel)reel.tick=performance.now()
    if(document.hidden)audio?.pause()
    else if(playing)play(true)
  })
  seek.oninput=()=>scrub(seek.valueAsNumber)
  music.onclick=toggleMusic
  volume.onclick=toggleMute
  pause.onclick=hold
  $('stopReel').onclick=end
  return {begin,end,reset,mute,toggleMusic,invalidate,draw,key,pad,get active(){return !!reel}}
}
