'use strict';
const {app, BrowserWindow, protocol, session, shell, net, Menu} = require('electron');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const catalog = require('./catalog.json');
const sources = new Set(catalog.links);
const base = 'quisqueya://game/';
const files = new Map(catalog.files.map(file => [
  new URL(file,base).href, pathToFileURL(join(__dirname,'dist',file)).href
]));

app.setName('Quisqueya');
protocol.registerSchemesAsPrivileged([{scheme:'quisqueya',privileges:{
  standard:true, secure:true, supportFetchAPI:true, stream:true
}}]);
const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "+
  "font-src 'self' data:; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'";
app.whenReady().then(async()=>{
  Menu.setApplicationMenu(null);
  const ses=session.defaultSession;
  const permitted=(wc,permission)=>permission==='fullscreen' && wc?.getURL()===base+'index.html';
  ses.setPermissionRequestHandler((wc,name,answer)=>answer(permitted(wc,name)));
  ses.setPermissionCheckHandler(permitted);
  ses.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},
    (_details,answer)=>answer({cancel:true}));
  ses.on('will-download',event=>event.preventDefault());
  protocol.handle('quisqueya',async request=>{
    const file=files.get(request.url);
    if(!file || request.method!=='GET')return new Response(null,{status:404});
    const range=request.headers.get('range');
    const result=await net.fetch(file,{headers:range?{Range:range}:{}});
    if(request.url!==base+'index.html')return result;
    const headers=new Headers(result.headers);
    headers.set('Content-Security-Policy',policy);
    return new Response(result.body,{status:result.status,headers});
  });

  const win=new BrowserWindow({
    width:1120,height:700,minWidth:640,minHeight:420,backgroundColor:'#14091a',
    webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,
      webSecurity:true,webviewTag:false,allowRunningInsecureContent:false}
  });
  win.webContents.on('will-navigate',event=>event.preventDefault());
  win.webContents.setWindowOpenHandler(({url})=>{
    if(sources.has(url))shell.openExternal(url).catch(()=>{});
    return {action:'deny'};
  });
  await win.loadURL(base+'index.html');
}).catch(err=>{console.error(err);app.exit(1);});
app.on('window-all-closed',()=>app.quit());
