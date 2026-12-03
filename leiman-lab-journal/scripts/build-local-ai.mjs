import {readFileSync,writeFileSync} from 'node:fs';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const t=read('kits/research-kit/local-ai.template.html'),r=read('kits/research-kit/local-ai.runtime.js'),d=JSON.parse(read('kits/research-kit/local-ai.config.json'));
assert.equal(Object.keys(d.labels).length,7);for(const l of Object.values(d.labels))assert.equal(l.length,31);new Script(r);for(const b of d.builds){assert.ok(b[1]>0);assert.equal(new URL(b[2]).protocol,'https:');}
const conf='const labels='+JSON.stringify(d.labels)+';\nconst builds='+JSON.stringify(d.builds)+';\n';const html=t.replace('/*__LOCAL_DATA__*/',()=>conf).replace('/*__LOCAL_RUNTIME__*/',()=>r);const out=new URL('../public/files/local-ai-research-kit.html',import.meta.url);if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),html);else writeFileSync(out,html);console.log('Local AI kit: seven languages; bundle reproducible');
