import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Script,createContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const base=read('public/assets/ai-index.js');const boundary=base.indexOf('const label=');assert.ok(boundary>0,'catalog data boundary');const prefix=base.slice(0,boundary);
const config=JSON.parse(read('kits/research-kit/ai-index.config.json'));const conf=Object.entries(config).map(([k,v])=>'const '+k+'='+JSON.stringify(v)+';\n').join('');
const template=read('kits/research-kit/template.html');const runtime=read('kits/research-kit/runtime.js');
const ctx=createContext({});new Script(prefix+'\n'+conf+'\n'+runtime.slice(0,runtime.indexOf('(function app'))+'\nthis.inventory=models;this.routes=routes;this.check=core();this.tasks=tasks;this.translations=en;').runInContext(ctx,{timeout:1000});
assert.equal(new Set(ctx.inventory.map(m=>m.id)).size,ctx.inventory.length);assert.ok(ctx.inventory.length>=38);for(const m of ctx.inventory){assert.ok(ctx.translations[m.id],m.id+' requires English localization');assert.equal(new URL(m.url).protocol,'https:');}
for(const [id,, ,extra] of ctx.tasks)for(const m of [...(ctx.routes[id]?.ids||[]),...extra])assert.ok(ctx.inventory.some(x=>x.id===m),'unknown model '+m);
assert.equal(ctx.check.calc(.1,20,0,0,100,0).unit,.5);assert.equal(ctx.check.calc(1,0,0,0,1,0),null);assert.equal(ctx.check.screen({id:'x',accessTags:['local']},8,{x:10}),'insufficient');new Script(runtime);
const html=template.replace('/*__CATALOG__*/',()=>prefix).replace('/*__CONFIG__*/',()=>conf).replace('/*__RUNTIME__*/',()=>runtime);assert.ok(!/<script[^>]+src=|<link[^>]+rel=["']stylesheet/i.test(html));
const out=new URL('../public/files/ai-index-research-kit.html',import.meta.url);if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),html,'Rebuild Research Kit before release');else{mkdirSync(new URL('../public/files/',import.meta.url),{recursive:true});writeFileSync(out,html);}
console.log('Research Kit: '+ctx.inventory.length+' entries / '+ctx.tasks.length+' scenarios; inline scripts and cost model validated');
