// The gardens' dressing and the material swap, without a GPU. Bundled first
// because the module embeds its scanned maps.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
const {outputFiles:[file]}=await build({stdin:{resolveDir:'.',contents:`
 export * as T from 'three';export {createDescent,stone,gradeDescent} from './descent.js';export {path} from './roof-path.js'`},
 bundle:true,format:'esm',write:false,loader:{'.webp':'empty','.jpg':'empty'}})
const {T,createDescent,stone,gradeDescent,path}=await import('data:text/javascript;base64,'+Buffer.from(file.contents).toString('base64'))

const near=stone(4,5),far=stone(1,5)
for(const g of [near,far]){
 assert([...g.attributes.position.array,...g.attributes.normal.array].every(Number.isFinite))
 g.computeBoundingSphere();assert(g.boundingSphere.radius<1.2)
}
assert(near.attributes.position.count>5*far.attributes.position.count,'Far stones are a real saving')

const scene=new T.Scene(),parkland=new T.Group()
const lawn=new T.PlaneGeometry(90,90);lawn.rotateX(-Math.PI/2)
const garden=new T.Mesh(lawn,new T.MeshLambertMaterial({name:'Gardens'}));garden.name='Gardens'
garden.position.set(-20,.207,-90);garden.updateMatrixWorld(true)
const drawn=new T.Texture(),scanned=new T.Texture()
const foliage=new T.Mesh(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:drawn}));foliage.name='Foliage'
parkland.add(garden,foliage);scene.add(parkland)
const before=foliage.geometry.attributes.position.array.slice()
const update=createDescent(scene,{parkland},{leafColor:scanned})
const course=[];for(let s=0;s<=303;s+=.25)course.push(path(s))
const root=scene.children.find(o=>o.name.startsWith('Descent'))
const total=()=>root.children.reduce((n,o)=>n+(o.visible?o.count:0),0)
let most=0,checked=0
for(let s=237;s<=302;s+=5){
 const e=path(s),pose={roof:true,distance:s,x:e.x,d:e.d,y:e.y+1.6,yaw:-e.yaw,t:s,quality:'ultra'}
 update(pose);const full=total();most=Math.max(most,full)
 for(const mesh of root.children)for(let i=0;mesh.visible&&i<mesh.count;i++){
   const x=mesh.instanceMatrix.array[i*16+12],d=-mesh.instanceMatrix.array[i*16+14]
   assert(Math.min(...course.filter(p=>p.y<3).map(p=>Math.hypot(p.x-x,p.d-d)))>3,'Clear of the runner at ground level')
   checked++
 }
 update({...pose,quality:'economy'});assert(total()<=full)
}
assert(most>100&&checked>1000,'The lawn is dressed')
assert.equal(foliage.material.map,scanned)
// Every other visit to the park gets its own material and no dressing.
update({roof:false,distance:300,x:0,d:0,yaw:0,t:0})
assert.equal(foliage.material.map,drawn);assert.equal(root.visible,false)
assert.deepEqual(foliage.geometry.attributes.position.array,before)
scene.fog=new T.FogExp2(0x112233,.01);gradeDescent(scene,{sky:2,storm:true})
assert.equal(scene.fog.color.getHex(),0x112233)

const notice=readFileSync('THIRD_PARTY_NOTICES.md','utf8')
for(const id of ['Wood092','Concrete034','Metal063','Rock058','Ground037','Grass004'])assert(notice.includes(id),id+' is credited')
console.log(`Passed ${checked} dressing placements clear of the course, detail levels, route isolation and asset credits.`)
