// OpenAI-compatible text/tool request validation. Tools are executed by the client.
const fail=message=>{const error=Error(message);error.status=400;throw error;};
const name=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(value);
function validateRequest(body){
 if(!body||typeof body!=='object'||typeof body.model!=='string'||!body.model||body.model.length>120)fail('Choose an installed model ID.');
 if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>256)fail('Provide between 1 and 256 text messages.');
 const pending=new Set();
 const messages=body.messages.map((m,index)=>{
  if(!m||!['system','user','assistant','tool'].includes(m.role)||m.role==='system'&&index!==0)fail('Use system, user, assistant or tool messages. A system message belongs at the beginning.');
  let content=m.content;
  if(Array.isArray(content)&&content.every(p=>p?.type==='text'&&typeof p.text==='string'))content=content.map(p=>p.text).join('\n');
  if(content===null&&m.role==='assistant'&&m.tool_calls?.length)content='';
  if(typeof content!=='string'||content.length>250000||!content.trim()&&!m.tool_calls?.length&&m.role!=='tool')fail('Messages must contain text or assistant tool calls. Image inputs are not supported by this endpoint.');
  const out={role:m.role,content};
  if(m.role==='tool'){
   if(typeof m.tool_call_id!=='string'||!pending.delete(m.tool_call_id))fail('Tool results must match an outstanding assistant tool call.');
   out.tool_call_id=m.tool_call_id;
  }else if(pending.size)fail('Provide results for all outstanding tool calls before the next message.');
  if(m.tool_calls!==undefined){
   if(m.role!=='assistant'||!Array.isArray(m.tool_calls)||!m.tool_calls.length||m.tool_calls.length>64)fail('Invalid assistant tool calls.');
   out.tool_calls=m.tool_calls.map(t=>{
    if(t?.type!=='function'||typeof t.id!=='string'||!t.id||t.id.length>200||pending.has(t.id)||!name(t.function?.name)||typeof t.function.arguments!=='string'||t.function.arguments.length>100000)fail('Invalid function tool call.');
    pending.add(t.id);return {id:t.id,type:'function',function:{name:t.function.name,arguments:t.function.arguments}};
   });
  }
  if(m.role==='assistant'&&typeof m.reasoning_content==='string'&&m.reasoning_content.length<=250000)out.reasoning_content=m.reasoning_content;
  return out;
 });
 if(pending.size||!['user','tool'].includes(messages.at(-1).role))fail('End the request with a user message or completed tool results.');
 if(body.stream!==undefined&&typeof body.stream!=='boolean')fail('stream must be true or false.');
 const options={};const max=body.max_tokens??body.max_completion_tokens;
 if(max!==undefined){if(!Number.isInteger(max)||max<1||max>65536)fail('max_tokens must be between 1 and 65536; the engine caps output to its available context.');options.max_tokens=max;}
 for(const [key,min,max] of [['temperature',0,2],['top_p',0,1]])if(body[key]!==undefined){if(!Number.isFinite(body[key])||body[key]<min||body[key]>max||key==='top_p'&&body[key]===0)fail('Invalid '+key+'.');options[key]=body[key];}
 if(body.tools!==undefined){
  if(!Array.isArray(body.tools)||body.tools.length>128)fail('Provide up to 128 function tools.');const names=new Set();
  options.tools=body.tools.map(t=>{if(t?.type!=='function'||!name(t.function?.name)||names.has(t.function.name)||t.function.description!==undefined&&typeof t.function.description!=='string'||t.function.parameters!==undefined&&(!t.function.parameters||typeof t.function.parameters!=='object'||Array.isArray(t.function.parameters)))fail('Invalid function tool definition.');names.add(t.function.name);return {type:'function',function:{name:t.function.name,...(t.function.description!==undefined?{description:t.function.description}:{}),parameters:t.function.parameters||{type:'object',properties:{}},...(typeof t.function.strict==='boolean'?{strict:t.function.strict}:{})}};});
 }
 if(body.tool_choice!==undefined){const choice=body.tool_choice;if(!['auto','none','required'].includes(choice)&&!(choice?.type==='function'&&options.tools?.some(t=>t.function.name===choice.function?.name)))fail('Invalid tool_choice.');if(choice!=='none'&&!options.tools?.length)fail('tool_choice requires function tools.');options.tool_choice=choice;}
 if(body.parallel_tool_calls!==undefined){if(typeof body.parallel_tool_calls!=='boolean')fail('parallel_tool_calls must be boolean.');options.parallel_tool_calls=body.parallel_tool_calls;}
 return {model:body.model,messages,stream:body.stream===true,options};
}
module.exports={validateRequest};
