/** Focused HTTP contract for local MP4/WebM delivery. Run: node tests/static-video.mjs. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import http from 'node:http';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const dataDir=mkdtempSync(path.join(tmpdir(),'leiman-static-video-'));
const fixtureDir=mkdtempSync(path.join(root,'public','assets','video-range-test-'));
const mediaPath='/assets/'+path.basename(fixtureDir);
const payload=Buffer.from(Array.from({length:131072},(_,i)=>i%251));
const privateBytes=Buffer.from('private-test-fixture-not-public');
writeFileSync(path.join(fixtureDir,'sample.mp4'),payload);
writeFileSync(path.join(fixtureDir,'sample.webm'),payload);
writeFileSync(path.join(fixtureDir,'empty.mp4'),Buffer.alloc(0));
writeFileSync(path.join(dataDir,'private.mp4'),privateBytes);
symlinkSync(path.join(dataDir,'private.mp4'),path.join(fixtureDir,'escape.mp4'));
symlinkSync(dataDir,path.join(fixtureDir,'outside'),'dir');

const port=Number(process.env.STATIC_VIDEO_TEST_PORT||38391);
const origin='http://127.0.0.1:'+port;
// A clean environment keeps isolated checks from contacting connected production services.
const child=spawn(process.execPath,['server.mjs'],{
  cwd:root,env:{PORT:String(port),DATA_DIR:dataDir,PUBLIC_URL:origin,ADMIN_PASSWORD:'static-video-test'},
  stdio:['ignore','pipe','pipe']
});
let errors='';
child.stderr.on('data',data=>errors+=data.toString());
const request=(pathname,options={})=>fetch(origin+pathname,options);
const body=async res=>Buffer.from(await res.arrayBuffer());

async function ready(){
  for(let attempt=0;attempt<80;attempt++){
    if(child.exitCode!==null)throw new Error('Test server exited: '+errors);
    try{if((await request('/health')).ok)return;}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw new Error('Test server did not start: '+errors);
}

async function checkRange(range,start,end,extraHeaders={}){
  const res=await request(mediaPath+'/sample.mp4',{headers:{Range:range,...extraHeaders}});
  assert.equal(res.status,206,range);
  assert.equal(res.headers.get('content-type'),'video/mp4');
  assert.equal(res.headers.get('content-range'),'bytes '+start+'-'+end+'/'+payload.length);
  assert.equal(Number(res.headers.get('content-length')),end-start+1);
  assert.deepEqual(await body(res),payload.subarray(start,end+1));
}

try {
  await ready();
  for(const [ext,mime] of [['mp4','video/mp4'],['webm','video/webm']]){
    const route=mediaPath+'/sample.'+ext;
    const full=await request(route);
    assert.equal(full.status,200);
    assert.equal(full.headers.get('content-type'),mime);
    assert.equal(full.headers.get('accept-ranges'),'bytes');
    assert.equal(full.headers.get('x-content-type-options'),'nosniff');
    assert.equal(Number(full.headers.get('content-length')),payload.length);
    assert.equal(full.headers.get('content-range'),null);
    assert.deepEqual(await body(full),payload);
    const head=await request(route,{method:'HEAD'});
    assert.equal(head.status,200);
    assert.equal(head.headers.get('content-type'),mime);
    assert.equal(Number(head.headers.get('content-length')),payload.length);
    assert.equal((await body(head)).length,0);
    const partial=await request(route,{headers:{Range:'bytes=0-1'}});
    assert.equal(partial.status,206);
    assert.equal(partial.headers.get('content-type'),mime);
    assert.deepEqual(await body(partial),payload.subarray(0,2));
  }
  await checkRange('bytes=3-7',3,7);
  await checkRange('bytes=131000-',131000,payload.length-1);
  await checkRange('bytes=-5',payload.length-5,payload.length-1);
  await checkRange('bytes=0-0',0,0);
  await checkRange('BYTES=1-2',1,2);
  await checkRange('bytes= 3-7',3,7);
  await checkRange('bytes=0-99999999999999999999999999',0,payload.length-1);
  await checkRange('bytes=-99999999999999999999999999',0,payload.length-1);
  for(const range of ['bytes=-','bytes=-0','bytes=9-3','bytes=131072-','bytes=99999999999999999999999999-','bytes=abc','bytes=0-1.5','bytes=0--1']){
    const res=await request(mediaPath+'/sample.mp4',{headers:{Range:range}});
    assert.equal(res.status,416,range);
    assert.equal(res.headers.get('content-range'),'bytes */'+payload.length);
    assert.equal(Number(res.headers.get('content-length')),0);
    assert.equal((await body(res)).length,0);
  }
  // Unsupported range units and multipart requests use the valid full response.
  for(const headers of [{Range:'items=0-1'},{Range:'bytes=0-1,4-5'},{Range:'bytes=0-1','If-Range':'"unknown-version"'},{Range:'bytes=0-1','If-Range':''}]){
    const res=await request(mediaPath+'/sample.mp4',{headers});
    assert.equal(res.status,200);
    assert.equal(res.headers.get('content-range'),null);
    assert.deepEqual(await body(res),payload);
  }
  const headRange=await request(mediaPath+'/sample.mp4',{method:'HEAD',headers:{Range:'bytes=3-7'}});
  assert.equal(headRange.status,200);
  assert.equal(Number(headRange.headers.get('content-length')),payload.length);
  assert.equal(headRange.headers.get('content-range'),null);
  assert.equal((await body(headRange)).length,0);
  const empty=await request(mediaPath+'/empty.mp4');
  assert.equal(empty.status,200);
  assert.equal((await body(empty)).length,0);
  const emptyRange=await request(mediaPath+'/empty.mp4',{headers:{Range:'bytes=0-'}});
  assert.equal(emptyRange.status,416);
  assert.equal(emptyRange.headers.get('content-range'),'bytes */0');
  assert.equal((await body(emptyRange)).length,0);
  const post=await request(mediaPath+'/sample.mp4',{method:'POST'});
  assert.equal(post.status,405);
  await post.arrayBuffer();
  const missing=await request(mediaPath+'/missing.mp4');
  assert.equal(missing.status,404);
  await missing.arrayBuffer();
  for(const pathname of [mediaPath+'/escape.mp4',mediaPath+'/outside/private.mp4']){
    const res=await request(pathname);
    assert.equal(res.status,403);
    assert.ok(!(await body(res)).includes(privateBytes));
  }
  for(const pathname of ['/assets/../../server.mjs','/assets/%2e%2e%2f%2e%2e%2fserver.mjs']){
    const res=await request(pathname);
    assert.ok([403,404].includes(res.status),pathname);
    assert.ok(!(await body(res)).includes(Buffer.from('const server = http.createServer')));
  }
  // Seeking can cancel an old transfer; the server must remain responsive.
  await new Promise((resolve,reject)=>{
    const req=http.get(origin+mediaPath+'/sample.mp4',res=>{
      res.once('data',()=>{res.destroy();resolve();});
      res.once('error',reject);
    });
    req.once('error',reject);
  });
  assert.equal((await request('/health')).status,200);
  const css=await request('/assets/site.css');
  assert.equal(css.status,200);
  assert.match(css.headers.get('content-type'),/^text\/css/);
  await css.arrayBuffer();
  const audio=await request('/audio/sonic-ritual/badman-what-will-you-become.mp3',{headers:{Range:'bytes=0-7'}});
  assert.equal(audio.status,206);
  assert.equal(audio.headers.get('content-type'),'audio/mpeg');
  assert.deepEqual(await body(audio),readFileSync(path.join(root,'media','sonic-ritual','badman-what-will-you-become.mp3')).subarray(0,8));
  console.log('✓ static video: MP4/WebM, GET/HEAD, exact ranges, suffixes, 416, traversal, cancellation; audio preserved');
} finally {
  if(child.exitCode===null&&child.signalCode===null){
    const stopped=once(child,'exit',{signal:AbortSignal.timeout(3000)}).catch(()=>child.kill('SIGKILL'));
    child.kill('SIGTERM');
    await stopped;
  }
  rmSync(fixtureDir,{recursive:true,force:true});
  rmSync(dataDir,{recursive:true,force:true});
}
