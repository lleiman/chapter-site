import assert from 'node:assert/strict';
import {sourceName,referrerSource,articleAttribution,tagSource} from '../traffic-sources.mjs';
import {createSiteAnalytics} from '../site-analytics.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import os from 'node:os';import path from 'node:path';
assert.equal(referrerSource('vc.ru'),'vc');assert.equal(referrerSource('evilvc.ru'),'other');assert.equal(referrerSource('www.google.co.uk'),'google');assert.equal(referrerSource(''),'unknown');assert.equal(referrerSource('leimanlab.com'),'internal');
assert.deepEqual(articleAttribution({source:'telegram',medium:'messenger'},'vc.ru'),{source:'telegram',medium:'messenger'});
assert.deepEqual(articleAttribution({},'vc.ru'),{source:'vc',medium:'referrer'});
assert.equal(tagSource('(без метки)'),'unknown');assert.equal(tagSource('vc / referral / sample'),'vc');
const dir=mkdtempSync(path.join(os.tmpdir(),'ll-distribution-'));
try{const a=createSiteAnalytics(dir);a.record('/','vc','a','Mozilla/5.0');a.record('/','vc','a','Mozilla/5.0');a.record('/ai-index','google','a','Mozilla/5.0');a.record('/','vc','b','Googlebot');assert.equal(a.snapshot().views,2);assert.equal(a.snapshot().sources.vc,1);a.flush();assert.equal(createSiteAnalytics(dir).snapshot().views,2)}finally{rmSync(dir,{recursive:true,force:true})}
console.log('distribution tests passed');
