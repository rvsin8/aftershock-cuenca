import {sealIcon} from './trail-stamps.js'
import {birdMark} from './birding.js'
import {$,qa,q,clamp,icon,flag,back,tool,mod,two,saveImage,credit,toast} from './common.js'
import {parts,hours,stops,subjects,total,districts,numberView} from './postcards.js'
import previews from './bake/streets.js'

// The 16 thumbnails are photographs from this device. Use them to build
// a printable contact sheet only after the whole collection is complete.
export async function keepsake(book,lang='en'){
 const page=document.createElement('canvas')
 const w=page.width=2400,h=page.height=2160
 const c=page.getContext('2d')
 const drawText=(str,x,y,font,color='#09222c',align='left',max=2200)=>{
   c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(str,x,y,max)
 }
 const lines=(x,y,width,height,col)=>{c.fillStyle=col;c.fillRect(x,y,width,height)}
 lines(0,0,w,h,'#fcf7e9')
 for(let [i,col] of ['#ffca27','#2062af','#e7423c'].entries()){
    lines(112,118+[0,42,63][i],138,i?21:42,col)
 }
 drawText('CUENCA',282,212,'163px Title')
 drawText('ECUADOR',835,212,'70px Impacta','#9c562d')
 drawText(lang==='es'?'MIS 16 POSTALES':'MY 16 POSTCARDS',w-113,175,'55px Strong',undefined,'right')
 drawText('2° 53′ S    /    79° 00′ W',w-113,219,'29px Barlow','#695b50','right')
 for(let i=0;i<total;i++){
   const s=subjects[i],img=new Image(),record=book.get(s)
   img.src=record.thumb
   await img.decode()
   const col=i%4,row=Math.floor(i/4),x=111+col*549,y=286+row*422,w=531,h=337
   const f=Math.max(w/img.width,h/img.height)
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
   c.drawImage(img,x+w/2-img.width*f/2,y+h/2-img.height*f/2,img.width*f,img.height*f)
   c.restore()
   drawText(numberView(i),x+1,y+h+43,'34px Impacta','#bd6529')
   drawText(s.name,x+54,y+h+42,'31px Barlow',undefined,'left',450)
 }
 lines(110,1986,2179,2,'#d8cebf')
 drawText('AFTERSHOCK     /     CUENCA',111,2055,'44px Impacta')
 drawText(credit,2289,2054,'27px Barlow','#675548','right')
 return page
}
export function journal(a,r){
 const {p,loc,ui}=a
 let index=0
 const lang=()=>+(p.lang==='es')
 function select(n,focus=false){
   index=mod(n,total)
   const item=subjects[index],record=r.book.get(item)
   for(const b of qa('#postcardGrid button')){
     const on=Number(b.dataset.i)===index
     b.setAttribute('aria-pressed',String(on))
     if(on&&focus)ui.select(b)
   }
   $('paperPhoto').src=record?.thumb||previews[item.index]
   $('paperPhoto').classList.toggle('outlinePhoto',!record)
   $('paperPhoto').alt=item.name
   $('paperLabel').textContent=item.name
   $('paperNumber').textContent=numberView(index)
   $('stamp').hidden=!record
   $('paperCaption').textContent=(record?record.fov+'°  ·  '+hours[record.sky][lang()]:loc('Reference view','Vista de referencia'))
   $('captionNote').textContent=record?item.notes[lang()]:item.hints[lang()]
   $('chapter').innerHTML='<b>'+numberView(item.chapter)+'</b>'+parts[item.chapter][lang()]
   $('pinPlace').innerHTML=icon('pin')+districts[item.area]
   $('journalStatus').innerHTML=record?icon('check')+loc('Photographed','Fotografiada'):icon('photo')+loc('Find this view','Busca esta vista')
   $('journalStatus').classList.toggle('stamped',!!record)
 }
 function show(n=-1){
   r.survey.leave();r.press.leave()
   a.mode('journal')
   const done=r.book.count(),remaining=total-done
   const free=done>=4
   $('journal').innerHTML='<div class="shell journalShell"><header>'+back(loc('Back','Volver'),'journalExit')+
     '<button id="sealBook" class="plain">'+sealIcon+loc('Stamps','Sellos')+'<b>'+r.press.count()+' / 6</b></button>'+
     '<button id="birdBook" class="plain">'+birdMark+loc('Hummingbirds','Colibríes')+'<b>'+r.survey.count()+' / 3</b></button>'+
     '<button class="plain" id="listMap">'+icon('mapIcon')+loc('Map','Mapa')+'</button></header>'+
     '<div class="journalHead"><h2>'+loc('Travel journal','Diario de viaje')+'</h2>'+
      '<div id="bookTotal" class="caps">'+icon('book')+done+' / 16 <span>'+loc('Postcards','Postales')+'</span></div></div>'+
     '<div class="album"><div class="albumCollection"><div id="postcardGrid">'+subjects.map((s,j)=>{
       const shot=r.book.get(s)
       return '<button data-i="'+j+'" aria-label="'+s.name+'" class="postcard'+(shot?' stamped':'')+'">'+
         '<img alt="" src="'+(shot?.thumb||previews[s.index])+'"><i>'+numberView(j)+'</i>'+(shot?icon('check'):'')+'</button>'
     }).join('')+'</div></div>'+
     '<article class="journalArticle"><div class="cardViewer">'+
        tool('previousCard','left',loc('Previous','Anterior'))+
        '<figure class="paper"><div><img id="paperPhoto"><b id="paperNumber"></b><span id="stamp">'+flag+'CUENCA</span></div>'+
        '<figcaption><b id="paperLabel"></b><span id="paperCaption"></span></figcaption></figure>'+
        tool('nextCard','right',loc('Next','Siguiente'))+'</div>'+
       '<div class="chapterNote"><div><span class="caps" id="chapter"></span><span class="caps" id="journalStatus"></span></div>'+
       '<p id="captionNote"></p><span class="caps" id="pinPlace"></span></div>'+
     '</article></div>'+
     '<footer class="route-controls">'+
     '<div class="bookReward">'+
       (free?'<button id="kite" class="plain">'+icon('peak')+loc('Aerial camera','Cámara aérea')+'</button>':
         '<p>'+icon('lock')+loc('Take 4 postcards to unlock the aerial camera.','Consigue 4 postales para desbloquear la cámara aérea.')+'</p>')+
       (!remaining?'<button id="printSheet" class="plain">'+icon('save')+loc('Save album','Guardar álbum')+'</button>':'')+
     '</div><div class="actions">'+
        '<button id="viewMap" class="plain bordered">'+icon('pin')+loc('Show on map','Ver en mapa')+'</button>'+
        '<button id="visitPlace" class="paint">'+icon('fast')+loc('Fast travel','Viajar')+'</button>'+
      '</div></footer></div>'
   $('sealBook').onclick=()=>r.press.show()
   $('birdBook').onclick=()=>r.survey.show()
   $('journalExit').onclick=()=>r.returnWalk()
   $('previousCard').onclick=()=>select(index-1)
   $('nextCard').onclick=()=>select(index+1)
   $('viewMap').onclick=()=>r.atlas(subjects[index])
   $('listMap').onclick=()=>r.atlas()
   $('visitPlace').onclick=()=>r.travel(subjects[index])
   if(free)$('kite').onclick=r.fly
   if(!remaining)$('printSheet').onclick=async()=>{
      try{saveImage(await keepsake(r.book,p.lang),'Cuenca-16.jpg',.97)}
      catch{toast(loc('Unable to export the journal.','No se pudo guardar el diario.'))}
   }
   for(const b of qa('#postcardGrid button')){
      b.onclick=()=>select(Number(b.dataset.i))
      b.onfocus=()=>select(Number(b.dataset.i))
   }
   a.cue('page')
   select(n>=0?n:r.book.next()?.number??index,true)
 }
 function key(code){
   if(code==='KeyS'){r.press.show();return true}
   if(code==='KeyB'){r.survey.show();return true}
   if(code==='PageDown'||code==='PageUp'){select(index+(code==='PageUp'?-1:1),true);return true}
   if(code==='KeyG'){$('visitPlace').click();return true}
   return false
 }
 function pad(name,on){
   if(!on)return false
   if(name==='rt')r.press.show()
   else if(name==='rs')r.survey.show()
   else if(name==='lb'||name==='rb')select(index+(name==='lb'?-1:1),true)
   else if(name==='y')$('visitPlace').click()
   else if(name==='x')$('viewMap').click()
   else if(name==='select')$('listMap').click()
   else if(name==='ls'&&$('kite'))$('kite').click()
   else return false
   return true
 }
 return {show,key,pad}
}
