/** Rebuild the social image and measured waveform from committed public media. Requires ffmpeg. */
import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const target=root+'public/assets/leo-leiman/';
const profile=JSON.parse(readFileSync(root+'content/leo-leiman.json','utf8'));
const study=profile.featuredProject;
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]));
const poster=study?.poster?.src||profile.studio.poster.src;
if(!/^\/assets\/(?:last-people|leo-leiman)\/[\w.-]+$/.test(poster))throw new Error('Invalid public profile poster');
const photo=await sharp(root+'public'+poster).resize(1128,470,{fit:'contain',background:'#F2F0E9'}).toBuffer();
const label=study?study.title.toUpperCase()+' / AI VISUAL STUDY':'SELECTED WORK / ADEPT VISION';
const layout='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#F2F0E9"/><text x="33" y="100" font-family="Arial,sans-serif" font-weight="400" font-size="88" letter-spacing="-5" fill="#181817">Leo Leiman</text><text x="39" y="132" font-family="monospace" font-size="18" fill="#55514A">Director · Producer · Actor</text><text x="1163" y="132" text-anchor="end" font-family="monospace" font-size="12" fill="#55514A">'+escape(label)+'</text></svg>';
await sharp(Buffer.from(layout)).composite([{input:photo,left:36,top:145}]).png({compressionLevel:9}).toFile(target+'social.png');

const audio=root+'media/sonic-ritual/badman-what-will-you-become.mp3';
readFileSync(audio); // Fail clearly if the committed source is absent.
const decoded=spawnSync('ffmpeg',['-v','error','-i',audio,'-ac','1','-ar','8000','-f','s16le','pipe:1'],{maxBuffer:8*1024*1024});
if(decoded.status!==0)throw new Error('ffmpeg waveform decode failed: '+(decoded.error?.message||decoded.stderr?.toString()));
const samples=decoded.stdout.length/2;
const amplitudes=Array.from({length:400},(_,i)=>{
  let sum=0;const start=Math.floor(i*samples/400),end=Math.floor((i+1)*samples/400);
  for(let at=start;at<end;at++){const value=decoded.stdout.readInt16LE(at*2)/32768;sum+=value*value;}
  return Math.sqrt(sum/Math.max(1,end-start));
});
const maximum=Math.max(...amplitudes)||1;
const lines=amplitudes.map((amp,i)=>{const h=Math.max(2,amp/maximum*206);return '<path d="M'+(i*4+2)+' '+(110-h/2).toFixed(2)+'v'+h.toFixed(2)+'"/>';}).join('');
writeFileSync(target+'badman-waveform.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 220" width="1600" height="220"><title>BADMAN — measured audio amplitude</title><g stroke="#D8D4CB" stroke-width="1.6">'+lines+'</g></svg>');
console.log('Built social image (1200 × 630) and 400-bin RMS waveform from the original BADMAN MP3.');
