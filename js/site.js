/* Site oficial Arrancada 3D — RPcarsCity */
(function(){
'use strict';
const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const brl=n=>'R$ '+n.toLocaleString('pt-BR');
const BASE=new URL('./',location.href).href;           // endereço onde o site está publicado
const GAME=BASE+'jogo/Arrancada_3D.html';
const isHttp=/^https?:$/.test(location.protocol);
const safe=(f,d)=>{try{return f()}catch(e){return d}};

/* =============== Capítulos do vídeo (segundos) — ajuste aos tempos da sua gravação =============== */
const CAPITULOS=[0,30,60,90,120];

/* =============== Detecção de dispositivo =============== */
function detect(){
  const ua=navigator.userAgent||'', uad=navigator.userAgentData;
  const touchMac=/Macintosh/.test(ua)&&navigator.maxTouchPoints>1;
  let os='desktop',nome='Computador';
  if(/iPhone|iPad|iPod/.test(ua)||touchMac){os='ios';nome=/iPad/.test(ua)||touchMac?'iPad':'iPhone'}
  else if(/Android/i.test(ua)){os='android';nome='Android'}
  else if(/Windows/i.test(ua)||(uad&&uad.platform==='Windows')){os='windows';nome='Windows'}
  else if(/Mac/i.test(ua)){nome='Mac'}
  else if(/Linux|X11|CrOS/i.test(ua)){nome=/CrOS/.test(ua)?'Chromebook':'Linux'}
  let br='navegador';
  if(/SamsungBrowser/.test(ua))br='Samsung';else if(/Edg\//.test(ua))br='Edge';else if(/OPR\//.test(ua))br='Opera';else if(/Firefox|FxiOS/.test(ua))br='Firefox';
  else if(/CriOS|Chrome\//.test(ua))br='Chrome';else if(/Safari/.test(ua))br='Safari';
  const standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
  return {os,nome,br,standalone,safariIOS:os==='ios'&&br==='Safari'};
}
const DEV=detect();

/* =============== Navegação por abas =============== */
const PAGES=['inicio','garagem','fueltech','video','loja','baixar'];
function go(p,push){
  if(!PAGES.includes(p))p='inicio';
  PAGES.forEach(k=>{const el=$('#p-'+k);if(el)el.hidden=k!==p});
  $$('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.go===p));
  if(push!==false&&location.hash!=='#'+p)history.pushState(null,'','#'+p);
  scrollTo({top:0,behavior:'instant' in window?'instant':'auto'});
  if(p!=='video'){const v=$('#vid');if(v&&!v.paused)v.pause()}
  document.title=(p==='inicio'?'Arrancada 3D — RPcarsCity | Site oficial':({garagem:'Garagem',fueltech:'FuelTech',video:'Veja o jogo em ação',baixar:'Baixar e instalar'}[p])+' — Arrancada 3D RPcarsCity');
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();go(a.dataset.go);
});
addEventListener('popstate',()=>go((location.hash||'#inicio').slice(1),false));

/* =============== Toast / modais =============== */
let tT=0;
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>t.hidden=true,4200)}
function openModal(id){const m=$('#'+id);m.hidden=false;document.body.classList.add('noscroll')}
function closeModals(){$$('.modal').forEach(m=>m.hidden=true);document.body.classList.remove('noscroll')}
document.addEventListener('click',e=>{
  if(e.target.matches('[data-close]')||e.target.classList.contains('modal'))closeModals();
});
addEventListener('keydown',e=>{if(e.key==='Escape')closeModals()});
function help(titulo,html){$('#hTitle').textContent=titulo;$('#hBody').innerHTML=html;openModal('mHelp')}

/* =============== Garagem =============== */
let gFilter='todos';
function renderGarage(){
  const ord=$('#gSort').value;
  let L=CARROS.filter(c=>{
    if(gFilter==='turbo')return /fábrica/.test(c.asp)&&/urbo/.test(c.asp);
    if(gFilter==='asp')return c.asp==='Aspirado';
    if(gFilter==='v8')return c.cil>=8;
    if(gFilter==='nac')return ['chevette','voyage'].includes(c.id);
    return true;
  });
  L=L.slice().sort((a,b)=>ord==='cv'?b.cv-a.cv:ord==='nome'?a.nome.localeCompare(b.nome):a.preco-b.preco);
  $('#garage').innerHTML=L.map(c=>`
   <article class="car" tabindex="0" data-id="${c.id}">
     <div class="pic"><img src="img/cars/${c.id}.jpg" alt="${c.nome}" loading="lazy"><span class="tag">${c.tag}</span></div>
     <div class="info">
       <h3>${c.nome}</h3>
       <div class="price">${brl(c.preco)}</div>
       <dl>
         <div><dt>Potência</dt><dd>${c.cv} cv</dd></div>
         <div><dt>Motor</dt><dd>${c.disp.toFixed(1)} L · ${c.cil} cil.</dd></div>
         <div><dt>Aspiração</dt><dd>${c.asp}</dd></div>
         <div><dt>Peso</dt><dd>${c.massa.toLocaleString('pt-BR')} kg</dd></div>
       </dl>
       <div class="pw"><i style="width:${Math.min(100,c.cv/1500*100)}%"></i></div>
     </div>
   </article>`).join('')||'<p>Nenhum carro neste filtro.</p>';
}
$('#gFilters').addEventListener('click',e=>{
  const b=e.target.closest('button[data-f]');if(!b)return;gFilter=b.dataset.f;
  $$('#gFilters button').forEach(x=>x.classList.toggle('on',x===b));renderGarage();
});
$('#gSort').addEventListener('change',renderGarage);
function carModal(id){
  const c=CARROS.find(x=>x.id===id);if(!c)return;
  const pesoPot=(c.massa/c.cv).toFixed(1);
  help(c.nome,`<img class="mImg" src="img/cars/${c.id}.jpg" alt="${c.nome}">
   <p class="hint">${c.tag}</p>
   <table class="spec">
    <tr><th>Preço no jogo</th><td>${brl(c.preco)}</td></tr>
    <tr><th>Potência de série</th><td>${c.cv} cv</td></tr>
    <tr><th>Motor</th><td>${c.disp.toFixed(1)} L, ${c.cil} cilindros</td></tr>
    <tr><th>Aspiração</th><td>${c.asp}${c.asp==='Aspirado'?' (aceita kit de turbo na FuelTech)':''}</td></tr>
    <tr><th>Peso</th><td>${c.massa.toLocaleString('pt-BR')} kg (${pesoPot} kg/cv)</td></tr>
    <tr><th>Rotação máxima</th><td>${c.rpm.toLocaleString('pt-BR')} rpm</td></tr>
    <tr><th>Tanque</th><td>${c.tanque} L</td></tr>
    <tr><th>Combustível</th><td>Gasolina ou etanol (troca na FuelTech)</td></tr>
   </table>
`);
}
$('#garage').addEventListener('click',e=>{const a=e.target.closest('.car');if(a)carModal(a.dataset.id)});
$('#garage').addEventListener('keydown',e=>{if(e.key==='Enter'){const a=e.target.closest('.car');if(a)carModal(a.dataset.id)}});

/* =============== Capturas =============== */
const SHOTS=[['cars/gtrn','Nissan GT-R Nismo na garagem'],['ft/painel','FuelTech: painel em tempo real'],['cars/lambo','Lamborghini Aventador'],['ft/dyno','FuelTech: dinamômetro'],['cars/divo','Bugatti Divo'],['ft/comb','FuelTech: mapa de combustível'],['cars/r8','Audi R8 V10'],['cars/a3','Audi A3 Sedan'],['cars/p206','Peugeot 206 Rallye']];
function renderShots(id,sel){
  $(id).innerHTML=sel.map(i=>`<button class="shot" data-src="img/${SHOTS[i][0]}.jpg"><img src="img/${SHOTS[i][0]}.jpg" alt="${SHOTS[i][1]}" loading="lazy"><span>${SHOTS[i][1]}</span></button>`).join('');
  $(id).onclick=e=>{const b=e.target.closest('.shot');if(b)help(b.querySelector('span').textContent,`<img class="mImg" src="${b.dataset.src}" alt="">`)};
}
renderShots('#shots',[0,1,2,3,4,5]);renderShots('#shots2',[0,1,2,3,4,5,6,7,8]);

/* =============== FuelTech =============== */
let ftSel='painel';
function renderFt(){
  $('#ftTabs').innerHTML=FT_ABAS.map(a=>`<button role="tab" class="${a.k===ftSel?'on':''}" data-k="${a.k}">${a.nome}</button>`).join('');
  const a=FT_ABAS.find(x=>x.k===ftSel);
  $('#ftView').innerHTML=`<div class="ftImg"><img src="${a.img}" alt="Aba ${a.nome} da FuelTech no jogo"><small>Captura real da aba “${a.nome}” no Arrancada 3D</small></div>
   <div class="ftTxt"><h4>${a.t}</h4><p>${a.p}</p><ul>${a.itens.map(i=>`<li>${i}</li>`).join('')}</ul></div>`;
}
$('#ftTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;ftSel=b.dataset.k;renderFt()});
$('#gloss').innerHTML=FT_GLOSSARIO.map(g=>`<div class="g"><b>${g[0]}</b><p>${g[1]}</p></div>`).join('');

/* =============== Player de vídeo =============== */
(function(){
  const v=$('#vid'),pl=$('#player'),big=$('#vBig'),emp=$('#vEmpty');
  const fmt=s=>{s=Math.max(0,s|0);return (s/60|0)+':'+String(s%60).padStart(2,'0')};
  let ok=false;
  const toggle=()=>{if(!ok)return;v.paused?v.play():v.pause()};
  const noVid=()=>{if(!ok&&v.readyState===0){emp.hidden=false;big.hidden=true;$('#vBar').style.display='none'}};
  v.addEventListener('error',noVid,true);$$('source',v).forEach(s=>s.addEventListener('error',()=>setTimeout(noVid,50)));
  [800,2500,6000].forEach(ms=>setTimeout(()=>{if(v.networkState===3)noVid()},ms));
  v.addEventListener('loadedmetadata',()=>{ok=true;emp.hidden=true;big.hidden=false;$('#vBar').style.display='';$('#vDur').textContent=fmt(v.duration)});
  v.addEventListener('timeupdate',()=>{$('#vCur').textContent=fmt(v.currentTime);if(v.duration)$('#vSeek').value=v.currentTime/v.duration*1000});
  v.addEventListener('play',()=>{pl.classList.add('playing');big.hidden=true;$('#vPlay').textContent='❚❚'});
  v.addEventListener('pause',()=>{pl.classList.remove('playing');if(ok)big.hidden=false;$('#vPlay').textContent='▶'});
  $('#vPlay').onclick=big.onclick=toggle;v.onclick=toggle;
  $('#vSeek').oninput=e=>{if(v.duration)v.currentTime=e.target.value/1000*v.duration};
  $('#vVol').oninput=e=>{v.volume=e.target.value/100;v.muted=v.volume===0;$('#vMute').textContent=v.muted?'🔇':'🔊'};
  $('#vMute').onclick=()=>{v.muted=!v.muted;$('#vMute').textContent=v.muted?'🔇':'🔊'};
  $('#vRate').onchange=e=>v.playbackRate=+e.target.value;
  $('#vFs').onclick=()=>{document.fullscreenElement?document.exitFullscreen():(pl.requestFullscreen||pl.webkitRequestFullscreen||(()=>{}) ).call(pl)};
  $('#vPip').onclick=()=>{if(document.pictureInPictureEnabled&&ok)(document.pictureInPictureElement?document.exitPictureInPicture():v.requestPictureInPicture()).catch(()=>{});else toast('Janela flutuante não disponível aqui.')};
  $$('#chapters button').forEach((b,i)=>b.onclick=()=>{if(!ok){toast('Envie a gravação para usar os capítulos.');return}v.currentTime=Math.min(CAPITULOS[i]||0,v.duration||0);v.play()});
  $('#vFile').onchange=e=>{const f=e.target.files[0];if(!f)return;v.innerHTML='';v.src=URL.createObjectURL(f);v.load();toast('Vídeo local carregado só para teste. Para publicar, salve como video/gameplay.mp4.')};
  addEventListener('keydown',e=>{if($('#p-video').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key===' '){e.preventDefault();toggle()}if(e.key==='f')$('#vFs').click();if(e.key==='ArrowRight')v.currentTime+=5;if(e.key==='ArrowLeft')v.currentTime-=5});
})();

/* =============== Tela cheia do site =============== */
$('#btnFs').onclick=()=>{const d=document.documentElement;document.fullscreenElement?document.exitFullscreen():(d.requestFullscreen||d.webkitRequestFullscreen||(()=>toast('Tela cheia não disponível neste navegador.'))).call(d)};

/* =============== Instalação =============== */
let deferred=null,installed=false;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;refreshInstall()});
addEventListener('appinstalled',()=>{installed=true;deferred=null;toast('Aplicativo instalado! Procure o ícone Arrancada 3D.');refreshInstall()});

async function pwaInstall(){
  if(DEV.standalone||installed){toast('O aplicativo já está instalado neste aparelho.');return}
  if(deferred){const d=deferred;deferred=null;d.prompt();const r=await d.userChoice.catch(()=>({}));if(r.outcome==='accepted')toast('Instalando…');else toast('Instalação cancelada.');refreshInstall();return}
  // sem prompt automático: explica o caminho manual do navegador
  if(DEV.os==='ios'){openModal('mIos');return}
  const br=DEV.br;
  if(br==='Firefox')return help('Instalar pelo navegador','<p>O Firefox no computador não instala aplicativos web. Use o <b>Edge</b> ou o <b>Chrome</b>, ou baixe o instalador Windows (.bat) nesta página.</p>');
  if(br==='Safari')return help('Instalar no Mac','<p>No Safari 17 ou mais novo: menu <b>Arquivo → Adicionar ao Dock</b>.</p>');
  if(!isHttp)return help('Publique o site primeiro','<p>A instalação exige o site publicado com HTTPS (ou aberto em <code>http://localhost</code>). Abrir o arquivo direto do disco não permite instalar.</p>');
  if(DEV.os==='android'){
    if(IN_APP)return help('Abra no Chrome','<p>Você abriu o site dentro de outro aplicativo (WhatsApp, Instagram, Facebook…), que não instala jogos.</p><p><a class="btn dl" href="'+chromeIntent()+'">Abrir no Chrome</a></p>');
    if(!window.isSecureContext)return help('Endereço sem HTTPS','<p>O Android só instala aplicativos de sites que começam com <b>https://</b>. Publique o site com HTTPS (Netlify, Cloudflare Pages, GitHub Pages…).</p>');
    if(br==='Samsung'||/SamsungBrowser/.test(navigator.userAgent))return help('Instalar no Samsung Internet','<p>Toque no menu <b>☰</b> → <b>Adicionar página a</b> → <b>Tela inicial</b>. Para a melhor experiência use o Chrome.</p>');
    return help('Instalar no Android','<ol class="steps"><li>Toque no menu <b>⋮</b> no canto do Chrome.</li><li>Escolha <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).</li><li>Confirme em <b>Instalar</b>. O ícone <b>Arrancada 3D</b> aparece na tela inicial e abre em tela cheia, sem barra do navegador.</li></ol><p class="hint">Se a opção não existir, aguarde alguns segundos e recarregue a página: o Chrome só libera depois de carregar o site completo.</p>')}
  help('Instalar pelo '+(br==='Edge'?'Edge':'Chrome'),(DEV.os==='android'
    ?'<p>Toque no menu <b>⋮</b> do Chrome e escolha <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).</p>'
    :'<p>Clique no ícone de instalar <b>⊕</b> no fim da barra de endereço, ou abra o menu <b>⋮</b> → <b>Transmitir, salvar e compartilhar → Instalar página como app</b> (Chrome) / <b>Aplicativos → Instalar este site como um aplicativo</b> (Edge).</p>')
    +'<p class="hint">Se a opção não aparece, o app talvez já esteja instalado: procure “Arrancada 3D” no menu Iniciar ou na lista de apps.</p>');
}
const IN_APP=/FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|Snapchat|; wv\)|GSA\//.test(navigator.userAgent||'');
function chromeIntent(){const u=new URL(location.href);return 'intent://'+u.host+u.pathname+u.search+'#Intent;scheme='+u.protocol.replace(':','')+';package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(location.href)+';end'}
function androidDiag(){
  const el=$('#andDiag');if(!el)return;
  const rows=[];
  const ok=(c,y,n)=>rows.push('<li class="'+(c?'y':'n')+'">'+(c?'✔ ':'✖ ')+(c?y:n)+'</li>');
  ok(window.isSecureContext,'Endereço seguro (HTTPS)','Endereço NÃO seguro (HTTP): o Android só instala apps de sites HTTPS');
  ok(!IN_APP,'Navegador compatível','Você está dentro de outro app (WhatsApp, Instagram…): abra no Chrome');
  ok('serviceWorker' in navigator,'Modo aplicativo suportado','Este navegador não instala aplicativos');
  const pronto=!!deferred||DEV.standalone||installed;
  rows.push('<li class="'+(pronto?'y':'w')+'">'+(DEV.standalone||installed?'✔ Já instalado':pronto?'✔ Pronto para instalar: toque no botão acima':'… Aguardando o Chrome liberar a instalação (se não aparecer em alguns segundos, use o menu ⋮ → Instalar app)')+'</li>');
  el.innerHTML='<ul>'+rows.join('')+'</ul>'+(IN_APP||DEV.br!=='Chrome'?'<a class="btn ghost2 small" href="'+chromeIntent()+'">Abrir no Chrome</a>':'');
}
function refreshInstall(){
  androidDiag();
  const done=DEV.standalone||installed;
  ['winPwa','andPwa','deskPwa'].forEach(id=>{const b=$('#'+id);if(!b)return;
    if(done){b.textContent='✔ Já instalado';b.disabled=true}
    else b.disabled=false});
}
$('#winPwa').onclick=$('#andPwa').onclick=$('#deskPwa').onclick=pwaInstall;
$('#iosHow').onclick=()=>openModal('mIos');

/* --- instalador Windows (.bat) gerado com o endereço do site --- */
function psEnc(s){let b='';for(const ch of s){const c=ch.charCodeAt(0);b+=String.fromCharCode(c&255,c>>8)}return btoa(b)}
function batFile(ps,titulo){
  return ['@echo off','chcp 65001 >nul','title '+titulo,'echo.','echo  '+titulo,'echo.',
   'powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand '+psEnc(ps),
   'echo.','pause'].join('\r\n')+'\r\n';
}
function saveBlob(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'application/octet-stream'}));a.download=name;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
}
const PS_INSTALL=()=>[
 "$ErrorActionPreference='Stop'",
 "$base='"+BASE+"';$url='"+GAME+"'",
 "$dir=Join-Path $env:LOCALAPPDATA 'ArrancadaRP';New-Item -ItemType Directory -Force -Path $dir|Out-Null",
 "$ico=Join-Path $dir 'arrancada.ico'",
 "try{Invoke-WebRequest -UseBasicParsing -Uri ($base+'icons/arrancada.ico') -OutFile $ico}catch{}",
 "$x86=[Environment]::GetEnvironmentVariable('ProgramFiles(x86)')",
 "$c=@(($env:ProgramFiles+'\\Microsoft\\Edge\\Application\\msedge.exe'),($x86+'\\Microsoft\\Edge\\Application\\msedge.exe'),($env:ProgramFiles+'\\Google\\Chrome\\Application\\chrome.exe'),($x86+'\\Google\\Chrome\\Application\\chrome.exe'),($env:LOCALAPPDATA+'\\Google\\Chrome\\Application\\chrome.exe'))",
 "$b=$c|Where-Object{Test-Path $_}|Select-Object -First 1",
 "if(-not $b){Start-Process $url;Write-Host 'Edge ou Chrome nao encontrado. Abrindo no navegador padrao.';exit}",
 "$sh=New-Object -ComObject WScript.Shell",
 "$desk=[Environment]::GetFolderPath('Desktop');$menu=Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'",
 "foreach($d in @($desk,$menu)){",
 " foreach($v in @(@('Arrancada 3D',''),@('Arrancada 3D (tela cheia)',' --start-fullscreen'))){",
 "  $l=$sh.CreateShortcut((Join-Path $d ($v[0]+'.lnk')))",
 "  $l.TargetPath=$b;$l.Arguments='--app='+$url+$v[1];$l.WorkingDirectory=$dir",
 "  if(Test-Path $ico){$l.IconLocation=$ico}",
 "  $l.Description='Arrancada 3D - RPcarsCity';$l.Save()",
 " }",
 "}",
 "Write-Host 'Pronto! Atalhos criados na area de trabalho e no menu Iniciar.'"
].join('\n');
const PS_UNINSTALL=[
 "$dir=Join-Path $env:LOCALAPPDATA 'ArrancadaRP'",
 "$desk=[Environment]::GetFolderPath('Desktop');$menu=Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'",
 "foreach($d in @($desk,$menu)){foreach($n in @('Arrancada 3D.lnk','Arrancada 3D (tela cheia).lnk')){Remove-Item -LiteralPath (Join-Path $d $n) -ErrorAction SilentlyContinue}}",
 "Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue",
 "Write-Host 'Atalhos removidos. Seus dados salvos ficam no navegador.'"
].join('\n');
$('#winBat').onclick=()=>{
  if(!isHttp){help('Publique o site primeiro','<p>O instalador aponta para o endereço onde o site está hospedado. Abra este site pelo endereço publicado (https://…) ou por <code>http://localhost</code> e baixe de novo.</p>');return}
  saveBlob('Instalar-Arrancada3D.bat',batFile(PS_INSTALL(),'Instalador Arrancada 3D - RPcarsCity'),'application/x-bat');
  help('Instalador baixado','<ol class="steps"><li>Abra o arquivo <b>Instalar-Arrancada3D.bat</b> que acabou de baixar.</li><li>Se o Windows mostrar “O Windows protegeu o computador”, clique em <b>Mais informações → Executar assim mesmo</b>. O arquivo é só texto e você pode abrir no Bloco de Notas para conferir.</li><li>Procure <b>Arrancada 3D</b> na área de trabalho. Para tela cheia use o atalho <b>(tela cheia)</b> ou <kbd>F11</kbd>.</li></ol>');
};
$('#winUn').onclick=e=>{e.preventDefault();saveBlob('Desinstalar-Arrancada3D.bat',batFile(PS_UNINSTALL,'Desinstalador Arrancada 3D'),'application/x-bat')};

/* --- APK --- */
$('#andGen').onclick=e=>{e.preventDefault();
  $('#apkPwaB').href='https://www.pwabuilder.com/?site='+encodeURIComponent(isHttp?BASE:'https://SEU-SITE/');
  openModal('mApk');
};

/* --- arquivos opcionais (.exe / .apk) só aparecem se existirem no servidor --- */
function probe(id,url){
  if(!isHttp)return;
  fetch(url,{method:'HEAD',cache:'no-store'}).then(r=>{
    const t=r.headers.get('content-type')||'';
    if(r.ok&&!/text\/html/.test(t))$('#'+id).hidden=false;
  }).catch(()=>{});
}
probe('winExe','downloads/Arrancada3D-Setup.exe');probe('andApk','downloads/Arrancada3D.apk');

/* --- painel de dispositivo --- */
function renderDetect(){
  const os=DEV.os, label=DEV.nome+' · '+DEV.br;
  $('#devLine').innerHTML=DEV.standalone?'Você já está usando o aplicativo instalado. 🎮':
    'Dispositivo detectado: <b>'+label+'</b> — instalação pronta na aba <a href="#baixar" data-go="baixar">Baixar</a>.';
  const hint={windows:'Instalador Windows com atalho na área de trabalho e janela própria.',android:'Instale como aplicativo e use o ícone na tela inicial.',ios:'Use Compartilhar → Adicionar à Tela de Início.',desktop:'Instale pelo Chrome ou Edge como aplicativo.'}[os];
  $('#detect').innerHTML='<div class="dBox"><span>Detectamos</span><b>'+label+'</b><p>'+hint+'</p></div>';
  $$('.plat').forEach(p=>{const me=p.dataset.os===os;p.classList.toggle('rec',me);p.style.order=me?0:1});
  if(os==='ios'){const w=$('#iosWarn');if(!DEV.safariIOS)w.textContent='Você está no '+DEV.br+'. Se a opção “Adicionar à Tela de Início” não aparecer, abra o endereço no Safari.'}
  refreshInstall();
}

/* --- versão do jogo --- */
fetch('jogo/version.json',{cache:'no-store'}).then(r=>r.json()).then(v=>{
  const mb=(v.files||[]).reduce((a,f)=>a+f.s,0)/1048576;
  $('#verTxt').innerHTML='<b>Versão '+v.version+'</b> · '+(v.date||'')+(mb?' · '+mb.toFixed(0)+' MB':'')+(v.notes?'<br>'+v.notes:'');
}).catch(()=>{$('#verTxt').textContent='Não foi possível consultar a versão agora.'});

/* =============== Service worker e atualização do site =============== */
if('serviceWorker' in navigator&&isHttp){
  addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js').then(reg=>{
      const ask=w=>{if(!w)return;$('#updBar').hidden=false;$('#updBtn').onclick=()=>{w.postMessage('skip');}};
      if(reg.waiting&&navigator.serviceWorker.controller)ask(reg.waiting);
      reg.addEventListener('updatefound',()=>{const n=reg.installing;n&&n.addEventListener('statechange',()=>{if(n.state==='installed'&&navigator.serviceWorker.controller)ask(n)})});
      setInterval(()=>reg.update().catch(()=>{}),30*60*1000);
    }).catch(()=>{});
    let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rl)return;rl=true;location.reload()});
  });
}

/* =============== Início =============== */
renderGarage();renderFt();renderDetect();
go((location.hash||'#inicio').slice(1),false);
window.__site={DEV,go,pwaInstall,PS_INSTALL};
})();
