// Arrancada 3D - RPcarsCity: aplicativo Windows (Electron).
// Abre o jogo publicado em janela própria. F11 alterna tela cheia. O botão ATUALIZAR do jogo funciona aqui dentro.
const {app,BrowserWindow,Menu,shell}=require('electron');
const path=require('path'),fs=require('fs');
let URL_JOGO='https://SEU-SITE/jogo/Arrancada_3D.html';
try{URL_JOGO=JSON.parse(fs.readFileSync(path.join(__dirname,'config.json'),'utf8')).url||URL_JOGO}catch(e){}
if(process.env.ARRANCADA_URL)URL_JOGO=process.env.ARRANCADA_URL;
const lock=app.requestSingleInstanceLock();
if(!lock)app.quit();
let win;
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{
  Menu.setApplicationMenu(null);
  win=new BrowserWindow({width:1280,height:720,minWidth:800,minHeight:480,backgroundColor:'#07060c',autoHideMenuBar:true,
    title:'Arrancada 3D - RPcarsCity',icon:path.join(__dirname,'icon.ico'),webPreferences:{contextIsolation:true,backgroundThrottling:false}});
  win.loadURL(URL_JOGO).catch(()=>{});
  win.webContents.on('did-fail-load',(e,c,d,u,main)=>{if(main)win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent('<body style="background:#07060c;color:#fff;font:20px Segoe UI;text-align:center;padding-top:20vh"><h2>Sem conexão</h2><p>Conecte-se à internet na primeira abertura.<br>Depois o jogo funciona offline.</p><button onclick="location.href=\''+URL_JOGO+'\'" style="font:18px Segoe UI;padding:10px 24px">Tentar de novo</button>'))});
  win.webContents.on('before-input-event',(e,i)=>{if(i.type!=='keyDown')return;
    if(i.key==='F11'){win.setFullScreen(!win.isFullScreen());e.preventDefault()}
    if(i.key==='Escape'&&win.isFullScreen()&&false)win.setFullScreen(false)});
  win.webContents.setWindowOpenHandler(({url})=>{shell.openExternal(url);return{action:'deny'}});
});
app.on('window-all-closed',()=>app.quit());
