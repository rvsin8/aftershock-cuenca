import {$,qa,q,flag,icon,back,keycap,mod,toast,credit} from './common.js'
import {keysOriginal,preset,keyName,allowed,padNames} from './preferences.js'

const section=(id,label,body)=>'<div class="cfg-group" id="'+id+'"><span class="caps">'+label+'</span>'+body+'</div>'
const wrap=(cls,b)=>'<div class="'+cls+'">'+b+'</div>'
const small=(val,desc)=>'<div><strong>'+val+'</strong><small>'+desc+'</small></div>'
const setting=(k,val,desc,control)=>'<div class="cfg-row" data-name="'+k+'">'+small(val,desc)+control+'</div>'
const registry=(loc)=>({
 play:loc('Play','Juego'),display:loc('Display','Pantalla'),audio:loc('Audio','Sonido'),controls:loc('Controls','Controles'),credits:loc('Credits','Créditos')
})
const symbols={play:'runner',display:'expand',audio:'speaker',controls:'keyboard',credits:'star'}
const labels=(loc)=>({
 run:loc('Forward','Avanzar'),left:loc('Left','Izquierda'),right:loc('Right','Derecha'),back:loc('Backpedal','Retroceder'),
 jump:loc('Jump, pull up, launch','Saltar, subir, soltarse'),grab:loc('Grab / focus','Agarrar / enfocar'),slide:loc('Slide / crouch','Deslizarse / agacharse'),
 sprint:loc('Sprint','Correr'),camera:loc('Camera','Cámara'),map:loc('Map','Mapa'),journal:loc('Postcards','Postales'),day:loc('Time of day','Hora del día'),retry:loc('Retry','Reintentar')
})
export function configuration(a){
 const {p,loc,ui}=a
 let origin='home',tab='play',device='keys',binding=null
 function leave(){
    if(binding){cancel();return}
    if(origin==='overlay')a.backOverlay()
    else if(origin==='missions')a.missions()
    else a.home()
 }
 function cancel(){
    if(!binding)return false
    const b=$('bind-'+binding)
    if(b){
      b.classList.remove('waiting')
      b.textContent=keyName(p.keys[binding],p.lang==='es')
    }
    binding=null
    return true
 }
 function bind(code){
    if(!binding)return false
    if(code==='Escape')return cancel()
    if(!allowed(code)){
      toast(loc('Choose a letter, number, Shift, Ctrl, Tab or Space. F, H and M are reserved.','Elige una letra, número, Mayús, Ctrl, Tab o espacio. F, H y M están reservadas.'))
      return true
    }
    const k=binding
    const prev=Object.keys(p.keys).find(x=>p.keys[x]===code)
    if(prev&&prev!==k){
      p.keys[prev]=p.keys[k]
      $('bind-'+prev).textContent=keyName(p.keys[prev],p.lang==='es')
      toast(loc('Swapped with ','Se cambió por ')+labels(loc)[prev])
    }
    p.keys[k]=code
    cancel();a.save();a.cue('pin')
    return true
 }
 function fields(){
   const onoff=[[false,loc('Off','No')],[true,loc('On','Sí')]]
   const list={
    play:[
     ['lang',loc('Language','Idioma'),loc('Interface and in-game cues','Interfaz y avisos en el juego'),[['en','English'],['es','Español']]],
     ['storm',loc('Rainy nights','Noches de lluvia'),loc('Night lighting and rain on all three escape routes.','Luz nocturna y lluvia en las tres rutas de escape.'),onoff],
     ['auto',loc('Auto-run','Carrera automática'),loc('Run without holding forward. Always on for touch.','Corre sin mantener pulsado. Siempre activo en pantalla táctil.'),onoff],
     ['hints',loc('Action prompts','Avisos de acción'),loc('Show timing cues in Guided and Standard.','Muestra cuándo saltar en Con ayuda y Normal.'),onoff],
     ['shake',loc('Camera shake','Sacudidas de cámara'),loc('Impact, aftershocks and head movement.','Impactos, réplicas y movimientos de cabeza.'),0,100,5,'%'],
     ['reduced',loc('Reduced motion','Reducir movimiento'),loc('Disable shake and menu transitions.','Desactiva las sacudidas y las transiciones del menú.'),onoff],
     ['contrast',loc('High contrast','Alto contraste'),loc('Darken the background of in-game text.','Oscurece el fondo de los textos del juego.'),onoff]
    ],
    display:[
     ['quality',loc('Graphics','Gráficos'),loc('Balanced adapts to your frame rate. Ultra favors detail.','Equilibrado se ajusta al rendimiento. Ultra prioriza el detalle.'),[['economy',loc('Performance','Rendimiento')],['balanced',loc('Balanced','Equilibrado')],['ultra','Ultra']]],
     ['scale',loc('Render resolution','Resolución 3D'),loc('Scale 3D views. The interface stays sharp.','Cambia la resolución 3D y conserva la nitidez de la interfaz.'),55,115,5,'%'],
     ['edges',loc('Edge smoothing','Suavizado de bordes'),loc('Auto softens jagged edges where needed. Native uses your device’s default.','Auto suaviza bordes cuando hace falta. Nativo usa el ajuste del dispositivo.'),[['auto','Auto'],['native',loc('Native','Nativo')],['smooth',loc('Enhanced','Mejorado')]]],
     ['limit',loc('Frame limit','Límite de cuadros'),loc('A lower limit may save battery power.','Un límite bajo puede ahorrar batería.'),[0,30,60,90,120].map(v=>[v,v?v+' FPS':loc('Display rate','Monitor')])],
     ['walkFov',loc('Walking field of view','Campo visual al caminar'),loc('Adjust the camera angle while exploring.','Ajusta el ángulo de la cámara al explorar.'),50,90,1,'°'],
     ['frameTime',loc('Performance counter','Rendimiento en pantalla'),loc('Frame rate and internal 3D resolution.','Cuadros por segundo y resolución interna.'),onoff]
    ],
    audio:[
     ['muted',loc('Mute all','Silenciar todo'),loc('Press M to toggle at any time.','Pulsa M para activar o silenciar.'),onoff],
     ['music',loc('Music','Música'),loc('Original score and walking themes.','Banda sonora y música del paseo.'),0,100,1,'%'],
     ['effects',loc('Sound effects','Efectos de sonido'),loc('City ambience, impacts, footsteps and menus.','Ambiente, impactos, pisadas y menús.'),0,100,1,'%']
    ],
    controls:[
     ['sensitivity',loc('Look sensitivity','Sensibilidad de la vista'),loc('Drag, swipe and right stick.','Ratón, pantalla táctil y palanca derecha.'),25,200,5,'%'],
     ['invert',loc('Invert vertical look','Invertir eje vertical'),loc('While exploring and taking photographs.','Al explorar y al sacar fotos.'),onoff],
     ['haptics',loc('Controller vibration','Vibración del mando'),loc('On supported gamepads.','Para mandos compatibles.'),onoff]
    ]
   }
   return list[tab]||[]
 }
 function renderFields(focus){
   let output=''
   const items=fields()
   for(const [k,label,desc,options,hi,step,suf] of items){
     if(Array.isArray(options)){
       const optionsHTML='<button data-cycle id="opt-'+k+'" aria-label="'+label+'">'+icon('left')+'<b>'+options.find(v=>v[0]===p[k])[1]+'</b>'+icon('right')+'</button>'
       output+=setting(k,label,desc,optionsHTML)
     }else{
       output+=setting(k,label,desc,'<label class="cfg-slider"><input type="range" min="'+options+'" max="'+hi+'" step="'+step+'" value="'+p[k]+'" aria-label="'+label+'" id="opt-'+k+'"><b>'+p[k]+suf+'</b></label>')
     }
   }
   if(tab==='controls')output+=section('bindings',loc('Keyboard bindings','Teclas')+icon('keyboard'),
     wrap('keyGrid',Object.entries(labels(loc)).map(([k,v])=>'<div>'+v+'<button class="bind" id="bind-'+k+'" aria-label="'+v+'">'+keyName(p.keys[k],p.lang==='es')+'</button></div>').join('')))
   if(tab==='credits')output=wrap('creditsText',
      section('place',loc('An independent game demo','Demo de juego independiente'),
       '<h3>Aftershock · Cuenca</h3><p>'+loc('A fictional earthquake in a reconstruction of central Cuenca, Ecuador. The map uses meters. Interiors, elevations and escape paths are artistic interpretations.','Un sismo ficticio en una recreación del centro de Cuenca, Ecuador. El mapa usa metros. Interiores, alturas y rutas de escape son interpretaciones artísticas.')+'</p>')+
      section('musicTitles',loc('Original music','Música original'),
       '<h3>Ocho portales &nbsp; / &nbsp; Luz del Tomebamba &nbsp; / &nbsp; Sobre las tejas</h3><p>'+loc('Look for the opening melody in the cathedral choir book.','Busca la melodía inicial en el libro del coro de la Catedral.')+'</p>')+
      section('sources',loc('Sources and licenses','Fuentes y licencias'),
       '<p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">'+credit+'</a> · ODbL 1.0</p>'+
       '<p>three.js · MIT &nbsp; / &nbsp; Barlow &amp; Barlow Condensed · SIL OFL 1.1</p>'+
       '<p>'+loc('Full license terms are included in this file.','Los textos de las licencias están incluidos en el archivo.')+'</p>'))
   const box=$('cfgBody')
   box.innerHTML=output
   box.scrollTop=0
   for(const [k,label,desc,options,hi,step,suf] of items){
     const el=$('opt-'+k)
     if(Array.isArray(options)){
       const cycle=dir=>{
         p[k]=options[mod(options.findIndex(v=>v[0]===p[k])+dir,options.length)][0]
         a.save(k)
         if(k==='lang'){settings(origin,tab,k);return}
         q('b',el).textContent=options.find(v=>v[0]===p[k])[1]
         if(k==='haptics'&&p.haptics)ui.vibrate(.4,130)
       }
       el.addEventListener('cycle',e=>{cycle(e.detail);a.cue('hover')})
       el.onclick=e=>cycle(e.detail&&e.clientX<el.getBoundingClientRect().left+el.clientWidth*.3?-1:1)
     }else{
       const sync=()=>{
         p[k]=+el.value
         el.nextElementSibling.textContent=p[k]+suf
         el.style.setProperty('--pct',(p[k]-options)/(hi-options)*100+'%')
       }
       sync()
       el.oninput=()=>{sync();a.save(k)}
       el.onchange=()=>a.cue('pin')
     }
   }
   if(tab==='controls')for(const k of Object.keys(keysOriginal)){
      const btn=$('bind-'+k)
      btn.onclick=()=>{
        const same=binding===k;cancel()
        if(same)return
        binding=k;btn.classList.add('waiting')
        btn.textContent=loc('Press key','Pulsa tecla')
        btn.focus({preventScroll:true})
      }
      btn.onblur=cancel
   }
   $('resetTab').hidden=tab==='credits'
   $('cfgMemo').textContent=tab==='controls'?loc('Select a key to rebind it. Esc cancels.','Elige una tecla para cambiarla. Esc cancela.'):
     loc('Saved on this device when local storage is available.','Se guarda en este dispositivo si hay almacenamiento local.')
   qa('#cfgTabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)))
   if(focus)ui.select($('opt-'+focus))
 }
 function settings(from='home',which='play',focus){
   a.mode('settingsPage')
   origin=from;tab=which;binding=null
   $('settingsPage').innerHTML=wrap('shell cfgShell',
     '<header>'+back(loc('Back','Volver'),'cfgBack')+'<span class="location">'+flag+'Cuenca &nbsp; / &nbsp; Ecuador</span><button class="plain" id="guideLink">'+icon('dpad')+loc('How to play','Cómo jugar')+'</button></header>'+
     '<h2>'+loc('Settings','Ajustes')+'</h2>'+
     wrap('cfgMain','<nav class="settingsMenu" id="cfgTabs">'+Object.entries(registry(loc)).map(([k,v])=>'<button data-tab="'+k+'">'+icon(symbols[k])+v+icon('right')+'</button>').join('')+'</nav><div id="cfgBody" class="scroll"></div>')+
     '<footer class="route-controls"><p id="cfgMemo"></p><button class="plain" id="resetTab">'+icon('restart')+loc('Reset section','Restablecer sección')+'</button></footer>')
   $('cfgBack').onclick=leave
   $('guideLink').onclick=()=>guide('settingsPage')
   $('resetTab').onclick=()=>{
     const was=p.lang
     for(const [k] of fields())if(k!=='lang')p[k]=preset[k]
     if(tab==='controls')p.keys={...keysOriginal}
     if(tab==='play')p.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
     a.save('reset')
     renderFields()
     toast(loc('Section reset','Ajustes restablecidos'))
   }
   for(const b of qa('#cfgTabs button'))b.onclick=()=>{
     tab=b.dataset.tab;cancel();renderFields()
     if(ui.pad)ui.select(q('#cfgBody button,#cfgBody input,#cfgBody a')||b)
   }
   renderFields(focus)
   if(!focus)ui.select(q('#cfgTabs button[aria-pressed=true]'))
 }
 let returnTo
 function guide(from='missions',method){
   returnTo=from
   if(from!=='settingsPage')origin=from
   a.mode('guide')
   device=method||(ui.pad?'pad':ui.touch?'touch':'keys')
   const pad=device==='pad',touch=device==='touch'
   const k=id=>touch?'':keycap(pad?padNames[id]:keyName(p.keys[id],p.lang==='es'),pad)
   const extraKey=(keys,controller,touchKey='')=>touch?touchKey:keycap(pad?controller:keys,pad)
   const row=(label,input,tap)=>'<div class="guideRow"><span>'+label+'</span>'+(touch?'<b>'+tap+'</b>':'<div>'+input+'</div>')+'</div>'
   const hold=loc('Hold','Mantén')
   const jump=loc('Jump','Salta')
   const grab=loc('Grab','Agarra')
   const swipe=loc('Swipe','Desliza el dedo')
   const first=section('runnerGuide',icon('runner')+loc('Escape','Huida'),
      row(loc('Run forward','Correr'),p.auto?loc('Auto','Auto'):hold+k('run'),loc('Auto','Auto'))+
      row(loc('Dodge','Esquivar'),k('left')+k('right'),loc('Arrows','Flechas'))+
      row(loc('Jump / pull up','Saltar / subir'),k('jump'),jump)+
      row(loc('Grab in midair','Agarrar en el aire'),k('grab'),grab)+
      row(loc('Launch from bar','Soltarse de la barra'),k('jump'),jump)+
      row(loc('Slide','Deslizarse'),k('slide'),loc('Slide','Deslízate'))+
      row(loc('Pause','Pausa'),extraKey('Esc','Start'),icon('pause')))
   const second=section('walkGuide',icon('walk')+loc('Explore','Explorar'),
      row(loc('Walk','Caminar'),pad?k('run'):k('run')+k('left')+k('back')+k('right'),loc('Left thumb','Pulgar izquierdo'))+
      row(loc('Look around','Mirar'),pad?keycap('RS',true):loc('Drag / arrows','Arrastra / flechas'),swipe)+
      row(loc('Sprint','Correr'),hold+k('sprint'),loc('Full tilt','Al máximo'))+
      row(loc('Map / travel','Mapa / viajar'),k('map'),icon('mapIcon'))+
      row(loc('Travel journal','Diario de viaje'),k('journal'),icon('book'))+
      row(loc('Camera','Cámara'),k('camera'),icon('photo'))+
      row(loc('Time of day','Hora del día'),k('day'),icon('sun')))
   $('guide').innerHTML=wrap('shell guideShell',
     '<header>'+back(loc('Back','Volver'),'guideBack')+'<span class="location">'+flag+'Cuenca &nbsp; / &nbsp; Ecuador</span><span class="caps">'+loc('Controls','Controles')+'</span></header>'+
     wrap('guideHead','<h2>'+loc('How to play','Cómo jugar')+'</h2><nav class="settingsMenu cfgHorizontal">'+
     [['keys','keyboard',loc('Keys','Teclas')],['pad','dpad',loc('Gamepad','Mando')],['touch','cross',loc('Touch','Táctil')]].map(([id,s,t])=>'<button data-input="'+id+'" aria-pressed="'+(device===id)+'">'+icon(s)+t+'</button>').join('')+'</nav>')+
     wrap('guideGrid scroll',first+second)+
     '<footer class="route-controls"><p>'+loc('Jump at the gold cue. Grab in midair, then jump again to pull up or launch.','Salta al ver la señal dorada. Agárrate en el aire y vuelve a saltar para subir o impulsarte.')+'</p><button class="plain" id="guideRebind">'+icon('settings')+loc('Remap keys','Cambiar teclas')+'</button></footer>')
   $('guideBack').onclick=guideBack
   $('guideRebind').onclick=()=>settings(origin,'controls')
   for(const b of qa('[data-input]'))b.onclick=()=>guide(returnTo,b.dataset.input)
   ui.select(q('#guide [aria-pressed="true"]'))
 }
 function guideBack(){if(returnTo==='settingsPage')settings(origin,tab);else leave()}
 return {settings,guide,guideBack,bind,leave,cancel,get waiting(){return !!binding}}
}
