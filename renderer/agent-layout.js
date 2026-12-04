(function(scope){
 function geometry(width,ratio=.5,railVisible=false,railWidth=242){
  width=Math.max(1,Number(width)||1);ratio=Number.isFinite(Number(ratio))?Math.max(.2,Math.min(.8,Number(ratio))):.5;
  const minBrowser=Math.min(260,width*.48),minChat=Math.min(280,width*.48),browserWidth=Math.max(minBrowser,Math.min(width-minChat,width*ratio));
  return {browserWidth,ratio:browserWidth/width,overlay:railVisible&&width-browserWidth-railWidth-1<280};
 }
 function overlaps(a,b){return Boolean(a&&b&&[a.left,a.right,a.top,a.bottom,b.left,b.right,b.top,b.bottom].every(Number.isFinite)&&a.right>a.left&&a.bottom>a.top&&b.right>b.left&&b.bottom>b.top&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top);}
 const api={geometry,overlaps};if(typeof module!=='undefined'&&module.exports)module.exports=api;else scope.PowerBrixAgentLayout=api;
})(globalThis);
