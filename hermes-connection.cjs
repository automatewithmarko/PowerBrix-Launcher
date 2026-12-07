const fs=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
const YAML=require('yaml');
const provider='powerbrix-launcher';
const {HERMES_MIN_CONTEXT}=require('./api-context.cjs');
function connectionValues(info,model){
 const url=new URL(info?.baseUrl||'http://invalid');
 if(!info?.running||!['127.0.0.1','localhost'].includes(url.hostname)||url.protocol!=='http:'||url.pathname!=='/v1'||!/^pbx_[a-f0-9]{64}$/.test(info.key||''))throw Error('Start the Launcher API before connecting Hermes.');
 if(!model?.id||model.kind&&model.kind!=='text')throw Error('Choose a downloaded text model for Hermes.');
 if(!Number.isInteger(model.context_length)||model.context_length<HERMES_MIN_CONTEXT)throw Error('Hermes requires at least 64,000 context tokens. Choose a model whose local checkpoint supports that window.');
 return {api:info.baseUrl,api_key:info.key,transport:'chat_completions',default_model:model.id,context_length:model.context_length};
}
async function readConfig(directory){
 const file=path.join(directory,'config.yaml');let text='';
 try{const stat=await fs.lstat(file);if(stat.isSymbolicLink()||!stat.isFile()||stat.size>1024**2)throw Error('Choose a regular Hermes config.yaml under 1 MB.');text=await fs.readFile(file,'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
 const doc=YAML.parseDocument(text,{maxAliasCount:50});if(doc.errors.length)throw Error('Hermes config.yaml contains invalid YAML. Fix it before connecting.');
 if(doc.contents&&!YAML.isMap(doc.contents))throw Error('Hermes config.yaml must be a YAML mapping.');
 return {file,text,doc};
}
async function status(directory,info){
 if(!directory)return {found:false,connected:false,directory:null};
 try{const {text,doc}=await readConfig(directory);return {found:Boolean(text),directory,connected:doc.getIn(['model','provider'])==='custom:'+provider&&doc.getIn(['providers',provider,'api'])===info?.baseUrl&&doc.getIn(['providers',provider,'api_key'])===info?.key,context_length:Math.min(Number(doc.getIn(['model','context_length']))||0,Number(doc.getIn(['providers',provider,'context_length']))||0),model:doc.getIn(['model','default'])||null};}catch(error){return {found:true,directory,connected:false,error:error.message};}
}
async function connect(directory,info,model){
 if(!directory)throw Error('Choose your Hermes configuration folder first.');
 const values=connectionValues(info,model),{file,text,doc}=await readConfig(directory);
 for(const field of ['providers','model']){const value=doc.get(field,true);if(value&&!YAML.isMap(value))throw Error('The Hermes '+field+' setting must be a mapping. Use the manual setup instructions instead.');}
 doc.setIn(['providers',provider],values);
 doc.setIn(['model','provider'],'custom:'+provider);doc.setIn(['model','default'],model.id);
 // Remove legacy route overrides so this named provider is the only main route.
 for(const key of ['model','base_url','api_key','api_mode','transport','openai_runtime'])doc.deleteIn(['model',key]);
 doc.setIn(['model','context_length'],values.context_length);doc.setIn(['model','streaming'],false);
 await fs.mkdir(directory,{recursive:true,mode:0o700});let backup=null;
 if(text){backup=file+'.powerbrix-backup-'+randomUUID();await fs.writeFile(backup,text,{mode:0o600,flag:'wx'});}
 const temp=file+'.powerbrix-'+randomUUID();
 try{
  await fs.writeFile(temp,String(doc),{mode:0o600,flag:'wx'});
  // Refuse to replace settings changed while the connection was being prepared.
  const current=await fs.readFile(file,'utf8').catch(e=>{if(e.code==='ENOENT')return '';throw e;});if(current!==text)throw Error('Hermes settings changed during setup. Try connecting again.');
  await fs.rename(temp,file);
 }finally{await fs.rm(temp,{force:true});}
 return {connected:true,directory,model:model.id,backup,requiresRestart:true};
}
module.exports={connect,status,connectionValues};
