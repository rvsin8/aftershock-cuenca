// Eye, focal point and track displacement are expressed in local metres
// [south across the nave, east along the nave, height]. Moving the eye in
// three dimensions gives parallactic camera moves in inspection and film.
import {extensionViews} from './extension-views.js'
export const views=[
 ['Catedral Nueva',[-63,95,36],[0,22,26.8],51,true,[21,7,-11],'Catedral de la Inmaculada Concepción'],
 ['Cúpulas',[-36,38,48.5],[0,10,36.5],53,true,[7,-16,-6],'Glazed tile and the rooftop lanterns'],
 ['Fachada principal',[-2,86,20],[0,65,20],42,true,[6,-4,-2.5],'Brick archivolts and the west side of Parque Calderón'],
 ['Baldaquino',[0,-1.75,2.2],[0,-16,9.1],58,false,[4.9,-2.1,1.1],'Gilded canopy above the high altar'],
 ['Nave central',[1.2,28,4.1],[0,-6,17.8],73,false,[-1.8,-8.7,3.2],'Marble columns and ribbed vaults'],
 ['Rosetón',[0,49,14.5],[0,66,18.7],40,false,[4.9,2.9,0],'Rose window above the main entrance'],
 ['Patio de San Luis',[-51.25,48.6,4.5],[-50,28,5.9],68,true,[4,1.4,-1.1],'The courtyard and arcades of Seminario San Luis'],
 ['El Sagrario',[-6,159,18.5],[4.22,173,21.5],44,true,[6.8,-2.7,2.8],'Bell tower of the Old Cathedral'],
 ['Portada',[-2.2,77,5.3],[0,66,7],59,true,[6,-1,2.2],'The central portal of Catedral Nueva'],
 ['Capilla lateral',[9.52,14,5.2],[19.52,14,10.5],69,false,[1.6,3.5,.73],'Stained glass along the south aisle'],
 ['Puertas de bronce',[0,58,1.72],[0,66,2.82],68,false,[1.5,3.95,-.2],'The view from the nave toward the park'],
 ['Seminario San Luis',[-70,73,26],[-50,46,9],42,true,[9,4,1.5],'Green cupolas above Calle Santa Ana'],
 ['Calle Benigno Malo',[-50,71,3.4],[-11,67,7.8],59,true,[8,.3,-1.6],'Between Catedral Nueva and Parque Calderón'],
 ['Parque Calderón',[-19.6,99,2.8],[-19.6,116.6,5.8],47,true,[1.3,3,2.8],'Monument to Abdón Calderón'],
 ['Catedral Vieja',[-17,160,5.72],[7,174,12.3],65,true,[4.1,1.72,1.55],'The church of El Sagrario on Calle Luis Cordero'],
 ['Andamios',[1.45,28.7,4.78],[0,36,5.19],58,false,[-1.2,5,.75],'The suspended bar over the broken scaffold',true],
 ['Bóveda',[0,11.4,9],[0,14.7,25],73,false,[0,2.2,3.2],'Painted dome above the nave'],
 ['Gobernación',[-56,152,4],[-74,153,6.8],46,true,[1,4,-1.2],'The arcades of the provincial government building'],
 ['Paja toquilla',[-71,78,1.8],[-78,78,2.3],48,true,[1.7,2,0],'Straw hats and textiles at the stalls'],
 ['Palacio de Justicia',[29,160,6],[55,188,11],39,true,[5,-3,-2],'The former courthouse at the corner of Parque Calderón'],
 ['Fuente del parque',[22.6,117.8,2.06],[17,117,1.44],36,true,[-.57,-3.3,-.48],'Water jets and ripples in the southern garden'],
 ['Esquina del parque',[-20.3,74.34,1.63],[-25.27,76.56,1.79],41,true,[1.21,1.41,-.14],'Street signs at the entrance on Benigno Malo'],
 ['Taxi cuencano',[.4,164,1.39],[-4.78,168,.68],31,true,[-1.11,-1.44,.22],'A yellow taxi on Calle Luis Cordero'],
 ['Jardines',[-17.92,137.48,1.58],[-14.84,135,.82],41,true,[.91,-.52,-.18],'Cast iron, timber and flower beds along the eastern walk'],
 ['Glorieta',[-48,119,1.91],[-59.56,118,2.56],39,true,[.35,-3.18,.41],'The bandstand on the north side of the park'],
 ['Velas votivas',[17.2,17.23,1.56],[18.91,16.5,1.1],36,false,[.22,-1.01,-.31],'Turned brass and ruby glass in the south aisle'],
 ['Luz de la capilla',[18.24,15.94,1.34],[18.91,16.59,1.13],25,false,[.23,.27,.1],'Individual flames light the wax and the rims of the cups'],
 ['Luz del Tomebamba',[-17.35,18.1,1.81],[-17.81,17.91,1.16],35,false,[-.18,-.38,.08],'An original melody on the open pages of the choir book'],
 ['Atril del coro',[-16.46,16.96,1.43],[-17.82,17.91,.86],48,false,[-.56,.31,.28],'A carved lectern with brass page holders and spiral fluting'],
 ['Centro Histórico',[-19,179,49],[-10,71,13],48,true,[28,6,12],'Catedral Nueva and the full width of Parque Calderón'],
 ['Calle Santa Ana',[-25.81,69,2.2],[-25.81,21,6.1],65,true,[.56,-7,1.2],'The narrow passage beside Seminario San Luis'],
 ['Torres de ladrillo',[-31.82,76,30],[-5,56,24],49,true,[3.68,-5.64,3.72],'Open arches and the unfinished towers of Catedral Nueva'],
 ['Sombreros de paja',[-75.78,77.58,1.39],[-77.67,76.43,1.14],35,true,[-.16,-.5,.08],'Ribbon bands and handwoven toquilla straw hats'],
 ['Tejidos',[-75.01,80.39,1.49],[-77.53,79.68,1.492],53,true,[-.1,.48,.04],'Patterns and fringes inspired by the macanas of Azuay'],
 ['Mesa del altar',[-2.8,-7.4,2.6],[0,-10.96,2.67],53,false,[1.67,-.72,.24],'Altar linen, flowers and the sanctuary steps'],
 ['Plaza Mayor',[54,189,35],[-18,119,16],54,true,[-15,8,14],'The square from the southeast edge of the historic center'],
 ['Unidad 0742',[-4.018,165.456,1.065],[-5.081,167.179,.712],37,true,[-1.65,-.57,-.251],'Fictional taxi permit and door medallion'],
 ['Cometas de Santa Ana',[-25.803,41.291,1.7],[-25.713,60.41,2.62],60,true,[.284,3.502,.374],'Kites above the passage toward Parque Calderón'],
 ['Café Santa Ana',[-26.283,64.668,2.63],[-26.808,60.421,3.159],39,true,[.414,-.969,.257],'A coffee sign beneath the strings of lights'],
 ['Cuenca ilustrada',[-25.982,58.864,1.373],[-24.443,57.403,1.411],45,true,[-.16,-.38,.21],'An illustrated view of the three blue domes'],
 ['Campanario',[3.28,167.58,16.34],[4.22,171.389,17.26],43,true,[1.08,1.71,1.33],'Timber beam, iron straps and the bell rope in El Sagrario'],
 ['Bronce labrado',[4.57,169.88,17.13],[4.22,171.23,17.189],34,true,[-.73,.29,.23],'Cast relief, stippled bronze and a green patina'],
 ['Orfebrería',[.12,-9.62,2.437],[-.064,-10.415,2.127],32,false,[-.4,-.21,.06],'Chalice, paten and covered ciborium on an embroidered linen cloth'],
 ['Cáliz',[-.306,-9.99,2.164],[-.08,-10.32,2.134],43,false,[.23,.09,-.096],'Fluted stem, enamel settings and relief work on the gilded cup'],
 ['Desayuno en el patio',[-55.203,41.037,1.47],[-54.651,41.123,.983],42,true,[.071,-.219,.044],'Coffee, fresh bread and a postcard of El Barranco'],
 ['El colibrí',[-54.866,41.013,1.05],[-54.674,41.041,.963],28.5,true,[-.006,.06,.026],'A hummingbird and fuchsia flowers on glazed ceramics'],
 ['Plaza de las Flores',[33.441,-22.49,2.23],[48.52,-22.883,4.875],59.2,true,[1.107,-2.4,.638],'El Carmen de la Asunción above the flower market'],
 ['Santuario Mariano',[46.18,-25.313,4.24],[51.4,-26.9,5.04],44,true,[.387,-1.79,.436],'Twisted stone columns and the carved Marian relief'],
 ['Puesto de flores',[42.397,-21.134,1.442],[43.989,-17.514,1.092],44,true,[1.171,.253,.147],'Calla lilies and sunflowers beneath the market parasols'],
 ['Rosas de Cuenca',[44.538,-18.461,1.553],[44.683,-17.642,1.306],34,true,[.259,.078,-.137],'Water beads on rose petals and white sprays of baby’s breath'],
 ...extensionViews
]
export function vantage(i,t=.5,aspect=16/9){
 const [label,a,b,fov,exterior,delta,note,props]=views[i]
 const scale=t-.5
 const [x,d,y]=a.map((v,j)=>v+delta[j]*scale)
 const yaw=Math.atan2(x-b[0],b[1]-d)
 const pitch=Math.atan2(b[2]-y,Math.hypot(b[0]-x,b[1]-d))
 return {francisco:i>=50,inspection:true,exterior,props,t,x,d,y,pitch,yaw,roll:0,fov:fov+Math.max(0,1.2-aspect)*19,quake:0,phase:0,run:0,jump:0,slide:0,lean:0,hidden:1,qtime:-1}
}
