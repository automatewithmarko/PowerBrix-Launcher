// Use Hermes's own profile-scoped lifecycle command. Never kill arbitrary processes.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {execFile}=require('node:child_process'),{promisify}=require('node:util'),{setTimeout:delay}=require('node:timers/promises');
const execute=promisify(execFile);
async function gatewayRecord(directory,{readFile=fs.readFile,isAlive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}},now=Date.now}={}){
 try{const state=JSON.parse(await readFile(path.join(directory,'gateway_state.json'),'utf8'));const age=now()-Date.parse(state.updated_at);if(!Number.isInteger(state.pid)||state.pid<1||!['running','degraded'].includes(state.gateway_state)||!Number.isFinite(age)||age< -5000||age>120000||!isAlive(state.pid))return null;if(state.hermes_home&&path.resolve(state.hermes_home)!==path.resolve(directory))return null;return state;}catch{return null;}
}
async function findHermes({platform=process.platform,home=os.homedir(),env=process.env,access=fs.access}={}){
 const names=platform==='win32'?['hermes.exe']:['hermes'];
 const folders=[path.join(home,'.local','bin'),path.join(home,'bin'),...(env.PATH||'').split(path.delimiter)];
 for(const folder of folders.filter(Boolean))for(const name of names){const file=path.join(folder,name);try{await access(file,platform==='win32'?fs.constants.F_OK:fs.constants.X_OK);return file;}catch{}}
 return null;
}
async function restartHermes(directory,{run=execute,find=findHermes,record=gatewayRecord,sleep=delay,now=Date.now,env=process.env,verifyMs=15000}={}){
 const manual=message=>({state:'manual',verified:false,message});
 if(!directory)return manual('Choose the Hermes configuration folder before restarting.');
 const previous=await record(directory);if(!previous)return {state:'not-running',verified:false,message:'No running gateway could be safely identified. New Hermes sessions use these settings; restart any existing terminal session manually.'};
 const executable=await find();if(!executable)return manual('Hermes CLI was not found. Restart Hermes manually, or add its executable to your PATH.');
 const scoped={...env,HERMES_HOME:directory,HERMES_CONFIG:path.join(directory,'config.yaml'),HERMES_ENV:path.join(directory,'.env'),NO_COLOR:'1'};delete scoped.HERMES_PROFILE;
 const options={env:scoped,windowsHide:true,timeout:8000,maxBuffer:128*1024};
 try{
  const help=await run(executable,['gateway','restart','--help'],options);
  if(!String(help.stdout).includes('--detach'))return manual('This Hermes version does not advertise a detached restart. Restart it manually or update Hermes.');
  await run(executable,['gateway','restart','--detach'],{...options,timeout:45000});
 }catch{return manual('Hermes could not restart automatically. It may have active work or need service access. Finish any active task, then retry Restart Hermes.');}
 const deadline=now()+verifyMs;
 do{const current=await record(directory);if(current&&current.pid!==previous.pid)return {state:'restarted',verified:true,message:'Hermes gateway restarted. Your local model connection is ready.'};await sleep(500);}while(now()<deadline);
 return {state:'pending',verified:false,message:'Restart requested. A replacement Hermes gateway has not been confirmed yet. Check Hermes or retry after it finishes restarting.'};
}
module.exports={restartHermes,gatewayRecord,findHermes};
