import {$,qa,q,clamp,mod} from './common.js'
const menuKeys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}
const axisKeys=['left','right','up','down']
const actions=['a','b','x','y','lb','rb','lt','rt','select','start','ls','rs','up','down','left','right']
export const visible=node=>!!(node&&!node.disabled&&node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden')
// Remember which keys are physically down. A key held through a crash, a
// pause or the loading screen sends no new keydown when play starts again.
export function heldKeys(){
  const down=new Set()
  document.addEventListener('keydown',e=>{if(!e.metaKey&&!e.altKey)down.add(e.code)},true)
  // macOS omits the keyup of any key released while Command is down.
  document.addEventListener('keyup',e=>{if(e.key==='Meta')down.clear();else down.delete(e.code)},true)
  addEventListener('blur',()=>down.clear())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)down.clear()})
  return down
}
export function navigatorUI({getMode,focusRoot,activity,feedback,onPress,lost}){
  let kind=matchMedia('(pointer:coarse)').matches?'touch':'keys'
  let focus=null,active=null
  let pad=-1,prior=Array(actions.length).fill(false),repeat=0,direction=''
  const axis={x:0,y:0,rx:0,ry:0,zoom:0}
  function type(next){
    if(next===kind)return
    kind=next;document.body.classList.toggle('mobile',next==='touch')
    document.body.classList.toggle('pad',next==='pad')
    if(next==='pointer'||next==='touch')setHighlight(null)
    activity(next)
  }
  function setHighlight(el){
    if(focus&&focus!==el)focus.classList.remove('padfocus')
    focus=el
    focus?.classList.toggle('padfocus',kind==='pad')
  }
  function choose(el,activate=true,sound=true){
    if(!el||el.disabled)return
    const list=el.closest('.mainlinks')
    if(list)for(const b of list.children)b.classList.toggle('chosen',b===el)
    if(activate){
       setHighlight(el)
       el.focus({preventScroll:true})
       el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    }
    if(active!==el&&sound)feedback('hover')
    active=el
  }
  function select(el){
    choose(el,kind==='pad'||kind==='keys'&&document.body.matches('.navigating'),false)
  }
  function reset(){
    setHighlight(null)
    active=null
    document.activeElement?.blur?.()
  }
  function current(){
    const container=focusRoot()
    const list=qa('button,input[type=range],a[href]',container).filter(visible)
    const match=el=>list.includes(el)
    const el=match(document.activeElement)?document.activeElement:match(active)?active:list.find(x=>x.matches('.chosen,[data-current="true"],.paint'))||list[0]
    return {el,list}
  }
  function move(dir){
    const {el,list}=current()
    if(!el)return
    if((dir==='right'||dir==='left')&&el.matches('input[type=range]')){
      if(dir==='right')el.stepUp()
      else el.stepDown()
      el.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    if(el.matches('[data-cycle]')&&(dir==='right'||dir==='left')){
       el.dispatchEvent(new CustomEvent('cycle',{detail:dir==='right'?1:-1}))
       return
    }
    if(el.closest('.mainlinks')&&(dir==='down'||dir==='up'||el.closest('#menu'))){
       const siblings=[...el.parentElement.children].filter(visible)
       return choose(siblings[mod(siblings.indexOf(el)+(['down','right'].includes(dir)?1:-1),siblings.length)])
    }
    // A scrolled grid can lie geometrically behind its fixed controls.
    // Traverse its rendered cells first and leave only at the boundary.
    const group=el.parentElement
    const horizontal=dir==='left'||dir==='right'
    const step=(dir==='left'||dir==='up')?-1:1
    if(group.matches('#plates,#postcardGrid')){
       const cells=[...group.children].filter(visible)
       const columns=getComputedStyle(group).gridTemplateColumns.split(' ').filter(x=>x!=='0px').length
       const index=cells.indexOf(el)
       const next=index+step*(horizontal?1:columns)
       if(next>=0&&next<cells.length&&(group.id==='plates'||!horizontal||Math.floor(next/columns)===Math.floor(index/columns)))return choose(cells[next])
       if(group.id==='plates'){
          if(dir==='up')return choose(q('#photoFilters [aria-pressed=true]')||q('#photoFilters button'))
          return choose(el,true,false)
       }
    }
    const row=group.matches('#photoFilters,#filters,.cfgHorizontal,.actions,#paths')
    const column=group.matches('#stopList,#stationList,#cfgTabs')
    if(row&&horizontal||column&&!horizontal){
       const items=qa(':scope > button',group).filter(visible)
       const sibling=items[items.indexOf(el)+step]
       if(sibling)return choose(sibling)
    }
    if(group.id==='photoFilters'&&dir==='down')return choose(qa('#plates button').find(visible))
    if(group.id==='filters'&&dir==='down')return choose(q('#stopList button[aria-pressed=true]')||q('#stopList button'))
    const rect=button=>{const {x,y,width:w,height:h}=button.getBoundingClientRect()
      return {cx:x+w/2,cy:y+h/2,w,h}}
    const a=rect(el),vert=['up','down'].includes(dir)
    let best=Infinity,next=null
    const sign=['right','down'].includes(dir)?1:-1
    for(let item of list){
      if(item===el)continue
      const b=rect(item)
      const u=sign*(vert?b.cy-a.cy:b.cx-a.cx)
      if(u<=3)continue
      const v=Math.abs(vert?b.cx-a.cx:b.cy-a.cy)
      const border=(vert?b.w+a.w:b.h+a.h)*.5
      const s=u+.6*v+Math.max(0,v-border)*3.6
      if(s<best){best=s;next=item}
    }
    if(next)choose(next)
    else choose(el,true,false)
  }
  function menu(dir){
    document.body.classList.add('navigating')
    if(axisKeys.includes(dir))move(dir)
    else if(dir==='a'){
      const el=current().el
      if(el){choose(el,true,false);el.click()}
    }
  }
  function keyboardMenu(e){
    const name=menuKeys[e.code]
    if(name){
       e.preventDefault()
       menu(name)
       return true
    }
    if(e.code==='Enter'||e.code==='Space'){
      e.preventDefault()
      if(!e.repeat)menu('a')
      return true
    }
    return false
  }
  function input(e){
    if(e.pointerType==='touch')type('touch')
    else type('pointer')
    document.body.classList.remove('navigating')
  }
  document.body.classList.toggle('mobile',kind==='touch')
  document.addEventListener('pointerdown',input,true)
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||e.movementX===0&&e.movementY===0)return
    input(e)
    const b=e.target.closest?.('button')
    if(b&&b!==active&&visible(b)&&!b.classList.contains('noHover')){
       if(document.activeElement?.tagName==='BUTTON'&&document.activeElement!==b)document.activeElement.blur()
       choose(b,false)
    }
  },true)
  document.addEventListener('focusin',e=>{
    if(e.target.tagName==='BUTTON'&&e.target.closest('.mainlinks'))choose(e.target,false,false)
  })
  document.addEventListener('keydown',e=>{
     if(!e.altKey&&!e.metaKey&&e.code!=='Escape'&&e.isTrusted)type('keys')
     if(e.code==='Tab')document.body.classList.add('navigating')
  },true)
  function lostPad(){
    pad=-1
    prior.fill(false)
    Object.keys(axis).forEach(key=>axis[key]=0)
    if(kind==='pad'){
       type('keys')
       lost()
    }
  }
  window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===pad)lostPad()})
  function axisPair(x=0,y=0){
    const len=Math.hypot(x,y),scale=clamp((len-.18)/.8)/Math.max(.001,len)
    return [x*scale,y*scale]
  }
  function poll(now){
    if(!navigator.getGamepads||document.hidden)return
    let pads
    try{pads=navigator.getGamepads()}catch{return}
    let p=pads[pad]
    if(!p){
      if(pad>=0)lostPad()
      for(const candidate of pads){
        if(candidate&&(candidate.buttons.some(x=>x.pressed)||candidate.axes.slice(0,4).some(x=>Math.abs(x)>.45))){
          p=candidate;pad=p.index;break
        }
      }
    }
    if(!p)return
    const [x,y]=axisPair(p.axes[0],p.axes[1]),[rx,ry]=axisPair(p.axes[2],p.axes[3])
    Object.assign(axis,{x,y,rx,ry,zoom:(p.buttons[7]?.value||0)-(p.buttons[6]?.value||0)})
    if(Math.hypot(x,y,rx,ry)>.24)type('pad')
    const was=getMode()
    for(let i=0;i<actions.length;i++){
      const pressed=!!p.buttons[i]?.pressed
      if(pressed!==prior[i]){
        prior[i]=pressed
        if(pressed)type('pad')
        onPress(actions[i],pressed)
        if(getMode()!==was)return
      }
    }
    if(kind!=='pad')return
    if(['play','walk','camera'].includes(was))return
    const cardinal=Math.max(Math.abs(x),Math.abs(y))<.57?'':Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up'
    if(!cardinal){direction='';return}
    if(cardinal!==direction||now>repeat){
       repeat=now+(cardinal===direction?145:365)
       direction=cardinal;onPress(cardinal,true,true)
    }
  }
  let lastPulse=0
  function vibrate(strength,duration){
    if(kind!=='pad'||performance.now()-lastPulse<55)return
    lastPulse=performance.now()
    try{
      const a=navigator.getGamepads()[pad]?.vibrationActuator
      a?.playEffect?.('dual-rumble',{duration,startDelay:0,strongMagnitude:strength,weakMagnitude:.55*strength}).catch(()=>{})
    }catch{}
  }
  return {poll,select,menu,reset,keyboardMenu,axis,vibrate,type,get kind(){return kind},get pad(){return kind==='pad'},get touch(){return kind==='touch'}}
}
