const fs=require('node:fs/promises');
const API_CONTEXT=65536,HERMES_MIN_CONTEXT=64000,DEFAULT_CONTEXT=8192,cache=new Map();
// Read GGUF metadata only. Never map or read model tensor data to determine context.
async function nativeContext(filename){
 let stat;try{stat=await fs.stat(filename);}catch{return null;}const key=stat.size+':'+stat.mtimeMs;const cached=cache.get(filename);if(cached?.key===key)return cached.value;
 const file=await fs.open(filename,'r');let pos=0,buffer=Buffer.alloc(0),start=-1;
 async function bytes(n){if(n>1048576||pos+n>stat.size||pos+n>64*1024**2)throw Error('Invalid or oversized GGUF metadata.');if(pos<start||pos+n>start+buffer.length){buffer=Buffer.alloc(Math.max(65536,n));const read=await file.read(buffer,0,buffer.length,pos);buffer=buffer.subarray(0,read.bytesRead);start=pos;}const out=buffer.subarray(pos-start,pos-start+n);if(out.length!==n)throw Error('Truncated GGUF metadata.');pos+=n;return out;}
 const u32=async()=> (await bytes(4)).readUInt32LE();const u64=async()=>{const n=Number((await bytes(8)).readBigUInt64LE());if(!Number.isSafeInteger(n))throw Error('Invalid GGUF length.');return n;};
 const string=async()=>{const n=await u64();return (await bytes(n)).toString('utf8');};
 const widths={0:1,1:1,2:2,3:2,4:4,5:4,6:4,7:1,10:8,11:8,12:8};
 async function skip(type,depth=0){if(depth>2)throw Error('Invalid GGUF array.');if(widths[type])pos+=widths[type];else if(type===8){const n=await u64();pos+=n;}else if(type===9){const element=await u32(),n=await u64();if(n>4000000)throw Error('Oversized GGUF array.');if(widths[element])pos+=widths[element]*n;else for(let i=0;i<n;i++)await skip(element,depth+1);}else throw Error('Unknown GGUF metadata type.');}
 let value=null;
 try{if((await bytes(4)).toString()!=='GGUF')throw Error('Not GGUF.');const version=await u32();if(version<2||version>3)throw Error('Unsupported GGUF version.');await u64();const count=await u64();if(count>100000)throw Error('Invalid GGUF metadata count.');let architecture='',candidates={};
 for(let i=0;i<count;i++){const name=await string(),type=await u32();if(name==='general.architecture'&&type===8){architecture=await string();if(candidates[architecture+'.context_length']){value=candidates[architecture+'.context_length'];break;}continue;}if(name.endsWith('.context_length')&&[4,5,10,11].includes(type)){const n=type===4?await u32():type===5?(await bytes(4)).readInt32LE():type===10?await u64():Number((await bytes(8)).readBigInt64LE());candidates[name]=n;if(name===architecture+'.context_length'){value=n;break;}continue;}await skip(type);}
 if(!Number.isInteger(value)||value<512||value>16777216)value=null;
 }catch{value=null;}finally{await file.close();}
 cache.set(filename,{key,value});return value;
}
async function apiContextFor(filename){const trained=await nativeContext(filename);return trained?Math.min(API_CONTEXT,trained):DEFAULT_CONTEXT;}
async function attachApiContexts(rows,catalog,checkpoint){await Promise.all(rows.filter(row=>row.local).map(async row=>{const source=catalog.find(model=>model.id===row.id);if(source?.files?.[0])row.context_length=await apiContextFor(checkpoint(source,source.files[0]));}));return rows;}
module.exports={attachApiContexts,nativeContext,apiContextFor,API_CONTEXT,HERMES_MIN_CONTEXT,DEFAULT_CONTEXT};
