import {messages} from './language.js'
import {moveCue,courses,levels} from './race.js'
import {clamp,mix,relativeTime,two} from './common.js'
import {keyName,keysOriginal,padNames} from './preferences.js'
export const clock=relativeTime

// The HUD stays at the display resolution. The WebGL surface has an
// independent resolution budget and may be busy on a background thread.
export function hud(c,m,options={}){
 const {film=false,mobile=false,language='en',pad=false,controlTop=1,race=null,prefs={},safe}=options
 const es=language==='es',t=messages(language)
 let {width:w,height:h}=c.canvas
 c.clearRect(0,0,w,h)
 if(!m)return
 const s=w/h>=1?Math.min(w/1280,h/685):Math.min(w/510,h/800)
 w/=s;h/=s
 const narrow=w/h<1,wide=w/h>2.12
 const side=narrow?18:Math.max(32,w*.027,(safe?.left||0)*w)
 const top=narrow?21:Math.max(26,h*.042,(safe?.top||0)*h)
 const gold=prefs.contrast?'#fff033':'#ffbd3c',ink=prefs.contrast?'#041015':'#04151cde'
 const ivory='#fffaf0',faint='#d3e2e5',teal='#89f5d4'
 const {status,section,d,t:time,pace,elapsed,end}=m
 const route=race?.route??(m.south?2:m.roof?1:0)
 const {hurdles,speed,length,zones,checkpoints}=courses[route]
 const keys=prefs.keys||keysOriginal
 const progress=clamp(d/length)
 const xpad=narrow?20:28
 const mode=race?.preview?(es?'VER TRAMO':'SECTION PREVIEW'):race?.replay?(es?'RÉCORD PERSONAL':'PERSONAL BEST'):race?.demo?(es?'RECORRIDO':'REPLAY'):race?.practice>=0?(es?'PRÁCTICA':'PRACTICE'):null
 c.save();c.scale(s,s)
 function box(x,y,width,height,color){
   c.fillStyle=color;c.fillRect(x,y,width,height)
 }
 function cut(x,y,width,height,color,skew=5){
   c.beginPath();c.moveTo(x+skew,y);c.lineTo(x+width+skew,y)
   c.lineTo(x+width,y+height);c.lineTo(x,y+height);c.closePath()
   c.fillStyle=color;c.fill()
 }
 function label(txt,x,y,sz,color=ivory,align='left',font='Strong',maxW=2000){
   c.font=sz+'px '+font+',sans-serif'
   c.textBaseline='middle';c.textAlign=align;c.fillStyle=color
   c.fillText(txt,x,y,maxW)
 }
 function badge(x,y,r,color,second=ink){
   c.save();c.translate(x,y);c.rotate(Math.PI*.25)
   box(-r,-r,2*r,2*r,color);box(-r+2,-r+2,2*r-4,2*r-4,second)
   box(-r*.42,-r*.42,r*.84,r*.84,color)
   c.restore()
 }
 function shadow(opacity){
   c.shadowColor='rgba(0,6,9,'+opacity+')';c.shadowBlur=opacity?6*s:0;c.shadowOffsetY=opacity?1.25*s:0
 }
 function cue({action,tip,active,bar}){
   if(m.auto&&action==='run')return
   let key=action?pad?padNames[action]:keyName(keys[action],es):''
   let line=t(tip)
   if(action==='run')line=pad?(es?'Avanza para correr':'Push forward to run'):(es?'Mantén para correr':'Hold to run')
   if(mobile){
     key=''
     if(action==='jump'&&tip==='Pull up')line=t('Tap Jump to pull up')
     if(action==='jump'&&tip==='Release now')line=t('Tap Jump to release')
     if(action==='jump'&&tip==='Launch now')line=t('Tap Jump to launch')
   }
   const height=narrow?59:57,keySize=narrow?21:20,fontSize=narrow?25:24
   const tap=mobile||pad
   c.font=keySize+'px Strong'
   const kw=key?Math.max(30,18+c.measureText(key.toUpperCase()).width):0
   line=line.toUpperCase()
   c.font=fontSize+'px Strong'
   const tw=c.measureText(line).width
   const bw=Math.min(w-46,38+tw+(kw?kw+16:0))
   let x=(w-bw)/2
   const y=mobile?Math.min(h*controlTop-height-13,narrow?h*.66:h*.72):h-Math.max(59,h*.092)-height
   const fill=active?gold:ink,fg=active?'#071b22':ivory
   c.save()
   c.shadowColor='#00101545';c.shadowBlur=12*s;c.shadowOffsetY=4*s
   cut(x,y,bw,height,fill,5)
   c.shadowColor='transparent'
   if(kw){
     cut(x+16,y+11,kw,height-22,fg,2)
     label(key.toUpperCase(),x+17+kw/2,y+height/2+1,keySize,active?gold:'#10242d','center')
   }
   label(line,x+bw/2+(kw?kw/2+7:2),y+height/2+1,fontSize,fg,'center','Strong',bw-kw-31)
   cut(x,y+height-3,bw,3,active?'#b07526':'#f2f4e130',.3)
   cut(x,y+height-3,bw*clamp(bar),3,active?'#fff6dd':gold,.3)
   c.restore()
 }
 const edge=c.createRadialGradient(w*.5,h*.42,h*.18,w*.5,h*.43,Math.hypot(w,h)*.57)
 edge.addColorStop(0,'#00121900');edge.addColorStop(.6,'#02101506');edge.addColorStop(1,'#000b15a1')
 box(0,0,w,h,edge)
 if(status==='fail'){
   box(0,0,w,h,'rgba(160,39,10,'+(.31*Math.exp(-end*3))+')')
 }else if(status==='win'&&film){
   c.globalAlpha=clamp(end*3.2)
   box(0,h*.36,w,h*.27,'#061820da')
   label(es?'¡A SALVO!':'ESCAPED',w/2,h*.477,76,ivory,'center','Impacta')
   label(length+' M     /     '+clock(elapsed,language)+' S',w/2,h*.565,22,gold,'center')
 }else if(race?.countIn>0){
   const time=race.countIn/.62,n=Math.ceil(time)
   const x=w*.5,y=h*.445,r=narrow?53:49
   c.save()
   c.fillStyle=ink
   c.beginPath();c.arc(x,y,r+6,0,Math.PI*2);c.fill()
   c.strokeStyle='#e3fcf638';c.lineWidth=3
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
   c.strokeStyle=gold;c.lineWidth=5
   c.beginPath();c.arc(x,y,r,-Math.PI*.5,Math.PI*(-.5+2*(time-n+1)));c.stroke()
   label(String(n),x-2,y,63,ivory,'center','Impacta')
   cut(x-75,y+r+19,146,34,ink)
   label(es?'PREPÁRATE':'GET READY',x,y+r+37,20,gold,'center')
   c.restore()
 }else if(status==='intro'||status==='ready'){
   const x=side,y=mobile?h*.64:h-(narrow?238:117)
   if(time<5.46||status==='intro'){
     c.save();c.globalAlpha=clamp(Math.min(time*4,(5.46-time)*3))
     cut(x,y,247,62,ink,5)
     cut(x,y,4,31,gold,2.5);cut(x-1.25,y+31,4,15.5,'#4089ce',1.25);cut(x-2.5,y+46.5,4,15.5,'#ee5046',1.25)
     label('CUENCA    /    ECUADOR',x+22,y+20,20)
     label(['CATEDRAL NUEVA','SANTA ANA','CUENCA SUR'][route]+'    ·    '+(prefs.storm?'20:42':route===2?'18:15':'15:42'),x+22,y+43,15,gold)
     c.restore()
   }
   if(!mobile&&time>=4.75){
     const start=moveCue(m)
     if(start)cue(start)
   }
 }else if(status==='run'){
   const bw=narrow?234:302,bh=narrow?47:46
   const center=narrow?w*.64:w*.5
   const x=side,y=top
   cut(x,y,bw,bh,ink)
   cut(x,y,47,bh,gold)
   label(two(section+1),x+26,y+bh*.51,27,'#071b21','center','Impacta')
   label(t(zones[section]).toUpperCase(),x+62,y+bh*.51+1,narrow?18:19,ivory,'left','Strong',bw-61-(narrow?72:100))
   label(clock(elapsed,language),x+bw-12,y+bh*.51+1,narrow?19:23,gold,'right','Strong')
   for(let i=0;i<checkpoints.length;i++){
     const x1=(bw+1)*checkpoints[i]/length
     const x2=(bw+1)*(checkpoints[i+1]??length)/length
     const filled=clamp(((bw+1)*progress-x1)/(x2-x1))
     cut(x+x1-1,y+bh,x2-x1-2,3.2,'#1e2e32dd',.7)
     if(filled)cut(x+x1-1,y+bh,filled*(x2-x1-2),3.2,gold,.7)
   }
   shadow(.84)
   if(mode)label(mode,x+1,y+68,17,ivory)
   if(race?.preview&&race.slowdown<1){
     shadow(0)
     cut(x,y+84,123,29,ink,3)
     label(es?'CÁMARA LENTA':'SLOW MOTION',x+61,y+99,17,gold,'center')
     shadow(.84)
   }
   if(!narrow){
     badge(center,y+12,10,ivory,'#11616b')
     label(Math.max(0,Math.ceil(length-d))+' M',center,y+40,22,ivory,'center','Impacta')
     if(!mobile&&prefs.hints!==false){
       const velocity=m.action==='swing'?m.swingVelocity:pace*speed
       const yy=h-57
       label(two(Math.round(velocity*3.6)),x,yy-7,46,ivory,'left','Impacta')
       label('KM/H',x+54,yy-1,16,ivory)
       for(let i=0;i<13;i++)cut(x+i*7,yy+17,5,7,velocity>i*speed/13?gold:'#ffffff4f',2)
     }
   }else{
     label(Math.ceil(length-d)+' M',x+bw+26,y+bh*.5+1,23,ivory,'left','Impacta')
   }
   const age=elapsed-(race?.sectionTime||0)
   const delta=race?.delta?.()
   if(delta!=null&&(!section||age>=1.8)){
     shadow(0)
     const color=delta<0?teal:delta>0?gold:ivory
     const name=es?'RÉCORD':'BEST'
     const time=(delta>0?'+':'')+clock(delta,language)
     cut(x,y+55,127,30,ink,3)
     label(name,x+11,y+71,15,faint)
     label(time,x+121,y+71,18,color,'right','Strong',63)
     shadow(.84)
   }
   if(race&&section>Math.max(0,race.practice)&&age<1.8&&!mode){
      c.save();c.globalAlpha=clamp(Math.min(age*12,(1.8-age)*3))
      const v=race.earlier?.splits?.[section]
      const delta=v?race.sectionTime-v:0
      const limit=two(section+1)+' / '+two(checkpoints.length)
      const name=race.pace==='expert'?(es?'TRAMO':'SECTION'):(es?'CONTROL':'CHECKPOINT')
      label(name+'   '+limit,x+3,y+70,17,ivory)
      if(v)label((delta>0?'+':'')+clock(delta,language),x+bw-8,y+71,20,delta<0?teal:gold,'right')
      c.restore()
   }
   shadow(0)
   if((race?.pace!=='expert'||m.demo||race?.practice>=0)&&(race?.preview||prefs.hints!==false||m.status==='ready'||m.guided)){
     const instruction=moveCue(m)
     if(instruction)cue(instruction)
   }
 }
 if(film){
   shadow(.79)
   label(t('Map data © OpenStreetMap contributors'),w-side,h-17,12,'#f0f0e5ce','right','Barlow')
 }
 c.restore()
}
