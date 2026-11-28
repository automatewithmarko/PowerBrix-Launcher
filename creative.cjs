const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {spawn,execFile}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const catalog=require('./creative-catalog.json');
const {pathToFileURL}=require('node:url');
const {createCreativeRuntime}=require('./creative-runtime.cjs');
function mReference(model){return ['image-to-image','image-to-video'].includes(model.referenceMode);}
function validateGeneration(input,model){
 if(!model)throw Error('Choose a creative model.');
 if(typeof input.prompt!=='string'||!input.prompt.trim()||input.prompt.length>6000)throw Error('Write a prompt of up to 6,000 characters.');
 const referenceIds=input.referenceIds??(input.referenceId!=null?[input.referenceId]:[]);
 if(!Array.isArray(referenceIds)||referenceIds.some(id=>typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)))throw Error('Invalid reference images.');
 if(referenceIds.length&&(!mReference(model)||referenceIds.length>(model.maxReferences||1)))throw Error('This model supports '+(model.maxReferences||0)+' reference image(s).');
 if(new Set(referenceIds).size!==referenceIds.length)throw Error('Choose different reference images.');
 const number=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
 const size=number(input.size,256,1024,model.resolution);
 const ratio=input.ratio==='portrait'?[2,3]:input.ratio==='landscape'?[3,2]:[1,1];
 let width=Math.round(size*ratio[0]/Math.max(...ratio)/32)*32,height=Math.round(size*ratio[1]/Math.max(...ratio)/32)*32;
 if(model.kind==='video'){const long=size<=512?320:size<=768?512:768,short=size<=512?192:size<=768?320:480;width=input.ratio==='portrait'?short:long;height=input.ratio==='portrait'?long:short;if(input.ratio==='square')height=width;}
 return {prompt:input.prompt.trim(),negative:String(input.negative||'').slice(0,2000),steps:number(input.steps,1,60,model.steps),seed:number(input.seed,0,2147483647,Math.floor(Math.random()*2147483647)),width,height,frames:model.id==='modelscope'||model.id==='zeroscope'?(size<=512?8:16):(size<=512?9:size<=768?17:49),fps:8,referenceIds,referenceId:referenceIds[0],strength:Number.isFinite(input.strength)?Math.max(.1,Math.min(.95,input.strength)):.65,guidance:model.id==='sdxl-turbo'?0:model.id==='ltx-distilled'?1:model.kind==='image'?7:5};
}
class CreativeStudio{
 constructor(root,notify){this.root=path.join(root,'creative');this.notify=notify;this.job=null;this.child=null;this.history=[];this.libraryWrites=Promise.resolve();this.mutating=false;}
 get worker(){return path.join(__dirname.endsWith('.asar')?__dirname+'.unpacked':__dirname,'creative-worker.py');}
 get python(){return path.join(this.root,'runtime',process.platform==='win32'?'Scripts/python.exe':'bin/python');}
 async init(){await fs.mkdir(path.join(this.root,'outputs'),{recursive:true});try{this.history=JSON.parse(await fs.readFile(path.join(this.root,'history.json'),'utf8'));}catch{}return this;}
 async ready(){return fs.access(path.join(this.root,'runtime-ready')).then(()=>true,()=>false);}
 update(data){this.job={...this.job,...data};this.notify(this.job);}
 async run(exe,args,input,extraEnv={}){
  return new Promise((resolve,reject)=>{
   const child=spawn(exe,args,{windowsHide:true,detached:process.platform!=='win32',env:{...process.env,...extraEnv,HF_HUB_DISABLE_TELEMETRY:'1',DO_NOT_TRACK:'1',PYTORCH_ENABLE_MPS_FALLBACK:'1'},stdio:[input?'pipe':'ignore','pipe','pipe']});this.child=child;
   let tail='',buffer='';
   child.stdout.on('data',d=>{buffer+=d;let lines=buffer.split('\n');buffer=lines.pop();for(const line of lines){try{let event=JSON.parse(line);if(event.stage==='error')tail=event.message;else this.update(event);}catch{}}});
   child.stderr.on('data',d=>{tail=(tail+d).slice(-2500);const match=tail.match(/(\d+)%\|[^\n]*$/);if(this.job?.action==='download'&&match)this.update({message:'Downloading model files · '+match[1]+'% of current file'});});
   child.once('error',reject);child.once('close',code=>{this.child=null;code===0?resolve():reject(Error(this.cancelled?'Task cancelled.':tail||'The local creative engine stopped.'));});
   if(child.stdin){child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(input));}
  });
 }
 async task(action,modelId,work){
  if(this.job||this.mutating)throw Error('Finish or cancel the current studio task first.');
  this.cancelled=false;this.abort=new AbortController();this.job={action,modelId,stage:'preparing',message:'Preparing your local studio…',progress:null};this.notify(this.job);
  try{return await work();}catch(e){this.notify({stage:'error',message:e.message.replace(/hf_[A-Za-z0-9]+/g,'[redacted]')});throw e;}finally{this.job=null;this.notify(null);}
 }
 async setup(){return this.task('setup',null,async()=>{
  if(await this.ready())return;
  await createCreativeRuntime(this);
  this.update({message:'Installing PyTorch and the local generation engine. This first setup downloads several GB.'});
  if(process.platform==='win32'){try{await new Promise((resolve,reject)=>execFile('nvidia-smi',['--query-gpu=name','--format=csv,noheader'],e=>e?reject(e):resolve()));this.update({message:'Installing the NVIDIA-enabled PyTorch runtime…'});await this.run(this.python,['-m','pip','install','torch','torchvision','--index-url','https://download.pytorch.org/whl/cu128']);}catch(error){if(this.cancelled)throw error;this.update({message:'Preparing the CPU-compatible creative runtime…'});}}
  await this.run(this.python,['-m','pip','install','torch>=2.6,<3','torchvision','diffusers==0.43.0','transformers>=4.56,<6','accelerate','safetensors','sentencepiece','protobuf','imageio[ffmpeg]','huggingface_hub']);
  await this.run(this.python,['-c','import torch,diffusers; print(torch.__version__)']);
  await fs.writeFile(path.join(this.root,'runtime-ready'),'diffusers-0.43.0');
 });}
 model(id){const m=catalog.find(m=>m.id===id);if(!m)throw Error('Unknown creative model.');return m;}
 modelDir(m){return path.join(this.root,'models',m.id);}
 async installed(m){try{if((await fs.readFile(path.join(this.modelDir(m),'.powerbrix-installed'),'utf8'))!==m.revision)return false;await Promise.all(m.files.map(f=>fs.access(path.join(this.modelDir(m),f))));return true;}catch{return false;}}
 async state(){const rows=await Promise.all(catalog.map(async m=>({...m,files:undefined,local:await this.installed(m),hardware:os.totalmem()/2**30>=m.minRamGiB?'Within RAM guidance':'Below RAM guidance'})));return {ready:await this.ready(),models:rows,job:this.job,history:this.history,ramGiB:Math.round(os.totalmem()/2**30),directory:this.root};}
 async download(id){const m=this.model(id);if(!(await this.ready()))throw Error('Set up the creative engine first.');return this.task('download',id,async()=>{
  const space=await fs.statfs(this.root);if(space.bavail*space.bsize<m.bytes*1.15+2**30)throw Error('Not enough storage for this model.');
  await this.run(this.python,['-u',this.worker],{action:'download',repo:m.repo,revision:m.revision,files:m.files,modelDir:this.modelDir(m)});
  await fs.writeFile(path.join(this.modelDir(m),'.powerbrix-installed'),m.revision);
 });}
 async generate(input){const m=this.model(input.modelId),args=validateGeneration(input,m);if(!(await this.installed(m)))throw Error('Download this model first.');return this.task('generate',m.id,async()=>{
  const id=randomUUID(),ext=m.kind==='image'?'png':'mp4',filename=id+'.'+ext,output=path.join(this.root,'outputs',filename);
  const referencePaths=await Promise.all(args.referenceIds.map(id=>this.referencePath(id))),referencePath=referencePaths[0];
  const job={...args,referencePaths,referencePath,referenceMode:m.referenceMode,action:'generate',kind:m.kind,modelDir:this.modelDir(m),output};
  try {await this.run(this.python,['-u',this.worker],job);}
  catch(error){if(!this.cancelled && /out of memory|Insufficient Memory|MPS.*Memory/i.test(error.message)){this.update({stage:'loading',message:'GPU memory is full. Switching to CPU to complete this locally. This will be slower.',progress:null});await this.run(this.python,['-u',this.worker],{...job,device:'cpu'});}else throw error;}
  const stat=await fs.stat(output);if(!stat.size)throw Error('The engine did not produce an output.');
  this.history.unshift({id,filename,url:'pbx-media://output/'+filename,kind:m.kind,model:m.name,modelId:m.id,prompt:args.prompt,referenceId:args.referenceId,referenceIds:args.referenceIds,strength:args.referenceId?args.strength:undefined,seed:args.seed,width:args.width,height:args.height,steps:args.steps,frames:m.kind==='video'?args.frames:undefined,fps:m.kind==='video'?args.fps:undefined,ratio:input.ratio||'landscape',size:input.size||m.resolution,createdAt:new Date().toISOString()});
  await fs.writeFile(path.join(this.root,'history.json'),JSON.stringify(this.history,null,2),{mode:0o600});
  return this.history[0];
 });}
 async importReference(buffer,name){if(!Buffer.isBuffer(buffer)||buffer.length>20*1024*1024||!buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Choose a valid image up to 20 MB.');const id=randomUUID(),directory=path.join(this.root,'references');await fs.mkdir(directory,{recursive:true,mode:0o700});await fs.writeFile(path.join(directory,id+'.png'),buffer,{mode:0o600});return {id,name:String(name||'Reference image').slice(0,200),url:'pbx-media://reference/'+id+'.png'};}
 async referencePath(id){if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid reference image.');const filename=path.join(this.root,'references',id+'.png');await fs.access(filename);return filename;}
 outputPath(item){if(!/^[a-f0-9-]{36}\.(png|mp4)$/.test(item.filename))throw Error('Invalid output file.');return path.join(this.root,'outputs',item.filename);}
 async saveHistory(){await fs.writeFile(path.join(this.root,'history.json.tmp'),JSON.stringify(this.history,null,2),{mode:0o600});await fs.rename(path.join(this.root,'history.json.tmp'),path.join(this.root,'history.json'));}
 libraryMutation(work){const task=this.libraryWrites.catch(()=>{}).then(async()=>{if(this.job)throw Error('Finish the current generation first.');this.mutating=true;try{return await work();}finally{this.mutating=false;}});this.libraryWrites=task;return task;}
 deleteOutput(id){return this.libraryMutation(async()=>{
  const index=this.history.findIndex(x=>x.id===id);if(index<0)throw Error('Output not found.');const item=this.history[index];const original=this.outputPath(item),trash=path.join(this.root,'trash');await fs.mkdir(trash,{recursive:true});
  await fs.writeFile(path.join(trash,item.id+'.json'),JSON.stringify({...item,deletedIndex:index}),{mode:0o600});await fs.rename(original,path.join(trash,item.filename));
  this.history.splice(index,1);try{await this.saveHistory();}catch(error){this.history.splice(index,0,item);await fs.rename(path.join(trash,item.filename),original);throw error;}return {id:item.id};
 });}
 restoreOutput(id){return this.libraryMutation(async()=>{
  if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid output.');const trash=path.join(this.root,'trash'),item=JSON.parse(await fs.readFile(path.join(trash,id+'.json'),'utf8'));const original=this.outputPath(item);
  if(this.history.some(x=>x.id===id))throw Error('This generation has already been restored.');await fs.rename(path.join(trash,item.filename),original);const index=Math.min(item.deletedIndex||0,this.history.length);delete item.deletedIndex;this.history.splice(index,0,item);
  try{await this.saveHistory();}catch(error){this.history.splice(index,1);await fs.rename(original,path.join(trash,item.filename));throw error;}await fs.rm(path.join(trash,id+'.json'),{force:true});return {id};
 });}
 async uninstall(id){if(this.job)throw Error('Finish the current studio task first.');const m=this.model(id);await fs.rm(this.modelDir(m),{recursive:true,force:true});}
 cancel(){this.cancelled=true;this.abort?.abort();if(!this.child)return;if(process.platform==='win32')execFile('taskkill',['/PID',String(this.child.pid),'/T','/F'],()=>{});else try{process.kill(-this.child.pid,'SIGTERM');}catch{this.child.kill();}}
 async asset(url){const u=new URL(url);if(u.hostname==='reference'){if(!/^\/[a-f0-9-]{36}\.png$/.test(u.pathname))throw Error('Invalid reference image.');return pathToFileURL(await this.referencePath(u.pathname.slice(1,-4))).href;}if(u.hostname!=='output'||!/^\/[a-f0-9-]{36}\.(png|mp4)$/.test(u.pathname))throw Error('Invalid media output.');return pathToFileURL(path.join(this.root,'outputs',u.pathname.slice(1))).href;}
}
module.exports={CreativeStudio,validateGeneration};
