import {readFile,readdir,stat,writeFile} from 'node:fs/promises'
import {resolve,join,extname,sep} from 'node:path'

if(!process.argv[2])throw Error('Usage: node scripts/verify-sites.mjs <export-directory> [hosted-origin] [report-path]')
const root=resolve(process.argv[2])
const hosted=new URL(process.argv[3] || 'https://li-wenjie-portfolio.upperscarf16.chatgpt.site')
const errors=[],external=new Set(),html=new Map(),css=new Map()
const decode=value=>value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#x27;',"'")
async function walk(path){
  for(const entry of await readdir(path,{withFileTypes:true})){
    const file=join(path,entry.name)
    if(entry.isDirectory())await walk(file)
    else if(extname(file)==='.html')html.set(file,await readFile(file,'utf8'))
    else if(extname(file)==='.css')css.set(file,await readFile(file,'utf8'))
  }
}
await walk(root)
let references=0
async function check(ref,source){
  if(!ref||/^(mailto:|tel:|data:)/.test(ref))return
  const route='/'+source.slice(root.length+1).replaceAll(sep,'/').replace(/index\.html$/,'')
  const url=new URL(decode(ref),new URL(route,hosted))
  if(url.origin!==hosted.origin){external.add(url.href);return}
  references++
  const path=resolve(root,'.'+decodeURIComponent(url.pathname))
  if(path!==root&&!path.startsWith(root+sep)){errors.push({source,ref,reason:'Outside export'});return}
  try{
    const info=await stat(path),target=info.isDirectory()?join(path,'index.html'):path
    await stat(target)
    if(url.hash && html.has(target)){
      const ids=[...html.get(target).matchAll(/\bid="([^"]*)"/g)].map(m=>decode(m[1]))
      if(!ids.includes(decodeURIComponent(url.hash.slice(1))))errors.push({source,ref,reason:'Missing anchor'})
    }
  }catch{errors.push({source,ref,reason:'Missing file'})}
}
for(const [file,body] of html){
  const missing=file.endsWith('404.html')
  const h1=(body.match(/<h1\b/g)||[]).length
  if(h1!==1)errors.push({source:file,reason:'Expected one h1, found '+h1})
  if(/(?:localhost|127\.0\.0\.1):\d+/.test(body))errors.push({source:file,reason:'Local origin leaked'})
  if(/(?:src|href)="[^" ]*\/_next\//.test(body))errors.push({source:file,reason:'Next runtime leaked'})
  const canonical=body.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)
  if(!missing && (!canonical || !canonical[1].startsWith(hosted.origin)))errors.push({source:file,reason:'Missing hosted canonical'})
  for(const tag of body.matchAll(/<(?:a|img|script|link)\b[^>]*>/g)){
    for(const attr of tag[0].matchAll(/\b(?:href|src)="([^"]+)"/g))await check(attr[1],file)
    for(const attr of tag[0].matchAll(/\bsrcset="([^"]+)"/g))for(const value of attr[1].split(','))await check(value.trim().split(/\s+/)[0],file)
  }
}
for(const [file,body] of css)for(const ref of body.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/g))await check(ref[1],file)
for(const name of ['rss.xml','sitemap.xml','robots.txt']){
  const body=await readFile(join(root,name),'utf8')
  if(/localhost|127\.0\.0\.1/.test(body))errors.push({source:name,reason:'Local feed origin'})
}
const errorPages=[...html.keys()].filter(path=>path.endsWith('404.html')).length
const report={pages:html.size-errorPages,errorPages,references,external:[...external].sort(),errors}
if(process.argv[4])await writeFile(process.argv[4],JSON.stringify(report,null,2))
console.log(JSON.stringify(report,null,2))
if(errors.length)process.exitCode=1
