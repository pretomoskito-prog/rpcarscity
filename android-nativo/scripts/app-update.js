(function(){
if(!window.RPCCApp||!window.RPCCApp.get)return;
var BASES=['https://rpcarscity.onrender.com/','https://rpcarscity.vercel.app/','https://rpcarscity-eta.vercel.app/'],PATHS=['js/android-config.js','apk.json','jogo/apk.json'],cbs={},n=0;
window.__rpccGet=function(id,t){var f=cbs[id];delete cbs[id];if(f)f(t)};
function get(u){return new Promise(function(res){var id='g'+(++n);cbs[id]=res;setTimeout(function(){if(cbs[id]){delete cbs[id];res('')}},15000);try{RPCCApp.get(id,u+(u.indexOf('?')<0?'?':'&')+'t='+Date.now())}catch(e){res('')}})}
// versão instalada = versionName do APK (via ponte nativa); se não houver, a do jogo embutido. Usa a MAIOR das duas (nunca pede atualização de algo já instalado).
function instalada(){var a='',b=String(window.APP_VER||'');try{if(window.RPCCApp&&RPCCApp.ver)a=String(RPCCApp.ver()||'')}catch(e){}a=a.split('.').slice(0,2).join('.');return newer(a,b)?a:(b||a||'0')}
function vn(s){return String(s||'').split('.').map(function(x){return parseInt(x)||0})}
function newer(a,b){a=vn(a);b=vn(b);for(var i=0;i<4;i++){var x=a[i]||0,y=b[i]||0;if(x!==y)return x>y}return false}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function toast(t){var d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483600;background:#000d;color:#fff;font:700 14px system-ui,Arial;padding:9px 16px;border-radius:10px;border:1px solid #fff4';document.body.appendChild(d);setTimeout(function(){d.remove()},3500)}
function show(v,url,cur,url2){
 if(document.getElementById('rpccUpd'))return;
 var d=document.createElement('div');d.id='rpccUpd';d.style.cssText='position:fixed;inset:0;z-index:2147483500;background:#000c;display:flex;align-items:center;justify-content:center;font-family:system-ui,Arial';
 d.innerHTML='<div style="width:min(92vw,420px);background:#12141c;border:2px solid #ffb400;border-radius:16px;padding:18px;color:#fff;text-align:center"><div style="font:800 20px system-ui">⬆ Nova versão '+v+'</div><div style="margin:8px 0 14px;font:14px/1.4 system-ui;color:#cfd3e0">Você está na versão '+cur+'.<br>Baixe o novo APK e instale por cima: suas contas, carros e garagem ficam salvos.</div><button id="rpccUb" style="width:100%;padding:13px;border:0;border-radius:11px;background:#ffb400;color:#111;font:800 16px system-ui">'+(url2?'BAIXAR — PARTE 1':'BAIXAR ATUALIZAÇÃO')+'</button>'+(url2?'<button id="rpccUb2" style="width:100%;margin-top:9px;padding:13px;border:0;border-radius:11px;background:#ffb400;color:#111;font:800 16px system-ui">BAIXAR — PARTE 2</button>':'')+'<button id="rpccUl" style="width:100%;margin-top:9px;padding:11px;border:1px solid #fff4;border-radius:11px;background:transparent;color:#fff;font:700 14px system-ui">Depois</button></div>';
 document.body.appendChild(d);
 d.querySelector('#rpccUb').onclick=function(){location.href=url};var b2=d.querySelector('#rpccUb2');if(b2)b2.onclick=function(){location.href=url2};
 d.querySelector('#rpccUl').onclick=function(){ls('rpcc_updskip',v+'|'+Date.now());d.remove()};
}
function launcherOpen(){var e=document.getElementById('lch');return !!e&&getComputedStyle(e).display!=='none'}
async function check(manual){
 var bad=function(x){return !x||x.indexOf('ERR:')===0},t='';
 search:for(var bi=0;bi<BASES.length;bi++)for(var pi=0;pi<PATHS.length;pi++){var r=await get(BASES[bi]+PATHS[pi]);if(!bad(r)&&/versao/.test(r)){t=r;break search}if(!bad(r))r='ERR:404';t=r;if(r==='ERR:net')break search}   // tenta os dois endereços do site; só desiste cedo se não houver rede
 if(bad(t)){if(manual)toast(t==='ERR:404'?'Arquivo de atualização não encontrado no site (erro 404). Avise o administrador.':(t&&t!=='ERR:net'?'O site de atualização respondeu com erro ('+t.slice(4)+')':'Sem conexão com a internet para verificar a atualização'));return}
 var v=(t.match(/["']?versao["']?\s*:\s*["']([^"']*)["']/)||[])[1],m=(t.match(/["']?megaUrl["']?\s*:\s*["'](https:\/\/mega\.nz\/[^"']*)["']/)||[])[1],m2=(t.match(/["']?megaUrl2["']?\s*:\s*["'](https:\/\/mega\.nz\/[^"']*)["']/)||[])[1],cur=instalada();
 if(!v||!m){if(manual)toast('Não foi possível ler a versão disponível');return}
 if(newer(v,cur)){
  if(!manual){var sk=(ls('rpcc_updskip')||'').split('|');if(sk[0]===v&&Date.now()-(+sk[1]||0)<6*3600e3)return;if(!launcherOpen())return}
  show(v,m,cur,m2)
 }else if(manual)toast('Você já está na versão mais recente ('+cur+')');
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#lch .mb[data-a=atz]');if(b){e.stopPropagation();e.preventDefault();check(true)}},true);
setTimeout(function(){check(false)},6000);setInterval(function(){check(false)},5*60*1000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)setTimeout(function(){check(false)},1500)});
window.RPCC_checkUpdate=check;
})();
