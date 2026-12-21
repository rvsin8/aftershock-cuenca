// Original letterforms cut from two lines of type. The same vector paths
// are used for the menu, replay cards, screenshots and film titles.
const shapes={
 A:[100,'M0 148 18 0H82L100 148H63L60 119H39L36 148ZM41.5 89H57.5L50 24Z'],
 F:[77,'M1 148V0H77V32H38V60H72V92H38V148Z'],
 T:[91,'M0 0H91V33H64V148H27V33H0Z'],
 E:[78,'M1 0H78V31H38V57.8H72V88.5H38V116.5H78V148H1Z'],
 R:[95,'M1 148V0H57Q93 0 93 32V58Q93 78 78 84L95 148H57L44 92H37V148ZM37 30V64H48Q56 64 56 54V39Q56 30 48 30Z'],
 S:[92,'M0 94H36V111Q36.25 119.5 46.5 119.5Q56.5 119 56.5 111V103Q56.5 96 48 91L22 75Q1 62.5 1 40V33Q1 -1.3 46 -1.3Q90 -1.3 90 31V49H55V37Q55 28 46 28Q37 28 37 36V41Q37 47 45 52L74 70Q92 82 92 104V113Q92 150 46 150Q0 150 0 116Z'],
 H:[92,'M1 0H37V56H55V0H91V148H55V89H37V148H1Z'],
 O:[96,'M1 35Q1 -1.6 48 -1.6Q95 -1.6 95 35V114Q95 149.6 48 149.6Q1 149.6 1 114ZM38 40V108Q38 118 48 118Q58 118 58 108V40Q58 30 48 30Q38 30 38 40Z'],
 C:[93,'M1 36Q1 -1.6 47 -1.6Q92 -1.6 92 34V58H56V41Q56 30 47 30Q38 30 38 41V107Q38 118 47 118Q56 118 56 107V88H92V114Q92 149.6 47 149.6Q1 149.6 1 114Z'],
 K:[99,'M1 0H37V59L60 0H98L66 68.5L99 148H59L38 85V148H1Z']
}
function rng(seed=2303){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const cracks=[
 'M-10 188 54 167 87 153 117 148 97 162 157 139 151 146 227 121 251 106 253 114 302 102 302 107 388 80 376 91 450 66 438 74 548 38',
 'M-16 268 36 253 76 246 67 251 149 232 175 220 195 221 260 204 246 215 305 196 339 190 354 181 353 186 429 166 417 173 489 152 527 148'
]
export function mark(canvas,width=1450){
 const c=canvas.getContext('2d')
 const W=520,H=320
 canvas.width=width;canvas.height=Math.round(width*H/W)
 c.scale(width/W,width/W)
 function line(text,y,gradient){
    const chars=Array.from(text)
    const sum=chars.reduce((a,k)=>a+shapes[k][0]+6,-6)
    c.save();c.translate(44-.108*y,6+y)
    c.transform(466/sum,0,-.108,1,0,0)
    c.fillStyle=gradient
    let x=0
    for(let k of chars){
      const [w,d]=shapes[k]
      const p=new Path2D(d)
      c.save();c.translate(x,0);c.fill(p,'evenodd');c.restore()
      x+=w+6
    }
    c.restore()
 }
 const g=c.createLinearGradient(0,150,40,314)
 g.addColorStop(0,'#ffca53')
 g.addColorStop(.46,'#ffb82e')
 g.addColorStop(1,'#f79429')
 for(let i=0;i<3;i++){
   c.save()
   if(i>0){
     const below=new Path2D(cracks[i-1]+'L540 335H-50Z')
     c.clip(below)
   }
   if(i<2){
     const above=new Path2D(cracks[i]+'L540 -35H-50Z')
     c.translate(0,-1.25);c.clip(above);c.translate(0,1.25)
   }
   c.translate(4-i*4,0)
   line('AFTER',0,'#fff8e7')
   line('SHOCK',158,g)
   c.restore()
 }
 // A few flecks of flaked ink. Seeded so the mark never flickers.
 const r=rng(168)
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<5400;i++){
   const x=520*r(),y=320*r(),m=.18+1.09*r()**6
   c.globalAlpha=.11+.8*r()
   c.beginPath();c.ellipse(x,y,m*(1+5*r()**12),m*.62,r()*.9-.6,0,Math.PI*2);c.fill()
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over'
 return canvas
}
// A single hand-inked sweep under the currently selected item.
export function swatch(){
 const canvas=document.createElement('canvas')
 canvas.width=970;canvas.height=164
 const c=canvas.getContext('2d'),r=rng(99)
 c.fillStyle='#fff'
 for(let i=4;i<161;i++){
    const edge=i<9||i>154
    const x=7+12*r()**5+Math.pow(1-i/166,3)*8
    const y=948-i*.088-83*r()**8-12*Math.cos(i*.14)
    c.globalAlpha=edge?.4+.5*r():.94+.06*r()
    c.fillRect(x+(edge?40*r():0),i,y-x-(edge?73*r():0),1.15)
    c.globalAlpha=.6;c.fillRect(y+10*r(),i,25*r(),1)
 }
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<780;i++){
   const x=5+947*r(),y=160*r()
   c.globalAlpha=(.1+.74*r())*(x<40||x>830||y<14||y>146?1:.23)
   c.fillRect(x,y,1+14*r()**12,1+2*r()**4)
 }
 return 'url('+canvas.toDataURL()+')'
}
// Vector ornament adapted from an eight-point flower and a stepped woven border.
export function ornament(){
 return '<svg viewBox="0 0 188 12" width="188" height="12" aria-hidden="true" fill="none" stroke="currentColor"><path d="M0 6H68M120 6H188M75 6L79 2L83 6L79 10Z M105 6L109 2L113 6L109 10Z M85 6H88V3H91V.5H97V3H100V6H103 M85 6H88V9H91V11.5H97V9H100V6H103"/><path d="M94 3L97 6L94 9L91 6Z" fill="currentColor"/></svg>'
}
