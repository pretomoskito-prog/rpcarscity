'use strict';
// RPcarsCity - servidor multiplayer. Node >= 18, SEM dependências.
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path');
const PORT=+process.env.PORT||8080,DATA=process.env.DATA_DIR||path.join(__dirname,'data'),ORIGIN=process.env.ALLOWED_ORIGIN||'*';
const TICK=100,HOLD=20000,MAXROOM=24,MAXPUB=40;
fs.mkdirSync(DATA,{recursive:true});
// ---------- armazenamento ----------
const FILE=path.join(DATA,'db.json');let DB={users:{},saves:{}};
try{DB=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch(e){}
DB.bans=DB.bans||{};DB.vip=DB.vip||{};DB.coins=DB.coins||{};DB.log=DB.log||[];DB.users=DB.users||{};DB.saves=DB.saves||{};
process.on('uncaughtException',e=>console.error('[erro]',e&&e.stack||e));
let dirty=0;function flush(){if(!dirty)return;dirty=0;const t=FILE+'.tmp';fs.writeFileSync(t,JSON.stringify(DB));fs.renameSync(t,FILE)}
setInterval(flush,3000).unref();process.on('SIGTERM',()=>{flush();process.exit(0)});process.on('SIGINT',()=>{flush();process.exit(0)});
const key=n=>String(n).trim().toLowerCase();
// ---------- cargos (MOD/CEO): protegidos NO SERVIDOR ----------
// Só as contas moskitao (CEO) e mrduck (MOD) podem ter cargo, e só depois de provar a CHAVE do cargo.
// Hash = sha256('rpcc-ceo|'+chave) / sha256('rpcc-mod|'+chave). Pode trocar pelas variáveis CEO_KEY_SHA / MOD_KEY_SHA no Render.
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
const ROLEH={ceo:process.env.CEO_KEY_SHA||'a76cf29e8e79c37e345adf1d1ddac362ca5a2cbb4e8ce1991b0e77deeddad9fb',mod:process.env.MOD_KEY_SHA||'4997f4d13906a703a5e1b1b55d864e72d209859fae1446bef1cafe6b318e0f5b'};
const ROLEOF={moskitao:'ceo',mrduck:'mod'},TAG={ceo:'[CEO] ',mod:'[MOD] '};
function okKey(role,k){if(!ROLEH[role]||typeof k!='string'||k.length>80)return false;const a=Buffer.from(sha('rpcc-'+role+'|'+k)),b=Buffer.from(ROLEH[role]);return a.length==b.length&&crypto.timingSafeEqual(a,b)}
const NPCSEED=+process.env.NPC_SEED||20261213;
function logA(p,act,alvo,det){DB.log.push({t:Date.now(),por:p.nome,cargo:p.role,act,alvo:alvo||'',det:det||''});if(DB.log.length>500)DB.log.splice(0,DB.log.length-500);dirty=1;console.log('[adm]',p.nome,act,alvo||'',det||'')}
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const TOK=new Map();// token -> user key
function mkTok(k){const t=crypto.randomBytes(24).toString('hex');TOK.set(t,{k,exp:Date.now()+30*864e5});return t}
function tokUser(t){const o=TOK.get(t);if(!o||o.exp<Date.now())return null;return o.k}
// persistir tokens (reiniciar o servidor não desloga ninguém)
const TF=path.join(DATA,'tok.json');try{for(const [t,o] of Object.entries(JSON.parse(fs.readFileSync(TF,'utf8'))))TOK.set(t,o)}catch(e){}
function saveTok(){try{fs.writeFileSync(TF,JSON.stringify(Object.fromEntries(TOK)))}catch(e){}}
const rl=new Map();function limit(ip,n=30,w=60000){const now=Date.now(),a=(rl.get(ip)||[]).filter(t=>now-t<w);a.push(now);rl.set(ip,a);return a.length>n}
setInterval(()=>{const n=Date.now();for(const [k,a] of rl)if(!a.length||n-a[a.length-1]>60000)rl.delete(k)},60000).unref();
// ---------- HTTP ----------
function body(req){return new Promise((ok,no)=>{let b='';req.on('data',c=>{b+=c;if(b.length>2e6){no(new Error('grande'));req.destroy()}});req.on('end',()=>{try{ok(b?JSON.parse(b):{})}catch(e){no(e)}});req.on('error',no)})}
function send(res,c,o){res.writeHead(c,{'Content-Type':'application/json','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'Content-Type,Authorization','Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS','Cache-Control':'no-store'});res.end(JSON.stringify(o))}
// ---------- VIP (liberado SÓ pelo CEO, validado aqui no servidor) ----------
// Prata: +R$20 mil/dia + carro VIP enquanto durar (30 dias). Ouro: +R$100 mil/dia + carro especial por 30 dias.
// Diamante: R$1 milhão na conta (uma vez) + 1 carro premium PERMANENTE + tag [VIP] no nick.
const CARIDS=['chevette','voyage','civic','z370','p206','a3','r35','r8','lambo','r34','gtrn','m517','divo','logan','zenvo','hoon','kart'];
const VIPS={prata:{n:'VIP Prata',daily:20000,days:30,cars:['civic']},ouro:{n:'VIP Ouro',daily:100000,days:30,cars:['r35']},diamante:{n:'VIP Diamante',daily:0,days:0,cash:1000000,cars:['lambo']}};
const dayKey=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);// dia de Brasília
function vipAct(k){const v=DB.vip[k];return v&&(!v.ate||v.ate>Date.now())?v:null}
function vipPub(k){const v=DB.vip[k];if(!v)return null;const a=!!vipAct(k);return{tier:v.tier,n:(VIPS[v.tier]||{}).n||v.tier,active:a,ate:v.ate||0,perm:v.ate?0:1,cars:a?v.cars:[],cash:(v.cashDue||0)+(v.fl?v.fl.n:0)}}
function vipDaily(k){const v=vipAct(k);if(!v)return;const d=(VIPS[v.tier]||{}).daily||0;if(d&&v.last!==dayKey()){v.last=dayKey();v.cashDue=(v.cashDue||0)+d;dirty=1}}
function vipPush(p){if(p&&p.ws&&p.ws.open){vipDaily(p.k);const v=vipPub(p.k);if(v)p.ws.send({t:'vip',v})}}
setInterval(()=>{for(const p of PLAYERS.values())vipPush(p)},5*60*1000).unref();
const srv=http.createServer(async(req,res)=>{
 const ip=req.headers['x-forwarded-for']?String(req.headers['x-forwarded-for']).split(',')[0].trim():req.socket.remoteAddress;
 if(req.method=='OPTIONS')return send(res,204,{});
 const u=req.url.split('?')[0];
 try{
  if(u=='/'||u=='/health')return send(res,200,{ok:1,nome:'RPcarsCity',adm:1,v:'4.24',jogando:[...PLAYERS.values()].filter(q=>q.ws&&q.ws.open).length,online:[...ROOMS.values()].reduce((a,r)=>a+r.m.size,0),salas:ROOMS.size});
  if(u=='/api/register'&&req.method=='POST'){
   if(limit(ip,10))return send(res,429,{erro:'Muitas tentativas, aguarde 1 minuto'});
   const b=await body(req),n=String(b.nome||'').trim(),p=String(b.senha||'');
   const rsv=ROLEOF[key(n)];if(rsv&&!okKey(rsv,String(b.chave||'')))return send(res,403,{erro:'Este nome é reservado (cargo). Informe a chave do cargo.'});
   if(!/^[\wÀ-ÿ .-]{3,16}$/.test(n))return send(res,400,{erro:'Nome: 3 a 16 letras/números'});
   if(p.length<4||p.length>64)return send(res,400,{erro:'Senha: mínimo 4 caracteres'});
   const k=key(n);if(DB.users[k])return send(res,409,{erro:'Esse nome já existe'});
   const salt=crypto.randomBytes(16).toString('hex');DB.users[k]={nome:n,salt,h:hash(p,salt),criado:Date.now()};if(rsv)DB.users[k].role=rsv;dirty=1;flush();
   const t=mkTok(k);saveTok();return send(res,200,{token:t,nome:n,save:null});}
  if(u=='/api/login'&&req.method=='POST'){
   if(limit(ip,15))return send(res,429,{erro:'Muitas tentativas, aguarde 1 minuto'});
   const b=await body(req),k=key(b.nome||''),U=DB.users[k];
   if(U&&DB.bans[k])return send(res,403,{erro:'Conta banida'+(DB.bans[k].motivo?': '+DB.bans[k].motivo:'')});
   if(!U||!crypto.timingSafeEqual(Buffer.from(hash(String(b.senha||''),U.salt)),Buffer.from(U.h)))return send(res,401,{erro:'Nome ou senha incorretos'});
   const t=mkTok(k);saveTok();return send(res,200,{token:t,nome:U.nome,save:DB.saves[k]||null});}
  if(u=='/api/save'){
   const k=tokUser((req.headers.authorization||'').replace(/^Bearer /,''));if(!k)return send(res,401,{erro:'Sessão expirada'});
   if(req.method=='GET')return send(res,200,{save:DB.saves[k]||null});
   if(req.method=='PUT'){
    const b=await body(req),s=b.save;if(!s||typeof s!='object')return send(res,400,{erro:'save inválido'});
    const cur=DB.saves[k];
    // proteção contra sobrescrita por dispositivo desatualizado
    if(cur&&b.base!==undefined&&b.base!==null&&cur.rev!==b.base&&!b.force)return send(res,409,{erro:'conflito',save:cur});
    const rev=(cur?cur.rev:0)+1;DB.saves[k]={rev,t:Date.now(),data:s};dirty=1;return send(res,200,{rev});}
  }
  send(res,404,{erro:'não encontrado'});
 }catch(e){send(res,400,{erro:'requisição inválida'})}
});
// ---------- WebSocket (RFC 6455) ----------
const GUID='258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
function frame(op,buf){const n=buf.length;let h;if(n<126)h=Buffer.from([0x80|op,n]);else if(n<65536){h=Buffer.alloc(4);h[0]=0x80|op;h[1]=126;h.writeUInt16BE(n,2)}else{h=Buffer.alloc(10);h[0]=0x80|op;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}return Buffer.concat([h,buf])}
class WS{constructor(sock){this.s=sock;this.buf=Buffer.alloc(0);this.open=true;this.onmsg=()=>{};this.onclose=()=>{};this.frag=null;
 sock.on('data',d=>{this.buf=Buffer.concat([this.buf,d]);if(this.buf.length>1e6)return this.close();this.parse()});
 sock.on('close',()=>this.end());sock.on('error',()=>this.end());sock.setNoDelay(true)}
 parse(){for(;;){const b=this.buf;if(b.length<2)return;const op=b[1]&0x7f;let len=op,o=2;const fin=b[0]&0x80,code=b[0]&15,mask=b[1]&0x80;
  if(len==126){if(b.length<4)return;len=b.readUInt16BE(2);o=4}else if(len==127){if(b.length<10)return;len=Number(b.readBigUInt64BE(2));o=10}
  if(len>262144)return this.close();if(!mask)return this.close();if(b.length<o+4+len)return;
  const m=b.slice(o,o+4),p=Buffer.from(b.slice(o+4,o+4+len));for(let i=0;i<len;i++)p[i]^=m[i&3];this.buf=b.slice(o+4+len);
  if(code==8){this.close();return}if(code==9){this.raw(10,p);continue}if(code==10)continue;
  if(code==1||code==0){if(code==1)this.frag=[];if(this.frag)this.frag.push(p);if(fin&&this.frag){const t=Buffer.concat(this.frag).toString('utf8');this.frag=null;try{this.onmsg(t)}catch(e){console.error(e)}}}}}
 raw(op,p){if(this.open)try{this.s.write(frame(op,p))}catch(e){}}
 send(o){if(this.open&&this.s.writableLength<512*1024)try{this.s.write(frame(1,Buffer.from(typeof o=='string'?o:JSON.stringify(o))))}catch(e){}}
 close(){if(this.open){try{this.s.write(frame(8,Buffer.alloc(0)))}catch(e){}this.s.end()}this.end()}
 end(){if(!this.open)return;this.open=false;try{this.s.destroy()}catch(e){}this.onclose()}}
srv.on('upgrade',(req,sock)=>{
 const url=new URL(req.url,'http://x');if(url.pathname!='/ws'||!req.headers['sec-websocket-key']){sock.destroy();return}
 sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(req.headers['sec-websocket-key']+GUID).digest('base64')+'\r\n\r\n');
 const ws=new WS(sock);ws.alive=1;newConn(ws,url.searchParams.get('token')||'',url.searchParams.get('sid')||'')});
setInterval(()=>{for(const p of PLAYERS.values())if(p.ws&&p.ws.open){if(!p.ws.alive)p.ws.close();else{p.ws.alive=0;p.ws.raw(9,Buffer.alloc(0))}}},15000).unref();
// ---------- salas e jogadores ----------
const ROOMS=new Map(),PLAYERS=new Map();// PLAYERS: user key -> player
let NID=1;
function room(code){let r=ROOMS.get(code);if(!r){r={code,pub:code=='CIDADE',m:new Map(),races:new Map()};ROOMS.set(code,r)}return r}
function bc(r,o,except){const s=JSON.stringify(o);for(const p of r.m.values())if(p!==except&&p.ws&&p.ws.open)p.ws.send(s)}
function dn(p){const u=DB.users[p.k],v=vipAct(p.k);return (u&&u.role?TAG[u.role]:(v&&v.tier=='diamante'?'[VIP] ':''))+p.nome}
function roster(r){return [...r.m.values()].map(p=>({id:p.id,nome:dn(p),car:p.car,on:p.ws&&p.ws.open?1:0}))}
function code(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';for(;;){let c='';for(let i=0;i<5;i++)c+=A[crypto.randomInt(A.length)];if(!ROOMS.has(c))return c}}
function joinRoom(p,c){
 c=String(c||'CIDADE').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8)||'CIDADE';
 const existing=ROOMS.get(c);if(c!='CIDADE'&&!existing){return 'Sala não existe'}
 const r=room(c);if(r.m.size>=(r.pub?MAXPUB:MAXROOM)&&!r.m.has(p.k))return 'Sala cheia';
 leaveRoom(p,1);p.room=r;r.m.set(p.k,p);
 p.ws.send({t:'room',code:r.code,pub:r.pub,eu:p.id,players:roster(r)});
 bc(r,{t:'join',p:{id:p.id,nome:dn(p),car:p.car,on:1}},p);return null}
function leaveRoom(p,silent){const r=p.room;if(!r)return;r.m.delete(p.k);p.room=null;
 for(const [id,R] of r.races)if(R.a==p.id||R.b==p.id)endRace(r,id,'abandono',p.id);
 if(!silent||1)bc(r,{t:'leave',id:p.id});
 if(!r.m.size&&!r.pub)ROOMS.delete(r.code)}
function newConn(ws,token,sid){
 const k=tokUser(token);if(!k){ws.send({t:'erro',m:'auth'});ws.close();return}
 const U=DB.users[k];if(!U){ws.send({t:'erro',m:'auth'});ws.close();return}
 if(DB.bans[k]){ws.send({t:'ban',m:'Conta banida'+(DB.bans[k].motivo?': '+DB.bans[k].motivo:'')});ws.close();return}
 let p=PLAYERS.get(k);
 if(p&&p.ws&&p.ws.open){p.ws.send({t:'kick',m:'Conta aberta em outro dispositivo'});const o=p.ws;p.ws=null;o.close()}// 1 conexão por conta
 const re=!!p;
 if(!p){p={k,id:NID++,nome:U.nome,car:'chevette',x:0,z:20,h:0,v:0,y:0,seq:0,room:null,ws:null,chat:[],lastChat:0};PLAYERS.set(k,p)}
 clearTimeout(p.hold);p.ws=ws;
 ws.onmsg=t=>onMsg(p,ws,t);
 ws.onclose=()=>{if(p.ws!==ws)return;p.ws=null;if(p.room)bc(p.room,{t:'off',id:p.id},p);
  p.hold=setTimeout(()=>{if(!p.ws){leaveRoom(p);PLAYERS.delete(p.k)}},HOLD)};
 ws.send({t:'hello',id:p.id,nome:dn(p),re:re?1:0,srvT:Date.now(),ns:NPCSEED,moedas:DB.coins[k]||0});vipPush(p);
 if(p.room){// reconexão: volta pra mesma sala
  p.room.m.set(p.k,p);ws.send({t:'room',code:p.room.code,pub:p.room.pub,eu:p.id,players:roster(p.room),re:1});bc(p.room,{t:'on',id:p.id},p)}
 else joinRoom(p,'CIDADE')}
const num=(v,a,b,d=0)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d};
function onMsg(p,ws,txt){
 ws.alive=1;let m;try{m=JSON.parse(txt)}catch(e){return}if(!m||typeof m.t!='string')return;
 const now=Date.now();
 if(now-(p.w0||0)>1000){p.w0=now;p.wc=0}if(++p.wc>80)return;// anti-flood
 switch(m.t){
  case 's':{// estado do jogador (descarta pacotes antigos/duplicados)
   const sq=m.q|0;if(sq<=p.seq&&p.seq-sq<1000)return;p.seq=sq;
   const nx=num(m.x,-4000,4000),nz=num(m.z,-4000,4000);
   p.x=nx;p.z=nz;p.h=num(m.h,-10,10);p.v=num(m.v,-200,200);p.y=num(m.y,-5,200);p.ped=m.pd?1:0;p.fx=m.fx?1:0;
   if(typeof m.c=='string'&&m.c.length<24&&m.c!=p.car){p.car=m.c;if(p.room)bc(p.room,{t:'car',id:p.id,car:p.car},p)}
   p.ts=now;break}
  case 'adm':onAdm(p,ws,m);break;
  case 'cspend':{const n=Math.floor(+m.n);const cur=DB.coins[p.k]||0;
   if(!(n>=1)||n>1e9||n>cur){ws.send({t:'coin',v:cur,r:m.r,err:'Saldo de moedas insuficiente'});break}
   DB.coins[p.k]=cur-n;dirty=1;ws.send({t:'coin',v:cur-n,r:m.r,ok:1,sp:n});break}
  case 'vip?':vipPush(p);break;
  case 'vipclaim':{const v=DB.vip[p.k];if(!v)break;if(!v.fl&&(v.cashDue||0)>0){v.fl={id:crypto.randomBytes(6).toString('hex'),n:v.cashDue};v.cashDue=0;dirty=1}
   if(v.fl)ws.send({t:'vipcash',id:v.fl.id,n:v.fl.n});break}
  case 'vipack':{const v=DB.vip[p.k];if(v&&v.fl&&v.fl.id===m.id){v.fl=null;dirty=1}vipPush(p);break}
  case 'coin?':ws.send({t:'coin',v:DB.coins[p.k]||0});break;
  case 'ping':ws.send({t:'pong',c:m.c,s:now});break;
  case 'room':{const e=joinRoom(p,m.code);if(e)ws.send({t:'erro',m:e});break}
  case 'new':{const c=code();room(c);joinRoom(p,c);break}
  case 'leave':joinRoom(p,'CIDADE');break;
  case 'chat':{if(!p.room)return;let tx=String(m.m||'').replace(/[\u0000-\u001f]/g,'').trim().slice(0,160);if(!tx)return;
   if(now-p.lastChat<700){ws.send({t:'erro',m:'Devagar no chat'});return}p.lastChat=now;
   if(m.to){const q=[...p.room.m.values()].find(x=>x.id==m.to);if(q){const o={t:'chat',id:p.id,nome:dn(p),m:tx,dm:1};ws.send(o);if(q.ws)q.ws.send(o)}}
   else bc(p.room,{t:'chat',id:p.id,nome:dn(p),m:tx});break}
  // ---- corrida entre jogadores ----
  case 'ch':{if(!p.room)return;const q=[...p.room.m.values()].find(x=>x.id==m.to);if(!q||q===p||!q.ws)return;
   for(const R of p.room.races.values())if([R.a,R.b].includes(p.id)||[R.a,R.b].includes(q.id)){ws.send({t:'erro',m:'Jogador ocupado em outra corrida'});return}
   const id=NID++;p.room.races.set(id,{id,a:p.id,b:q.id,st:'conv',t:now,res:{}});
   q.ws.send({t:'ch',rid:id,de:p.id,nome:dn(p)});ws.send({t:'chok',rid:id,to:q.id,nome:dn(q)});
   setTimeout(()=>{const R=p.room&&p.room.races.get(id);if(R&&R.st=='conv')endRace(p.room,id,'sem resposta')},20000);break}
  case 'ac':{if(!p.room)return;const R=p.room.races.get(m.rid|0);if(!R||R.b!=p.id||R.st!='conv')return;
   if(m.ok){R.st='go';R.go=now+6000;const info={t:'race',rid:R.id,a:R.a,b:R.b,go:R.go,srvT:now};bc(p.room,info);
    R.to=setTimeout(()=>{if(p.room&&p.room.races.has(R.id))endRace(p.room,R.id,'tempo esgotado')},120000)}
   else endRace(p.room,R.id,'recusou');break}
  case 'fin':{if(!p.room)return;const R=p.room.races.get(m.rid|0);if(!R||R.st!='go'||(R.a!=p.id&&R.b!=p.id)||R.res[p.id]!==undefined)return;
   R.res[p.id]=m.dq?-1:num(m.et,1,300,999);
   if(R.res[R.a]!==undefined&&R.res[R.b]!==undefined)endRace(p.room,R.id,'fim');
   else bc(p.room,{t:'rfin',rid:R.id,id:p.id,et:R.res[p.id]});break}
 }}
function onAdm(p,ws,m){
 const rep=o=>ws.send(Object.assign({t:'adm',r:m.r},o));
 if(m.a=='auth'){const role=ROLEOF[p.k];if(limit('adm'+p.k,6,60000))return rep({a:'auth',ok:0,m:'Muitas tentativas, aguarde'});
  if(!role||!okKey(role,String(m.key||'')))return rep({a:'auth',ok:0,m:'Chave incorreta'});
  const U=DB.users[p.k];if(U.role!==role){U.role=role;dirty=1}p.role=role;logA(p,'entrou-no-painel');
  if(p.room)bc(p.room,{t:'nm',id:p.id,nome:dn(p)});return rep({a:'auth',ok:1,role,nome:dn(p)})}
 if(!p.role||ROLEOF[p.k]!==p.role)return rep({a:'err',m:'Sem permissão'});
 const tk=key(m.nome||''),T=DB.users[tk],isC=p.role=='ceo';
 switch(m.a){
  case 'players':{const l=[];for(const q of PLAYERS.values())if(q.ws&&q.ws.open)l.push({id:q.id,nome:dn(q),n:q.nome,sala:q.room?q.room.code:'-'});return rep({a:'players',l})}
  case 'tp':{const q=PLAYERS.get(tk);if(!T||!q||!q.ws||!q.ws.open)return rep({a:'err',m:'Jogador não está online'});
   q.ws.send({t:'tp',por:dn(p)});logA(p,'teleporte-box',T.nome);return rep({a:'ok',m:'Teleporte enviado para '+T.nome})}
  case 'ban':{if(m.cf!==1)return rep({a:'err',m:'Confirmação necessária'});if(!T)return rep({a:'err',m:'Jogador não encontrado'});
   if(tk==p.k)return rep({a:'err',m:'Você não pode banir a si mesmo'});
   if(T.role&&(!isC||T.role=='ceo'))return rep({a:'err',m:'Sem permissão para banir esta conta'});
   DB.bans[tk]={por:p.nome,t:Date.now(),motivo:String(m.motivo||'').replace(/[\u0000-\u001f]/g,'').slice(0,80)};dirty=1;
   const q=PLAYERS.get(tk);if(q&&q.ws){q.ws.send({t:'ban',m:'Conta banida'+(DB.bans[tk].motivo?': '+DB.bans[tk].motivo:'')});q.ws.close()}
   logA(p,'banir',T.nome,DB.bans[tk].motivo);return rep({a:'ok',m:T.nome+' foi banido'})}
  case 'unban':{if(!T||!DB.bans[tk])return rep({a:'err',m:'Esse jogador não está banido'});delete DB.bans[tk];dirty=1;logA(p,'desbanir',T.nome);return rep({a:'ok',m:T.nome+' foi desbanido'})}
  case 'bans':return rep({a:'bans',l:Object.entries(DB.bans).map(([k,b])=>({nome:(DB.users[k]||{}).nome||k,por:b.por,motivo:b.motivo,t:b.t}))});
  case 'coins':{if(!isC)return rep({a:'err',m:'Apenas o CEO mexe em moedas'});if(!T)return rep({a:'err',m:'Jogador não encontrado'});
   const cur=DB.coins[tk]||0;if(m.op=='get')return rep({a:'coins',nome:T.nome,v:cur});
   if(m.op=='add'){if(m.cf!==1)return rep({a:'err',m:'Confirmação necessária'});const n=m.n;if(!Number.isInteger(n)||n<1||n>1e9)return rep({a:'err',m:'Quantidade inválida (1 a 1.000.000.000)'});
    const nv=Math.min(1e12,cur+n);DB.coins[tk]=nv;dirty=1;logA(p,'moedas+',T.nome,String(n));
    const q=PLAYERS.get(tk);if(q&&q.ws)q.ws.send({t:'coin',v:nv,rec:n,de:dn(p)});return rep({a:'coins',nome:T.nome,v:nv,m:'+'+n+' moedas para '+T.nome})}
   return rep({a:'err',m:'Operação inválida'})}
  case 'vip':{if(!isC)return rep({a:'err',m:'Apenas o CEO libera VIP'});if(!T)return rep({a:'err',m:'Jogador não encontrado'});
   const old=DB.vip[tk];
   if(m.op=='get')return rep({a:'vip',nome:T.nome,v:vipPub(tk)});
   if(m.cf!==1)return rep({a:'err',m:'Confirmação necessária'});
   const notify=()=>{const q=PLAYERS.get(tk);if(q&&q.ws){vipPush(q);if(q.room)bc(q.room,{t:'nm',id:q.id,nome:dn(q)})}};
   if(m.op=='rem'){if(!old)return rep({a:'err',m:T.nome+' não tem VIP'});old.ate=1;old.cars=[];dirty=1;logA(p,'vip-remover',T.nome,old.tier);notify();return rep({a:'vip',nome:T.nome,v:vipPub(tk),m:'VIP de '+T.nome+' removido'})}
   if(m.op=='set'){const tier=String(m.tier||''),D=VIPS[tier];if(!D)return rep({a:'err',m:'Plano inválido (prata, ouro ou diamante)'});
    const car=m.car?String(m.car):D.cars[0];if(!CARIDS.includes(car))return rep({a:'err',m:'Carro inválido'});
    const keep=old&&vipAct(tk)&&old.tier==tier;let ate=0;if(D.days){const b=keep&&old.ate?Math.max(Date.now(),old.ate):Date.now();ate=b+D.days*864e5}
    DB.vip[tk]={tier,ate,cars:[car],last:'',cashDue:(old?old.cashDue||0:0)+(D.cash||0),fl:old&&old.fl||null};dirty=1;
    logA(p,'vip+',T.nome,tier+' '+car);notify();return rep({a:'vip',nome:T.nome,v:vipPub(tk),m:'✅ '+D.n+' liberado para '+T.nome+(ate?' até '+new Date(ate).toLocaleDateString('pt-BR'):' (permanente)')})}
   return rep({a:'err',m:'Operação inválida'})}
  case 'log':{if(!isC)return rep({a:'err',m:'Apenas o CEO vê o registro'});return rep({a:'log',l:DB.log.slice(-40).reverse()})}
 }}
function endRace(r,id,why,who){const R=r.races.get(id);if(!R)return;r.races.delete(id);clearTimeout(R.to);
 let win=null;const A=R.res[R.a],B=R.res[R.b];
 if(why=='fim'){if(A>0&&(B<0||A<B))win=R.a;else if(B>0&&(A<0||B<A))win=R.b}
 else if(why=='abandono'){win=who==R.a?R.b:R.a}
 else if(R.st=='go'&&(A>0||B>0)){win=A>0&&(!(B>0)||A<B)?R.a:R.b}
 bc(r,{t:'rend',rid:id,why,win,res:R.res,a:R.a,b:R.b})}
// ---------- tick: envia snapshots ~10Hz, só jogadores próximos ----------
setInterval(()=>{for(const r of ROOMS.values()){if(r.m.size<2)continue;
  const L=[...r.m.values()].filter(p=>p.ts&&Date.now()-p.ts<5000);
  for(const p of r.m.values()){if(!p.ws||!p.ws.open)continue;const a=[];
   for(const q of L){if(q===p)continue;const dx=q.x-p.x,dz=q.z-p.z;if(dx*dx+dz*dz>400*400)continue;
    a.push([q.id,+q.x.toFixed(2),+q.z.toFixed(2),+q.h.toFixed(3),+q.v.toFixed(1),+q.y.toFixed(2),q.ped|0,q.fx|0])}
   p.ws.send({t:'sn',T:Date.now(),a})}}},TICK).unref?.();
if(require.main===module){srv.listen(PORT,'0.0.0.0',()=>console.log('RPcarsCity servidor na porta '+PORT))}
module.exports={srv,DB,flush};
