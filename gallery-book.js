// Curation is independent of the authoritative photo IDs in views.js.
// A deep link always selects the same image regardless of the last filter.
import {$,icon,clamp,mod,two} from './common.js'
import {views} from './views.js'
import plates from './bake/plates.js'
import later from './gallery-postcards.js'
import {duration} from './tour-path.js'

const categories=[
  ['All','Todas',views.map((_,i)=>i)],
  ['Cathedral','Catedral',[0,1,2,3,4,5,8,9,10,15,16,31]],
  ['Park','Parque',[13,17,19,20,21,22,23,24,35]],
  ['Old town','Centro',[6,7,11,12,14,29,30,37,38,46,47,51,52,54,55]],
  ['Details','Detalles',[18,25,26,27,28,32,33,34,36,39,40,41,42,43,44,45,48,49,50,53]]
]

export function contactBook({select,tour,changed,loc}){
  const sheet=$('contactSheet'),list=$('plates')
  const bar=document.createElement('div')
  bar.id='photoFilters'
  bar.setAttribute('role','group')
  list.before(bar)
  let current=0,filter=0,preview=0,shown=-1
  const images=[]
  const buttons=categories.map((_,j)=>{
    const b=document.createElement('button')
    b.type='button'
    b.setAttribute('aria-controls','plates')
    b.onclick=()=>filterBy(j)
    bar.appendChild(b)
    return b
  })
  const title=k=>loc(categories[k][0],categories[k][1])
  const ids=()=>categories[filter][2]
  function language(){
    bar.setAttribute('aria-label',loc('Filter photographs','Filtrar fotos'))
    buttons.forEach((button,j)=>button.textContent=title(j))
    const play=$('playReel')
    play.innerHTML=icon('playIcon')+'<span>'+loc('Play tour','Ver recorrido')+'</span><small>0:'+two(duration)+'</small>'
    play.title=loc('Play tour (T)','Ver recorrido (T)')
    play.setAttribute('aria-label',loc('Play the '+duration+'-second tour','Ver el recorrido de '+duration+' segundos'))
    const close=$('closeSheet')
    close.title=loc('Close (Esc)','Cerrar (Esc)')
  }
  function build(){
    const fragment=document.createDocumentFragment()
    for(let j=0;j<views.length;j++){
       const button=document.createElement('button')
       const name=document.createElement('strong'),num=document.createElement('b')
       const img=new Image()
       img.alt='';img.decoding='async'
       img.width=416;img.height=234;img.draggable=false
       images.push(img)
       name.textContent=views[j][0]
       num.textContent=two(j+1)
       button.append(img,num,name)
       button.onclick=()=>{
          filter=preview
          sheet.close()
          select(j)
       }
       fragment.appendChild(button)
    }
    list.appendChild(fragment)
  }
  function filterBy(j){
    preview=clamp(j,0,categories.length-1)
    const shown=categories[preview][2]
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(preview===k)))
    for(let k=0;k<list.childElementCount;k++){
       const el=list.children[k]
       el.hidden=!shown.includes(k)
       el.setAttribute('aria-current',String(current===k))
    }
    $('plateCount').textContent=shown.length+loc(' views',' vistas')
    list.scrollTop=0
  }
  function open(id,sky){
    if(sheet.open)return
    current=id
    if(!images.length)build()
    if(shown!==sky){
      const group=sky===0?plates:later[sky-1]
      images.forEach((image,i)=>image.src=group[i]||plates[i])
      shown=sky
    }
    language();filterBy(filter)
    sheet.showModal()
    const el=list.children[current]
    el.focus({preventScroll:true})
    el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
  }
  $('playReel').onclick=()=>{sheet.close();tour()}
  $('closeSheet').onclick=()=>sheet.close()
  sheet.onclose=changed
  sheet.onclick=e=>{if(e.target===sheet)sheet.close()}
  // Arrows, confirmation and cancellation are shared with the menu
  // navigator. The two gallery accelerators also work inside the dialog.
  sheet.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!['KeyT','KeyG'].includes(e.code))return
    e.preventDefault();e.stopPropagation()
    if(e.repeat)return
    if(e.code==='KeyT')$('playReel').click()
    else sheet.close()
  })
  return {
    open,
    close(){if(sheet.open)sheet.close()},
    get visible(){return sheet.open},
    reset(){filter=preview=0},
    category(){return filter?title(filter):''},
    count(index){return two(ids().indexOf(index)+1)+' / '+two(ids().length)},
    step(index,delta){const group=ids();select(group[mod(group.indexOf(index)+delta,group.length)])}
  }
}
