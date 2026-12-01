import {readFileSync} from 'node:fs';
const required=['AGENTS.md','README.md','docs/SITE_MAP.md','docs/EDITORIAL_RULES.md','docs/VISUAL_SYSTEM.md','docs/DISTRIBUTION_RULES.md','docs/DEPLOY.md'];
for(const file of required){const s=readFileSync(new URL('../'+file,import.meta.url),'utf8');if(!s.trim())throw Error('Missing or empty policy: '+file)}
const agents=readFileSync(new URL('../AGENTS.md',import.meta.url),'utf8');
const dist=readFileSync(new URL('../docs/DISTRIBUTION_RULES.md',import.meta.url),'utf8');
for(const word of ['DISTRIBUTION_RULES.md','Mandatory preflight','PAPER v2'])if(!agents.includes(word))throw Error('Missing agent contract: '+word);
for(const word of ['https://leimanlab.com','utm_source','utm_medium','utm_campaign','vc/referral','telegram/messenger'])if(!dist.includes(word))throw Error('Missing distribution contract: '+word);
console.log('LEIMAN LAB preflight: policy files and key requirements present. This does not prove an agent read or complied with them.');
