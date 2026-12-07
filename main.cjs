const {app,BrowserWindow,ipcMain,dialog,shell,clipboard,protocol,net,nativeImage}=require('electron');
const {CreativeStudio}=require('./creative.cjs');
const creativeExamples=require('./renderer/creative-examples.js');
protocol.registerSchemesAsPrivileged([{scheme:'pbx-media',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const {existsSync}=require('node:fs');
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {extensions,maxAttachments,supportsFiles,readAttachment}=require('./attachments.cjs');
const catalog=require('./catalog.json');
const {startUpdatePolling,prepareUpdate,launchInstaller}=require('./updater.cjs');
const {fileSize,downloadFile}=require('./downloads.cjs');
const {freeSpace,pickModels}=require('./device.cjs');
const {ensureEngine,profileMachine,LocalEngine}=require('./engine.cjs');
const {findWhisper,transcribe}=require('./dictation.cjs');
const {searchWeb,safeUrl}=require('./web-search.cjs');
const {resolveInstalledPlugins,localApiEnabled}=require('./renderer/plugin-catalog.js');
const {ProjectStore}=require('./projects.cjs');
const {LocalApi,ApiError}=require('./api.cjs');
const {apiContextFor}=require('./api-context.cjs');
const hermesConnection=require('./hermes-connection.cjs');
const {restartHermes}=require('./hermes-restart.cjs');
let hermesDirectory=process.env.HERMES_HOME|| (process.platform==='win32'?null:path.join(app.getPath('home'),'.hermes'));
const {AgentService}=require('./agents.cjs');
const {AgentBrowser}=require('./agents-browser.cjs');

const demo = !app.isPackaged && process.env.POWERBRIX_DEMO === '1';
app.setName(demo ? 'PowerBrix Launcher Demo' : 'PowerBrix Launcher');
if (process.env.POWERBRIX_DATA_DIR && !app.isPackaged) {
  app.setPath('userData',process.env.POWERBRIX_DATA_DIR);
} else if (!demo && !app.commandLine.hasSwitch('user-data-dir')) {
  // Keep access to downloads, settings and chats from the preview build.
  const legacyDirectory=path.join(app.getPath('appData'),'PowerBrix Infer');
  if (!existsSync(app.getPath('userData')) && existsSync(legacyDirectory)) {
    app.setPath('userData',legacyDirectory);
  }
}
if(!app.requestSingleInstanceLock())app.exit(0);
app.on('second-instance',()=>{if(window&&!window.isDestroyed()){if(window.isMinimized())window.restore();window.focus();}});
const root=app.getPath('userData');
const studio=new CreativeStudio(root,data=>notify('creative',data));
const projects=new ProjectStore(root);
const projectFolders=new Map();
const settingsPath=path.join(root,'settings.json');
const actual=process.platform==='darwin'?'mac':process.platform==='win32'?'windows':'linux';
const platformSupported=process.platform==='darwin'&&process.arch==='arm64'||process.platform==='win32'&&process.arch==='x64';
const fixture=!app.isPackaged&&process.env.POWERBRIX_FIXTURE_MODEL;
const fixtureModel={id:'dev-fixture',name:'Development fixture',runtime:'fixture',local:true};
let window,settings,scan,pull,chat,writes=Promise.resolve(),enginePromise;
let agents;
let dictation,engineTask,engineTarget,modelMutation=false,localApi,apiStartPromise,apiFailure=null;
const notify=(topic,data)=>{if(window&&!window.isDestroyed())window.webContents.send('pbx:'+topic,data);};
const attachments=new Map();
let choosingFiles=false;
let availableUpdate=null, updateProgress=null, updateFailure=null;
const updateAbort=new AbortController();
function updateView() {
  return {
    version:app.getVersion(),
    welcome:settings.acknowledgedVersion!==app.getVersion(),
    available:availableUpdate ? {version:availableUpdate.version,name:availableUpdate.name} : null,
    progress:updateProgress,
    error:updateFailure,
  };
}
function sendUpdate() { notify('update',updateView()); }
const runtime=new LocalEngine(status=>{
  notify('engine',status);
  notify('engineModel',{id:status==='stopped'?null:engineTarget||runtime.current?.id,status});
});
async function startModel(model,signal,progress,contextTokens=8192) {
  engineTarget=model.id;
  try {
    const instance=await runtime.start(model,model===fixtureModel?fixture:checkpoint(model,model.files[0]),engine,root,progress,signal,settings.report,false,contextTokens);
    if(instance.usedCpuFallback&&settings.report&&!settings.report.cpuFallbacks?.includes(model.id)){
      settings.report.cpuFallbacks=[...(settings.report.cpuFallbacks||[]),model.id];await save();
    }
    return instance;
  }
  finally {engineTarget=null;}
}
async function rememberSpeed(model,result){
  const metrics=result.metrics,signature=runtime.current?.executionPlan?.signature;
  if(!signature||!settings.report||!metrics||metrics.generatedTokens<16||!Number.isFinite(metrics.generationMs)||metrics.generationMs<100||result.finishReason==='interrupted')return;
  const samples=settings.report.actualSpeeds??={};
  const old=samples[model.id];
  samples[model.id]={signature,samples:[...(old?.signature===signature?old.samples:[]),{tokens:metrics.generatedTokens,ms:metrics.generationMs}].slice(-5)};
  await save();
}
const pluginIds = ['chat-history', 'microphone-typing', 'skills', 'internet-search', 'api', 'projects', 'agents', 'hermes'];
const skillList = () => settings.skills.map(({id,name,enabled}) => ({id,name,enabled}));
const checkpoint=(model,file)=>path.join(settings.directory,model.id,file.path);
const installed=async model=>Boolean(settings.installed[model.id]?.[settings.directory]&&
  (await Promise.all(model.files.map(async file=>await fileSize(checkpoint(model,file))===file.bytes))).every(Boolean));
function save() {
  const data=JSON.stringify(settings,null,2);
  writes=writes.catch(()=>{}).then(async()=>{
    await fs.writeFile(settingsPath+'.tmp',data,{mode:0o600});
    await fs.rename(settingsPath+'.tmp',settingsPath);
  });
  return writes;
}
function engine(onProgress=()=>{}) {
  if(!enginePromise)enginePromise=ensureEngine(root,onProgress).catch(error=>{enginePromise=null;throw error;});
  return enginePromise;
}
async function snapshot() {
  const [free,local,resume]=await Promise.all([
    freeSpace(settings.directory).catch(()=>0),
    Promise.all(catalog.map(async model=>await installed(model)?model.id:null)),
    Promise.all(catalog.map(async model=>[model.id,(await Promise.all(model.files.map(async file=>{
      const target=checkpoint(model,file);
      const finalized=await fileSize(target);
      return finalized===file.bytes?finalized:Math.min(file.bytes,await fileSize(target+'.part'));
    }))).reduce((a,b)=>a+b,0)]))
  ]);
  const {installed:_,skills:__,...view}=settings;
  const models=pickModels(catalog,settings.report,free,new Set(local),new Map(resume))
    .map(model=>({...model,filesSupported:supportsFiles(model)}));
  await Promise.all(models.filter(m=>m.local).map(async m=>{m.context_length=await apiContextFor(checkpoint(m,m.files[0]));}));
  if(fixture)models.push(fixtureModel);
  return {...view,creative:await studio.state(),skills:skillList(),actual,platformSupported,free,models,scan:scan?.status,pull:pull?.progress,engineStatus:runtime.status,engineModelId:engineTarget||runtime.current?.id||null,engineBusy:Boolean(engineTask||modelMutation)};
}
async function ensureLocalApi(){
  if(!localApiEnabled(settings.plugins))throw Error('Install the API or Hermes plugin first.');
  if(!localApi)localApi=new LocalApi(root,{
    listModels:async()=>{const models=await Promise.all(catalog.map(async model=>await installed(model)?{id:model.id,name:model.name,kind:'text',context_length:await apiContextFor(checkpoint(model,model.files[0]))}:null));return [...models.filter(Boolean),...(await studio.state()).models.filter(m=>m.local)];},
    readMedia:async id=>{const item=studio.history.find(x=>x.id===id);return item?{path:studio.outputPath(item),mime:item.kind==='image'?'image/png':'video/mp4'}:null;},
    generate:async(input,signal)=>{
      if(quitting||chat||scan||engineTask||modelMutation||studio.job)throw new ApiError(409,'The engine is busy. Retry when the current task finishes.');
      const task={stop:new AbortController()};engineTask=task;let generating=false;
      const stop=()=>{task.stop.abort();if(generating)studio.cancel();};signal.addEventListener('abort',stop,{once:true});
      try{
        if(signal.aborted)throw new ApiError(409,'Generation was stopped.');
        const model=studio.model(input.model);if(!(await studio.installed(model)))throw new ApiError(404,'This model is not installed.');
        const refs=[];for(const url of input.reference_images){const bytes=Buffer.from(url.split(',')[1],'base64');if(bytes.length>20*1024*1024)throw new ApiError(400,'Reference images must be under 20 MB each.');let image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())throw new ApiError(400,'Invalid reference image.');const dimensions=image.getSize();if(dimensions.width*dimensions.height>40000000)throw new ApiError(400,'Reference images must be under 40 megapixels.');if(Math.max(dimensions.width,dimensions.height)>4096)image=image.resize(dimensions.width>=dimensions.height?{width:4096}:{height:4096});refs.push(await studio.importReference(image.toPNG(),'API reference'));}
        await runtime.stop();if(task.stop.signal.aborted)throw new ApiError(409,'Generation was stopped.');
        generating=true;return await studio.generate({modelId:input.model,prompt:input.prompt,steps:input.steps,size:input.size,ratio:input.ratio,strength:input.strength,referenceIds:refs.map(x=>x.id)});
      }finally{signal.removeEventListener('abort',stop);if(engineTask===task)engineTask=null;}
    },
    complete:async(input,signal,onDelta)=>{
      if(quitting||chat||scan||engineTask||modelMutation||studio.job)throw new ApiError(409,'The engine is busy. Wait for the current reply or system task, then retry.');
      const controller=new AbortController();chat=controller;
      const stop=()=>controller.abort();signal.addEventListener('abort',stop,{once:true});
      if(signal.aborted)controller.abort();
      try{
        const model=catalog.find(model=>model.id===input.model);
        if(!model||!(await installed(model)))throw new ApiError(404,'This model is not installed.');
        await startModel(model,controller.signal,()=>{},await apiContextFor(checkpoint(model,model.files[0])));
        const agentRequest=input.options.tools!==undefined||input.messages.some(m=>m.role==='tool'||m.tool_calls);
        let result;
        if(agentRequest)result=await runtime.apiCompletion(input.messages,controller.signal,onDelta,input.options);
        else result=await runtime.chat(input.messages,controller.signal,onDelta,input.options);
        await rememberSpeed(model,result);return result;
      }finally{signal.removeEventListener('abort',stop);if(chat===controller)chat=null;}
    },
  });
  if(!apiStartPromise)apiStartPromise=localApi.start().then(()=>{apiFailure=null;}).catch(error=>{apiFailure=error.message;apiStartPromise=null;throw error;});
  await apiStartPromise;return localApi.info();
}

function action(name,handler) {
  ipcMain.handle('pbx:'+name,(event,...args)=>{
    if(event.sender!==window?.webContents||event.senderFrame!==window.webContents.mainFrame)throw Error('Untrusted window.');
    if(quitting)throw Error('PowerBrix Launcher is closing.');
    return handler(...args);
  });
}
function cleanMessages(messages) {
  if(!Array.isArray(messages)||!messages.length||messages.length>40||messages.at(-1)?.role!=='user')throw Error('Start by entering a message.');
  return messages.map(({role,content,files=[]})=>{
    if(!['user','assistant'].includes(role)||typeof content!=='string'||!content.trim()||content.length>24000)throw Error('Invalid message.');
    if(!Array.isArray(files)||files.length>maxAttachments||files.some(id=>typeof id!=='string'||id.length>36))throw Error('Invalid file attachments.');
    return {role,content,files:role==='user'?files:[]};
  });
}
app.whenReady().then(async()=>{
  await studio.init();
  protocol.handle('pbx-media',async request=>{try{return net.fetch(await studio.asset(request.url));}catch{return new Response('Not found',{status:404});}});
  action('creativeState',()=>studio.state());
  action('creativeReference',async(modelId,available)=>{const model=studio.model(modelId);if(!model.referenceMode)throw Error('This model does not support reference images.');const maximum=model.maxReferences||1,limit=Number.isInteger(available)?Math.max(1,Math.min(maximum,available)):maximum;const result=await dialog.showOpenDialog(window,{title:limit>1?'Choose reference images':'Choose a reference image',properties:limit>1?['openFile','multiSelections']:['openFile'],filters:[{name:'Images',extensions:['png','jpg','jpeg','webp']}]});if(result.canceled||!result.filePaths.length)return [];if(result.filePaths.length>limit)throw Error('Select up to '+limit+' reference images for this model.');const prepared=[];for(const filename of result.filePaths){const stat=await fs.stat(filename);if(!stat.isFile()||stat.size>20*1024*1024)throw Error('Choose images up to 20 MB each.');let image=nativeImage.createFromBuffer(await fs.readFile(filename));if(image.isEmpty())throw Error('This image could not be opened. Use PNG, JPG or WebP.');const size=image.getSize();if(size.width*size.height>40000000)throw Error('Choose images smaller than 40 megapixels.');if(Math.max(size.width,size.height)>4096)image=image.resize(size.width>=size.height?{width:4096}:{height:4096});prepared.push({buffer:image.toPNG(),name:path.basename(filename)});}return Promise.all(prepared.map(x=>studio.importReference(x.buffer,x.name)));});
  action('creativeSetup',()=>studio.setup());
  action('creativeDownload',id=>studio.download(id));
  action('creativeGenerate',async input=>{if(chat||scan||engineTask||modelMutation)throw Error('Finish the current chat or scan before generating.');await runtime.stop();return studio.generate(input);});
  action('creativeCancel',()=>studio.cancel());
  action('creativeUninstall',async id=>{const m=studio.model(id);const result=await dialog.showMessageBox(window,{type:'question',message:'Uninstall '+m.name+'?',detail:'Remove its downloaded weights. Generated images and videos stay in your library.',buttons:['Cancel','Uninstall'],defaultId:0,cancelId:0});if(result.response===1)await studio.uninstall(id);});
  action('creativeDelete',id=>studio.deleteOutput(id));
  action('creativeRestore',id=>studio.restoreOutput(id));
  action('creativeExport',async id=>{const example=creativeExamples.find(x=>x.id===id);const item=example||studio.history.find(x=>x.id===id);if(!item)throw Error('Output not found.');const result=await dialog.showSaveDialog(window,{defaultPath:'PowerBrix-'+item.filename});if(result.filePath)await fs.copyFile(example?path.join(__dirname,'renderer',example.url):studio.outputPath(item),result.filePath);});
  if (demo) app.dock?.setIcon(path.join(__dirname,'assets','icon.png'));
  await fs.mkdir(root,{recursive:true,mode:0o700});
  settings={platform:actual,onboarded:false,directory:path.join(root,'models'),report:null,installed:{},selected:null,plugins:[],skills:[]};
  try {Object.assign(settings,JSON.parse(await fs.readFile(settingsPath,'utf8')));} catch(error) {if(error.code!=='ENOENT')throw error;}
  // Enrich older saved analyses without forcing another hardware scan.
  if(settings.report&&!settings.report.hardwareProfile){
    try {const hardware=JSON.parse(await fs.readFile(path.join(root,'machine.json'),'utf8'));
      settings.report.hardwareProfile={compute:hardware.compute,gpus:hardware.gpus,memory:hardware.memory};
    }catch{}
  }
  const previousPlugins=JSON.stringify(settings.plugins);
  settings.plugins=resolveInstalledPlugins(settings.plugins);
  if(JSON.stringify(settings.plugins)!==previousPlugins)await save();
  if (!Array.isArray(settings.skills)) settings.skills = [];
  await fs.mkdir(settings.directory,{recursive:true,mode:0o700});
  const agentBrowser=new AgentBrowser({WebContentsView:require('electron').WebContentsView,session:require('electron').session},{host:()=>window,notify:data=>notify('agents',data)});
  agents=new AgentService(root,{
    enabled:()=>settings.plugins.includes('agents'),
    mcpVault:{available:()=>require('electron').safeStorage.isEncryptionAvailable()&&(process.platform!=='linux'||require('electron').safeStorage.getSelectedStorageBackend?.()!=='basic_text'),encrypt:value=>require('electron').safeStorage.encryptString(value).toString('base64'),decrypt:value=>require('electron').safeStorage.decryptString(Buffer.from(value,'base64'))},
    openAuthorization:async value=>{const url=new URL(value);if(url.protocol!=='https:')throw Error('Use a secure sign-in URL.');await shell.openExternal(url.href);},

    models:async()=>{const local=[];for(const m of catalog)if(await installed(m))local.push({id:m.id,name:m.name,vendor:m.vendor});if(fixture)local.push({id:fixtureModel.id,name:fixtureModel.name,vendor:'PowerBrix'});return local;},
    skills:()=>settings.skills,
    notify:data=>notify('agents',data),browser:agentBrowser,onApproval:()=>{if(window&&!window.isDestroyed()){window.show();window.focus();}},
    openWorkspace:directory=>shell.openPath(directory),
    acquire:async signal=>{while(chat||scan||engineTask||modelMutation||studio.job?.action==='generate'){await require('node:timers/promises').setTimeout(300,undefined,{signal});}signal.throwIfAborted();const task={stop:new AbortController()};task.stop.signal.addEventListener('abort',()=>agents.current?.controller.abort(),{once:true});engineTask=task;return async()=>{await runtime.stop();if(engineTask===task)engineTask=null;};},
    start:async(id,signal,progress)=>{const model=id===fixtureModel.id&&fixture?fixtureModel:catalog.find(m=>m.id===id);if(!model||model!==fixtureModel&&!await installed(model))throw Error('Download this agent’s model in Discover Models first.');await startModel(model,signal,progress);},
    turn:(messages,tools,signal)=>runtime.agentTurn(messages,tools,signal),
  });
  await agents.init();
  action('agents',(operation,input)=>{if(!settings.plugins.includes('agents'))throw Error('Install Agents first.');return agents.operation(operation,input);});
  action('state',snapshot);
  action('projects',async(operation,input={})=>{
    if(!settings.plugins.includes('projects'))throw Error('Install Projects first.');
    if(operation==='list')return projects.list();
    if(operation==='get')return projects.get(input.id);
    if(operation==='chooseFolder'){const selection=await dialog.showOpenDialog(window,{title:'Add project folders',properties:['openDirectory','multiSelections','createDirectory']});if(selection.canceled)return null;return {folders:selection.filePaths.map(folder=>{const token=randomUUID();projectFolders.set(token,folder);return {token,path:folder};})};}
    if(operation==='create'){const tokens=input.folderTokens||[input.folderToken];const folders=tokens.map(token=>projectFolders.get(token));if(!folders.length||folders.some(folder=>!folder))throw Error('Choose folders for this project.');const project=await projects.create(input.name,folders);tokens.forEach(token=>projectFolders.delete(token));return project;}
    if(operation==='update'){
      const changes={name:input.name,instructions:input.instructions};
      if(input.folderTokens!==undefined||input.retainedFolders!==undefined){const current=await projects.get(input.id);const retained=input.retainedFolders||[];const added=(input.folderTokens||[]).map(token=>projectFolders.get(token));if(!Array.isArray(retained)||retained.some(folder=>!current.sourceFolders.includes(folder))||added.some(folder=>!folder))throw Error('Choose valid source folders.');changes.sourceFolders=[...retained,...added];}
      const project=await projects.update(input.id,changes);(input.folderTokens||[]).forEach(token=>projectFolders.delete(token));return project;
    }
    if(operation==='moveChat')return projects.moveChat(input.sourceId||null,input.targetId,input.chatId,input.chat);
    if(operation==='saveChat')return projects.saveChat(input.id,input.chat);
    if(operation==='removeFile')return projects.removeFile(input.id,input.fileId);
    if(operation==='deleteChat')return projects.deleteChat(input.id,input.chatId);
    if(operation==='delete'){
      const result=await dialog.showMessageBox(window,{type:'question',message:'Delete this project?',detail:'Its PowerBrix project metadata and chats will be removed. Documents in your source folder are kept.',buttons:['Cancel','Delete project'],defaultId:0,cancelId:0});
      if(result.response===1){await projects.delete(input.id);return {deleted:true};}return {deleted:false};
    }
    if(operation==='addFiles'){
      const selection=await dialog.showOpenDialog(window,{title:'Add shared project files',properties:['openFile','multiSelections'],filters:[{name:'Documents and text',extensions}]});
      return selection.canceled?projects.get(input.id):projects.addFiles(input.id,selection.filePaths);
    }
    throw Error('Unknown project action.');
  });
  action('apiConfiguration',async()=>{
    try{return await ensureLocalApi();}catch(error){return {key:localApi?.info().key||'',baseUrl:null,running:false,error:error.message};}
  });
  action('hermesConnection',async(input={})=>{
    if(!settings.plugins.includes('hermes'))throw Error('Install the Hermes plugin first.');
    const info=await ensureLocalApi();
    if(input.action==='choose-folder'){
      const chosen=await dialog.showOpenDialog(window,{title:'Choose your Hermes configuration folder',properties:['openDirectory','showHiddenFiles'],...(hermesDirectory?{defaultPath:hermesDirectory}:{})});
      if(!chosen.canceled&&chosen.filePaths[0])hermesDirectory=chosen.filePaths[0];
    }
    if(input.action==='connect'){
      const model=catalog.find(m=>m.id===input.modelId);if(!model||!await installed(model))throw Error('Download a text model before connecting Hermes.');
      const connection=await hermesConnection.connect(hermesDirectory,info,{...model,kind:'text',context_length:await apiContextFor(checkpoint(model,model.files[0]))});
      const restart=await restartHermes(hermesDirectory);
      return {...connection,restart,requiresRestart:!restart.verified};
    }
    if(input.action==='restart')return {...await hermesConnection.status(hermesDirectory,info),restart:await restartHermes(hermesDirectory)};
    return hermesConnection.status(hermesDirectory,info);
  });
  action('regenerateApiKey',async()=>{
    await ensureLocalApi();
    const result=await dialog.showMessageBox(window,{type:'question',title:'Regenerate API key',message:'Regenerate your API key?',detail:'The current key will stop working. Update your integrations with the new key.',buttons:['Cancel','Regenerate key'],defaultId:0,cancelId:0,noLink:true});
    return result.response===1?localApi.regenerate():localApi.info();
  });
  action('copyText',text=>{
    if(typeof text!=='string'||text.length>1_000_000)throw Error('This message is too large to copy.');
    clipboard.writeText(text);return true;
  });
  action('openWebSource',async url=>{
    const link = typeof url === 'string' && /^https?:\/\//i.test(url) && safeUrl(url);
    if (!link) throw Error('Invalid web source.');
    await shell.openExternal(link);
  });
  action('installPlugin',async id=>{
    if (!pluginIds.includes(id)) throw Error('This plugin is unavailable.');
    if (id === 'microphone-typing') await findWhisper();
    const installed=resolveInstalledPlugins(settings.plugins,id);
    if(JSON.stringify(installed)!==JSON.stringify(settings.plugins)){settings.plugins=installed;await save();}
    if(id==='api'||id==='hermes')await ensureLocalApi();
    return {plugins:[...settings.plugins]};
  });
  action('manageSkill',async (operation,input)=>{
    if (!settings.plugins.includes('skills')) throw Error('Install Skills first.');
    if (operation === 'create') {
      const name = typeof input?.name === 'string' ? input.name.trim() : '';
      const content = typeof input?.content === 'string' ? input.content.trim() : '';
      if (!name || name.length > 80) throw Error('Enter a skill name of up to 80 characters.');
      if (!content || content.length > 16000 || content.includes('\0')) throw Error('Enter up to 16,000 characters of skill text.');
      settings.skills.push({id:randomUUID(),name,content,enabled:false});
    } else {
      const skill = settings.skills.find(item => item.id === input?.id);
      if (!skill) throw Error('This skill no longer exists.');
      if (operation === 'toggle' && typeof input.enabled === 'boolean') skill.enabled = input.enabled;
      else if (operation === 'delete') settings.skills = settings.skills.filter(item => item !== skill);
      else throw Error('Invalid skill action.');
    }
    await save();
    return {skills:skillList()};
  });
  action('transcribe',async audio=>{
    if (!settings.plugins.includes('microphone-typing')) throw Error('Install Microphone Typing first.');
    if (dictation) throw Error('Wait for the current transcription to finish.');
    dictation = new AbortController();
    try {
      const signal = AbortSignal.any([dictation.signal, AbortSignal.timeout(180000)]);
      return await transcribe(root, audio, signal);
    } finally { dictation = null; }
  });
  updateFailure=(await fs.readFile(path.join(root,'update-error.txt'),'utf8').catch(()=>null))?.trim() || null;
  if(updateFailure)await fs.rm(path.join(root,'update-error.txt'),{force:true});
  action('updates',updateView);
  action('dismissUpdate',async()=>{
    settings.acknowledgedVersion=app.getVersion();
    updateFailure=null;
    await save();
    sendUpdate();
  });
  action('installUpdate',async()=>{
    if(process.windowsStore)throw Error('Microsoft Store manages updates for this installation.');
    if(!availableUpdate||updateProgress||!app.isPackaged)return;
    if(scan||pull||chat||dictation||choosingFiles||engineTask||modelMutation)throw Error('Finish the current download, scan, or reply before updating.');
    updateFailure=null;
    const progress=details=>{
      if(updateProgress?.phase===details.phase && updateProgress.percent===details.percent)return;
      updateProgress=details;
      sendUpdate();
    };
    progress({phase:'downloading',percent:0});
    try {
      const signal=AbortSignal.any([updateAbort.signal,AbortSignal.timeout(1200000)]);
      const prepared=await prepareUpdate(availableUpdate,root,app.getPath('exe'),progress,signal);
      await writes;
      signal.throwIfAborted();
      await launchInstaller(prepared);
      app.quit();
    } catch(error) {
      updateProgress=null;
      updateFailure=error.message;
      sendUpdate();
    }
  });
  action('platform',async value=>{
    if(!['mac','windows'].includes(value)||scan)throw Error('Choose macOS or Windows before scanning.');
    settings.platform=value;await save();return snapshot();
  });
  action('home',async()=>{
    if (scan || !settings.report?.machine) throw Error('Finish Analyze System before going to Home.');
    settings.onboarded=true;await save();return snapshot();
  });
  action('folder',async()=>{
    if(scan||pull||chat||engineTask||modelMutation)throw Error('Wait for the current task to finish first.');
    const selection=await dialog.showOpenDialog(window,{title:'Choose a folder for PowerBrix models',defaultPath:settings.directory,properties:['openDirectory','createDirectory']});
    if(!selection.canceled&&selection.filePaths[0]!==settings.directory){
      await runtime.stop();
      settings.directory=selection.filePaths[0];
      settings.report=null;
      await fs.rm(path.join(root,'machine.json'),{force:true});
      await save();
    }
    return snapshot();
  });
  action('scan',async()=>{
    if(scan||pull||chat||engineTask||modelMutation)throw Error('Wait for the current task to finish first.');
    if(!platformSupported)throw Error('PowerBrix Launcher supports Apple Silicon Macs and Windows x64.');
    if(settings.platform!==actual)throw Error('Switch back to the detected operating system to run the native scan.');
    const progress=(status)=>{if(scan){scan.status=status;notify('scan',status);}};
    scan={status:'Preparing the system scan…',stop:new AbortController()};
    progress(scan.status);
    try {
      await runtime.stop();
      const runner=await engine(progress).catch(error=>{
        throw Error('The system analysis tool couldn’t be prepared. Check your internet connection and try again.',{cause:error});
      });
      settings.report=await profileMachine(runner,root,settings.directory,progress,true,scan.stop.signal);
      await save();
    } finally {scan=null;notify('scan',null);}
    return snapshot();
  });
  action('pull',async id=>{
    if(pull||scan||modelMutation)throw Error('Wait for the current download or scan to finish first.');
    const model=catalog.find(item=>item.id===id);
    if(!model)throw Error('Unknown model.');
    const job={id,stop:new AbortController(),progress:{id,loaded:0,total:0,file:1,files:model.files.length}};
    pull=job;
    try{
      const row=(await snapshot()).models.find(item=>item.id===id);
      if(!row.pullable)throw Error(row.fit+'.');
      const total=row.bytes;
      let offset=0,last=0;
      for(const [index,file] of model.files.entries()){
        job.stop.signal.throwIfAborted();
        const url='https://huggingface.co/'+model.repo+'/resolve/'+model.revision+'/'+file.path.split('/').map(encodeURIComponent).join('/');
        await downloadFile(url,checkpoint(model,file),file,job.stop.signal,bytes=>{
          job.progress={id,loaded:offset+bytes,total,file:index+1,files:model.files.length};
          if(Date.now()-last>180){last=Date.now();notify('pull',job.progress);}
        });
        offset+=file.bytes;
      }
      (settings.installed[id]??={})[settings.directory]=true;
      settings.selected??=id;
      await save();
    } catch(error){if(!job.stop.signal.aborted)throw error;}
    finally{pull=null;notify('pull',null);}
    return snapshot();
  });
  action('pause',()=>{pull?.stop.abort();});
  action('select',async id=>{
    const model=catalog.find(item=>item.id===id);
    if(!((fixture&&id===fixtureModel.id)||(model&&await installed(model))))throw Error('Pull the model before selecting it.');
    settings.selected=id;await save();return snapshot();
  });
  action('playModel',async id=>{
    if(chat||scan||engineTask||modelMutation||studio.job?.action==='generate')throw Error('Finish the current reply or system task first.');
    const model=catalog.find(item=>item.id===id);
    if(!model)throw Error('Unknown model.');
    const task={stop:new AbortController()};engineTask=task;
    try {
      if(!(await installed(model)))throw Error('Download this model first.');
      settings.selected=id;await save();
      await startModel(model,task.stop.signal,()=>{});
    } catch(error){if(!task.stop.signal.aborted)throw error;}
    finally {if(engineTask===task)engineTask=null;}
    return snapshot();
  });
  action('stopModel',async id=>{
    if(id!==(engineTarget||runtime.current?.id))return snapshot();
    engineTask?.stop.abort();chat?.abort();
    await runtime.stop();
    return snapshot();
  });
  action('uninstallModel',async id=>{
    if(chat||scan||pull||engineTask||modelMutation)throw Error('Finish the current reply, download or system task first.');
    const model=catalog.find(item=>item.id===id);
    if(!model)throw Error('Unknown model.');
    modelMutation=true;
    try {
      const confirmation=await dialog.showMessageBox(window,{
        type:'question',title:'Uninstall model',message:'Uninstall '+model.name+'?',
        detail:'This removes its downloaded files from this model drive and frees storage. Your chats, skills and plugins stay saved. You can download the model again later.',
        buttons:['Cancel','Uninstall model'],defaultId:0,cancelId:0,noLink:true,
      });
      if(confirmation.response!==1){modelMutation=false;return snapshot();}
      if(runtime.current?.id===id)await runtime.stop();
      await fs.rm(path.join(settings.directory,model.id),{recursive:true,force:true});
      if(settings.installed[id]) {
        delete settings.installed[id][settings.directory];
        if(!Object.keys(settings.installed[id]).length)delete settings.installed[id];
      }
      if(settings.selected===id)settings.selected=null;
      await save();
    } finally {modelMutation=false;}
    return snapshot();
  });
  action('attachments',async(id,slots)=>{
    const model=catalog.find(item=>item.id===id);
    if(!supportsFiles(model)||!(await installed(model)))throw Error('This model cannot read attachments.');
    if(!Number.isInteger(slots)||slots<1||slots>maxAttachments)throw Error('Attach up to three files.');
    if(choosingFiles||chat||quitting)return [];
    choosingFiles=true;
    try {
      const result=await dialog.showOpenDialog(window,{
        title:'Attach files',
        properties:slots===1?['openFile']:['openFile','multiSelections'],
        filters:[{name:'Readable files',extensions}],
      });
      if(result.canceled)return [];
      if(result.filePaths.length>slots)throw Error('Choose at most '+slots+' more file'+(slots===1?'':'s')+'.');
      const documents=[];
      for(const filename of result.filePaths)documents.push(await readAttachment(filename));
      return documents.map(document=>{
        const attachmentId=randomUUID();
        attachments.set(attachmentId,document);
        if(attachments.size>48)attachments.delete(attachments.keys().next().value);
        return {id:attachmentId,name:document.name};
      });
    } finally {
      choosingFiles=false;
    }
  });
  action('chat',async(id,messages,useWebSearch=false,projectId=null)=>{
    if(chat||scan||engineTask||modelMutation||studio.job?.action==='generate')throw Error('Wait for the current scan or reply to finish first.');
    const model=fixture&&id===fixtureModel.id?fixtureModel:catalog.find(item=>item.id===id);
    if(!model||model!==fixtureModel&&!(await installed(model)))throw Error('Pull a model before starting a chat.');
    const history=cleanMessages(messages);
    if (useWebSearch && !settings.plugins.includes('internet-search')) throw Error('Install Internet Search first.');
    const newestFiles=history.at(-1).files;
    if(newestFiles.length&&!supportsFiles(model))throw Error('This model cannot read attachments.');
    if(newestFiles.some(id=>!attachments.has(id)))throw Error('An attachment has expired. Attach the file again.');
    const documents=supportsFiles(model)
      ? [...new Set(history.flatMap(message=>message.files))].map(id=>attachments.get(id)).filter(Boolean).slice(-maxAttachments)
      : [];
    const prompt=history.map(({role,content})=>({role,content}));
    const enabledSkills = settings.plugins.includes('skills') ? settings.skills.filter(skill => skill.enabled) : [];
    if(quitting)throw Error('PowerBrix Launcher is closing.');
    if(chat||scan||engineTask||modelMutation||studio.job?.action==='generate')throw Error('A scan or reply is already running.');
    const controller=new AbortController();
    chat=controller;
    const progress=status=>notify('chat', {status});
    try {
    if(projectId){
      if(!settings.plugins.includes('projects'))throw Error('Install Projects first.');
      notify('chat',{status:'Reading project folder…'});
      const shared=await projects.context(projectId,prompt.at(-1).content,controller.signal);
      enabledSkills.push({name:'Project: '+shared.name,content:shared.instructions+'\nShared project files: '+shared.files.slice(0,30).join(', ')+(shared.files.length>30?' (and '+(shared.files.length-30)+' more files in the folder)':'')+(shared.unreadableFiles?.length?'\nThese files could not be read. Explain this if they are needed: '+shared.unreadableFiles.slice(0,10).join('; '):'')});
      documents.push(...shared.documents);
    }
      let sources = [];
      if (useWebSearch) {
        progress('Searching the web…');
        sources = await searchWeb(prompt.at(-1).content,controller.signal);
      }
      await startModel(model,controller.signal,progress);
      const prepared=model!==fixtureModel || documents.length || enabledSkills.length || sources.length
        ? await runtime.prepareChatContext(prompt,documents,enabledSkills,controller.signal,sources)
        : {messages:prompt};
      progress('Generating on this device…');
      const result=await runtime.chat(prepared.messages,controller.signal,delta=>notify('chat',delta));
      await rememberSpeed(model,result);
      return {...result,shortened:prepared.shortened,sources:prepared.sources};
    } catch(error) {
      if(controller.signal.aborted)return {stopped:true};
      throw error;
    } finally{chat=null;}
  });
  action('stop',()=>{chat?.abort();});
  action('windowState',()=>({...require('./window-chrome.cjs').windowState(window),demo}));
  action('windowControl',command=>require('./window-chrome.cjs').controlWindow(window,command));
  window=new BrowserWindow({frame:false,roundedCorners:true,width:1270,height:880,minWidth:600,minHeight:480,backgroundColor:'#14101f',autoHideMenuBar:true,
    icon:path.join(__dirname,'assets','icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
  window.on('closed',()=>app.quit());
  for(const event of ['maximize','unmaximize','enter-full-screen','leave-full-screen','focus','blur'])window.on(event,()=>{if(!window.isDestroyed()&&!window.webContents.isDestroyed())window.webContents.send('pbx:window',require('./window-chrome.cjs').windowState(window));});
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',event=>event.preventDefault());
  window.webContents.session.setPermissionCheckHandler((contents, permission, _origin, details) =>
    contents === window.webContents && permission === 'media' && details.isMainFrame &&
    details.mediaType === 'audio' && settings.plugins.includes('microphone-typing'));
  window.webContents.session.setPermissionRequestHandler((contents, permission, callback, details) => callback(
    contents === window.webContents && permission === 'media' && details.isMainFrame &&
    details.mediaTypes?.length === 1 && details.mediaTypes[0] === 'audio' &&
    settings.plugins.includes('microphone-typing')));
  if(localApiEnabled(settings.plugins))void ensureLocalApi().then(async info=>{
    if(!settings.plugins.includes('hermes'))return;
    const status=await hermesConnection.status(hermesDirectory,info);
    const model=catalog.find(m=>m.id===status.model);
    if(!status.connected||!model||!await installed(model))return;
    const context_length=await apiContextFor(checkpoint(model,model.files[0]));
    if(context_length>=64000&&status.context_length<context_length){await hermesConnection.connect(hermesDirectory,info,{...model,kind:'text',context_length});await restartHermes(hermesDirectory);}
  }).catch(error=>{apiFailure=error.message;});
  window.loadFile(path.join(__dirname,'renderer','index.html'), demo ? {query:{demo:'1',studio:process.env.POWERBRIX_STUDIO_PREVIEW==='1'?'1':'0'}} : undefined);
  if(app.isPackaged && !process.windowsStore) {
    startUpdatePolling(app.getVersion(),update=>{
      if (updateProgress) return false;
      availableUpdate=update;
      sendUpdate();
    },{signal:updateAbort.signal});
  }
}).catch(error=>{dialog.showErrorBox('PowerBrix Launcher could not start',error.message);app.quit();});
app.on('window-all-closed',()=>app.quit());
let quitting=false, shutdownComplete=false;
app.on('before-quit',event=>{
  if(shutdownComplete)return;
  event.preventDefault();
  if(quitting)return;
  quitting=true;
  studio.cancel();updateAbort.abort();pull?.stop.abort();scan?.stop.abort();chat?.abort();dictation?.abort();engineTask?.stop.abort();
  Promise.allSettled([agents?.close(),runtime.stop(),localApi?.close(),writes,projects.writes]).finally(()=>{
    shutdownComplete=true;
    app.quit();
  });
});
