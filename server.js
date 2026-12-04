// Cr3denci4dos · servidor do modo on-line.
// Node 18 ou mais novo. Não precisa instalar nada: rode `node server.js`.
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const Game=require('./public/game.js');
const QUESTIONS=require('./public/questions.js');

const PORT=process.env.PORT||3000;
const PUB=path.join(__dirname,'public');
const MAX_PLAYERS=6;
const rooms=new Map(); // código -> sala

const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.json':'application/json',
 '.mp3':'audio/mpeg','.wav':'audio/wav'};

const newCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ';let c;do{c='';for(let i=0;i<4;i++)c+=A[crypto.randomInt(A.length)];}while(rooms.has(c));return c;};
// Primeira cor de peão que ninguém da sala está usando.
const freeColor=room=>Game.PAWN.find(c=>!room.players.some(p=>p.color===c));
const newToken=()=>crypto.randomBytes(16).toString('hex');
const cleanName=s=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,20);
// Ligada: canal ao vivo aberto ou, no plano B, consultou /api/state há pouco.
const isOn=p=>p.clients.size>0||Date.now()-(p.seen||0)<8000;
function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));}
function readBody(req){return new Promise((ok,no)=>{let d='';req.on('data',c=>{d+=c;if(d.length>10000){no(new Error('grande demais'));req.destroy();}});
 req.on('end',()=>{try{ok(d?JSON.parse(d):{});}catch(e){no(e);}});req.on('error',no);});}

function viewFor(room,k){
 if(!room.S)return{phase:'lobby',code:room.code,me:k,host:k===0,deck:room.deck,timer:room.timer,players:room.players.map(p=>({name:p.name,color:p.color,on:isOn(p)})),colors:Game.PAWN};
 const v=Game.view(room.S,k);v.phase='game';v.code=room.code;
 v.timer=room.timer;v.turnLeft=room.turnEndsAt&&room.S.winner===null?Math.max(0,room.turnEndsAt-Date.now()):null;v.players.forEach((q,i)=>{q.on=isOn(room.players[i]);});
 if(room.fx&&Date.now()-room.fx.at<8000)v.fx=room.fx;
 const pd=room.S.pending;if(room.pick&&pd&&pd.kind==='question'&&room.pick.id===pd.id)v.livePick=room.pick.k;
 return v;}
function sendTo(p,msg){for(const r of p.clients)r.write(`data: ${JSON.stringify(msg)}\n\n`);}
// Relógio de inatividade: recomeça a cada ação de quem está jogando e quando a vez muda.
function syncTimer(room){const S=room.S;if(!S||!room.timer||S.winner!==null){room.turnEndsAt=null;return;}
 const p=S.players[S.cur],key=[S.cur,p.turns,S.seq,S.log.length,p.pos,S.actions].join(':');if(key!==room.turnKey){room.turnKey=key;room.turnEndsAt=Date.now()+room.timer*1000;}}
function broadcast(room){room.last=Date.now();syncTimer(room);room.players.forEach((p,k)=>{if(isOn(p))sendTo(p,viewFor(room,k));});}
function find(b){const room=rooms.get(String(b.code||'').toUpperCase().trim());if(!room)return{};
 return{room,k:room.players.findIndex(p=>p.token===b.token)};}

// ---------- rotas da API ----------
async function api(name,b,res){
 if(name==='ping')return json(res,200,{ok:true}); // as telas abertas mandam isso para o servidor não dormir
 if(name==='create'){
  const code=newCode(),token=newToken();
  rooms.set(code,{code,deck:'300',timer:60,players:[{name:cleanName(b.name)||'Pessoa 1',token,color:Game.PAWN[0],clients:new Set()}],S:null,last:Date.now()});
  return json(res,200,{code,token});}
 const{room,k}=find(b);
 if(!room)return json(res,404,{err:'Não encontramos essa sala. Confira o código.'});
 if(name==='join'){
  if(k>=0)return json(res,200,{code:room.code,token:b.token}); // voltando para a sala
  if(room.S)return json(res,409,{err:'Essa partida já começou.'});
  if(room.players.length>=MAX_PLAYERS)return json(res,409,{err:'A sala já tem 6 pessoas.'});
  const token=newToken();room.players.push({name:cleanName(b.name)||'Pessoa '+(room.players.length+1),token,color:freeColor(room),clients:new Set()});
  broadcast(room);return json(res,200,{code:room.code,token});}
 if(k<0)return json(res,403,{err:'Você não está nesta sala.'});
 if(name==='start'){
  if(k!==0)return json(res,403,{err:'Só quem criou a sala pode começar.'});
  if(room.S)return json(res,409,{err:'A partida já começou.'});
  if(room.players.length<2)return json(res,409,{err:'A partida precisa de pelo menos 2 pessoas.'});
  room.S=Game.newGame(room.players.map(p=>p.name),room.deck,QUESTIONS,room.players.map(p=>p.color));broadcast(room);return json(res,200,{ok:true});}
 if(name==='action'){
  if(!room.S)return json(res,409,{err:'A partida ainda não começou.'});
  const a=b.action||{};let r;
  if(a.t==='skip'){
   if(isOn(room.players[room.S.cur]))r={ok:false,err:'Essa pessoa ainda está na mesa.'};else r=Game.skip(room.S);}
  else r=Game.act(room.S,k,a);
  if(!r.ok)return json(res,400,{err:r.err});
  broadcast(room);return json(res,200,{ok:true});}
 // Alternativa marcada no Desafio, antes de confirmar: toda a sala vê ao vivo.
 if(name==='pick'){
  const S=room.S,pd=S&&S.pending;
  if(!pd||pd.kind!=='question'||S.cur!==k)return json(res,409,{err:'Nenhuma pergunta para você agora.'});
  const kk=Number(b.k);if(!(kk>=0&&kk<4))return json(res,400,{err:'Alternativa inválida.'});
  if(!(room.pick&&room.pick.id===pd.id&&room.pick.k===kk)){room.pick={id:pd.id,k:kk};broadcast(room);}
  return json(res,200,{ok:true});}
 // Jogar de novo: a mesa volta para a sala de espera, com o mesmo código e as mesmas pessoas.
 if(name==='again'){
  if(k!==0)return json(res,403,{err:'Só quem criou a sala pode começar outra partida.'});
  if(!room.S||room.S.winner===null)return json(res,409,{err:'A partida ainda não acabou.'});
  room.S=null;room.pick=null;room.fx=null;room.turnEndsAt=null;room.turnKey=null;broadcast(room);return json(res,200,{ok:true});}
 // Easter eggs: um efeito na mesa que toda a sala vê (água, suco, copo derrubado). No máximo um a cada 6 s.
 if(name==='fx'){
  if(!room.S)return json(res,409,{err:'A partida ainda não começou.'});
  const kind=String(b.kind||'');if(!['piscina','comedoria','copo'].includes(kind))return json(res,400,{err:'Efeito desconhecido.'});
  const now=Date.now();if(room.fx&&now-room.fx.at<6000)return json(res,429,{err:'Calma, a mesa ainda está molhada.'});
  room.fx={id:(room.fx?room.fx.id:0)+1,kind,who:k,at:now,x:Number(b.x)||null,y:Number(b.y)||null};
  broadcast(room);return json(res,200,{ok:true});}
 if(name==='config'){
  if(k!==0)return json(res,403,{err:'Só quem criou a sala muda o tempo.'});
  if(room.S)return json(res,409,{err:'A partida já começou.'});
  room.timer=[0,30,60,120].includes(Number(b.timer))?Number(b.timer):0;broadcast(room);return json(res,200,{ok:true});}
 // Cada pessoa escolhe a cor do próprio peão na sala de espera, entre as que estão livres.
 if(name==='color'){
  if(room.S)return json(res,409,{err:'A partida já começou.'});
  const c=String(b.color||'');if(!Game.PAWN.includes(c))return json(res,400,{err:'Cor desconhecida.'});
  if(room.players.some((p,i)=>i!==k&&p.color===c))return json(res,409,{err:'Outra pessoa já está com essa cor.'});
  room.players[k].color=c;broadcast(room);return json(res,200,{ok:true});}
 if(name==='kick'){
  if(k!==0)return json(res,403,{err:'Só quem criou a sala pode tirar alguém.'});
  if(room.S)return json(res,409,{err:'A partida já começou.'});
  const i=Number(b.seat);if(!(i>0&&i<room.players.length))return json(res,400,{err:'Pessoa não encontrada.'});
  const[p]=room.players.splice(i,1);sendTo(p,{phase:'kicked'});for(const r of p.clients)r.end();broadcast(room);return json(res,200,{ok:true});}
 if(name==='leave'){
  if(k===0){ // quem criou encerra a sala (e a partida, se já começou)
   room.players.forEach((p,i)=>{if(i!==k)sendTo(p,{phase:'closed'});for(const r of p.clients)r.end();});rooms.delete(room.code);}
  else if(!room.S){const[p]=room.players.splice(k,1);for(const r of p.clients)r.end();broadcast(room);}
  return json(res,200,{ok:true});}
 return json(res,404,{err:'Rota desconhecida.'});}

// ---------- convite: mostra a sala antes de entrar ----------
function peek(res,u){
 const room=rooms.get(String(u.searchParams.get('code')||'').toUpperCase().trim());
 if(!room)return json(res,404,{err:'Essa sala não existe mais.'});
 return json(res,200,{code:room.code,started:!!room.S,full:room.players.length>=MAX_PLAYERS,host:room.players[0].name,players:room.players.map(p=>p.name)});}

// ---------- salas abertas agora (para a lista na Partida online) ----------
function list(res){
 const out=[];for(const room of rooms.values()){const on=room.players.filter(isOn).length;if(!on)continue;
  out.push({code:room.code,host:room.players[0].name,n:room.players.length,on,started:!!room.S,full:room.players.length>=MAX_PLAYERS,last:room.last||0});}
 out.sort((a,b)=>(a.started-b.started)||(b.last-a.last));
 return json(res,200,{rooms:out.slice(0,30).map(({last,...r})=>r)});}

// ---------- canal ao vivo (Server-Sent Events) ----------
function stream(req,res,u){
 const{room,k}=find({code:u.searchParams.get('code'),token:u.searchParams.get('token')});
 if(!room||k<0)return json(res,404,{err:'Sala não encontrada.'});
 // no-transform e identity: impede que o proxy da hospedagem comprima (e segure) o canal ao vivo.
 res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','Content-Encoding':'identity','Connection':'keep-alive','X-Accel-Buffering':'no'});
 if(res.flushHeaders)res.flushHeaders();
 // 2 KB de comentário no começo: alguns proxies só repassam o fluxo depois de juntar um pedaço.
 res.write(':'+' '.repeat(2048)+'\nretry: 2000\n\n');
 const p=room.players[k];p.clients.add(res);
 broadcast(room);
 req.on('close',()=>{p.clients.delete(res);if(rooms.has(room.code))broadcast(room);});}

// ---------- plano B: estado da sala por consulta, quando o canal ao vivo não chega ----------
function state(res,u){
 const{room,k}=find({code:u.searchParams.get('code'),token:u.searchParams.get('token')});
 if(!room||k<0)return json(res,404,{err:'Sala não encontrada.'});
 const p=room.players[k],was=isOn(p);p.seen=Date.now();
 if(!was)broadcast(room);
 return json(res,200,viewFor(room,k));}

// ---------- arquivos da página ----------
function serveStatic(pathname,res,req){
 const rel=pathname==='/'?'/index.html':decodeURIComponent(pathname);
 const file=path.normalize(path.join(PUB,rel));
 if(!file.startsWith(PUB+path.sep))return json(res,403,{err:'Proibido.'});
 const ext=path.extname(file),type=MIME[ext]||'application/octet-stream';
 // Áudio: guardado no navegador por 1 dia e servido em pedaços (Range), como o Safari exige.
 if(ext==='.mp3'||ext==='.wav')return fs.stat(file,(err,st)=>{
  if(err||!st.isFile()){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Não encontrado.');}
  const head={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=86400'};
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.range||'');
  if(m&&(m[1]||m[2])){let a=m[1]?+m[1]:st.size-(+m[2]),b=m[1]&&m[2]?+m[2]:st.size-1;a=Math.max(0,a);b=Math.min(b,st.size-1);
   if(a>b){res.writeHead(416,{'Content-Range':'bytes */'+st.size});return res.end();}
   res.writeHead(206,Object.assign(head,{'Content-Range':`bytes ${a}-${b}/${st.size}`,'Content-Length':b-a+1}));
   return fs.createReadStream(file,{start:a,end:b}).pipe(res);}
  res.writeHead(200,Object.assign(head,{'Content-Length':st.size}));fs.createReadStream(file).pipe(res);});
 fs.readFile(file,(err,data)=>{
  if(err){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Não encontrado.');}
  // Peças: guardadas no navegador por 7 dias, para abrir na hora. Página e scripts: sempre conferidos.
  const cc=rel.startsWith('/pecas/')?'public, max-age=604800':'no-cache';
  res.writeHead(200,{'Content-Type':type,'Cache-Control':cc});res.end(data);});}

const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&u.pathname==='/api/stream')return stream(req,res,u);
  // /health responde a qualquer site: a página de entrada no GitHub usa isso para saber se o servidor já acordou.
  if(u.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});return res.end(JSON.stringify({ok:true,salas:rooms.size}));}
  if(req.method==='GET'&&u.pathname==='/api/peek')return peek(res,u);
  if(req.method==='GET'&&u.pathname==='/api/rooms')return list(res);
  if(req.method==='GET'&&u.pathname==='/api/state')return state(res,u);
  if(req.method==='POST'&&u.pathname.startsWith('/api/'))return await api(u.pathname.slice(5),await readBody(req),res);
  if(req.method==='GET'||req.method==='HEAD')return serveStatic(u.pathname,res,req);
  res.writeHead(405);res.end();
 }catch(e){if(!res.headersSent)json(res,400,{err:'Pedido inválido.'});}
});

// Muito tempo sem jogar: a vez passa sozinha.
setInterval(()=>{const now=Date.now();
 for(const room of rooms.values()){const S=room.S;
  if(S&&room.turnEndsAt&&S.winner===null&&now>=room.turnEndsAt){Game.skip(S,`A vez de ${S.players[S.cur].name} passou: muito tempo sem jogar.`);broadcast(room);}}
},500).unref();

// Mantém as conexões vivas e apaga salas abandonadas.
setInterval(()=>{const now=Date.now();
 for(const room of rooms.values()){
  for(const p of room.players)for(const r of p.clients)r.write(': ping\n\n');
  const anyone=room.players.some(isOn),idle=now-room.last;
  if(!anyone&&idle>(room.S?6:1)*3600e3)rooms.delete(room.code);}
},20000).unref();

server.listen(PORT,()=>{
 const nets=require('os').networkInterfaces(),ips=[];
 for(const n of Object.values(nets))for(const a of n||[])if(a.family==='IPv4'&&!a.internal)ips.push(a.address);
 console.log(`Cr3denci4dos no ar na porta ${PORT}`);
 console.log(`  Neste computador: http://localhost:${PORT}`);
 for(const ip of ips)console.log(`  Na mesma rede Wi-Fi: http://${ip}:${PORT}`);
});
