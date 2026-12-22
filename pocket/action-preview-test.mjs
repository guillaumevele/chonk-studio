import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,readFileSync as read} from 'node:fs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {compile,engineIds} from './worlds/catalog.js';
import {inspectWorld} from './worlds/preview.js';

function verify(result,id){
  assert(!result.isError,result.content[0].text);
  const [info,...shots]=result.content,meta=JSON.parse(info.text);
  assert.equal(meta.scene,'action');
  assert.equal(meta.id,id);
  assert.deepEqual(meta.frames.map(f=>f.stage),[1,2,3]);
  assert(meta.frames.every((f,i)=>f.task&&f.step>0&&(!i||f.step>meta.frames[i-1].step)));
  assert.equal(shots.length,3);
  assert.equal(new Set(shots.map(s=>s.data)).size,3);
  for(const s of shots){
    assert.equal(s.type,'image');
    assert.equal(s.mimeType,'image/jpeg');
    const data=Buffer.from(s.data,'base64');
    assert.equal(data.readUInt16BE(),0xffd8);
    assert.equal(data.readUInt16BE(data.length-2),0xffd9);
  }
  console.log(id,JSON.stringify(meta.frames.map(f=>[f.tick,f.task])));
}
const args=process.argv.slice(2);
if(args.includes('--mcp')){
  const client=new Client({name:'action-preview-test',version:'1'});
  const dir=mkdtempSync(join(tmpdir(),'pocket-action-'));
  const call=(name,args)=>client.callTool({name,arguments:args},undefined,{timeout:120000});
  try{
    await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:dir}}));
    const reply=await call('world_create',{project:{lang:'en',mode:'studio',games:['crossing','race']}});
    assert(!reply.isError,reply.content[0].text);
    const {draft}=JSON.parse(reply.content[0].text);
    const request={draft,number:2,scene:'action'};
    const bad=await call('world_preview',{...request,stage:1});
    assert(bad.isError&&bad.content[0].text.includes('sprites'));
    const result=await call('world_preview',request);
    verify(result,'race');
    assert.equal(JSON.parse(result.content[0].text).frames[0].task,'Catch the pack');
    const print=await call('world_preview',{...request,art:'print'});
    verify(print,'race');
    assert.deepEqual(JSON.parse(print.content[0].text).frames,JSON.parse(result.content[0].text).frames);
    for(let i=1;i<=3;i++)assert.notEqual(print.content[i].data,result.content[i].data);
    const edition=async art=>{
      const r=await call('world_optimize',{draft,edition:'refresh',art});
      assert(!r.isError,r.content[0].text);
      const {compatible}=JSON.parse(r.content[0].text);
      assert.equal(compatible.art,art);
      return {key:compatible.key,project:read(compatible.project,'utf8'),page:read(compatible.page,'utf8')};
    };
    const normal=await edition(),press=await edition('print');
    assert.equal(normal.key,press.key);
    assert.equal(normal.project,press.project);
    assert.notEqual(normal.page,press.page);
    const invalid=await call('world_optimize',{edition:'refresh',source:{game:'fox'},art:'print'});
    assert(invalid.isError);
    console.log('Print and standard: different renders, same inputs, steps, project and save key');
  }finally{await client.close()}
}else{
  const ids=args.includes('--all')?engineIds:args.length?args:['swim','race'];
  const failures=[];
  for(const id of ids){
    try{
      const conf=compile({mode:'library',name:'Pocket Studio',missions:[{id}]});
      verify(await inspectWorld(conf,0,undefined,'action'),id);
    }catch(error){console.error(id,error.message);failures.push(id)}
  }
  assert.deepEqual(failures,[]);
}
