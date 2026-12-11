// Launcher do PC (Electron): abre o jogo publicado em janela propria. O botao ATUALIZAR do jogo atualiza por dentro dele.
const {app,BrowserWindow}=require('electron');
const URL_DO_JOGO='https://SEU-SITE/Arrancada_3D.html'; // <- troque pelo endereco onde voce publicou a pasta
app.whenReady().then(()=>{
 const w=new BrowserWindow({width:1280,height:720,backgroundColor:'#0b0f18',autoHideMenuBar:true,webPreferences:{contextIsolation:true}});
 w.loadURL(URL_DO_JOGO);
 w.webContents.on('before-input-event',(e,i)=>{if(i.key==='F11'&&i.type==='keyDown')w.setFullScreen(!w.isFullScreen())});
});
app.on('window-all-closed',()=>app.quit());
