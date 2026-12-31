# Novidades do RPG Maker

Aqui você encontra, em linguagem simples, o que mudou no app a cada versão.

> Este é o histórico para quem joga. Os detalhes técnicos (arquivos, regras e testes) ficam num arquivo separado, para quem desenvolve: [docs/dev/CHANGELOG.md](docs/dev/CHANGELOG.md).

---

## 2.4.2 — 31/12/2026

Histórias longas salvam e ficam fáceis de ler, e as peças entram maiores na mesa.

**História do personagem**
- Histórias longas agora **salvam**. Antes, um texto muito grande dava "Erro interno do servidor". O limite agora é de um milhão de caracteres.
- **Cada Enter começa um parágrafo.** Um texto colado do Word não fica mais todo grudado. Isso vale também para o livro do mundo, as regras dos sistemas, as notas, os conteúdos e o diário da mesa.
- Uma linha com **---** é sempre uma divisória. Antes, ela podia transformar o texto de cima num título enorme.
- A história rola **dentro da própria caixa**, na ficha e na pré-visualização: a página não cresce mais com o texto, e as abas e os botões continuam por perto. Depois de rolar, aparece o botão **Voltar ao início**.
- O arquivo de **Exportar/Importar** personagem aceita essas histórias longas.

**Mesa**
- As peças novas (personagens, criaturas e NPCs) entram com **2×2 casas**, para dar para ver a foto sem aproximar tanto. As que já estão na mesa continuam do tamanho em que estavam; para mudar, arraste a alça do canto da peça ou use **−** e **+** na Ficha.

## 2.4.1 — 24/12/2026

Correção do Bestiário.

**Correção**
- No **Bestiário**, tocar em **Novo** ou abrir um monstro deixava a tela carregando para sempre. Agora a ficha abre normalmente.

## 2.4.0 — 24/12/2026

A Vida de todos no canto da mesa, com a batalha na ordem da fila; dano e cura em várias peças com a Defesa descontando sozinha; fichas de criaturas e NPCs iguais às do livro, atualizadas na hora na mesa; uma mesa mais limpa; e um efeito diferente ao aprimorar uma habilidade.

**A batalha nos retratos da Vida**
- Na batalha, os retratos do canto do mapa ficam na **ordem da fila**: de cima para baixo, você vê de quem é a vez e quem vem depois. Quem não está na batalha fica embaixo, em **Fora da batalha** (toque para abrir). Quando a batalha acaba, os retratos voltam aos grupos de sempre.
- Enquanto todos rolam a iniciativa, o resultado aparece no retrato de quem já rolou, e quem falta fica com um dado apagado.
- O painel **Batalha** saiu, e o atalho **B** com ele: tudo fica nos retratos e na barra da rodada.
- **Para o Mestre:**
  - Para começar, toque em **Batalha**, ao lado de **Vida**: as peças vivas já vêm marcadas com um ✓, no mapa e nos retratos. Toque para tirar ou pôr e depois em **Rolar iniciativa**.
  - Toque na **Rodada** para abrir o menu da batalha: **Passar rodada** (ou **Definir a ordem agora**, enquanto rolam a iniciativa) e **Finalizar batalha**.
  - Para mudar a ordem, arraste o retrato para cima ou para baixo. No celular, arraste pela alça da direita.
  - Para tirar uma peça da batalha, ou pôr uma que chegou depois, abra a Ficha dela na aba **Combate**.
- O botão **Dano e cura** ganhou o ícone de mira (as espadas ficaram com a Batalha).

**Vida de todos na mesa e dano e cura mais rápidos**
- No canto de cima do mapa ficam os retratos de todas as peças da cena, com a **Vida** (e o escudo) e a **Centelha**, sem painel por trás, como num jogo. Eles vêm em grupos: **Personagens** (os seus primeiro), **NPCs** e **Criaturas** (estas ficam recolhidas até você abrir). Toque num retrato para escolher a peça; dois toques abrem a Ficha. O botão **Vida** recolhe ou mostra os retratos. A Vida dos monstros e dos NPCs continua aparecendo só para o Mestre.
- Novo **Dano e cura** (ao lado de **Vida**): toque nos alvos, no mapa ou nos retratos, escolha o número e toque em **Dano** ou **Curar**. O golpe vai para todos de uma vez, e os alvos continuam escolhidos para o próximo.
- O número ficou mais rápido de pôr: atalhos **1**, **2**, **5** e **10**, além de **−** e **+**. Isso vale também na aba Combate da Ficha.
- Os retratos também servem para escolher os alvos das **habilidades com alvos**, não só o mapa.
- Quando uma peça leva dano ou cura, o número sobe dela no mapa (**−5** em vermelho, **+3** em verde).
- A lista de retratos ganhou mais espaço em volta de cada um e uma **alça embaixo** para mudar a altura (em telas grandes, cabem todos). Dois toques na alça voltam à altura automática.

**Batalha mais limpa**
- A barra da batalha mostra só a **Rodada**. De quem é a vez aparece ao parar o mouse nela e no contorno dourado do retrato, no canto do mapa.
- **Finalizar ação** ganhou um ícone de RPG: a **espada na pedra**. No computador, é só o ícone, à direita do seu retrato na sua vez (o nome aparece ao parar o mouse; com os retratos recolhidos, ele fica na barra da batalha). No celular, aparece com o nome embaixo do mapa, em cima das ferramentas, perto do polegar.

**Mesa mais limpa, para não distrair**
- A peça no mapa ficou só com o retrato: a barra de Vida e os ícones dos efeitos saíram dela e ficam nos retratos do canto do mapa e na Ficha. O nome aparece ao passar o mouse.
- O anel de quem está na vez não pisca mais.
- Com o chat fechado, a rolagem aparece só com os dados no meio da mesa (saiu o aviso repetido no canto).
- Saíram os avisos repetidos: "Role a iniciativa" (o botão da barra da batalha já pede) e o aviso depois de dar dano e cura em várias peças.
- A barra de cima não mostra mais "Ao vivo" o tempo todo: só "Conectando…" quando a conexão cai.
- As ferramentas do mapa ficaram só com os ícones (o nome aparece ao parar o mouse), sem o "100%" do zoom.
- "Selecionar várias" aparece só no celular (no computador, use o Ctrl). O "Dano e cura" fica só ao lado de **Vida**.
- O painel **Peças** perdeu a aba **Na mesa** (os retratos do canto já mostram as peças da cena).

**A Defesa desconta o dano sozinha**
- Ao dar dano numa criatura ou num NPC, escolha o tipo: **Física** (golpes e armas), **Sobrenatural** (magia, sombras e elementos) ou **Ignora** (sem Defesa). A mesa desconta a Defesa daquele tipo (a cada 3 pontos, 1 de dano a menos); depois o escudo absorve e o resto sai da Vida. Os personagens não têm Defesa, então o dano neles entra inteiro.
- A cura e o dano por turno dos efeitos não passam pela Defesa.
- Nas **habilidades com alvos** que tiram Vida, escolha o **Tipo do dano**: **Física** ou **Sobrenatural**. As habilidades que já existiam ficam como **Sobrenatural**. O arquivo exportado do personagem leva o tipo junto (os arquivos antigos continuam abrindo).

**Fichas de criaturas e NPCs atualizam na mesa**
- Ao salvar uma criatura do bestiário ou um NPC, as peças dele que já estão na mesa mudam na hora, como já acontecia com os personagens. Mudam o nome ("Lobo 2" vira "Lobisomem 2"), a Vitalidade máxima (a Vida atual não passa da nova), a DES, a imagem e os Pulsos. A Defesa nova vale já no próximo golpe, e a Ficha aberta do Mestre também se atualiza.

**Fichas de criaturas e NPCs iguais às do sistema**
- As fichas do **Bestiário** (Monstro comum, Mini-chefe e Chefão / Inteligente) e dos **NPCs** (Secundário e Importante) agora seguem as fichas oficiais do RPG Maker.
- A **Defesa** virou duas: **Defesa Física** (golpes, armas, quedas) e **Defesa Sobrenatural** (magia, sombras, fogo, veneno, raio…). A cada 3 pontos de Defesa, a criatura sofre 1 de dano a menos daquele tipo; a ficha mostra quanto ("−3 de dano"). As criaturas e NPCs que já tinham Defesa ficaram com o mesmo valor nas duas.
- Novo **Valor de Acerto**: o número usado por padrão em qualquer ataque ou habilidade que precise rolar para acertar. Cada ataque pode ter um **Acerto** próprio (deixe em branco para usar o padrão), e o Acerto aparece no chat junto com o dano.
- **Habilidades de Pulso**: o Mini-chefe tem 1 (custa 1 Pulso). O Chefão tem até 3, cada uma com o seu **custo em Pulso** e, se ele tiver Pulso de Brasa, o **Aprimoramento com Pulso de Brasa** (um reforço usado junto com a habilidade, não outra habilidade). Na mesa, **Usar** gasta os Pulsos do custo e **Aprimorar** gasta também o Pulso de Brasa.
- O **NPC Importante** que luta ganhou **Pulso** (2 ou 3 usos), **Pulso de Brasa** e até 3 Habilidades de Pulso, como o Chefão. O NPC Secundário continua sem Pulso.
- Saíram do Chefão a **Centelha**, a **Brasa** e as habilidades com Centelha (as fichas do sistema não têm). As **Notas do Mestre** ficam só no Chefão (e nos NPCs); as notas antigas de Monstros e Mini-chefes foram apagadas.
- Nos **Efeitos especiais**, a Corrosão virou duas: **Corrosão (Física)** e **Corrosão (Sobrenatural)**.
- Continuam como antes: a **DES** (iniciativa), a **imagem** e a **categoria** dos NPCs.

**Efeito diferente ao aprimorar uma habilidade**
- Na habilidade com alvos e aprimoramento (Brasa), a parte **Alvos na mesa** ganhou a chave **Outro efeito ao aprimorar**. Ela abre uma cópia do efeito para você mudar o que quiser no aprimorado: mais turnos, mais dano por turno, **Perde a vez**… Sem a chave, o aprimorado põe o mesmo efeito, como antes.
- O efeito pode existir só no aprimorado (por exemplo, a habilidade só atordoa quando você gasta Brasa). Nesse caso, o **Usar** comum rola sem pedir alvos, e o **Aprimorar** pede as peças.
- O editor mostra também o dado do aprimorado ("Aprimorada, rola 2d8"), e o resumo da habilidade na ficha mostra o efeito aprimorado. Na mira, a barra diz que a habilidade está aprimorada.
- Vale para as habilidades do personagem e das classes, e o arquivo exportado do personagem leva o efeito aprimorado junto (os arquivos antigos continuam abrindo).

---

## 2.3.0 — 14/12/2026

Habilidades com alvos (dano, cura e efeito em várias peças de uma vez), o efeito que faz perder a vez na batalha e o fundo animado com runas, dados e mapas.

**Habilidades com alvos: dano, cura e efeito de uma vez**
- Ao criar ou editar uma habilidade (do personagem ou de uma classe), a parte **Alvos na mesa** deixa ligar **Escolher alvos ao usar**. Ali você diz o que o dado da habilidade faz nas peças (**tira Vida**, **devolve Vida** ou **só aparece no chat**) e pode **pôr um efeito pronto** nelas, como **Atordoado** com **Perde a vez**.
- Na mesa, ao tocar em **Usar**, o mapa pede os alvos: toque nas peças afetadas (elas ganham uma mira vermelha) e em **Usar** na barra de baixo. O dano (o escudo absorve primeiro) ou a cura e o efeito vão para todas as peças de uma vez, sem precisar pôr um por um na aba Combate.
- **Cancelar** (ou Esc) desiste sem gastar Centelha. No celular, a Ficha se recolhe enquanto você escolhe e volta depois.
- O chat conta quem foi atingido e qual efeito entrou, sem revelar a Vida das criaturas. Peças mortas ficam de fora.
- A habilidade com alvos ganha um ícone de mira e um resumo na ficha. O arquivo exportado do personagem leva os alvos junto (arquivos antigos continuam abrindo).

**Efeito que faz perder a vez**
- Ao pôr um efeito numa peça (aba **Combate** da Ficha → **Efeito**), agora há a chave **Perde a vez**. Na batalha, quando chega a vez dessa peça, ela é pulada sozinha e o chat avisa ("Lobo perde a vez (Atordoado)").
- Cada vez pulada conta como um turno do efeito: um **Atordoado** de 1 turno faz a peça perder só uma vez. O dano ou a cura por turno do efeito continua valendo no turno pulado.
- Se todas as peças da batalha estiverem perdendo a vez, a fila dá uma volta e para na próxima, para a batalha não ficar girando sozinha.

**Fundo animado com runas, dados e mapas**
- As brasas do fundo animado saíram. No lugar, **runas**, **dados** (d20, d8 e d6) e **mapas** (um mapa com trilha e um X, e uma rosa dos ventos) aparecem devagar em lugares diferentes da tela, ficam um pouco e somem, desenhados em traço fino na cor do tema (dourado no Escuro, como um entalhe nas madeiras).
- Continua atrás dos cartões e longe da Mesa, e a chave é a mesma: **Configurações → Tema → Fundo animado**. Quem já tinha desligado continua com ele desligado.

---

## 2.2.0 — 14/12/2026

NPCs com categoria (Vilão, Aliado ou Neutro) e NPCs e Bestiário em cartões, uma cor e um ícone para cada menu, a mãozinha em todos os botões, o fundo animado e a ficha atualizando a mesa na hora.

**Fundo animado de brasas**
- Atrás das telas do app, brasas sobem devagar, como numa fogueira. Ficam atrás dos cartões e não atrapalham a leitura. A Mesa não tem, para não disputar a atenção com o mapa.
- A cor acompanha o tema: laranja no Escuro, mais suave no Claro e no Roxo, dourada na madeira.
- Para ligar ou desligar, use **Configurações → Tema → Fundo animado**. A escolha vale só para o aparelho em que você mudou.
- Se o seu aparelho pede menos movimento (acessibilidade), o fundo animado começa desligado; você pode ligar mesmo assim. Quando a aba do navegador fica escondida, as brasas param, para não gastar bateria.

**Cada menu com a sua cor**
- Cada menu tem agora uma cor e um ícone próprios: **Personagens** azul, **Mesas** verde, **Mundos** turquesa, **Sistemas** roxo, **Classes** dourado, **NPCs** laranja e **Bestiário** vermelho (Tutorial e Configurações ficam em cinza).
- A cor aparece no ícone grande ao lado do título de cada página, nos ícones do menu lateral (o menu aberto ganha um fundo e um risco nessa cor) e nos detalhes dos cartões: o ícone dos cartões de Mesas, Mundos e Sistemas, a faixa de cima das Classes, o selo do Grau dos personagens, a borda ao passar o mouse e os títulos das seções.
- As cores acompanham o tema: mais vivas no Escuro, mais suaves no Roxo e nas madeiras.

**Mãozinha nos botões**
- Todos os botões do app mostram a mãozinha ao passar o mouse, como o **Finalizar ação** da batalha e os de **Excluir**. Os botões desligados mostram o sinal de "não pode".

**NPCs e Bestiário em cartões, como os personagens**
- A lista de **NPCs** virou uma galeria de cartões, no estilo de **Meus personagens**: a imagem grande em cima (sem imagem, a máscara), o nome, a ocupação e uma linha da motivação ou das notas. No pé ficam a Vida e, em ícones, quantas peças dele estão nas mesas e o mundo.
- **Categoria do NPC:** no formulário, escolha **Vilão**, **Aliado** ou **Neutro**. O cartão ganha a cor da categoria, no selo, na borda e numa faixa: **vermelho** para o vilão, **azul** para o aliado e **âmbar** para o neutro. Os NPCs que você já tinha começam como Neutro. Só você vê a categoria; os jogadores não.
- A busca dos NPCs também acha pela categoria: escreva "vilão" e aparecem os vilões.
- O **Bestiário** também virou uma galeria de cartões, com a foto mais baixa que a dos personagens. O tipo (Monstro, Mini-chefe ou Chefão) fica no selo, e no pé aparecem a Vitalidade, a Defesa e os Pulsos.
- Nas três listas: 4 cartões por linha no computador, 3 no tablet e 2 no celular.

**Ficha atualizada na hora na mesa**
- Quando alguém salva a ficha na tela do personagem (nome, Grau, atributos, Vida, foto ou habilidades), a mesa aberta muda na hora para todos: a peça no mapa e a **Ficha** aberta mostram a novidade sem precisar recarregar a página.
- Vale também para você: se a mesa estiver aberta em outra aba ou no celular, ela atualiza sozinha quando você salva a ficha.

---

## 2.1.0 — 14/12/2026

Classes e NPCs com menus próprios, fichas montadas pela tela, a Mesa com visual novo (com tudo da peça na Ficha e dados 3D), o visual moderno no app todo e os personagens em cartões.

**Meus personagens em cartões com retrato**
- A lista de personagens virou uma galeria: cada personagem é um cartão com o **retrato grande** em cima (sem foto, a inicial grande na cor da classe), o **Grau** num selo, o nome, a raça e a classe e uma linha da história. No pé, Vida, Centelha, Brasa e Movimento e, em ícones, o sistema e o mundo da ficha.
- **Editar** e **Excluir** ficam nos botões redondos do canto do retrato; o resto do cartão abre a ficha.
- **Buscar:** escreva parte do nome e a lista mostra só quem combina, olhando todas as páginas.
- Agora são **12 personagens por página** (antes, 6): **4 por linha** no computador, 3 no tablet e 2 no celular. Em telas grandes, os cartões param de crescer num tamanho máximo, e a lista fica no meio da tela. No celular, os filtros de sistema e de mundo ficam lado a lado.

**Mesa: tudo da peça na Ficha, Visão em cima das ferramentas e Ctrl+C / Ctrl+V**
- **O cartão solto da peça saiu.** Tudo o que ele tinha agora fica na **Ficha** (o painel da esquerda):
  - em cima, a Vida, a Centelha e a Brasa;
  - embaixo delas, os botões da peça: tamanho (**−** e **+**), **Centralizar**, **Duplicar**, a ficha completa e **Tirar da mesa**;
  - na aba **Combate**, o **Morreu?** / **Reviver** do Mestre.
- **O Mestre abre criaturas e NPCs na Ficha:** a aba **Ficha** mostra os ataques e as habilidades da criatura do bestiário (ou a ficha do NPC), e a aba **Combate**, o dano, a cura e os efeitos.
- **Dois toques numa peça abrem a Ficha dela.** Um toque só escolhe a peça; com a Ficha aberta, um toque noutra peça troca a Ficha para ela. No teclado, **Enter** escolhe a peça e, de novo, abre a Ficha.
- **Ctrl+C e Ctrl+V duplicam as peças escolhidas** (no computador). A cópia vai para a casa livre mais perto da original, como no botão **Duplicar**.
- **Visão:** com a névoa ligada, escolha uma peça e a barra da **Visão** aparece em cima da barra de ferramentas, com uma marca a cada 12 casas.
- **Batalha no canto de cima, à direita do mapa:** a barra com a rodada, de quem é a vez e o **Finalizar ação** saiu de baixo.
- **Telas mais limpas:** as explicações dos painéis (Ficha, Batalha, Cenas, Campanha, Mesa, Jogadores e Peças) foram para o **(i)**, no alto de cada painel. Saíram da tela o texto de como funciona a rodada e o "Toque num atributo ou perícia para fazer um teste".
- **Dados no chat:** os maiores que o d20 (como o d100 ou um d22) usam o desenho do d20.

**Visual moderno no app todo (temas Claro e Escuro)**
- Os temas **Claro** e **Escuro** agora têm o mesmo visual da Mesa no app todo: azul-marinho (ou cinza-azulado no claro), botões e destaques em azul, menu lateral liso (sem madeira), fundo sem a grade e títulos na mesma letra do texto, mais fácil de ler.
- O **Roxo**, a **Madeira escura** e a **Madeira clara** continuam exatamente como eram.
- Em **Configurações → Tema**, as miniaturas do Claro e do Escuro mostram as cores novas.

**Mesa: dados 3D e dados desenhados no chat**
- **Dados 3D:** toda rolagem (sua ou de outra pessoa) aparece com dados de verdade girando no meio do mapa. Eles quicam, giram cada vez mais devagar e param mostrando o número sorteado; o total aparece embaixo. Vale para o **d4, d6, d8, d10, d12 e d20**. O **d100** vira dois d10 (um das dezenas, de 00 a 90, e um das unidades). Na vantagem, o dado que não conta fica cinza.
- O resultado continua vindo do servidor: o dado 3D só mostra o número que saiu, igual para todos da mesa.
- **Dá para desligar:** em **Configurações**, aba nova **Mesa**, chave **Dados 3D** (vale só para o aparelho em que você mudou). Desligados, os dados aparecem desenhados, como antes. Quem usa "reduzir movimento" no aparelho começa com os Dados 3D desligados e pode ligar.
- **Dados desenhados no chat:** cada dado tem o seu formato: o triângulo do d4, o cubo do d6, o losango do d8, a pipa do d10, o pentágono do d12 e o d20. Com vários dados (como `3d6`), aparece um dado com "×3" no canto.

**Mesa: Peças em abas, cores na Batalha e ajustes no celular**
- **Cartão da peça sem combate:** a linha com os efeitos e o botão Combate saiu do cartão. Dano, cura, escudo e efeitos ficam só na **Ficha**, na aba **Combate** (atalho **X**). Com essa aba aberta, tocar noutra peça do mapa troca a Ficha para ela.
- **O cartão da peça não fica mais por baixo da barra da batalha** quando é arrastado para perto dela.
- **Ícones dos efeitos no mapa mais limpos:** uma bolinha sólida (verde para bom, vermelha para ruim) com um contorno, que aparece bem em cima da peça e do mapa.
- **Peças em abas:** **Personagens**, **NPCs**, **Bestiário** e **Na mesa** (a lista de todas as peças da cena), lado a lado, cada uma com o seu ícone. NPCs e Bestiário são só do Mestre. A **Criatura avulsa** fica embaixo de todas as abas.
- **Batalha com cores:** na fila, cada personagem tem a cor do jogador dono (a mesma do chat), com o nome dele; as criaturas ficam em **vermelho** e os NPCs em **laranja**.
- **Dados só no chat:** a ferramenta **Dados** saiu da barra de baixo do mapa. No chat, os botões vão do **d4 ao d20** (o d6 voltou). O d100 e vários dados de uma vez continuam pela fórmula (`1d100`, `3d6`) e pelas rolagens prontas do sistema.
- **Visão das peças:** só aparece no cartão com a **névoa ligada** (sem névoa, todos veem tudo). No lugar dos botões prontos, uma **barra de arrastar** de "Só a peça" até 60 casas, com o número ao lado para digitar. Enquanto arrasta, o círculo da visão aparece no mapa; ao soltar, fica salvo.
- **Barra de cima:** as bolinhas de quem está online saíram (elas ficam na **Mesa**, aba **Jogadores**). No celular, o nome da mesa saiu para os menus caberem, e os ícones se espalham pela barra.
- **Barra de ferramentas no celular numa linha só**, sem o botão da mira cair para baixo.

**Mesa: Combate na Ficha e efeitos com ícones**
- **Combate agora é uma aba da Ficha**, depois do Inventário: dano, cura, escudo e efeitos. No cartão da peça, o botão **Combate** abre a Ficha nessa aba (atalho **X**).
- **Todos podem dar dano, cura e efeitos em qualquer peça**, até nos monstros e NPCs, sem esperar o Mestre. A Vida dos monstros continua escondida dos jogadores. O escudo continua com o dono da peça e o Mestre.
- **Criaturas, NPCs e os personagens dos outros** também aparecem na Ficha (em "Outras peças"), só com a aba Combate.
- **Efeitos com ícones:** cada efeito é uma bolinha com um desenho (verde = bom, vermelho = ruim). Pare o mouse em cima para ver o nome e os turnos ("Sangrando - 3 turnos"); o dano ou a cura por turno aparece num selo no canto. Toque no ícone para ver tudo e **Tirar**. No mapa, os mesmos ícones ficam no canto da peça.
- **Efeitos prontos sem números:** são 18 ícones (Envenenado, Sangrando, Queimando, Congelado, Atordoado, Cego, Abençoado, Regenerando…). Eles trazem só o nome e o tipo; a duração e o dano ou cura por turno ficam com quem põe o efeito.
- **Vida máx. e Centelha máx.** (que mudam o máximo enquanto o efeito dura) e a Vantagem/Desvantagem nos testes foram para **Mais opções**, fechado. Para tirar Vida na hora, use **Dano**.

**Mesa: chat, Jogadores dentro da Mesa e a Visão das peças**
- **Dicas do chat num botão:** a linha "Dica: 2d6+3 rola…" embaixo do chat saiu. As dicas de rolagem agora ficam no **(i)**, no canto de cima do chat: toque para abrir e fechar.
- **Rolagem no chat:** aparece o **d20 desenhado**, o número grande ao lado e o resultado do teste (**Sucesso Bom**, **Fracasso**…). A fórmula ("2d20kh1") saiu: com **Vantagem** ou **Desvantagem**, isso aparece ao lado de "Resultado". O dado que não valeu fica pequeno, ao lado.
- **Jogadores agora fica dentro da Mesa:** o menu **Mesa** (a engrenagem) tem duas abas, **Jogadores** e **Mesa**. As bolinhas de quem está online e o atalho **J** abrem a Mesa direto na aba Jogadores.
- **Visão das peças mais clara:** no cartão da peça, o Mestre escolhe a visão num toque: **Só a peça**, 2, 4, 6, 8, 12 ou 20 casas (com os metros ao parar o mouse), ou digita outro valor em **Outro** (até 60). Ao passar o mouse num botão, o círculo da visão aparece no mapa antes de escolher.
- **Tamanho com animação:** ao aumentar ou diminuir uma peça, ela cresce ou encolhe com um leve pulo, em vez de mudar de repente.

**Mesa com visual novo (parte 3: como na imagem de referência)**
- **Cores novas:** a Mesa ficou azul-marinho, com destaques em azul vivo, nos temas escuros (e numa versão clara, no mesmo estilo, nos temas claros). A Vida é vermelha, a Centelha azul, a Brasa laranja e o Mestre continua dourado.
- **Habilidades e Inventário agora ficam dentro da Ficha**, em abas: **Atributos**, **Habilidades** e **Inventário**. Eles saíram da barra de cima e de **Mais**. Os atalhos **H** e **I** continuam: abrem a Ficha direto na aba.
- **Ficha:** no alto, o retrato maior, o nome, a classe e o Grau, o **Movimento** e as barras de Vida, Centelha e Brasa, cada uma com o seu ícone. Os atributos mostram o nome inteiro (Força, Destreza…). A Alma, o Dano Extra e o **Editar máximos** ficam na aba Atributos.
- **Chat:** cada mensagem tem uma bolinha com a inicial da pessoa, na cor dela (o Mestre tem uma coroa dourada), o nome colorido, a hora e o texto num balão. Nas rolagens aparece o dado desenhado com o número e o **Resultado** grande, em azul, com o selo do teste ao lado (**Bom**, **Fracasso**…).
- **Embaixo do chat:** o campo **Mensagem…** com o botão azul de enviar, os dados (d4 a d100), as rolagens rápidas e o **Rolar como** (em nome de quem rolar). **Esconder dados** guarda os botões dos dados.
- **Barra de ferramentas do mapa:** no computador, cada ferramenta mostra o nome embaixo do ícone (Mover, Desenhar, Régua, Mapa, Névoa, Dados). A escolhida e o menu aberto lá em cima ficam com um fundo azul suave.

**Mesa com visual novo (parte 2: dentro dos painéis)**
- **Chat mais limpo:** nos testes, o chat mostra só o dado e o resultado (**Fracasso**, **Bom**, **Extremo**…), num selo colorido. A linha com o valor e a tabela ("Iniciativa (DES) 11 · Normal 10+ · Bom 16+ · Extremo 19+") saiu. Para ver quanto precisa tirar, pare o mouse (ou segure o dedo) num atributo ou numa perícia da Ficha.
- **Ficha:** o personagem, a Vida, a Centelha e a Brasa ficam num cartão no alto. Cada recurso tem a sua cor e o seu ícone: Vida em vermelho suave (vermelho forte quando está por um fio), Centelha em azul e Brasa em âmbar. A Alma aparece em lilás e o Movimento em cinza. Atributos e perícias viraram cartões que acendem em azul ao passar o mouse.
- **Batalha:** cada peça da fila fica num cartão com o número da ordem. O nome ganha a linha toda (nada de nome cortado), e o resultado da iniciativa vai embaixo dele. A peça da vez fica azul.
- **Jogadores:** cada pessoa aparece com a inicial na cor dela no chat; o Mestre tem um selo dourado. O código do convite ficou em destaque.
- **Habilidades, Peças, Campanha, Cenas, Mesa e o cartão da peça:** cartões com borda discreta, títulos de seção iguais em todos os painéis e botões de − e + no mesmo estilo. No cartão da peça, Tamanho e Visão ficam juntos num cartão.

**Mesa com visual novo (parte 1: a estrutura)**
- A Mesa ganhou um visual moderno, limpo e sem madeira: grafite com detalhes em azul nos temas escuros e uma versão clara nos temas claros. O dourado ficou para o Mestre.
- **Barra de cima:** o nome da mesa, o seu papel e o "Ao vivo" à esquerda; no meio, os menus só com ícones (pare o mouse em cima para ver o nome e o atalho; o aberto fica azul); à direita, quem está com a mesa aberta agora (as bolinhas com as iniciais abrem **Jogadores**), o chat e a engrenagem da Mesa.
- **Painéis ao lado do mapa:** Peças, Ficha, Batalha e os outros abrem à esquerda, e o chat fica à direita. O mapa ocupa o meio e se ajusta sozinho, sem nada por cima dele.
- **Largura ajustável:** no computador, arraste a borda de dentro de um painel para deixá-lo mais largo ou mais estreito. O app lembra a largura; um duplo clique na borda (ou o botão de voltar, no alto do painel) volta ao tamanho de sempre.
- **Chat e Dados:** o chat ganhou duas abas: **Chat**, com a conversa, e **Dados**, só com as rolagens. Trocar de aba não perde onde você estava.
- **Barra de ferramentas:** embaixo, só com ícones, com a dica ao passar o mouse e a ferramenta escolhida em azul.
- **No celular**, os painéis continuam subindo de baixo, e o chat agora fica sempre no canto direito da barra de cima.
- A opção **Madeira da mesa** saiu de Configurações: a Mesa tem esse visual único. O resto do app continua com o tema que você escolheu.
- As janelas da Mesa não se arrastam mais pela tela: agora ficam encaixadas nas laterais. O cartão da peça continua podendo ser arrastado.

**Dados da mesa: botão Ver animação**
- Se o seu aparelho pede menos movimento, os dados da mesa continuam aparecendo parados, já com o resultado. Agora, embaixo deles, aparece o aviso **Animação reduzida pelo seu aparelho** com o botão **Ver animação**.
- Um toque e os dados rolam de novo na tela. Daí em diante, todas as rolagens rolam até você recarregar a página.
- A escolha vale também para o tutorial: tocou em Ver animação num, o outro anima também.

**Tutorial: botão Ver animação**
- Se o seu aparelho pede menos movimento (no Windows, "Efeitos de animação" desligado; no Android, "Remover animações"; no iPhone, "Reduzir movimento"), o tutorial continua mostrando as cenas paradas, mas agora avisa: **Animação reduzida pelo seu aparelho**.
- Ao lado do aviso fica o botão **Ver animação**: um toque e as cenas animam, em todos os temas do tutorial, até você recarregar a página.
- O botão **Pausar** não aparece mais quando a cena já está parada.

**Listas na ficha do sistema**
- Quem cria um sistema ganhou o campo **Lista**: linhas repetidas com as colunas que você quiser. Exemplos: Armas (Nome, Dano, Alcance) e Magias (Nome, Custo, Efeito).
- Cada coluna é **Texto**, **Número** ou **Rolagem**. Na coluna Rolagem, cada linha tem os seus dados, como `1d8 + 2` ou `1d8 + {FOR}`.
- Na ficha, toque em **Adicionar linha** para pôr um item e no lixo para tirar (até 30 linhas).
- Na mesa, cada linha mostra um botão para cada rolagem: um toque rola no chat com o nome do item ("Espada · Dano").
- Vale também para a ficha de NPC.

**Campos com fórmula na ficha do sistema**
- Dois tipos de campo novos para quem cria um sistema (na ficha e na ficha de NPC):
  - **Calculado**: uma conta com outros campos, que a ficha faz sozinha. Exemplos: Modificador = `({FOR} - 10) / 2` e Defesa = `10 + {AGI}`. O resultado arredonda para baixo, como o modificador do D&D;
  - **Rolagem**: dados com campos, como Ataque = `1d20 + {FOR}`. Na mesa, um toque rola no chat com os valores da ficha.
- Os campos entram entre chaves, pelo nome (`{Agilidade}`) ou pela sigla entre parênteses no nome (`Força (FOR)` → `{FOR}`). Se o sistema usa os Atributos do RPG Maker, `{FOR}`, `{DES}` e os outros também valem.
- Ao editar, o app mostra quais campos você pode usar e avisa se a fórmula estiver errada. A prévia já mostra a conta pronta.

**Seções e prévia na ficha do sistema**
- Quem cria um sistema agora pode dividir a ficha em **seções** com nome, como Combate, Magias ou Equipamento: toque em **Adicionar seção** e ponha os campos abaixo dela, na ordem que quiser. Sem seções, a ficha continua agrupada pelo tipo (Atributos, Perícias, Recursos…).
- Para mudar a ordem, arraste os campos pela alça (no celular também) ou use as setas.
- Ao lado da lista de campos aparece a **prévia** da ficha, que muda enquanto você edita (no celular, na aba **Prévia**). Dá para preencher a prévia para testar: nada dela é salvo.
- As seções valem para a ficha do sistema e para a ficha de NPC, e aparecem na ficha do personagem, na mesa e na página do sistema.

**Novos tipos de campo na ficha do sistema**
- Quem cria um sistema ganhou três tipos de campo novos para a ficha (e para a ficha de NPC):
  - **Marcador**: sim ou não, como Inspiração ou uma condição;
  - **Escolha**: uma opção de uma lista que você escreve, como Alinhamento ou Raça;
  - **Marcas**: de 1 a 10 bolinhas, como os testes contra a morte ou os níveis de exaustão.
- Na ficha, o Marcador é uma caixinha, a Escolha é uma lista e as Marcas são bolinhas para tocar.
- Na mesa, o dono da ficha e o Mestre marcam o Marcador e as Marcas com um toque, na aba **Ficha**.

**Ficha de NPC em cada sistema**
- Cada NPC agora é de um **sistema**. Escolha em **Sistema**, na tela do NPC (o padrão é o RPG Maker). A mesa só aceita NPCs do sistema dela.
- No RPG Maker, nada muda: o NPC continua com a ficha de NPC do livro (Secundário ou Importante).
- Nos outros sistemas, quem criou o sistema monta a **Ficha de NPC** na tela dele, com os mesmos tipos de campo da ficha do sistema (Atributo, Perícia, Recurso, Número e Texto). Dá para começar com os campos da ficha do sistema num toque. O D&D 5ª edição e o Chamado de Cthulhu já vêm com a ficha de NPC pronta.
- Na mesa, tocando na peça do NPC, o Mestre vê a ficha de NPC do sistema: os **Atributos** e as **Perícias** rolam o teste, e a iniciativa usa o atributo da ficha de NPC, quando ele está preenchido.
- A lista de NPCs mostra o sistema de cada um e ganhou o filtro por sistema. Os NPCs que já existiam ficaram no RPG Maker.

**Habilidades que gastam Mana, Energia…**
- Fora do RPG Maker, as habilidades não usam Centelha nem Brasa. Agora cada habilidade pode gastar um **Recurso** da ficha do sistema, como Mana ou Energia.
- Ao criar ou editar a habilidade (na ficha ou na classe), escolha em **Recurso gasto** e diga o **Custo**. Os Recursos são os que o dono do sistema criou na **Ficha do sistema** (a Vida da peça não entra).
- Na mesa, **Usar** gasta o Recurso na hora e o chat mostra quanto saiu (por exemplo, "−3 Mana"). Se não houver o bastante, o app avisa e não usa. O painel **Habilidades** mostra quanto ainda resta.

**Distâncias das habilidades em casas**
- As habilidades do Shard agora falam em casas do tabuleiro (1 casa = 1,5 m): **Passo Ágil** move 1 casa a mais por turno, e **Reflexo das Sombras** move 1 casa (2 casas no aprimoramento).

**Classes criadas por vocês**
- Novo menu **Classes**, ao lado de Sistemas. Lá estão as três oficiais do RPG Maker (**Ashen**, **Shard** e **Lumen**) e as classes que você cria.
- Para criar, toque em **Nova classe** e escolha o sistema. No RPG Maker, a classe escolhe o atributo da **Centelha**: **CON**, **DES** ou **INT** (com o POD, dividido por 2, como nas oficiais).
- Nos outros sistemas, a classe (como Cavaleiro, Mago ou Arqueiro) tem nome, descrição e habilidades. Centelha e Brasa são só do RPG Maker, então as habilidades dessas classes não têm esses custos.
- Toda ficha da classe ganha as habilidades dela. Na ficha, a classe fica em **Dados gerais**: no RPG Maker ela é obrigatória; nos outros sistemas, opcional.
- Marque **Pública** para que todos usem e copiem a sua classe. Uma classe privada aparece também para os jogadores das suas mesas. **Fazer uma cópia** cria uma classe sua a partir de qualquer outra, inclusive das oficiais.
- O **Arquétipo** (Ashen, Shard e Lumen, com Centelha e Brasa) agora é só do RPG Maker. Os sistemas criados por vocês deixaram de oferecer essa parte, e as fichas deles que tinham um arquétipo ficaram sem classe e sem Centelha e Brasa. As **Habilidades** desses sistemas continuam, agora sem precisar do Arquétipo.

**NPCs com menu próprio**
- Os NPCs ganharam o menu **NPCs**, ao lado do Bestiário. Só o Mestre cria e vê a ficha deles.
- A ficha é a ficha de NPC do sistema: nome, imagem, ocupação, personalidade, **Vida**, **Movimento** e **DES** (para a iniciativa), mais localização, aparência, motivação, segredo, relação com os jogadores e notas. O **NPC Importante** tem também vários segredos, papel na história, histórico, conexões, ganchos e arco. O combate (Defesa e ataques) é opcional.
- Na mesa, o Mestre coloca o NPC pela aba **Peças**, em **NPCs**. Tocando na peça, ele vê a **Ficha de NPC** e rola o dano dos ataques. Os jogadores veem só a peça, sem a ficha e sem a Vida.
- A tela de **Personagens** agora é só dos personagens de jogador: saíram o filtro de tipo e o botão **Novo NPC**. Um NPC não vira personagem, nem o contrário.
- Os NPCs que você já tinha mudaram sozinhos para o menu novo, com foto, Vida, Movimento, DES e a ficha de NPC. A história deles foi para as **Notas do Mestre**. Os atributos, perícias e habilidades deles saíram, porque a ficha de NPC não usa.

**Iniciativa por teste**
- A iniciativa agora é um **teste de DES**. No painel **Batalha**, o Mestre marca quem entra e toca em **Rolar iniciativa**.
- Para os jogadores, o pedido aparece sozinho: a barra da batalha mostra **Rolar iniciativa** e o app avisa. O resultado vai para o chat.
- O Mestre rola a iniciativa das criaturas, na barra ou no botão **Rolar** de cada uma na fila. As criaturas do bestiário ganharam o campo **DES** (padrão 10).
- Quando todos com a mesa aberta rolam, a ordem sai sozinha: **Crítico**, **Extremo**, **Bom**, **Normal**, **Fracasso** e **Desastre**. No empate, o maior dado vai antes. Quem não está com a mesa aberta não trava a batalha: o app rola por ele. Se alguém demorar, o Mestre toca em **Definir a ordem agora**.
- O campo **Iniciativa** saiu da ficha, porque não é mais digitado.
- Nos sistemas criados por vocês, **Iniciativa na mesa** escolhe o atributo do teste (padrão: a DES). Em D&D e Call of Cthulhu, é a Destreza.

**Status que evoluem com o personagem**
- Na criação da ficha, **Vida**, **Centelha**, **Brasa**, **Alma** e **Movimento** continuam saindo dos atributos.
- Depois de salvar, esses valores passam a ser seus: em **Editar → Atributos e status**, mude à mão quando o personagem evoluir. Mudar os atributos depois não recalcula nada. O botão **Usar o cálculo dos atributos** volta para o cálculo, se você quiser.
- Na mesa, a **Ficha** tem **Editar máximos**: o dono e o Mestre mudam a Vida, a Centelha e a Brasa máximas, a Alma e o Movimento. A peça muda na hora para todos.
- A ficha exportada leva esses valores, e eles voltam iguais ao importar.

**Tipos de habilidade**
- Ao criar uma habilidade do personagem, escolha o **Tipo**: **Ativa (ação)**, **Ativa (movimento)**, **Ativa (reação)**, **Ativa (ação bônus)** ou **Passiva**. Antes, toda habilidade criada era de ação.
- A **Passiva** vale o tempo todo: não gasta Centelha nem Brasa e não tem o botão **Usar** na mesa.
- O tipo aparece no cartão da habilidade e vai junto ao **exportar** a ficha.

**Regras novas do RPG Maker**
- **Habilidades não falham mais.** Ao tocar em **Usar**, a Centelha é gasta e, se a descrição tiver um dado de dano, ele é rolado na hora, sem teste. Só outra habilidade ou a resistência do alvo podem anular uma habilidade, e quem decide é o Mestre.
- A **Brasa** agora é calculada sozinha: **Poder ÷ 2**, arredondado para baixo. Ela aparece com a Vida e a Centelha no formulário da ficha e não é mais digitada. As fichas que já existem foram atualizadas.
- O **Ashen** agora usa a **Constituição** no lugar da Força: Centelha = (CON + POD) ÷ 2. A Centelha das fichas de Ashen foi recalculada.
- Novos textos das classes e das habilidades, como nos documentos do sistema. As reações (**Instinto de Ferro**, **Reflexo das Sombras** e **Expulsão**) custam 2 de Centelha e 2 de Brasa. A **Chama Interior** dá +3 de dano no ataque básico.
- O livro do RPG Maker explica o **Poder** e os **gastos de Centelha**, inclusive o gasto mínimo de 1 Centelha por uso.
- O **Corpo** saiu da ficha e do livro, porque nenhuma regra o usava. O **Dano Extra** continua.

**Temas de madeira**
- Os temas **Madeira escura** e **Madeira clara** deixaram de ser um teste: agora fazem parte do app.

**Mundos**
- Novo item **Mundos** no menu. Crie o mundo da sua campanha com nome, descrição e o **Livro do mundo**: lugares, povos, facções e história.
- Ao **criar uma mesa**, escolha o mundo dela. Numa mesa que já existe, o Mestre troca no painel **Mesa**. Um mundo pode ter várias mesas.
- Quem joga numa mesa de um mundo encontra esse mundo em **Mundos → Das mesas onde você joga** e pode ler o livro. Na mesa, o painel **Mesa** tem o botão **Ler o livro do mundo**. Só quem criou o mundo edita.
- Na lista de **Mesas**, o mundo aparece no cartão e dá para filtrar as mesas por mundo.
- **Fichas e criaturas de um mundo:** na ficha do personagem e na criatura do bestiário, escolha o **Mundo**. A ficha pode ser de um mundo seu ou do mundo de uma mesa onde você joga; a criatura, de um mundo seu.
- A mesa de um mundo só aceita fichas e criaturas **desse mundo ou sem mundo**. No painel **Peças**, as outras nem aparecem. O link **Criar uma** já abre a ficha nova no sistema e no mundo da mesa.
- Nas listas de **Personagens** e do **Bestiário**, filtre por mundo. O cartão da ficha e o da criatura mostram o mundo.
- Excluir um mundo não apaga nada: as mesas, as fichas e as criaturas só ficam sem mundo.

---

## 2.0.0 — 06/12/2026

A maior atualização até agora: Mesas com tabuleiro, Sistemas de RPG, bestiário, temas novos e o app no novo endereço.

**Segurança**
- Corrigida uma falha que permitia a um usuário alterar ou apagar habilidades de personagens de outros jogadores.
- A história do personagem agora bloqueia códigos maliciosos escondidos no texto. A formatação (títulos, negrito, listas) continua funcionando.

**Novidades**
- **A Centelha agora é calculada sozinha** a partir dos atributos do seu arquétipo: (Força, Destreza ou Inteligência + Poder) ÷ 2, arredondado para baixo. Você vê o valor ao vivo enquanto edita a ficha. Personagens antigos atualizam a Centelha na próxima vez que forem salvos.
- Agora dá para **apagar** a personalidade e a ocupação de um personagem (antes, o valor antigo voltava).
- Ao trocar a foto do personagem, a nova aparece na hora (antes, às vezes a antiga continuava aparecendo).
- **Visual renovado** nas telas de entrar, cadastro, recuperação de senha, configurações e na lista de personagens. O **tema claro** agora funciona direito, e dá para trocar de tema pelo ícone ☀/☾ no topo de qualquer tela.
- Os cards da lista mostram a **foto** (ou a inicial) do personagem e a cor do seu arquétipo.
- **Ficha nova:** foto, Grau e todos os recursos (Vida, Centelha, Brasa, Alma, Iniciativa e Movimento) já no topo. Cada recurso tem sua cor, e a Centelha mostra a fórmula. A aba de perícias mostra só as perícias com pontos.
- **Edição mais fácil:**
  - o botão **Salvar** fica sempre visível;
  - os campos obrigatórios que faltam ficam marcados antes de enviar;
  - a aba de perícias mostra o **total de pontos** e avisa quando uma passa do recomendado (18);
  - dá para **pré-visualizar a história** antes de salvar.
- As listas na história do personagem voltaram a mostrar os marcadores (•).
- **Visual de mesa de jogo:**
  - **menu lateral** em madeira, com o conteúdo à direita; no celular, ele abre pelo botão ☰;
  - o conteúdo fica sobre um fundo de **tabuleiro** quadriculado;
  - cores suaves e neutras, com **textos mais escuros e fáceis de ler**;
  - letra nova no texto, mais legível no celular; títulos com cara de livro antigo;
  - retratos em medalhão e letra capitular no começo da história.
- A lista mostra **6 personagens por página** e ocupa a tela toda. Os cards ficaram maiores e mostram o retrato, o Grau em destaque, a Vida, a Centelha e a Brasa (no computador, também a Iniciativa e o Movimento) e um trecho da história.
- **Exportar e importar personagem:** na ficha, o botão **Exportar** baixa o personagem num arquivo. Na lista, o botão **Importar** lê esse arquivo e abre o formulário já preenchido para você conferir e salvar. Serve para fazer cópia de segurança ou levar o personagem para outra conta. A foto não vai junto no arquivo.
- **Melhor no celular:**
  - a tela não dá mais zoom ao tocar num campo;
  - o botão Salvar cabe numa linha;
  - as abas acompanham a aba escolhida;
  - os números da ficha não ficam mais cortados.
- Ao excluir um personagem, a lista se ajusta na hora, sem deixar buracos na página.
- **E-mails com visual novo:** a confirmação de conta e a redefinição de senha agora chegam no mesmo visual do app, com a faixa de madeira no topo. Eles trazem um botão claro e um link reserva caso o botão não funcione.

**Segurança**
- O login não informa mais se um e-mail tem conta: a mensagem de erro é sempre "E-mail ou senha inválidos."
- A senha precisa ter pelo menos 6 caracteres também no cadastro e na redefinição.

**Correções**
- O botão "Reenviar confirmação" do login voltou a responder.
- O link de redefinição de senha agora vale exatamente os 30 minutos informados no e-mail.
- Quem já está logado consegue abrir o link de redefinição de senha.
- A foto do personagem não é mais enviada duas vezes ao salvar.
- A janela de confirmação de exclusão voltou a ter fundo.

**Mesas**
- Novo item **Mesas** no menu. Crie uma mesa para a sua campanha: quem cria é o **Mestre**, que escolhe a **regra de RPG** (por enquanto, o sistema autoral; D&D e Ordem Paranormal aparecem como "em breve").
- **Convide os jogadores por link:** no painel **Jogadores**, o botão **Copiar link** copia o convite para você colar no grupo. Quem abrir o link entra na mesa (se não estiver logado, entra na conta antes). Também dá para digitar o código em **Entrar com código**.
- **A mesa ocupa a tela inteira.** O nome fica no canto de cima, e o menu do app abre pelo botão ☰ ao lado dele.
- **Tabuleiro sem bordas:** a grade continua para todos os lados.
  - Para **andar pela mesa**, arraste o fundo com o mouse ou com o dedo (ou segure **Espaço** e mova o mouse).
  - Para o **zoom**, use a roda do mouse, dois dedos no celular ou os botões **−** e **+**. O botão de mira mostra todas as peças.
  - O app lembra onde você parou em cada mesa.
- **Várias peças por pessoa:** no painel **Peças**, coloque quantos personagens quiser. O Mestre também coloca **criaturas e NPCs**, só com nome e Vida; nomes repetidos ganham número ("Lobo 2"), e o botão **Duplicar** cria mais uma igual.
- **Mover:** arraste a peça, ou toque nela e depois na casa. No computador, as setas do teclado também funcionam. Cada jogador mexe só nas próprias peças; o **Mestre mexe em todas**.
- **Vida e Centelha na mesa:** toque numa peça para ver a barra de Vida (e de Centelha) e mudar o valor com **−**, **+** ou digitando. Todos veem a Vida dos personagens; a das criaturas, só o Mestre.
- **Desenhar:** a ferramenta **Desenhar** faz traço livre, linha, retângulo ou círculo (ótimo para áreas de magia, fogo ou escuridão), em 6 cores e 3 espessuras. A **Borracha** apaga os seus desenhos; o Mestre apaga qualquer um ou limpa todos de uma vez.
- Tudo aparece **na hora** para todos. Uma **bolinha verde** no painel Jogadores mostra quem está com a mesa aberta.
- O Mestre pode trocar o código do convite (o link antigo para de valer), remover jogadores, renomear e excluir a mesa. O jogador pode sair quando quiser, e as peças dele saem junto.
- As mesas não têm mais descrição.
- **Chat e dados:** converse com a mesa e role dados. Use os botões d4 a d100, ou escreva a rolagem (como `2d6+3`, ou `/r 1d20+5 Ataque` para dar um nome). `2d20kh1` rola com vantagem (fica o maior). Quem rola é o servidor, então ninguém trapaceia. O 20 natural aparece em verde, e o 1, em vermelho.
- Com o chat fechado, as rolagens aparecem num aviso no canto da tela, e o botão do chat mostra quantas mensagens novas chegaram. No computador, o chat pode ficar aberto ao lado de outro painel.
- **Ficha na mesa:** Vida e Centelha (editáveis), Brasa, Alma, Iniciativa, Movimento, atributos e perícias. **Toque numa perícia para rolar**: escolha o dado e o app soma o valor da perícia (`1d20 + valor`). Essa regra é provisória, até o sistema definir a sua.
- **Habilidades:** veja a descrição e o aprimoramento. O botão **Usar** gasta a Centelha e avisa no chat. Crie **rolagens prontas** (como "Ataque com espada: 1d20+3") e role com um toque.
- **Inventário:** escreva o que o personagem carrega. Salva sozinho e fica guardado no personagem.
- O Mestre abre a ficha, as habilidades e o inventário de todos os personagens da mesa.
- **Tutorial:** um item novo no menu ensina cada parte do app, passo a passo, com animações de exemplo. Dentro da mesa, o botão **Ajuda (?)** abre a explicação do painel que você está usando. As animações podem ser pausadas e ficam paradas se o seu aparelho pede menos movimento.
- No celular, os botões da mesa ficam em duas colunas, para não ficarem escondidos atrás do painel aberto.

**Regras do sistema RPG Maker**
- **Novo atributo: Tamanho (TAM)**, que representa a altura e o peso. Ao digitar o TAM, a ficha mostra a altura e o peso típicos.
- Na ficha, aparece a sugestão de pontos para distribuir: 8, 10, 10, 10, 12, 12, 14, 16 (total 92), e quanto você já usou.
- **Vida, Alma e Movimento agora são calculados sozinhos**, como já acontecia com a Centelha:
  - Vida = (CON + TAM) ÷ 2;
  - Alma = POD × 12;
  - Movimento = 7, 8 ou 9, comparando a Força e a Destreza com o Tamanho.
- **Dano Extra e Corpo** aparecem na ficha (saem de FOR + TAM).
- As fichas que já existiam receberam TAM 10 e foram recalculadas. Ajuste o TAM do seu personagem e salve para acertar a Vida e o Movimento.
- **Testes na mesa:** toque num atributo ou perícia e o app rola 1d20 contra a tabela do sistema. O chat mostra se foi **Sucesso Normal**, **Bom** ou **Extremo**, **Fracasso**, **Sucesso Crítico** (20) ou **Desastre** (1), junto com quanto era preciso tirar.
- Quando o Mestre der **Vantagem** ou **Desvantagem**, escolha antes de tocar: o app rola dois d20 e fica com o maior ou o menor.
- O tutorial foi atualizado com as regras novas.

**Cores mais suaves**
- As cores do app ficaram mais suaves nos temas claro e escuro, para cansar menos a vista em sessões longas: nada de branco ou preto puros, e os destaques estão menos vibrantes. O texto continua fácil de ler.
- As cores dos desenhos na mesa também ficaram menos fortes. Desenhos antigos mantêm a cor que tinham.
- No tema escuro, os avisos de mensagens novas e de pessoas online nos botões da mesa ficaram legíveis.
- A prévia dos temas em Configurações mostra as cores de verdade.

**Sistemas de RPG**
- **Nova aba Sistemas** no menu, com as regras que cada mesa usa:
  - o **RPG Maker** é o sistema oficial e traz o livro de regras completo: atributos, status, tabela de testes, Dano Extra e Tamanho;
  - **crie o seu sistema**: dê um nome, escreva o livro de regras e escolha como os testes são rolados (d20 contra a tabela, d20 + valor, d100 abaixo do valor ou 2d6 por faixas);
  - cadastre **rolagens rápidas** (como "Sanidade 1d100"): elas viram botões no chat de toda mesa que usa o sistema;
  - marque **Compartilhar com a comunidade** para que todos possam ver e usar o seu sistema;
  - toque em **Fazer uma cópia** para adaptar qualquer sistema, inclusive o oficial.
- **Ao criar a mesa, você escolhe o sistema.** O Mestre pode trocá-lo depois no painel **Mesa**.
- Os testes da ficha na mesa seguem a regra do sistema escolhido.
- Por enquanto, as fichas continuam sendo as do RPG Maker, mesmo em outros sistemas.
- O tutorial ganhou uma página sobre os Sistemas.

**Mapa no tabuleiro**
- O Mestre agora pode colocar uma **imagem de fundo** (um mapa, um cenário) por baixo da grade. Todos na mesa veem na hora.
- Na barra de baixo, escolha **Mapa** e toque em **Enviar mapa** (JPG, PNG ou WebP, até 5MB).
- **Arraste** para mover o mapa e use **−** e **+** (ou digite o número de **casas**) para mudar o tamanho. Ao soltar, o mapa encaixa nas casas.
- O mapa já tem quadradinhos? Digite quantos ele tem na largura e a grade do tabuleiro se alinha com a dele.
- O botão **Grade** mostra ou esconde as linhas do tabuleiro.
- **Trocar** põe outra imagem no mesmo lugar e tamanho, e a lixeira tira o mapa (as peças e os desenhos continuam).
- O tutorial ganhou uma página sobre o Mapa.

**Tema roxo**
- Novo tema **Roxo**: fundo de noite arroxeada, com destaques em lilás e o menu em madeira roxa. Ele é tão confortável para os olhos quanto o tema escuro.
- Escolha em **Configurações → Tema**. O ícone ☀/☾ do menu alterna entre o claro e o último tema escuro que você usou (Escuro ou Roxo).

**Bestiário**
- **Nova aba Bestiário** no menu: o Mestre salva criaturas e NPCs uma vez e usa em qualquer mesa dele.
- Cada criatura tem **nome**, **Vida**, uma **imagem** (que aparece na peça, no tabuleiro) e **anotações** (ataques, defesa, comportamento). Só você vê as anotações.
- Na mesa, abra **Peças** e, em **Do bestiário**, toque em **Colocar**. As peças ganham número sozinhas ("Lobo 2", "Lobo 3").
- Criando uma criatura na hora? Marque **Salvar no bestiário** para guardá-la também.
- Toque numa peça do bestiário e abra **Anotações** para consultar os ataques sem sair do tabuleiro.
- Editar uma criatura não muda as peças que já estão na mesa. Excluir tira a criatura do bestiário, mas as peças continuam lá, só sem a imagem.
- O tutorial ganhou uma página sobre o Bestiário.

**Mesa mais fácil de enxergar**
- No computador, o **chat** agora abre no **canto inferior esquerdo**. O tabuleiro do meio fica livre, e a peça escolhida e as ferramentas vão para o lado do chat.
- As **abas da mesa** (Peças, Ficha, Chat…), a barra de ferramentas, o nome da mesa e o topo dos painéis ganharam uma **cor própria**, mais clara que o fundo do tabuleiro, para não se perderem nele. Vale para os três temas.

**Dados rolando na mesa**
- Novo botão **Dados** na barra de baixo do tabuleiro: escolha **quantos dados** (de 1 a 20, com − e +) e **de quantos lados** (d4, d6, d8, d10, d12, d20 ou d100) e toque em **Rolar**. A última escolha fica guardada.
- **Toda rolagem aparece com os dados rolando no meio da mesa**, para todos: os da bandeja, os do chat, os testes da ficha e as rolagens prontas. Os dados param no resultado e mostram o total (e, nos testes, o nível de sucesso). Toque para fechar antes.
- O 20 natural no d20 aparece em verde, e o 1, em vermelho. Os dados que não contam (na vantagem e na desvantagem) ficam apagados.
- Quem deixou o celular sem animações (acessibilidade) vê o resultado direto, sem os dados chacoalhando.

**Usar habilidade rola os dados** *(regra provisória, aguardando a conferência do autor)*
- Em **Habilidades**, o botão **Usar** agora gasta a Centelha **e rola um teste** do atributo do seu arquétipo: **Força** (Ashen), **Destreza** (Shard) ou **Inteligência** (Lumen), o mesmo que entra na Centelha. O nível de sucesso segue a regra de teste do sistema da mesa.
- Se o teste der certo e a descrição da habilidade tiver um dado de dano (como "Dano 1d8+2"), o **dano é rolado junto**. Se falhar, o chat avisa que não houve dano.
- A Centelha é gasta mesmo quando a habilidade falha, como diz o livro. Habilidades passivas não têm botão Usar.
- O livro do RPG Maker (aba Sistemas) e o tutorial explicam a regra.

**Fichas do bestiário**
- Cada criatura agora tem um **tipo de ficha**, igual às fichas do sistema:
  - **Monstro comum:** sem energia e sem habilidades; os ataques já carregam os efeitos.
  - **Mini-chefe:** 1 habilidade com 1 Pulso por combate.
  - **Chefão / NPC inteligente:** 2 a 3 Pulsos por combate e até 3 habilidades de Pulso. Opcionais: Pulso de Brasa (1 ou 2 usos), Centelha, Brasa e habilidades com Centelha (com aprimoramento em Brasa).
- Campos da ficha: **Descrição**, **Papel na história** (Chefão), **Vitalidade**, **Defesa**, **Movimento**, **Ataques** (nome, dano e efeito), **Habilidades**, **Efeitos especiais** e **Notas do Mestre**.
- **Efeitos especiais:** marque os da referência do sistema (Físicos, Mágicos/Sombrios, Elementais e De Terreno) e troque o X pelo número da criatura.
- Na lista, filtre por **Monstro**, **Mini-chefe** ou **Chefão**.
- **Na mesa**, toque na peça para ver a **Ficha** (só o Mestre vê):
  - toque num **ataque** para rolar o dano (quando ele é uma rolagem, como 1d8+2);
  - toque em **Usar** numa habilidade para gastar um **Pulso**; as bolinhas mostram quantos sobram, e **Recuperar** devolve todos para o próximo combate;
  - se o efeito de uma habilidade tiver um dado, ele é rolado.
- Criaturas antigas viraram **Monstro comum**, com as anotações guardadas em Notas do Mestre.

**NPCs**
- Cada ficha agora tem um **Tipo**: **Personagem** ou **NPC** (em Dados gerais). Os NPCs usam a ficha completa (atributos, perícias, habilidades), mais a aba **Ficha de NPC**:
  - **NPC Secundário:** localização, aparência, motivação, um segredo, relação com os jogadores (Neutro, Aliado, Desconfiado, Hostil ou Desconhecida) e Notas do Mestre;
  - **NPC Importante:** tudo isso e mais segredos, papel na história, histórico relevante, conexões (NPC ou facção), ganchos com os jogadores e o arco previsto;
  - **Combate (opcional):** Defesa e ataques. Vitalidade e Movimento vêm dos atributos.
- Na lista de personagens, filtre por **Todos**, **Personagens** ou **NPCs**. Com o filtro em NPCs, o botão vira **Novo NPC**.
- **Na mesa:**
  - em **Peças**, filtre entre Personagens e NPCs para colocar no tabuleiro;
  - a Vida dos NPCs fica escondida dos jogadores, como a das criaturas;
  - a **Ficha** de um NPC mostra a ficha de NPC só para você (e o Mestre); toque num ataque para rolar o dano.
- Exportar e importar levam o tipo e a ficha de NPC. Arquivos antigos continuam abrindo como Personagem.

**Filtro de criaturas na mesa**
- Em **Peças**, a parte "Do bestiário" ganhou o filtro **Todos / Monstro / Mini-chefe / Chefão**, com quantas criaturas há de cada tipo. Ele aparece quando o bestiário tem mais de um tipo.

**Fichas separadas por sistema de RPG**
- Cada ficha agora é de um **Sistema de RPG** (escolha em Dados gerais). As fichas que você já tinha ficaram no **RPG Maker**.
- Na lista, filtre por **Sistema de RPG** (o filtro aparece quando há mais de um sistema). Fichas de sistemas caseiros mostram o nome do sistema no cartão.
- **Na mesa**, em Peças, só aparecem as fichas do sistema da mesa. Se você tiver fichas de outros sistemas, um aviso diz quantas ficaram de fora. **Criar uma** já abre a ficha nova no sistema da mesa, mesmo que seja o sistema privado do Mestre.
- Um sistema com fichas não pode ser excluído: mude o sistema delas antes.
- Por enquanto, todos os sistemas usam a mesma ficha (a do RPG Maker). Fichas com campos próprios de cada sistema vêm depois.

**Segurança e sessão**
- Você continua conectado por **12 horas** (antes era 1 hora): dá para jogar a sessão inteira sem precisar entrar de novo.
- Os jogadores não conseguem mais descobrir a Vida das criaturas e dos NPCs: o número agora só chega ao Mestre.
- Muitas tentativas de senha seguidas ficam bloqueadas por um minuto.
- Os links dos e-mails (confirmar a conta, trocar a senha) ficaram mais seguros. Um link de confirmação enviado antes desta versão deixa de funcionar: peça outro na tela de entrar.

**Brasa na mesa** *(regra provisória, para testar nas sessões)*
- A peça do personagem ganhou a barra de **Brasa**, ao lado da Vida e da Centelha. Você e o Mestre podem mexer nela com **−** e **+**.
- Em **Habilidades**, as que têm aprimoramento ganharam o botão **Aprimorar**. Ele gasta a Centelha e também a Brasa do aprimoramento, e o dano vem do texto do aprimoramento (se ele tiver um dado, como `2d6+1`).
- A Brasa é gasta mesmo se o teste falhar, como a Centelha. O chat mostra "Aprimorada · −X Brasa".

**Conteúdos da campanha**
- Na mesa, o novo painel **Campanha** (o livro) guarda cartas, pistas, retratos e mapas: um título, um texto (com negrito, listas…) e uma imagem.
- O Mestre prepara tudo **escondido** e, na hora certa, toca em **Revelar a todos** ou em **Escolher jogadores** para mostrar só a quem ele marcar. Dá para **Esconder** de novo.
- Quando algo é revelado, o jogador recebe um aviso ("O Mestre revelou: …") e um número aparece no botão Campanha.
- Cada jogador só vê o que foi revelado para ele.

**Registro da aventura**
- O painel **Campanha** ganhou a aba **Registro**: o diário da mesa. Qualquer pessoa da mesa toca em **Escrever no registro**, conta o que aconteceu (com negrito, listas…) e toca em **Publicar**.
- Todos leem na hora, do mais recente ao mais antigo. Quem escreveu pode editar ou apagar a própria entrada; o Mestre pode mexer em todas.
- As listas nas anotações do bestiário ficaram do mesmo tamanho do resto do texto.

**Cenas e névoa de guerra**
- A mesa agora pode ter **várias cenas** (a taverna, a cripta, a estrada…). Cada uma guarda o seu mapa, as suas peças, os seus desenhos e a sua névoa. Trocar de cena não apaga nada da anterior.
- O Mestre abre o novo painel **Cenas**, cria uma cena e toca em **Preparar** para montá-la sem os jogadores verem. Quando estiver pronta, toca em **Mostrar a todos**: todos vão para a nova cena e recebem o aviso "Nova cena: …". Se quiser, as peças dos personagens dos jogadores vão junto.
- **Névoa de guerra:** na ferramenta **Névoa**, o Mestre liga a névoa e arrasta no tabuleiro para **Revelar** ou **Cobrir** partes do mapa. **Cobrir tudo** volta a esconder o mapa inteiro. Os jogadores veem só o que foi revelado e um pequeno círculo em volta das próprias peças. O Mestre vê através da névoa, mais clara.
- Mesas que já existiam viraram a "Cena 1", com o mesmo mapa e as mesmas peças.

**Ficha do sistema**
- Quem cria um sistema agora pode dar às fichas os **campos do sistema**: em **Ficha do sistema**, toque em **Adicionar campo**, dê um nome e escolha o tipo:
  - **Atributo** e **Perícia**: números que, na mesa, rolam o teste do sistema;
  - **Recurso**: atual e máximo, como Sanidade;
  - **Número**: só para consulta, como Defesa;
  - **Texto**: um texto curto, como Antecedente.
- As fichas desse sistema ganham a aba **Ficha do sistema** para preencher esses campos. A ficha do RPG Maker continua igual, e os campos novos vêm junto.
- Na mesa, eles aparecem no fim do painel **Ficha**: tocar numa perícia do sistema rola o teste, e os recursos têm **−** e **+**.
- O RPG Maker não muda: ele não tem campos extras.

**Combate na mesa: dano, escudo e efeitos**
- Toque numa peça e abra **Combate** no cartão dela:
  - **Dano** e **Cura**: digite quantos pontos e toque no botão. O dano tira primeiro do **escudo** e depois da Vida; a cura devolve Vida até o máximo.
  - **Escudo**: pontos extras que aparecem em **cinza** logo depois da barra de Vida, na peça e na ficha.
  - **Efeitos** (bons ou ruins): toque em **Efeito** e escolha um modelo pronto (Envenenado, Sangrando, Cego, Atordoado, Abençoado, Fortalecido…) ou monte o seu. Um efeito pode aumentar ou diminuir a **Vida máxima** e a **Centelha máxima** e dar **vantagem** ou **desvantagem** nos testes.
- A vantagem e a desvantagem dos efeitos entram sozinhas nos testes da peça. Se houver as duas, o teste é normal. O chat mostra qual efeito mudou o teste.
- Bolinhas no canto da peça mostram os efeitos: verde é bom, vermelho é ruim.
- O jogador mexe nas próprias peças; o Mestre, em todas. O escudo das criaturas e dos NPCs fica escondido dos jogadores, como a Vida.
- A regra de **usar habilidade** foi confirmada e deixou de ser provisória.

**Morte e tamanho das peças**
- Quando a Vida de uma peça chega a 0, o Mestre vê **Morreu?** no cartão dela. Ao tocar em **Morreu**, a peça ganha uma **caveira**, fica em cinza e aparece **riscada** na lista de **Peças**; o chat avisa "… morreu.".
- A peça morta não recebe dano, cura nem escudo e não faz testes. Ainda dá para arrastá-la.
- O Mestre pode desfazer com **Reviver**. A morte vale só para aquela mesa: a ficha do personagem continua igual.
- **Tamanho da peça:** toque na peça e arraste o **quadradinho do canto** (como no Owlbear), ou use **−** e **+** no cartão. Ela vai de 1×1 até 5×5 casas (um ogro, um dragão) e só cresce se houver espaço.
- **Cópias de qualquer peça:** o botão **Duplicar** agora aparece em todas as peças que você controla, inclusive personagens (para habilidades de clonagem). A cópia nasce ao lado com a Vida, o tamanho e os efeitos de agora, ganha um número no nome ("Iris 2") e tem Vida e Centelha próprias; a ficha é a mesma. No cartão, ela aparece como **Cópia**.

**Rolar várias vezes de uma vez**
- No chat, ponha o número de vezes e `#` antes da rolagem: `3#1d20+3` rola `1d20+3` três vezes e mostra os três resultados, um por linha, cada um com o seu total. Funciona também com `/r 3#1d20+3 Ataques` e nas **Rolagens prontas** (por exemplo, dois ataques com `2#1d20+3`). Dá para repetir até 20 vezes.

**Névoa: paredes e penumbra**
- Nova ferramenta **Paredes** (só o Mestre): arraste de uma ponta a outra para pôr uma parede; toque numa parede para tirar; **Tirar todas** limpa a cena. As paredes não aparecem para os jogadores, mas **bloqueiam a visão** das peças: ninguém enxerga através delas.
- **Penumbra:** o que você já viu com as suas peças fica marcado. O mapa continua à vista, mais escuro, mas as criaturas e as peças dos outros ali só aparecem quando uma peça sua as enxerga de novo. Cada jogador tem a sua penumbra, guardada na cena.
- Peças fora da vista (na névoa ou na penumbra) não aparecem mais para os jogadores, nem o nome ao passar o mouse.
- **Cobrir tudo** faz todos esquecerem o que já tinham visto.

**Mesa mais organizada**
- **Rolagem repetida na animação:** `3#1d20+3` agora também aparece certinho nos dados que rolam no meio da mesa: uma linha por rolagem, cada uma com os seus dados e o seu total (antes, a animação mostrava só a primeira).
- **No celular, os dados ficam na frente:** a animação dos dados e das habilidades aparece por cima dos painéis abertos (antes, ficava escondida atrás deles).
- **Menus de cima sob medida:** os menus que você menos usa ficam em **Mais** (os três pontinhos). Lá, toque no **alfinete** para deixar um menu na barra ou guardá-lo. Os jogadores começam com **Peças**, **Jogadores** e **Mesa** guardados; o Mestre, com **Mesa**. A escolha fica salva no seu aparelho.
- **Barra de baixo mais curta:**
  - a **Borracha** agora fica dentro de **Desenhar** (toque em **Lápis** para voltar a desenhar), junto com **Limpar tudo**;
  - as **Paredes** agora ficam dentro de **Névoa**.
- **Ver como jogador** (Mestre): nas opções da **Névoa**, mostra a névoa como os jogadores a veem, com as paredes cortando a visão. Selecione uma peça para ver só pelos olhos dela; mova as peças para testar. Só você vê; **Sair** volta ao normal.
- **Tutorial novo: Paredes**, explicando passo a passo como dar visão às peças, pôr paredes e testar.
- **Janelas que você ajeita:** arraste os painéis (Habilidades, Ficha, Chat…) e o cartão da peça pelo título para mudar de lugar e pela alça de baixo para mudar a altura. No celular, puxe a alça de cima da gaveta para aumentar ou diminuir. A largura não muda. O botão de seta circular volta ao lugar e ao tamanho de sempre.

**Madeira por todo lado (em teste)**
- **Janelas da mesa todas em madeira:** o miolo da ficha da peça, dos painéis e das janelas agora é madeira, igual à moldura (antes ficava cinza ou claro, como o resto do app).
- **Madeira que acompanha o tema:** a nova opção padrão em **Configurações → Tema → Madeira da mesa** deixa a madeira **clara no tema claro e escura no escuro**. A escura, a clara e o Clássico continuam lá, para quem quiser fixar uma.
- **Temas de madeira para o app todo:** em **Configurações → Tema**, experimente **Madeira escura** e **Madeira clara**: menu, páginas e cartões em madeira. O ícone de sol e lua troca entre as duas.
- **Cartões ao contrário do fundo nos temas de madeira:** na **Madeira escura**, os cartões, as janelas (modais) e as janelas da mesa ficam em madeira **clara**; na **Madeira clara**, ficam em madeira **escura**. Assim eles se destacam do fundo. Na mesa, isso vale com a opção **Madeira (acompanha o tema)**; quem escolheu uma madeira fixa continua com ela.
- **Corrigido:** com o chat aberto, a ficha da peça (e as outras janelas) não passava para o lado esquerdo do chat ao ser arrastada. Agora vai para qualquer lugar da tela.

**Cada cena com a sua configuração, e o grupo pode se separar**
- **As peças não mudam de cena sozinhas:** cada cena guarda o seu mapa, as suas peças, os seus desenhos e a sua névoa. Ao mostrar uma cena nova, os personagens não vão mais junto; se o seu não estiver lá, coloque-o pela aba **Peças** (ele sai da cena anterior com a mesma Vida).
- **O Mestre escolhe quem vê cada cena:** no painel **Cenas**, cada cena mostra quem está nela. **Levar jogadores** escolhe quem vai para ela; os outros continuam onde estavam. Assim dá para separar o grupo (uma parte na cripta, outra na taverna).
- **Mostrar a todos** leva todo mundo para a cena, que vira a **principal** (quem entra na mesa começa nela).
- **Abrir** (antes "Preparar") mostra uma cena só para o Mestre. No alto da tela aparece quem está nela, com **Voltar à principal**.
- Ao apagar uma cena, quem estava nela volta para a principal.
- O chat continua um só para todos: as batalhas de qualquer cena aparecem nele.

**Sistemas com a ficha do seu jeito**
- Ao criar ou editar um sistema, o novo bloco **Ficha base do RPG Maker** deixa escolher quais partes da ficha do RPG Maker as fichas desse sistema usam: **Arquétipo**, **Atributos**, **Perícias** e **Habilidades**. Desmarque tudo para usar só os campos próprios do sistema.
- Algumas partes dependem de outras: o Arquétipo precisa dos Atributos, e as Habilidades precisam do Arquétipo. O app marca e desmarca junto.
- Sem os Atributos, escolha em **Vida na mesa** qual Recurso do sistema (por exemplo, Pontos de Vida) vira a barra de Vida da peça, com dano e cura.
- As fichas desse sistema só mostram o que ele usa: sem Arquétipo, não pedem classe nem mostram Centelha e Brasa; as abas de Atributos, Perícias e Habilidades somem quando a parte está desligada. Na mesa, a ficha e o cartão da peça seguem a mesma regra.
- Os sistemas que já existiam continuam com a ficha completa.

**Sistemas prontos: D&D e Chamado de Cthulhu**
- Na aba **Sistemas**, o novo grupo **Prontos para usar** traz dois sistemas famosos, com a ficha montada: **D&D 5ª edição (SRD 5.1)** e **Chamado de Cthulhu (7ª edição)**. Os dois têm regras oficiais grátis. Escolha um ao criar a mesa e faça as fichas nele.
- Cada um rola os testes do seu jeito:
  - **D&D:** 1d20 + modificador do atributo. Nas perícias e resistências, guarde só o bônus de proficiência: o app soma o modificador do atributo.
  - **Chamado de Cthulhu:** 1d100 abaixo do valor, com sucesso Normal, Bom e Extremo.
- Em todos, **Pontos de Vida** vira a barra de Vida da peça, e as rolagens rápidas aparecem no chat.
- Os sistemas prontos não podem ser alterados, mas dá para tocar em **Fazer uma cópia** e adaptar do seu jeito.
- No editor do sistema, cada **perícia** agora pode ter um **atributo** (por exemplo, Furtividade → Destreza). Na ficha da mesa, ele aparece como sigla ao lado da perícia.
- Duas regras de teste novas para os seus sistemas: **d20 + modificador** (estilo D&D) e **um d20 por ponto do atributo**, fica o maior (a perícia rola os dados do atributo dela e soma o próprio valor).
- As fichas são não oficiais e resumem como jogar no app. As regras completas estão nos livros de cada jogo.
- O livro de regras de cada sistema pronto tem a seção **Regras oficiais**, com links: o SRD e as regras básicas grátis de D&D e as regras de início rápido (grátis) de Chamado de Cthulhu na Chaosium.
- Links no livro de regras e na história do personagem que levam para fora do app agora abrem em **outra aba**.

**Atalhos de teclado na mesa**
- Aperte uma tecla para abrir ou fechar cada aba da mesa: **P** Peças, **B** Batalha, **F** Ficha, **H** Habilidades, **I** Inventário, **C** Chat, **J** Jogadores, **A** Campanha, **E** Cenas (Mestre), **M** Mesa e **?** Ajuda. Não vale enquanto você digita.
- Em **Configurações → Atalhos**, troque a tecla de cada aba (pode usar Shift ou Alt junto), tire um atalho ou volte ao padrão. Se a tecla já estava em outra aba, o app avisa e tira de lá.
- Passe o mouse num menu de cima (ou abra **Mais**) para ver o atalho dele.
- **Corrigido:** a lista **Mais** abria escondida atrás de uma janela aberta; agora aparece por cima.

**Madeira em todas as janelas da mesa**
- Os painéis (Ficha, Habilidades, Jogadores, Campanha…), o cartão da peça e o menu **Mais** agora têm a mesma **moldura de madeira** do chat, com o conteúdo numa folha clara (ou grafite) por cima.
- **Madeira clara:** em **Configurações → Tema → Madeira da mesa**, escolha entre **Madeira escura**, **Madeira clara** (carvalho, com letras escuras) e o **Clássico** de antes.
- **Cores do chat mais fortes:** a faixa ao lado da mensagem ficou mais grossa, o cartão ganha um leve tom da cor da pessoa e o nome aparece numa etiqueta colorida. O Mestre fica em dourado.
- **Dados do chat numa linha só:** d4, d8, d10, d12, d20 e d100 (o d6 continua na bandeja **Dados** da barra de baixo e pela fórmula, como `2d6`).
- **Corrigido:** com o chat aberto, a barra de baixo fica no centro da tela (antes, ia para o lado). Em telas menores, ela ainda desvia do chat para não ficar por cima dele.
- **Corrigido:** a alça de mudar o tamanho da peça acompanha o zoom (antes, com pouco zoom, ficava maior que a própria peça).

**Chat com cores e várias peças de uma vez**
- **Cada pessoa com a sua cor no chat:** as mensagens ganham uma faixa colorida ao lado e o nome na mesma cor. O Mestre fica em dourado; cada jogador tem uma cor diferente (até 8 jogadores sem repetir).
- **Chat com fundo de madeira:** as mensagens e as rolagens ficam em "cartas" claras por cima da madeira, então cada dado rolado se destaca.
- **Rolar em nome de:** a escolha entre **Você** e os seus personagens agora fica no alto do chat (a contagem de mensagens saiu).
- **Dados recolhíveis:** toque em **Dados**, acima dos botões d4 a d100, para esconder ou mostrar essa área. O chat lembra a sua escolha.
- **Mexer em várias peças, como no Windows:** segure **Ctrl** ou **Shift** e clique nas peças, ou segure e arraste no vazio para fazer um retângulo de seleção. Arrastar uma das escolhidas leva todas juntas (ou nenhuma, se alguma fosse cair em cima de outra peça). As setas do teclado também movem o grupo. No celular, toque numa peça e depois em **Selecionar várias**; **Soltar** desfaz a seleção.
- **Corrigido:** os menus de cima da mesa voltaram para o canto superior direito (tinham ido para a esquerda).

**Barras da mesa em madeira**
- Os menus e as ferramentas que ficam sobre o tabuleiro (nome da mesa, menus de cima, barra de baixo e as opções de cada ferramenta, bandeja de dados e barra da batalha) agora têm **fundo de madeira**, com uma borda escura. Eles se destacam de qualquer mapa, claro ou escuro. A ferramenta escolhida fica em **latão**.
- Preferia o visual de antes? Em **Configurações → Aparência → Barras da mesa**, escolha **Clássico**.

**Névoa: pincel e visão das peças**
- Na ferramenta **Névoa**, além de arrastar um retângulo, o Mestre agora tem um **pincel redondo** em três tamanhos (pequeno, médio e grande) para **Revelar** ou **Cobrir** pintando, como numa tela. Com o mouse, um círculo mostra o tamanho do pincel.
- **Visão das peças:** no cartão da peça, o Mestre define a **Visão** (em casas; 1 casa = 1,5 m). Com a névoa ligada, o dono da peça enxerga esse raio em volta dela, mesmo onde o Mestre não revelou. Sem visão, aparece só a própria peça, como antes. A cópia de uma peça leva a mesma visão.

**Batalha: turnos e rodadas**
- Novo painel **Batalha**. O Mestre marca quem entra e toca em **Começar batalha**. A ordem segue a **Iniciativa** da ficha (empate: maior Destreza); as criaturas começam com 0 e o Mestre digita a delas.
- Uma barra embaixo mostra **Rodada · Vez de…**, e a peça da vez ganha um anel tracejado. Quando a vez chega no seu personagem, o app avisa **Sua vez**.
- Na sua vez, toque em **Finalizar ação**. Depois do último da fila, a próxima rodada começa sozinha. O Mestre também pode **Passar rodada** e **Finalizar batalha**.
- O Mestre reordena a fila com as setas, muda a Iniciativa, põe e tira peças. Peças mortas continuam na fila, riscadas, mas a vez pula por elas.
- **Efeitos por turno:** um efeito agora pode dar **dano ou cura no começo de cada turno** de quem o tem (Sangrando, Envenenado, Queimando, Regenerando…) e ter uma **duração** em turnos. O chat conta o que aconteceu ("Iris: Sangrando, 2 de dano.") e quando o efeito acaba.

**Régua e desfazer desenhos**
- **Régua:** escolha **Régua** na barra de baixo e arraste de uma casa a outra. Ela mostra as **casas** e os **metros** (1 casa = 1,5 m), e a diagonal conta como 1 casa. Enquanto você mede, **todos na mesa veem a sua régua**, com o seu nome.
- Ao arrastar uma peça, ela mostra quantas casas está andando.
- **Ctrl+Z** (ou o botão **Desfazer** na barra de baixo, bom para o celular) desfaz o último desenho ou borracha. Dá para voltar vários passos.
- O Mestre também desfaz o **Limpar desenhos**: todos os desenhos voltam, para todos.
- Os desenhos apagados ficam guardados por 1 hora para poderem voltar.

**Correções**
- O e-mail não diferencia mais maiúsculas de minúsculas: `Ana@Gmail.com` e `ana@gmail.com` são a mesma conta, no cadastro e na hora de entrar.
- Quem abre um **link de convite** sem ter conta agora volta sozinho para a mesa depois de criar a conta ou de entrar com o Google. Antes, era preciso abrir o link de novo.
- Quando alguém exclui um personagem que estava numa mesa, a peça some na hora para todos. Antes, só sumia ao recarregar.

**App mais rápido nas sessões** *(quando a nova versão for lançada)*
- O site, o servidor e o banco de dados vão ficar juntos, numa máquina só. As ações na mesa e nas fichas respondem mais rápido.
- As fotos e os mapas ficam guardados no mesmo lugar, com cópia de segurança de todos os dados todo dia.
- Na mudança, cada um precisa **entrar de novo** uma vez. Contas, fichas e mesas continuam as mesmas.
- No começo, o app vai rodar num computador do Mestre. Se ele estiver desligado, o site fica fora do ar até ser ligado de novo.

---

## 1.9.1 — 28/08/2026
- Agora dá para colocar uma **foto** no personagem.
- Você pode criar **habilidades próprias** para o seu personagem, com custo de Centelha e aprimoramento com Brasa.
- Atalho para criar um novo personagem direto da lista.

## 1.9.0 — 16/07/2026
- **Ficha completa:** os arquétipos Ashen, Shard e Lumen, as perícias por categoria, altura e peso, e as habilidades de classe com aprimoramento.

## 1.8.0 — 03/05/2026
- Melhorias internas de documentação.

## 1.7.0 — 27/04/2026
- **Entrar com Google.**
- E-mails de confirmação e de recuperação de senha mais confiáveis.

## 1.6.0 — 22/04/2026
- Melhorias internas de qualidade (testes automáticos).

## 1.5.0 — 19/04/2026
- A **história do personagem** agora aceita formatação (títulos, negrito, listas…).

## 1.4.0 — 19/04/2026
- Ao escolher a classe, você pode ver os **detalhes e as habilidades** dela.

## 1.3.0 e 1.2.0 — 12–13/04/2026
- **Tema claro e escuro**, à sua escolha em Configurações.

## 1.1.0 — 11/04/2026
- Confirmação de e-mail e recuperação de senha.

## 1.0.0 — 04/04/2026
- Primeira versão: crie sua conta e gerencie seus personagens.
