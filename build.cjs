const {read,bundle}=require('./bundle.cjs')
const fs=require('fs')
const fonts={
 Title:'barlow-condensed/900-italic',
 Impacta:'barlow-condensed/800-italic',
 Strong:'barlow-condensed/700-normal',
 Barlow:'barlow/600-normal'
}
const bin=p=>fs.readFileSync(p).toString('base64')
async function build(){
 let page=read('index.template')
 function token(k,str){
   if(!page.includes('@@'+k+'@@'))throw Error('Missing document marker '+k)
   page=page.replace('@@'+k+'@@',()=>str)
 }
 for(let [family,id] of Object.entries(fonts)){
   const [name,style]=id.split('/')
   token(family,bin('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+style+'.woff2'))
 }
 const scripts=await Promise.all(['game.js','render-thread.js'].map(p=>bundle(p)))
 let css=['style','gallery','panels','roam','controller','stamp','storm/title'].map(n=>read(n+'.css')).join('\n')
 token('STYLE',css)
 token('LOOKOUT',bin('art/lluvia.jpg'))
 token('COVER',bin('art/rooftops.webp'))
 token('VERTICAL',bin('art/portrait.webp'))
 token('GAME',scripts[0].js)
 token('ENGINE',scripts[1]?.js||'')
 const notice='Map data © OpenStreetMap contributors. https://www.openstreetmap.org/copyright\nData provided under ODbL 1.0. https://opendatacommons.org/licenses/odbl/1-0/\n'+['three','@fontsource/barlow','@fontsource/barlow-condensed'].map(moduleName=>read('node_modules/'+moduleName+'/LICENSE')).join('\n')
 page+='\n<!--\n'+notice.replace(/--/g,'—')+'\n-->'
 if(page.includes('@@GAME@@')||page.includes('@@ENGINE@@'))throw Error('Unfilled slot')
 const dest='Aftershock-Demo.html'
 fs.writeFileSync(dest,page)
 console.log(dest,fs.statSync(dest).size+' bytes')
}
build().catch(e=>{console.error(e);process.exitCode=1})
