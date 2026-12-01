// Keep native image optimization outside the browser automation runtime.
import {resolve,sep} from 'node:path'
import {readFile,unlink} from 'node:fs/promises'
import sharp from 'sharp'
const root=resolve(process.argv[2]),name=process.argv[3]
const source=resolve(root,name.replace(/^[/\\]+/,''))
if(!source.startsWith(root+sep))throw Error('Image outside export directory')
const bytes=await readFile(source+'.original')
const meta=await sharp(bytes).metadata()
if(!meta.width)throw Error('Image dimensions unavailable')
const variants=[]
for(const width of [...new Set([128,384,640,960,meta.width].filter(w=>w<=meta.width))].sort((a,b)=>a-b)){
  await sharp(bytes).resize({width,withoutEnlargement:true}).webp({quality:86}).toFile(source+'-'+width+'.webp')
  variants.push([name+'-'+width+'.webp',width])
}
await unlink(source+'.original')
console.log(JSON.stringify(variants))
