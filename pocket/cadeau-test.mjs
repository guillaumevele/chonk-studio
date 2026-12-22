// Run the actual stdio tools in a fresh output directory, never overwrite a project.
import {randomUUID} from 'node:crypto';
import {dirname,resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const cwd=dirname(fileURLToPath(import.meta.url));
const run=(file,...args)=>execFileSync(process.execPath,[join(cwd,file),...args],{cwd,stdio:'inherit'});
const name=process.argv[3]||'gift-'+randomUUID();
assert(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,40}$/.test(name));
const out=resolve(cwd,'..','livraison',name),proof=resolve(cwd,'..','preuves','kart-mcp-'+name);
run('kart-export.mjs',name);
run('cadeau-mcp.mjs',join(out,'Coupe-des-balises.json'),out);
run('cadeau-vol.mjs',out);
if(process.argv[2]==='--browser'){
 run('atelier-v.mjs',out);
 run('cadeau-print.mjs',join(out,'Coupe-des-balises.html'),join(proof,'print'));
 run('check-valse.mjs',out,join(proof,'cards'));
 run('cadeau-visite.mjs',out,join(proof,'editor'));
}
console.log('Gift checks OK',name);
