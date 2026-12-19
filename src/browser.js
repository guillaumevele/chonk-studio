import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const require=createRequire(import.meta.url)
let pending
function install(){
  if(process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD==='1')
    throw Error('No Chrome or cached Chromium. Browser downloads are disabled. Use htmlOnly:true for offline export.')
  const cli=join(dirname(require.resolve('playwright/package.json')),require('playwright/package.json').bin.playwright)
  // Never send installer output over the server's stdio protocol.
  pending??=promisify(execFile)(process.execPath,[cli,'install','chromium','--only-shell','--no-remove','--no-progress'],{timeout:300000})
    .finally(()=>{pending=undefined})
  return pending
}
export async function previewBrowser(launch=opts=>chromium.launch(opts),download=install){
  const options={timeout:180000,chromiumSandbox:process.platform==='darwin'}
  try{return await launch({...options,channel:'chrome'})}
  catch(error){
    if(!/distribution 'chrome' is not found|Executable doesn't exist at/i.test(error.message))throw error
  }
  try{return await launch(options)}
  catch(error){
    if(!/Executable doesn't exist at/i.test(error.message))throw error
  }
  await download()
  return launch(options)
}
