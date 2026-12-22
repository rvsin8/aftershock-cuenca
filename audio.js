import {sound as rainSound} from './storm/sound.js'
import {warmSound,soundtrack} from './sound.js'
import {createSoundscape,prepareSoundscape} from './soundscape.js'
import high from './music/high.mp3'
import south from './music/south.mp3'

const scores=[null,{url:high,duration:48},{url:south,duration:67.2}]

async function decodeSource(ctx,url){
  const encoded=url.slice(url.indexOf(',')+1)
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
  else{
    const raw=atob(encoded)
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  // Decode at the music's original rate. Decoding the 67.2 s loop
  // directly at 44.1 kHz cuts off its final sample in Chromium. Let the
  // source resample at playback, also limiting PCM on studio interfaces.
  let decoder=ctx
  if(ctx.sampleRate!==48000){
    try{decoder=new OfflineAudioContext(2,1,48000)}catch{}
  }
  return decoder.decodeAudioData(bytes.buffer)
}
const later=task=>(window.requestIdleCallback||((fn)=>setTimeout(fn,100)))(task,{timeout:2600})

export function gameSound(p){
  let air,rainLevel=0
  function rainVolume(){
    if(!ctx||!air)return
    const vol=mode==='home'?1.12:mode==='missions'?.36:mode==='play'&&p.storm?rainLevel:0
    air.gain.setTargetAtTime(effects()*vol,ctx.currentTime,.12)
  }
  let ctx,ambience,foley,routeMix,mode='home'
  let cached,wanted,race,track,tail
  const loading=new Map()
  const music=()=>p.muted?0:p.music*.01
  const effects=()=>p.muted?0:p.effects*.01

  // The race clock lives independently of the decoder and sound sources.
  // A paused run has a frozen offset, even if no buffer has arrived yet.
  const clock=()=>ctx?ctx.currentTime:performance.now()/1000
  const position=()=>race.offset+(race.anchor===null?0:Math.max(0,clock()-race.anchor))

  function unlock(){
    try{
      if(!ctx){
        const offset=race&&position()
        ctx=new (window.AudioContext||window.webkitAudioContext)()
        routeMix=ctx.createGain()
        routeMix.gain.value=.58*music()
        routeMix.connect(ctx.destination)
        air=ctx.createGain();air.gain.value=0;air.connect(ctx.destination)
        later(()=>{try{rainSound(ctx,air)}catch{}})
        ambience=createSoundscape(ctx)
        ambience.mode(mode)
        if(race){
          race.offset=offset
          if(race.anchor!==null)race.anchor=clock()
          attach()
        }
        apply()
        if(!race&&mode==='home')ambience.cue('title')
      }
      if(!document.hidden&&ctx.state!=='running')ctx.resume().catch(()=>{})
    }catch{}
  }
  function cue(s){ambience?.cue(s)}
  function apply(){
    if(!ctx)return
    rainVolume()
    ambience.volume(music(),effects())
    routeMix.gain.setTargetAtTime(.58*music(),ctx.currentTime,.022)
    foley?.level(effects()*.96)
    syncSong()
  }
  function fade(voice,seconds){
    const t=ctx.currentTime,gain=voice.gate.gain,value=gain.value
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(value,t)
    gain.linearRampToValueAtTime(0,t+seconds)
    voice.source.stop(t+seconds+.005)
  }
  function silence(seconds=.016){
    if(tail){fade(tail,.016);tail=null}
    if(!track)return
    fade(track,seconds)
    if(seconds>.016)tail=track
    track=null
  }
  function syncSong(){
    if(!ctx)return
    if(!race?.route||race.finished||race.anchor===null||!music()){
      if(track||!music())silence()
      return
    }
    if(track)return
    if(race.route!==cached?.route){prepareRoof(race.route);return}
    const {buffer,duration}=cached
    const source=ctx.createBufferSource(),gate=ctx.createGain()
    const voice=track={source,gate}
    source.buffer=buffer
    source.loop=true
    // Most decoders honor the gapless tag. Some include LAME's 1,105
    // samples of leading delay and the padding in the last frame.
    const lead=buffer.duration-duration>=1104/48000?1105/48000:0
    source.loopStart=lead
    source.loopEnd=Math.min(lead+duration,buffer.duration)
    source.connect(gate).connect(routeMix)
    source.onended=()=>{
      if(tail===voice)tail=null
      if(track===voice)track=null
      source.disconnect()
      gate.disconnect()
    }
    const t=ctx.currentTime
    gate.gain.value=0
    gate.gain.setValueAtTime(0,t)
    gate.gain.linearRampToValueAtTime(1,t+.016)
    source.start(t,lead+position()%(source.loopEnd-lead))
  }
  function prepareRoof(route=1){
    route=+route
    const score=scores[route]
    if(!ctx||!score)return
    wanted=route
    if(cached?.route===route)return
    // Share pending work across retries and keep a single decoded score.
    // A slower, obsolete request can never replace a later selection.
    if(!loading.has(route))loading.set(route,decodeSource(ctx,score.url).then(buffer=>{
      if(wanted!==route)return
      cached={route,buffer,duration:score.duration}
      if(race?.route===route)syncSong()
    }).catch(()=>{}).finally(()=>loading.delete(route)))
    return loading.get(route)
  }
  function pause(value){
    if(!race||race.finished||value===(race.anchor===null))return
    if(value)race.offset=position()
    race.anchor=value?null:clock()
    foley?.pause(value)
    syncSong()
  }
  function stop(){
    race=null
    silence()
    foley?.stop();foley=null
  }
  function attach(){
    if(!ctx||race.finished)return
    foley=soundtrack(ctx,{roof:race.route===1,south:race.route===2,volume:effects()*.96})
    if(race.running)foley.event('run')
    if(race.anchor===null)foley.pause(true)
  }
  function begin(route,offset=0){
    stop()
    route=+route||0
    wanted=route
    if(!route)cached=null
    race={route,offset,anchor:0,finished:false,running:false}
    attach()
    race.anchor=clock()
    apply()
  }
  function event(name,t,side,distance){
    if(!race||race.finished||race.anchor===null)return
    foley?.event(name,undefined,side,distance)
    if(name==='run')race.running=true
    if(name==='win'||name==='fail'){
      race.finished=true
      silence(.36)
    }
  }
  function scene(next){
    if(!race&&next==='walk'){wanted=0;cached=null}
    mode=next
    rainVolume()
    ambience?.mode(next)
  }
  function update(pose){ambience?.update(pose)}
  function weather(pose){
    const v=pose.exterior||pose.d>62?.66:.117
    if(rainLevel!==v){rainLevel=v;rainVolume()}
  }
  function visibility(){
    if(!ctx)return
    if(document.hidden)ctx.suspend().catch(()=>{})
    else unlock()
  }
  document.addEventListener('visibilitychange',visibility)
  for(const type of ['pointerdown','keydown','touchend'])document.addEventListener(type,unlock,{capture:true,passive:true})
  // Overlap the local worker with the loading screen. No output device or
  // gesture is needed. The game may await this promise before the first run.
  const ready=warmSound()??Promise.resolve(true)
  later(prepareSoundscape)
  return {scene,cue,weather,apply,update,begin,stop,event,pause,unlock,prepareRoof,ready}
}
