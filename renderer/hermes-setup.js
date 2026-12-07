(function(scope){
 function configuration(info,model,reveal=false){
  const quote=value=>JSON.stringify(String(value));const key=reveal?info?.key||'YOUR_API_KEY':'PBX_'+ '*'.repeat(24);
  return ['providers:','  powerbrix-launcher:','    api: '+quote(info?.baseUrl||'http://127.0.0.1:38473/v1'),'    api_key: '+quote(key),'    transport: chat_completions','    default_model: '+quote(model?.id||'INSTALLED_MODEL_ID'),'    context_length: '+(model?.context_length||65536),'','model:','  provider: custom:powerbrix-launcher','  default: '+quote(model?.id||'INSTALLED_MODEL_ID'),'  context_length: '+(model?.context_length||65536),'  streaming: false'].join('\n');
 }
 const exported={configuration};if(typeof module!=='undefined'&&module.exports)module.exports=exported;else scope.PowerBrixHermes=exported;
})(typeof window==='undefined'?globalThis:window);
