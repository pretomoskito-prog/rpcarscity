// Copia o jogo (pasta jogo/) para app/src/main/assets/www e aplica 2 ajustes na CÓPIA:
// three.js embutido (funciona sem internet) e botão ATUALIZAÇÃO do menu ligado ao verificador de APK novo (app-update.js).
// Uso: node scripts/prepare-assets.js [pasta-do-jogo]     (padrão: ../jogo)
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const crypto=require('crypto');
const verOf=d=>{try{const m=fs.readFileSync(path.join(d,'Arrancada_3D.html'),'utf8').match(/APP_VER\s*=\s*["']([0-9.]+)["']/);return m?m[1]:null}catch(e){return null}};
const vcmp=(a,b)=>{a=String(a||'0').split('.').map(Number);b=String(b||'0').split('.').map(Number);for(let i=0;i<4;i++){const x=a[i]||0,y=b[i]||0;if(x!==y)return x-y}return 0};
const cands=[...new Set([process.argv[2],path.join(root,'..','jogo'),path.join(root,'..'),path.join(root,'game')].filter(Boolean).map(d=>path.resolve(d)))].filter(d=>fs.existsSync(path.join(d,'Arrancada_3D.html')));
if(!cands.length){console.error('ERRO: não achei Arrancada_3D.html. Use: node scripts/prepare-assets.js ../jogo');process.exit(1)}
// Se existirem várias cópias do jogo (ex.: raiz E jogo/) com versões diferentes, usa a MAIS NOVA e avisa — antes pegava sempre jogo/, mesmo velha.
cands.sort((a,b)=>vcmp(verOf(b),verOf(a)));
const src=cands[0];
if(cands.length>1&&cands.some(d=>verOf(d)!==verOf(src)))console.warn('::warning title=Duas copias do jogo com versoes diferentes::'+cands.map(d=>d+' = '+verOf(d)).join(' | ')+' — usei a mais nova ('+src+'). Apague ou atualize a copia velha.');
// ---------- conferência de versão (causa do aviso "Nova versão" repetido: APK montado com jogo desatualizado) ----------
const APPV=verOf(src);
if(!APPV){console.error('ERRO: não achei APP_VER no Arrancada_3D.html');process.exit(1)}
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const rd=f=>{try{return JSON.parse(fs.readFileSync(path.join(src,f),'utf8'))}catch(e){return null}};
const VJ=rd('version.json'),AJ=rd('apk.json');let bad=[];
if(VJ){
 if(VJ.version&&VJ.version!==APPV)bad.push('version.json diz '+VJ.version+' mas o Arrancada_3D.html é '+APPV+' (arquivos de versões diferentes misturados)');
 for(const f of (VJ.files||[])){const fp=path.join(src,f.p);
  if(!fs.existsSync(fp)){if(/^(Arrancada_3D\.html|atualizacoes\.js|multiplayer\.js|config\.js)$/.test(f.p))bad.push('faltando: '+f.p);else console.warn('::warning::arquivo listado no version.json não está na pasta do jogo: '+f.p);continue}
  if(f.h&&sha(fp)!==f.h){if(/^(Arrancada_3D\.html|atualizacoes\.js|multiplayer\.js|config\.js)$/.test(f.p))bad.push('diferente do version.json: '+f.p+' (arquivo de outra versão)');else console.warn('::warning::diferente do version.json: '+f.p)}}}
if(AJ&&AJ.versao&&vcmp(AJ.versao,APPV)>0)bad.push('apk.json promete a versão '+AJ.versao+' mas o jogo dentro deste APK é '+APPV+' — o app instalaria e pediria atualização de novo');
if(AJ&&AJ.versao&&vcmp(AJ.versao,APPV)<0)console.warn('::notice::apk.json ainda diz '+AJ.versao+' (jogo '+APPV+'). Normal até você subir o APK novo no MEGA e trocar versao/megaUrl no apk.json e no js/android-config.js.');
if(bad.length){console.error('\nERRO: o jogo que seria colocado no APK está inconsistente:\n - '+bad.join('\n - ')+'\nCorrija enviando TODOS os arquivos da mesma versão para a pasta jogo/ (veja LEIA-ME_ATUALIZACAO_ANDROID.txt).');process.exit(1)}
// versão do APK = versão do jogo (fonte única): versionName 4.22.0, versionCode sempre crescente
{const pv=APPV.split('.').map(Number),maj=pv[0]||0,min=pv[1]||0,pat=pv[2]||0;
 const run=Math.min(999,parseInt(process.env.GITHUB_RUN_NUMBER||'0')||0);
 const vcode=(maj*10000+min*100+pat)*1000+run;
 fs.writeFileSync(path.join(root,'app','appver.properties'),'versionName='+maj+'.'+min+'.'+pat+'\nversionCode='+vcode+'\nappVer='+APPV+'\n');
 if(process.env.GITHUB_ENV)fs.appendFileSync(process.env.GITHUB_ENV,'APP_VER='+APPV+'\n');
 console.log('APK vai ser a versão '+maj+'.'+min+'.'+pat+' (código '+vcode+'), igual ao jogo '+APPV);}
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
