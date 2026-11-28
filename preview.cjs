const {spawn}=require('node:child_process');const os=require('node:os');const path=require('node:path');
const data=process.platform==='darwin'?path.join(os.homedir(),'Library','Application Support','PowerBrix Creative Demo'):path.join(process.env.APPDATA||os.homedir(),'PowerBrix Creative Demo');
const p=spawn(require('electron'),[__dirname],{stdio:'inherit',env:{...process.env,POWERBRIX_DEMO:'1',POWERBRIX_STUDIO_PREVIEW:'1',POWERBRIX_DATA_DIR:data}});p.on('exit',code=>process.exit(code||0));
