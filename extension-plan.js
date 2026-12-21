// The western walk runs south from the existing Mariscal Sucre crossroads.
// Coordinates are south, east and height in metres in the same projection
// as district.json. The sign, ornaments and shop interiors are interpretations.
const {hypot,max,min}=Math
export const poolX=110.97,poolD=-96.72,poolR=4.52
export const plazaLevel=.21,basinBottom=.014,eachStep=(plazaLevel-basinBottom)/3
export const cordova=d=>141.32+(d+41)*(d< -126.22?.049:.0426)+(d< -126.22?.546:0)
export const aguirre=x=>x<89.58?-39.88+(x-89.58)*.00985:-39.88-(x-89.58)*.01621
export const galleryD=x=>-126.22-(x-137.69)*.06944
export const plazaHeight=x=>.065+.145*max(0,min(1,(x-60.76)/24.9))
const ease=x=>{const z=max(0,min(1,x));return z*z*(3-2*z)}
export function streetHeight(x,d){
 if(x<60.76){
   const u=d-(-40.5+(x-26.75)*.0115)
   const curb=u<0?-2.64:2.457
   const base=.003+.057*ease((u-curb)*(u<0?-7:7)+.5)
   return base+(.065-base)*ease((x-60.58)/.18)
 }
 let y=plazaHeight(x)
 // Three shallow stone steps follow the 19-point ring of OSM 1081353739.
 if(x>106&&x<116&&d< -91&&d> -102){
   const r=hypot(x-poolX,d-poolD)
   for(let n=0;n<3;n++)y-=eachStep*ease((poolR-.266*n-r)*5.45+.5)
 }
 if(x>130){
   const z=Math.abs(x-cordova(d))
   y-=.08*ease((2.19-z)*6.25+.5)
 }
 if(x>138.95&&Math.abs(d-galleryD(x))<2.37)y+=(.226-y)*ease((x-138.95)/.34)
 return y
}
export const westStops=[
 ['ironwork',50,69.6,-42.54,70,-44.497,1.672],
 ['letters',51,105.8,-80.46,111.4,-72,1.12],
 ['pileta',52,102.84,-104.84,110.97,-96.72,.97],
 ['ceramics',53,109.11,-135.44,110.1,-136.94,1.23],
 ['portales',54,95.6,-126.53,84.19,-122.86,3.8],
 ['francisco',55,132.1,-43,163.4,-59.4,15.8]
]
