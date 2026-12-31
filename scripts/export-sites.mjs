import {mkdir,writeFile,readFile,cp} from 'node:fs/promises';
import {resolve,dirname,basename,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

export async function captureDiagramThemes(page) {
 const result={};
 for(const theme of ['light','dark']){
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  await page.waitForFunction(theme=>[...document.querySelectorAll('.mermaid-figure')].every(f=>f.querySelector('.mermaid-canvas')?.dataset.renderedTheme===theme||f.querySelector('[role=status]')),theme,{timeout:45000});
  result[theme]=await page.evaluate(()=>[...document.querySelectorAll('.mermaid-canvas')].map(d=>d.innerHTML));
 }
 return result;
}

export async function captureNotFound(page,origin,language='zh-CN') {
 await page.goto(origin+(language==='en'?'/en':'')+'/missing-redesign-page');
 const missing=await page.evaluate(()=>({body:document.querySelector('main.missing-page')?.outerHTML||'',bodyClass:document.body.className,title:document.title,language:document.documentElement.lang}));
 if(!missing.body)throw Error('Missing 404 content');
 return '<!doctype html><html lang="'+missing.language+'"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+missing.title+'</title><link rel="stylesheet" href="/missing-page.css"><script>try{const t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}</script></head><body class="'+missing.bodyClass+'">'+missing.body+'</body></html>';
}

export function staticRoute(input) {
 const url=new URL(input,'http://export.local');
 let route=url.pathname.replace(/\/$/,'')||'/';
 if(/^\/(en\/)?projects$/.test(route)&&url.searchParams.has('category')) route+='/category/'+encodeURIComponent(url.searchParams.get('category'));
 if(url.searchParams.has('page')&&url.searchParams.get('page')!=='1') route+='/page/'+encodeURIComponent(url.searchParams.get('page'));
 return route;
}

// Called inside the existing ego-browser task. Only public HTML/feeds are read.
// outDir is a fresh artifact directory, never a CMS source or database directory.
export async function exportPublicSite({page,origin,hosted,outDir,repoRoot,nodeExecutable='node'}) {
 const root=resolve(outDir),assets=new Map(),done=new Set(),pages=new Set(['/','/en','/projects','/en/projects','/blog','/en/blog','/about','/en/about','/friends','/en/friends']);
 const hash=value=>createHash('sha256').update(value).digest('hex').slice(0,16);
 const publicPath=path=>/^\/(?:en(?:\/|$))?(?:projects(?:\/|$)|blog(?:\/|$)|about\/?$|friends\/?$|$)/.test(path);
 async function save(path,bytes){const target=resolve(root,path.replace(/^[/\\]+/,''));if(!target.startsWith(root+sep))throw Error('Output outside export directory');await mkdir(dirname(target),{recursive:true});await writeFile(target,bytes);}
 async function read(path){const response=await fetch(new URL(path,origin));if(!response.ok)throw Error('Export HTTP '+response.status+' '+path);return Buffer.from(await response.arrayBuffer());}
 async function image(ref){
  const url=new URL(ref,origin);if(url.origin!==new URL(origin).origin&&!['localhost','127.0.0.1'].includes(url.hostname))return null;
  const source=url.pathname==='/_next/image'?url.searchParams.get('url'):url.pathname;
  if(!source||!/^\/(api\/media\/file|images)\//.test(source))return null;
  if(assets.has(source))return assets.get(source);
  const bytes=await read(source);
  const name='/assets/'+hash(source)+'-'+basename(source).replace(/\.[^.]+$/,'');
  await save(name+'.original',bytes);
  const {stdout}=await promisify(execFile)(nodeExecutable,[join(repoRoot,'scripts/sites-image.mjs'),root,name],{windowsHide:true});
  const variants=JSON.parse(stdout);
  const value={src:variants.at(-1)[0],srcset:variants.map(([path,width])=>path+' '+width+'w').join(', ')};assets.set(source,value);return value;
 }
 const sitemap=(await read('/sitemap.xml')).toString();
 for(const [,loc] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)){const url=new URL(loc.replaceAll('&amp;','&'));if(publicPath(url.pathname))pages.add(url.pathname+url.search);}
 await cp(join(repoRoot,'public/fonts'),join(root,'fonts'),{recursive:true});
 // Preserve public paths used by CSS backgrounds on all exported routes.
 await cp(join(repoRoot,'public/images'),join(root,'images'),{recursive:true});
 for(const route of pages){
  if(done.has(route))continue;if(done.size>2000)throw Error('Unbounded route crawl');done.add(route);
  await page.goto(origin+route,{timeout:60000});await page.waitForSelector('main h1');
  await page.waitForFunction(()=>document.querySelector('.navigation-shell')?.dataset.ready==='true');
  await page.evaluate(async()=>{await document.fonts.ready;});
  const base=await page.evaluate(()=>({
   images:[...document.querySelectorAll('header img,main img,footer img')].map(i=>i.getAttribute('src')),
   links:[...document.querySelectorAll('header a[href],main a[href],footer a[href]')].map(a=>a.getAttribute('href')),
   sheets:[...document.styleSheets].filter(s=>s.href).map(s=>s.href),
   metaImages:[...document.querySelectorAll('meta[property="og:image"],meta[name="twitter:image"]')].map(m=>m.content),
   diagrams:document.querySelectorAll('.mermaid-canvas').length,
  }));
  const mapping={},styles=[];
  for(const ref of [...base.images,...base.metaImages]) {const local=await image(ref);if(local)mapping[ref]=local;}
  for(const ref of base.links){
   if(ref.startsWith('#'))continue;const url=new URL(ref,origin+route);
   if(url.origin!==new URL(origin).origin&&!['localhost','127.0.0.1'].includes(url.hostname))continue;
   const local=await image(ref);if(local)mapping[ref]=local;
   else if(publicPath(url.pathname))pages.add(url.pathname+url.search);
  }
  for(const ref of base.sheets){const css=(await read(ref)).toString().replace(/\/\*[#@] sourceMappingURL=.*?\*\//gs,'');const path='/assets/'+hash(css)+'.css';await save(path,css);styles.push(path);}
  const diagramThemes=base.diagrams ? await captureDiagramThemes(page) : {};
  const routeMap=Object.fromEntries([...pages].map(route=>[route,staticRoute(route)]));
  const html=await page.evaluate(({mapping,styles,hosted,routeMap,diagramThemes})=>{
   const mapURL=ref=>{if(!ref||ref.startsWith('#'))return ref;if(mapping[ref])return mapping[ref].src;const url=new URL(ref,location.href);if(url.origin===location.origin||['localhost','127.0.0.1'].includes(url.hostname))return (routeMap[url.pathname+url.search]||url.pathname)+url.hash;return ref;};
   const doc=document.implementation.createHTMLDocument(document.title);doc.documentElement.lang=document.documentElement.lang;
   for(const selector of ['a.skip','header.mast','#main-content','footer.footer']){const node=document.querySelector(selector);if(!node)throw Error('Missing export region '+selector);doc.body.append(node.cloneNode(true));}
   for(const node of document.querySelectorAll('meta[name],meta[property],link[rel=canonical],link[rel=alternate]')){
    const clone=node.cloneNode(true);
    if(clone.tagName==='LINK')clone.href=new URL(mapURL(clone.getAttribute('href')),hosted).href;
    if(clone.tagName==='META'&&/^(https?:|\/)/.test(clone.content))clone.content=new URL(mapURL(clone.content),hosted).href;
    doc.head.append(clone);
   }
   const charset=doc.createElement('meta');charset.setAttribute('charset','utf-8');doc.head.prepend(charset);
   const icon=doc.createElement('link');icon.rel='icon';icon.href='/favicon.ico';doc.head.append(icon);
   for(const path of styles){const link=doc.createElement('link');link.rel='stylesheet';link.href=path;doc.head.append(link);}
   const diagramStyle=doc.createElement('style');diagramStyle.textContent='.diagram-dark{display:none}html[data-theme=dark] .diagram-light{display:none}html[data-theme=dark] .diagram-dark{display:block}@media(prefers-color-scheme:dark){html:not([data-theme=light]) .diagram-light{display:none}html:not([data-theme=light]) .diagram-dark{display:block}}';doc.head.append(diagramStyle);
   const theme=doc.createElement('script');theme.textContent='try{const t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}';doc.head.append(theme);
   const fallback=doc.createElement('noscript');fallback.innerHTML='<style>.theme-button,.copy-control,.menu-toggle,.site-search{display:none!important}#site-navigation{display:flex}</style>';doc.head.append(fallback);
   const script=doc.createElement('script');script.src='/site.js';script.type='module';doc.head.append(script);
   const search=doc.createElement('script');search.src='/search.js';search.type='module';doc.head.append(search);
   const scene=doc.querySelector('.coast-scene');
   if(scene){
    delete scene.dataset.ready;
    const boat=doc.querySelector('.sailboat');
    delete boat.dataset.ready;
    boat.parentElement.style.removeProperty('translate');
    boat.parentElement.style.removeProperty('scale');
    doc.querySelector('.coast-motion').hidden=true;
    const model=doc.createElement('script');model.src='/coast.js';model.type='module';doc.head.append(model);
   }
   for(const img of doc.querySelectorAll('img')){
    const value=mapping[img.getAttribute('src')];
    if(value){img.src=value.src;img.srcset=value.srcset;img.removeAttribute('data-nimg');}
    if(img.loading!=='eager')img.loading='lazy';
   }
   for(const anchor of doc.querySelectorAll('a[href]'))anchor.setAttribute('href',mapURL(anchor.getAttribute('href')));
   for(const button of doc.querySelectorAll('[data-copy-text]')){const text=button.dataset.copyText;if(text.startsWith(location.origin)||text.startsWith('http://localhost:3000'))button.dataset.copyText=new URL(mapURL(text),hosted).href;}
   // Tooltip portals are not part of the static snapshot. site.js restores native hints.
   const themeToggle=doc.querySelector('.theme-button');
   themeToggle?.removeAttribute('aria-describedby');
   themeToggle?.removeAttribute('data-state');
   for(const button of doc.querySelectorAll('.theme-button,.copy-control button,.menu-toggle,.search-trigger'))button.disabled=true;
   const navigation=doc.querySelector('.navigation-shell');if(navigation){navigation.dataset.ready='false';navigation.dataset.open='false';navigation.querySelector('button')?.setAttribute('aria-expanded','false');}
   const article=doc.querySelector('main.blog-article');
   if(article){
    article.style.removeProperty('--reading-offset');
    article.querySelectorAll('#article-contents a,.reading-menu a').forEach(link=>link.removeAttribute('aria-current'));
   }
   if(doc.querySelector('.zoom-link')){
    const viewer=doc.createElement('script');viewer.src='/image-viewer.js';viewer.type='module';doc.head.append(viewer);
   }
   doc.querySelectorAll('.blog-code pre,.lexical-table-container').forEach(region=>region.tabIndex=0);
   doc.querySelectorAll('.mermaid-canvas').forEach((canvas,i)=>{if(diagramThemes.light?.[i])canvas.innerHTML='<div class="diagram-light">'+diagramThemes.light[i]+'</div><div class="diagram-dark">'+diagramThemes.dark[i]+'</div>';});
   return '<!doctype html>'+doc.documentElement.outerHTML;
  },{mapping,styles,hosted,routeMap,diagramThemes});
  await save(join(staticRoute(route),'index.html'),html);
  console.log('Exported '+route);
 }
 for(const file of ['rss.xml','robots.txt'])await save(file,(await read('/'+file)).toString().replaceAll('http://localhost:3000',hosted).replaceAll(origin,hosted));
 await save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set([...done].map(staticRoute))].map(path=>'<url><loc>'+hosted+path.replaceAll('&','&amp;')+'</loc></url>').join('')+'</urlset>');
 await save('favicon.ico',await read('/favicon.ico'));
 await save('missing-page.css',await read('/missing-page.css'));
 const runtime=await readFile(join(repoRoot,'scripts/sites-runtime.js'),'utf8');
 const copy=await readFile(join(repoRoot,'src/components/copy.js'),'utf8');
 const reading=await readFile(join(repoRoot,'src/components/blog/reading.js'),'utf8');
 await save('site.js',runtime+'\n'+copy+'\ndocument.querySelectorAll("[data-copy-text]").forEach(attachCopy);\n'
  +reading+'\ndocument.querySelectorAll(".reading-tools").forEach(attachReading);\n');
 for (const name of ['coast','coast-flight','coast-water','coast-paint','sailboat-model']){
  const source=await readFile(join(repoRoot,'src/components/home',name+'.js'),'utf8');
  await save(name+'.js',source+(name==='coast'?'\nmountCoast(document.querySelector(".hero"));\n':''));
 }
 await save('search.json',await read('/search.json'));
 const search=await readFile(join(repoRoot,'src/components/search/search.js'),'utf8');
 await save('search.js',search+'\nattachSearch(document.querySelector(".site-search"));\n');
 const viewer=await readFile(join(repoRoot,'src/components/blog/image-viewer.js'),'utf8');
 await save('image-viewer.js',viewer+'\nattachViewer(document.querySelector(".image-dialog"));\n');
 await save('404.html',await captureNotFound(page,origin));
 await save('en/404.html',await captureNotFound(page,origin,'en'));
 const report={routes:[...done],pages:done.size,images:assets.size,exportedAt:new Date().toISOString()};await save('export-report.json',JSON.stringify(report,null,2));return report;
}
