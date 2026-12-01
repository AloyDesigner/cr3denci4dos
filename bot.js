// Cr3denci4dos · a máquina (pessoas virtuais do modo neste aparelho).
// Decide uma ação por vez, olhando só o que ela poderia saber: peças reveladas, peças que ela espiou
// e os objetivos (que são abertos). A única "trapaça" é saber a resposta do Desafio, e ela acerta
// com uma chance que depende do nível.
(function(root,factory){const B=factory();if(typeof module==='object'&&module.exports)module.exports=B;else root.Bot=B;})(this,function(){
'use strict';
const LEVELS={
 facil:{label:'Fácil',acerto:.45,erraRumo:.35},   // acerta menos e às vezes anda sem rumo
 medio:{label:'Médio',acerto:.7,erraRumo:.12},
 dificil:{label:'Difícil',acerto:.9,erraRumo:0}};
const CENTRAL='Central de Atendimento',MED='Atendimento Médico';
const NEED_CRED=['Basquete','Ginásio','Quadra de Tênis','Tênis de Mesa'],NEED_EXAM=['Piscina','Academia'];

function bfs(S,src){const d={[src]:0},q=[src];while(q.length){const x=q.shift();for(const y of S.nadj[x])if(!(y in d)&&y!=='REC'){d[y]=d[x]+1;q.push(y);}}return d;}
const occ=(S,n,ex)=>S.players.filter((p,k)=>p.pos===n&&k!==ex).length;
const cap=(S,n)=>n==='REC'?99:(S.nodes[n].loc?2:1);
const room=(S,n,ex)=>occ(S,n,ex)<cap(S,n);
const knows=(S,p,id)=>!!(S.revealed[id]||p.known.includes(id));
const itemsOk=(p,l)=>!(NEED_CRED.includes(l)&&!p.cred)&&!(NEED_EXAM.includes(l)&&!p.exam);
function canChallenge(S,p,l){return l!==CENTRAL&&p.obj.includes(l)&&!p.pres.includes(l)&&itemsOk(p,l)&&S.copies[l]>0;}

// Escolhe para onde ir: um local do objetivo já conhecido, um item que falta ou uma peça ainda desconhecida.
function target(S,k,lv){const p=S.players[k],d=bfs(S,p.pos),rest=p.obj.filter(l=>!p.pres.includes(l));
 const needCred=!p.cred&&rest.some(l=>NEED_CRED.includes(l)),needExam=!p.exam&&rest.some(l=>NEED_EXAM.includes(l));
 const c=[];
 for(const id in S.nodes){const n=S.nodes[id];if(!n.loc||id===p.pos||d[id]===undefined)continue;
  if(knows(S,p,id)){
   if(canChallenge(S,p,n.loc))c.push({id,score:d[id]-4});           // objetivo conhecido: prioridade máxima
   else if(n.loc===CENTRAL&&needCred)c.push({id,score:d[id]-2});
   else if(n.loc===MED&&needExam)c.push({id,score:d[id]-2});}
  else c.push({id,score:d[id]});}                                   // peça desconhecida: vale espiar
 if(!c.length)return null;
 if(Math.random()<LEVELS[lv].erraRumo)return c[Math.floor(Math.random()*c.length)].id;
 c.sort((a,b)=>a.score-b.score);return c[0].id;}

// Entre as casas ao alcance (contadas do ponto de partida), a que mais aproxima do alvo.
function stepToward(S,k,goal){const p=S.players[k],moved=S.undo.reduce((t,u)=>t+u.d,0),A=S.undo.length?S.undo[0].pos:p.pos,budget=S.actions+moved;
 const dA=bfs(S,A),dG=bfs(S,goal);let best=null;
 for(const id in dA){if(id==='REC'||id===A||dA[id]>budget||!room(S,id,k)||dG[id]===undefined)continue;
  const left=budget-dA[id],sc=dG[id]*10-left;if(!best||sc<best.sc)best={id,sc,dg:dG[id]};}
 const here=dG[p.pos]===undefined?99:dG[p.pos];
 return best&&best.dg<here?best.id:null;}

function decide(S,lv){lv=LEVELS[lv]?lv:'medio';const k=S.cur,p=S.players[k],pd=S.pending,n=S.nodes[p.pos];
 if(pd){
  if(pd.kind==='spy')return pd.ok&&pd.special!=='central'?{t:'challenge'}:{t:'keep'};
  if(pd.kind==='question'){const right=S.curQ?S.curQ.a:0;
   if(Math.random()<LEVELS[lv].acerto)return{t:'answer',k:right};
   const wrong=[0,1,2,3].filter(x=>x!==right);return{t:'answer',k:wrong[Math.floor(Math.random()*wrong.length)]};}
  if(pd.kind==='result')return pd.win?null:{t:'close'};}
 if(n.loc&&S.revealed[n.id]){if(n.loc===CENTRAL&&!p.cred)return{t:'take'};if(n.loc===MED&&!p.exam)return{t:'take'};}
 if(S.actions>=1&&n.loc){
  if(knows(S,p,n.id)&&canChallenge(S,p,n.loc))return{t:'challenge'};
  if(!knows(S,p,n.id))return{t:'spy'};}
 if(S.actions<1)return{t:'end'};
 const goal=target(S,k,lv);if(!goal)return{t:'end'};
 const to=stepToward(S,k,goal);
 return to?{t:'move',to}:{t:'end'};}

return{LEVELS,decide};
});
