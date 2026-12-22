const key='aftershock.lluvia.1.'
const session=new Map()
const storage={
 get(k,fallback){
   if(session.has(k))return JSON.parse(session.get(k))
   try{
     const str=localStorage.getItem(key+k)
     return str===null?fallback:JSON.parse(str)
   }catch{return fallback}
 },
 put(k,data){
   let str
   try{str=JSON.stringify(data);localStorage.setItem(key+k,str);session.delete(k);return true}
   catch{if(str)session.set(k,str);return false}
 }
}
export {storage}
export const keysOriginal={
 run:'KeyW',left:'KeyA',back:'KeyS',right:'KeyD',jump:'Space',grab:'KeyE',slide:'KeyC',sprint:'ShiftLeft',
 camera:'KeyP',map:'Tab',journal:'KeyJ',day:'KeyT',retry:'KeyR'
}
export const preset={
 lang:'en',storm:true,music:68,effects:85,muted:false,quality:'balanced',edges:'auto',limit:0,scale:100,
 sensitivity:100,invert:false,walkFov:71,shake:75,reduced:false,hints:true,
 pace:'standard',auto:false,haptics:true,challenge:0,clock:0,route:0,contrast:false,frameTime:false,
 keys:{...keysOriginal}
}
const choices={edges:['auto','native','smooth'],quality:['balanced','economy','ultra'],limit:[0,30,60,90,120],lang:['en','es'],pace:['standard','guided','expert'],clock:[0,1,2],route:[0,1,2]}
const levels={music:[0,100],effects:[0,100],sensitivity:[25,200],scale:[55,115],shake:[0,100],walkFov:[50,90],challenge:[0,99]}
export function load(){
  const saved=storage.get('prefs',null)
  const p={...preset,keys:{...keysOriginal}}
  p.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  if(saved&&typeof saved==='object'){
    for(const k of Object.keys(choices))if(choices[k].includes(saved[k]))p[k]=saved[k]
    for(const k of Object.keys(levels)){
      const [min,max]=levels[k],v=saved[k]
      if(Number.isFinite(v)&&v>=min&&v<=max)p[k]=v
    }
    for(const k of Object.keys(p))if(typeof p[k]==='boolean'&&typeof saved[k]==='boolean')p[k]=saved[k]
    const bindings=Object.values(saved.keys||{})
    if(new Set(bindings).size===Object.keys(keysOriginal).length&&Object.keys(keysOriginal).every(k=>allowed(saved.keys?.[k])))p.keys={...saved.keys}
  }else{
    try{if(localStorage.getItem('aftershock.park.language')==='es')p.lang='es'}catch{}
  }
  if(location.hash==='#es'||location.hash==='#en')p.lang=location.hash.substring(1)
  return p
}
export function allowed(code){
 return /^(Key[A-Z]|Space|Tab|Digit[0-9]|Control(Left|Right)|Shift(Left|Right)|Backspace|Bracket(Left|Right)|Comma|Period|Slash)$/.test(code)&&!['KeyF','KeyM','KeyH'].includes(code)
}
export const persist=p=>storage.put('prefs',p)
export const keyName=(code,es=false)=>{
 const labels={Space:es?'Espacio':'Space',ControlLeft:'Ctrl',ControlRight:es?'Ctrl D':'R Ctrl',ShiftLeft:'Shift',ShiftRight:es?'Shift D':'R Shift',BracketLeft:'[',BracketRight:']',Enter:'Enter',Escape:'Esc',Backspace:'⌫',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Comma:',',Period:'.',Slash:'/'}
 return labels[code]||code?.replace(/^(Key|Digit)/,'')||''
}
export const padNames={left:'LS',right:'LS',back:'LS',run:'LS',jump:'A',grab:'X',slide:'B',sprint:'LT',camera:'Y',map:'View',journal:'LB',day:'RB',retry:'Y'}
export function getRecord(route,pace){
  const score=storage.get('record.'+route+'.'+pace)
  if(score&&Number.isFinite(score.best)&&score.best>0&&Array.isArray(score.splits)&&score.splits.length<=9&&score.splits.every(Number.isFinite)&&
    Number.isSafeInteger(score.runs)&&Number.isSafeInteger(score.flawless))return score
  return {best:0,splits:[],runs:0,flawless:0}
}
export function recordRun(route,pace,time,splits,fails,replay=null){
  const record=getRecord(route,pace)
  const before=record.best
  record.runs++
  if(!fails)record.flawless++
  if(!before||time<before||!record.replay&&before===time)Object.assign(record,{best:time,splits,replay})
  storage.put('record.'+route+'.'+pace,record)
  return {record,before,pb:!before||time<before}
}
