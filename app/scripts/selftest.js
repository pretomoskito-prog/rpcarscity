// Verifica o que dá para checar sem Windows/Android/Mac: segurança do servidor de arquivos, pacote www e configs.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {resolve,mime}=require('../electron/util');const root=path.join(__dirname,'..');let ok=0,bad=0;
const T=(n,c)=>{c?ok++:bad++;console.log((c?'OK   ':'FALHA ')+n)};
const W=path.join(root,'www');
T('/ abre o jogo',resolve(W,'app://game/').endsWith('Arrancada_3D.html'));
T('subpasta carros/ resolve dentro de www',resolve(W,'app://game/carros/civic.js?v=2').startsWith(W));
const inside=r=>r===null||r===W||r.startsWith(W+path.sep);
T('nenhuma URL consegue sair da pasta www (../, %2e%2e, %5c, //)',['app://game/../package.json','app://game/%2e%2e/%2e%2e/etc/passwd','app://game/..%5c..%5cpackage.json','app://game//etc/passwd','app://game/a/../../x','app://game/%00'].every(u=>inside(resolve(W,u))));
T('tipos MIME',mime('a.js').startsWith('text/javascript')&&mime('a.glb')=='model/gltf-binary'&&mime('a.json')=='application/json');
T('www existe com o jogo',fs.existsSync(path.join(W,'Arrancada_3D.html')));
if(fs.existsSync(W)){const h=fs.readFileSync(path.join(W,'Arrancada_3D.html'),'utf8');
 T('HTML marcado como app (sem botão ATUALIZAR de navegador)',h.includes('rpcc-app'));
 T('three.js embutido (funciona sem internet, sem CDN)',fs.existsSync(path.join(W,'three.min.js'))&&!/https?:\/\/cdnjs/.test(h)&&/src="three\.min\.js"/.test(h));
 T('sem service worker duplicado no app',!fs.existsSync(path.join(W,'sw.js')));
 T('multiplayer.js e config.js presentes (servidor online)',fs.existsSync(path.join(W,'multiplayer.js'))&&fs.readFileSync(path.join(W,'config.js'),'utf8').includes('rpcarscity-server.onrender.com'));
 const cars=fs.readdirSync(path.join(W,'carros')).filter(f=>f.endsWith('.js'));T('14 pacotes de carros: '+cars.length,cars.length>=13)}
T('ícones Android (5 densidades) e iOS presentes',['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi'].every(d=>fs.existsSync(path.join(root,'resources','android-icons','mipmap-'+d,'ic_launcher.png')))&&fs.existsSync(path.join(root,'resources','ios-icons','AppIcon-512@2x.png'))&&fs.existsSync(path.join(root,'resources','icon.ico')));
for(const f of ['capacitor.config.json','package.json'])T(f+' é JSON válido',(()=>{try{JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));return true}catch(e){return false}})());
for(const f of ['electron/main.js','scripts/patch-android.js','scripts/patch-ios.js','scripts/prepare-www.js'])T(f+' sintaxe',cp.spawnSync(process.execPath,['--check',path.join(root,f)]).status===0);
console.log(ok+' OK, '+bad+' falhas');process.exit(bad?1:0);
