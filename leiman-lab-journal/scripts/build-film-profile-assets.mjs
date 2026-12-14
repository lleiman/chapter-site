/** Rebuild the social image and measured waveform from committed public media. Requires ffmpeg. */
import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const target=root+'public/assets/leo-leiman/';
const photo=await sharp(target+'adept-poster.jpg').resize(1128,370,{fit:'cover'}).toBuffer();
const layout='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#F2F0E9"/><text x="33" y="139" font-family="Arial,sans-serif" font-weight="500" font-size="110" letter-spacing="-6" fill="#181817">Leo Leiman</text><text x="39" y="192" font-family="Arial,sans-serif" font-size="22" fill="#55514A">Director · Producer · Actor</text><text x="1163" y="605" text-anchor="end" font-family="Arial,sans-serif" font-size="13" fill="#55514A">SELECTED WORK / ADEPT VISION</text></svg>';
await sharp(Buffer.from(layout)).composite([{input:photo,left:36,top:220}]).png({compressionLevel:9}).toFile(target+'social.png');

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
