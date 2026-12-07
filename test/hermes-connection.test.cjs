const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const YAML=require('yaml'),hermes=require('../hermes-connection.cjs'),setup=require('../renderer/hermes-setup.js');
const info={running:true,key:'pbx_'+'a'.repeat(64),baseUrl:'http://127.0.0.1:38473/v1'},model={id:'qwen35',kind:'text',context_length:65536};
async function fixture(t){const root=await fs.mkdtemp(path.join(os.tmpdir(),'pbx-hermes-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));return root;}
test('Hermes connect preserves unrelated settings and comments and backs up the prior configuration',async t=>{
 const root=await fixture(t),file=path.join(root,'config.yaml');const original='# User preferences\nmodel:\n  default: previous\n  provider: openrouter\n  base_url: https://old.example/v1\n  api_key: old-key\n  temperature: 0.6\n  openai_runtime: codex_app_server\nproviders:\n  other:\n    api: https://other.example/v1\nagent:\n  max_turns: 15\n';await fs.writeFile(file,original);
 const result=await hermes.connect(root,info,model),text=await fs.readFile(file,'utf8'),data=YAML.parse(text);assert.match(text,/# User preferences/);assert.equal(await fs.readFile(result.backup,'utf8'),original);assert.equal(data.agent.max_turns,15);assert.equal(data.model.temperature,.6);assert.equal(data.providers.other.api,'https://other.example/v1');assert.equal(data.model.provider,'custom:powerbrix-launcher');assert.equal(data.model.openai_runtime,undefined);assert.equal(data.model.base_url,undefined);assert.equal(data.model.api_key,undefined);assert.equal(data.providers['powerbrix-launcher'].api_key,info.key);assert.equal(data.model.streaming,false);
 if(process.platform!=='win32')assert.equal((await fs.stat(file)).mode&0o777,0o600);
 assert.equal((await hermes.status(root,info)).connected,true);assert.equal((await hermes.status(root,{...info,key:'pbx_'+'b'.repeat(64)})).connected,false);
 await hermes.connect(root,{...info,key:'pbx_'+'b'.repeat(64)},model);assert.equal((await hermes.status(root,{...info,key:'pbx_'+'b'.repeat(64)})).connected,true);
});
test('Hermes connect fails safely for invalid config, remote URLs, nontext models and symlinks',async t=>{
 const root=await fixture(t),file=path.join(root,'config.yaml');await fs.writeFile(file,'model: [unclosed');await assert.rejects(hermes.connect(root,info,model),/invalid YAML/);assert.equal(await fs.readFile(file,'utf8'),'model: [unclosed');
 await assert.rejects(hermes.connect(root,{...info,baseUrl:'https://remote.example/v1'},model),/Start the Launcher API/);await assert.rejects(hermes.connect(root,info,{id:'image',kind:'image'}),/text model/);
 if(process.platform!=='win32'){await fs.rm(file);const target=path.join(root,'unrelated');await fs.writeFile(target,'Keep this');await fs.symlink(target,file);await assert.rejects(hermes.connect(root,info,model),/regular Hermes/);assert.equal(await fs.readFile(target,'utf8'),'Keep this');}
});
test('new Hermes configs work, previews mask secrets and copied config contains real values',async t=>{
 const root=await fixture(t);await hermes.connect(root,info,model);assert.equal((await hermes.status(root,info)).connected,true);
 assert.ok(!setup.configuration(info,model).includes(info.key));const parsed=YAML.parse(setup.configuration(info,model,true));assert.equal(parsed.providers['powerbrix-launcher'].api_key,info.key);assert.equal(parsed.model.default,model.id);assert.equal(parsed.model.streaming,false);
});
