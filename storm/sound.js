// Sound from the balcony. Separate loop periods for the roofs, water in the
// gutter, the roadway and the clock keep the same pattern from repeating.
export function sound(ctx,destination,startTime=ctx.currentTime){
  let seed=0x7cf9e1a2
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const noise=()=>2*roll()-1
  const sources=[]
  function loop(buffer,offset=0,rate=1){
    const src=ctx.createBufferSource()
    src.buffer=buffer
    src.loop=true
    src.playbackRate.value=rate
    sources.push([src,offset])
    return src
  }
  function route(source,level,pan){
    const volume=ctx.createGain(),point=ctx.createStereoPanner()
    volume.gain.value=level
    point.pan.value=pan
    source.connect(volume).connect(point).connect(destination)
    return {gain:volume.gain,pan:point.pan}
  }
  function sway(param,period,depth){
    const wave=ctx.createOscillator(),gain=ctx.createGain()
    wave.frequency.value=1/period
    gain.gain.value=depth
    wave.connect(gain).connect(param)
    sources.push([wave])
  }
  function eq(from,type,f,q=.707){
    const filter=ctx.createBiquadFilter()
    filter.type=type
    filter.frequency.value=f
    filter.Q.value=q
    from.connect(filter)
    return filter
  }

  // Low hiss of distant roofs, a brighter awning on the left, and the
  // intermittent, wider wash of tyres on cobbles below.
  const water=ctx.createBuffer(1,54173,24000)
  const white=water.getChannelData(0)
  for(let i=0;i<white.length;i++)white[i]=noise()
  function wash(rate,lo,hi,volume,angle,period){
    const l=loop(water,roll()*water.duration,rate)
    const damp=eq(eq(l,'highpass',lo),'lowpass',hi)
    const level=route(damp,volume,angle)
    sway(level.gain,period,volume*.23)
    sway(damp.frequency,period*1.65,hi*.14)
    return level
  }
  wash(1.02,384,3900,.042,-.86,6.745)
  wash(.901,442,3600,.041,.87,8.937)
  wash(.837,107,1450,.093,.09,18.92)
  wash(.968,1450,6580,.012,-.62,2.46)
  wash(1.167,1670,7220,.010,.69,3.812)
  wash(.694,49,260,.199,-.19,12.08)
  const road=wash(.774,201,903,.086,.06,6.8)
  sway(road.pan,11.26,.52)
  sway(road.gain,11.26,.056)

  // Damped resonant modes. Recursive oscillators keep sample generation
  // inexpensive on a phone even when the clock sustains for many seconds.
  function ring(data,sr,at,hz,level,decay,attack){
    const step=2*Math.PI*hz/sr
    const a=Math.exp(-1/(sr*decay)),b=Math.exp(-1/(sr*attack))
    const c=Math.cos(step),s=Math.sin(step)
    let x=level,y=0,rise=1
    const first=Math.floor(at*sr),end=Math.min(data.length,first+Math.ceil(sr*decay*6))
    for(let i=first;i<end;i++){
      data[i]+=y*(1-rise)
      const nx=a*(x*c-y*s)
      y=a*(x*s+y*c)
      x=nx
      rise*=b
    }
  }
  // Tiny independent impacts on metal and occasional larger close drips.
  // Different fixed resonances on opposite sides suggest two surfaces.
  for(const side of [-1,1]){
    const sr=16000
    const drops=ctx.createBuffer(1,Math.floor(sr*(20.53+side*1.323)),sr)
    const d=drops.getChannelData(0)
    let t=.011
    while(t<drops.duration-.25){
      const weight=roll()**5
      const level=.012+weight*.077
      const tone=side<0?966:1487
      const freq=tone*(.84+.29*roll())
      const time=.003+weight*.009
      ring(d,sr,t,freq,level*.43,time,.0004)
      ring(d,sr,t,freq*2.32,level*.26,time*.66,.00035)
      if(weight>.76)ring(d,sr,t,side<0?558:791,.014,.033,.002)
      const from=Math.floor(sr*t)
      let envelope=level
      for(let j=0;j<260;j++){
        d[from+j]+=noise()*envelope
        envelope*=.977
      }
      t+=.005+roll()**2*.191
    }
    const near=route(loop(drops),.91,.71*side)
    sway(near.pan,side<0?7.78:12.50,.23)
  }

  // Cast bronze. The hum, prime, minor third, quint and nominal decay
  // independently. Split partials beat gently as the bell turns.
  const sr=12000
  const peals=ctx.createBuffer(1,sr*32,sr)
  const bells=peals.getChannelData(0)
  for(const [time,level] of [[.82,1],[5.31,.75]]){
    for(const [ratio,strength,decay] of [
      [.501,.036,2.4],[1,.041,2.1],[1.005,.015,1.7],
      [1.191,.021,1.47],[1.498,.015,1.06],[2.003,.033,1.18],
      [2.011,.011,1.04],[2.68,.008,.77],[3.013,.015,.56],
      [4.16,.004,.38],[5.44,.003,.18]
    ]){
      ring(bells,sr,time,222*ratio,level*strength,decay,.028)
      ring(bells,sr,time+.087+roll()*.082,222.19*ratio,level*strength*.36,decay*1.15,.097)
    }
  }
  const chime=loop(peals)
  route(chime,1,.21)
  const echo=ctx.createDelay(.5)
  echo.delayTime.value=.271
  chime.connect(echo)
  route(eq(echo,'lowpass',746),.32,-.67)

  // Low rolling thunder arriving by multiple paths across the valley.
  const storm=ctx.createBuffer(1,sr*23,sr)
  const rumble=storm.getChannelData(0)
  for(const [at,duration,volume,cut] of [[5.99,5.2,.094,.062],[6.48,2.6,.088,.087],[7.18,5.9,.066,.046],[8.04,3.8,.051,.037],[17.3,4.9,.061,.071]]){
    let last=0,slow=0,low=0,surge=1,target=1
    const samples=duration*sr
    for(let j=0;j<samples;j++){
      if(j%1001===0)target=roll()+.25
      surge+=(target-surge)*.002
      last+=(noise()-last)*cut
      slow+=(last-slow)*cut
      low+=(slow-low)*.017
      const k=j/samples
      const env=Math.min(1,k*19)*(1-k)**2
      rumble[Math.floor(sr*at)+j]+=volume*env*surge*(slow-low)*6
    }
  }
  const distant=route(loop(storm),1,0)
  sway(distant.pan,8.4,.41)
  const when=Math.max(ctx.currentTime,startTime)
  for(const [src,offset] of sources){
    if(offset===undefined)src.start(when)
    else src.start(when,offset)
  }
  return ()=>{for(const [src] of sources)src.stop()}
}
