const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const path=require('node:path');const os=require('node:os');
const {CreativeStudio,validateGeneration}=require('../creative.cjs');const catalog=require('../creative-catalog.json');
test('references are accepted only by capable models and cannot escape private storage',async()=>{
 const id='4df622b1-dcbf-45c0-b61f-58fc17ebf835';
 assert.equal(validateGeneration({prompt:'Paint this',referenceId:id,strength:.5},catalog[0]).referenceId,id);
 const second='71f82d4e-1190-4380-b6fe-a908886ed327',ltx=catalog.find(m=>m.id==='ltx-distilled');
 assert.deepEqual(validateGeneration({prompt:'Animate',referenceIds:[id,second]},ltx).referenceIds,[id,second]);
 assert.throws(()=>validateGeneration({prompt:'Paint',referenceIds:[id,second]},catalog[0]),/supports 1/);
 assert.throws(()=>validateGeneration({prompt:'Animate',referenceIds:[id,id]},ltx),/different/);
 assert.throws(()=>validateGeneration({prompt:'Animate',referenceIds:[id,second,'20a82d4e-1190-4380-b6fe-a908886ed327']},ltx),/supports 2/);
 assert.throws(()=>validateGeneration({prompt:'Animate this',referenceId:id},catalog.find(m=>m.id==='zeroscope')),/support/);
 assert.throws(()=>validateGeneration({prompt:'Paint this',referenceId:'../../settings'},catalog[0]),/reference/);
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'pbx-reference-'));try{
 const studio=await new CreativeStudio(root,()=>{}).init();
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','base64');
 const ref=await studio.importReference(png,'Reference.png');
 const restarted=await new CreativeStudio(root,()=>{}).init();assert.deepEqual(await fs.readFile(await restarted.referencePath(ref.id)),png);
 assert.match(await restarted.asset(ref.url),/creative\/references\//);
 await assert.rejects(()=>restarted.asset('pbx-media://reference/not-a-reference.png'));
 await assert.rejects(()=>restarted.referencePath('../settings'));
 await assert.rejects(()=>studio.importReference(Buffer.from('text'),'bad.png'));
 studio.installed=async()=>true;let submitted;studio.run=async(exe,args,job)=>{submitted=job;await fs.writeFile(job.output,'generated-image');};
 await studio.generate({modelId:'tiny-sd',prompt:'Paint this',referenceId:ref.id,strength:.4,seed:2});
 assert.equal(submitted.referencePath,await studio.referencePath(ref.id));assert.equal(submitted.referenceMode,'image-to-image');assert.equal(submitted.strength,.4);
 assert.equal(studio.history[0].referenceId,ref.id);
 const next=await studio.importReference(png,'Last frame.png');
 await studio.generate({modelId:ltx.id,prompt:'Move between the keyframes',referenceIds:[ref.id,next.id],seed:2});
 assert.deepEqual(submitted.referencePaths,[await studio.referencePath(ref.id),await studio.referencePath(next.id)]);
 assert.deepEqual(studio.history[0].referenceIds,[ref.id,next.id]);assert.equal(submitted.referenceMode,'image-to-video');
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('creative requests are bounded and video drafts lower the memory footprint',()=>{
 assert.throws(()=>validateGeneration({prompt:''},catalog[0]),/prompt/);
 const video=catalog.find(m=>m.id==='zeroscope');
 const draft=validateGeneration({prompt:'Ocean',size:512,steps:6,seed:2},video);
 assert.equal(draft.width,320);assert.equal(draft.height,192);assert.equal(draft.frames,8);assert.equal(draft.seed,2);
 const detail=validateGeneration({prompt:'Ocean',size:1024},video);assert.equal(detail.width,768);assert.equal(detail.frames,16);
 const image=validateGeneration({prompt:'  A mountain  ',size:512,ratio:'portrait'},catalog[0]);assert.equal(image.prompt,'A mountain');assert.ok(image.height>image.width);assert.equal(image.height%32,0);
});
test('creative catalog is pinned, has real install files and includes low-memory image models',()=>{
 assert.ok(catalog.length>=16);assert.ok(catalog.some(m=>m.kind==='image'&&m.minRamGiB<=4));assert.ok(catalog.some(m=>m.kind==='video'));
 for(const m of catalog){assert.match(m.revision,/^[0-9a-f]{40}$/);assert.ok(m.files.includes('model_index.json'));assert.ok(m.files.some(f=>/\.(safetensors|bin)$/.test(f)));assert.ok(m.bytes>0);assert.ok(!m.files.some(f=>f.includes('..')));}
});
test('gallery and installed markers persist separately from model uninstall, output URLs cannot escape storage',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'pbx-creative-test-'));try{
 const studio=await new CreativeStudio(root,()=>{}).init(),model=catalog[0];
 await fs.mkdir(studio.modelDir(model),{recursive:true});await fs.writeFile(path.join(studio.modelDir(model),'.powerbrix-installed'),model.revision);for(const f of model.files){await fs.mkdir(path.dirname(path.join(studio.modelDir(model),f)),{recursive:true});await fs.writeFile(path.join(studio.modelDir(model),f),'test');}
 const h=[{id:'example',prompt:'Keep me',filename:'4df622b1-dcbf-45c0-b61f-58fc17ebf835.png'}];await fs.writeFile(path.join(studio.root,'history.json'),JSON.stringify(h));
 const restarted=await new CreativeStudio(root,()=>{}).init();assert.equal((await restarted.state()).models[0].local,true);assert.deepEqual(restarted.history,h);
 await restarted.uninstall(model.id);assert.equal(await restarted.installed(model),false);assert.deepEqual(restarted.history,h);
 await assert.rejects(()=>restarted.asset('pbx-media://output/../../settings.json'));
 assert.match(await restarted.asset('pbx-media://output/4df622b1-dcbf-45c0-b61f-58fc17ebf835.png'),/creative\/outputs\//);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('deleting a generated output is recoverable and survives a studio restart',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'pbx-output-trash-'));try{
 const studio=await new CreativeStudio(root,()=>{}).init();const id='4df622b1-dcbf-45c0-b61f-58fc17ebf835';const item={id,filename:id+'.png',prompt:'A mountain',kind:'image',model:'Tiny SD'};
 studio.history=[item];await fs.writeFile(studio.outputPath(item),'image-data');await studio.saveHistory();
 await studio.deleteOutput(id);assert.equal(studio.history.length,0);await assert.rejects(()=>fs.access(studio.outputPath(item)));
 const restarted=await new CreativeStudio(root,()=>{}).init();assert.equal(restarted.history.length,0);await restarted.restoreOutput(id);assert.deepEqual(restarted.history,[item]);assert.equal(await fs.readFile(restarted.outputPath(item),'utf8'),'image-data');
 await assert.rejects(()=>restarted.restoreOutput('../settings'));
 restarted.job={action:'generate'};await assert.rejects(()=>restarted.deleteOutput(id),/generation/);assert.equal(restarted.history.length,1);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
