// Copia o jogo (pasta jogo/ do projeto) para www/ e aplica os ajustes de "app instalado".
// Uso: node scripts/prepare-www.js [pasta-do-jogo]
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const cand=[process.argv[2],path.join(root,'..','jogo'),path.join(root,'game'),path.join(root,'..','s')].filter(Boolean);
const src=cand.find(d=>fs.existsSync(path.join(d,'Arrancada_3D.html')));
if(!src){console.error('Não achei Arrancada_3D.html. Passe a pasta do jogo: node scripts/prepare-www.js ../jogo');process.exit(1)}
const dst=path.join(root,'www');
fs.rmSync(dst,{recursive:true,force:true});
const SKIP=/^(sw\.js|publicar\.py|LEIA-ME.*|launcher_pc)$/i;     // sw.js: não duplica o jogo no cache do aparelho
fs.cpSync(src,dst,{recursive:true,filter:(s)=>!SKIP.test(path.basename(s))});
const f=path.join(dst,'Arrancada_3D.html');let h=fs.readFileSync(f,'utf8');
// three.js local: o HTML original usa a CDN; no app tem que funcionar SEM internet
const CDN='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',v3=path.join(root,'vendor','three.min.js');
if(!fs.existsSync(v3)){console.error('Falta vendor/three.min.js (three.js r128)');process.exit(1)}
fs.copyFileSync(v3,path.join(dst,'three.min.js'));
if(!h.includes(CDN)&&!h.includes('src="three.min.js"')){console.error('Referência ao three.js não encontrada no HTML');process.exit(1)}
h=h.split(CDN).join('three.min.js');
const inj='<style>#lch .mb[data-a=upd]{display:none!important}</style><script>document.documentElement.classList.add("rpcc-app");window.RPCC_APP=true;</script>';
if(!h.includes('rpcc-app')){if(!/<\/head>/i.test(h)){console.error('HTML sem </head>');process.exit(1)}h=h.replace(/<\/head>/i,inj+'</head>')}
fs.writeFileSync(f,h);
let n=0,sz=0;(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else{n++;sz+=fs.statSync(p).size}}})(dst);
let ver='?';try{ver=JSON.parse(fs.readFileSync(path.join(dst,'version.json'),'utf8')).versao||JSON.parse(fs.readFileSync(path.join(dst,'version.json'),'utf8')).version||'?'}catch(e){}
console.log('www pronto: '+n+' arquivos, '+(sz/1048576).toFixed(1)+' MB, origem '+src+', versão do jogo '+ver);
