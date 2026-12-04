function windowState(win,platform=process.platform){return {platform,maximized:win.isMaximized(),fullscreen:win.isFullScreen(),focused:win.isFocused()};}
function controlWindow(win,action){if(action==='minimize')win.minimize();else if(action==='maximize'){if(win.isFullScreen())win.setFullScreen(false);else if(win.isMaximized())win.unmaximize();else win.maximize();}else if(action==='close')win.close();else throw Error('Unknown window control.');}
module.exports={windowState,controlWindow};
