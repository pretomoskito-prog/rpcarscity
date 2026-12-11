// Arrancada 3D - RPcarsCity: aplicativo Windows (Electron). O jogo vai DENTRO do instalador (pasta www/):
// abre sem navegador, sem precisar de internet para jogar no modo local; internet só para o modo ONLINE.
const {app,BrowserWindow,Menu,protocol,shell,session,powerSaveBlocker}=require('electron');
const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const {resolve,mime}=require('./util');
const ROOT=path.join(__dirname,'..','www');
// origem fixa app://game  => localStorage (contas locais, dinheiro, garagem) NÃO se perde entre aberturas
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true,codeCache:true}}]);
if(!app.requestSingleInstanceLock()){app.quit()}
let win;
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
// desempenho: usa a GPU dedicada e não limita FPS
app.commandLine.appendSwitch('ignore-gpu-blocklist');app.commandLine.appendSwitch('enable-gpu-rasterization');app.commandLine.appendSwitch('disable-frame-rate-limit');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(()=>{
  protocol.handle('app',async req=>{
    const f=resolve(ROOT,req.url);
    if(!f||!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('Não encontrado',{status:404});
    const buf=await fs.promises.readFile(f);
    return new Response(buf,{status:200,headers:{'content-type':mime(f),'cache-control':'no-cache','access-control-allow-origin':'*'}})});
  session.defaultSession.setPermissionRequestHandler((wc,perm,cb)=>cb(['fullscreen','pointerLock','media','clipboard-sanitized-write'].includes(perm)));
  Menu.setApplicationMenu(null);
  powerSaveBlocker.start('prevent-display-sleep');
  win=new BrowserWindow({width:1280,height:720,minWidth:800,minHeight:480,fullscreen:false,backgroundColor:'#07060c',autoHideMenuBar:true,show:false,
    title:'Arrancada 3D - RPcarsCity',icon:path.join(__dirname,'..','resources','icon.ico'),
    webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false,autoplayPolicy:'no-user-gesture-required'}});
  win.once('ready-to-show',()=>{win.show();win.maximize()});
  win.loadURL('app://game/Arrancada_3D.html');
  win.webContents.on('did-fail-load',(e,c,d,u,main)=>{if(main)win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<body style="background:#07060c;color:#fff;font:20px Segoe UI;text-align:center;padding-top:20vh">Não foi possível abrir o jogo.<br><small>'+d+'</small></body>'))});
  win.webContents.on('before-input-event',(e,i)=>{if(i.type!=='keyDown')return;
    if(i.key==='F11'){win.setFullScreen(!win.isFullScreen());e.preventDefault()}});
  // links externos abrem no navegador do sistema, nunca dentro do jogo
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))shell.openExternal(url);return{action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith('app://')){e.preventDefault();if(/^https?:/.test(url))shell.openExternal(url)}});
});
app.on('window-all-closed',()=>app.quit());
