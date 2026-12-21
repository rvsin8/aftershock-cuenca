import * as THREE from 'three';
import { castSurface, LINEN, SKIN, LEATHER, METAL, DIAL, POLISH, TWILL, WOVEN } from './cast-detail.js';

// Dimensions below are in millimetres. Each side uses one mesh each for
// forearm, palm, deforming fingers and (only during a slide) leg.
const TAU = Math.PI * 2;
const { sin, cos, max, min } = Math;
const tint = value => new THREE.Color(value);
const mix = (a, b, weight) => a + (b - a) * weight;
const ease = (start,end,t) => THREE.MathUtils.smoothstep(t,start,end);
const identity = p => p;
class Parts {
  kind = LINEN;
  textile = [];
  positions = [];
  colors = [];
  indices = [];

  vertex(p, c, shade) {
    this.positions.push(...p);
    this.textile.push(p[0] + p[1]*.34, p[2] + p[1]*.13, this.kind);
    this.colors.push(c.r * shade, c.g * shade, c.b * shade);
  }

  // A set of rounded cross-sections, moving from the far end toward us.
  loft(rows, color, n = 20, power = 1, transform = identity, cap = true) {
    const start = this.positions.length / 3;
    const round = v => Math.sign(v) * Math.pow(Math.abs(v), power);
    rows.forEach(([z, w, h, x = 0, y = 0, shade = 1, hex = color], i) => {
      const c = tint(hex);
      for (let j = 0; j < n; j++) {
        const a = TAU * j / n;
        const p = [x + w * round(cos(a)), y + h * round(sin(a)), z];
        this.vertex(transform(p, i, j), c, shade);
        if (!i) continue;
        const k = start + n * i, a0 = k + j, a1 = k + (j + 1) % n;
        this.indices.push(a0 - n, a1 - n, a0, a1 - n, a1, a0);
      }
    });
    if(!cap)return;
    const end = start + n * (rows.length - 1);
    for (let j = 1; j < n - 1; j++) {
      this.indices.push(start, start + j + 1, start + j, end, end + j, end + j + 1);
    }
  }

  box(p, size, hex, angle = 0) {
    const [x, y, z] = p;
    const [w, h, d] = size.map(a => a / 2);
    this.loft([[-d, w, h], [d, w, h]], hex, 4, 1, (_, i, j) => {
      const u = (j === 0 || j === 3) ? w : -w;
      const v = j < 2 ? h : -h;
      return [x + u * cos(angle) + v * sin(angle), y + v * cos(angle) - u * sin(angle), z + (i ? d : -d)];
    });
  }

  mesh(material, bounds) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('textile',new THREE.Float32BufferAttribute(this.textile,3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    // Three caches the first computed sphere. Give deforming parts the
    // full range of motion so a closed fist never clips an extended hand.
    if(bounds)geometry.boundingSphere=bounds;
    else geometry.computeBoundingSphere();
    return new THREE.Mesh(geometry, material);
  }
}

// Several thousand vertices deform each frame. Accumulate area-weighted
// normals in-place using the indexed streams, without any per-face objects.
function updateTissue(geometry) {
  const {position,normal}=geometry.attributes;
  const vertices=position.array, ids=geometry.index.array, n=normal.array;
  n.fill(0);
  for(let i=0;i<ids.length;i+=3){
    const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2];
    const x=vertices[b]-vertices[a],y=vertices[b+1]-vertices[a+1],z=vertices[b+2]-vertices[a+2];
    const u=vertices[c]-vertices[a],v=vertices[c+1]-vertices[a+1],w=vertices[c+2]-vertices[a+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
  }
  // Normalize here so the mesh is also ready for CPU inspection and export.
  for(let i=0;i<n.length;i+=3){
    const length=Math.sqrt(n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2])||1;
    n[i]/=length;n[i+1]/=length;n[i+2]/=length;
  }
  position.needsUpdate=true;
  normal.needsUpdate=true;
}

const skin = 0xc07e60;
const knuckle = 0xbc6b50;
const cuff = 0xc1d7df;
const cotton = 0x99b9cd;
const silver = 0xd7d8d4;

// The leather keeper runs across the wrist. The crown faces the fingers.
// u runs toward the elbow, v toward the little finger, h toward the crystal.
const dial = ([u,v,h]) => [v,h,24.5+u];
function mark(parts, a, r, w, d, h, color, thickness=.21) {
  parts.loft([[-thickness*.5,w/2,d/2],[thickness*.5,w/2,d/2]],color,4,1,(_,i,j)=>{
    const u = j===0||j===3 ? w/2 : -w/2;
    const v = r + (j<2?d/2:-d/2);
    return dial([u*cos(a)+v*sin(a),v*cos(a)-u*sin(a),h+(i-.5)*thickness]);
  });
}

function addWatch(parts) {
  const band = 0x4b2a21;
  const light = 0xfbedd0;
  const dark = 0x272625;
  parts.kind = LEATHER;
  parts.loft([
    [12,34,25,0,0,.35], [12.6,36,26,0,0,.77], [13,36.6,27],
    [14,36.5,27,0,0,.72], [14.5,36.4,26.8,0,0,.63],
    [16.5,36.8,27.1,0,0,.92], [18,37,27.3],
    [31,37.5,27.4], [32.5,37.4,27.1,0,0,.92],
    [34.5,37,26.8,0,0,.71], [35,37.1,27,0,0,.86],
    [36.3,37,27,0,0,.95], [37,36,26,0,0,.44],
  ], band, 48);
  for(const side of [-1,1]){
    parts.kind = WOVEN;
    for (const z of [15.5,33.5]) for (let i=0;i<13;i++){
      const a = .80 + .123*i;
      parts.box([side*(z<25?36.84:37.35)*sin(a),27.14*cos(a),z],[3.04,.76,.61],0xd0a077,side*(a+.24*sin(a*2)));
    }
    parts.kind = METAL;
    for(const z of [12.3,36.7]){
      // Chamfered lugs and raised pin caps.
      parts.loft([
        [z-1.6,4.8,1.5,side*21,24,.58],[z-1.22,5.5,2.4,side*21,24.5],
        [z+1.22,5.5,2.4,side*21,24.5],[z+1.6,4.9,1.5,side*21,24,.82]
      ], silver,10,.53,([x,y,v])=>[x,y-.52*(side*x-21),v]);
      parts.loft([[z-1.73,1.02,1.02,side*24,22.9],[z+1.73,1.02,1.02,side*24,22.9]],0xb2ada9,8);
    }
  }
  parts.kind = METAL;
  parts.loft([
    [22,17,17,0,0,.24], [24.5,21.8,21.8,0,0,.52],
    [25.4,23.2,23.2], [27,23.3,23.3,0,0,.78],
    [27.9,23.1,23.1,0,0,.43], [28.2,23,23,0,0,.4],
    [28.6,23.5,23.5], [29.5,23.6,23.6,0,0,1.15],
    [31.5,23.6,23.6], [32,23.2,23.2,0,0,.65],
    [33,22.5,22.5,0,0,1.2],[33.2,22,22],
    [33.2,20.6,20.6,0,0,.82],[32.4,20.2,20.2,0,0,.74],
    [32.2,19.9,19.9,0,0,.2],
  ],silver,64,1,dial,false);
  for(let k=0;k<48;k++)mark(parts,k*TAU/48,23.52,.81,.3,30.49,0x828179,1.43);
  // Pin buckle on the underside. Curve the frame over the leather
  // rather than letting a straight bar cut into the wrist.
  const bottom=([x,y,z])=>[x,y-28+.0094*x*x,z];
  for(const z of [11.17,37.83]){
    parts.loft([[z-1,11.9,1.02],[z+1,11.9,1.02]],0xc7c9c8,12,.43,bottom);
  }
  for(const x of [-10.6,10.6,0]){
    parts.loft([[11.45,1.27,1,x],[37.54,1.27,1,x]],0xb5b2a9,8,1,bottom);
  }
  parts.kind=LEATHER;
  parts.loft([[13.2,3.1,1.15,-16],[35.8,3.1,1.15,-16]],0x582d24,10,.45,bottom);
  parts.kind=METAL;
  // Knurled crown.
  parts.loft([[-2.8,2.5,2.5],[-2.4,3.25,3.25],[-.4,3.25,3.25],[0,2.7,2.7],[2,2.55,2.55]],
    silver,28,1,([x,y,z],i,j)=>[x*(j%2?.95:1.05),29+y*(j%2?.95:1.05),z+1.2]);
  parts.kind = DIAL;
  // Radial sunburst brushing behind the minute track.
  const rows = [[32.20,20,20],[32.26,19.86,19.86],[32.26,18.13,18.13],[32.26,18,18],
    [32.25,17.73,17.73],[32.22,16.82,16.82],[32.22,16.5,16.5],[32.23,16.28,16.28],
    [32.25,12.25,12.25],[32.24,11.98,11.98],[32.24,11.75,11.75],[32.24,1,1]];
  const offset = parts.colors.length;
  const facets=72;
  parts.loft(rows,0x103748,facets,1,dial,false);
  for(let k=0;k<rows.length;k++)for(let j=0;j<facets;j++){
    const ray = [.53,.61,.66,3.4,.91,.72,2.7,.76,1.03,1.62,1.03,1.14][k]*
      (1.02+.36*cos(j*TAU/36)+.18*sin(j*17));
    for(let n=0;n<3;n++)parts.colors[offset+(k*facets+j)*3+n]*=ray;
  }
  for(let i=0;i<60;i++){
    const a = -TAU*i/60, major = i%5===0;
    if(major){
      parts.kind = METAL;
      mark(parts,a,16.37,1.73,5.12,32.56,0xd9bc8c);
      parts.kind = DIAL;
      mark(parts,a,16.37,i%15===0?1.48:.9,4.05,32.79,light);
      if(!i)mark(parts,a,16.37,.35,4.1,32.94,dark);
    }else mark(parts,a,18.8,.4,1.53,32.54,0xc3c5bf);
  }
  // Eight scallops echo the cathedral's rose window. Relief and radial
  // brushing keep the glint moving as the wrist turns.
  parts.kind=DIAL;
  parts.loft([[32.39,1.55,1.55],[32.39,1.39,1.39]],0xc1995b,80,1,([x,y,h],i,j)=>{
    const a=j*TAU/80, r=5.1+.89*cos(8*a);
    return dial([x+r*cos(a),y+r*sin(a),h]);
  },false);
  for(let i=0;i<8;i++)mark(parts,i*TAU/8,8.53,.47,1.43,32.5,0xc69f6b);
  parts.kind = METAL;
  parts.loft([[33.45,1.77,1.77],[34.27,1.36,1.36],[34.28,1.1,1.1]],silver,16,1,dial);
  parts.kind=DIAL;
  parts.loft([[34.31,.95,.95],[34.48,.73,.73]],0x5d3931,12,1,dial);
}

// Give the three hands independent, continuous movement in one tiny draw.
// Derive each from simulation time so a retry or a replay returns to the
// same instant. Positive Y rotation runs clockwise on the mirrored left arm.
function movement(material) {
  const parts=new Parts();
  const pivots=[];
  const pointer=(length,width,h)=>{
    parts.kind=METAL;
    parts.loft([[-2.6,width*.38,.1],[3.4,width*.61,.16],[length-2,width*.43,.14],
      [length,.09,.06]],0xe8c79a,6,.66,([x,y,z])=>dial([-x,z,h+y]));
    parts.kind=DIAL;
    mark(parts,0,(length+1.2)/2,width*.60,length-4,h+.17,0xfff9de,.12);
    pivots.push(parts.positions.length);
  };
  pointer(12.38,2.43,33.08);
  pointer(17.08,1.82,33.48);
  mark(parts,0,6.13,.55,24.47,33.86,0xf47824);
  mark(parts,0,-4.79,1.64,2.31,33.87,0xeb691d);
  mark(parts,0,16.02,.84,3.81,33.88,0xffb145);
  pivots.push(parts.positions.length);
  const watch=parts.mesh(material,new THREE.Sphere(new THREE.Vector3(0,34,24.5),21));
  watch.name='Watch movement';
  const {position,normal}=watch.geometry.attributes;
  const pos=position.array,n=normal.array;
  const xyz=pos.slice(),rest=n.slice();
  position.setUsage(THREE.DynamicDrawUsage);
  normal.setUsage(THREE.DynamicDrawUsage);
  watch.userData.advance=time=>{
    // The run begins at 3:42:07.
    const elapsed=3*3600+42*60+7+time;
    for(let i=0,k=0;i<3;i++){
      const angle=TAU*elapsed/(i===0?43200:i===1?3600:60);
      const c=cos(angle),s=sin(angle);
      for(;k<pivots[i];k+=3){
        const x=xyz[k],z=xyz[k+2]-24.5;
        pos[k]=c*x+s*z;
        pos[k+2]=24.5+c*z-s*x;
        n[k]=c*rest[k]+s*rest[k+2];
        n[k+2]=c*rest[k+2]-s*rest[k];
      }
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
  return watch;
}

// A slim, knotted wristband in Ecuador's colors with an interlocking diamond
// motif. Ribs follow the wrist so the pattern holds on the inside of the arm.
function addBand(parts){
  parts.kind = WOVEN;
  parts.loft([[21.5,34,25,0,0,.46],[22.1,35.6,26.8],[34.5,36.6,27.6],[35,35.4,26.5,0,0,.42]],0x312733,40);
  const steps=80, rings=10;
  for(let row=0;row<rings;row++){
    const z=22.67+row*1.25, start=parts.colors.length;
    const colors=[0x251f27,0xe5b649,0xe0a939,0xf6c650,0x244475,0x285b8b,0x244475,0x9e3830,0xb4432d,0x221c25];
    parts.loft([[z-.62,35.5+.108*row,26.63+.091*row,0,0,.67],[z,36.2+.108*row,27.12+.091*row],[z+.62,35.53+.108*row,26.63+.091*row,0,0,.83]],
      colors[row],steps,1,([x,y,z],_,j)=>[x,y,z+.33*(j%2)-.14],false);
    for(let j=0;j<steps;j++){
      const d=Math.abs(row-4.5)+Math.abs(((j+4)%16-8)*.7);
      if(d>4.25)continue;
      const c=tint(d>3.05?0x2a2230:d>2.03?0xe5ba6f:d>.78?0x222c36:0xe4ac48);
      for(let k=0;k<3;k++){
        const p=start+3*(k*steps+j),light=k===1?1:.68;
        parts.colors[p]=light*c.r;
        parts.colors[p+1]=light*c.g;
        parts.colors[p+2]=light*c.b;
      }
    }
  }
  // A sliding knot at the side of the wrist. Two braided tails tuck
  // back under the knot, with small brass crimp beads at the ends.
  const point=([u,v,z])=>{
    const a=2.55-u/34;
    return [(36.9+v)*cos(a),(27.9+v)*sin(a),z];
  };
  const blue=0x142b4b,red=0xa6372a,gold=0xefbb50;
  for(const s of [-1,1]){
    parts.kind=WOVEN;
    for(let k=0;k<2;k++){
      const rows=[];
      for(let j=0;j<=13;j++){
        const u=j/13,a=TAU*(j/5+k*.5);
        rows.push([25+u*17,.93,.81,s*(2.2+3.92*u)+.49*cos(a),1.27+.69*sin(a),.91+.09*cos(a)]);
      }
      parts.loft(rows,k?blue:s>0?gold:red,5,1,point);
    }
    parts.kind=METAL;
    parts.loft([[39.8,1.38,1.41],[40.28,1.76,1.78],[42.07,1.76,1.78],[42.46,1.38,1.41]],
      0xbe8a53,8,1,([u,v,z])=>point([u+s*6.1,v+1.3,z]));
  }
  parts.kind=WOVEN;
  for(let j=0;j<5;j++){
    const z=24.1+j*1.82;
    parts.loft([[z-.91,4.61,1.52,0,1.51,.63],[z,4.91,2.51,0,1.53],[z+.91,4.61,1.53,0,1.52,.74]],
      [blue,red,gold,red,blue][j],10,.74,([u,v,z])=>point([u,v,z+.12*u]),false);
  }
}

// A cotton sleeve with a placket, cotton stitches and a pearl button. Size and
// twist depend on distance from the cuff, avoiding accordion-like repeats.
function forearm(material, watch) {
  const parts = new Parts();
  if(watch)addWatch(parts);else addBand(parts);
  parts.kind = LINEN;
  const edge = t=>Math.sign(t)*Math.abs(t)**.95;
  const plane = (a,z,offset=0) => {
    const t=(z-51)/46;
    return [(46.5+3.4*t+offset)*edge(cos(a)),(38.1+5.56*t+offset)*edge(sin(a)),z];
  };
  parts.loft([
    [51,37.5,29.5,0,0,.36],[51,45,37,0,0,.81],
    [52,46,38],[54.3,46.5,38.5],[54.8,46.3,38.4,0,0,.65],
    [55.5,46.4,38.5,0,0,.79],[56,46.5,38.5],
    [67,47.5,39.7],[78,48.4,41.35],[92,49.6,43.1],[94,49.8,43.3,0,0,.68],
    [95,50,43.45],[97,50,43.7],[99,46,41,0,0,.46],
  ],cuff,40,.95);
  for (let j=0;j<34;j++) {
    const a=j*TAU/55;
    for(const z of [55.1,93.79]){
      const v=plane(a,z,.08);
      parts.box(v,[3.24,.66,.62],0xe0e7dd,Math.PI*.5-a);
    }
  }
  // Placket with turned-over edging and inset stitched buttonhole.
  const clothEdge = ([x,y,z])=>plane(1.596+x*.023,z,y+1.44);
  parts.loft([[51.8,6.4,.77,-3],[53,8.4,1.12,-1],[56,10,1.21],[72,10,1.27],[93,10,1.23],[96,9,.84]],0xc6dce6,14,.44,([x,y,z])=>clothEdge([-x,y,z]));
  for(let i=0;i<9;i++)parts.box(plane(1.776,57+i*4,2.92),[.63,.5,2.75],0xdfe6e2);
  for(let i=0;i<6;i++)parts.box(plane(1.514+i*.028,74,2.82),[.84,.66,1.47],0x727f88);
  parts.kind = POLISH;
  const top=([x,y,z])=>[x-.8,z+42-.12*y,73.3-y];
  parts.loft([[.62,5.9,5.9,0,0,.22],[1.21,6.56,6.56,0,0,.76],[2.6,6.6,6.6],[3.41,5.83,5.83],
    [3.52,4.99,4.99],[2.74,4.6,4.6,0,0,.77],[2.72,4.31,4.31]],0xe6e6d9,24,1,top);
  parts.kind=LINEN;
  for(const i of [-1,1])for(const j of [-1,1]){
    parts.loft([[2.73,.88,.88,1.6*i,1.6*j],[2.92,.88,.88,1.6*i,1.6*j]],0x546677,8,1,top);
    if(j===1)parts.loft([[2.89,.32,2.2],[3.17,.34,2.2]],0xb4bca8,8,.51,
      ([x,y,z])=>top([.707*(x+i*y),.707*(y-i*x),z]));
  }

  const folds = [ [109,10,.081], [128,-12,-.08],[151,14,.073],[176,25,-.041],[236,-29,-.051],[318,-14,.051],[389,34,-.069] ];
  const sleeves = [[94,43,37,0,0,.27],[99,47,41,0,0,.48]];
  for(let z=103;z<=475;z+=z<211?7:13){
    const w=47+8*ease(101,131,z)+.064*(z-101);
    sleeves.push([z,w,w-7+5*ease(141,254,z),0,0,.79+.21*ease(105,170,z)]);
  }
  sleeves.push([520,84,80,0,17],[670,89,84,0,78]);
  let fabricStart=parts.colors.length;
  const stitch=[];
  const shadow = [];
  parts.loft(sleeves,cotton,40,.98,([x,y,z],i,j)=>{
    const a=j*TAU/40;
    let bend=0;
    for(const [center,skew,depth] of folds){
      const t=(z-center+skew*sin(2*a+center)+.08*center*cos(a*3+.047*z))/(.063*center+2);
      bend+=depth/(1+t*t);
    }
    const amp = ease(96,109,z);
    const ribs = .049*cos(5*a+z*.032)+.024*sin(9*a-.014*z)+.027*sin(4*a+.023*z);
    const scale = 1 + amp*(ribs + 1.36*bend);
    shadow.push(1 + amp*(1.46*ribs+2.17*bend + (j===12||j===10?-.15:0)));
    if(j===11&&z>102&&z<370)stitch.push([x*scale,y*scale,z]);
    return [x*scale,y*scale,z];
  });
  for(let i=0;i<shadow.length;i++){
    const a = (i%40)*TAU/40;
    const k = Math.floor(i/40);
    parts.textile[fabricStart+3*i] = a < 4.7 ? a*53 : (a-TAU)*53;
    parts.textile[fabricStart+3*i+1] = sleeves[k][0];
    for(let j=0;j<3;j++)parts.colors[fabricStart+i*3+j]*=shadow[i];
  }
  // The pressed seam follows the fabric folds up the outside of the forearm.
  for(const s of [-1,1])parts.loft(stitch.map(([x,y,z])=>[z,.82,.92,x+s*1.3,y,.96]),0xb6cbd4,5);
  const arm=parts.mesh(material);
  arm.name=watch?'Tailored cuff with wristwatch':'Tailored cuff and woven bracelet';
  if(watch)arm.add(movement(material));
  return arm;
}

function palm(material, watch) {
  const parts = new Parts();
  parts.kind = SKIN;
  // Model the back of the hand as a shallow arch over separate tendons.
  // Dorsal veins are sculpted into the same skin to avoid floating details.
  const rows = [
    [-96, 30, 6, -6, 4, .79, knuckle], [-94, 35, 10, -4, 3, .94, knuckle],
    [-91, 39.6, 11.8, -2.8, 3, .99, knuckle], [-87, 41, 15, -2, 3, 1, knuckle],
    [-83, 43, 16.3, -1.8, 3, 1, knuckle],[-79, 44, 17, -1, 2, 1, knuckle],
    [-74, 44.4, 17.24,-.58,1.5],[-69,44.4,17.6,-.3,.64],[-66,44,18.5],
    [-61,43.8,19.46,0,-.2],[-56,43.6,20.54,0,-.6],[-51,43.4,21.3,0,-1.1],
    [-45,43,22,.4,-1.5],[-40,42.5,22.4,.4,-1.7],[-35,41.5,22.8,0,-1.8],
    [-29,40,23,-.4,-1.9],[-24,38.1,23.2,-.2,-1.4],[-18,35.6,23,-.2,-1],
    [-12,33.5,22.4,-.1,-.4],[-6,32.2,22.1],[0,31.5,21.8],
    [7,32,22.36,0,0,watch?.87:.98],[11,32.4,22.5,0,0,watch?.5:.99],
    [18,33.3,23.4,0,0,watch?.63:.89],[22,33.6,23.7,0,0,.53],
    [32,34.5,24.5],[37,34.9,24.8,0,0,watch?.49:.82],[40,35.3,24.9,0,0,watch?.84:.97],
    [45,35.5,25,0,0,.91],[51,36.4,25.8,0,0,.62],[56,36.7,26.1,0,0,.35],[82,39,29],
  ];
  const peaks = [];
  const bell = a=>1/(1+a*a);
  const sides=48;
  const rounded=t=>Math.sign(t)*Math.pow(Math.abs(t),.78);
  parts.loft(rows,skin,sides,1,(_,i,j)=>{
    // Concentrate vertices over the moving tendons and pads, easing
    // the spacing around the sides of the palm.
    const [at,w,h,x0=0,y0=0]=rows[i];
    const step=TAU*j/sides,angle=step+.18*sin(2*step);
    let x=x0+w*rounded(cos(angle)),y=y0+h*rounded(sin(angle)),z=at;
    const top=ease(4,15,y),inside=ease(3,16,-y),wrist=1-ease(-8,17,z);
    const weight=max(0,1-Math.abs(z+82)/67);
    const ridge=cos((x/(.84-.0019*z)+10)*TAU/20);
    const knuckles=bell((z+82)/6.8);
    const prominence=1.28*ridge+knuckles*(1.57*ridge+.91);
    y+=weight*(top*prominence-.0032*x*x-.04*x);
    // Thenar and hypothenar pads surround a shallow hollow. The crease at
    // the base of the fingers follows the arc of the metacarpals.
    const thenar=bell((x+20-.14*(z+29))/13)*bell((z+33)/20);
    const heel=bell((x-22)/13)*bell((z+37)/21);
    const hollow=bell(x/14)*bell((z+54)/15);
    const crease=bell((z+67-.14*x-.004*x*x)/3.5);
    const pad=bell((z+81)/10);
    y-=inside*(6.6*thenar+3.4*heel-2.1*hollow-1.8*crease+1.85*pad);
    z+=weight*weight*(.16*x+.006*x*x);
    const shift=watch?1:-1;
    const vein=top*ease(-81,-49,z)*wrist*max(
      .91*bell((x+7*shift+4*sin(z*.155)+((z+24)*.016)**3)/2.1),
      .69*bell((x-13*shift-6*sin(z*.096)-.17*z)/2),
      .51*bell((z+33-x*.76)/1.7)*bell(x/16)
    );
    const shade=1+weight*top*(.084*ridge-.018)+inside*(.059*thenar-.125*crease-.09*hollow);
    peaks.push([shade,vein,weight*top*knuckles,inside]);
    const factor=1-.159*Math.abs(x*y)/780*ease(-49,-7,z);
    return [x*factor,y*factor+vein*.91,z];
  });
  for(let i=0;i<peaks.length;i++){
    const [shade,vein,blush,inside]=peaks[i];
    parts.colors[i*3]*=shade+.086*blush-.31*vein+.08*inside;
    parts.colors[i*3+1]*=shade+.037*vein+.14*inside;
    parts.colors[i*3+2]*=shade+.092*vein+.099*inside;
  }
  const mesh=parts.mesh(material,new THREE.Sphere(new THREE.Vector3(),112));
  mesh.name='Palm and metacarpals';
  const {position:pos,normal}=mesh.geometry.attributes;
  pos.setUsage(THREE.DynamicDrawUsage);
  normal.setUsage(THREE.DynamicDrawUsage);
  const xyz=pos.array,n=normal.array;
  const rest=xyz.slice(),restNormals=n.slice(),weights=new Float32Array(pos.count);
  const bend=rows.findIndex(r=>r[0]>=-40)*sides;
  for(let i=bend;i<pos.count;i++)weights[i]=ease(-40,6,rest[i*3+2]);
  const delta=new THREE.Quaternion(),matrix=new THREE.Matrix4();
  const p=new THREE.Vector3(),q=new THREE.Vector3();
  let pressed=false;
  function flex(arm,grip){
    delta.copy(mesh.quaternion).invert().multiply(arm.quaternion);
    matrix.makeRotationFromQuaternion(delta);
    // Outside a grip, only the wrist flexes. Skin the corresponding
    // bind-space normals with it and leave the knuckle rows untouched.
    if(pressed){xyz.set(rest);n.set(restNormals)}
    for(let i=bend,k=bend*3;i<pos.count;i++,k+=3){
      p.fromArray(rest,k);
      q.copy(p).applyMatrix4(matrix);
      p.lerp(q,weights[i]).toArray(xyz,k);
      if(!grip){
        p.fromArray(restNormals,k);
        q.copy(p).applyMatrix4(matrix);
        p.lerp(q,weights[i]).normalize().toArray(n,k);
      }
    }
    pressed=!!grip;
    if(grip){
      grip(pos);
      updateTissue(mesh.geometry);
    }else{
      pos.needsUpdate=normal.needsUpdate=true;
    }
  }
  return {mesh,flex};
}

// Metacarpal heads, length, width and resting splay. The pinky sits
// farther back on the sloping outside of the hand.
const fingers = [
  [-30, 1.9, -80, 83, 10.35, .145],
  [-10, 3.7, -83, 88, 10.4, .014],
  [10, 2.6, -80, 83, 9.85, -.085],
  [29, -1.2, -71, 70, 8.75, -.24],
  [-17, -7, -21, 93, 12.3, .82],
];
const sections = [
  // Distance, relative radius, occlusion. Loops follow the cuticle, the
  // flexion creases and the wider ends of the bones on each side of a joint.
  [1,.105,.92],[.988,.45,1],[.966,.705,1],[.947,.782,1],
  [.884,.82,1],[.844,.792,.92],[.827,.792,.96],[.773,.845,1],
  [.751,.816,.9],[.729,.845,.97],[.639,.836,.99],[.549,.899,1],
  [.502,.95,1],[.478,.954,.99],[.46,.93,.88],[.437,.95,.98],
  [.372,.921,.98],[.261,.934,1],[.19,1.02,1],[.134,1.102,1],
  [.076,1.128,.97],[0,.99,.84]
];
const around=16;
const ramp = (v,r) => v<=-r ? 0 : v>=r ? v : (v+r)*(v+r)/(4*r);
const profiles = sections.map(([t,r])=>({
  t,r,
  // Integrating a smooth turn at each hinge keeps the inner crease from
  // folding back through the adjacent ring when the hand closes.
  turn1: min(1,max(0,.5+(t-.47)/.25)),
  turn2: min(1,max(0,.5+(t-.755)/.19)),
  offset1: ramp(t-.47,.125),
  offset2: ramp(t-.755,.095)
}));

// The thumb opposes the fingers, so use a separate path through the base
// knuckle, interphalangeal joint and pad. Coordinates are local to the palm.
const thumbKeys = {
  loose: [-42,-13,-47, -54,-17,-68, -57,-20,-93],
  fist:  [-40,-19,-44, -45,-25,-68, -36,-28,-90],
  reach: [-44,-8,-44, -59,-10,-65, -72,-13,-88],
  hang:  [-46,-12,-29, -64,-24,-38, -77,-39,-52],
  press: [-44,-6,-55, -53,-8,-79, -57,-10,-105],
  rail:  [-24,-38,-17, -34,-70,-26, -24,-86,-55],
  clear: [-37,-27,-11, -51,-46,-4, -69,-65,-7],
};
const hangAngles=[-.57,-.61,-.59,-.42];
const railAngles=[-.92,-.985,-.943,-.661];

function digits(material,side) {
  const parts = new Parts();
  parts.kind=SKIN;
  const nail=tint(0xd99985),edge=tint(0xf2cbae),base=tint(0xe7bba9);
  const ring=Array.from({length:around},(_,j)=>[cos(TAU*j/around),sin(TAU*j/around)]);
  const sectionXY=new Float32Array(5*sections.length*around*2);
  let out=0;
  for(let f=0;f<5;f++){
    const start=parts.colors.length, thumb=f===4;
    const length=fingers[f][3], width=fingers[f][4];
    parts.loft(sections.map(([t,r,shade])=>[
      -t,r,r,0,0,thumb&&t<.21?1:shade,(!thumb&&t<.19)?knuckle:skin
    ]),skin,around);
    for(let k=0;k<sections.length;k++)for(let j=0;j<around;j++){
      const [t,r]=sections[k],[u,v]=ring[j],a=start+(around*k+j)*3;
      const ridge=max(0,v),pad=max(0,-v);
      const heel=thumb?1-ease(.15,.57,t):0;
      const joint=(1-ease(.005,.073,Math.abs(t-.474)))+.61*(1-ease(.004,.047,Math.abs(t-.754)));
      const radius=width*r*(1+.48*heel)*(thumb?.41+.59*ease(0,.23,t):1);
      const flare=thumb?0:1-ease(.102,.28,t);
      const dx=radius*u*(1+.025*joint);
      const dy=radius*v+ridge*(.92*joint+flare*2)
          + (thumb&&pad>0?-pad*.76*(1-ease(.39,.68,t)):0)
          -pad*(.84*(1-ease(.02,.105,Math.abs(t-.90)))+.66*(1-ease(.07,.19,Math.abs(t-.32))));
      sectionXY[out++]=dx;
      sectionXY[out++]=dy;
      parts.textile[a]=f*36+dx+.31*dy;
      parts.textile[a+1]=f*19-t*length;
      const shade=1-(thumb?.025:.20)*(1-ridge)*(1-ease(.13,.39,t));
      parts.colors[a]*=shade*(1+.052*joint+.035*pad);
      parts.colors[a+1]*=shade*(1-.16*joint+.065*pad);
      parts.colors[a+2]*=shade*(1-.15*joint+.037*pad);
      if (t>.82 && t<.985 && ridge>.33) {
        const rim=t>.96;
        const c=rim?edge:(t<.85?base:nail);
        const amount=ease(.395,.77,v)*ease(.822,.882-.035*ridge,t);
        parts.colors[a]=mix(parts.colors[a],c.r,amount);
        parts.colors[a+1]=mix(parts.colors[a+1],c.g,amount);
        parts.colors[a+2]=mix(parts.colors[a+2],c.b,amount);
        // Lower the plate into the fingertip with a shallow domed top.
        sectionXY[out-1]-=ridge*ridge*(t>.95?.34:.84);
      }
    }
  }
  const mesh = parts.mesh(material,new THREE.Sphere(new THREE.Vector3(-8,-22,-73),147));
  mesh.name='Fingers';
  const pos = mesh.geometry.attributes.position;
  pos.setUsage(THREE.DynamicDrawUsage);
  mesh.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  const xyz=pos.array;
  const v0=new THREE.Vector3(),v1=new THREE.Vector3(),v2=new THREE.Vector3();
  const tangent=new THREE.Vector3(),across=new THREE.Vector3(),normal=new THREE.Vector3();
  const key=new Float32Array(9);
  const segment=(v,yaw,pitch,len)=>v.set(-sin(yaw)*cos(pitch)*len,sin(pitch)*len,-cos(yaw)*cos(pitch)*len);

  function move(time, run, extend, typing, swing, grab, brace, swinging, squeeze, impact, clearThumb) {
    let index=0,uv=0;
    const grip=(.42+run*(.41+.145*swing))*(1-extend);
    const rail=swinging?ease(.755,1,grab):0;
    const edge=swinging?0:ease(.26,.95,grab);
    const oppose=swinging?ease(.42,.925,grab):0;
    for(let f=0;f<5;f++){
      const base=fingers[f],x=base[0],y=base[1],z=base[2],length=base[3],spread=base[5];
      const ripple=sin(time*4.4+1.6*f+side);
      const thumb=f===4;
      let yaw=0;
      if(thumb){
        for(let j=0;j<9;j++){
          const t=mix(thumbKeys.loose[j],thumbKeys.fist[j],grip);
          const free=mix(t,thumbKeys.reach[j],max(extend,typing*.52));
          const closed=mix(mix(free,thumbKeys.rail[j],oppose),mix(thumbKeys.hang[j],thumbKeys.press[j],brace),edge);
          key[j]=mix(closed,thumbKeys.clear[j],clearThumb);
        }
        key[7]+=2.4*ripple*(1-oppose-edge);
        // Roll the pad around the outside corner before extending it
        // over the grip tape. A straight interpolation cuts across the lip.
        const arc=edge*ease(.36,.75,brace);
        const lift=1-ease(.73,1,brace);
        key[4]+=arc*(5.5+6*lift);
        key[7]+=arc*(7+9*lift);
        key[8]+=arc*4.55*(1-ease(.64,.83,brace))-4.1*edge*4*brace*(1-brace);
        v0.set(key[0]-x,key[1]-y,key[2]-z).multiplyScalar(1/.47);
        v1.set(key[3]-key[0],key[4]-key[1],key[5]-key[2]).multiplyScalar(1/.285);
        v2.set(key[6]-key[3],key[7]-key[4],key[8]-key[5]).multiplyScalar(1/.245);
      }else{
        yaw=spread*(.59+.55*extend+.075*ripple);
        let a=.043-grip*(.43+.061*f)+ripple*.044+.074*impact;
        let b=.158+grip*(.925+.057*f);
        let c=.108+grip*.59;
        if(typing){
          const press=Math.pow(max(0,sin(time*(12+f*.31)+f*4.1+side*1.9)),3);
          a=mix(a,.087-.15*press+.024*ripple,typing);
          b=mix(b,.82+.11*press,typing);
          c=mix(c,.54+.05*press,typing);
        }
        if(rail){
          yaw=mix(yaw,spread*.24,rail);
          a=mix(a,railAngles[f],rail);
          b=mix(b,f===3?.70:.655,rail);
          c=mix(c,.54,rail);
        }else if(edge){
          yaw=mix(yaw,spread*(.68+.42*brace),edge);
          a=mix(a,mix(hangAngles[f],f===1||f===2?-.102:-.071,brace),edge);
          b=mix(b,mix(.55,.122,brace),edge);
          c=mix(c,mix(.32,.106,brace),edge);
        }
        segment(v0,yaw,a,length);
        segment(v1,yaw*.88,a-b,length);
        segment(v2,yaw*.69,a-b-c,length);
      }
      v2.sub(v1);v1.sub(v0);
      for(let k=0;k<profiles.length;k++) {
        const {t,turn1,turn2,offset1,offset2}=profiles[k];
        const px=x+v0.x*t+v1.x*offset1+v2.x*offset2;
        const py=y+v0.y*t+v1.y*offset1+v2.y*offset2;
        const pz=z+v0.z*t+v1.z*offset1+v2.z*offset2;
        tangent.copy(v0).addScaledVector(v1,turn1).addScaledVector(v2,turn2).normalize();
        if(thumb){
          normal.set(-.96,.84-.66*oppose,.68-.45*oppose);
        }else{
          const angle=yaw*(1-.12*turn1-.19*turn2);
          across.set(cos(angle),0,-sin(angle));
          normal.crossVectors(across,tangent);
        }
        across.crossVectors(tangent,normal).normalize();
        normal.crossVectors(across,tangent);
        for(let j=0;j<around;j++) {
          const dx=sectionXY[uv++],dy=sectionXY[uv++];
          xyz[index++]=px+across.x*dx+normal.x*dy;
          xyz[index++]=py+across.y*dx+normal.y*dy;
          xyz[index++]=pz+across.z*dx+normal.z*dy;
        }
      }
    }
    if(squeeze)squeeze(pos);
    updateTissue(mesh.geometry);
    // Blend into the thenar mound at the root of the thumb. The local
    // gradient of the tapered wrist gives a continuous shading normal
    // across the seam without adding another mesh over the joint.
    const normals=mesh.geometry.attributes.normal.array;
    for(let k=11;k<sections.length;k++){
      const weight=1-ease(.41,.59,sections[k][0]);
      for(let j=0;j<around;j++){
        const i=3*((sections.length*4+k)*around+j);
        const x=xyz[i],y=xyz[i+1]+1,z=xyz[i+2];
        const w=31.5+11.5*ease(3,45,-z);
        const t=weight*(1-ease(.93,1.61,x*x/(w*w)+y*y/625));
        if(t<=0)continue;
        normal.set(x/w,y*w/625,.31*(1-ease(19,47,-z))).normalize();
        across.fromArray(normals,i).lerp(normal,t*.91).normalize().toArray(normals,i);
      }
    }
  }
  return { mesh, move };
}

function leg(material) {
  const parts = new Parts();
  parts.kind=LEATHER;
  parts.loft([
    [-126,48,123,0,46,.45],[-123,52,126,0,46],
    [-114,52,126,0,46,.65],[-111,50,125,0,46],
  ],0x211b1a,28,.67);
  parts.loft([
    [-111,53,127,0,46],[-107,53,127,0,46],[-105,51,125,0,46,.67],
  ],0x73503c,28,.67);
  // Sections along the shoe from heel to toe. The front half of each
  // section rounds over the instep and the edge sits on the leather welt.
  const depth = [
    [-74,17,28],[-68,32,39],[-60,41,46],[-35,44,48],
    [0,42,39],[30,41,23],[42,41,14],[50,42,5],[61,43,-6],
    [72,44,-16],[83,45,-26],[94,47,-34],[104,48,-40],
    [113,47,-43],[116,46,-44],[118,46,-44],[119,46,-42],
    [121,45,-43],[136,42,-47],[148,37,-51],[157,29,-56],
    [164,20,-64],[169,12,-75],[171,4,-88],
  ];
  const up=([x,v,y])=>[x,y,-v];
  const shoeStart=parts.textile.length;
  parts.loft(depth.map(([y,w,z])=>[y,w,(z+107)/2,0,(107-z)/2,y===118?.42:y===119?1.14:1,
    y>118?0x432c26:0x392824]),0x392824,24,.73,up);
  for(let k=shoeStart;k<parts.textile.length;k+=3)parts.textile[k+1]=parts.positions[k+1];
  for(const side of [-1,1]){
    parts.loft(depth.slice(6,13).map(([y,w,z],i)=>[y,i===6?3:10,2.7,side*19,1-z]),0x48302a,10,.58,up);
  }
  // Stitched cap toe with punched decoration following the shoe's curve.
  parts.kind=WOVEN;
  for(let i=-9;i<=9;i++){
    const x=3.9*i, z=-42.2-.003*x*x-.000006*x**4;
    parts.box([x,122,z],[2.8,.98,1.3],0x99715b);
    parts.loft([[z-1.22,1.45,1.45,x,126],[z+.6,1.45,1.45,x,126]],0x1e1513,6);
  }
  // Crossed lacing is draped over the curved vamp, through brass eyelets.
  for(let i=7;i<=11;i++){
    const [y,,z]=depth[i];
    parts.kind=METAL;
    for(const sign of [-1,1]){
      const x=17*sign;
      parts.loft([[z,3.33,3.41,x,y],[z+2.28,3.3,3.36,x,y],[z+2.54,2.52,2.43,x,y],
        [z+1.3,1.9,1.8,x,y,0.31]],0x785643,8);
    }
    parts.kind=WOVEN;
    const lace = (sign,s) => {
      const sy = i<11 ? s : .01;
      const z1 = i<11 ? depth[i+1][2] : z;
      return [34*(s-.5)*sign,y+11*sy,mix(z,z1,sy)+3.38+(3.85+sign)*sin(Math.PI*s)];
    };
    for(let sign of (i===11?[1]:[-1,1])){
      parts.loft([[0,1.4,1.4],[.35,1.3,1.3],[.65,1.3,1.3],[1,1.4,1.4]],0x211a19,6,1,([u,v,s])=>{
        const [x,b,c]=lace(sign,s);
        return [x,b+sign*u,c+v];
      });
    }
  }
  parts.kind=TWILL;
  const trouserStart=parts.textile.length;
  // The crease runs over the knee. Pleats collect behind the bent joint,
  // along the shin and above the cuff where it breaks on the shoe.
  const pants=[
    [-17,47,42,-2,.49],[-14,54,48,-1],[-12,54,49,-1],
    [-10,53,49,-1,.6],[-8,54,49,-1],[7,55,50,0],[21,54,51,0],
    [31,50,48,0,.64],[43,53,51,0,.86],[56,55,51,2],[64,51,48,2,.68],
    [77,54,54,2],[92,55,55,5],[115,59,58,6],[167,66,65,14],
    [221,70,69,27],[266,75,74,39],[288,76,74,43],
    [309,75,76,53],[341,76,79,58],[355,79,79,63],[369,76,77,69,.7],
    [381,81,78,72],[414,82,82,76],[457,82,80,71],[509,86,86,45],[900,96,108,0],
  ];
  const edge=[];
  parts.loft(pants.map(([z,w,h,y,s])=>[z,w,h,0,y,s]),0x344458,28,.89,([x,y,z],i,j)=>{
    const a=j*TAU/28, bend=1+.034*sin(4*a+.011*z)+.021*cos(7*a-.017*z);
    const h=y*bend+(j===7?3.1:0);
    const u=x*bend;
    const v=z+6*sin(a+.22*i)+8*sin(a*2+.3*i);
    if(j===2)edge.push([v,1,1,u,h]);
    return [u,h,v];
  });
  for(let k=trouserStart;k<parts.textile.length;k+=3){
    const j = (k-trouserStart)/3%28;
    parts.textile[k]=j<21 ? 14*j : 14*(j-28);
    for(let a=0;a<3;a++)parts.colors[k+a]*=j===7?1.14:j===2?.76:1;
  }
  parts.loft(edge,0x48586c,5);
  const result=parts.mesh(material);
  result.name='Cap-toe Oxford and folded trouser knee';
  return result;
}

// Resolve contact in the grip frame. Only the two rows of the rotation
// perpendicular to the rail matter. Their transpose returns the displacement
// to hand space without a second skinning pass or an inverse per vertex.
function contactPatch(){
  const matrix=new THREE.Matrix4();
  let rail,scale,y0,z0,pressure;
  const e=matrix.elements;
  function fit(pos){
    const x=e[1],y=e[5],z=e[9],u=e[2],v=e[6],w=e[10];
    const a=pos.array;
    for(let i=0;i<a.length;i+=3){
      const px=a[i],py=a[i+1],pz=a[i+2];
      let h=y0+scale*(x*px+y*py+z*pz),d=z0+scale*(u*px+v*py+w*pz);
      if(rail){
        const r2=h*h+d*d;
        if(r2>=34*34||r2<.01)continue;
        const r=Math.sqrt(r2);
        const correction=(32.22-r)*ease(0,2,34-r)/r;
        h*=correction;d*=correction;
      }else{
        // The roof has a projecting lip. The thumb bears on the face while
        // the fingers flatten on top and the heel rolls over the corner.
        if(max(h,d)>=1.2)continue;
        if(h>=d){h=-(h+.18)*(1-ease(-.12,1.2,h));d=0}
        else{d=-(d+.18)*(1-ease(-.12,1.2,d));h=0}
      }
      a[i]+=pressure*(x*h+u*d);
      a[i+1]+=pressure*(y*h+v*d);
      a[i+2]+=pressure*(z*h+w*d);
    }
  }
  return (hand,isRail,s,height,forward,amount)=>{
    if(amount<=0)return null;
    matrix.makeRotationFromQuaternion(hand.quaternion);
    rail=isRail;scale=s;pressure=amount/scale;
    y0=hand.position.y*scale-height;
    z0=hand.position.z*scale+forward;
    return fit;
  };
}

export function createHands(camera) {
  const rig = new THREE.Group();
  rig.name = 'Runner';
  rig.scale.setScalar(.001);
  camera.add(rig);
  const surface = castSurface();
  const hands = [-1,1].map(side => {
    const mirror = new THREE.Group();
    mirror.scale.x = side;
    const arm = forearm(surface, side < 0);
    const { mesh: hand, flex: alignWrist } = palm(surface, side < 0);
    const digit = digits(surface, side);
    const foot = leg(surface);
    hand.add(digit.mesh);
    mirror.add(arm,hand,foot);
    rig.add(mirror);
    return { side, arm, hand, alignWrist, digit, foot, contact: contactPatch() };
  });

  return function update({ time = 0, run = 0, slide = 0, jump = 0, typing = 0, phase = 0, lean = 0, hidden = 0, grab = 0, pull = 0, swinging = false, bar, release: launch = -1, roof = false, zip = false, landing = -1 } = {}) {
    rig.visible = hidden < .999;
    if (!rig.visible) return;
    rig.position.y = -.53 * hidden;
    surface.userData.dust.value = .13 + .72*ease(4,24,time);
    hands[0].arm.children[0].userData.advance(time);
    // Cancel head pitch and roll while the hands are planted on the ledge.
    const leaving = swinging && bar && launch >= 0;
    if(!leaving&&!pull)grab=mix(grab,1,ease(.72,.914,grab));
    const planted=ease(.04,.86,grab);
    rig.rotation.set(typing*THREE.MathUtils.degToRad(23) - camera.rotation.x*planted,
      0, -camera.rotation.z*planted, 'ZXY');
    const narrow = min(1, max(.45,camera.aspect/1.55));
    const scale = mix(.65+.35*narrow,1,max(typing,swinging?grab:0));
    rig.scale.setScalar(.001*scale);
    const brace = ease(.015,.24,pull);
    const lift = 1780*ease(0,.7,pull);
    const release = ease(.35,.55,pull);
    const lip=(roof?103:143.6)-lift, front=roof?427:460;
    const impact=landing>=0&&landing<.48?1.9*sin(landing*21)*Math.exp(-9*landing):0;
    const approach = grab > 0 && pull === 0 ? 4*grab*(1-grab) : 0;
    // Match the two incoming strokes in height before folding the fingers.
    // Otherwise the trailing hand cuts through the rail during the catch.
    const align = ease(.38,.725,grab);
    // Follow the bar through the last fingertip contact, opening the
    // thumb first. Clear the bar as the runner passes underneath it.
    const open = leaving ? ease(0,.052,launch) : 0;
    const clearThumb=leaving?ease(0,.021,launch)*(1-ease(.038,.129,launch)):0;
    const follow = leaving ? 1-ease(.036,.11,launch) : 0;
    const retreat = leaving ? ease(.009,.066,launch)*(1-ease(.065,.173,launch)) : 0;
    const height=bar&&swinging?1000*(bar.height-camera.position.y):390;
    const along=bar&&swinging?1000*(bar.s+camera.position.z):420;
    if (approach > 0) jump = min(1, jump + grab);

    for (const { side, arm, hand, alignWrist, digit, foot, contact } of hands) {
      const swing = sin(phase) * side;
      const up = cos(phase) * side;
      const breath = sin(time*2.8+side*.4);
      const reach = sin(time*5.7) * side;
      const angle = side*lean;
      // Interpolate from a relaxed guard to the forward and return strokes.
      let x = mix(256, 249 - 25*swing + 14*up, run);
      let y = mix(-226 + 4*breath, -236 + 106*swing - 14*up, run);
      let z = mix(-304, -275 - 82*swing, run);
      let yaw = mix(.49,.64-.14*swing+.08*up, run);
      let pitch = mix(.18+.02*breath,.29+.1*up-.08*swing,run);
      let roll = mix(.56,.88+.14*up,run);
      let flex = mix(-.12,-.078 + .10*swing, run);

      x = mix(x, 313+16*reach+18*angle, jump);
      y = mix(y, -130-32*side + 22*reach+27*angle, jump);
      z = mix(z, -410 - 17*side + 9*reach,jump);
      yaw = mix(yaw, .66+.093*reach, jump);
      pitch = mix(pitch, .35+.069*reach, jump);
      roll = mix(roll, .44-.22*reach, jump);
      flex = mix(flex, -.14+.08*reach, jump);

      x = mix(x, 373 + 9*reach, slide);
      y = mix(y, -142 - 34*side + 17*reach + 2.4*sin(time*47), slide);
      z = mix(z, -389 + 11*reach, slide);
      yaw = mix(yaw, .61-.09*side, slide);
      pitch = mix(pitch, .25+.09*side+.06*breath, slide);
      roll = mix(roll, .33-.1*reach, slide);
      flex = mix(flex, -.09, slide);

      x = (x - 16*angle)*narrow/scale;
      yaw *= .42 + .58*narrow;

      // Typing positions are relative to eye height with a level horizon.
      // The counter rotation cancels the intro camera's downward pitch.
      x = mix(x, 101+3*sin(time*3.4+side), typing);
      y = mix(y+13*angle, -270+1.7*sin(time*10+side), typing);
      z = mix(z, -233+2.4*sin(time*4.7-side), typing);
      yaw = mix(yaw, .17+.023*breath, typing);
      pitch = mix(pitch,.097,typing);
      roll = mix(roll,.054,typing);
      flex = mix(flex, -.016+.013*sin(time*9.8+side),typing);

      // A short lag at touchdown, then a smaller counterstroke as the wrist
      // settles. The planted pose always wins over the airborne motion.
      x+=impact*(14+3*side);
      y+=impact*(35+4*side);
      z-=impact*19;
      pitch-=.079*impact;
      flex-=.108*impact;
      roll-=.117*impact;
      let handYaw = yaw+.042*(1-typing);
      if (grab > 0 && swinging) {
        // Restore the physical grip radius as we approach the bar, changing
        // only the distance between wrists on narrow screens.
        const handPitch = mix(pitch+flex,.91,grab);
        const catchFlex = !leaving ? .093*ease(.71,.83,grab)*(1-ease(.83,1,grab)) : 0;
        x = mix(x,(218+side*5)*narrow/scale,grab);
        const over = ((leaving?390:height)-20.7*scale-(27+2*side+3*reach)*approach)/scale;
        y = mix(mix(y,over,grab) + (leaving?0:132)*approach,over,leaving?0:align);
        z = mix(z,(-420+76*scale+26*(1-scale))/scale,grab) + 75*approach;
        const tension=zip?.021*sin(11.3*time+.3*side)+.011*sin(24*time):.026*breath;
        pitch = mix(pitch,1.245+tension+catchFlex,grab);
        flex = handPitch-pitch;
        yaw = mix(yaw,.59+.07*reach,grab);
        if (leaving) {
          x += 47*narrow*open*follow;
          flex += .41*ease(.006,.033,launch)*follow-.51*retreat*ease(.038,.069,launch);
          y += ((height-390)*follow - 158*retreat) / scale;
          z = mix(z,(-along+76+49*ease(0,.037,launch))/scale,follow);
        }
        handYaw = mix(handYaw,.032,grab);
        roll = mix(roll,.034,grab);
      } else if (grab > 0) {
        // The knuckles are the pivot. Keep them just behind and above the
        // stone edge as rising shoulders turn the hanging grip into a press.
        const bend = mix(.97,.073,brace);
        const pivot = 82*scale;
        const wristY = lip + (3.2+9.5*brace)*scale - pivot*sin(bend);
        const wristZ = -front + (12-17*brace)*scale + pivot*cos(bend);
        const armPitch = mix(.87+.022*breath,-.53,ease(0,.33,pull))
          + .082*ease(.7,.84,grab)*(1-ease(.84,1,grab))*(1-release);
        const handPitch = mix(pitch+flex,bend,grab);
        x = mix(x,(210+side*7)*narrow/scale,grab);
        const ledge = mix(wristY,-630,release)/scale;
        y = mix(mix(y,ledge,grab)+91*approach,ledge+(47+3*reach)*approach,align);
        z = mix(z,mix(wristZ,-270,release)/scale,grab) + (44+10*(1-narrow))*approach;
        pitch = mix(pitch,armPitch,grab);
        flex = handPitch-pitch;
        yaw = mix(yaw,.31+.29*brace+.016*reach,grab);
        handYaw = mix(handYaw,.094+.035*brace,grab);
        roll = mix(roll,.035,grab);
      }
      arm.position.set(x,y,z);
      hand.position.copy(arm.position);
      arm.rotation.set(pitch,yaw,roll+(swinging ? .43*grab : 0),'YXZ');
      hand.rotation.set(pitch+flex,handYaw,roll,'YXZ');
      const squeeze=contact(hand,swinging,scale,swinging?height:lip,swinging?along:front,
        ease(.76,.87,grab)*(1-release)*(1-open));
      alignWrist(arm,squeeze);
      digit.move(time,run,max(slide,jump),typing,swing,grab*(1-open),brace,swinging,squeeze,impact,clearThumb);

      foot.visible = slide > .025;
      if (foot.visible) {
        foot.position.set((166+8*reach)*narrow/scale, -1015+547*slide+6*breath-10*side, -901-31*side);
        foot.rotation.set(-.085 - .27*(1-slide),.048,-.12-.05*reach);
      }
    }
  };
}
