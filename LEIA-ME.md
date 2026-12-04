# Cr3denci4dos

O menu agora tem duas opções:

- **Partida local**: o passa-e-joga de sempre. Um aparelho vai de mão em mão.
- **Partida online**: cada pessoa joga do próprio celular ou computador. Quem cria a sala recebe um código de 4 letras e um link para compartilhar.

## O que tem na pasta

| Arquivo | Para que serve |
|---|---|
| `server.js` | Servidor do modo on-line. Usa só o Node, sem pacotes para instalar. |
| `public/index.html` | A página do jogo (menu, tabuleiro, cartas). |
| `public/game.js` | As regras. O mesmo arquivo roda no navegador e no servidor. |
| `public/questions.js` | As 300 cartas de Desafio. |
| `public/pecas/` | As artes das 18 peças de local e do verso, recortadas da folha de impressão. |
| `public/sons/` | Trilha e efeitos sonoros. Créditos abaixo e na página "Sobre o jogo". |

## Rodar no seu computador

1. Instale o Node.js 18 ou mais novo (nodejs.org).
2. Abra o terminal nesta pasta e rode `node server.js`.
3. Acesse o endereço que aparece no terminal, por exemplo `http://localhost:3000`.

O terminal também mostra um endereço do tipo `http://192.168.x.x:3000`. Quem estiver **na mesma rede Wi-Fi** abre esse endereço no celular e entra na sala. É o jeito mais simples para sessões de playtest presenciais.

## Pôr na internet (Render, plano gratuito)

1. Crie um repositório no GitHub e envie os arquivos desta pasta. O `server.js` precisa ficar na raiz do repositório, com a pasta `public` ao lado.
2. Entre em render.com com a conta do GitHub.
3. Clique em **New** > **Web Service** e escolha o repositório.
4. Preencha: Language `Node`, Build Command `npm install`, Start Command `node server.js`, Instance Type `Free`.
5. Em **Advanced**, coloque `/health` em Health Check Path.
6. Clique em **Deploy**. Em alguns minutos aparece um endereço `https://….onrender.com`. É esse link que vai para o grupo.

Toda vez que você mudar um arquivo no GitHub, o Render publica a nova versão sozinho.

### Sobre o plano gratuito do Render

- O servidor dorme depois de 15 minutos sem ninguém usando. A primeira pessoa que abrir o link espera cerca de 1 minuto até ele acordar.
- Enquanto tiver alguém com o jogo aberto, a própria página manda um sinal a cada 4 minutos e o servidor fica acordado.
- Quando o servidor dorme ou reinicia, as salas somem. Uma partida só sobrevive enquanto pelo menos uma pessoa estiver com a aba aberta.

## Como funciona o modo on-line

- Na Partida online aparece a lista de salas abertas agora, com quantas pessoas estão em cada uma. Qualquer pessoa pode entrar numa sala que ainda não começou; quem criou a sala pode tirar alguém.
- Na sala de espera, cada pessoa escolhe a cor do próprio peão.
- No fim da partida, quem criou a sala pode tocar em **Jogar de novo**: a mesa volta para a sala de espera com o mesmo código.

- O servidor guarda a partida e confere cada jogada. Ninguém vê o objetivo das outras pessoas nem as peças que elas espiaram, e a resposta do Desafio só chega depois que alguém responde.
- A pergunta do Desafio aparece para todo mundo ao mesmo tempo. Quem está na vez escolhe a alternativa.
- Se alguém fechar a aba, é só abrir o link de novo no mesmo aparelho para voltar à mesa.
- Se a pessoa da vez sair de vez, aparece o botão **Pular a vez** para as outras.
- As salas ficam na memória do servidor. Se o servidor reiniciar, as partidas em andamento se perdem. Salas paradas são apagadas sozinhas depois de algumas horas.

## Atalhos de teclado

Funcionam no computador e não aparecem na tela.

| Tecla | O que faz |
|---|---|
| E | Espiar |
| D | Encarar o Desafio |
| I | Pegar o item (Credencial ou Exame médico) |
| P | Passar a vez |
| Z, Backspace ou Ctrl+Z | Desfazer o último passo |
| V | Ver a peça onde o peão da vez está |
| O | Ver o seu objetivo |
| H | Histórico |
| R | Regras |
| Setas | Andar um espaço na direção da seta (voltar desfaz o passo) |
| M | Liga e desliga o som |
| K ou ? | Abre a lista de atalhos (também no botão Atalhos, no canto do tabuleiro) |
| + / − / 0 | Aproximar, afastar e ver o tabuleiro inteiro |
| A B C D ou 1 2 3 4 | Responder o Desafio |
| Enter | Começar o turno, fechar o resultado ou a janela |
| Esc | Fechar janelas e o menu do peão; na peça espiada, guarda o segredo |

## Som

- **Trilha:** "Bleeping Demo", de Kevin MacLeod (incompetech.com). Licença Creative Commons: By Attribution 4.0 (creativecommons.org/licenses/by/4.0). O crédito é obrigatório e está na página "Sobre o jogo".
- **Efeitos:** "UI Audio", de Kenney (kenney.nl), domínio público (CC0).
- Acerto, erro, item, vez e vitória são sons sintetizados no próprio navegador, sem arquivo.
- O botão de alto-falante, no topo, abre o controle de som, com volumes separados para música e efeitos. A escolha fica salva no aparelho.

## Jogar contra a máquina (modo neste aparelho)

Na tela do novo jogo, a mesa começa com 2 lugares (ou com a última mesa usada neste navegador). O botão **+ Adicionar pessoa** abre novos lugares até 6, e o **×** de cada linha remove um lugar (mínimo de 2). Cada lugar tem um seletor **Pessoa | Máquina**.

Por enquanto, a máquina joga sempre no nível Médio. Os níveis já existem em `public/bot.js` e voltam para a tela quando a escolha for liberada:

| Nível | Acerta o Desafio | Como anda |
|---|---|---|
| Fácil | cerca de 45% | às vezes anda sem rumo |
| Médio (padrão) | cerca de 70% | quase sempre pelo melhor caminho |
| Difícil | cerca de 90% | sempre pelo melhor caminho |

A máquina só usa o que poderia saber: as peças reveladas, as que ela espiou e os objetivos, que são abertos. Ela joga sozinha, uma ação por vez, num ritmo que dá para acompanhar. Com uma pessoa só na mesa, não aparece a tela de passar o aparelho. A lógica fica em `public/bot.js`.

## Tela de vitória

Quando alguém completa o objetivo, a tela mostra um selo de VITÓRIA com confete, quanto tempo e quantos turnos durou a partida, e um ranking com todas as pessoas: peças espiadas, casas andadas, acertos e erros no Desafio, e itens pegos (Credencial Plena e Exame médico). Cada pessoa também pode ganhar um título divertido pelo seu estilo de jogo: **Enciclopédia Ambulante** (acertou todos os Desafios que tentou), **Olho de Lince** (quem mais espiou), **Maratonista** (quem mais andou) ou **Raposa da Recepção**. A lógica de estatísticas e títulos fica em `gameStats()`, no `public/game.js`.

## Segredos (não conte para a mesa)

Três jeitos de molhar o tabuleiro. No on-line, toda a sala vê a água e a mensagem, e o efeito pode acontecer no máximo uma vez a cada 6 segundos.

- **Piscina ou Comedoria:** abra a peça grande de uma delas, já revelada, e clique nela mais 4 vezes seguidas, rápido.
- **Copo derrubado:** na sua vez, arraste o seu peão para fora do tabuleiro e solte.
- **Sorte:** ao marcar Presença na Piscina ou na Comedoria, há 1 chance em 10 de derramar (`FX_CHANCE`, no `index.html`).

A água seca sozinha em uns 25 segundos.

## Métricas de uso (opcional)

O jogo pode mandar eventos de uso para o [PostHog](https://posthog.com) (tem plano gratuito) para você entender como as pessoas estão jogando: em qual tela elas ficam mais tempo, quanto dura cada turno, quais ações usam mais, se acertam ou erram o Desafio, se abrem as regras, se acham o segredo da água, e quanto tempo e turnos cada partida leva.

Por padrão isso está **desligado**: nada é carregado nem enviado enquanto a chave não for preenchida. Para ativar:

1. Crie uma conta gratuita em [posthog.com](https://posthog.com) e um projeto.
2. Copie a "Project API Key" do projeto.
3. Abra `public/index.html`, procure por `const POSTHOG_KEY=''` e cole a chave entre as aspas. Se o projeto não for na região padrão (US), ajuste também `POSTHOG_HOST` para o endereço que o PostHog mostrar.
4. Suba o arquivo de novo (ou mexa direto no `index.template.html` da pasta `tools` e rode `build.py`, se preferir manter o processo de build).

Nenhum evento leva o nome de quem está jogando — só contagens e escolhas (por exemplo, "respondeu o Desafio, acertou, categoria Esportes"). Erros do JavaScript também são enviados, para ajudar a pegar bugs que aconteceram na tela de alguém.

## Limites deste protótipo

- O arquivo `questions.js` fica acessível pelo navegador (o modo neste aparelho precisa dele). Quem souber procurar consegue ver as respostas. Para playtest entre conhecidos isso não deve pesar.
- Abrir o `index.html` direto do computador (sem servidor) funciona só no modo neste aparelho. O modo on-line precisa do `server.js` rodando.
