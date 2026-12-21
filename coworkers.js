import * as THREE from 'three';
import {castSurface, LINEN, SKIN, LEATHER, METAL, POLISH, HAIR, TWILL, WOVEN} from './cast-detail.js';

const { PI, sin, cos, max, min } = Math;
const both = [-1, 1];
const mix = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
  const s = max(0, min(1, (x - a) / (b - a)));
  return s * s * (3 - 2 * s);
}

// All dimensions in the rig are millimetres. Each person is one skinned
// mesh, including the clothing, so animating the group takes three draws.
function tailor(material, style) {
  const bones = [], pos = [], colors = [], joints = [], weights = [], indices = [], textile=[];
  const choose = color => {
    if (color===style.hair) return HAIR;
    if (color===style.skin) return SKIN;
    if (color===style.pants) return TWILL;
    if ([0x342828,0x26232a,0x795233,0x604631].includes(color)) return LEATHER;
    return LINEN;
  };
  function joint(parent, x, y, z = 0) {
    const bone = new THREE.Bone();
    bone.position.set(x, y, z);
    bone.origin = bone.position.clone();
    if (parent) {
      parent.add(bone);
      bone.origin.add(parent.origin);
    }
    bone.slot = bones.length;
    bones.push(bone);
    return bone;
  }

  function vertex(bone,x,y,z,c,shade,parent,kind) {
    pos.push(bone.origin.x+x,bone.origin.y+y,bone.origin.z+z);
    colors.push(c.r*shade,c.g*shade,c.b*shade);
    joints.push(bone.slot, bone.parent?.slot ?? 0, 0, 0);
    weights.push(1-parent,parent,0,0);
    textile.push(x+.47*z,y-.32*z,kind);
  }

  // Sew rings from bottom to top. The last value of a row controls how
  // much that ring follows the parent bone at the elbow, knee or waist.
  function shape(bone, color, rows, n=10, adjust=null, kind=choose(color)) {
    const c = new THREE.Color(color);
    const first = pos.length / 3;
    const cloth = color===style.shirt || color===style.pants;
    if(cloth)n=max(16,n);
    rows.forEach(([y,rx,rz,z=0,x=0,shade=1,parent=0], k) => {
      for (let i = 0; i < n; i++) {
        const a = 2*PI*i/n;
        const point={x:rx*cos(a)+x,y,z:rz*sin(a)+z,shade};
        if(cloth && rx>40){
          const gather = sin(4*a+y*.013+bone.slot*.94) + .53*cos(7*a-y*.007);
          const fold = cos(2*a+k*.83+bone.slot);
          const seam = i===0 || i===n/2;
          const f=1+.030*gather+.032*fold;
          point.x = x+(point.x-x)*f;
          point.y += min(7,(y-rows[0][0])*.43)*sin(a*3+k*.61);
          point.z = z+(point.z-z)*f;
          point.shade *= (1+.13*gather+.107*fold)*(seam?.73:1);
        }
        if(adjust)adjust(point,a,k);
        vertex(bone,point.x,point.y,point.z,point.dye??c,point.shade,parent,kind);
        if (k) {
          const u = first + n * k + i;
          const v = first + n * k + (i + 1) % n;
          indices.push(u - n, u, v, u - n, v, v - n);
        }
      }
    });
    const end = first + (rows.length - 1) * n;
    for (let i = 1; i < n - 1; i++) {
      indices.push(first, first + i, first + i + 1, end, end + i + 1, end + i);
    }
  }
  function oval(bone,color,x,y,z,w,h,d,count=8,kind=choose(color)) {
    shape(bone, color, [
      [y-h,w*.25,d*.25,z,x,.64],[y-h*.55,w*.83,d*.83,z,x,.88],
      [y,w,d,z,x],[y+h*.65,w*.76,d*.76,z,x],[y+h,w*.2,d*.2,z,x],
    ],count,null,kind);
  }

  // Following a 3D path with transported ring normals keeps the fittings on
  // the same skinned draw call. Used for frames, straps, laces and chain.
  function pipe(bone,color,r,points,n=5,kind=choose(color)) {
    const start=pos.length/3,c=new THREE.Color(color);
    const t=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();
    for(let j=0;j<points.length;j++){
      const p=points[j],from=points[max(0,j-1)],to=points[min(points.length-1,j+1)];
      t.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]).normalize();
      if(j===0) v.set(0,Math.abs(t.y)>.93?0:1,Math.abs(t.y)>.93?1:0);
      u.crossVectors(v,t).normalize();
      v.crossVectors(t,u).normalize();
      for(let i=0;i<n;i++){
        const a=2*PI*i/n,ra=(p[3]??r)*cos(a),rb=(p[3]??r)*sin(a);
        vertex(bone,p[0]+ra*u.x+rb*v.x,p[1]+ra*u.y+rb*v.y,p[2]+ra*u.z+rb*v.z,c,1,p[4]??0,kind);
        if(j){
          const l=start+j*n+i,k=start+j*n+(i+1)%n;
          indices.push(l-n,k-n,l,k-n,k,l);
        }
      }
    }
  }
  function attach(bone,add) {
    // Vertices are already in bind space, so a child can take ownership
    // without changing their location in the neutral pose.
    const from=joints.length;
    add();
    for(let i=from;i<joints.length;i+=4)joints[i]=bone.slot;
  }
  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('textile', new THREE.Float32BufferAttribute(textile,3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.SkinnedMesh(geo, material);
    mesh.add(bones[0]);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,1170,0),1770);
    return mesh;
  }
  return {joint,shape,oval,pipe,attach,finish};
}

function dress(material, style) {
  const { shirt, pants, skin, hair, bun, clergy, rolled, shawl, pack } = style;
  const { joint, shape, oval, pipe, attach, finish } = tailor(material,style);
  const pelvis = joint(null, 0, 0);
  const spine = joint(pelvis, 0, 55);
  const head = joint(spine, 0, 535, -25);
  const eyelids=joint(head,0,80,-84);
  const mouth=joint(head,0,24,-93);
  const shoulder = bun ? 164 : 184;
  const belt = 0x342828, shoe = 0x26232a, sole = 0x151517;
  const trim = 0xebe5d3;

  // Waist, belt, folded shirt and back yoke.
  shape(pelvis, pants, [
    [-95, 115, 70, 7, 0, .63], [-56, 153, 116, 18], [5, 164, 129, 18],
    [62, 155, 109, 3, 0, .86], [92, 145, 104, 0, 0, .58],
  ], 14);
  shape(pelvis, belt, [[53, 160, 114, 4], [84, 155, 109, 3]], 14);
  shape(spine, shirt, [
    [20, 144, 104, 0, 0, .51, .77], [32, 164, 124, 5, 0, .72, .72],
    [50, 171, 129, 7, 0, 1, .63], [64, 165, 124, 4, 0, .76, .56],
    [88,169,124,2,0,.91,.42],[102,160,116,3,0,.79,.37],
    [117,162,118,4,0,1,.32],[159,bun ? 139 : 157,103,0,0,1,.19],
    [196,bun?141:156,107,0,0,.92,.1],[238,161,111,-3],
    [283,166,120,-3],[319,shoulder-5,122,-7],[356,shoulder+3,127,-8],
    [407, shoulder + 8, 120, -4, 0, .84], [413, shoulder + 7, 122, -4],
    [437, shoulder+7, 115, -6],[460, shoulder, 107, -7], [489, 149, 87, -15],
    [511, 89, 78, -22, 0, .65],
  ], 14);
  shape(spine, skin, [[483, 59, 60, -18], [551, 55, 60, -21, 0, .65], [619, 60, 57, -18, 0, .7]]);
  shape(spine, shirt, [[483, 83, 87, -27], [533, 76, 78, -27, 0, .84]], 12);
  for (const [y, z] of [[415,-127], [330,-132], [244,-119], [154,-104]]) {
    oval(spine, clergy ? 0x353439 : trim, 0, y, z, 5, 5, 4, 5);
  }
  // Leather belt with a framed clasp and tapered loops.
  const brass=0xb28853;
  shape(pelvis,0x795536,[[52,161,115,4],[56,161,115,4]],18,null,LEATHER);
  shape(pelvis,brass,[[51,32,5,-113],[83,32,5,-113]],8,null,METAL);
  shape(pelvis,belt,[[56,25,4,-116],[78,25,4,-116]],8);
  for(const s of both){
    for(const a of [.61,1.46,2.53]){
      const px=152*s*sin(a),pz=3-112*cos(a);
      shape(pelvis,pants,[[42,12,8,pz,px],[63,13,9,pz,px*1.04],
        [93,12,8,pz,px*.98]],6);
    }
  }
  if(clergy){
    shape(spine,0xece6dc,[[495,27,8,-110],[531,27,7,-106]],8);
    shape(spine,0x292934,[[471,17,5,-114],[428,14,6,-127],[346,13,6,-135],
      [211,13,6,-118,0,1,.13],[91,16,6,-115,0,1,.4]].reverse(),6);
    for(const [y,z] of [[446,-132],[407,-137],[281,-134],[216,-125],[156,-110]]){
      oval(spine,0x52505a,0,y,z,5,5,3,6,POLISH);
    }
    // Chain, bail, two-tone pendant and sleeve edge.
    for(const s of both){
      pipe(spine,0xdebf80,2.21,[[0,337,-149],[21*s,369,-142],[44*s,418,-131],[63*s,462,-111],[79*s,501,-78]],5,METAL);
      pipe(spine,0x3c3e47,3.2,[[s*25,494,-109],[s*61,479,-106],[s*85,489,-65]]);
    }
    oval(spine,0xe7c073,0,336,-149,5,8,5,6,METAL);
    shape(spine,0xedc66f,[[261,6,6,-149],[331,6,6,-149]],6,null,METAL);
    shape(spine,0xeac16c,[[302,25,6,-149],[312,25,6,-149]],6,null,METAL);
    shape(spine,0x775740,[[265,2,2,-155],[329,2,2,-155]],5,null,LEATHER);
    // Shirt pocket, detail on flap, and a pen clip.
    shape(spine,0x30313b,[[292,24,8,-114,83],[310,49,8,-115,83],[381,49,8,-122,83]],7);
    shape(spine,0x3c3c47,[[363,47,6,-127,83],[384,48,6,-126,83]],7);
    pipe(spine,brass,3.55,[[58,356,-136],[58,397,-134]],5,METAL);
  }
  if(shawl){
    // Red knitted cardigan and woven shoulder wrap. The stepped diamonds
    // and contrasting borders reference local macana weaving.
    shape(spine,0x872f28,[[70,10,6,-122,0,1,.47],[155,8,6,-112,0,1,.19],
      [281,8,8,-122],[372,9,7,-133]],7,null,WOVEN);
    for(const [y,z] of [[107,-121],[172,-108],[234,-119],[296,-128]])oval(spine,brass,0,y,z,7,6,4,6,METAL);
    const wrap=0xe7bd87, blue=0x173c44, warm=0xa43826;
    shape(spine,wrap,[
      [333,50,134,-6,0,.56],[366,104,137,-6],[408,168,132,-6],
      [444,212,125,-7],[466,202,120,-9],[493,147,116,-13],
      [510,135,108,-18,0,.71],[518,114,96,-21,0,.82],[542,87,84,-20],
    ],22,(p,a,k)=>{ p.y+=7*sin(a*2+.39*k);p.shade*=.94+.11*sin(a*6); },WOVEN);
    for(const [y,w,d,h,color] of [[391,158,144,6,blue],[406,179,142,8,warm],[449,221,135,6,warm],
      [458,218,131,6,blue],[477,191,126,8,warm],[491,163,121,8,blue],[506,141,116,7,0xf4d3a4]]){
      shape(spine,color,[[y,w,d,-9],[y+h,w,d-1,-10]],30,(p,a)=>{p.y+=6*sin(a*2+.6);},WOVEN);
    }
    const pattern=[wrap,0x993225,0x124048,0xedc47d].map(t=>new THREE.Color(t));
    shape(spine,wrap,Array.from({length:7},(_,k)=>[416+5*k,187+6*k,143-k,-9]),96,(p,a,k)=>{
      const v=Math.abs(k-3)+Math.abs(Math.round(a*48/PI)%8-4);
      p.dye=pattern[v<1?1:v<3?3:v<4?0:2];
      p.y+=6*sin(a*2+.6);
    },WOVEN);
    for(const s of both)for(let i=0;i<6;i++){
      const x=s*(24+i*12),zb=-144+.0018*x*x;
      const y=326+6*i;
      pipe(spine,i%3?wrap:warm,3.2,[[x+6*s,y-21,zb-9],[x,y-12,zb-11],[x,y+6,zb-8],[x,y+23,zb]],4,WOVEN);
    }
    // A slim strap catches the light as the visitor turns into the aisle.
    pipe(spine,0x54382a,12,[[172,-10,-27,10,1],[160,31,-63,11,.91],[135,72,-84,11,.63],[118,96,-107,12,.39],[85,171,-104,12,.18],[32,255,-133],
      [-24,343,-156],[-94,436,-147],[-117,494,-115],[-131,516,-15],
      [-99,481,88],[-40,356,151],[28,249,128],[91,178,101,13,.17],[128,98,103,12,.4],[152,48,79,12,.77],[169,13,51,12,.95],[172,-10,-27,10,1]],7,LEATHER);
    shape(pelvis,0x653a24,[[-96,29,73,4,172],[-66,43,96,3,175],[44,37,98,2,169],
      [68,29,81,1,169]],10,null,LEATHER);
    shape(pelvis,0x865131,[[2,41,98,1,173],[49,41,101,1,170],[68,34,94,1,164]],10,null,LEATHER);
    oval(pelvis,brass,214,6,-18,8,12,14,8,METAL);
  }
  if(pack) {
    // A canvas daypack with a zip-around lid, welted side pockets and
    // leather keepers. The hat is tied to two loops on the rear.
    const canvas=0x79624b, trim=0x482e20, binding=0xb08856;
    for(const s of both){
      shape(spine,trim,[[171,15,114,-3,s*122],[337,26,126,-5,s*111],
        [451,33,103,-6,s*131],[500,22,49,-7,s*126]],9,null,LEATHER);
      pipe(spine,canvas,23,[[s*112,270,-102],[s*106,348,-121],[s*109,402,-118],[s*129,455,-86],
        [s*127,490,-39],[s*127,485,29],[s*135,445,104]],7);
      shape(spine,binding,[[281,25,7,-110,107*s],[299,25,7,-116,107*s]],7,null,METAL);
      pipe(spine,trim,10,[[s*111,282,-112],[s*118,232,-101],[s*145,183,-73],[s*165,158,-31],[s*165,138,61],[s*145,136,128]],5,LEATHER);
    }
    shape(spine,canvas,[[64,103,66,120],[79,143,88,146],[128,158,94,145],
      [221,163,92,141],[363,158,94,138],[410,140,77,131],[445,105,54,129]],16);
    shape(spine,trim,[[61,95,62,127],[72,149,87,148],[110,161,95,148]],14,null,LEATHER);
    shape(spine,0x9d7346,[[356,164,102,143],[387,159,99,138],[427,131,86,134],
      [451,95,61,128]],14);
    shape(spine,trim,[[352,165,105,142],[366,169,105,142]],14,null,LEATHER);
    for(const s of both){
      const x=147*s;
      shape(spine,0x946c45,[[105,29,51,138,x],[138,42,72,142,x],[235,33,68,136,x]],10);
      shape(spine,trim,[[206,42,72,141,x],[233,44,72,141,x],[245,31,68,136,x]],10,null,LEATHER);
      oval(spine,brass,185*s,216,139,4,8,8,6,METAL);
      pipe(spine,binding,4,[[99*s,117,208],[136*s,142,203],
        [148*s,254,190],[147*s,372,194],[106*s,429,183],[65*s,433,183]],5);
      pipe(spine,trim,6,[[132*s,168,198],[156*s,178,236],[145*s,193,268],[132*s,217,266],[120*s,303,269],[108*s,347,265],[102*s,399,211]],5,LEATHER);
      shape(spine,binding,[[347,21,8,208,124*s],[379,21,8,204,123*s]],7,null,METAL);
    }
    const hat=(p,a,k)=>{const h=p.y; p.y=254-p.z; p.z=248+h+(.008*p.x-.32)*8*sin(a*2);};
    // Hand-woven toquilla straw with a tapered crown and dark ribbon.
    shape(spine,0xe8c891,[[0,146,165],[5,164,179],[11,160,176],[14,111,122]],28,hat,WOVEN);
    shape(spine,0xae874f,[[5,164,180],[9,163,178]],28,hat,WOVEN);
    shape(spine,0xf2d59c,[[13,105,120],[31,104,117],[79,93,107],
      [101,83,99],[108,73,88],[109,52,73,0,0,.6]],22,(p,a,k)=>{
        if(k>=3)p.y-=20*(1-Math.abs(cos(a)))*smooth(2.8,5,k);
        hat(p,a,k);
      },WOVEN);
    shape(spine,0x251d1c,[[14,109,121],[46,105,117]],22,hat,WOVEN);
    shape(spine,0x534338,[[42,105.5,117.6],[46,105,117]],22,hat,WOVEN);
    for(let k=0;k<3;k++){
      const r=127+10*k;
      shape(spine,0xcba76e,[[11,r+3,r+19],[14,r,r+17]],24,hat,WOVEN);
    }
  }

  // Head cross-sections are offset toward the chin. Indent each orbit,
  // project the cheek bones and tighten the jaw below the mouth.
  const recess=(v,r=1)=>Math.exp(-v*v/(r*r));
  shape(head,skin,[
    [-21,21,28,-59,0,.58],[-14,38,46,-48,0,.84],[-3,52,57,-40],
    [13,61,69,-27],[27,67,76,-20],[39,73,81,-12],[54,78,87,-8],
    [66,80,89,-6],[79,81,89,-4],[91,82,90,-3],[101,83,93,-1],
    [120,82,93,0],[151,75,84,4],[180,46,56,4,0,.74],[192,19,29,4,.68],
  ],26,(p,a)=>{
    const f=max(0,-sin(a));
    const x=Math.abs(p.x);
    const eye=recess(x-32,18)*recess(p.y-82,13)*f;
    const cheek=recess(x-40,21)*recess(p.y-59,14)*f;
    const temple=recess(p.y-91,28)*recess(x-79,5);
    const stubble=bun||clergy?0:smooth(46,17,p.y);
    const aroundMouth=recess(x-21,6)*recess(p.y-31,12)*f;
    const socket=recess(x-31,23)*recess(p.y-71,7)*f;
    p.shade*=1.-.19*aroundMouth-.23*socket;
    p.z+=eye*5-cheek*6;
    p.x*=1-.036*temple;
    p.shade*=(.96-.43*eye-.18*temple+.06*cheek-.37*stubble)
      *(1-.19*smooth(116,145,p.y))*(1-.31*(1-f));
  });
  // Nose, upper lip and slightly open mouth.
  shape(head,skin,[[42,6,6,-95,0,.58],[48,14,13,-98,0,.69],
    [53,13,14,-102],[64,10,11,-99],[90,7,9,-92],[101,5,6,-89]],10);
  const lip=bun?0x9f5047:0x78433a;
  attach(mouth,()=>{
    oval(head,0x381f20,0,21,-96.2,20,5.6,3.3);
    oval(head,lip,0,16.8,-96.7,16.8,2.86,3.1,10,SKIN);
  });
  oval(head,0xc6ac98,0,23.2,-99.1,13.3,1.57,.68,9);
  for(const side of both){
    const s=side;
    oval(head,skin,s*78,59,-2,14,25,17,10);
    oval(head,bun?0xa9634a:0x784636,s*89,58,-6,3.6,14,7.5,7,SKIN);
    oval(head,skin,s*10,49,-98,7,6.8,11);
    oval(head,0x68392d,s*8,46,-106,3.9,1.92,2.6);
    pipe(head,lip,3,[[0,24,-97],[s*8,26,-97],[s*21,21,-93,.9]],6,SKIN);
    // Narrow upper lids, pupils focused toward the same side, arched brows.
    attach(eyelids,()=>{
    oval(head,0xe1c7ac,s*31,80,-81,13.6,5.4,5.3,9,POLISH);
    oval(head,0x35241c,s*31-1.1,80,-85.3,5.1,5.4,2.2,7,POLISH);
    oval(head,0x191918,s*31-1.3,80,-87,3.2,3.4,1.6,6,POLISH);
    oval(head,0xefe2c7,s*31-2.2,82,-88,.93,1,.66,5,POLISH);
    pipe(head,hair,1.3,[[s*15,79,-89,.58],[s*23,84,-87],[s*33,85,-85],[s*46,80,-80,.83]]);
    pipe(head,skin,2.4,[[s*18,76,-88],[s*30,74,-84],[s*42,76,-81]],6);
    });
    pipe(head,hair,3.7,[[s*12,106,-94,2],[s*19,104,-95],[s*36,101,-89],[s*49,98,-81,2.1],[s*55,93,-75,.57]],6);
    if(bun){
      oval(head,0xe9c566,s*83,37,-15,4,5,5,6,METAL);
      const hoop=Array.from({length:13},(_,i)=>{
        const a=i*PI/6;
        return [s*(83+5.5*sin(a)),24+12*cos(a),-12-5*sin(a)];
      });
      pipe(head,0xdfae57,1.62,hoop,4,METAL);
    }
  }
  if(clergy){
    // Bronze reading glasses. The temples follow the ears.
    const bronze=0x735347;
    for(const s of both){
      const frame=Array.from({length:21},(_,i)=>{
        const a=i*PI/10,u=sin(a),v=cos(a);
        return [s*(36+26*Math.sign(u)*Math.abs(u)**.82),78+17*Math.sign(v)*Math.abs(v)**.83,-99+u*8];
      });
      pipe(head,bronze,2.18,frame,5,METAL);
      pipe(head,bronze,1.85,[[61*s,83,-90],[72*s,84,-81],[83*s,85,-38],[83*s,80,-4],[83*s,67,5]],5,METAL);
    }
    pipe(head,bronze,2.17,[[-11,81,-106],[0,85,-109],[11,81,-106]],5,METAL);
  }
  // The hair line rises from the nape to the forehead. Group strands into
  // large masses first, then comb narrow highlights into each parting.
  const salt=clergy?0x625b53:hair;
  shape(head,salt,[
    [24,61,40,48],[65,81,57,42],[92,87,78,22],
    [127,87,105,0,-3],[143,90,108,1,-5],[165,82,104,-5,-7],
    [186,67,84,-3,-9],[197,48,62,-4,-9],[203,19,35,-5,-11],
  ],32,(p,a,k)=>{
    const front=max(0,-sin(a)),fall=sin(9*a+k*.91);
    if(k<3){
      p.y+=(118-p.y)*front;
      p.z+=36*front;
    }else if(k===3){
      p.y+=(clergy?21:3)*front+7*cos(a-.14)*front;
    }
    p.z+=1.8*fall;
    p.x+=1.27*cos(a*7+k*.63);
    p.shade*=.91+.176*fall+.209*sin(14*a+k*.49);
  },HAIR);
  for(const s of both){
    oval(head,salt,80*s,114,-21,9,41,27,8,HAIR);
    if(clergy)oval(head,0x817b74,82*s,103,-17,9,33,25,7,HAIR);
    for(let j=0;j<4;j++){
      const color=clergy?(j%2?0x756c62:0xaba294):(j%2?0x452d21:0x1e1714);
      pipe(head,color,2.5,[[80*s,88+j*4,-36,.51],[84*s,111+j*6,-31],
        [85*s,119+j*6,-5],[83*s,126+j*6,41],[60*s,119+j*6,72,.33]],4,HAIR);
    }
  }
  if(bun){
    oval(head,hair,0,106,79,80,82,45,14);
    const y=style.high?157:63;
    oval(head,0x762f26,0,y,119,51,43,18,12,WOVEN);
    oval(head,hair,-4,y,134,53,53,51,14);
    for(let i=0;i<7;i++){
      const angle=2*PI*i/7;
      const braid=Array.from({length:6},(_,j)=>{
        const a=angle+.24*j,r=28+28*sin(PI*j/5);
        return [r*cos(a)-4,y+r*sin(a),108+13.5*j,6+4.2*sin(PI*j/5)];
      });
      pipe(head,i%2?0x3b281f:0x241816,7,braid,5,HAIR);
    }
  }else if(!clergy){
    oval(head,hair,-27,147,-70,59,37,42,11);
  }
  for(let i=-3;i<=4;i++){
    const c=clergy?(i%2?0x81756c:0x5a514a):(i%2?0x38261e:0x261913);
    const x=i*12;
    pipe(head,c,3.3,[
      [x,138+(clergy?9:0)+.11*x,-94+.013*x*x,.25],[x-8,153,-106+.01*(x-8)**2],
      [x-11,181,-89+.009*(x-11)**2],[x-11,202-.009*x*x,-38],[x-11,195-.012*x*x,27,.47],
    ],4,HAIR);
  }
  const limbs = both.map(side => {
    const arm = joint(spine, side * shoulder, 425, -5);
    const forearm = joint(arm, 0, -306);
    const thigh = joint(pelvis, side * 93, 0);
    const calf = joint(thigh, 0, -440);
    const foot = joint(calf, 0, -430);
    shape(arm, shirt, [
      [-338, 28, 29, 3, 0, .76], [-306, 55, 56, 3, 0, .87],
      [-269, 62, 65, 2], [-250, 55, 60, 3, 0, .65],
      [-216,61,67],[-194,59,66,1],[-182,62,70],[-167,61,65,1,0,.78],
      [-151,63,68],[-136,66,71],[-85,68,77],[-33,70,85],
      [20, 68, 76, 0, 0, 1, .15], [51, 42, 49, 0, 0, .9, .33],
      [61, 21, 23, 0, 0, .7, .45],
    ]);
    const hem = rolled ? -104 : -250;
    shape(forearm, shirt, [
      [hem, 44, 48, 0, 0, .78], [hem+36, 47, 51], [hem+40, 44, 49, 0, 0, .72],
      [hem+45, 58, 60], [-46, 59, 63, 0, 0, .99, .15],
      [0, 52, 54, 0, 0, .81, .5], [35, 42, 42, 0, 0, .72, .77],
    ]);
    const edge = shawl?0x8e2d22:clergy?0x32333d:0x235b57;
    for(const y of [hem,hem+29]){
      shape(forearm,edge,[[y,45,49],[y+6,46,51]],12);
    }
    oval(forearm,clergy?0x797881:brass,44*side,hem+18,-5,5,5,5,5,METAL);
    if(shawl){
      shape(forearm,0xf0c482,[[hem+9,46,51],[hem+13,47,52]],12,null,WOVEN);
      shape(forearm,0x194a53,[[hem+14,47,52],[hem+24,47,53]],12,null,WOVEN);
    }
    if(rolled)shape(forearm,0x47938b,[[hem,51,54],[hem+18,52,56],[hem+28,55,59]],12);
    if(side<0&&clergy){
      shape(forearm,belt,[[-281,32,37],[-264,33,38]],11,null,LEATHER);
      oval(forearm,0xb5aca0,-33,-272,0,5,20,20,8,METAL);
      oval(forearm,0x25232c,-37,-272,0,3,16,16,8);
    }
    shape(forearm, skin, [[-288, 29, 32], [-239, 29, 34], [hem+18, 41, 45, 0, 0, .65]]);
    // Fingers curl independently around the hand. A narrow gap at
    // each second knuckle lets the silhouette read at running distance.
    shape(forearm, skin, [[-347,17,33,0,-3*side],[-331,24,45,-2],
      [-293,26,40,0,0,.88],[-279,27,32]],11);
    oval(forearm,skin,-side*20,-316,-28,13,29,18);
    pipe(forearm,skin,10,[[-side*22,-302,-24],[-side*32,-329,-40],
      [-side*39,-342,-34,8],[-side*37,-352,-24,4]],7);
    for(let i=0;i<4;i++){
      const z=-32+19*i,y=-366+(i===3?11:i===1?-3:0);
      pipe(forearm,skin,10,[[side*7,-330,z,11], [side*12,y+8,z],
        [side*9,y,z],[-side*16,y+3,z],[-side*31,y+12,z,8],
        [-side*35,y+18,z,5]],7);
    }
    shape(thigh, pants, [
      [-475, 38, 43], [-440, 63, 66], [-423, 66, 70, -1, 0, .83],
      [-390,66,69],[-365,68,74],[-333,71,76],[-270,76,81],
      [-178,86,98],[-151,84,102],[-133,89,107],
      [-58, 95, 114, 7, -side*8, 1, .19], [3, 90, 109, 9, -side*12, .88, .56],
      [42, 75, 92, 6, -side*15, .77, .8],
    ]);
    if(pack){
      shape(thigh,0x574638,[[-305,24,64,4,side*77],[-170,27,72,1,side*79]],8,null,TWILL);
      shape(thigh,0x70604c,[[-207,31,76,1,side*80],[-155,31,74,1,side*80]],8,null,TWILL);
      oval(thigh,brass,side*110,-193,0,6,8,8,5,METAL);
    }
    shape(calf, pants, [
      [-441, 61, 65, -9, 0, .6], [-421, 66, 66, -7],
      [-393, 58, 59, 0, 0, .74], [-362, 65, 61], [-329, 58, 59, 0, 0, .8],
      [-236, 60, 64], [-130, 71, 73, 9], [-58, 64, 71, 3, 0, .82, .12],
      [-15, 65, 68, 0, 0, .96, .4], [17, 54, 56, 0, 0, .64, .78],
    ]);
    shape(foot, sole, [[-82, 54, 135, -74], [-66, 57, 139, -74]], 12);
    shape(foot, shoe, [
      [-67, 55, 137, -74, 0, .69], [-41, 57, 132, -73],
      [-31, 55, 117, -60], [6, 47, 65, -11], [25, 43, 55, -3, 0, .61],
    ], 12);
    for(let k=0;k<8;k++){
      const z=-178+27*k;
      shape(foot,0x222020,[[-85,34,9,z],[-79,36,10,z]],6);
    }
    shape(foot,pack?0xc3b499:0x533c30,[[-70,57,139,-74],[-63,58,139,-74]],12,null,LEATHER);
    for(let k=0;k<3;k++){
      const z=-87-18*k;
      pipe(foot,pack?0x987e6c:0x19181a,3.2,[[-27,-1-5*k,z],[0,2-4*k,z-7],[27,-1-5*k,z-12]],4);
    }
    return { side, arm, forearm, thigh, calf, foot };
  });
  const mesh=finish();
  mesh.name=clergy?'Parish priest':pack?'Visitor with toquilla hat':'Visitor in woven macana';
  return {mesh,pelvis,spine,head,limbs,eyelids,mouth};
}

// Uniform samples of a sprint, from heel strike through push-off, leg
// recovery and the next heel strike. Angles are relative to vertical.
const hips = [.49,.41,.26,.03,-.28,-.26,.07,.57,.96,1.07,.96,.70];
const shins = [.19,-.16,-.43,-.55,-.76,-1.4,-1.82,-1.65,-1.08,-.47,.07,.30];
const shoes = [.10,0,0,-.23,-.73,-1.1,-1.13,-.93,-.65,-.37,-.12,.07];
function sample(keys, phase) {
  const n = keys.length, f = phase*n, i = Math.floor(f), t = f-i;
  const a = keys[(i+n-1)%n], b = keys[i%n], c = keys[(i+1)%n], d = keys[(i+2)%n];
  return b + .5*t*(c-a + t*(2*a-5*b+4*c-d + t*(3*(b-c)+d-a)));
}

function animate(actor, time, quake, elapsed, distance) {
  const { mesh, pelvis, spine, head, limbs, shadow, spec, index } = actor;
  const { speed, start, lane, initial, yaw, wait, size, brace, aisle } = spec;
  const tick = elapsed - wait;
  const run = smooth(-.02, .45, tick);
  const traveled = speed * (tick <= 0 ? 0 : tick < .44 ? tick*tick/.88 : tick-.22);
  const u = start + traveled;

  // The cross aisle between pews runs from 15.5 m to 20.2 m. Split the
  // visitors into opposite aisles, keeping the centre free for the player.
  const side = Math.sign(lane);
  const radius = 2.05;
  const arc = max(0, u - (aisle-radius));
  const turn = min(PI/2, arc/radius);
  // After the first turn they cross a gap in the pews, then turn again
  // to follow the side aisles between the piers and the outer pews.
  const cut = max(0, arc-radius*PI/2);
  const cross = 10.55 - Math.abs(lane) - radius;
  const exitRadius = 1.25;
  const exit = max(0, cut-cross);
  const bend = min(PI/2, exit/exitRadius);
  const x = mix(initial, lane, smooth(0, 2.55, traveled)) +
    side*(radius*(1-cos(turn)) + min(cut,cross) + exitRadius*sin(bend));
  const d = u - arc + radius*sin(turn) + exitRadius*(1-cos(bend)) + max(0,exit-exitRadius*PI/2);
  mesh.visible = shadow.visible = d > distance-1 && d < 31;
  if (!mesh.visible) return;
  const bank = side*(sin(turn*2)-sin(bend*2));
  const flinch = smooth(.08*index, .08*index+.27, time) * (1-run);
  const tremble = sin(13*time+index)*quake;
  // Shock produces a short first blink, followed by staggered natural blinks.
  const blinkPhase=(Math.max(0,time)+index*.87+1.38)%3.17;
  const first=1-smooth(0,.093,Math.abs(time-.177-index*.115));
  const blink=max(first,1-smooth(.01,.079,Math.abs(blinkPhase-1.58)));
  actor.eyelids.scale.y=1-.92*blink;
  actor.mouth.scale.y=.73+.32*flinch+.19*quake*sin(index*3+time*5.1);
  const guard = flinch * (.72 + .11*sin(3*time+index) + .17*quake);
  const crouch = (guard*.48 + flinch*.23) * (1 + .1*tremble);
  const reaction = index*1.63 + time*3.8;
  const glance = sin(reaction)*flinch;
  const shift = min(1, traveled/2.55);
  const sidestep = Math.atan((lane-initial)*6*shift*(1-shift)/2.55);
  const aim = yaw*(1-smooth(-.05,.52,tick)) - side*(turn-bend) + glance*.16 - sidestep;
  mesh.rotation.y = aim;
  mesh.position.set(x, .04, -d);

  const phase = (traveled/(2.87*size)+index*.31) % 1;
  const cycle = phase*2*PI;
  const step = phase % .5;
  const flight = run * sin(PI*smooth(.295,.5,step));
  const sway = run*sin(cycle+.55);
  const forward = index%2 ? 1 : -1;

  // Ballistic centre-of-mass motion over the fallen support. The free leg
  // folds underneath while the other knee leads the landing.
  const air = start < 10 ? (u-10)/speed : 1;
  const height = max(0, .795 - 4.905*air*air);
  const leap = smooth(.435, .092, Math.abs(air));
  const load = smooth(.58,.42,Math.abs(air)) * smooth(.26,.425,Math.abs(air));
  const drive = run * (1-leap);
  let contactHeight = 0;
  for (const { side, arm, forearm, thigh, calf, foot } of limbs) {
    const stride = (phase + (side===1 ? 0 : .5)) % 1;
    const lead = side === forward;
    const kick = sin(cycle+side*PI*.5+.87);
    const stance = mix(.065, .58, crouch) + side*.12;
    const flex = .17 * load;
    const hip = mix(mix(stance,sample(hips,stride),run),
      lead ? 1.55-.6*air : .08+.93*air, leap) + flex;
    const shin = mix(mix(stance-.15-.82*crouch,sample(shins,stride),run),
      lead ? -.12+air*1.1 : -1.95+.35*air, leap) - flex;
    const shoe = mix(sample(shoes,stride)*run,lead ? -.13 : -1.25,leap);
    thigh.rotation.set(hip, 0, side*(.075*(1-run)+.069*leap));
    calf.rotation.x = shin-hip;
    foot.rotation.x = shoe-shin;
    const sole = 82*cos(shoe) + max(61*sin(shoe), -209*sin(shoe));
    contactHeight = max(contactHeight, 440*cos(hip) + 430*cos(shin) + sole);

    const cover = flinch * (lead ? 1 : .58) * (1 + .058*sin(reaction));
    const reach = mix(-.07, -.16-.86*kick, run) + (lead ? brace.raise : brace.otherRaise)*cover;
    arm.rotation.set(mix(reach, lead ? -.70 : 1.18, leap),
      side*(.06+.16*run), side*(.145+.065*run+.43*leap+brace.spread*cover), 'ZYX');
    const bend = .26 + (lead ? brace.bend : brace.otherBend)*cover;
    forearm.rotation.set(mix(bend,1.42-.19*kick,run)-.49*leap,
      side*(.18+brace.twist*cover), -side*(.06+.19*run+.18*cover), 'YXZ');
  }

  // Keep the supporting shoe on the floor. During flight switch to a
  // continuous pelvis curve so drawing up the feet doesn't lower the body.
  const hipY = mix(max(contactHeight, run*(832 + 69*flight)), 905, leap);
  pelvis.position.set(20*sway, hipY + height*1000/size, 0);
  pelvis.rotation.y = .115*drive*cos(cycle+.87);
  spine.rotation.set(-.037-brace.lean*crouch-.231*run-.19*leap-.14*load,
    -.34*drive*cos(cycle+.87) + .13*glance, .047*sway + .06*tremble*flinch - bank*.24,'YXZ');
  head.rotation.set(.04+.105*run+.09*leap+.07*glance+.038*drive*cos(2*cycle),
    .46*glance+.13*drive*cos(cycle+.87)-.34*bank, .047*glance, 'YXZ');

  shadow.position.set(x+.09, .052, -d-.06);
  shadow.rotation.z = aim;
  shadow.material.opacity = (.46-.20*height) * (1-.22*flight);
}

function contactShade() {
  const n = 48, pixels = new Uint8Array(n*n*4);
  for (let i=0; i<n*n; i++) {
    const x = (i%n+.5)/n-.5, y = (Math.floor(i/n)+.5)/n-.5;
    pixels[i*4+3] = 255 * max(0, 1-4*(x*x+y*y))**2.5;
  }
  const texture = new THREE.DataTexture(pixels,n,n);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function coworkers(scene) {
  const group = new THREE.Group();
  group.name = 'Cathedral visitors';
  scene.add(group);
  const material = castSurface();
  const map = contactShade();
  const shadowShape = new THREE.PlaneGeometry(1.28, 1.9);
  const visitors = [
    { shirt:0x272831, pants:0x24232b, skin:0xb67050, hair:0x473e37, clergy:true,
      brace:{raise:2.35, otherRaise:2.35, bend:1.53, otherBend:1.53, spread:-.025, twist:.1, lean:.31},
      size:1.04, start:4.67, initial:-2.18, lane:-3.05, wait:.08, speed:5.84, yaw:-2.28, aisle:17.3 },
    { shirt:0xb5452e, pants:0x342f37, skin:0xd68e67, hair:0x301c17, bun:true, high:true, shawl:true,
      brace:{raise:1.18, otherRaise:1.85, bend:.42, otherBend:1.6, spread:.65, twist:-.21, lean:.21},
      size:.962, start:6.41, initial:2.24, lane:3.03, wait:0, speed:5.98, yaw:2.48, aisle:17.85 },
    { shirt:0x38837e, pants:0x423c37, skin:0xb46e4e, hair:0x1f1816, rolled:true, pack:true,
      brace:{raise:.87, otherRaise:.87, bend:.86, otherBend:.86, spread:.22, twist:.14, lean:.8},
      size:1.005, start:12.42, initial:-2.18, lane:-3.05, wait:.13, speed:5.43, yaw:-.75, aisle:18.45 },
  ].map((spec,index) => {
    const rig = dress(material,spec);
    rig.mesh.scale.setScalar(.001*spec.size);
    const shadow = new THREE.Mesh(shadowShape, new THREE.MeshBasicMaterial({
      map, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
    }));
    shadow.rotation.x = -PI/2;
    shadow.renderOrder = 2;
    group.add(rig.mesh, shadow);
    return { ...rig, shadow, spec, index };
  });
  let launch;
  return (time, distance, quake) => {
    material.userData.dust.value=.34*smooth(.5,6,time);
    group.visible = distance < 22;
    if (distance <= 0) launch = undefined;
    if (!group.visible) return;
    if (distance > 0 && (launch === undefined || time < launch)) launch = time;
    const elapsed = launch === undefined ? -.1 : time-launch;
    for (const actor of visitors) animate(actor, time, quake, elapsed, distance);
  };
}
