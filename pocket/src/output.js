import {homedir,tmpdir} from 'node:os'
import {accessSync,constants,existsSync,mkdtempSync,realpathSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'

// A package script may run several node_modules deep. Save beside the outermost one.
function consumer(path){
  let base=path
  for(let dir=path;dir!==dirname(dir);dir=dirname(dir))
    if(basename(dir).toLowerCase()==='node_modules')base=dirname(dir)
  return base
}
export function outputRoot(requested,fallback='games',cwd=process.cwd()){
  const root=requested?resolve(cwd,requested):join(consumer(realpathSync(cwd)),fallback)
  let parent=root
  while(!existsSync(parent)&&parent!==dirname(parent))parent=dirname(parent)
  const actual=realpathSync(parent)
  if(consumer(root)!==root||consumer(actual)!==actual)
    throw Error('Output inside node_modules is unsafe. Choose --out or CHONK_OUTPUT outside node_modules.')
  if(!requested){
    try{accessSync(actual,constants.W_OK|constants.X_OK)}
    catch{
      // Do not redirect explicit paths. A read-only host process can still export.
      const home=homedir()
      try{accessSync(home,constants.W_OK|constants.X_OK)}
      catch{return mkdtempSync(join(tmpdir(),'chonk-output-'))}
      return outputRoot(join(home,'Chonk Studio',fallback),fallback,cwd)
    }
  }
  return root
}
