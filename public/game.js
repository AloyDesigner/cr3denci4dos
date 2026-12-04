// Cr3denci4dos · regras do jogo.
// O mesmo arquivo roda no navegador (modo neste aparelho) e no servidor (modo on-line).
(function(root,factory){const G=factory();if(typeof module==='object'&&module.exports)module.exports=G;else root.Game=G;})(this,function(){
'use strict';
const CAT={'Esportes':['Academia','Basquete','Ginásio','Tênis de Mesa','Piscina','Quadra de Tênis'],
 'Nutrição e Saúde':['Atendimento Médico','Comedoria','Dentista','Horta','Jardinagem'],
 'Arte e Cultura':['Biblioteca','Brinquedoteca','Cinemateca','ETA','Exposição','Teatro']};
const LOC_CAT={};for(const c in CAT)for(const l of CAT[c])LOC_CAT[l]=c;
const CENTRAL='Central de Atendimento',MED='Atendimento Médico';
const NEED_CRED=['Basquete','Ginásio','Quadra de Tênis','Tênis de Mesa'];
const NEED_EXAM=['Piscina','Academia'];
const OBJ=[['Piscina','Cinemateca'],['Dentista','Teatro','Biblioteca'],['Quadra de Tênis','Teatro','Jardinagem'],['Piscina','Quadra de Tênis'],['Jardinagem','Ginásio','Tênis de Mesa'],['Biblioteca','Horta','Tênis de Mesa'],['Academia','Comedoria'],['Tênis de Mesa','Brinquedoteca','Exposição'],['Cinemateca','Comedoria','Atendimento Médico'],['Academia','Basquete'],['Dentista','Horta','ETA'],['Atendimento Médico','Jardinagem','Exposição']];
const PAWN=['#131F5C','#7A1114','#EE6C4D','#6AA083','#E8C547','#8E7CC3'];
const N=8,C=56;

// ---------- geometria ----------
const TRI={};
function triPts(i,j,t){const x=i*C,y=j*C,c=[x+C/2,y+C/2];return{N:[[x,y],[x+C,y],c],E:[[x+C,y],[x+C,y+C],c],S:[[x+C,y+C],[x,y+C],c],W:[[x,y+C],[x,y],c]}[t];}
const inside=(px,py)=>{const X=px/C,Y=py/C;return X+Y>=2&&(N-X)+Y>=2&&X+(N-Y)>=2&&(N-X)+(N-Y)>=2;};
for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(const t of'NESW'){const p=triPts(i,j,t);const cx=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3;if(inside(cx,cy))TRI[`${i},${j},${t}`]={i,j,t,pts:p,c:[cx,cy]};}
const ADJ={};
for(const id in TRI){const{i,j,t}=TRI[id];const a=[];for(const u of{N:'EW',E:'NS',S:'EW',W:'NS'}[t])if(TRI[`${i},${j},${u}`])a.push(`${i},${j},${u}`);
 const o={N:`${i},${j-1},S`,S:`${i},${j+1},N`,E:`${i+1},${j},W`,W:`${i-1},${j},E`}[t];if(TRI[o])a.push(o);ADJ[id]=a;}
const onRec=p=>Math.abs((p[1]-p[0])/C-6)<1e-6;
const REC_TRIS=Object.keys(TRI).filter(id=>{const p=TRI[id].pts;return(onRec(p[0])&&onRec(p[1]))||(onRec(p[1])&&onRec(p[2]))||(onRec(p[2])&&onRec(p[0]));});
const HALF=[['N','E'],['E','S'],['S','W'],['W','N']];
function halfPts(i,j,a,b){const x=i*C,y=j*C;return{NE:[[x,y],[x+C,y],[x+C,y+C]],ES:[[x+C,y],[x+C,y+C],[x,y+C]],SW:[[x+C,y+C],[x,y+C],[x,y]],WN:[[x,y+C],[x,y],[x+C,y]]}[a+b];}

// ---------- utilidades ----------
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const r1=v=>Math.round(v*10)/10;
const OK={ok:true};const fail=err=>({ok:false,err});

function buildDecks(Q,mode){const d={};for(const c in CAT)d[c]=shuffle(Q.filter(q=>q.c===c));
 // Versão do jogo físico: 45 cartas, 16 de Esportes, 15 de Nutrição e Saúde e 14 de Arte e Cultura.
 if(mode==='45'){d['Esportes']=d['Esportes'].slice(0,16);d['Nutrição e Saúde']=d['Nutrição e Saúde'].slice(0,15);d['Arte e Cultura']=d['Arte e Cultura'].slice(0,14);}
 return d;}

function newGame(names,deck,Q,colors){
 deck=deck==='45'?'45':'300';
 const free=new Set(Object.keys(TRI).filter(id=>!REC_TRIS.includes(id))),pieces=[];
 while(pieces.length<18){const i=Math.floor(Math.random()*N),j=Math.floor(Math.random()*N),[a,b]=rnd(HALF);const A=`${i},${j},${a}`,B=`${i},${j},${b}`;if(free.has(A)&&free.has(B)){free.delete(A);free.delete(B);pieces.push({i,j,a,b,A,B});}}
 const locs=shuffle(Object.keys(LOC_CAT).concat([CENTRAL]));
 const nodeOf={},nodes={};for(const id in TRI){nodeOf[id]=id;nodes[id]={id,c:TRI[id].c,pts:TRI[id].pts};}
 pieces.forEach((p,k)=>{const nid='P'+k;delete nodes[p.A];delete nodes[p.B];nodeOf[p.A]=nid;nodeOf[p.B]=nid;const pts=halfPts(p.i,p.j,p.a,p.b);
  nodes[nid]={id:nid,c:[(pts[0][0]+pts[1][0]+pts[2][0])/3,(pts[0][1]+pts[1][1]+pts[2][1])/3],loc:locs[k],pts};});
 nodes.REC={id:'REC',c:[40,410],rec:true};
 const sets={};for(const n in nodes)sets[n]=new Set();
 for(const id in TRI)for(const u of ADJ[id]){const a=nodeOf[id],b=nodeOf[u];if(a!==b){sets[a].add(b);sets[b].add(a);}}
 for(const t of REC_TRIS){sets.REC.add(nodeOf[t]);sets[nodeOf[t]].add('REC');}
 const nadj={};for(const n in sets)nadj[n]=[...sets[n]];
 const objs=shuffle(OBJ.slice());
 // Cores escolhidas na mesa; se faltar ou repetir, entra a primeira livre.
 const pal=[];names.forEach((_,k)=>{const c=colors&&colors[k];pal.push(PAWN.includes(c)&&!pal.includes(c)?c:null);});
 pal.forEach((c,k)=>{if(!c)pal[k]=PAWN.find(x=>!pal.includes(x));});
 const S={nodes,nadj,revealed:{},copies:{},decks:buildDecks(Q,deck),deckMode:deck,startedAt:Date.now(),
  players:names.map((n,k)=>({name:n,color:pal[k],pos:'REC',obj:objs[k],pres:[],cred:false,credTurn:null,exam:false,known:[],turns:0,
   stats:{spied:0,walked:0,right:0,wrong:0,items:0}})),
  cur:0,actions:0,winner:null,log:[],pending:null,curQ:null,seq:0,undo:[]};
 for(const l in LOC_CAT)S.copies[l]=3;
 addLog(S,`Partida com ${names.length} pessoas. Todo mundo está na Recepção.`);
 startTurn(S);
 return S;}

const P=S=>S.players[S.cur];
const addLog=(S,t)=>{S.log.push(t);if(S.log.length>300)S.log.shift();};
const maxActions=(S,p)=>3+(p.cred&&p.credTurn<p.turns?1:0);
const cap=(S,n)=>n==='REC'?99:(S.nodes[n].loc?2:1);
const occ=(S,n,ex)=>S.players.filter((p,k)=>p.pos===n&&k!==ex).length;
const room=(S,n,ex)=>occ(S,n,ex)<cap(S,n);
// Ponto de partida do movimento: onde a pessoa estava antes de andar (início do turno ou última ação feita).
// Enquanto ela só anda, pode trocar de destino livremente entre as casas que estavam ao alcance desse ponto.
function anchor(S){const p=S.players[S.cur],moved=S.undo.reduce((t,u)=>t+u.d,0);return{pos:S.undo.length?S.undo[0].pos:p.pos,budget:S.actions+moved};}
function dist(S,src){const d={[src]:0},q=[src];while(q.length){const x=q.shift();for(const y of S.nadj[x])if(!(y in d)&&y!=='REC'){d[y]=d[x]+1;q.push(y);}}return d;}
function canChallenge(S,p,loc){
 if(loc===CENTRAL)return[false,'A Central de Atendimento não tem Desafio.'];
 if(!p.obj.includes(loc))return[false,'Este local não está no seu objetivo. Espie e guarde o segredo.'];
 if(p.pres.includes(loc))return[false,'Você já marcou presença aqui.'];
 if(NEED_CRED.includes(loc)&&!p.cred)return[false,'Precisa da Credencial Plena, que fica na Central de Atendimento.'];
 if(NEED_EXAM.includes(loc)&&!p.exam)return[false,'Precisa do Exame médico, que fica no Atendimento Médico.'];
 if(S.copies[loc]<=0)return[false,'Acabaram as Presenças deste local.'];
 if(!S.decks[LOC_CAT[loc]].length)return[false,'Acabaram as cartas desta categoria.'];
 return[true,''];}
function startTurn(S){const p=P(S);p.turns++;S.turnCount=(S.turnCount||0)+1;S.undo=[];S.actions=maxActions(S,p);addLog(S,`${p.name} começa o turno com ${S.actions} ações.`);}
// Resumo da partida para a tela de vitória: duração, turnos e um título divertido por pessoa.
function gameStats(S){
 const rows=S.players.map((p,k)=>({k,name:p.name,color:p.color,...p.stats,win:k===S.winner}));
 const top=(key,min)=>rows.reduce((b,r)=>r[key]>=(min||1)&&(!b||r[key]>b[key])?r:b,null);
 const perfect=rows.filter(r=>r.right>0&&r.wrong===0);
 const best=(perfect.length?perfect.reduce((b,r)=>!b||r.right>b.right?r:b):null);
 const lince=top('spied'),marat=top('walked');
 const titles={};
 if(best)titles[best.k]='Enciclopédia Ambulante';
 if(lince&&!titles[lince.k])titles[lince.k]='Olho de Lince';
 if(marat&&!titles[marat.k])titles[marat.k]='Maratonista';
 const raposa=rows.find(r=>!titles[r.k]&&r.items>=2)||rows.find(r=>!titles[r.k]);
 if(raposa)titles[raposa.k]='Raposa da Recepção';
 return{ms:Date.now()-S.startedAt,turns:S.turnCount||0,
  players:rows.map(r=>({k:r.k,name:r.name,color:r.color,spied:r.spied,walked:r.walked,right:r.right,wrong:r.wrong,items:r.items,win:r.win,title:titles[r.k]||''}))};}
function nextTurn(S){S.cur=(S.cur+1)%S.players.length;startTurn(S);}
function giveCred(S,p){if(!p.cred){p.cred=true;p.credTurn=p.turns;addLog(S,`${p.name} pegou a Credencial Plena.`);}}
function giveExam(S,p){if(!p.exam){p.exam=true;addLog(S,`${p.name} pegou o Exame médico.`);}}
function setPending(S,obj){S.seq++;S.pending=obj?Object.assign({id:S.seq,who:S.cur},obj):null;}

// ---------- ações ----------
// Cada ação devolve {ok:true} ou {ok:false,err:'motivo'}.
function act(S,seat,a){
 a=a||{};
 if(S.winner!==null)return fail('A partida acabou.');
 if(seat!==S.cur)return fail('Ainda não é a sua vez.');
 const p=P(S),n=S.nodes[p.pos],pd=S.pending;
 switch(a.t){
 case'move':{
  if(pd)return fail('Feche a janela aberta primeiro.');
  const to=String(a.to||'');
  const A=anchor(S);
  if(!S.nodes[to]||to===p.pos||to==='REC'&&to!==A.pos)return fail('Esse movimento não vale.');
  if(to===A.pos){const prev=S.undo.reduce((t,u)=>t+u.d,0);p.stats.walked-=prev;p.pos=to;S.actions=A.budget;S.undo=[];addLog(S,`${p.name} voltou para onde estava.`);return OK;}
  const d=dist(S,A.pos)[to];
  if(d===undefined||d>A.budget||!room(S,to,S.cur))return fail('Não dá para chegar aí agora.');
  const prev=S.undo.reduce((t,u)=>t+u.d,0);const again=S.undo.length>0;S.undo=[{pos:A.pos,d}];p.pos=to;S.actions=A.budget-d;p.stats.walked+=d-prev;
  addLog(S,again?`${p.name} mudou o caminho: ${d} espaço${d>1?'s':''} desde o ponto de partida.`:`${p.name} andou ${d} espaço${d>1?'s':''}.`);return OK;}
 case'spy':{
  if(pd)return fail('Feche a janela aberta primeiro.');
  if(!n.loc||S.revealed[n.id]||p.known.includes(n.id))return fail('Não há peça para espiar aqui.');
  if(S.actions<1)return fail('Acabaram as ações deste turno.');
  S.actions--;p.known.push(n.id);p.stats.spied++;S.undo=[];addLog(S,`${p.name} espiou uma peça.`);
  const loc=n.loc;
  if(loc===CENTRAL){S.revealed[n.id]=true;giveCred(S,p);setPending(S,{kind:'spy',loc,special:'central'});return OK;}
  if(loc===MED){S.revealed[n.id]=true;giveExam(S,p);}
  const[ok,why]=canChallenge(S,p,loc);
  setPending(S,{kind:'spy',loc,special:loc===MED?'med':'',ok,why});return OK;}
 case'keep':
  if(!pd||pd.kind!=='spy')return fail('Nada para fechar.');
  setPending(S,null);return OK;
 case'challenge':{
  const fromSpy=!!(pd&&pd.kind==='spy');
  if(pd&&!fromSpy)return fail('Feche a janela aberta primeiro.');
  if(!n.loc)return fail('Não há peça aqui.');
  if(fromSpy&&pd.special==='central')return fail('A Central de Atendimento não tem Desafio.');
  if(!fromSpy){
   if(!S.revealed[n.id]&&!p.known.includes(n.id))return fail('Espie a peça primeiro.');
   if(S.actions<1)return fail('Acabaram as ações deste turno.');}
  const[ok,why]=canChallenge(S,p,n.loc);if(!ok)return fail(why);
  if(!fromSpy)S.actions--;
  S.undo=[];
  if(!S.revealed[n.id]){S.revealed[n.id]=true;addLog(S,`${p.name} revelou: ${n.loc}.`);}
  const cat=LOC_CAT[n.loc],q=S.decks[cat].shift();S.curQ=q;
  addLog(S,`${p.name} encara um Desafio de ${cat} em ${n.loc}.`);
  setPending(S,{kind:'question',loc:n.loc,cat,d:q.d,q:q.q,o:q.o});return OK;}
 case'answer':{
  if(!pd||pd.kind!=='question'||!S.curQ)return fail('Não há Desafio aberto.');
  const k=Number(a.k);if(!(k>=0&&k<4))return fail('Escolha uma alternativa.');
  const q=S.curQ,loc=pd.loc,right=k===q.a;
  S.decks[pd.cat].push(q);S.curQ=null;
  const res={kind:'result',loc,cat:pd.cat,d:pd.d,q:pd.q,o:pd.o,k,a:q.a,ok:right,inObj:p.obj.includes(loc),win:false};
  if(right){p.stats.right++;p.pres.push(loc);S.copies[loc]--;addLog(S,`${p.name} acertou e marcou presença em ${loc}.`);
   if(p.obj.every(l=>p.pres.includes(l))){S.winner=S.cur;res.win=true;res.obj=p.obj.slice();res.stats=gameStats(S);addLog(S,`${p.name} completou o objetivo e venceu!`);}}
  else{p.stats.wrong++;addLog(S,`${p.name} errou o Desafio de ${loc}.`);}
  setPending(S,res);return OK;}
 case'close':
  if(!pd||pd.kind!=='result')return fail('Nada para fechar.');
  setPending(S,null);return OK;
 case'take':
  if(pd)return fail('Feche a janela aberta primeiro.');
  if(!n.loc||!S.revealed[n.id])return fail('Não há item aqui.');
  if(n.loc===CENTRAL&&!p.cred){giveCred(S,p);p.stats.items++;S.undo=[];return OK;}
  if(n.loc===MED&&!p.exam){giveExam(S,p);p.stats.items++;S.undo=[];return OK;}
  return fail('Você já tem este item.');
 case'undo':{
  if(pd)return fail('Feche a janela aberta primeiro.');
  const u=S.undo.pop();if(!u)return fail('Não há movimento para desfazer.');
  p.pos=u.pos;S.actions+=u.d;p.stats.walked-=u.d;addLog(S,`${p.name} desfez o último movimento.`);return OK;}
 case'end':
  if(pd&&pd.kind==='question')return fail('Responda o Desafio primeiro.');
  setPending(S,null);addLog(S,`${p.name} passou a vez.`);nextTurn(S);return OK;
 }
 return fail('Ação desconhecida.');}

// Pula a vez de quem está fora (usado no modo on-line).
function skip(S,why){
 if(S.winner!==null)return fail('A partida acabou.');
 const pd=S.pending;
 if(pd&&pd.kind==='question'&&S.curQ){S.decks[pd.cat].push(S.curQ);S.curQ=null;}
 setPending(S,null);addLog(S,why||`${P(S).name} saiu da mesa e a vez foi pulada.`);nextTurn(S);return OK;}

// ---------- o que cada pessoa pode ver ----------
// me = posição de quem está olhando. Esconde objetivos alheios, peças não reveladas
// e a resposta do Desafio.
function view(S,me){
 const cur=S.cur,p=P(S),mine=S.players[me]||null,pd=S.pending;
 const nodes=Object.values(S.nodes).map(n=>{const o={id:n.id,c:[r1(n.c[0]),r1(n.c[1])]};if(n.rec){o.rec=true;return o;}
  o.pts=n.pts;if(n.loc){o.piece=true;o.rev=!!S.revealed[n.id];o.kn=!!(mine&&mine.known.includes(n.id));if(o.rev||o.kn)o.loc=n.loc;}return o;});
 const reach={},copies={},blocked={}; // blocked: ao alcance, mas lotado
 for(const n of nodes)if(n.loc&&n.loc!==CENTRAL)copies[n.loc]=S.copies[n.loc];
 if(me===cur&&S.winner===null&&!pd){const A=anchor(S),d=dist(S,A.pos);for(const id in d)if(id!==p.pos&&id!==A.pos&&d[id]<=A.budget){if(room(S,id,cur))reach[id]=d[id];else blocked[id]=true;}}
 let here=null;
 if(me===cur){const n=S.nodes[p.pos];if(n.loc){const rev=!!S.revealed[n.id],kn=p.known.includes(n.id);
  here={piece:true,rev,known:kn,loc:rev||kn?n.loc:null,can:rev||kn?canChallenge(S,p,n.loc):null};}else here={piece:false};}
 let pend=null;
 if(pd&&!(pd.kind==='spy'&&pd.who!==me))pend=Object.assign({},pd);
 return{cur,me,actions:S.actions,max:maxActions(S,p),winner:S.winner,deck:S.deckMode,log:S.log.slice(-80),
  nodes,reach,blocked,here,pending:pend,copies,canUndo:me===cur&&!pd&&S.winner===null&&S.undo.length>0,
  undoTo:me===cur&&!pd&&S.winner===null&&S.undo.length?S.undo[S.undo.length-1].pos:null,
  budget:me===cur?anchor(S).budget:null, // ações do ponto de partida
  adj:me===cur?(S.nadj[p.pos]||[]).slice():[], // vizinhos de onde o pino está (para andar com as setas) // de onde a pessoa veio: tocar ali desfaz o movimento

  players:S.players.map((q,k)=>({name:q.name,color:q.color,pos:q.pos,objLen:q.obj.length,
   got:q.pres.filter(l=>q.obj.includes(l)).length,obj:q.obj.slice(),turns:q.turns,pres:q.pres.slice(),cred:q.cred,exam:q.exam}))};}

return{CAT,LOC_CAT,CENTRAL,MED,NEED_CRED,NEED_EXAM,PAWN,newGame,act,skip,view};
});
