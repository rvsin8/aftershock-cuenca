// Keep the entire demo available inside one offline document, including the
// optional worker.
const fs=require('fs'),esbuild=require('esbuild'),path=require('path')
const read=p=>fs.readFileSync(p,'utf8')
async function bundle(entry){
 const full=await esbuild.build({
   define:{__TEST__:'false'},entryPoints:[entry],bundle:true,minify:true,write:false,metafile:true,
   loader:{'.png':'dataurl','.webp':'dataurl','.mp3':'dataurl','.jpg':'dataurl','.svg':'dataurl','.woff2':'dataurl'},
   plugins:[{name:'offline',setup(b){
     // The interface uses the course's spline but never instantiates the
     // renderer. Avoid loading a second WebGL library on the main thread.
     if(entry==='game.js'){
       b.onResolve({filter:/^three$/},arg=>arg.importer===path.resolve('path.js')?{path:path.resolve('curve-math.js')}:null)
     }
   }}]
 })
 const js=full.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
 return {js,inputs:Object.keys(full.metafile.inputs)}
}
module.exports={bundle,read}
