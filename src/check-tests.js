import {existsSync,readdirSync} from 'node:fs'
const tests=new URL('../test/',import.meta.url)
if(!existsSync(tests)||!readdirSync(tests).some(name=>name.endsWith('.test.js'))){
  console.error('Tests are available in the source checkout. Run npm ci and npm test there, beside package-lock.json. To verify an installed archive run node node_modules/chonk-mcp/src/cli.js check fog from the installation directory.')
  process.exitCode=1
}
