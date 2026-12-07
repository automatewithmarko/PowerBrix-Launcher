const test=require('node:test'),assert=require('node:assert/strict');const {restartHermes,gatewayRecord}=require('../hermes-restart.cjs');
test('automatic restart is profile-scoped, detached and verified by a replacement gateway',async()=>{
 const calls=[];let probe=0;const result=await restartHermes('/tmp/hermes',{find:async()=>'/home/user/.local/bin/hermes',record:async()=>({pid:++probe===1?100:101}),run:async(exe,args,options)=>{calls.push({exe,args,options});return {stdout:'--detach'};},env:{PATH:'/bin',HERMES_PROFILE:'other'},sleep:async()=>{}});
 assert.equal(result.verified,true);assert.deepEqual(calls[1].args,['gateway','restart','--detach']);assert.equal(calls[1].options.env.HERMES_HOME,'/tmp/hermes');assert.equal(calls[1].options.env.HERMES_PROFILE,undefined);assert.ok(!calls.some(x=>x.args.includes('--force')));
});
test('no active gateway, missing CLI and busy restarts give truthful fallbacks',async()=>{
 let called=false;const absent=await restartHermes('/tmp/hermes',{record:async()=>null,run:async()=>{called=true;}});assert.equal(absent.state,'not-running');assert.equal(called,false);
 const missing=await restartHermes('/tmp/hermes',{record:async()=>({pid:100}),find:async()=>null});assert.equal(missing.state,'manual');
 const busy=await restartHermes('/tmp/hermes',{record:async()=>({pid:100}),find:async()=>'/hermes',run:async(_exe,args)=>{if(args.includes('--help'))return {stdout:'--detach'};throw Error('active sessions');}});assert.equal(busy.state,'manual');assert.equal(busy.verified,false);
 const old=await restartHermes('/tmp/hermes',{record:async()=>({pid:100}),find:async()=>'/hermes',run:async()=>({stdout:'No detach flag'})});assert.equal(old.state,'manual');
});
test('exit zero alone cannot be reported as a verified restart',async()=>{
 let tick=0;const result=await restartHermes('/tmp/hermes',{record:async()=>({pid:100}),find:async()=>'/hermes',run:async()=>({stdout:'--detach'}),now:()=>tick++,verifyMs:1,sleep:async()=>{}});assert.equal(result.state,'pending');assert.equal(result.verified,false);
});
test('gateway detection rejects stale, foreign and dead markers',async()=>{
 const now=Date.now(),base={pid:100,gateway_state:'running',updated_at:new Date(now).toISOString(),hermes_home:'/tmp/hermes'};
 const probe=record=>gatewayRecord('/tmp/hermes',{readFile:async()=>JSON.stringify(record),now:()=>now,isAlive:()=>true});assert.equal((await probe(base)).pid,100);assert.equal(await probe({...base,hermes_home:'/tmp/other'}),null);assert.equal(await probe({...base,updated_at:'2000-01-01'}),null);assert.equal(await gatewayRecord('/tmp/hermes',{readFile:async()=>JSON.stringify(base),now:()=>now,isAlive:()=>false}),null);
});
