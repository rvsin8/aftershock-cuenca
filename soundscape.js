// Sound for the menu and the city before the earthquake. The game owns
// the AudioContext. Changing scenes fades an ensemble without suspending
// the context used by escape foley or a recording made with the tour.
import bankURI from './soundscape-bank.mp3'
import {bankRate,clips} from './soundscape-data.js'
import {arrangement,sequence,fingering} from './soundscape-score.js'

const {abs,cos,sin,hypot,min,max}=Math
const clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v))
function smooth(a,b,x){
  const u=clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}
let prepared
async function decode(context){
  const encoded=bankURI.slice(bankURI.indexOf(',')+1)
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
  else{
    const raw=atob(encoded)
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  const buffer=await context.decodeAudioData(bytes.buffer)
  const channel=buffer.getChannelData(0)
  let peak=0
  for(let i=1;i<buffer.sampleRate*.142;i++){
    if(abs(channel[i])>abs(channel[peak]))peak=i
  }
  // A leading calibration pulse compensates for gapless vs padded MP3
  // decoders, including when the device resamples to 44.1 or 48 kHz.
  const delay=peak/buffer.sampleRate-.06
  const minDuration=Math.max(...Object.values(clips).map(([start,n])=>start+n))/bankRate+delay
  if(abs(delay)>.07||buffer.duration<minDuration-.001)throw Error('Incomplete soundscape bank')
  return {buffer,delay}
}

// Predecode at the native bank rate for a fixed 13.0 MB PCM allocation,
// independent of the device rate. This needs no autoplay permission and
// can run at idle before the player has touched a menu item.
export function prepareSoundscape(){
  if(!prepared&&globalThis.OfflineAudioContext){
    try{
      prepared=decode(new OfflineAudioContext(1,1,bankRate)).catch(()=>null)
    }catch{}
  }
  return prepared||Promise.resolve(null)
}

// One shared stereo room. Independent scattering left and right follows
// the first five returns. Shorter, brighter early energy gives way to a
// long warm decay in the nave. The outdoor sends are deliberately small.
function vaultResponse(context){
  const rate=context.sampleRate
  const impulse=context.createBuffer(2,Math.round(rate*2.23),rate)
  const random=sequence(8172)
  let seed=92381
  const short=Math.exp(-1/(.116*rate)),long=Math.exp(-1/(.398*rate))
  const lo=1-Math.exp(-8100/rate),hi=1-Math.exp(-35180/rate)
  for(let side=0;side<2;side++){
    const out=impulse.getChannelData(side)
    let b=0,a=0,bass=0,h=1,l=1,total=0
    const onset=Math.round(.023*rate),diffuse=Math.round(.071*rate)
    const width=1/(diffuse-onset)
    for(let i=onset;i<out.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)|0
      const x=seed/2147483648
      b+=(x-b)*lo
      a+=(x-a)*hi
      bass+=(b-bass)*lo*.052
      const u=i<diffuse?(i-onset)*width:1
      const value=(.72*h*a+l*(b-bass))*u*u*(3-2*u)
      out[i]=value
      total+=value*value
      l*=long
      h*=short
    }
    const scale=.342/Math.sqrt(total*rate/48000)
    for(let i=0;i<out.length;i++)out[i]*=scale
    for(const [at,level] of [[.021,.18],[.048,-.142],[.079,.113],[.121,.092],[.193,-.051]]){
      out[Math.round(rate*(at+random(-.0032,.0032)))]+=level
    }
  }
  return impulse
}

// Local coordinates in metres. Positive x is south, positive d is east.
// For yaw zero the player faces east with south at their right shoulder.
function hear(p){
  const {x,d,y=1.64,yaw=0,pitch=0,exterior}=p
  const c=cos(yaw),s=sin(yaw),cp=cos(pitch),sp=sin(pitch)
  const portal=(1-smooth(2.6,8,abs(x)))*smooth(55,63,d)*(1-smooth(66,75,d))
  const indoor=exterior?.5*portal:1-.5*portal
  function relative(a,b,up=1.6,near=4,far=30){
    const dx=a-x,dd=b-d,dy=up-y
    const dist=hypot(dx,dd,dy)
    const r=max(dist,1.4)
    const bearing=(dx*c+dd*s)/r
    const face=clamp(.5+.5*((dd*c-dx*s)*cp+dy*sp)/r)
    return {
      level:(1-smooth(near,far,dist))*(.81+.19*face),
      pan:.84*bearing*smooth(.33,2.4,dist),
      cut:1600+face*9050+4600*(1-smooth(4,53,dist)),
      dist
    }
  }
  return {indoor,relative}
}
function blend(sources){
  let pan=0,cut=0,total=0,level=0
  for(const a of sources){
    const w=a.level*a.level
    pan+=w*a.pan
    cut+=w*a.cut
    total+=w
    level=max(level,a.level)
  }
  return {level,pan:total?pan/total:0,cut:total?cut/total:5300}
}
function guessSurface(p){
  if(!p.exterior)return abs(p.x)<2.45&&p.d< -8.26?'carpet':'marble'
  if(abs(p.x+61.2)<3.6&&abs(p.d-117.53)<3.5)return 'wood'
  if(abs(p.d-71)<2.6||abs(p.d-168)<2.7)return 'cobbles'
  return 'stone'
}

export function createSoundscape(context){
  let dead=false,requested='quiet',session,bank,interval,pending
  let musicLevel=1,effectsLevel=1
  let bellAt=-Infinity,bellVisit=false
  let listener={x:0,d:0,y:1.64,yaw:Math.PI,exterior:false}
  const last={home:0,walk:0}
  const now=()=>context.currentTime
  const random=sequence(340273)
  const voices=new Map()
  const at=(parameter,value,seconds)=>{
    parameter.setTargetAtTime(value,now(),seconds)
  }
  function gain(to,value=1){
    const g=context.createGain()
    g.gain.value=value
    if(to)g.connect(to)
    return g
  }
  const ceiling=context.createWaveShaper()
  ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
    const x=i/1024-1
    return abs(x)<.65?x:Math.sign(x)*(.65+.295*Math.tanh((abs(x)-.65)/.295))
  })
  ceiling.connect(context.destination)
  const highpass=context.createBiquadFilter()
  highpass.type='highpass'
  highpass.frequency.value=33
  highpass.Q.value=-.1
  highpass.connect(ceiling)
  const master=gain(highpass,.92)
  const send=context.createConvolver()
  send.normalize=false
  const room=gain(master,0)
  send.connect(room)
  let roomPending=false
  function openRoom(){
    if(send.buffer)return at(room.gain,1,.166)
    if(roomPending)return
    // Creating and partitioning a long impulse can occupy a frame on
    // the menu thread. Let the direct sound start immediately and bring
    // in reflections during idle time. Offline renders have no idle loop.
    function attach(){
      roomPending=false
      if(dead||!session||context.state==='closed')return
      send.buffer=vaultResponse(context)
      at(room.gain,1,.166)
    }
    if(typeof context.startRendering==='function')attach()
    else{
      roomPending=true
      if(globalThis.requestIdleCallback)requestIdleCallback(attach,{timeout:420})
      else setTimeout(attach,67)
    }
  }
  function pair(output,wetOutput,initial=1){
    const dry=gain(output,initial),wet=gain(wetOutput,initial)
    return {dry,wet,set(value,time=.022){
      if(time){at(dry.gain,value,time);at(wet.gain,value,time)}
      else{dry.gain.value=wet.gain.value=value}
    }}
  }
  const sounds=pair(master,send),music=pair(master,send)
  // Keep sources sharing the same geography on one panner. Environmental
  // loops, street ensembles and one-shot foley use the same room sends.
  function bus(target,reverb=0,spatial=false){
    const post=gain(target.dry)
    const wet=gain(target.wet,reverb)
    post.connect(wet)
    let input=post
    let pan,filter
    if(spatial){
      pan=context.createStereoPanner()
      filter=context.createBiquadFilter()
      filter.type='lowpass'
      filter.Q.value=-.55
      input=filter
      filter.connect(pan).connect(post)
    }
    const limit=.46*context.sampleRate
    let level=1,left=0,freq=16000,amount=reverb,first=true
    function move(param,next,previous,tau,tolerance){
      if(first)param.value=next
      else if(abs(next-previous)>tolerance)at(param,next,tau)
      else return previous
      return next
    }
    return {
      input,
      get level(){return level},
      aim(volume,side=0,cut=16000,verb=reverb){
        level=move(post.gain,volume,level,.083,.0015)
        amount=move(wet.gain,verb,amount,.12,.01)
        if(spatial){
          left=move(pan.pan,clamp(side,-1,1),left,.041,.008)
          freq=move(filter.frequency,min(cut,limit),freq,.06,57)
        }
        first=false
      }
    }
  }
  const ui=bus(sounds,.19)
  ui.aim(1.65)
  // Every voice uses a slice of a single decoded buffer. maxRMS is the
  // strongest 320 ms in its source. Level is therefore comparable between
  // different pitches, drum hits, and long attack sounds such as traffic.
  function play(target,key,start,level,rate=1,pan=0,duration=Infinity,loopOffset=-1,owner=session){
    if(dead||!bank||!target||level<=0)return
    const t=max(now(),start)
    const [offset,size,maxRMS]=clips[key]
    const shot=context.createBufferSource(),env=context.createGain()
    const loop=loopOffset>=0
    const end=loop?Infinity:t+min(size/bankRate/rate,duration)
    shot.buffer=bank.buffer
    shot.playbackRate.value=rate
    shot.connect(env)
    const side=pan?context.createStereoPanner():null
    if(side){
      side.pan.value=clamp(pan,-1,1)
      env.connect(side).connect(target.input)
    }else env.connect(target.input)
    const strength=level*(pan?1:Math.SQRT1_2)/maxRMS
    const from=offset/bankRate+bank.delay
    if(loop){
      env.gain.value=strength
      shot.loop=true
      shot.loopStart=from
      shot.loopEnd=from+size/bankRate
    }else{
      const span=end-t
      const release=min(span*.36,key[0]==='o'?.35:key[0]==='q'?.093:.058)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(strength,t+min(span*.12,.0016))
      env.gain.setValueAtTime(strength,end-release)
      env.gain.linearRampToValueAtTime(0,end)
    }
    shot.onended=()=>{
      voices.delete(shot)
      shot.disconnect()
      env.disconnect()
      side?.disconnect()
    }
    voices.set(shot,{owner,end})
    shot.start(t,from+(loop?loopOffset*size/bankRate:0))
    if(!loop)shot.stop(end)
  }
  function stop(owner,when){
    for(const [voice,item] of voices){
      if((owner===null||item.owner===owner)&&item.end>when){
        voice.stop(when)
        item.end=when
      }
    }
  }

  // A listener moving between the square and the cathedral hears only the
  // part of the score that belongs there. Music continues in time when an
  // instrument recedes behind a wall. Never restart a phrase at a doorway.
  function start(name){
    const home=name==='home'
    const acoustic=pair(sounds.dry,sounds.wet,0)
    const score=pair(music.dry,music.wet,0)
    const layers={
      strings:bus(score,.41,!home),
      leader:bus(score,.61,!home),
      rhythm:bus(score,.14,!home),
      air:bus(acoustic)
    }
    const t=now()
    const locations={}
    const events={}
    if(home){
      layers.strings.aim(.98)
      layers.leader.aim(.91)
      layers.rhythm.aim(.72)
      layers.air.aim(.56)
    }else{
      layers.vault=bus(score,.94,true)
      layers.choir=bus(score,.73,true)
      layers.shoes=bus(acoustic,.65)
      for(const [name,wet] of Object.entries({
        crowd:.24,fountain:.18,bird:.34,trees:.11,traffic:.09,bells:.84,cups:.37,kites:.33,candles:.48,dusk:.14
      })){
        layers[name]=bus(acoustic,wet,true)
      }
      Object.assign(locations,{
        bird:[-14,137,7,9,68],trees:[0,109,8,9,52],dusk:[-10,120,.45,4,39],
        traffic:[-70,114,1.2,10,132],bells:[4.22,171.39,17.26,18,211]
      })
      Object.assign(events,{
        bird:t+1.79,trees:t+3.14,traffic:t+5.54,bells:max(t+random(23,43),bellAt+70),dusk:t+.76,
        cups:t+.84,kites:t+1.27,candles:t+.95
      })
    }
    const sheet=arrangement(name)
    const position=last[name]%sheet.duration
    let index=sheet.notes.findIndex(note=>note.time>=position)
    if(index<0)index=sheet.notes.length
    session={
      name,home,acoustic,score,layers,locations,events,sheet,
      begin:t-position,epoch:t-position,index,due:t,adjustAt:t,
      step:.81,foot:1,grounded:true,landing:-1,variant:0,walking:false,
      street:null
    }
    if(!home)locate(session,listener)
    play(layers.air,'air',t,.0136,.937,-.68,Infinity,.071)
    play(layers.air,'air',t,.0136,.794,.68,Infinity,.61)
    if(!home){
      play(layers.fountain,'water',t,.032,.981,-.39,Infinity,.2)
      play(layers.fountain,'water',t,.022,1.056,.43,Infinity,.72)
      play(layers.crowd,'voices',t,.0144,.96,-.42,Infinity,.33)
      play(layers.crowd,'voices',t,.0085,1.12,.35,Infinity,.8)
    }
    acoustic.set(1.62,.17)
    score.set(home?2.67:2.16,.108)
    tick()
    openRoom()
    if(typeof context.startRendering!=='function')interval=setInterval(tick,93)
  }
  function retire(){
    if(!session)return
    clearInterval(interval)
    last[session.name]=max(0,now()-session.begin)
    session.acoustic.set(0,.052)
    session.score.set(0,.049)
    stop(session,now()+.34)
    session=null
    at(room.gain,0,.114)
  }

  function locate(s,p){
    const t=now()
    const l=s.layers
    const {indoor:i,relative:r}=hear(p)
    const o=1-i
    const evening=p.sky===2?1:p.sky===1?.43:0
    const atBook=r(-17.8,17.9,1.3,1.1,15),altar=r(0,-12,5.3,5,74)
    const band=r(-59.56,118,2.04,5,54),coffee=r(-54.65,41.12,1.1,2,17)
    const patio=r(-49,36,2.2,6,27),alley=r(-25.81,40,5.9,7,24)
    const flowers=r(43.99,-17.51,1.4,4,19),market=r(-77.5,79,1.5,3,19)
    const green=r(-19.63,116.6,1.2,21,59)
    const street=blend([green,patio,market,flowers,r(-5,168),r(-28,71)])
    const group=blend([band,patio,flowers,market])
    const near=group.level*o
    const water=r(17,117,1.3,5,26)
    const wax=r(18.91,16.5,1.16,1.6,5.3)
    const indoors=.74*i
    const steps=clamp((p.speed||0)/5)
    l.air.aim(.32+(.52-.1*evening)*o+.21*steps)
    l.shoes.aim(1,0,0,.126+indoors+.21*alley.level*o)
    const gathering=1+evening*(.33*patio.level+.22*alley.level-.31*green.level)
    l.crowd.aim(o*street.level*gathering,street.pan*.76,min(2140,street.cut),.19+.3*alley.level)
    l.fountain.aim(o*water.level,.94*water.pan,water.cut)
    l.cups.aim(o*coffee.level*(1+.23*evening),coffee.pan,coffee.cut)
    l.kites.aim(o*alley.level,alley.pan,alley.cut)
    l.candles.aim(i*wax.level*(1+.53*evening),wax.pan,wax.cut)
    // Crossfade room tone with the street on both sides of the doorway.
    l.vault.aim((.77+.24*altar.level+.13*evening)*i,altar.pan*.42,4800,.85)
    l.choir.aim(i*(.21+.86*atBook.level),atBook.pan*.8,3600+4400*atBook.level,.93)
    const soft=1-.35*i-.29*atBook.level*i
    const spread=.072+.69*near
    const lanterns=o*evening
    l.strings.aim((.54+.44*near)*soft,group.pan*spread,4220+7910*near-900*lanterns,.41+.29*i+.24*lanterns)
    l.leader.aim((.43+.51*near+.09*lanterns)*(1-.61*i),group.pan*spread,3620+8310*near,.55)
    l.rhythm.aim((.43+.43*near)*o*(1-.48*evening),group.pan*spread,4160+5300*near)
    if(s.street){
      const u=clamp((t-s.street.at)/s.street.duration)
      const {a,b}=s.street
      s.locations.traffic=[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),1.4,20,149]
    }
    for(const [id,position] of Object.entries(s.locations)){
      const place=r(...position)
      let vol=place.level
      let cut=place.cut
      if(id==='bells'){
        vol=(.96*vol+.04)*(o+.34*i)
        cut=min(cut,876+8430*o)
      }else if(id==='traffic'){
        vol*=(o+.12*i)*(1-.29*evening)
        cut=min(cut,572+1690*o)
      }else{
        if(id==='dusk')vol*=evening
        if(id==='bird')vol*=1-.62*evening
        vol*=o+.086*i
        cut*=1-.76*i
      }
      l[id].aim(vol,place.pan,cut)
    }
    s.adjustAt=t+.031
  }


  // One-shots are intentionally independent of the musical meter. The
  // longer loops carry air, water and the soft edge of distant voices.
  function surroundings(s,t){
    const {events:e,layers:l,locations:loc}=s
    const {x,d,exterior,sky}=listener
    const pick=choices=>choices[Math.floor(random(0,choices.length))]
    if(exterior&&t>=e.bird){
      const [a,b]=pick([
        [-14,137],[-42,84],[-18,104],[12,118],[9,145],[-48,123],
        [-15,119],[-12,111],[-65,109],[29,117],[-49,37],[43,-17]
      ].filter(([a,b])=>hypot(x-a,d-b)<48).concat([[x+random(-23,23),d+random(-21,21)]]))
      loc.bird=[a,b,random(5,12),10,65]
      const key=sky===2?'coo':pick(['coo','whistle','whistle','trill','coo'])
      const pitch=random(.864,1.12)
      const level=key==='trill'?.0084:key==='whistle'?.011:.0161
      play(l.bird,key,t+.082,level,pitch)
      if(random()<.29)play(l.bird,key,t+2.56,level*.73,pitch*1.021)
      e.bird=t+random(4.1,10.68)*(sky===2?2.61:1)
    }
    if(exterior&&sky&&t>=e.dusk){
      // At dusk, answer the dwindling birds from the hedges, courtyard
      // plants and the quieter side of Plaza de las Flores.
      const beds=[[-14,137],[-42,84],[-18,104],[12,118],[9,145],[-48,123],
                  [-25,111],[-65,109],[-49,37],[44,-17]]
      const sites=beds.filter(([a,b])=>hypot(x-a,d-b)<30)
      if(sites.length){
        const [a,b]=pick(sites)
        loc.dusk=[a,b,.45,4,39]
        play(l.dusk,'dusk',t+.126,.0057,random(.829,1.14))
      }
      e.dusk=t+(sites.length?random(4.79,9.62):1.32)
    }
    if(exterior&&t>=e.trees){
      loc.trees=[x+random(-18,18),d+random(-16,16),random(4,9),6,49]
      play(l.trees,'leaves',t+.088,.0126,random(.74,1.19))
      e.trees=t+random(4.79,9.32)
    }
    if(exterior&&t>=e.traffic){
      // Roads beyond the playable square. A short passing engine moves
      // across the stereo field while its source sample carries Doppler.
      const [a,b]=pick([
        [[-99,175],[-99,46]],[[69,51],[69,179]],
        [[-72,194],[51,194]],[[46,-65],[-81,-65]]
      ].filter(([a,b])=>hypot(x-(a[0]+b[0])*.5,d-(a[1]+b[1])*.5)<105)
       .concat([d<59?[[46,-65],[-81,-65]]:[[-99,175],[-99,46]]]))
      const speed=random(.891,1.18)
      s.street={at:t+.08,a,b,duration:5.69/speed}
      play(l.traffic,'road',s.street.at,.024,speed)
      e.traffic=t+random(10.3,26.17)
    }
    if(exterior&&!bellVisit&&hypot(x-4.22,d-171.39)<13){
      if(t-bellAt>24)e.bells=min(e.bells,t+.49)
      bellVisit=true
    }
    if(t>=e.bells){
      const pitches=Number.isFinite(bellAt)?[.74915,1,.74915]:[1,.74915]
      for(let i=0;i<pitches.length;i++){
        play(l.bells,'bell',t+.061+i*1.93,.061*(i?.82:1),pitches[i],.023)
      }
      bellAt=t
      e.bells=t+random(71,118)
    }
    function nearby(id,key,level,delay,period){
      if(t<e[id]||l[id].level<.19)return
      play(l[id],key,t+delay,level,random(.904,1.081))
      e[id]=t+period*random(.79,1.63)
    }
    nearby('cups','ceramic',.018,.097,7.42)
    nearby('kites','kite',.013,.132,4.38)
    nearby('candles','wick',.008,.15,4.81)
  }
  function movement(s,p){
    const dt=clamp(p.dt||0,0,.24)
    if(!dt)return
    const pace=clamp(p.speed||0,0,9)
    const grounded=p.grounded!==false
    const t=now()+.007
    const floor=clips[p.surface+'0']?p.surface:guessSurface(p)
    const strength=smooth(.16,4.8,pace)
    const shoes=s.layers.shoes
    const strike=(amount,delay=0)=>{
      s.variant=(s.variant+(random()<.5?1:2))%3
      s.foot*=-1
      const key=floor+s.variant
      const volume=amount*random(.88,1.07)*(floor==='carpet'?.75:1)
      play(shoes,key,t+delay,volume,random(.912,1.052)+s.foot*.029+strength*.044,s.foot*.134)
    }
    if(grounded!==s.grounded){
      if(grounded){
        play(shoes,'weight',t,.054,random(.94,1.08))
        strike(.034)
        strike(.023,.074)
        s.landing=t+.151
        s.step=.29
      }else{
        strike(.026)
        play(shoes,'lift',t,.022,random(.92,1.14))
      }
      s.grounded=grounded
    }
    if(grounded&&pace>.16&&t>s.landing){
      // Integrate distance to keep timing independent of the frame rate.
      // Running covers more ground per stride as well as raising cadence.
      s.step+=dt*pace/(.52+.235*pace)
      if(s.step>=1){
        strike(.027+strength*.014)
        s.step%=1
      }
      s.walking=true
    }else if(grounded&&pace<=.16&&s.walking){
      s.step=.81
      s.walking=false
    }
  }
  function tick(){
    const s=session
    if(dead||!s)return
    const t=now()
    if(!s.home&&t>=s.adjustAt)locate(s,listener)
    if(t<s.due)return
    s.due=t+.073
    if(!s.home&&effectsLevel>0)surroundings(s,t)
    const {duration,notes}=s.sheet
    if(t>=s.epoch+duration){
      s.epoch+=duration*Math.floor((t-s.epoch)/duration)
      s.index=0
    }
    // Schedule against the audio clock. Skip any attacks missed while
    // the tab was stalled so they cannot pile up in one loud burst.
    for(;;){
      if(s.index===notes.length){
        if(s.epoch+duration>t+.46)break
        s.epoch+=duration
        s.index=0
      }
      const n=notes[s.index]
      const time=s.epoch+n.time
      if(time>t+.46)break
      s.index++
      const layer=s.layers[n.part]
      if(musicLevel>0&&time>=t-.051&&layer.level>.001){
        play(layer,n.key,time,n.level,n.rate,n.pan,n.length)
      }
    }
  }

  // Short tactile signals stay available when the music slider is at zero.
  // Rewards answer the opening notes on the choir lectern with a cadence.
  let hover=-1
  function cue(name){
    if(dead||effectsLevel<=0||!name)return
    if(!bank){
      if(name!=='hover')pending=name
      return
    }
    const t=now()+.004
    const sound=(key,level,pitch=1,delay=0,pan=0,duration=Infinity)=>{
      play(ui,key,t+delay,level,pitch,pan,duration,-1,null)
    }
    const note=(n,delay,level,pan=0,length=1.36)=>{
      const [key,pitch]=fingering('g',n)
      sound(key,level,pitch,delay,pan,length)
    }
    switch(name){
      case 'hover':
        if(t-hover>=.087){
          hover=t
          sound('click',.0106,random(1.24,1.31))
        }
        break
      case 'confirm':
        sound('click',.023,1)
        note(69,.002,.029,-.04,.38)
        note(74,.069,.026,.088,.41)
        break
      case 'back':
        sound('click',.019,.822)
        note(62,.007,.029,-.09,.39)
        break
      case 'page':
        sound('leaf',.029,random(.924,1.1))
        break
      case 'map':
        sound('leaf',.032,.807)
        sound('tap',.021,1.12,.14,.16)
        break
      case 'pin':
        sound('click',.021,1.17)
        note(81,.011,.031,.08,.39)
        break
      case 'shutter':
        sound('shutter',.052,random(.979,1.028))
        break
      case 'discover':
        sound('tap',.02,.89)
        ;[69,72,74].forEach((n,i)=>note(n,[0,.126,.193][i],.039+.003*i,(i-1)*.19))
        note(62,.193,.036,-.07)
        note(81,.213,.017,.42)
        break
      case 'title':
        sound('bell',.026,.5)
        ;[38,57,65,69,72,74].forEach((n,i)=>note(n,[0,.022,.071,.18,.44,.58][i],.034,.34*sin(i*2.1)))
        break
      case 'complete':
        sound('bombo',.054,.94)
        sound('bell',.031,1,.365)
        ;[50,57,65,69,72,74,77,81].forEach((n,i)=>{
          note(n,[0,.052,.124,.239,.347,.421,.612,.89][i],i===7?.056:.042,.35*sin(i*3.62),2)
        })
        note(38,.89,.052,-.06,2.72)
        note(74,.915,.039,-.26,2)
        break
      case 'error':
        sound('tap',.031,.83)
        sound('tap',.024,.724,.084)
        break
    }
  }
  function mode(name){
    if(dead)return
    name=name==='home'||name==='walk'?name:'quiet'
    if(name===requested)return
    requested=name
    retire()
    if(bank&&name!=='quiet'&&(musicLevel||effectsLevel))start(name)
  }
  function volume(song,effects){
    if(dead)return
    if(Number.isFinite(song))musicLevel=clamp(song)
    if(Number.isFinite(effects))effectsLevel=clamp(effects)
    const first=!bank
    sounds.set(effectsLevel,first?0:.022)
    music.set(musicLevel,first?0:.022)
    const output=(musicLevel||effectsLevel) ? .92 : 0
    if(first)master.gain.value=output
    else at(master.gain,output,.012)
    // Muting both channels also releases the looping sources and the
    // interval. Preserve the location and the score position on resume.
    if(!output)retire()
    else if(bank&&!session&&requested!=='quiet')start(requested)
  }
  function update(p){
    if(dead)return
    if(requested==='walk'&&p){
      listener=p
      if(session&&effectsLevel>0)movement(session,p)
    }
    tick()
  }
  function dispose(){
    if(dead)return
    dead=true
    retire()
    at(master.gain,0,.009)
    stop(null,now()+.06)
    bank=null
    const off=()=>{
      send.disconnect()
      ceiling.disconnect()
    }
    if(context.state!=='running')off()
    else{
      const marker=context.createBufferSource()
      marker.buffer=context.createBuffer(1,1,context.sampleRate)
      marker.onended=off
      marker.start(now()+.069)
    }
  }
  const ready=prepareSoundscape().then(data=>data||decode(context)).then(data=>{
    if(dead)return false
    bank=data
    if(requested!=='quiet'&&(musicLevel||effectsLevel))start(requested)
    if(pending){cue(pending);pending=undefined}
    return true
  },()=>{
    // An unavailable decoder should never block play or the menu.
    return false
  })
  return {mode,volume,update,cue,dispose,ready}
}
