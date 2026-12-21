// Metres south, east and up. Each anchor is the center of the chest when
// probing a flower. Support points are inside existing pots or garden soil.
export const birdSites=[
 {id:'roses',stop:'roses',x:44.524,d:-17.976,y:1.349,yaw:-1.80,side:1,
  root:[44.648,-17.731,.873],seed:.31,rate:1.046},
 {id:'gardens',stop:'gardens',x:-14.03,d:135.47,y:1.39,yaw:-.39,side:-1,
  root:[-13.642,135.604,.23],seed:1.47,rate:.962},
 {id:'courtyard',stop:'courtyard',x:-48.055,d:44.953,y:1.624,yaw:-.663,side:-1,
  root:[-47.491,45.137,.789],seed:2.79,rate:1.013}
]
const {PI,min,max,sin,cos}=Math
const tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
const sat=x=>max(0,min(1,x))
const ease=x=>x*x*x*(10+x*(6*x-15))
const windowed=(a,b,c,d,x)=>ease(sat((x-a)/(b-a)))*ease(sat((d-x)/(d-c)))
// Different distances and dwell times make each short flight distinct.
// Each row gives time, forward displacement, clearance from the flowers,
// height, body turn and head angle. Positions are local millimetres.
const flight=[
 [0,0,0,0,0,.22],[.72,-1,0,-1,0,.22],[1.05,-16,3,2,.02,.16],
 [1.28,1,0,0,0,.22],[1.83,0,0,0,0,.22],[2.19,-117,74,82,.12,-.28],
 [2.78,-119,97,88,.31,-.12],[3.06,-121,103,76,.65,.07],
 [3.45,-306,221,182,.39,.15],[4.02,-319,208,166,.06,-.03],
 [4.32,-294,186,146,-.29,-.17],[4.75,-93,52,35,-.17,-.02],
 [5.15,-78,37,22,-.14,.09],[5.46,-8,2,-3,0,.22],
 [5.64,1,0,0,0,.22],[6.52,0,0,0,0,.22],[6.82,-58,38,21,-.21,-.13],
 [7.53,-59,44,41,-.48,.03],[7.93,-175,211,212,.43,.14],
 [8.46,-188,217,202,.61,.17],[8.92,-197,226,193,.23,-.27],
 [9.24,-178,191,164,-.25,-.19],[9.58,-237,154,66,-.54,-.12],
 [10.42,-252,139,53,-.37,.07],[10.94,-88,29,18,-.11,.07],
 [11.44,-69,21,16,-.07,.11],[11.84,0,0,0,0,.22],[12,0,0,0,0,.22]
]
export function birdAt(site,t=0,sky=0){
 const {seed,rate,side:s}=site
 const perched=sky===2
 const u=t*rate+seed
 const q=((t*rate+seed*.192)%12+12)%12
 let k=1
 while(flight[k][0]<q)k++
 const a=flight[k-1],b=flight[k]
 const interval=b[0]-a[0],z=(q-a[0])/interval
 const h=ease(z),v=30*z*z*(1-z)*(1-z)/interval
 const forward=mix(a[1],b[1],h)
 const sip=perched?0:sat(1+forward/7)
 const hover=perched?0:sat(-forward/46)
 const dx=b[1]-a[1],dy=b[3]-a[3],dr=b[2]-a[2]
 const dart=perched?0:min(1,Math.sqrt(dx*dx+dy*dy+dr*dr)*v*.001)
 const thrust=perched?0:dx*v*.001
 const bank=perched?0:dr*v*.001
 const climbing=perched?0:dy*v*.001
 const ahead=perched?-.025:.001*(forward+hover*(4.2*sin(14*u)+2.8*sin(24*u))+.9*sip*cos(28*u))
 const across=perched?s*.058:.001*s*(mix(a[2],b[2],h)+hover*(6.3*cos(9*u)+2.1*sin(17*u)))
 const rise=perched?-.087:.001*(mix(a[3],b[3],h)+hover*(6.4*sin(13*u)+3.5*sin(6*u))+.45*sin(34*u))
 const c=cos(site.yaw),l=sin(site.yaw)
 const blink=(u+.76*seed)%3.73
 const scan=windowed(2.57,2.79,3.14,3.42,q)+windowed(7.97,8.13,8.57,8.88,q)
 const pitch=perched?.682:.78+.038*hover*sin(11.6*u)-.298*thrust+.146*climbing+.108*dart*sin(tau*z)
 const pan=perched?.41*sin(2.86*u)+.114*cos(6.07*u):
     s*(hover*(.127*sin(10.24*u)-.134*cos(6.6*u))-.458*scan-.118*bank)
 // The actual shutter and collision tests evaluate this same function.
 // No integrated state or random samples are needed to restore a pose.
 return {
   x:site.x+c*across-l*ahead,d:site.d+l*across+c*ahead,y:site.y+rise,
   yaw:site.yaw-s*(perched?.204:mix(a[4],b[4],h)),pitch,
   tilt:perched?.116+.082*sin(3.12*u):mix(a[5],b[5],h)+hover*.064*cos(9*u),
   roll:perched?0:-s*(.19*bank+.049*hover*sin(8*u)),pan,
   feed:sip,perched,dart,blink:windowed(.14,.18,.198,.245,blink),
   fan:perched?.16+.037*sin(2.4*u):.33+.11*hover+.38*dart+.108*cos(8.2*u),
   beat:tau*((38.2+seed*.742)*t+.229*sin(4.69*u)+.38*sin(2.31*u)-.229*sin(4.69*seed)-.38*sin(2.31*seed)),
   time:u
 }
}
