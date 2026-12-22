// RPcarsCity - cliente multiplayer online (WebSocket). Modo local não é afetado: nada é conectado sem login online.
(function(){'use strict';
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const MP=window.MP={on:false,room:null,me:null,players:{},log:[],unread:0,state:'local',err:'',race:null,rtt:0,off:0,rev:null,sync:'',sent:0,recv:0,resync:0};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let SEL=LS('rpcc_online')||null,ws=null,tries=0,seq=0,kicked=0,rt=0,pushT=0,applying=0;
const SERVER='https://rpcarscity-server-1.onrender.com';// endereço interno do servidor (o jogador não digita nada)
const url=()=>{let s=String(LS('rpcc_srv')||'').trim().replace(/\/+$/,'');if(/^https?:\/\/rpcarscity-server\.onrender\.com$/i.test(s))s='';return String((s||window.RPCC_SERVER||SERVER)+'').trim().replace(/\/+$/,'')};
const wsUrl=()=>url().replace(/^http/,'ws')+'/ws?token='+encodeURIComponent(SEL.token);
async function api(p,m,b,tk){const r=await fetch(url()+p,{method:m||'GET',headers:{'Content-Type':'application/json',...(tk?{Authorization:'Bearer '+tk}:{})},body:b?JSON.stringify(b):undefined});let j={};try{j=await r.json()}catch(e){}
 if(!r.ok){const e=new Error(j.erro||('Erro '+r.status));e.status=r.status;e.j=j;throw e}return j}
function mpModal(o){return new Promise(res=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:2147483300;background:#000b;display:flex;align-items:center;justify-content:center;font:14px system-ui,Arial';
 d.innerHTML='<div style="width:min(92vw,380px);background:#12141c;border:2px solid #ffb400;border-radius:14px;padding:16px;color:#fff"><div style="font:700 15px/1.4 system-ui;margin-bottom:10px;white-space:pre-line">'+esc(o.text)+'</div>'+(o.input?'<input id="mpmI" type="'+o.input+'" style="width:100%;box-sizing:border-box;padding:10px;font-size:16px;border-radius:8px;background:#000;color:#fff;border:1px solid #567;margin-bottom:10px" autocomplete="off">':'')+'<div style="display:flex;gap:8px"><button id="mpmN" style="flex:1;padding:11px;border-radius:9px;border:1px solid #fff4;background:transparent;color:#fff;font:700 14px system-ui">Cancelar</button><button id="mpmY" style="flex:1;padding:11px;border-radius:9px;border:0;background:#ffb400;color:#111;font:800 14px system-ui">'+esc(o.ok||'Confirmar')+'</button></div></div>';
 const i=()=>d.querySelector('#mpmI'),done=v=>{d.remove();res(v)};document.body.appendChild(d);
 d.querySelector('#mpmN').onclick=()=>done(o.input?null:false);d.querySelector('#mpmY').onclick=()=>done(o.input?(i().value||'').trim():true);
 ['keydown','keyup','keypress'].forEach(ev=>d.addEventListener(ev,e=>{e.stopPropagation();if(ev=='keydown'&&e.key=='Enter'&&o.input)done((i().value||'').trim())}));if(o.input)setTimeout(()=>i().focus(),60)})}
// não redesenha o app Online enquanto a pessoa está tocando/digitando num campo (antes o campo "sumia" e o teclado fechava)
document.addEventListener('pointerdown',e=>{if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))MP.tt=Date.now()},true);document.addEventListener('input',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))MP.tt=Date.now()},true);
function ui(){if(typeof PH!=='undefined'&&PH.open&&PH.app=='online'){const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;if(Date.now()-(MP.tt||0)<8000)return;phRefresh()}chatPaint()}
// ---------- conta + salvamento no servidor ----------
// Render grátis "dorme": o 1º acesso pode levar ~1 min. Acorda o servidor antes do login e mostra o aviso.
async function wake(st){const t0=Date.now();let first=true;
 for(;;){try{const c=new AbortController(),to=setTimeout(()=>c.abort(),8000);const r=await fetch(url()+'/health',{cache:'no-store',signal:c.signal});clearTimeout(to);if(r.ok)return}catch(e){}
  if(Date.now()-t0>(MP.wakeMax||90000))throw new Error('O servidor não respondeu. Confira o endereço ou tente de novo em 1 minuto.');
  if(first){first=false;MP.err='Acordando o servidor (pode levar até 1 minuto)…';ui()}if(st)st(Math.round((Date.now()-t0)/1000));await new Promise(r=>setTimeout(r,2500))}}
async function auth(kind,nome,senha,st){
 await wake(st);
 nome=String(nome||'').replace(/^\s*\[\w+\]\s*/,'').trim();   // aceita "[MOD] MrDuck" digitado por engano
 const RSV=/^(moskitao|mrduck)$/i.test(nome);
 const body={nome,senha};
 if(kind=='register'&&/^\s*(moskitao|mrduck)\s*$/i.test(nome)){const c=await mpModal({text:'🔑 Este nome é reservado (cargo).\nDigite a chave do cargo:',input:'password',ok:'Continuar'});if(!c)throw new Error('Cadastro cancelado');body.chave=c;const m=LS('rpcc_admkeys')||{};m[nome.trim().toLowerCase()]=c;LS('rpcc_admkeys',m)}
 let j;
 try{j=await api('/api/'+kind,'POST',body)}
 catch(e){
  // conta de cargo (MrDuck/Moskitao) não existe neste servidor (servidor novo ou reiniciado no Render grátis): oferece criar com a chave
  if(kind=='login'&&RSV&&e&&e.status==401){
   const ok=await mpModal({text:'⚠ A conta "'+nome+'" não existe neste servidor (ele foi reiniciado/trocado e perdeu as contas).\n\nDeseja criar a conta de novo agora, com a mesma senha digitada? Vai pedir a chave do cargo.',ok:'Criar conta',no:'Cancelar'});
   if(ok)return auth('register',nome,senha,st);
  }
  if(kind=='register'&&e&&e.status==409)throw new Error('Essa conta já existe. Use "Entrar" com a senha dela.');
  if(kind=='register'&&e&&e.status==403&&RSV){const m=LS('rpcc_admkeys')||{};delete m[nome.toLowerCase()];LS('rpcc_admkeys',m);throw new Error('Chave do cargo incorreta.')}
  throw e}
 SEL={token:j.token,nome:j.nome};LS('rpcc_online',SEL);
 await syncSave(j.save);connect()}
async function syncSave(srvSave){
 // servidor tem save: se for outro rev do que este aparelho conhece, ele vence (recuperar em outro dispositivo)
 if(srvSave&&srvSave.data){const known=LS('rpcc_rev_'+SEL.nome.toLowerCase());
  if(known!==srvSave.rev){LS('rpcc_rev_'+SEL.nome.toLowerCase(),srvSave.rev);MP.rev=srvSave.rev;
   try{localStorage.setItem(SAVE_KEY,JSON.stringify(srvSave.data))}catch(e){}
   let rl=[];try{rl=JSON.parse(sessionStorage.getItem('rpcc_rl')||'[]').filter(t=>Date.now()-t<120000)}catch(e){}
   if(rl.length>=2){MP.rev=srvSave.rev;return}   // evita laço de reinício (iOS): segue com o progresso atual
   try{rl.push(Date.now());sessionStorage.setItem('rpcc_rl',JSON.stringify(rl))}catch(e){}
   applying=1;toast('☁️ Progresso carregado do servidor');setTimeout(()=>location.reload(),700);return}
  MP.rev=srvSave.rev}
 else if(!srvSave){await pushSave(true)}
 else MP.rev=srvSave.rev}
async function pushSave(first){
 if(!SEL||applying)return;MP.sync='enviando';
 try{const j=await api('/api/save','PUT',{save:SV,base:first?null:(MP.rev===null?undefined:MP.rev)},SEL.token);MP.rev=j.rev;LS('rpcc_rev_'+SEL.nome.toLowerCase(),j.rev);MP.sync='ok'}
 catch(e){if(e.status==409&&e.j&&e.j.save){MP.sync='conflito';
   try{if(MP.phJ&&JSON.stringify(e.j.save.data)===MP.phJ){MP.rev=e.j.save.rev;LS('rpcc_rev_'+SEL.nome.toLowerCase(),e.j.save.rev);MP.phJ=null;MP.sync='ok';ui();return pushSave(false)}}catch(_){}
   LS('rpcc_rev_'+SEL.nome.toLowerCase(),0);await syncSave(e.j.save)}
  else if(e.status==401){logoutOnline(true)}else MP.sync='falhou'}
 ui()}
const _svSave=window.svSave;
window.svSave=function(){_svSave();if(SEL&&!applying){clearTimeout(pushT);pushT=setTimeout(()=>pushSave(false),3500)}};
addEventListener('pagehide',()=>{if(SEL&&!applying&&MP.rev!==null)try{const nm=SEL.nome.toLowerCase();MP.phJ=JSON.stringify(SV);fetch(url()+'/api/save',{method:'PUT',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+SEL.token},body:JSON.stringify({save:SV,base:MP.rev})}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.rev!==undefined){MP.rev=j.rev;LS('rpcc_rev_'+nm,j.rev)}}).catch(()=>{})}catch(e){}});
MP.auth=auth;MP.wake=wake;MP.session=()=>SEL;MP.logout=()=>logoutOnline();MP.url=()=>url();
// ---------- WebSocket ----------
function connect(){if(!SEL||!url()||kicked)return;clearTimeout(rt);MP.state='conectando';
 try{if(ws){ws.onclose=ws.onmessage=ws.onopen=null;ws.close()}}catch(e){}
 let sk;try{sk=ws=new WebSocket(wsUrl())}catch(e){retry();return}
 sk.onopen=()=>{if(sk!==ws)return;tries=0;MP.on=true;MP.state='online';MP.err='';ping()};
 sk.onmessage=e=>{if(sk!==ws)return;let m;try{m=JSON.parse(e.data)}catch(x){return}onMsg(m)};
 sk.onclose=()=>{if(sk!==ws)return;MP.on=false;if(window.NPCON)NPCON.drop();if(!kicked&&SEL){MP.state='reconectando';clearRemote();retry()}ui()};
 sk.onerror=()=>{};ui()}
function retry(){tries++;rt=setTimeout(connect,Math.min(15000,800*Math.pow(1.7,tries)))}
const send=o=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify(o))};MP.send=send;
function ping(){send({t:'ping',c:Date.now()});clearTimeout(ping.t);ping.t=setTimeout(ping,5000)}
function logoutOnline(expired){if(window.NPCON)NPCON.drop();kicked=0;SEL=null;LS('rpcc_online',null);try{ws&&ws.close()}catch(e){}ws=null;MP.on=false;MP.state='local';MP.room=null;MP.players={};clearRemote();if(expired)toast('Sessão online expirada. Entre de novo.');ui()}
function onMsg(m){switch(m.t){
 case 'hello':MP.me=m.id;MP.ns=m.ns||0;MP.role=null;MP.srvOk=m.moedas!==undefined;if(m.moedas!==undefined)coinSet(m.moedas);admAuto();break;
 case 'vip':vipApply(m.v);break;
 case 'vipcash':vipCash(m);break;
 case 'nm':if(MP.players[m.id])MP.players[m.id].nome=m.nome;break;
 case 'tp':tpBox(m.por);break;
 case 'ban':kicked=1;toast('🚫 '+m.m);logoutOnline();MP.err=m.m;ui();break;
 case 'coin':{coinSet(m.v);const f=pend[m.r];if(f){delete pend[m.r];f(m)}if(m.rec)toast('🪙 Você recebeu '+m.rec.toLocaleString('pt-BR')+' moedas'+(m.de?' de '+m.de:''));break}
 case 'adm':{const f=pend[m.r];if(f){delete pend[m.r];f(m)}break}
 case 'room':MP.room={code:m.code,pub:m.pub};MP.players={};m.players.forEach(p=>MP.players[p.id]=p);if(!m.re)MP.log=[];chatSys('Você entrou na sala '+(m.pub?'pública CIDADE':m.code));ui();break;
 case 'join':MP.players[m.p.id]=m.p;chatSys(m.p.nome+' entrou');ui();break;
 case 'leave':{const p=MP.players[m.id];if(p)chatSys(p.nome+' saiu');delete MP.players[m.id];dropRemote(m.id);ui();break}
 case 'off':if(MP.players[m.id])MP.players[m.id].on=0;ui();break;
 case 'on':if(MP.players[m.id])MP.players[m.id].on=1;ui();break;
 case 'car':if(MP.players[m.id])MP.players[m.id].car=m.car;break;
 case 'sn':onSnap(m);break;
 case 'pong':{const now=Date.now(),rtt=now-m.c;MP.rtt=MP.rtt?MP.rtt*.7+rtt*.3:rtt;MP.off=m.s-(m.c+rtt/2);ui();break}
 case 'chat':MP.log.push({n:m.nome,m:m.m,me:m.id==MP.me,dm:m.dm});if(MP.log.length>60)MP.log.shift();if(!CH.open)MP.unread++;chatPaint();flash(m);break;
 case 'erro':if(m.m=='auth'){logoutOnline(true)}else toast('⚠️ '+m.m);break;
 case 'kick':kicked=1;MP.state='desconectado';MP.err=m.m;toast('⚠️ '+m.m);clearRemote();ui();break;
 case 'ch':incoming(m);break;
 case 'chok':toast('🏁 Desafio enviado para '+m.nome+'…');break;
 case 'race':raceStart(m);break;
 case 'rfin':{const p=MP.players[m.id];toast('🏁 '+(p?p.nome:'Rival')+' terminou: '+(m.et>0?m.et.toFixed(2)+' s':'desclassificado'));break}
 case 'rend':raceEnd(m);break}}
// ---------- envio de estado (~10 Hz, só o necessário) ----------
setInterval(()=>{if(!MP.on||!MP.room||typeof car==='undefined')return;
 const fo=typeof FT!=='undefined'&&FT.on,p=fo?PED.g.position:car.position;seq=Math.max(seq+1,Math.floor(Date.now()/100)-17e9);MP.sent++;send({t:'s',q:seq,x:+p.x.toFixed(2),z:+p.z.toFixed(2),h:+(fo?FT.hd:h).toFixed(3),v:+(fo?(FT.v||0):v).toFixed(1),y:+p.y.toFixed(2),c:SV.cur,pd:fo?1:0})},100);
// ---------- jogadores remotos (interpolação + modelo real do carro) ----------
const RM=MP.RM=new Map();// id -> {g,car,tx,tz,th,tv,ty,seen,m}
const MAXDET=(typeof IS_MOB!=='undefined'&&IS_MOB)?4:10;
function tag(nome){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='bold 30px Arial';g.textAlign='center';const w=Math.min(250,g.measureText(nome).width+24);
 g.fillStyle='rgba(0,0,0,.6)';g.fillRect(128-w/2,8,w,48);g.fillStyle='#fff';g.fillText(nome,128,43,236);
 const t=new THREE.CanvasTexture(c),s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(4,1,1);s.renderOrder=999;return s}
let PH_G=null,PH_M=null;
function holder(id){if(!PH_G){PH_G=new THREE.BoxGeometry(1.8,.9,4.3);PH_M=new THREE.BoxGeometry(1.5,.6,2)}
 const g=new THREE.Group(),c=new THREE.Color().setHSL((id*.17)%1,.7,.5),mt=new THREE.MeshLambertMaterial({color:c}),a=new THREE.Mesh(PH_G,mt),b=new THREE.Mesh(PH_M,new THREE.MeshLambertMaterial({color:0x222a33}));a.position.y=.7;b.position.set(0,1.3,-.2);g.add(a,b);return g}
function rBuild(r){const p=MP.players[r.id];if(!p)return;const cid=CARSPEC[p.car]?p.car:'chevette';
 const ready=!!(CARDATA[cid]);
 const mk=()=>{const cur=MP.players[r.id];const want=cur&&CARSPEC[cur.car]?cur.car:'chevette';
  if(r.car===want&&r.m&&!r.hold)return;if(r.m){r.g.remove(r.m.root);r.m=null}
  r.car=want;
  if(CARDATA[want]){const m=vehBuild(want,false);m.root.scale.setScalar(CAR_SC);r.m=m;r.hold=0;r.g.add(m.root);try{if(r.lt){r.g.remove(r.lt.g);r.lt=null}const dd=CARDATA[want];if(dd&&window.CARLT)r.lt=CARLT.make(r.g,dd.hw*CAR_SC,dd.hl*CAR_SC,dd.hgt*CAR_SC)}catch(e){}}
  else{const ph=holder(r.id);r.m={root:ph,wheels:[]};r.hold=1;r.g.add(ph)}};
 try{mk()}catch(e){console.warn('mp carro',e)}
 if(!ready&&typeof vehLoad==='function')vehLoad(cid).then(()=>{try{r.car=null;mk()}catch(e){console.warn('mp carro',e)}}).catch(()=>{})}
function getR(id){let r=RM.get(id);if(!r){r={id,g:new THREE.Group(),seen:0,init:0};r.tag=tag(MP.players[id]?MP.players[id].nome:'Jogador');r.tag.position.y=2.6;r.g.add(r.tag);r.g.visible=false;S.add(r.g);RM.set(id,r)}return r}
function onSnap(m){const now=performance.now();MP.recv++;for(const a of m.a){const id=a[0];
  if(!MP.players[id]){MP.players[id]={id,nome:'Jogador '+id,car:'chevette',on:1};if(MP.room&&now-MP.resync>4000){MP.resync=now;send({t:'room',code:MP.room.code})}}
  const r=getR(id);
  if(r.tv!==undefined&&a[4]<r.tv-.25&&r.tv>.8)r.bt=now+450;r.tx=a[1];r.tz=a[2];r.th=a[3];r.tv=a[4];r.ty=a[5];r.tp=a[6]|0;r.t0=now;r.seen=now;
  if(!r.init){r.init=1;r.px=r.tx;r.pz=r.tz;r.ph=r.th;r.py=r.ty;rBuild(r)}
  else if(MP.players[id].car!==r.car&&!(r.hold&&r.car===(CARSPEC[MP.players[id].car]?MP.players[id].car:'chevette')))rBuild(r)}}
function dropRemote(id){const r=RM.get(id);if(!r)return;if(r.pg)S.remove(r.pg.g);S.remove(r.g);RM.delete(id)}
function clearRemote(){for(const id of [...RM.keys()])dropRemote(id)}
function remoteTick(dt){if(!RM.size)return;const now=performance.now(),list=[];
 for(const r of RM.values()){if(!r.init||now-r.seen>1500){r.g.visible=false;if(r.pg)r.pg.g.visible=false;continue}
  const age=Math.min(.25,(now-r.t0)/1000),ex=r.tx-Math.sin(r.th)*r.tv*age,ez=r.tz-Math.cos(r.th)*r.tv*age;// extrapolação curta
  const d=Math.hypot(ex-r.px,ez-r.pz),k=d>25?1:1-Math.exp(-14*dt);
  r.px+=(ex-r.px)*k;r.pz+=(ez-r.pz)*k;r.py+=(r.ty-r.py)*k;r.ph+=Math.atan2(Math.sin(r.th-r.ph),Math.cos(r.th-r.ph))*k;
  if(r.tp){// jogador a pé: o carro fica estacionado onde ele saiu e o boneco anda
   if(!r.pg){r.pg=makePed(0);r.pg.g.scale.setScalar(1);S.add(r.pg.g);r.fph=0;r.fsw=0}
   if(r.cx===undefined){r.cx=r.px;r.cy=r.py;r.cz=r.pz;r.ch=r.ph}
   if(r.tag.parent!==r.pg.g){r.pg.g.add(r.tag);r.tag.position.y=2.35}
   r.g.position.set(r.cx,r.cy,r.cz);r.g.rotation.y=r.ch;r.g.visible=true;
   const P=r.pg,av=Math.abs(r.tv),run=av>3.4;r.fph+=av*dt*(run?1.9:2.7);r.fsw+=((av>.25?(run?1:.6):0)-r.fsw)*(1-Math.exp(-10*dt));const sw=Math.sin(r.fph)*r.fsw;
   P.g.visible=true;P.g.position.set(r.px,r.py,r.pz);P.g.rotation.y=r.ph;P.g.rotation.x+=((run?-.12:0)-P.g.rotation.x)*(1-Math.exp(-8*dt));
   P.L[0].rotation.x=sw;P.L[1].rotation.x=-sw;P.A[0].rotation.x=-sw*(run?1.3:1);P.A[1].rotation.x=sw*(run?1.3:1);
   if(!P.xl){if(typeof PEDX!=='undefined'&&PEDX.ok)pedClone(P,r.tag);else if(typeof pedGLB==='function')pedGLB()}if(P.X)pedDrive(P,dt,Math.abs(r.fsw),r.fph,run?1:0);
   list.push([Math.hypot(r.px-car.position.x,r.pz-car.position.z),r]);continue}
  if(r.pg&&r.pg.g.visible){r.pg.g.visible=false;if(r.tag.parent!==r.g){r.g.add(r.tag);r.tag.position.y=2.6}}
  r.cx=r.px;r.cy=r.py;r.cz=r.pz;r.ch=r.ph;// guarda onde o carro está, para deixá-lo estacionado se o jogador descer
  r.g.position.set(r.px,r.py,r.pz);r.g.rotation.y=r.ph;r.g.visible=true;if(r.lt&&typeof W!=='undefined')CARLT.upd(r.lt,now<(r.bt||0),W.lamp);
  const w=r.m&&r.m.wheels;if(w&&w.length)for(const q of w){if(q.spin)q.spin.rotation.x-=r.tv*dt/(q.r||.35)}
  list.push([Math.hypot(r.px-car.position.x,r.pz-car.position.z),r])}
 if(list.length>MAXDET){list.sort((a,b)=>a[0]-b[0]);for(let i=MAXDET;i<list.length;i++)if(list[i][1].m)list[i][1].m.root.visible=false;for(let i=0;i<MAXDET;i++)if(list[i][1].m)list[i][1].m.root.visible=true}}
let lt=performance.now();(function loop(){requestAnimationFrame(loop);const n=performance.now(),dt=Math.min(.1,(n-lt)/1000);lt=n;try{remoteTick(dt)}catch(e){}})();
// ---------- corrida entre jogadores ----------
const RC=document.createElement('div');RC.id='mpInv';RC.style.cssText='position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:60;background:#111e;color:#fff;border:1px solid #ffb400;border-radius:14px;padding:12px 16px;display:none;text-align:center;font:700 15px Arial;max-width:92vw';document.body.appendChild(RC);
function incoming(m){RC.innerHTML='🏁 <b>'+esc(m.nome)+'</b> te desafiou para uma arrancada!<div style="margin-top:8px;display:flex;gap:8px;justify-content:center"><button id="mpY" style="padding:9px 16px;border:0;border-radius:10px;background:#34c759;color:#fff;font-weight:800">Aceitar</button><button id="mpN" style="padding:9px 16px;border:0;border-radius:10px;background:#555;color:#fff;font-weight:800">Recusar</button></div>';RC.style.display='block';
 const done=ok=>{RC.style.display='none';send({t:'ac',rid:m.rid,ok:ok?1:0})};RC.querySelector('#mpY').onclick=()=>done(1);RC.querySelector('#mpN').onclick=()=>done(0);clearTimeout(incoming.t);incoming.t=setTimeout(()=>{RC.style.display='none'},19000)}
function raceStart(m){if(m.a!=MP.me&&m.b!=MP.me)return;RC.style.display='none';
 if(st=='run'){send({t:'fin',rid:m.rid,dq:1});return}
 if(typeof phClose==='function')phClose();
 const lane=m.a==MP.me?-471.5:-480.5,rival=MP.players[m.a==MP.me?m.b:m.a];
 MP.race={rid:m.rid,go:m.go-MP.off,sent:0,rival:rival?rival.nome:'Rival'};
 if(FT.on)pedSeat();car.position.set(8.5,0,lane);h=-Math.PI/2;v=0;g=0;rv=0;stageHere(lane);
 greenAt=Math.max(3.4,(MP.race.go-Date.now())/1000);toast('🏁 Corrida contra '+MP.race.rival+'!')}
setInterval(()=>{const R=MP.race;if(R&&st=='stage'&&!SNAP&&Date.now()>=R.go&&tst<greenAt)tst=greenAt;if(!R||R.sent)return;
 if(st=='done'){R.sent=1;send({t:'fin',rid:R.rid,et:et})}
 else if(st=='foul'){R.sent=1;send({t:'fin',rid:R.rid,dq:1})}},150);
function raceEnd(m){const R=MP.race;if(R&&R.rid==m.rid)MP.race=null;if(m.a!=MP.me&&m.b!=MP.me)return;
 const eu=MP.me,rv2=m.a==eu?m.b:m.a,rn=(MP.players[rv2]||{}).nome||'Rival';let t;
 if(m.why=='recusou')t=rn+' recusou o desafio';else if(m.why=='sem resposta')t=rn+' não respondeu';else if(m.why=='tempo esgotado'&&!m.win)t='Corrida cancelada (tempo esgotado)';
 else if(m.win==null)t='Empate / ambos desclassificados';else{const meu=m.res[eu],dele=m.res[rv2];t=(m.win==eu?'🏆 VOCÊ VENCEU ':'😕 Você perdeu ')+'contra '+rn+'<br>'+(meu>0?meu.toFixed(2)+' s':'--')+' x '+(dele>0?dele.toFixed(2)+' s':'--')+(m.why=='abandono'?' (rival saiu)':'')}
 {MP.paid=MP.paid||{};if(!MP.paid[m.rid]){MP.paid[m.rid]=1;let g=0;if(m.win==eu)g=5000;else if(m.win!=null&&m.why=='fim'&&m.res&&m.res[eu]>0)g=2000;
  if(g&&typeof SV!=='undefined'){SV.cash+=g;svSave();if(typeof phCash==='function')phCash();t+='<br><span style="color:#7dffa3">💰 +R$ '+g.toLocaleString('pt-BR')+'</span>'}}}
 const e=document.getElementById('msg');if(e){e.innerHTML=t;if(typeof msgT!=='undefined')msgT=7}toast(t.replace(/<br>/g,' · '))}
// ---------- chat ----------
const CH={open:false};
const css=document.createElement('style');css.textContent='#mpChB{position:fixed;right:10px;top:150px;z-index:55;width:44px;height:44px;border-radius:14px;background:#000a;border:1px solid #fff3;display:none;align-items:center;justify-content:center;font-size:22px;cursor:pointer;color:#fff}#mpChB i{position:absolute;top:-5px;right:-5px;background:#ff3b30;border-radius:9px;font:700 11px Arial;padding:1px 5px;font-style:normal}#mpCh{position:fixed;right:10px;top:200px;z-index:56;width:min(320px,86vw);background:#0c0f16ee;border:1px solid #fff3;border-radius:14px;display:none;flex-direction:column;color:#fff;font:13px Arial;overflow:hidden}#mpCh .hd{padding:8px 10px;background:#1b2230;font-weight:800;display:flex;justify-content:space-between}#mpCh .lg{height:170px;overflow:auto;padding:6px 10px;display:flex;flex-direction:column;gap:3px}#mpCh .lg .s{color:#8a93a6;font-style:italic}#mpCh .lg b{color:#ffb400}#mpCh .lg .me b{color:#5ac8fa}#mpCh form{display:flex;gap:6px;padding:6px}#mpCh input{flex:1;min-width:0;background:#111;color:#fff;border:1px solid #345;border-radius:8px;padding:8px;font-size:14px}#mpCh button{background:#007aff;color:#fff;border:0;border-radius:8px;padding:0 12px;font-weight:800}#mpFl{position:fixed;left:10px;bottom:120px;z-index:54;pointer-events:none;display:flex;flex-direction:column;gap:3px;max-width:60vw}#mpFl div{background:#000a;color:#fff;padding:4px 9px;border-radius:9px;font:13px Arial;animation:mpf 6s forwards}#mpFl b{color:#ffb400}@keyframes mpf{0%,80%{opacity:1}100%{opacity:0}}';document.head.appendChild(css);
const cb=document.createElement('div');cb.id='mpChB';cb.innerHTML='💬<i style="display:none"></i>';const cp=document.createElement('div');cp.id='mpCh';
cp.innerHTML='<div class="hd"><span id="mpChT">Chat</span><span id="mpChX" style="cursor:pointer">✕</span></div><div class="lg" id="mpLg"></div><form id="mpF"><input id="mpIn" maxlength="160" placeholder="Digite e envie…" autocomplete="off"><button>Enviar</button></form>';
const fl=document.createElement('div');fl.id='mpFl';document.body.append(cb,cp,fl);
// --- chat no celular: painel no TOPO (o teclado não cobre), altura segue a área visível, fonte 16px (iOS não dá zoom)
const css2=document.createElement('style');css2.textContent='#mpCh form{display:flex;gap:6px;padding:6px}#mpCh input{flex:1;min-width:0;-webkit-user-select:text;user-select:text;-webkit-appearance:none;touch-action:manipulation}@media (pointer:coarse),(max-height:560px){#mpCh{top:calc(var(--mpt,0px) + env(safe-area-inset-top,0px) + 6px)!important;right:62px!important;width:min(400px,calc(100vw - 84px))!important;max-height:calc(var(--mpvh,100vh) - 14px)}#mpCh .lg{height:auto!important;flex:1 1 auto;min-height:36px;max-height:min(170px,calc(var(--mpvh,100vh) - 104px))}#mpCh input{font-size:16px!important;padding:9px 10px!important}#mpCh button{padding:9px 12px!important;font-size:14px!important}#mpChB{top:calc(env(safe-area-inset-top,0px) + 76px)!important;width:48px!important;height:48px!important}}';document.head.appendChild(css2);
const mpIn=cp.querySelector('#mpIn');mpIn.setAttribute('enterkeyhint','send');mpIn.setAttribute('autocapitalize','sentences');mpIn.setAttribute('inputmode','text');
function fit(){const v=window.visualViewport;cp.style.setProperty('--mpvh',(v?v.height:innerHeight)+'px');cp.style.setProperty('--mpt',(v?v.offsetTop:0)+'px');cp.style.setProperty('--mpt',(v?v.offsetTop:0)+'px');document.documentElement.style.setProperty('--mpvh',(v?v.height:innerHeight)+'px');document.documentElement.style.setProperty('--mpt',(v?v.offsetTop:0)+'px')}
if(window.visualViewport){visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit)}addEventListener('resize',fit);fit();
mpIn.addEventListener('focus',()=>{fit();setTimeout(()=>{fit();window.scrollTo(0,0)},250)});
cp.querySelector('#mpLg').addEventListener('click',()=>mpIn.blur());
cp.querySelector('#mpF button').addEventListener('pointerdown',e=>e.preventDefault());// botão Enviar não fecha o teclado
['touchstart','touchend','pointerdown','mousedown','click'].forEach(ev=>cp.addEventListener(ev,e=>e.stopPropagation()));
['keydown','keyup','keypress'].forEach(ev=>cp.addEventListener(ev,e=>{e.stopPropagation();if(ev=='keydown'&&e.key=='Escape')chOpen(false)}));
function chOpen(o){CH.open=o;cp.style.display=o?'flex':'none';if(!o){try{document.activeElement&&document.activeElement.blur()}catch(e){}}else fit();if(o){MP.unread=0;for(const k in K)K[k]=0;setTimeout(()=>{if(!/Mobi|Android|iPhone/i.test(navigator.userAgent))document.getElementById('mpIn').focus()},50)}chatPaint()}
cb.onclick=()=>chOpen(!CH.open);cp.querySelector('#mpChX').onclick=()=>chOpen(false);
cp.querySelector('#mpF').onsubmit=e=>{e.preventDefault();const i=document.getElementById('mpIn'),t=i.value.trim();if(t){send({t:'chat',m:t});i.value=''}i.focus()};
function chatSys(t){MP.log.push({s:1,m:t});if(MP.log.length>60)MP.log.shift()}
function chatPaint(){cb.style.display=(MP.on&&MP.room)?'flex':'none';if(!MP.on&&CH.open)chOpen(false);const u=cb.querySelector('i');u.style.display=MP.unread?'block':'none';u.textContent=MP.unread;
 if(!CH.open)return;document.getElementById('mpChT').textContent='Chat · sala '+(MP.room?MP.room.code:'')+' · '+Object.keys(MP.players).length+' online';
 const lg=document.getElementById('mpLg');lg.innerHTML=MP.log.map(l=>l.s?'<div class="s">'+esc(l.m)+'</div>':'<div class="'+(l.me?'me':'')+'"><b>'+esc(l.n)+(l.dm?' (privado)':'')+':</b> '+esc(l.m)+'</div>').join('');lg.scrollTop=1e9}
function flash(m){if(CH.open)return;const d=document.createElement('div');d.innerHTML='<b>'+esc(m.nome)+':</b> '+esc(m.m);fl.appendChild(d);while(fl.children.length>4)fl.removeChild(fl.firstChild);setTimeout(()=>d.remove(),6200)}
// ---------- moedas do servidor, cargos (MOD/CEO) e teleporte ----------
const pend={};let rq=0;
function sreq(o,cb){return new Promise((ok,no)=>{if(!MP.on)return no(new Error('Sem conexão com o servidor'));const r=++rq;o.r=r;pend[r]=ok;setTimeout(()=>{if(pend[r]){delete pend[r];if(o.t==='adm'&&MP.on)MP.srvOk=false;no(new Error(o.t==='adm'?'O servidor do Render está com o server.js ANTIGO (não conhece o painel CEO). Troque o server.js por o da v4.17 e reinicie o servidor.':'O servidor não respondeu'))}},10000);send(o)})}
MP.coinSpend=n=>sreq({t:'cspend',n});
function coinSet(v){MP.coins=v;try{if(window.RPCOINS&&RPCOINS.set)RPCOINS.set(v)}catch(e){}}
const admReq=o=>{o.t='adm';return sreq(o)};
const stripTag=n=>String(n||'').replace(/^\[\w+\]\s*/,'').toLowerCase();
function admKeyOf(n){const m=LS('rpcc_admkeys')||{};if(m[n])return m[n];if(n=='moskitao'){try{const c=JSON.parse(localStorage.getItem('rpcc_ceo_v1')||'{}');return c['moskitao@online.rpcc']||Object.values(c)[0]||''}catch(e){}}return ''}
async function admAuto(){const n=SEL?stripTag(SEL.nome):'';if(n!='moskitao'&&n!='mrduck')return;const k=admKeyOf(n);if(k)admLogin(k,1)}
async function admLogin(k,silent){try{const r=await admReq({a:'auth',key:k});if(r.ok){MP.role=r.role;const m=LS('rpcc_admkeys')||{};m[stripTag(SEL.nome)]=k;LS('rpcc_admkeys',m);MP.admMsg='✅ Cargo ativo: '+r.role.toUpperCase();if(!silent)toast('✅ Cargo ativado')}else MP.admMsg='⚠ '+(r.m||'Falha')}catch(e){MP.admMsg='⚠ '+e.message}ui()}
async function ceoReady(){try{if(!MP.on){
  if(!SEL)return 'Você não está logado no modo Online. Entre com a conta Moskitao (botão ONLINE), espere aparecer ONLINE e tente de novo.';
  const wm=MP.wakeMax;MP.wakeMax=120000;try{await wake(sec=>{MP.genStat='⏳ Acordando o servidor… '+sec+'s (até 2 min)';try{MP.onGenStat&&MP.onGenStat(MP.genStat)}catch(_){}})}catch(e){MP.wakeMax=wm;MP.genStat='';return 'O servidor não respondeu em 2 minutos. Endereço tentado: '+url()+'/health — abra esse endereço no navegador; se não carregar, o servidor do Render está parado/fora do ar ou o endereço está errado.'}MP.wakeMax=wm;MP.genStat='';
  for(let i=0;i<40&&!MP.on;i++){if(i%10===0&&SEL&&url())try{connect()}catch(_){}await new Promise(r=>setTimeout(r,1000))}
  if(!MP.on)return 'O servidor acordou, mas a conexão online não abriu. Saia e entre de novo na conta Moskitao (ONLINE) e tente outra vez.'}
 if(MP.role!=='ceo'){const k=admKeyOf('moskitao');if(k)await admLogin(k,1);if(MP.role!=='ceo')return (MP.srvOk===false?'O servidor online está com versão antiga (suba o server.js v4.17 no Render)':(MP.admMsg||'Cargo CEO não ativo')+' — entre com a conta Moskitao e use o Painel 🛡️ no app Online para digitar a chave')}
return ''}catch(e){return e.message}}
MP.ceoReady=ceoReady;
MP.coinGive=async(nome,n)=>{try{const er=await ceoReady();if(er)return{ok:0,m:er};if(!Number.isInteger(n)||n<1||n>1e9)return{ok:0,m:'Quantidade inválida (inteiro de 1 a 1.000.000.000)'};
 if(!await mpModal({text:'🪙 Adicionar '+n.toLocaleString('pt-BR')+' moedas para "'+nome+'"?',ok:'DOAR'}))return{ok:0,m:'Cancelado'};
 const r=await admReq({a:'coins',op:'add',nome,n,cf:1});return r.a=='coins'?{ok:1,m:'✅ '+r.m+' (saldo '+r.v.toLocaleString('pt-BR')+')'}:{ok:0,m:r.m}}catch(e){return{ok:0,m:e.message}}};
MP.vipAdm=async(op,nome,tier,car)=>{try{const er=await ceoReady();if(er)return{ok:0,m:er};
 if(op!=='get'&&!await mpModal({text:(op==='rem'?'Remover o VIP de':'Liberar '+tier.toUpperCase()+' para')+' "'+nome+'"?',ok:'CONFIRMAR'}))return{ok:0,m:'Cancelado'};
 const r=await admReq({a:'vip',op,nome,tier,car,cf:1});return r.a=='vip'?{ok:1,m:r.m||'',v:r.v,nome:r.nome}:{ok:0,m:r.m}}catch(e){return{ok:0,m:e.message}}};
function tpBox(por){let n=0;const go=()=>{if(typeof st!=='undefined'&&(st=='run'||MP.race)&&n++<40){setTimeout(go,1500);return}
  if(typeof toBoxIn==='function'){if(typeof st!=='undefined'&&st=='run')return;toBoxIn();toast('🛡️ '+(por||'Staff')+' levou você para o box')}};go()}
async function admAct(a,id){const D=PH.srv=PH.srv||{},nome=(D.admN||'').trim();
 const need=()=>{if(!nome){MP.admMsg='⚠ Digite ou escolha o nome do jogador';ui();return false}return true};
 try{
  if(a=='admkey'){const k=(D.admK||'').trim();if(!k){MP.admMsg='⚠ Digite a chave';ui();return}await admLogin(k);return}
  if(a=='admpick'){D.admN=id;ui();return}
  if(a=='admpl'){const r=await admReq({a:'players'});MP.admPl=r.l||[];MP.admMsg='👥 '+MP.admPl.length+' jogador(es) online';ui();return}
  if(a=='admtp'){if(!need())return;const r=await admReq({a:'tp',nome});MP.admMsg=r.a=='ok'?'✅ '+r.m:'⚠ '+r.m}
  else if(a=='admban'){if(!need())return;const mo=(D.admM||'').trim();if(!await mpModal({text:'🔨 Banir "'+nome+'"?'+(mo?'\nMotivo: '+mo:'')+'\n\nA conta não conseguirá mais entrar.',ok:'BANIR'}))return;const r=await admReq({a:'ban',nome,cf:1,motivo:mo});MP.admMsg=r.a=='ok'?'✅ '+r.m:'⚠ '+r.m}
  else if(a=='admunban'){if(!need())return;const r=await admReq({a:'unban',nome});MP.admMsg=r.a=='ok'?'✅ '+r.m:'⚠ '+r.m}
  else if(a=='admbans'){const r=await admReq({a:'bans'});MP.admBans=r.l||[];MP.admMsg='🚫 '+MP.admBans.length+' banido(s)'}
  else if(a=='admget'){if(!need())return;const r=await admReq({a:'coins',op:'get',nome});MP.admMsg=r.a=='coins'?'🪙 '+r.nome+' tem '+r.v.toLocaleString('pt-BR')+' moedas':'⚠ '+r.m}
  else if(a=='admadd'){if(!need())return;const n=Number((D.admC||'').trim());if(!Number.isInteger(n)||n<1||n>1e9){MP.admMsg='⚠ Quantidade inválida (inteiro de 1 a 1.000.000.000)';ui();return}
   if(!await mpModal({text:'🪙 Adicionar '+n.toLocaleString('pt-BR')+' moedas para "'+nome+'"?',ok:'ADICIONAR'}))return;const r=await admReq({a:'coins',op:'add',nome,n,cf:1});MP.admMsg=r.a=='coins'?'✅ '+r.m+' (saldo '+r.v.toLocaleString('pt-BR')+')':'⚠ '+r.m}
  else if(a=='admlog'){const r=await admReq({a:'log'});MP.admLog=r.l||null;MP.admMsg=r.a=='log'?'📋 Últimas ações':'⚠ '+r.m}
 }catch(e){MP.admMsg='⚠ '+e.message}ui()}
function admCard(D){const inp=(f,ph,t)=>'<input data-f="'+f+'" type="'+(t||'text')+'" placeholder="'+ph+'" value="'+esc(D[f]||'')+'" autocomplete="off" style="width:100%;margin-top:6px;padding:9px;border-radius:8px;background:#111;color:#fff;box-sizing:border-box;border:1px solid #345">';
 const b=(a,t,c)=>'<button class="btn '+(c||'s')+'" style="flex:1 1 45%" data-act="'+a+'">'+t+'</button>';
 let h='<div class="card"><h3>🛡️ Painel '+(MP.role=='ceo'?'CEO':MP.role=='mod'?'MOD':'de cargo')+'</h3>';
 if(!MP.role)return h+'<small>Digite a chave do cargo para ativar os comandos.</small>'+inp('admK','Chave do cargo','password')+'<div class="row" style="margin-top:6px">'+b('admkey','🔑 Ativar','g')+'</div>'+(MP.admMsg?'<small>'+esc(MP.admMsg)+'</small>':'')+'</div>';
 h+='<small>'+esc(MP.admMsg||'Escolha o jogador:')+'</small>'+inp('admN','Nome do jogador');
 const pl=Object.values(MP.players).filter(p=>p.id!=MP.me).concat((MP.admPl||[]).filter(x=>x.id!=MP.me&&!MP.players[x.id]));
 h+='<div class="row" style="flex-wrap:wrap;margin-top:6px">'+pl.slice(0,24).map(p=>'<button class="btn s" style="flex:0 0 auto;padding:5px 9px" data-act="admpick" data-id="'+esc(stripTag(p.nome||p.n))+'">'+esc(stripTag(p.nome||p.n))+'</button>').join('')+'</div>';
 h+='<div class="row" style="flex-wrap:wrap;margin-top:6px">'+b('admpl','🔄 Todos online')+b('admtp','📦 Levar ao box','g')+'</div>';
 h+=inp('admM','Motivo do banimento (opcional)')+'<div class="row" style="flex-wrap:wrap;margin-top:6px">'+b('admban','🔨 Banir')+b('admunban','♻ Desbanir')+b('admbans','🚫 Ver banidos')+'</div>';
 if(MP.admBans)h+='<small>'+(MP.admBans.map(x=>esc(x.nome)+(x.motivo?' ('+esc(x.motivo)+')':'')).join(', ')||'Ninguém banido')+'</small>';
 if(MP.role=='ceo'){h+='<h3 style="margin-top:10px">🪙 Moedas</h3>'+inp('admC','Quantidade de moedas','number')+'<div class="row" style="flex-wrap:wrap;margin-top:6px">'+b('admget','🔎 Consultar')+b('admadd','➕ Adicionar','g')+b('admlog','📋 Registro')+'</div>';
  if(MP.admLog)h+='<small style="display:block;max-height:120px;overflow:auto">'+MP.admLog.map(e=>new Date(e.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' · '+esc(e.por)+' · '+esc(e.act)+(e.alvo?' → '+esc(e.alvo):'')+(e.det?' ('+esc(e.det)+')':'')).join('<br>')+'</small>'}
 return h+'</div>'}
// ---------- app "Online" no celular do jogo ----------
window.phOnline=function(){const D=PH.srv=PH.srv||{},s=MP.state;
 let h=hdr('Online')+'<div class="lst">';
 const inp=(f,ph,t,v)=>'<input data-f="'+f+'" type="'+(t||'text')+'" placeholder="'+ph+'" value="'+esc(v||'')+'" autocomplete="off" style="width:100%;margin-top:6px;padding:9px;border-radius:8px;background:#111;color:#fff;box-sizing:border-box;border:1px solid #345">';
 if(!SEL){
  h+='<div class="card"><h3>🌐 Jogar online</h3><small>O modo local continua funcionando sem conta. Entrando aqui, seu progresso é salvo no servidor e você joga com outras pessoas em tempo real.</small>'+
   inp('mpN','Nome de usuário','text',D.mpN)+inp('mpP','Senha','password',D.mpP)+
   '<div class="row" style="margin-top:8px"><button class="btn g" data-act="mpin">Entrar</button><button class="btn" data-act="mpreg">Criar conta</button></div>'+(MP.err?'<small style="color:#c00">'+esc(MP.err)+'</small>':'')+'</div>'}
 else{
  const col=s=='online'?'#34c759':s=='desconectado'?'#c00':'#ff9f0a';
  h+='<div class="card"><h3>👤 '+esc(SEL.nome)+'</h3><small>Servidor: <b style="color:'+col+'">'+s+'</b>'+(MP.on?' · ping '+Math.round(MP.rtt)+' ms':'')+' · Salvamento: '+(MP.sync||'ok')+'</small>'+(MP.err?'<small style="color:#c00">'+esc(MP.err)+'</small>':'')+
   '<small>Enviando: '+MP.sent+' pacotes · Recebendo: '+MP.recv+' · Jogadores visíveis: '+[...RM.values()].filter(x=>x.g.visible).length+'</small><div class="row"><button class="btn s" data-act="mpsave">☁️ Salvar agora</button><button class="btn s" data-act="mpout">Sair (modo local)</button></div>'+(kicked?'<div class="row"><button class="btn g" data-act="mpre">Reconectar aqui</button></div>':'')+'</div>';
  if(MP.room){
   h+='<div class="card"><h3>🚪 Sala: '+MP.room.code+'</h3><small>'+(MP.room.pub?'Cidade pública — qualquer jogador pode entrar.':'Sala privada — passe este código aos amigos.')+'</small>'+
    '<div class="row"><button class="btn g" data-act="mpnew">Criar sala privada</button>'+(MP.room.pub?'':'<button class="btn s" data-act="mppub">Voltar à Cidade</button>')+'</div>'+
    inp('mpC','Código da sala (5 letras)','text',D.mpC)+'<div class="row" style="margin-top:6px"><button class="btn" data-act="mpjoin">Entrar pelo código</button></div></div>';
   const L=Object.values(MP.players);
   h+='<div class="card"><h3>👥 Jogadores ('+L.length+')</h3>'+L.map(p=>'<div class="row" style="align-items:center;justify-content:space-between"><span>'+(p.id==MP.me?'⭐ ':p.on?'🟢 ':'⚪ ')+esc(p.nome)+(CARSPEC[p.car]?' <small>· '+esc(CARSPEC[p.car].name)+'</small>':'')+'</span>'+(p.id!=MP.me&&p.on?'<button class="btn" style="flex:0 0 auto;padding:6px 10px" data-act="mpch" data-id="'+p.id+'">🏁 Desafiar</button>':'')+'</div>').join('')+
    '<button class="btn s" data-act="mpchat" style="margin-top:6px">💬 Abrir chat</button></div>'}
  if(/^(moskitao|mrduck)$/.test(stripTag(SEL.nome)))h+=admCard(D)}
 return h+'</div>'};
window.MPact=async function(a,id){const D=PH.srv=PH.srv||{};MP.tt=0;
 try{
  if(a=='mpin'||a=='mpreg'){MP.err='';if(D.mpS!==undefined)LS('rpcc_srv',String(D.mpS).trim().replace(/\/+$/,''));kicked=0;await auth(a=='mpin'?'login':'register',(D.mpN||'').trim(),D.mpP||'')}
  else if(a=='mpout'){logoutOnline();toast('Modo local ativado')}
  else if(a=='mpsave'){await pushSave(false);toast('☁️ Progresso salvo')}
  else if(a=='mpre'){kicked=0;tries=0;connect()}
  else if(a=='mpnew')send({t:'new'});else if(a=='mppub')send({t:'leave'});
  else if(a=='mpjoin')send({t:'room',code:(D.mpC||'').trim()});
  else if(a=='mpch')send({t:'ch',to:+id});
  else if(a=='mpchat'){phClose();chOpen(true)}
  else if(a.slice(0,3)=='adm'){await admAct(a,id);return}
 }catch(e){MP.err=(e&&e.message)||'Falha';if(/fetch|Failed|Network/i.test(MP.err))MP.err='Não consegui falar com o servidor. Confira o endereço.'}
 ui()};
// ---------- início ----------
if(SEL&&url()){MP.state='conectando';connect();api('/api/save','GET',null,SEL.token).then(j=>syncSave(j.save)).catch(e=>{if(e.status==401)logoutOnline(true)})}

// ---- quantidade de jogadores online (selo no canto, atualiza a cada 20 s enquanto a conta está logada) ----
(function(){const B=document.createElement('div');B.id='onCnt';B.style.cssText='position:fixed;left:calc(50% + 74px);top:2px;z-index:2147482000;background:#000a;color:#7dff8a;font:700 11px/1.2 ui-monospace,Menlo,Consolas,monospace;padding:2px 7px;border-radius:7px;border:1px solid #ffffff33;white-space:nowrap;display:none;pointer-events:none';document.body.appendChild(B);
 async function poll(){try{if(document.hidden||!SEL||!url()){B.style.display='none';return}const r=await fetch(url()+'/health',{cache:'no-store'});const j=await r.json();const n=(j.jogando!==undefined?j.jogando:j.online);if(typeof n==='number'){MP.nOn=n;B.textContent='🟢 '+n+' online';B.style.display='block'}}catch(_){B.style.display='none'}}
 MP.countNow=poll;setInterval(poll,20000);setTimeout(poll,4000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})})();


// ---------- VIP (vem do servidor; o CEO libera pelo nick) ----------
function vipApply(v){try{MP.vip=v||null;if(typeof SV==='undefined'||!v)return;let ch=0;SV.vipTmp=SV.vipTmp||{};
 const act=v.active?v.cars||[]:[];
 for(const id of act){if(typeof CARSPEC!=='undefined'&&!CARSPEC[id])continue;if(!SV.own.includes(id)){SV.own.push(id);ch=1;if(!v.perm)SV.vipTmp[id]=1}else if(v.perm&&SV.vipTmp[id]){delete SV.vipTmp[id]}}
 for(const id of Object.keys(SV.vipTmp)){if(v.perm&&act.includes(id)){delete SV.vipTmp[id];continue}
  if(!act.includes(id)){delete SV.vipTmp[id];const k=SV.own.indexOf(id);if(k>=0&&SV.own.length>1){SV.own.splice(k,1);ch=1;if(SV.cur===id)SV.cur=SV.own[0]}}}
 if(ch){svSave();try{typeof phRefresh==='function'&&phRefresh()}catch(e){}toast(v.active?'💎 '+v.n+': carro VIP na sua garagem!':'⌛ Seu VIP acabou: o carro VIP saiu da garagem')}
 if(v.cash>0)send({t:'vipclaim'})}catch(e){console.warn('vip',e)}}
function vipCash(m){try{if(typeof SV==='undefined')return;SV.vipDone=SV.vipDone||[];
 if(!SV.vipDone.includes(m.id)&&m.n>0){SV.cash+=m.n;SV.vipDone.push(m.id);if(SV.vipDone.length>20)SV.vipDone.shift();svSave();try{typeof phCash==='function'&&phCash()}catch(e){}toast('💎 VIP: +R$ '+Math.floor(m.n).toLocaleString('pt-BR')+' na sua conta')}
 send({t:'vipack',id:m.id})}catch(e){console.warn('vipc',e)}}
// pré-aquecimento: o Render grátis dorme; ao abrir o jogo já "cutuca" o servidor para ele ir acordando enquanto a pessoa navega.
setTimeout(()=>{try{const u=url();if(u&&/^https:\/\//.test(u))fetch(u+'/health',{cache:'no-store',mode:'no-cors'}).catch(()=>{})}catch(_){}},2500);
})();
