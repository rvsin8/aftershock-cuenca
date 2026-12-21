import {walkStops} from './walkmesh.js'
import {project} from './walker.js'
import {storage} from './preferences.js'
import {mod,length2,clamp} from './common.js'
import {views} from './views.js'

export const districts={
 nave:'Catedral Nueva',francisco:'Plaza de San Francisco',aguirre:'Padre Aguirre',courtyard:'Seminario San Luis',seminary:'Seminario San Luis',
 alley:'Calle Santa Ana',flowers:'Plaza de las Flores',sucre:'Mariscal Sucre',park:'Parque Calderón',
 bandstand:'Glorieta',benigno:'Benigno Malo',cordero:'Luis Cordero',bolivar:'Simón Bolívar',market:'Mercado artesanal'
}
export const parts=[
 ['Inside the cathedral','En la Catedral'],
 ['Around the square','Alrededor del parque'],
 ['At the market','En el mercado'],
 ['Along the passage','Por el callejón']
]
export const hours=[
 ['Daylight','Día','sun'],['Golden hour','Atardecer','sunset'],['Blue hour','Anochecer','moon']
]
const names={
 sanctuary:'Baldaquino',altar:'Mesa del altar',votives:'Velas votivas',choir:'Libro del coro',
 dome:'Bóveda',nave:'Nave central',rose:'Rosetón',portal:'Puertas de bronce',cathedral:'Catedral Nueva',
 park:'Parque Calderón',monument:'Abdón Calderón',fountain:'Fuente del parque',gardens:'Jardines',
 taxi:'Taxi amarillo',sagrario:'El Sagrario',bells:'Campanario',justice:'Palacio de Justicia',
 bandstand:'Glorieta',glorieta:'Paseo norte',government:'Gobernación del Azuay',market:'Paja toquilla',
 weaving:'Tejidos',seminary:'Seminario San Luis',courtyard:'Patio de San Luis',coffee:'Café del patio',
 benigno:'Benigno Malo',corner:'Esquina del parque',alley:'Calle Santa Ana',print:'Cuenca ilustrada',
 kites:'Cometas de Santa Ana',aguirre:'Padre Aguirre',flowers:'Plaza de las Flores',
 carmen:'El Carmen de la Asunción',roses:'Flores de Cuenca',sucre:'Mariscal Sucre',
 ironwork:'Forja cuencana',letters:'Letras de Cuenca',pileta:'Pileta de San Francisco',ceramics:'Cerámica del Azuay',
 portales:'Portales de San Francisco',francisco:'Iglesia de San Francisco'
}
// Match a viewpoint and the projection of a real focal point. The small
// radius by the market avoids accepting subjects hidden behind a stall.
const album=[
 ['sanctuary',5.3,59,
  'Frame the four gold columns under the crossing.','Encuadra las cuatro columnas doradas bajo el crucero.',
  'The canopy over the altar is a baldachin. Look up along the spirals to see how its columns fit inside the much larger arches of the nave.',
  'El dosel sobre el altar se llama baldaquino. Sigue las espirales con la vista hasta los grandes arcos de la nave.'],
 ['choir',1.42,40,
  'Find the open book by the north aisle.','Busca el libro abierto en la nave norte.',
  'The notes on this lectern belong to Luz del Tomebamba, a piece written for the game. You can hear the full melody in the gallery.',
  'Las notas del atril son de Luz del Tomebamba, una pieza compuesta para el juego. Puedes escuchar la melodía completa en la galería.'],
 ['votives',1.52,39,
  'Look for tiny flames behind ruby glass.','Busca las llamas tras los vasos de vidrio rojo.',
  'Notice the wax inside each cup. The warm light in the brass comes from the row of flames beside it.',
  'Fíjate en la cera dentro de cada vaso. El latón refleja la luz cálida de las velas que tiene al lado.'],
 ['rose',5.1,44,
  'Turn toward the park and look high above the doors.','Mira hacia el parque y levanta la vista sobre las puertas.',
  'A rose window turns a circle into a pattern of petals. The blue and amber pieces echo the smaller windows along the aisles.',
  'El rosetón divide un círculo en pétalos. Sus piezas azules y ámbar repiten los colores de las ventanas laterales.'],
 ['monument',6.2,51,
  'Walk to the center of the square.','Camina hasta el centro del parque.',
  'The young soldier above the pedestal is Abdón Calderón. The paths of the park that bears his name meet at the monument.',
  'El joven soldado del pedestal es Abdón Calderón. Los senderos del parque que lleva su nombre se encuentran junto al monumento.'],
 ['fountain',4,41,
  'Catch the jets of water at the south end.','Busca los chorros de agua al sur del parque.',
  'Try the same photograph at blue hour. The basin reflects the lamps under the trees, and each ripple splits their light.',
  'Prueba la misma foto al anochecer. La fuente refleja los faroles bajo los árboles y cada onda divide su luz.'],
 ['bells',4.2,39,
  'Aim up at the old cathedral across Luis Cordero.','Apunta a lo alto de la Catedral Vieja al otro lado de Luis Cordero.',
  'The tower belongs to El Sagrario, also called the Old Cathedral. Turn around to see its much larger neighbor across Parque Calderón.',
  'La torre es de El Sagrario, también llamada Catedral Vieja. Date la vuelta para ver la Catedral Nueva al otro lado del parque Calderón.'],
 ['bandstand',4.5,47,
  'Follow the northern walk to the gazebo.','Sigue el paseo norte hasta la glorieta.',
  'Look beneath the roof. The slender supports leave open sight lines across the park, from the steps to the central monument.',
  'Mira bajo el techo. Las columnas delgadas permiten ver el parque desde los peldaños hasta el monumento central.'],
 ['market',1.8,44,
  'Look for woven hats by Simón Bolívar.','Busca los sombreros junto a Simón Bolívar.',
  'Toquilla straw is woven into hats in Ecuador. Beneath the ribbons you can trace the weave from the crown to the brim.',
  'En Ecuador se tejen sombreros con paja toquilla. Bajo las cintas puedes seguir el tejido desde la copa hasta el ala.'],
 ['weaving',1.8,40,
  'Find the fringes at the textile stall.','Busca los flecos en el puesto de tejidos.',
  'These patterned shawls draw on the macanas of Azuay. In traditional ikat, the pattern begins when sections of yarn are tied before dyeing.',
  'Estos chales se inspiran en las macanas del Azuay. En el ikat tradicional, el diseño nace al atar secciones del hilo antes de teñirlo.'],
 ['coffee',1.18,40,
  'Find a cup and a postcard in the courtyard.','Busca una taza y una postal en el patio.',
  'The cup on the table has a hummingbird on its glaze. Next to it is a little printed view of the houses along El Barranco.',
  'La taza de la mesa tiene un colibrí pintado en el esmalte. A su lado hay una pequeña vista de las casas de El Barranco.'],
 ['kites',5.2,51,
  'Look east along Calle Santa Ana.','Mira al este por la calle Santa Ana.',
  'The passage runs between the cathedral and Seminario San Luis. Follow the row of kites toward the opening onto Benigno Malo.',
  'El pasaje queda entre la Catedral y el Seminario San Luis. Sigue la hilera de cometas hacia la salida a Benigno Malo.'],
 ['print',1.55,41,
  'Find the tiny painting of three blue domes.','Busca la pequeña ilustración de las tres cúpulas azules.',
  'This printed Cuenca fits the skyline into a single frame. Compare its three domes with the view from the other side of the cathedral.',
  'Esta estampa reúne el perfil de Cuenca en una sola imagen. Compara las tres cúpulas con la vista desde el otro lado de la Catedral.'],
 ['aguirre',6.35,70,
  'Look east over the rear of Catedral Nueva.','Mira al este sobre la parte trasera de la Catedral Nueva.',
  'The brickwork frames tall windows along the back of the cathedral. At blue hour the light falls outward, through the glass and onto the street.',
  'Los ladrillos enmarcan los altos ventanales de la parte trasera de la Catedral. Al anochecer, la luz sale por los vidrios hacia la calle.'],
 ['roses',2.08,42,
  'Look under the flower sellers’ parasols.','Mira bajo las sombrillas de las floristas.',
  'Calla lilies and sunflowers stand above the smaller bouquets. Look closely at the roses for tiny drops of water on the petals.',
  'Los cartuchos y girasoles se alzan sobre los ramos más pequeños. Busca las gotas de agua en los pétalos de las rosas.'],
 ['carmen',2.8,49,
  'Frame the stone doorway behind the flowers.','Encuadra la portada de piedra tras las flores.',
  'Twisted columns flank the entrance of El Carmen de la Asunción. Their spirals recall the gilded columns where this journey began.',
  'Columnas salomónicas enmarcan la entrada de El Carmen de la Asunción. Sus espirales recuerdan las columnas doradas al inicio del paseo.']
]
export const stops=walkStops.map((stop,index)=>({...stop,index,number:album.findIndex(row=>row[0]===stop.id),name:names[stop.id]}))
export const subjects=album.map(([id,radius,fov,h,h2,en,es],n)=>{
 const stop=stops.find(x=>x.id===id)
 Object.assign(stop,{radius,fov,hints:[h,h2],notes:[en,es],chapter:Math.floor(n/4)})
 return stop
})
// The San Francisco collection is independent of the photo album.
const sealIds=['ironwork','letters','pileta','ceramics','portales','francisco']
export const artisans=sealIds.map((id,i)=>{
 const stop=stops.find(s=>s.id===id)
 return Object.assign(stop,{imprint:i,radius:[1.42,5.1,4.4,1.48,2.4,5.2][i]})
})
const discoveries=[...subjects,...artisans]
export const defaultFov=stop=>stop.fov||({taxi:48,cathedral:70,glorieta:52,aguirre:59,seminary:62,sucre:63}[stop.id])||views[stop.view][3]
export const total=subjects.length
export const numberView=(n)=>String(n+1).padStart(2,'0')
export function estimatePath(path){
 let sum=0
 for(let i=1;i<path.length;i++)sum+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
 return sum
}
export function book(){
 const journal=storage.get('stamps',{})
 const items={}
 for(const subject of subjects){
    const item=journal?.[subject.id]
    if(item&&typeof item.thumb==='string'&&item.thumb.length<160000&&/^data:image\/jpeg;base64,/.test(item.thumb)&&[0,1,2].includes(item.sky))items[subject.id]=item
 }
 const get=stop=>items[stop?.id]
 const count=()=>Object.keys(items).length
 function add(stop,thumb,sky,filter,fov){
   if(!stop||stop.number<0)return {}
   const fresh=!get(stop)
   items[stop.id]={thumb,sky,filter,fov:Math.round(fov)}
   const saved=storage.put('stamps',items)
   const complete=count()===total
   return {fresh,saved,complete}
 }
 function next(from=0){
   for(let i=0;i<total;i++){
      const stop=subjects[mod(i+from,total)]
      if(!get(stop))return stop
   }
   return null
 }
 return {get,count,add,next}
}
export function nearest(p,selection=null,margin=0){
 let nearest=null,dist=Infinity
 if(selection&&length2(p,selection)<Math.max(selection.radius||2,2)+margin&&selection.exterior===p.exterior)return selection
 for(const s of discoveries){
    if(s.exterior!==p.exterior)continue
    const d=length2(s,p)
    if(d<=s.radius+margin&&d<dist){dist=d;nearest=s}
 }
 return nearest
}
export function match(p,desired){
 const obj=nearest(p,desired)
 if(!obj||obj.number<0)return null
 const p2=project(p,obj.target)
 const inside=p2.z>.26&&Math.abs(p2.u-.5)<.235&&Math.abs(p2.v-.5)<.268
 return {subject:obj,point:p2,inside}
}
