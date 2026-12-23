// The preview now runs the native React screens; business rules are shared.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../las-vegas-app/order-utils.test.mjs';
import '../las-vegas-app/menu-presentation.test.mjs';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)];
assert(scripts.length>0,'Preview must include its compiled application');
for(const [,src] of scripts){
 assert(src.startsWith('/TAFRIVO/las-vegas-preview/'),'Unexpected public asset base');
 const local=src.slice('/TAFRIVO/las-vegas-preview/'.length);
 assert(fs.existsSync(new URL(local,import.meta.url)),`Missing exported bundle ${local}`);
}
console.log('Compiled native preview assets and shared order logic validated');
