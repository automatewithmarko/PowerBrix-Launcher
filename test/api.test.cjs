const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');
const {LocalApi,ApiError}=require('../api.cjs');
async function service(t,complete){const root=await fs.mkdtemp(path.join(os.tmpdir(),'pbx-api-test-'));const api=new LocalApi(root,{listModels:async()=>[{id:'test-model',name:'Test model'}],complete:complete||(async(input,_signal,onDelta)=>{onDelta({answer:'Hello',reasoning:'Thought'});return {answer:'Hello',reasoning:'Thought',finishReason:'stop',metrics:{promptTokens:5,generatedTokens:2}};})});await api.start();t.after(async()=>{await api.close();await fs.rm(root,{recursive:true,force:true})});return {api,root};}
const prompt={model:'test-model',messages:[{role:'user',content:'Hello'}]};
const request=(api,body=prompt,token=api.info().key)=>fetch(api.info().baseUrl+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
test('the local API requires a key and rejects browser origins and uninstalled models',async t=>{
 let called=0;const {api}=await service(t,async()=>{called++;});
 assert.equal(api.server.address().address,'127.0.0.1');
 assert.equal((await request(api,prompt,'wrong-key')).status,401);
 assert.equal((await fetch(api.info().baseUrl+'/models',{headers:{Authorization:'Bearer '+api.info().key,Origin:'https://example.com'}})).status,403);
 assert.equal((await request(api,{...prompt,model:'not-installed'})).status,404);
 assert.equal(called,0);
 const response=await fetch(api.info().baseUrl+'/models',{headers:{Authorization:'Bearer '+api.info().key}});assert.equal((await response.json()).data[0].id,'test-model');
});
test('chat completions and streaming keep reasoning separate and include real usage',async t=>{
 const {api}=await service(t);
 const response=await request(api);const data=await response.json();assert.equal(response.status,200);assert.equal(data.choices[0].message.content,'Hello');assert.equal(data.choices[0].message.reasoning_content,'Thought');assert.equal(data.usage.total_tokens,7);
 const stream=await request(api,{...prompt,stream:true});assert.match(stream.headers.get('content-type'),/text\/event-stream/);const text=await stream.text();assert.match(text,/"content":"Hello"/);assert.match(text,/reasoning_content/);assert.match(text,/data: \[DONE\]/);
});
test('one key persists across restart and regeneration revokes the old key',async t=>{
 const {api,root}=await service(t);const old=api.info().key;
 // Windows reports synthetic POSIX mode bits; its profile ACL controls file access.
 if(process.platform!=='win32')assert.equal((await fs.stat(path.join(root,'local-api.json'))).mode&0o777,0o600);
 await api.close();await api.start();assert.equal(api.info().key,old);
 await api.regenerate();assert.notEqual(api.info().key,old);assert.equal((await request(api,prompt,old)).status,401);assert.equal((await request(api)).status,200);
});
test('system messages and valid generation settings reach inference, invalid inputs are rejected',async t=>{
 let captured;const {api}=await service(t,async input=>{captured=input;return {answer:'OK',finishReason:'stop'};});
 assert.equal((await request(api,{...prompt,messages:[{role:'system',content:'Be concise'},...prompt.messages],max_tokens:100,temperature:0,top_p:.8})).status,200);
 assert.equal(captured.messages[0].role,'system');assert.deepEqual(captured.options,{max_tokens:100,temperature:0,top_p:.8});
 assert.equal((await request(api,{...prompt,messages:[{role:'user',content:[{type:'image_url'}]}]})).status,400);
 assert.equal((await request(api,{...prompt,max_tokens:999999})).status,400);
 assert.equal((await request(api,{...prompt,messages:[...prompt.messages,{role:'system',content:'Late system'}]})).status,400);
});
test('busy errors have a useful status and shutdown cancels active work',async t=>{
 const {api}=await service(t,async()=>{throw new ApiError(409,'The engine is busy.');});const response=await request(api);assert.equal(response.status,409);assert.match((await response.json()).error.message,/busy/);
 let began;const started=new Promise(resolve=>{began=resolve});let aborted=false;
 api.complete=async(_input,signal)=>{began();return new Promise((_,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(Error('Stopped'))},{once:true}));};
 const pending=request(api).catch(()=>null);await started;await api.close();await pending;assert.equal(aborted,true);
});
test('media endpoints list types, enforce capabilities and protect generated downloads',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'pbx-media-api-'));const id='4df622b1-dcbf-45c0-b61f-58fc17ebf835',file=path.join(root,'output.png');await fs.writeFile(file,'media-bytes');let captured,calls=0;
 const models=[{id:'text',kind:'text'},{id:'picture',kind:'image',maxReferences:1},{id:'movie',kind:'video',maxReferences:2}];
 const api=new LocalApi(root,{listModels:async()=>models,complete:async()=>{throw Error('Wrong endpoint');},generate:async input=>{calls++;captured=input;return {id,width:512,height:320,frames:9,fps:8};},readMedia:async output=>output===id?{path:file,mime:captured?.model==='movie'?'video/mp4':'image/png'}:null});await api.start();t.after(async()=>{await api.close();await fs.rm(root,{recursive:true,force:true});});
 const headers={Authorization:'Bearer '+api.info().key,'Content-Type':'application/json'},post=(route,body)=>fetch(api.info().baseUrl+route,{method:'POST',headers,body:JSON.stringify(body)});
 const list=await fetch(api.info().baseUrl+'/models',{headers}).then(r=>r.json());assert.deepEqual(list.data.map(m=>m.type),['text','image','video']);
 assert.equal((await post('/images/generations',{model:'missing',prompt:'Sunrise'})).status,404);
 assert.equal((await post('/images/generations',{model:'movie',prompt:'Sunrise'})).status,400);
 assert.equal((await post('/images/generations',{model:'picture',prompt:'Sunrise',steps:1000})).status,400);
 assert.equal((await post('/images/generations',{model:'picture',prompt:'Sunrise',reference_images:['file:///private/file']})).status,400);
 assert.equal((await post('/videos/generations',{model:'movie',prompt:'Sunrise',response_format:'b64_json'})).status,400);assert.equal(calls,0);
 const response=await post('/images/generations',{model:'picture',prompt:'Sunrise',steps:6,ratio:'landscape'});assert.equal(response.status,200);const image=await response.json();assert.equal(captured.steps,6);assert.equal(image.data[0].url,api.info().baseUrl+'/media/'+id);
 assert.equal((await fetch(image.data[0].url)).status,401);const download=await fetch(image.data[0].url,{headers});assert.equal(download.headers.get('content-type'),'image/png');assert.equal(await download.text(),'media-bytes');
 const inline=await post('/images/generations',{model:'picture',prompt:'Sunrise',response_format:'b64_json'});assert.equal(Buffer.from((await inline.json()).data[0].b64_json,'base64').toString(),'media-bytes');
 const video=await post('/videos/generations',{model:'movie',prompt:'Moving sunrise'}).then(r=>r.json());assert.equal(video.data[0].media_type,'video/mp4');assert.equal(video.data[0].fps,8);
 assert.equal((await post('/chat/completions',{model:'picture',messages:prompt.messages})).status,400);
});
test('Hermes tool calls and results survive JSON and SSE round trips without running tools on the API server',async t=>{
 const tools=[{type:'function',function:{name:'read_file',description:'Read a workspace file',parameters:{type:'object',properties:{path:{type:'string'}},required:['path']}}}];
 const call={id:'call_local_1',type:'function',function:{name:'read_file',arguments:'{"path":"notes.md"}'}};let seen;
 const {api}=await service(t,async input=>{seen=input;return input.messages.at(-1).role==='tool'?{answer:'The notes say hello.',finishReason:'stop'}:{answer:'',tool_calls:[call],finishReason:'tool_calls'};});
 const data=await request(api,{...prompt,tools,tool_choice:'auto',parallel_tool_calls:false}).then(r=>r.json());assert.deepEqual(data.choices[0].message.tool_calls,[call]);assert.equal(data.choices[0].message.content,null);assert.equal(data.choices[0].finish_reason,'tool_calls');assert.deepEqual(seen.options.tools,tools);
 const messages=[...prompt.messages,data.choices[0].message,{role:'tool',tool_call_id:call.id,content:'Hello'}];
 const result=await request(api,{...prompt,tools,messages}).then(r=>r.json());assert.equal(result.choices[0].message.content,'The notes say hello.');assert.equal(seen.messages.at(-1).tool_call_id,call.id);
 const stream=await request(api,{...prompt,tools,stream:true});const events=await stream.text();assert.match(events,/"tool_calls":\[/);assert.match(events,/"index":0,"id":"call_local_1"/);assert.match(events,/"finish_reason":"tool_calls"/);assert.match(events,/data: \[DONE\]/);
 assert.equal((await request(api,{...prompt,messages:[...prompt.messages,{role:'tool',tool_call_id:'unknown',content:'Hello'}]})).status,400);
 assert.equal((await request(api,{...prompt,tools:[{type:'function',function:{name:'bad tool name'}}]})).status,400);
 assert.equal((await request(api,{...prompt,tools,messages:[...messages,{role:'assistant',content:'Next',tool_calls:[call]},{role:'user',content:'Missing result'}]})).status,400);
});
