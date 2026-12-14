// Copia o jogo (pasta jogo/) para app/src/main/assets/www e aplica 2 ajustes na CÓPIA:
// three.js embutido (funciona sem internet) e botão ATUALIZAÇÃO do menu ligado ao verificador de APK novo (app-update.js).
// Uso: node scripts/prepare-assets.js [pasta-do-jogo]     (padrão: ../jogo)
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const src=[process.argv[2],path.join(root,'..','jogo'),path.join(root,'game')].filter(Boolean).find(d=>fs.existsSync(path.join(d,'Arrancada_3D.html')));
if(!src){console.error('ERRO: não achei Arrancada_3D.html. Use: node scripts/prepare-assets.js ../jogo');process.exit(1)}
const dst=path.join(root,'app','src','main','assets','www');
fs.rmSync(dst,{recursive:true,force:true});
fs.cpSync(src,dst,{recursive:true,filter:s=>!/^(sw\.js|publicar\.py|LEIA-ME.*|launcher_pc)$/i.test(path.basename(s))});
const f=path.join(dst,'Arrancada_3D.html');let h=fs.readFileSync(f,'utf8');
const CDN='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
fs.copyFileSync(path.join(root,'vendor','three.min.js'),path.join(dst,'three.min.js'));
if(!h.includes(CDN)&&!h.includes('src="three.min.js"')){console.error('ERRO: referência ao three.js não encontrada no HTML');process.exit(1)}
h=h.split(CDN).join('three.min.js');
if(!h.includes('rpcc-app')){if(!/<\/head>/i.test(h)){console.error('ERRO: HTML sem </head>');process.exit(1)}
 h=h.replace(/<\/head>/i,'<script>document.documentElement.classList.add("rpcc-app");window.RPCC_APP=true;</script><script src="app-update.js"></script></head>')}
fs.copyFileSync(path.join(__dirname,'app-update.js'),path.join(dst,'app-update.js'));
fs.writeFileSync(f,h);
let n=0,sz=0;(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else{n++;sz+=fs.statSync(p).size}}})(dst);
console.log('assets/www pronto: '+n+' arquivos, '+(sz/1048576).toFixed(1)+' MB (origem: '+src+')');
