/** Encode the 12 original generated PNG frames for web delivery without cropping or retouching. */
import sharp from 'sharp';
import path from 'node:path';
import {mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const source=process.argv[2];
if(!source)throw new Error('Usage: node scripts/build-last-people-assets.mjs /absolute/path/to/masters');
const target=fileURLToPath(new URL('../public/assets/last-people/',import.meta.url));
const frames=Array.from({length:12},(_,i)=>'frame-'+String(i+1).padStart(2,'0'));
for(const name of frames)if(!existsSync(path.join(source,name+'.png')))throw new Error('Missing original '+name);
mkdirSync(target,{recursive:true});
for(const name of frames){
  const input=path.join(source,name+'.png');
  const info=await sharp(input).webp({quality:88,effort:6}).toFile(path.join(target,name+'.webp'));
  console.log(name+': '+info.width+' × '+info.height+' / '+info.size+' bytes');
}
