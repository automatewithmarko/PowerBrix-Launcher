const fs=require('node:fs/promises');
const path=require('node:path');
const {downloadFile}=require('./downloads.cjs');
const version='0.13.10';
const distributions={
 'darwin-arm64':{name:'uv-aarch64-apple-darwin.tar.gz',bytes:14700626,sha256:'e419bf07533bdbf48795fc793601c834dd79db57a8c49ce8e25cfe3a8639958d'},
 'win32-x64':{name:'uv-x86_64-pc-windows-msvc.zip',bytes:15641577,sha256:'297b3881fe1adfb922becc2c1613202abb41dc83ea5ff43d472aa087ca1f8683'},
};
async function createCreativeRuntime(studio){
 if(await fs.access(studio.python).then(()=>true,()=>false))return;
 const distribution=distributions[process.platform+'-'+process.arch];if(!distribution)throw Error('Creative Studio supports Apple Silicon macOS and Windows x64.');
 const tools=path.join(studio.root,'tools','uv-'+version),archive=path.join(tools,distribution.name);
 await fs.mkdir(tools,{recursive:true});
 studio.update({message:'Preparing a private Python runtime. No system Python installation is required.'});
 await downloadFile('https://github.com/astral-sh/uv/releases/download/'+version+'/'+distribution.name,archive,distribution,studio.abort?.signal);
 if(process.platform==='win32')await studio.run('powershell.exe',['-NoProfile','-NonInteractive','-Command','$ErrorActionPreference = "Stop"; Expand-Archive -LiteralPath $env:PBX_ARCHIVE -DestinationPath $env:PBX_STAGING -Force'],null,{PBX_ARCHIVE:archive,PBX_STAGING:tools});
 else await studio.run('/usr/bin/tar',['-xzf',archive,'-C',tools]);
 const uv=path.join(tools,process.platform==='win32'?'uv.exe':'uv-aarch64-apple-darwin/uv');
 if(process.platform!=='win32')await fs.chmod(uv,0o700);
 await studio.run(uv,['--no-config','venv','--python','3.11','--managed-python','--seed',path.join(studio.root,'runtime')],null,{UV_PYTHON_INSTALL_DIR:path.join(studio.root,'python'),UV_CACHE_DIR:path.join(studio.root,'runtime-cache')});
}
module.exports={createCreativeRuntime,distributions};
