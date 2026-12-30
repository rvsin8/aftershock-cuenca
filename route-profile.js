// A route-side-view signature sampled from the simulation's own ground function.
// All routes use one 0–30 m game-relative height scale; this is not surveyed
// terrain and does not show jump or zipline flight arcs.
export function surfaceProfile(course){
 if(!course||typeof course.ground!=='function'||!Number.isFinite(course.length)||course.length<=0)throw TypeError('Invalid route');
 const points=Array.from({length:97},(_,i)=>{
  const distance=course.length*i/96,height=course.ground(distance);
  if(!Number.isFinite(height)||height<0||height>30)throw RangeError('Route height outside profile scale');
  return {distance,height,x:5+150*i/96,y:34-height};
 });
 return {points,min:Math.min(...points.map(p=>p.height)),max:Math.max(...points.map(p=>p.height))};
}
export function profileMarkup(course,lang='en'){
 const p=surfaceProfile(course),es=lang==='es';
 const range=es?'Altura relativa de la superficie, no un mapa de terreno real. No muestra saltos ni el vuelo en tirolesa.':'Game-relative surface height, not a real terrain survey. Jump and zipline travel arcs are not shown.';
 const line=p.points.map((v,i)=>(i?'L':'M')+v.x.toFixed(2)+' '+v.y.toFixed(2)).join(' ');
 const area=line+'L155 34H5Z';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 36" role="img" aria-label="'+range+'"><title>'+range+'</title><rect x="1" y="1" width="158" height="34" rx="2" fill="#112c32" stroke="#63858a"/><path d="M5 34H155" stroke="#71878a" stroke-width=".65"/><path d="'+area+'" fill="#b5853c" fill-opacity=".24"/><path d="'+line+'" fill="none" stroke="#ffca55" stroke-width="1.6" stroke-linejoin="round"/><circle cx="5" cy="'+p.points[0].y.toFixed(2)+'" r="1.5" fill="#fff8e7"/><circle cx="155" cy="'+p.points.at(-1).y.toFixed(2)+'" r="1.5" fill="#fff8e7"/></svg>';
}
