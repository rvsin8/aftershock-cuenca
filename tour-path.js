import {vantage,views} from './views.js'

// Dotted quarter = 60. Cuts land on the beats. Numbers in the first
// column refer to cameras in the gallery. Each track is a real 3D move,
// shared with the offline film. A reversed interval reverses the dolly.
export const sequence=[
  [0,4,.04,.98],
  [1,2,.32,.81],
  [2,2,.52,.86],
  [5,2,.51,.13],
  [16,2,.08,.88],
  [4,2,.04,.48],
  [3,2,.19,.72],
  [27,2,.17,.95],
  [26,1,.15,.52],
  [43,1,.29,.60],
  [38,2,.19,.82],
  [45,1,.76,.29],
  [49,1,.31,.64],
  [33,1,.64,.31],
  [20,1,.30,.53],
  [13,2,.19,.93],
  [29,4,.02,.97]
]
export const duration=sequence.reduce((s,r)=>s+r[1],0)
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v))
const smooth=t=>t*t*(3-2*t)
export function dolly(time,aspect=16/9){
  time=clamp(time,0,duration-.000001)
  let start=0,k=0
  for(;k<sequence.length-1&&start+sequence[k][1]<=time;k++)start+=sequence[k][1]
  const [id,length,first,last]=sequence[k]
  const u=clamp((time-start)/length)
  const eased=u*.78+smooth(u)*.22
  const p=vantage(id,first+(last-first)*eased,aspect)
  if(id===2||id===5){
     // Cut through the circular window. Its two sides have slightly different
     // rose tracery and sizes. Centre the mullions and match apparent diameters.
     const out=id===2
     p.x=out?-1.98*(1-u):2.18*u
     p.d=out?86-u*4.61:50.2-u*3.4
     p.y=out?18.11-.27*u:17.54-u*1.2
     const dest=out?66.17:64.96
     p.yaw=Math.atan2(p.x,dest-p.d)
     p.pitch=Math.atan2((out?17.84:17.54)-p.y,Math.hypot(p.x,dest-p.d))
     const r=out?3.115:3.86
     const diameter=out?.484+.299*eased:.783-.206*eased
     p.fov=360/Math.PI*Math.atan(r/(Math.abs(p.d-dest)*diameter)) + Math.max(0,1.13-aspect)*21
  }
  if(id===27)p.fov+=4.8
  if(id===33)p.fov+=4
  if(id===1)p.pitch+=.022
  p.t=time
  return {p,id,k,u,label:views[id][0]}
}

// This layer is saved only on the exported architectural film. The interactive
// version instead keeps the user's own controls over a clean view.
export function titles(c,time,frame){
  let W=c.canvas.width,H=c.canvas.height
  c.save();c.scale(W/1920,H/1080)
  const fade=(lo,hi,v)=>smooth(clamp((v-lo)/(hi-lo)))
  const {u,k}=frame
  const first=k===0,last=k===sequence.length-1
  const shade=c.createLinearGradient(0,493,0,1080)
  shade.addColorStop(0,'rgba(0,0,0,0)')
  shade.addColorStop(1,first||last?'rgba(3,10,14,.8)':'rgba(3,11,16,.14)')
  c.fillStyle=shade;c.fillRect(0,493,1920,587)
  const ink='#fffdf4',gold='#ffc040'
  function text(str,x,y,font,color){
    c.fillStyle=color;c.font=font;c.fillText(str,x,y)
  }
  if(first||last){
    c.save()
    c.globalAlpha=fade(0,.156,u)*(1-fade(.853,.994,u))
    if(first){
      c.translate(102,928+16*(1-fade(0,.23,u)))
      c.fillStyle='#ffd20a';c.fillRect(0,-149,38,13)
      c.fillStyle='#1658ac';c.fillRect(0,-136,38,6.5)
      c.fillStyle='#e83c39';c.fillRect(0,-129.5,38,6.5)
      text('C U E N C A     /     E C U A D O R',60,-127,'27px Strong',ink)
      text('AFTER',-5,0,'148px Title',ink)
      text('SHOCK',c.measureText('AFTER').width-6,0,'148px Title',gold)
      text('Catedral Nueva and Parque Calderón',0,54,'33px Barlow',ink)
    }else{
      c.translate(102,903)
      text('H I S T O R I C    C E N T E R',0,-91,'24px Strong',gold)
      text('CUENCA, ECUADOR',-3,0,'103px Title',ink)
      text('Music    /    Luz del Tomebamba',0,49,'27px Barlow',ink)
      text('Map data © OpenStreetMap contributors    /    openstreetmap.org/copyright',0,86,'23px Barlow','#edeae3')
    }
    c.restore()
  }
  c.globalAlpha=1-fade(0,.46,time)*fade(duration,duration-.44,time)
  c.fillStyle='#05090c';c.fillRect(0,0,1920,1080)
  c.restore()
}
