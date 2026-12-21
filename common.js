export const $=id=>document.getElementById(id)
export const q=(query,root=document)=>root.querySelector(query)
export const qa=(query,root=document)=>[...root.querySelectorAll(query)]
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
export const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x)}
export const mix=(a,b,t)=>a+(b-a)*t
export const mod=(x,n)=>(x%n+n)%n
export const two=x=>String(x).padStart(2,'0')
export const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
export const icon=(id,className='')=>'<svg class="'+className+'" aria-hidden="true"><use href="#'+id+'"/></svg>'
export const tool=(id,name,label,add='')=>'<button class="tool" id="'+id+'" aria-label="'+label+'" title="'+label+'" '+add+'>'+icon(name)+'</button>'
export const flag='<span class="flag"></span>'
export const cap=(str,css='')=>'<span class="caps '+css+'">'+str+'</span>'
export const back=(str,id='goBack')=>'<button id="'+id+'" class="plain back">'+icon('west')+str+'</button>'
export const keycap=(str,pad=false)=>'<kbd'+(pad?' class="padkey"':'')+'>'+str+'</kbd>'
export const credit='Map data © OpenStreetMap contributors'
export const saveImage=(canvasOrBlob,name,quality=.95)=>{
  function save(blob){
    if(!blob)return
    const a=document.createElement('a'),url=URL.createObjectURL(blob)
    a.download=name
    a.href=url;document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  if(canvasOrBlob instanceof Blob)save(canvasOrBlob)
  else canvasOrBlob.toBlob(save,'image/jpeg',quality)
}
export function toast(message,delay=2600){
  const box=$('statusMsg')
  box.textContent=message;box.hidden=false
  clearTimeout(toast.id)
  toast.id=setTimeout(()=>{box.hidden=true},delay)
}
export function transition(){
 const c=$('curtain')
 c.classList.remove('fade')
 if(document.body.dataset.motion==='low')return
 void c.offsetWidth;c.classList.add('fade')
}
export function relativeTime(sec,lang='en'){
 const v=Math.abs(sec)
 const s=v.toFixed(2).padStart(5,'0')
 return (sec<0?'−':'')+(lang==='es'?s.replace('.',','):s)
}
export function length2(a,b){return Math.hypot(a.x-b.x,a.d-b.d)}
export function copyPosition(pos){
 return {x:pos.x,d:pos.d,yaw:pos.yaw,pitch:pos.pitch}
}
