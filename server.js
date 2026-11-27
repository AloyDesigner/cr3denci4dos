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
 '.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.json':'application/json'};

const newCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ';let c;do{c='';for(let i=0;i<4;i++)c+=A[crypto.randomInt(A.length)];}while(rooms.has(c));return c;};
const newToken=()=>crypto.randomBytes(16).toString('hex');
const cleanName=s=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,20);
const isOn=p=>p.clients.size>0;
function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));}
function readBody(req){return new Promise((ok,no)=>{let d='';req.on('data',c=>{d+=c;if(d.length>10000){no(new Error('grande demais'));req.destroy();}});
 req.on('end',()=>{try{ok(d?JSON.parse(d):{});}catch(e){no(e);}});req.on('error',no);});}

function viewFor(room,k){
 if(!room.S)return{phase:'lobby',code:room.code,me:k,host:k===0,deck:room.deck,players:room.players.map(p=>({name:p.name,on:isOn(p)}))};
 const v=Game.view(room.S,k);v.phase='game';v.code=room.code;v.players.forEach((q,i)=>{q.on=isOn(room.players[i]);});return v;}
function sendTo(p,msg){for(const r of p.clients)r.write(`data: ${JSON.stringify(msg)}\n\n`);}
function broadcast(room){room.last=Date.now();room.players.forEach((p,k)=>{if(isOn(p))sendTo(p,viewFor(room,k));});}
function find(b){const room=rooms.get(String(b.code||'').toUpperCase().trim());if(!room)return{};
 return{room,k:room.players.findIndex(p=>p.token===b.token)};}

// ---------- rotas da API ----------
async function api(name,b,res){
 if(name==='ping')return json(res,200,{ok:true}); // as telas abertas mandam isso para o servidor não dormir
 if(name==='create'){
  const code=newCode(),token=newToken();
  rooms.set(code,{code,deck:'300',players:[{name:cleanName(b.name)||'Pessoa 1',token,clients:new Set()}],S:null,last:Date.now()});
  return json(res,200,{code,token});}
 const{room,k}=find(b);
 if(!room)return json(res,404,{err:'Não encontramos essa sala. Confira o código.'});
 if(name==='join'){
  if(k>=0)return json(res,200,{code:room.code,token:b.token}); // voltando para a sala
  if(room.S)return json(res,409,{err:'Essa partida já começou.'});
  if(room.players.length>=MAX_PLAYERS)return json(res,409,{err:'A sala já tem 6 pessoas.'});
  const token=newToken();room.players.push({name:cleanName(b.name)||'Pessoa '+(room.players.length+1),token,clients:new Set()});
  broadcast(room);return json(res,200,{code:room.code,token});}
 if(k<0)return json(res,403,{err:'Você não está nesta sala.'});
 if(name==='start'){
  if(k!==0)return json(res,403,{err:'Só quem criou a sala pode começar.'});
  if(room.S)return json(res,409,{err:'A partida já começou.'});
  if(room.players.length<2)return json(res,409,{err:'A partida precisa de pelo menos 2 pessoas.'});
  room.S=Game.newGame(room.players.map(p=>p.name),room.deck,QUESTIONS);broadcast(room);return json(res,200,{ok:true});}
 if(name==='action'){
  if(!room.S)return json(res,409,{err:'A partida ainda não começou.'});
  const a=b.action||{};let r;
  if(a.t==='skip'){
   if(isOn(room.players[room.S.cur]))r={ok:false,err:'Essa pessoa ainda está na mesa.'};else r=Game.skip(room.S);}
  else r=Game.act(room.S,k,a);
  if(!r.ok)return json(res,400,{err:r.err});
  broadcast(room);return json(res,200,{ok:true});}
 if(name==='leave'){
  if(k===0&&(!room.S||room.S.winner!==null)){ // quem criou encerra a sala
   room.players.forEach((p,i)=>{if(i!==k)sendTo(p,{phase:'closed'});for(const r of p.clients)r.end();});rooms.delete(room.code);}
  else if(!room.S){const[p]=room.players.splice(k,1);for(const r of p.clients)r.end();broadcast(room);}
  return json(res,200,{ok:true});}
 return json(res,404,{err:'Rota desconhecida.'});}

// ---------- canal ao vivo (Server-Sent Events) ----------
function stream(req,res,u){
 const{room,k}=find({code:u.searchParams.get('code'),token:u.searchParams.get('token')});
 if(!room||k<0)return json(res,404,{err:'Sala não encontrada.'});
 res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store','Connection':'keep-alive','X-Accel-Buffering':'no'});
 res.write('retry: 2000\n\n');
 const p=room.players[k];p.clients.add(res);
 broadcast(room);
 req.on('close',()=>{p.clients.delete(res);if(rooms.has(room.code))broadcast(room);});}

// ---------- arquivos da página ----------
function serveStatic(pathname,res){
 const rel=pathname==='/'?'/index.html':decodeURIComponent(pathname);
 const file=path.normalize(path.join(PUB,rel));
 if(!file.startsWith(PUB+path.sep))return json(res,403,{err:'Proibido.'});
 fs.readFile(file,(err,data)=>{
  if(err){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Não encontrado.');}
  res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);});}

const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&u.pathname==='/api/stream')return stream(req,res,u);
  if(u.pathname==='/health')return json(res,200,{ok:true,salas:rooms.size});
  if(req.method==='POST'&&u.pathname.startsWith('/api/'))return await api(u.pathname.slice(5),await readBody(req),res);
  if(req.method==='GET'||req.method==='HEAD')return serveStatic(u.pathname,res);
  res.writeHead(405);res.end();
 }catch(e){if(!res.headersSent)json(res,400,{err:'Pedido inválido.'});}
});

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
