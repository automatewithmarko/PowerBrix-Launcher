import {execFileSync} from 'node:child_process';
import {copyFile, mkdir, mkdtemp, readFile, rename, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {packager} from '@electron/packager';
import {extractFile} from '@electron/asar';
import {packageWhisper} from './whisper.mjs';
import {macSigningConfiguration, notarizeDiskImage} from './mac-signing.mjs';
import {ignoreApplicationPath, assertSafeDistributionTree} from './distribution-safety.mjs';
import {packageStore,storeManifest,storeIdentity} from './store.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const product = 'PowerBrix Launcher';
const target = process.argv[2];
const platform = target === 'store' ? 'win' : target;
const output = path.join(root, 'build');
const icon = path.join(root, 'assets', platform === 'mac' ? 'icon.icns' : 'icon.ico');
const macSigning = platform === 'mac' ? macSigningConfiguration() : null;

if (!['mac', 'win'].includes(platform)) throw new Error('Choose mac or win.');
if (target === 'store') {
  if(process.platform !== 'win32')throw Error('Store packaging requires Windows.');
  storeManifest(storeIdentity(),JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version);
}
if (platform === 'mac' && process.platform !== 'darwin') {
  throw new Error('A macOS host is required to make a DMG.');
}

function run(executable, args) {
  execFileSync(executable, args, {stdio: 'inherit'});
}

const stage = await mkdtemp(path.join(tmpdir(), 'powerbrix-launcher-'));
try {
  await mkdir(output, {recursive: true});
  const whisper = await packageWhisper(stage,platform);
  const [appDir] = await packager({
    extraResource: [whisper],
    dir: root,
    name: product,
    platform: platform === 'mac' ? 'darwin' : 'win32',
    arch: platform === 'mac' ? 'arm64' : 'x64',
    out: stage,
    prune: true,
    asar: {unpack: 'creative-worker.py'},
    icon,
    ignore: ignoreApplicationPath,
    afterPrune: [async ({buildPath}) => {await assertSafeDistributionTree(buildPath);}],
    ...(platform === 'mac' ? {
      appBundleId: 'ai.powerbrix.infer',
      extendInfo: {NSMicrophoneUsageDescription: 'PowerBrix turns your voice into a chat prompt on this device.'},
      ...(macSigning ? {osxSign: macSigning.osxSign, osxNotarize: macSigning.osxNotarize} : {}),
    } : {
      win32metadata: {
        CompanyName: 'PowerBrix',
        FileDescription: product,
        ProductName: product,
        OriginalFilename: product + '.exe',
      },
    }),
  });

  const resources=platform==='mac'?path.join(appDir,product+'.app','Contents','Resources'):path.join(appDir,'resources');
  for(const file of ['creative.cjs','creative-runtime.cjs','creative-catalog.json','renderer/studio.js','renderer/studio.css','renderer/creative-examples.js']){if(!extractFile(path.join(resources,'app.asar'),file).length)throw Error('Missing packaged creative runtime file: '+file);}
  if(!(await readFile(path.join(resources,'app.asar.unpacked','creative-worker.py'))).length)throw Error('The Python worker must be available outside ASAR.');

  if (platform === 'mac') {
    const bundle = path.join(appDir, product + '.app');
    const dmgName = 'PowerBrix-Launcher-macOS-arm64.dmg';
    const diskImage = path.join(stage, dmgName);
    if (!macSigning) {
      run('xattr', ['-cr', bundle]);
      run('codesign', ['--force', '--deep', '--sign', '-', bundle]);
    }
    run('codesign', ['--verify', '--deep', '--strict', bundle]);
    if (macSigning) {
      run('xcrun', ['stapler', 'validate', bundle]);
      run('spctl', ['--assess', '--type', 'execute', '--verbose=2', bundle]);
    }
    run('dmgbuild', ['-s', path.join(root, 'packaging', 'dmg-settings.py'),
      '-D', 'app=' + bundle,
      '-D', 'background=' + path.join(root, 'packaging', 'dmg-background.tiff'),
      '-D', 'icon=' + icon, product, diskImage]);
    if (macSigning) notarizeDiskImage(diskImage, macSigning, (executable,args) =>
      execFileSync(executable,args,{encoding:'utf8',stdio:['ignore','pipe','inherit']}));
    await copyFile(diskImage, path.join(output, dmgName));
  } else if (target === 'store') {
    await packageStore(appDir,stage,output,root);
  } else {
    const option = process.platform === 'win32' ? '/' : '-';
    const installerName = 'PowerBrix-Launcher-Windows-x64-Setup.exe';
    const installerStage = await mkdtemp(path.join(output, '.setup-'));
    const stagedInstaller = path.join(installerStage, installerName);
    try {
      run('makensis', [
        option + 'WX',
        option + 'DAPP_DIR=' + appDir,
        option + 'DAPP_ICON=' + icon,
        option + 'DOUTPUT=' + stagedInstaller,
        path.join(root, 'packaging', 'windows.nsi'),
      ]);
      await rename(stagedInstaller, path.join(output, installerName));
    } finally {
      await rm(installerStage, {recursive: true, force: true});
    }
  }
} finally {
  await rm(stage, {recursive: true, force: true});
}
