import {CatmullRomCurve3,Vector3} from 'three'
// Each projected unit is a metre east along the cathedral nave, or south across it.
// Coordinate anchors from the mapped east door, the park paths and the monument.
const anchors=[[0,0],[0,30],[0,53],[0,62],[0,65],[-1.2,68.3],[-5,72],[-11,76],[-16.2,80],[-19.6,85.5],[-19.85,91],[-19.8,97],[-19,101.6],[-16.4,105.8],[-12.04,108.75],[-9.7,112.78],[-9.23,116.7],[-10,121],[-11.77,123.47],[-15.9,126.6],[-18.72,130],[-19.44,135],[-19.36,146],[-19.23,161],[-19.2,168]]
const curve=new CatmullRomCurve3(anchors.map(([x,d])=>new Vector3(x,0,-d)))
curve.arcLengthDivisions=24000
const len=curve.getLength()
function project(d){let a=0,b=len;for(let i=0;i<24;i++){let k=(a+b)/2;if(-curve.getPointAt(k/len).z<d)a=k;else b=k}return Math.round(b*100)/100}
export const length=Math.round(project(161)),speed=8.95,lead=5.25
export const arc=project
export const path=(s,lateral=0)=>{
  const f=Math.max(0,Math.min(1,s/len)),p=curve.getPointAt(f),v=curve.getTangentAt(f)
  return {x:p.x-lateral*v.z,d:-p.z-lateral*v.x,yaw:Math.atan2(-v.x,-v.z)}
}
export const hurdles=[
  [10,'jump'],[25,'climb'],[36,'swing'],[55,'slide'],
  [arc(76),'right'],[arc(91),'jump'],[arc(105),'slide'],[arc(119),'left'],
  [arc(134),'climb'],[arc(145),'gap']
]
export const checkpoints=[0,26,61,arc(83),arc(125)]
export const zones=['Catedral Nueva','Scaffolds','Benigno Malo','P. Calderón','Luis Cordero']
export const high=2.9
export function ground(s){
 if(s>=25&&s<64)return high*Math.min(1,(64-s)/9)
 if(s>=hurdles[8][0]&&s<length-1)return high*Math.min(1,(length-1-s)/7)
 return 0
}

// Distance, side and landing station of the timed debris.
export const hits=[[2,-4,11],[10,4,18],[24,-5,30],[32,5,41],[46,-5,54],[57,5,66],[69,6,78],[82,-5,90],[95,5,104],[107,-6,117],[126,5,134],[138,-5,147],[154,5,162],[164,-5,174]]
