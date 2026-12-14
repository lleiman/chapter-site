/** Export only the public SSR page and required public assets. No repository or runtime state. */
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const publicDir=path.join(root,'public');
const destination=process.argv[2];
if(!destination)throw new Error('Usage: node scripts/build-film-profile-preview.mjs /absolute/path/preview.html');
const localOrigin=process.env.PROFILE_PREVIEW_ORIGIN||'http://127.0.0.1:38257';
const publicOrigin='https://leimanlab.com';
const res=await fetch(localOrigin+'/leo-leiman');
if(!res.ok)throw new Error('Profile HTTP '+res.status);
let html=await res.text();
const bytes=pathname=>readFileSync(path.join(publicDir,pathname));
const mediaType=pathname=>({'.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.pdf':'application/pdf'}[path.extname(pathname)]);
const dataUri=pathname=>'data:'+mediaType(pathname)+';base64,'+bytes(pathname).toString('base64');
html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_match,href)=>{
  const pathname=new URL(href,publicOrigin).pathname;
  let css=bytes(pathname).toString('utf8');
  css=css.replace(/url\(([^)]+)\)/g,(_match,resource)=>{
    const relative=resource.replace(/^['"]|['"]$/g,'');
    const file=new URL(relative,publicOrigin+pathname).pathname;
    return 'url("'+dataUri(file)+'")';
  });
  return '<style>'+css+'</style>';
});
html=html.replace(/(<img\b[^>]*\bsrc=")([^"]+)"/g,(_match,start,src)=>start+dataUri(new URL(src,publicOrigin).pathname)+'"');
html=html.replace('href="/favicon.svg"','href="'+dataUri('/favicon.svg')+'"');
html=html.replace('href="/files/leo-leiman-portfolio.pdf" download','href="'+dataUri('/files/leo-leiman-portfolio.pdf')+'" download="Leo_Leiman_Director_Producer_Actor.pdf"');
html=html.replace(/href="\/([^"]*)"/g,'href="'+publicOrigin+'/$1"');
html=html.replaceAll(localOrigin,publicOrigin);
html=html.replace('</head>','<meta name="robots" content="noindex">\n</head>');
if(/<script\b|<link rel="stylesheet"|<img[^>]+src="(?!data:)/i.test(html))throw new Error('Preview contains an executable script or external visual dependency');
const size=Buffer.byteLength(html);
if(size>1_000_000)throw new Error('Preview exceeds 1 MB: '+size);
writeFileSync(destination,html);
console.log('Saved public standalone profile: '+destination+' ('+size+' bytes; scripts and analytics removed).');
