/** Export the public profile and an explicit set of its assets, never repository/runtime state. */
import {readFileSync,realpathSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const publicDir=path.join(root,'public');
const publicOrigin='https://leimanlab.com';
const defaultLocalOrigin='http://127.0.0.1:38257';
const maxBytes=48*1024*1024;
const scriptPath='/assets/film-profile.js';
const audioPath='/audio/sonic-ritual/badman-what-will-you-become.mp3';
const scriptId='film-profile-export-script';
const mimeTypes={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.woff2':'font/woff2','.pdf':'application/pdf','.mp4':'video/mp4','.webm':'video/webm','.mp3':'audio/mpeg','.css':'text/css','.js':'text/javascript','.txt':'text/plain'};
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const escapeAttribute=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const decodeAttribute=value=>value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi,entity=>{
  const named={'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'};
  if(named[entity.toLowerCase()])return named[entity.toLowerCase()];
  const code=entity[2].toLowerCase()==='x'?parseInt(entity.slice(3,-1),16):Number(entity.slice(2,-1));
  return code>0&&code<=0x10ffff?String.fromCodePoint(code):'\ufffd';
});

// The input is our own SSR markup. Parse attributes without touching text or SVG casing.
function attributes(tag){
  const body=tag.replace(/^<[\w:-]+\s*/,'').replace(/\/?\s*>$/,'');
  const result=new Map();
  for(const match of body.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)){
    const name=match[1].toLowerCase();
    if(result.has(name))throw new Error('Duplicate HTML attribute: '+name);
    const value=match[2]??match[3]??match[4];
    result.set(name,value===undefined?null:decodeAttribute(value));
  }
  return result;
}
function tagWith(name,attrs){
  return '<'+name+[...attrs].map(([key,value])=>' '+key+(value===null?'':'="'+escapeAttribute(value)+'"')).join('')+'>';
}
function requireMime(mime,allowed){
  if(!allowed.some(type=>type.endsWith('/')?mime.startsWith(type):mime===type))throw new Error('Unexpected embedded MIME: '+mime);
}
function embeddedData(value,allowed){
  const match=/^data:([^;,]+);base64,([a-z\d+/]*={0,2})$/i.exec(value);
  if(!match)throw new Error('Expected a base64 data URI');
  requireMime(match[1].toLowerCase(),allowed);
  return match;
}
function localPreviewOrigin(value){
  const url=new URL(value);
  if(!['http:','https:'].includes(url.protocol)||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw new Error('PROFILE_PREVIEW_ORIGIN must be a loopback origin');
  return url.origin;
}
function srcsetCandidates(value){
  const candidates=[];
  let remaining=value.trim();
  while(remaining){
    const url=/^\S+/.exec(remaining)?.[0];
    if(!url)throw new Error('Invalid srcset');
    remaining=remaining.slice(url.length).trimStart();
    if(url.endsWith(',')){
      candidates.push([url.replace(/,+$/,''),'']);
      continue;
    }
    const separator=remaining.indexOf(',');
    const descriptor=(separator<0?remaining:remaining.slice(0,separator)).trim();
    if(descriptor&&!/^\d+(?:\.\d+)?[wx]$/.test(descriptor))throw new Error('Unsupported srcset descriptor: '+descriptor);
    candidates.push([url,descriptor]);
    remaining=separator<0?'':remaining.slice(separator+1).trimStart();
  }
  return candidates;
}

export function buildStandaloneProfile(source,{localOrigin=defaultLocalOrigin}={}){
  localOrigin=localPreviewOrigin(localOrigin);
  if(!/<html\b/i.test(source)||!/<\/head>/i.test(source)||!/<body\b/i.test(source))throw new Error('Expected the complete public SSR profile');
  const origins=new Set([localOrigin,publicOrigin]);
  const profile=JSON.parse(readFileSync(path.join(root,'content/leo-leiman.json'),'utf8'));
  const resources=new Map();
  const cached=new Map();
  const publicRoot=realpathSync(publicDir);
  const audioRoot=realpathSync(path.join(root,'media/sonic-ritual'));
  function approve(pathname,file=path.join(publicDir,pathname.slice(1)),boundary=publicRoot){resources.set(pathname,{file,boundary});}
  ['/favicon.svg','/assets/site.css','/assets/editorial-paper.css',scriptPath,
    '/assets/fonts/ibm-plex-mono-regular.woff2','/assets/fonts/ibm-plex-mono-OFL.txt',
    ...['inter-cyrillic-ext-wght-normal.woff2','inter-cyrillic-wght-normal.woff2','inter-latin-ext-wght-normal.woff2','inter-latin-wght-normal.woff2'].map(name=>'/assets/fonts/'+name)
  ].forEach(pathname=>approve(pathname));
  const selected=[profile.portrait?.src,profile.studio?.poster?.src,profile.studio?.video,
    ...(profile.studio?.stills||[]).map(still=>still.src),
    ...(profile.works||[]).flatMap(work=>[work.image?.src,work.waveform])].filter(Boolean);
  selected.forEach(pathname=>{
    if(!pathname.startsWith('/assets/leo-leiman/')||path.posix.normalize(pathname)!==pathname||/[\\?#\0]/.test(pathname))throw new Error('Invalid profile asset path');
    approve(pathname);
  });
  const study=profile.featuredProject;
  if(study){
    const studyAssets=[study.poster?.src,study.video,...(study.chapters||[]).flatMap(chapter=>(chapter.frames||[]).map(frame=>frame.src))].filter(Boolean);
    studyAssets.forEach(pathname=>{
      if(!/^\/assets\/last-people\/(?:frame-(?:0[1-9]|1[0-2])\.webp|last-people-animatic\.mp4)$/.test(pathname))throw new Error('Invalid film-study asset path');
      approve(pathname);
    });
  }
  approve(audioPath,path.join(root,'media/sonic-ritual/badman-what-will-you-become.mp3'),audioRoot);
  if(profile.pdf?.enabled&&profile.pdf.href==='/files/leo-leiman-portfolio.pdf')approve(profile.pdf.href);

  function resourceUrl(value,base=publicOrigin+'/leo-leiman'){
    const url=new URL(value,base);
    if(!origins.has(url.origin)||url.username||url.password)throw new Error('External asset is not approved: '+url.origin);
    const pathname=decodeURIComponent(url.pathname);
    if(path.posix.normalize(pathname)!==pathname||/[\\\0]/.test(pathname)||url.hash)throw new Error('Invalid asset URL');
    return pathname;
  }
  function readResource(pathname,allowed){
    const entry=resources.get(pathname);
    if(!entry)throw new Error('Asset is not approved for profile export: '+pathname);
    const mime=mimeTypes[path.extname(pathname).toLowerCase()];
    requireMime(mime||'',allowed);
    if(!cached.has(pathname)){
      const actual=realpathSync(entry.file);
      if(!actual.startsWith(entry.boundary+path.sep))throw new Error('Asset escapes its approved directory: '+pathname);
      const stat=statSync(actual);
      if(!stat.isFile()||stat.size>maxBytes)throw new Error('Invalid or oversized asset: '+pathname);
      const bytes=readFileSync(actual);
      cached.set(pathname,{pathname,mime,bytes,sha256:sha256(bytes),uri:null});
    }
    return cached.get(pathname);
  }
  function inline(value,allowed,base){
    if(value.startsWith('data:')){embeddedData(value,allowed);return value;}
    const entry=readResource(resourceUrl(value,base),allowed);
    entry.uri??='data:'+entry.mime+';base64,'+entry.bytes.toString('base64');
    return entry.uri;
  }
  function rewriteCss(css,base){
    if(/@import\b/i.test(css)||/<\/style/i.test(css))throw new Error('Stylesheet contains an unsupported import or closing tag');
    return css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi,(_match,double,single,bare)=>{
      const value=(double??single??bare).trim();
      if(value.startsWith('#'))return 'url("'+value+'")';
      return 'url("'+inline(value,['font/','image/'],base)+'")';
    });
  }
  function inlineCss(href){
    const pathname=resourceUrl(href);
    return '<style>'+rewriteCss(readResource(pathname,['text/css']).bytes.toString('utf8'),publicOrigin+pathname)+'</style>';
  }
  function anchor(href,frame=false){
    if(frame)return inline(href,['image/']);
    if(href.startsWith('#'))return href;
    if(href.startsWith('data:')){embeddedData(href,['image/','audio/','video/','application/pdf']);return href;}
    const url=new URL(href,publicOrigin+'/leo-leiman');
    if(origins.has(url.origin)){
      if(/^\/leo-leiman\/?$/.test(url.pathname))return url.hash||'#top';
      const pathname=decodeURIComponent(url.pathname);
      // The native player embeds the audio once; separate download/fallback links stay public.
      if(pathname===audioPath)return publicOrigin+pathname;
      if(resources.has(pathname)&&!['.css','.js','.woff2'].includes(path.extname(pathname)))return inline(href,['image/','audio/','video/','application/pdf']);
      if(/^\/(?:assets|audio|files)\//.test(pathname))throw new Error('Unapproved local download: '+pathname);
      return publicOrigin+url.pathname+url.search+url.hash;
    }
    if(!['https:','mailto:','tel:'].includes(url.protocol))throw new Error('Unsupported outbound link protocol');
    return url.href;
  }

  let html=String(source).replaceAll(localOrigin,publicOrigin);
  let enhancementCount=0;
  const scripts=[];
  html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,block=>{
    const opening=/^<script\b[^>]*>/i.exec(block)[0];
    const attrs=attributes(opening);
    if(attrs.get('type')?.toLowerCase()==='application/ld+json'&&!attrs.has('src')){
      const json=JSON.parse(block.slice(opening.length).replace(/<\/script\s*>$/i,''));
      scripts.push('<script type="application/ld+json">'+JSON.stringify(json).replace(/</g,'\\u003c')+'</script>');
      return '<!--profile-export-script-'+(scripts.length-1)+'-->';
    }
    const src=attrs.get('src');
    if(!src||new URL(src,publicOrigin).pathname!==scriptPath)return '';
    const code=readResource(resourceUrl(src),['text/javascript']).bytes.toString('utf8');
    if(/<\/script|\b(?:fetch\s*\(|import\s*\(|XMLHttpRequest\b)/i.test(code))throw new Error('Profile enhancement must be a standalone classic script');
    enhancementCount++;
    scripts.push('<script id="'+scriptId+'">'+code+'</script>');
    return '<!--profile-export-script-'+(scripts.length-1)+'-->';
  });
  if(enhancementCount!==1)throw new Error('Expected exactly one profile enhancement script');
  html=html.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi,(_block,css)=>'<style>'+rewriteCss(css,publicOrigin+'/leo-leiman')+'</style>');

  // A file:// document cannot supply the origin required by the YouTube embed.
  html=html.replace(/<button\b(?=[^>]*\bdata-profile-embed-play(?:\s|=|>))[^>]*>[\s\S]*?<\/button\s*>/gi,'');
  html=html.replace(/<([a-z][\w:-]*)\b[^>]*>/gi,(tag,name)=>{
    name=name.toLowerCase();
    const attrs=attributes(tag);
    if(['iframe','object','embed','base'].includes(name))throw new Error('Unsupported active element in profile export: '+name);
    if(name==='meta'&&attrs.get('name')?.toLowerCase()==='robots')return '';
    if(name==='link'){
      const rel=(attrs.get('rel')||'').toLowerCase().split(/\s+/);
      if(rel.includes('stylesheet'))return inlineCss(attrs.get('href'));
      if(rel.some(value=>['preconnect','dns-prefetch','preload','prefetch','modulepreload'].includes(value)))return '';
      if(rel.includes('icon'))attrs.set('href',inline(attrs.get('href'),['image/']));
      else if(rel.every(value=>['canonical','alternate'].includes(value))&&attrs.has('href'))attrs.set('href',new URL(attrs.get('href'),publicOrigin).href);
      else throw new Error('Unsupported linked dependency: '+rel.join(' '));
      return tagWith(name,attrs);
    }
    if(attrs.has('data-profile-embed')){
      attrs.delete('data-profile-embed');attrs.delete('data-profile-title');
      return tagWith(name,attrs);
    }
    if(name==='a'&&attrs.has('href')){
      attrs.set('href',anchor(attrs.get('href'),attrs.has('data-profile-frame')));
      return tagWith(name,attrs);
    }
    if(['img','video','audio','source'].includes(name)){
      const allowed=name==='img'?['image/']:name==='audio'?['audio/']:name==='video'?['video/']:['image/','audio/','video/'];
      if(attrs.has('src'))attrs.set('src',inline(attrs.get('src'),allowed));
      if(attrs.has('poster'))attrs.set('poster',inline(attrs.get('poster'),['image/']));
      if(attrs.has('srcset'))attrs.set('srcset',srcsetCandidates(attrs.get('srcset')).map(([value,descriptor])=>inline(value,['image/'])+(descriptor?' '+descriptor:'')).join(', '));
      if(name==='video'||name==='audio')attrs.set('preload','none');
      return tagWith(name,attrs);
    }
    return tag;
  });
  html=html.replace(/<\/head>/i,'<meta name="robots" content="noindex">\n</head>');
  const fontLicense=readResource('/assets/fonts/ibm-plex-mono-OFL.txt',['text/plain']).bytes.toString('utf8');
  html=html.replace(/<\/body>/i,'<template id="profile-font-license"><pre>'+escapeAttribute(fontLicense)+'</pre></template>\n</body>');
  html=html.replace(/<!--profile-export-script-(\d+)-->/g,(_match,index)=>scripts[Number(index)]);

  const executable=[...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)].filter(([block])=>attributes(/^<script\b[^>]*>/i.exec(block)[0]).get('type')!=='application/ld+json');
  if(executable.length!==1||!executable[0][0].startsWith('<script id="'+scriptId+'">'))throw new Error('Unexpected executable script in profile export');

  const markup=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  const ids=new Set();
  const anchors=[];
  for(const match of markup.matchAll(/<([a-z][\w:-]*)\b[^>]*>/gi)){
    const attrs=attributes(match[0]);
    if(attrs.has('id')){
      if(ids.has(attrs.get('id')))throw new Error('Duplicate profile anchor: '+attrs.get('id'));
      ids.add(attrs.get('id'));
    }
    if(attrs.has('data-profile-embed')||attrs.has('data-profile-embed-play'))throw new Error('YouTube embed remained in standalone export');
    for(const [name,value] of attrs){
      if(/^on[a-z]+$/.test(name))throw new Error('Inline event handler in profile export');
      if(name==='style'&&/url\(|@import/i.test(value))throw new Error('Asset dependency in an inline style attribute');
      if(name==='src'||name==='poster')embeddedData(value,['image/','audio/','video/']);
      if(name==='srcset')srcsetCandidates(value).forEach(([src])=>embeddedData(src,['image/']));
      if(name==='href'&&value?.startsWith('#')&&value.length>1)anchors.push(decodeURIComponent(value.slice(1)));
    }
    if(attrs.has('data-profile-frame'))embeddedData(attrs.get('href'),['image/']);
  }
  anchors.forEach(id=>{if(!ids.has(id))throw new Error('Missing profile anchor: '+id);});
  for(const entry of cached.values()){
    if(entry.uri){
      const encoded=embeddedData(entry.uri,[entry.mime])[2];
      if(!html.includes(entry.uri)||sha256(Buffer.from(encoded,'base64'))!==entry.sha256)throw new Error('Embedded asset integrity failed: '+entry.pathname);
    }
  }
  if(html.includes(localOrigin)||/\bfile:\/\/|\/workspace\/|\/home\//i.test(html))throw new Error('Local path or origin remained in export');
  const size=Buffer.byteLength(html);
  if(size>maxBytes)throw new Error('Profile export exceeds 48 MiB: '+size);
  return {html,size,assets:[...cached.values()].map(({pathname,mime,bytes,sha256})=>({pathname,mime,bytes:bytes.length,sha256}))};
}

async function main(){
  const destination=process.argv[2];
  if(!destination||!path.isAbsolute(destination)||path.extname(destination)!=='.html')throw new Error('Usage: node scripts/build-film-profile-preview.mjs /absolute/path/preview.html');
  const origin=localPreviewOrigin(process.env.PROFILE_PREVIEW_ORIGIN||defaultLocalOrigin);
  const response=await fetch(new URL('/leo-leiman',origin),{redirect:'error'});
  if(!response.ok)throw new Error('Profile HTTP '+response.status);
  const result=buildStandaloneProfile(await response.text(),{localOrigin:origin});
  writeFileSync(destination,result.html);
  console.log('Saved public standalone profile: '+destination+' ('+result.size+' bytes; '+result.assets.length+' approved assets; one local enhancement script; no analytics).');
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
