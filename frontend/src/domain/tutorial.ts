/**
 * Conteúdo do tutorial: uma aba por menu do app e por painel da Mesa.
 * Textos curtos, em passos. `**assim**` vira negrito (ver `emphasis`).
 * Cada tema tem uma animação própria em `components/tutorial/TutorialAnimation.vue`.
 */
import type { IconName } from '@/components/ui/AppIcon.vue'

export const TUTORIAL_TOPIC_IDS = [
  'characters',
  'tables',
  'worlds',
  'systems',
  'classes',
  'bestiary',
  'npcs',
  'account',
  'board',
  'pieces',
  'combat',
  'battle',
  'drawing',
  'ruler',
  'map',
  'scenes',
  'walls',
  'sheet',
  'skills',
  'chat',
  'inventory',
  'players',
  'campaign',
  'table-settings',
] as const

export type TutorialTopicId = (typeof TUTORIAL_TOPIC_IDS)[number]

export interface TutorialTopic {
  id: TutorialTopicId
  /** Nome curto da aba. */
  label: string
  title: string
  icon: IconName
  /** `app` = menus do app; `mesa` = painéis dentro da Mesa. */
  group: 'app' | 'mesa'
  summary: string
  steps: string[]
  tips?: string[]
  /** O que só o Mestre pode fazer neste menu. */
  master?: string
}

export const TUTORIAL_TOPICS: readonly TutorialTopic[] = [
  {
    id: 'characters',
    label: 'Personagens',
    title: 'Criar e cuidar dos seus personagens',
    icon: 'users',
    group: 'app',
    summary: 'Aqui ficam as fichas dos seus personagens de jogador.',
    steps: [
      'Toque em **Novo personagem**.',
      'Preencha as abas: **Dados gerais**, **Atributos e status**, **Perícias** e **História**. Só o nome e a **Classe** são obrigatórios (nos outros sistemas, a classe é opcional).',
      'Na **História**, escreva ou cole o texto de um documento, até um milhão de caracteres. Cada **Enter** começa um parágrafo, **#** e um espaço no começo da linha fazem um título e **---** sozinho numa linha faz uma divisória. Veja como fica em **Pré-visualizar**.',
      'Nos atributos, a sugestão é distribuir **8, 10, 10, 10, 12, 12, 14, 16** (total 92). O Tamanho (TAM) mostra a altura e o peso típicos.',
      'Na aba **Habilidades**, toque em **Criar nova habilidade** e escolha o **Tipo**: **Ativa** (ação, movimento, reação ou ação bônus) ou **Passiva**, que vale o tempo todo e não gasta Centelha.',
      'Toque em **Salvar**. Na criação, **Vida**, **Centelha**, **Brasa**, **Alma** e **Movimento** são calculados pelos atributos.',
      'Quando o personagem evoluir, edite a ficha: em **Atributos e status**, esses valores viram campos para mudar à mão (mudar os atributos não recalcula). **Usar o cálculo dos atributos** volta para o cálculo.',
      'Na lista, cada personagem é um cartão com o retrato grande (ou a inicial, sem foto), o Grau, a raça e a classe e uma linha da história. Toque no cartão para ver a ficha completa; os botões no canto do retrato **editam** ou **excluem**.',
      'Tem muitos personagens? Escreva parte do nome em **Buscar**: a busca olha todas as páginas.',
    ],
    tips: [
      '**Exportar** baixa a ficha num arquivo. **Importar** abre um arquivo desses já preenchido para você conferir e salvar.',
      'Uma aba com bolinha vermelha tem um campo para corrigir.',
      'Cada ficha é de um **Sistema de RPG** (em **Dados gerais**; o padrão é o RPG Maker). A mesa só aceita fichas do sistema dela. Com mais de um sistema, filtre a lista por **Sistema de RPG**.',
      'Se o sistema tiver campos próprios, a ficha ganha a aba **Ficha do sistema** para preenchê-los.',
      'Fora do RPG Maker, a habilidade não gasta Centelha: ela pode gastar um **Recurso** da ficha do sistema (como Mana). Escolha em **Recurso gasto** e diga o **Custo**.',
      'Em **Alvos na mesa**, ligue **Escolher alvos ao usar** para a habilidade afetar peças: escolha o que **o dado da habilidade** faz nelas (**Tira Vida**, **Devolve Vida** ou **Só aparece no chat**) e, se quiser, ligue **Pôr um efeito nos alvos** (como **Atordoado** com **Perde a vez**). Com **Tira Vida**, escolha o **Tipo do dano** (**Física** ou **Sobrenatural**, o padrão): criaturas e NPCs descontam a Defesa desse tipo. Com aprimoramento, **Outro efeito ao aprimorar** dá ao uso com Brasa um efeito próprio (mais turnos, mais dano por turno…).',
      'A classe pode ser uma das oficiais (Ashen, Shard e Lumen) ou uma criada no menu **Classes**. Cada sistema tem as suas.',
    ],
    master: 'NPCs não ficam aqui: eles têm o menu próprio, **NPCs**, com a ficha de NPC.',
  },
  {
    id: 'tables',
    label: 'Mesas',
    title: 'Criar uma mesa e chamar os jogadores',
    icon: 'board',
    group: 'app',
    summary: 'A Mesa é onde a sessão acontece: tabuleiro, peças, chat e dados.',
    steps: [
      'Em **Mesas**, toque em **Criar mesa**, dê um nome e escolha o **Sistema de RPG**. Quem cria a mesa é o **Mestre**.',
      'Abra a mesa e, no menu **Mesa**, aba **Jogadores**, toque em **Copiar link** (só o Mestre vê o convite).',
      'Mande o link para o grupo. Quem abrir o link entra como **Jogador**.',
      'Também dá para entrar digitando o código em **Mesas → Entrar com código**.',
    ],
    tips: [
      'Se o jogador ainda não tem conta, ele cria a conta (ou entra com o Google) e o app volta sozinho para o convite.',
      'Ao criar a mesa, escolha também o **Mundo** da campanha, se tiver um (veja a aba **Mundos**).',
    ],
  },
  {
    id: 'worlds',
    label: 'Mundos',
    title: 'Mundos: o cenário das suas campanhas',
    icon: 'globe',
    group: 'app',
    summary: 'Guarde num lugar só o cenário da campanha (lugares, povos e história) e ligue a ele as mesas que se passam ali.',
    steps: [
      'Abra **Mundos** no menu e toque em **Criar mundo**.',
      'Dê um **nome** e uma **descrição curta**, e escreva o **Livro do mundo**: lugares, povos, facções, história.',
      'Ao **criar uma mesa**, escolha o mundo em **Mundo**. Numa mesa que já existe, troque no painel **Mesa**.',
      'Na página do mundo aparecem as **mesas** que se passam nele. Um mundo pode ter várias mesas (por exemplo, dois grupos na mesma campanha).',
      'Os jogadores das mesas do mundo encontram o mundo em **Mundos → Das mesas onde você joga** e podem ler o livro. Só você edita.',
      'Na ficha do personagem e na criatura do bestiário, escolha o **Mundo**. A mesa de um mundo só aceita fichas e criaturas desse mundo (ou sem mundo).',
    ],
    tips: [
      'Nas listas de **Mesas**, **Personagens**, **NPCs** e **Bestiário**, use o filtro por mundo para achar o que é de cada campanha.',
      'O jogador pode pôr a ficha num mundo dele ou no mundo de uma mesa onde joga.',
      'Excluir um mundo não apaga nada: as mesas, as fichas e as criaturas só ficam sem mundo.',
    ],
  },
  {
    id: 'systems',
    label: 'Sistemas',
    title: 'Sistemas de RPG: usar um ou criar o seu',
    icon: 'library',
    group: 'app',
    summary: 'O sistema traz as regras da mesa: como os testes são rolados, as rolagens rápidas e o livro de regras.',
    steps: [
      'Abra **Sistemas** no menu. O **RPG Maker** é o oficial, com todas as regras e tabelas.',
      'Em **Prontos para usar** estão **D&D 5ª edição** e **Chamado de Cthulhu**, com a ficha montada (os dois têm regras oficiais grátis). Escolha um ao criar a mesa, ou toque em **Fazer uma cópia** para adaptar.',
      'Para criar o seu, toque em **Criar sistema**. Dê um nome, escolha **como os testes são rolados** e escreva o **livro de regras**.',
      'Em **Rolagens rápidas**, cadastre rolagens que a mesa toda usa (como `Sanidade` e `1d100`). Elas viram botões no chat.',
      'Em **Ficha do sistema**, toque em **Adicionar campo** para dar às fichas os campos do seu sistema: **Atributo** e **Perícia** (rolam o teste na mesa), **Recurso** (atual e máximo, como Sanidade ou Mana; as habilidades podem gastá-lo), **Marcas** (bolinhas, como os testes contra a morte), **Marcador** (sim ou não, como Inspiração), **Número** (como Defesa), **Escolha** (uma opção de uma lista que você escreve, como Alinhamento) e **Texto** (como Antecedente).',
      'Os campos **Calculado** e **Rolagem** usam uma fórmula com outros campos entre chaves. O Calculado faz a conta sozinho (como Modificador = `({FOR} - 10) / 2` ou Defesa = `10 + {AGI}`, arredondando para baixo); a Rolagem junta dados e campos (como Ataque = `1d20 + {FOR}`) e, na mesa, rola no chat com um toque. Um campo entra pelo nome ou pela sigla entre parênteses no nome (`Força (FOR)` → `{FOR}`).',
      'A **Lista** guarda linhas repetidas com as colunas que você cria (como Armas: Nome, Dano e Alcance; ou Magias: Nome, Custo e Efeito). Cada coluna é **Texto**, **Número** ou **Rolagem**. Na ficha, o jogador toca em **Adicionar linha**; na mesa, cada linha rola os dados da sua coluna Rolagem (como `1d8 + {FOR}`) com um toque.',
      'Toque em **Adicionar seção** para dividir a ficha em partes com nome (como Combate e Magias): os campos abaixo de uma seção ficam nela. Arraste os campos pela alça (ou use as setas) para mudar a ordem. Ao lado (no celular, na aba **Prévia**), a ficha aparece como o jogador vai ver.',
      'Em **Ficha de NPC**, monte do mesmo jeito a ficha dos NPCs do seu sistema (ou toque em **Começar com os campos da ficha do sistema**). Na mesa, os Atributos e as Perícias do NPC rolam o teste.',
      'Escolha o **atributo** de cada perícia (por exemplo, Furtividade → Destreza). As regras **d20 + modificador** (estilo D&D) e **um d20 por ponto do atributo** (estilo Ordem Paranormal) usam esse atributo no teste.',
      'Em **Ficha base do RPG Maker**, escolha quais partes da ficha do RPG Maker o seu sistema usa: **Atributos**, **Perícias** e **Habilidades** (o Arquétipo, com Centelha e Brasa, é só do RPG Maker). Sem os Atributos, escolha em **Vida na mesa** o Recurso que vira a Vida da peça. Em **Iniciativa na mesa**, escolha o atributo do teste de iniciativa (padrão: a DES).',
      'Marque **Compartilhar com a comunidade** para que outras pessoas possam ver e usar o seu sistema.',
      'Gostou de um sistema? Toque em **Fazer uma cópia** para adaptar do seu jeito.',
    ],
    tips: [
      'O sistema é escolhido ao **criar a mesa** e pode ser trocado pelo Mestre no painel **Mesa**.',
      'Os campos do sistema se somam às partes da ficha do RPG Maker que ele usa: toda ficha desse sistema ganha a aba **Ficha do sistema**.',
      'Sem seções, a ficha agrupa os campos pelo tipo (Atributos, Perícias, Recursos…).',
      'Um sistema em uso numa mesa, numa ficha ou num NPC não pode ser excluído: troque o sistema deles antes.',
      'As classes do seu sistema (como Cavaleiro ou Mago) são criadas no menu **Classes**.',
    ],
  },
  {
    id: 'classes',
    label: 'Classes',
    title: 'Classes: as oficiais e as suas',
    icon: 'swords',
    group: 'app',
    summary: 'A classe dá ao personagem as habilidades dela. Crie as suas para o RPG Maker ou para qualquer sistema.',
    steps: [
      'Abra **Classes** no menu. As **Oficiais do RPG Maker** são Ashen, Shard e Lumen: toque em **Ver** para ler as habilidades.',
      'Para criar a sua, toque em **Nova classe** e escolha o **Sistema de RPG**. A classe só aparece nas fichas desse sistema (e ele não muda depois).',
      'Dê um nome e uma descrição. No RPG Maker, escolha o **Atributo da Centelha**: **CON**, **DES** ou **INT** (a Centelha é esse atributo mais o POD, dividido por 2).',
      'Em **Habilidades da classe**, toque em **Criar nova habilidade**. Toda ficha da classe ganha essas habilidades. Em **Alvos na mesa**, a habilidade pode já vir com o dano ou a cura nos alvos e um efeito pronto.',
      'Marque **Pública** para que todos possam usar e copiar a sua classe. Toque em **Criar classe**.',
      'Na ficha, escolha a classe em **Dados gerais**, no campo **Classe**.',
    ],
    tips: [
      'Centelha e Brasa são do RPG Maker. Nos outros sistemas, cada habilidade pode gastar um **Recurso** da ficha do sistema (como Mana): escolha em **Recurso gasto** e diga o **Custo**.',
      'As oficiais não podem ser editadas. Toque em **Fazer uma cópia** para adaptar uma classe do seu jeito.',
      'Uma classe privada também aparece para os jogadores das suas mesas.',
      'Uma classe que está numa ficha não pode ser excluída: troque a classe da ficha antes.',
    ],
  },
  {
    id: 'bestiary',
    label: 'Bestiário',
    title: 'Bestiário: criaturas prontas para a mesa',
    icon: 'skull',
    group: 'app',
    summary: 'Salve monstros, mini-chefes e chefões uma vez e coloque em qualquer mesa sua, quantas vezes quiser.',
    steps: [
      'Abra **Bestiário** no menu e toque em **Nova criatura**.',
      'Escolha o **tipo de ficha**: **Monstro comum** (sem habilidades ativas), **Mini-chefe** (1 habilidade, 1 Pulso por combate) ou **Chefão / Inteligente** (2 a 3 habilidades e 2 a 3 Pulsos; pode ter Pulso de Brasa).',
      'Preencha **Vitalidade**, **DES** (o teste de iniciativa na batalha), **Defesa Física**, **Defesa Sobrenatural**, **Movimento** e **Valor de Acerto**, os **ataques** (nome, Acerto, dano e efeito) e as **Habilidades de Pulso** (nome, Acerto, custo e efeito). Em **Efeitos especiais**, marque os da referência e troque o X pelo número.',
      'A cada 3 pontos de **Defesa**, a criatura sofre 1 de dano a menos daquele tipo: a Física contra golpes e armas, a Sobrenatural contra magia, sombras e elementos. Na mesa, o desconto é sozinho: quem dá o dano escolhe o tipo.',
      'Mudou a ficha com a criatura já na mesa? As peças dela mudam na hora: nome, Vitalidade máxima, DES, imagem e Pulsos.',
      'No Chefão, cada habilidade pode ter o **Aprimoramento com Pulso de Brasa**: um reforço usado junto com ela, não outra habilidade. Só o Chefão tem **Papel na história** e **Notas do Mestre** (comportamento, gatilhos, fraquezas, fase 2).',
      'A ficha inteira só você vê. Na lista, cada criatura é um cartão com a imagem, o tipo no selo, a Vitalidade e as Defesas.',
      'Na mesa, abra **Peças**: na aba **Bestiário**, toque em **Colocar**. Cada nova peça ganha um número ("Lobo 2").',
      'Dê **dois toques** na peça para abrir a **Ficha** dela: toque num ataque para rolar o dano, em **Usar** numa habilidade para gastar os Pulsos do custo e em **Aprimorar** para gastar também o Pulso de Brasa.',
    ],
    tips: [
      'Se o dano for uma rolagem (como `1d6+2`), o toque no ataque já rola. Se o efeito de uma habilidade tiver um dado, ele é rolado também. O Acerto vai junto no chat.',
      'Deixe o **Acerto** de um ataque em branco para usar o Valor de Acerto da ficha.',
      'Os Pulsos acabam no combate. Em **Recuperar**, todos voltam para o próximo combate.',
      'Criando uma criatura direto na mesa? Marque **Salvar no bestiário** para guardá-la também.',
      'Excluir a criatura deixa as peças dela na mesa, só sem a imagem e a ficha.',
      'NPCs (com ocupação, motivação, segredos…) ficam no menu **NPCs**.',
    ],
  },
  {
    id: 'npcs',
    label: 'NPCs',
    title: 'NPCs: os personagens do Mestre',
    icon: 'mask',
    group: 'app',
    summary: 'Aliados, rivais, informantes e vilões, com a ficha de NPC. Só você vê a ficha.',
    steps: [
      'Abra **NPCs** no menu e toque em **Novo NPC**.',
      'Escolha o **Sistema** do NPC (padrão: o RPG Maker). A mesa só aceita NPCs do sistema dela.',
      'No RPG Maker, escolha o tipo: **NPC Secundário** (aparece de vez em quando) ou **NPC Importante** (move a história).',
      'Preencha o nome, a imagem, a **Ocupação**, a **Personalidade**, a **Vitalidade**, o **Movimento** e a **DES** (o teste de iniciativa na batalha).',
      'Escolha a **Categoria**: **Vilão** (vermelho), **Aliado** (azul) ou **Neutro** (âmbar). Na lista de NPCs, o cartão ganha a cor dela, e a busca acha pela categoria ("vilão").',
      'Na **Ficha de NPC** do RPG Maker: localização, aparência, motivação, segredo, relação com os jogadores e notas. O Importante tem também vários segredos, papel na história, histórico, conexões, ganchos e arco.',
      'Nos outros sistemas, a **Ficha de NPC** tem os campos que o dono do sistema montou (como Atributos, Perícias e Defesa), além das notas e dos ataques.',
      'Se ele luta, abra **Combate (opcional)**: no RPG Maker, **Defesa Física**, **Defesa Sobrenatural** e **Valor de Acerto**; os ataques (nome, Acerto, dano e efeito). O **NPC Importante** pode ter também **Pulso** (2 ou 3 usos), **Pulso de Brasa** e até 3 **Habilidades de Pulso**.',
      'Na mesa, abra **Peças**: na aba **NPCs**, toque em **Colocar**. Dê **dois toques** na peça para abrir a **Ficha** com a ficha de NPC; toque num ataque para rolar o dano, em **Usar** numa Habilidade de Pulso e, fora do RPG Maker, num Atributo ou numa Perícia para rolar o teste.',
    ],
    tips: [
      'Os jogadores veem só a peça: sem a ficha e sem a Vida.',
      'Um NPC não vira personagem de jogador, nem o contrário.',
      'Editar o NPC muda na hora as peças dele que já estão na mesa (nome, Vida máxima, DES, imagem e Pulsos). Excluir deixa as peças lá, só sem a imagem e a ficha.',
      'Um NPC de um mundo só aparece nas mesas desse mundo (ou sem mundo).',
    ],
  },
  {
    id: 'account',
    label: 'Conta',
    title: 'Sua conta e a aparência',
    icon: 'settings',
    group: 'app',
    summary: 'Nome, senha, tema, fundo animado, dados 3D e atalhos.',
    steps: [
      'Abra **Configurações** no menu.',
      'Troque o **nome** que aparece para a mesa ou a **senha**.',
      'Em **Aparência**, escolha o tema **Escuro**, **Claro**, **Roxo**, **Madeira escura** ou **Madeira clara** (o app todo em madeira, com os cartões ao contrário do fundo). O ícone de sol e lua no menu alterna entre claro e escuro: na madeira, troca a escura pela clara.',
      'O **Claro** e o **Escuro** têm o visual moderno da Mesa (azul-marinho, sem madeira) no app todo. No **Roxo** e nas madeiras, só a **Mesa** fica moderna: clara nos temas claros e escura nos escuros.',
      'Logo embaixo, o **Fundo animado** liga ou desliga as runas, os dados e os mapas que aparecem e somem atrás das telas (a Mesa não tem). Se o seu aparelho pede menos movimento, ele começa desligado. Vale só para o aparelho em que você mudou.',
      'Em **Mesa**, ligue ou desligue os **Dados 3D** (os dados girando no meio da mesa). Vale só para o aparelho em que você mudou.',
      'Em **Atalhos**, troque a tecla que abre cada aba da mesa: toque no atalho e aperte a tecla nova.',
    ],
    tips: ['Não lembra a senha? Na tela de entrar, toque em **Esqueceu a senha?**.'],
  },
  {
    id: 'board',
    label: 'Tabuleiro',
    title: 'Andar pelo tabuleiro e dar zoom',
    icon: 'hand',
    group: 'mesa',
    summary: 'O tabuleiro não tem fim: ande para qualquer lado e aproxime quanto quiser.',
    steps: [
      '**Andar:** arraste o fundo com o mouse ou o dedo. No computador, também dá para **segurar Espaço** e mover o mouse.',
      '**Zoom:** use a rodinha do mouse, o gesto de pinça com dois dedos ou os botões **−** e **+**.',
      'O botão de **mira** mostra todas as peças de uma vez.',
      'O menu do app fica guardado no botão do canto superior esquerdo (no computador, ao lado do nome da mesa; no celular, o nome não aparece, para os menus caberem).',
      '**Ferramentas do mapa** (embaixo): só os ícones. Pare o mouse em cima de uma para ver o nome.',
      '**Menus de cima:** são só ícones. Pare o mouse em cima de um para ver o nome e o atalho; o aberto fica azul, com um risco embaixo. Os que você menos usa ficam em **Mais** (os três pontinhos). Lá, toque no **alfinete** para deixar um menu na barra ou guardá-lo. **Habilidades**, **Inventário** e **Combate** ficam dentro da **Ficha**, em abas, e os **Jogadores**, dentro da **Mesa**.',
      '**Painéis:** o painel aberto fica à esquerda, o chat fica à direita e o mapa ocupa o meio, sem nada por cima. No computador, arraste a borda de dentro de um painel para mudar a largura (duplo clique volta ao tamanho de sempre). No celular, o painel sobe de baixo. As explicações de cada painel ficam no **(i)**, no alto dele.',
    ],
    tips: [
      'Cada mesa lembra onde você parou da última vez.',
      '**Atalhos de teclado:** **P** Peças, **F** Ficha, **H** Habilidades, **I** Inventário e **X** Combate (abrem a Ficha nessa aba), **C** Chat, **A** Campanha, **E** Cenas, **M** Mesa, **J** Jogadores (abre a Mesa nessa aba) e **?** Ajuda. Troque em **Configurações → Atalhos**. **Ctrl+C** e **Ctrl+V** duplicam as peças escolhidas e **Ctrl+Z** desfaz o último desenho.',
    ],
  },
  {
    id: 'pieces',
    label: 'Peças',
    title: 'Colocar e mover peças',
    icon: 'layers',
    group: 'mesa',
    summary: 'Cada peça é um personagem ou uma criatura no tabuleiro.',
    steps: [
      'Abra **Peças** (para os jogadores, ela fica em **Mais**, os três pontinhos) e, na aba **Personagens**, toque num dos seus. Ele aparece no meio da tela. As peças que já estão na cena ficam na **Vida**, no canto de cima do mapa.',
      '**Mover:** arraste a peça, ou toque nela e depois na casa de destino. No teclado, use as setas.',
      '**Várias de uma vez (como no Windows):** segure **Ctrl** ou **Shift** e clique nas peças, ou segure e arraste no vazio para fazer um retângulo. No celular, toque numa peça e depois em **Selecionar várias** (no computador, esse botão não aparece: use o Ctrl). Arrastar uma das escolhidas leva todas juntas; **Soltar** desfaz a seleção.',
      'Dê **dois toques** na peça (ou escolha e aperte **Enter**) para abrir a **Ficha** dela: em cima, a Vida, a Centelha e a Brasa e, embaixo delas, os botões da peça: tamanho (**−** e **+**), **Centralizar**, **Duplicar** e **Tirar da mesa**. Com a Ficha aberta, um toque noutra peça troca a Ficha para ela.',
      '**Tamanho:** toque na peça e arraste a **alça do canto** (o quadradinho embaixo, à direita), ou use **−** e **+** na Ficha. Toda peça entra na mesa com 2×2 casas e pode ir de 1×1 (um rato) até 5×5 (um dragão) e só cresce se houver espaço livre.',
      '**Duplicar:** cria uma cópia ao lado, com a Vida e os efeitos de agora. No computador, escolha as peças e aperte **Ctrl+C** e **Ctrl+V**. A cópia de um personagem (clonagem) usa a mesma ficha, mas tem Vida e Centelha próprias.',
    ],
    tips: [
      'Você pode colocar mais de um personagem. Cada um entra uma vez por mesa; para ter mais, use **Duplicar**.',
      'Só aparecem as fichas do sistema de RPG da mesa. Toque em **Criar uma** para fazer uma ficha já nesse sistema.',
    ],
    master: 'Em **Peças**, o Mestre tem também as abas **NPCs** e **Bestiário** (no bestiário, filtra entre **Monstro**, **Mini-chefe** e **Chefão**) e, embaixo de todas as abas, a **Criatura avulsa** (nome e Vida, criada na hora). Ele move qualquer peça e pode **Duplicar** qualquer uma ("Lobo" → "Lobo 2"). A Vida das criaturas e dos NPCs só aparece para o Mestre; na **Ficha de NPC** da peça, toque num ataque para rolar o dano.',
  },
  {
    id: 'combat',
    label: 'Combate',
    title: 'Dano, escudo e efeitos',
    icon: 'swords',
    group: 'mesa',
    summary: 'Veja a Vida de todos, aplique dano e cura em várias peças, dê escudo e marque buffs e debuffs.',
    steps: [
      '**Vida de todos:** no canto de cima do mapa ficam os retratos das peças da cena, com a Vida (e o escudo) e a Centelha, em grupos: **Personagens**, **NPCs** e **Criaturas** (toque em **Criaturas** para abrir). Na batalha, eles seguem a ordem da fila. Toque num retrato para escolher a peça; dois toques abrem a Ficha. **Vida** recolhe ou mostra os retratos, e a alça embaixo deles muda a altura da lista (dois toques nela voltam ao automático).',
      '**Dano e cura em várias peças:** toque em **Dano e cura** (ao lado de **Vida**; as peças já escolhidas entram como alvos) e toque nos alvos, no mapa ou nos retratos (eles ganham a mira vermelha). Na barra de baixo, escolha o número e o tipo e toque em **Dano** ou **Curar**: vale para todos de uma vez. Os alvos continuam escolhidos para o próximo golpe; **Pronto** (ou Esc) sai.',
      'Dê **dois toques** na peça e abra a aba **Combate** da **Ficha** (ou aperte **X**). Com a Ficha aberta, tocar noutra peça do mapa troca a Ficha para ela. Criaturas, NPCs e os personagens dos outros também abrem a Ficha, só com o Combate.',
      '**Dano:** digite quantos pontos (ou toque em **1**, **2**, **5** ou **10**; **−** e **+** ajustam) e toque em **Dano**. Em criaturas e NPCs, escolha o tipo: **Física** (golpes e armas), **Sobren.** (magia, sombras e elementos) ou **Ignora** (sem Defesa). A **Defesa** daquele tipo desconta primeiro (a cada 3 pontos, 1 de dano a menos), depois o **escudo** absorve e o resto sai da Vida. **Curar** devolve Vida até o máximo. Qualquer pessoa da mesa dá dano e cura em qualquer peça, até nos monstros.',
      '**Escudo:** use **−** e **+** ou digite o valor (só o dono da peça e o Mestre). Ele aparece em cinza logo depois da barra de Vida, na Ficha e nos retratos do canto do mapa.',
      '**Efeitos:** toque em **Efeito** e escolha um **ícone** (ele traz o nome e se é bom ou ruim; dá para mudar). Depois, se quiser, ponha a **Duração** em turnos, o **dano ou cura por turno** e ligue **Perde a vez** (na batalha, a peça pula o turno enquanto o efeito durar). Toque em **Pôr efeito**. Quem põe decide os números.',
      'Os efeitos aparecem como ícones: verde é bom, vermelho é ruim. Pare o mouse em cima para ver o nome e os turnos (**Sangrando - 3 turnos**); o número no canto é o dano ou a cura por turno. Toque no ícone para ver tudo e **Tirar**.',
      'Em **Mais opções**, um efeito também pode mudar a **Vida máx.** e a **Centelha máx.** (enquanto durar) e dar **Vantagem** ou **Desvantagem** nos testes da peça.',
      '**Morte:** quando a Vida chega a 0, o Mestre decide. A peça morta ganha uma **caveira**, fica riscada em **Peças** e não rola testes até ser revivida.',
    ],
    tips: [
      'Vantagem e desvantagem se anulam: um personagem **Cego** que ganha vantagem do Mestre rola normal. O chat mostra qual efeito entrou no teste.',
      'Os efeitos aparecem como ícones ao lado do nome, nos retratos do canto do mapa (a peça no mapa fica limpa). Todos veem os nomes.',
      'Ganhou Vida máxima com um efeito? A Vida atual sobe junto. Ao tirar o efeito, ela só não passa do máximo.',
      'Quando uma peça leva dano ou cura, o número sobe dela no mapa (**−5** em vermelho, **+3** em verde) para quem vê a Vida dela.',
      'O dano por turno dos efeitos não passa pela Defesa.',
    ],
    master:
      'Todos dão dano, cura e efeitos em qualquer peça; o escudo é do dono da peça e do Mestre. Nos retratos do canto do mapa, a Vida das criaturas e dos NPCs só aparece para o Mestre: os jogadores veem o retrato e o nome (e podem escolhê-los como alvo). O escudo e os números dos efeitos de criaturas e NPCs ficam escondidos dos jogadores, como a Vida. Com a Vida em 0, a aba **Combate** da Ficha mostra **Morreu?**: toque em **Morreu** para confirmar (o chat avisa) ou, depois, em **Reviver** para desfazer. Vale só nesta mesa: a ficha continua igual.',
  },
  {
    id: 'battle',
    label: 'Batalha',
    title: 'Turnos e rodadas',
    icon: 'swords',
    group: 'mesa',
    summary: 'Cada um rola a iniciativa e os retratos da Vida seguem a ordem da fila. Uma rodada acaba quando todos agiram.',
    steps: [
      'Quando o Mestre pede a iniciativa, aparece a barra da batalha no canto de cima do mapa, à direita, com **Rolar iniciativa**: toque para rolar o teste do seu personagem (no RPG Maker, de **DES**). O resultado vai para o chat e para o retrato da peça, na Vida, no canto do mapa (quem ainda não rolou fica com o dado apagado).',
      'Quando todos com a mesa aberta rolam, a ordem sai sozinha: **Crítico**, **Extremo**, **Bom**, **Normal**, **Fracasso** e **Desastre**; no empate, o maior dado vai antes. A barra passa a mostrar a **Rodada** (de quem é a vez aparece ao parar o mouse nela), e a peça da vez ganha um anel tracejado no mapa e um contorno dourado no retrato.',
      'Na batalha, os retratos da **Vida** ficam na ordem da fila, de cima para baixo: ali você vê de quem é a vez e quem vem depois. As peças que não estão na batalha ficam embaixo, em **Fora da batalha** (toque para abrir). Quando a batalha acaba, os retratos voltam aos grupos de sempre.',
      'O aro de cada retrato tem a cor do jogador dono (a mesma do chat); as criaturas ficam em **vermelho** e os NPCs em **laranja**.',
      'Na sua vez, faça a sua ação e toque em **Finalizar ação** (a **espada na pedra**). No computador, ela fica à direita do seu retrato, na Vida, no canto do mapa (só o ícone; o nome aparece ao parar o mouse; com a Vida recolhida, fica na barra da batalha). No celular, ela aparece com o nome embaixo do mapa, em cima das ferramentas. A vez passa para o próximo.',
      'Depois do último da fila, a próxima rodada começa sozinha.',
      'Efeitos por turno (**Sangrando**, **Envenenado**, **Regenerando**…) agem no começo do turno de quem os tem, e o chat conta o que aconteceu. A duração conta os turnos dessa peça.',
      'Quem tem um efeito com **Perde a vez** (como um **Atordoado**) é pulado quando chega a vez dele, e o chat avisa. O turno pulado conta na duração do efeito.',
    ],
    tips: [
      'Peças mortas continuam na fila, apagadas e com a caveira, mas a vez pula por elas.',
      'Quando a vez chega no seu personagem, o app avisa: **Sua vez**.',
      'Quem não está com a mesa aberta não trava a batalha: o servidor rola a iniciativa por ele.',
    ],
    master:
      'Toque em **Batalha**, ao lado de **Vida**, no canto do mapa: as peças vivas já vêm marcadas com um ✓ (no mapa e nos retratos). Toque nelas para tirar ou pôr e, na barra de baixo, em **Rolar iniciativa**. Os jogadores recebem o pedido; as criaturas são suas: role a delas na barra da batalha (**Rolar iniciativa**; a DES delas fica no bestiário). Toque na **Rodada** para o menu da batalha: **Definir a ordem agora** (rola por quem falta), **Passar rodada** (pula quem ainda não agiu) e **Finalizar batalha** (encerra a fila; as peças e os efeitos ficam). Para mudar a ordem, arraste o retrato para cima ou para baixo (pela alça da direita, no celular). Para tirar uma peça da fila, ou pôr uma que chegou depois (ela rola a iniciativa para entrar), abra a Ficha dela na aba **Combate**. Você também pode finalizar a ação de qualquer peça.',
  },
  {
    id: 'drawing',
    label: 'Desenhar',
    title: 'Desenhar no tabuleiro',
    icon: 'pen',
    group: 'mesa',
    summary: 'Marque salas, caminhos e áreas de efeito. Todos veem na hora.',
    steps: [
      'Escolha **Desenhar** na barra de baixo.',
      'Escolha a forma (**traço livre**, **linha**, **retângulo** ou **círculo**), a cor e a espessura.',
      'Arraste no tabuleiro para desenhar.',
      'Para apagar, toque em **Borracha** (nas opções de **Desenhar**) e toque ou passe por cima do desenho. **Lápis** volta a desenhar.',
      'Volte para **Mover** quando terminar.',
    ],
    tips: [
      'Cada um apaga os próprios desenhos.',
      'Errou? **Ctrl+Z** (ou o botão **Desfazer**, na barra de baixo) desfaz o último desenho ou borracha. Dá para voltar vários passos.',
    ],
    master: 'O Mestre apaga qualquer desenho e pode **Limpar tudo** de uma vez (nas opções de **Desenhar**). Limpou sem querer? **Ctrl+Z** traz todos de volta.',
  },
  {
    id: 'ruler',
    label: 'Régua',
    title: 'Medir distâncias',
    icon: 'ruler',
    group: 'mesa',
    summary: 'Meça de uma casa a outra. Todos veem a sua régua enquanto você mede.',
    steps: [
      'Escolha **Régua** na barra de baixo.',
      'Toque numa casa e arraste até outra. A régua mostra as **casas** e os **metros** (1 casa = 1,5 m).',
      'Solte para a régua sumir. Volte para **Mover** quando terminar.',
    ],
    tips: [
      'A diagonal conta como 1 casa, igual ao movimento das peças.',
      'Ao arrastar uma peça, ela também mostra quantas casas está andando.',
    ],
  },
  {
    id: 'map',
    label: 'Mapa',
    title: 'Colocar um mapa no fundo',
    icon: 'image',
    group: 'mesa',
    summary: 'O Mestre põe uma imagem (mapa, cenário) por baixo da grade. Todos veem na hora.',
    steps: [
      'Escolha **Mapa** na barra de baixo. Só o Mestre vê essa ferramenta.',
      'Toque em **Enviar mapa** e escolha uma imagem JPG, PNG ou WebP de até 5MB. Ela aparece no meio da tela.',
      '**Mover:** arraste o tabuleiro. **Tamanho:** use **−** e **+** ou digite quantas **casas** de largura o mapa ocupa.',
      'O botão **Grade** mostra ou esconde as linhas do tabuleiro.',
      'Volte para **Mover** quando terminar: o mapa fica parado e as peças andam por cima.',
    ],
    tips: [
      'O mapa já tem quadradinhos? Conte quantos ele tem na largura e digite esse número. Ao soltar, o mapa encaixa nas casas e as grades se alinham.',
      '**Trocar** põe outra imagem no mesmo lugar e tamanho (por exemplo, a versão noturna do mapa).',
    ],
    master: 'Só o Mestre coloca, ajusta ou tira o mapa. Tirar o mapa não mexe nas peças nem nos desenhos.',
  },
  {
    id: 'scenes',
    label: 'Cenas e névoa',
    title: 'Cenas e névoa de guerra',
    icon: 'map',
    group: 'mesa',
    summary: 'Várias cenas por mesa (taverna, cripta, floresta…) e uma névoa que esconde o mapa até o Mestre revelar.',
    steps: [
      'Quando o Mestre leva você para outra cena, o tabuleiro muda sozinho e aparece o aviso **Nova cena**. Cada cena tem as suas peças: se o seu personagem não estiver lá, coloque-o pela aba **Peças**.',
      'Com a **névoa** ligada, você só vê as partes do mapa que o Mestre revelou e, em volta das suas peças, o quanto elas enxergam (a **Visão** que o Mestre deu). Paredes bloqueiam a visão. A sua peça sempre aparece.',
      'O que você já viu fica em **penumbra**: o mapa continua à vista, mais escuro, mas as peças que estão ali só aparecem quando uma peça sua as enxerga de novo.',
    ],
    tips: ['A névoa esconde só a imagem: não é uma trava. Combine com a mesa não espiar pelo código da página.'],
    master:
      'No painel **Cenas** (o mapa dobrado): **Criar** uma cena nova, **Abrir** para montar mapa, peças e névoa sem os jogadores verem, **Levar jogadores** para escolher quem vai para ela (cada jogador vê uma cena só; o grupo pode se separar) e **Mostrar a todos** para levar todo mundo. Cada cena guarda a sua configuração: as peças não mudam de cena sozinhas. Na barra de baixo, a ferramenta **Névoa** liga/desliga a névoa, **Revelar** ou **Cobrir** arrastando um retângulo ou pintando com o **pincel** (pequeno, médio ou grande) e **Cobrir tudo**. Com a névoa ligada, escolha uma peça: a barra da **Visão** aparece em cima da barra de ferramentas; arraste para escolher quantas casas ela enxerga (de **Só a peça** até 60). **Paredes** (dentro de **Névoa**) põe obstáculos que cortam a visão: veja o tema **Paredes**. **Cobrir tudo** também faz os jogadores esquecerem o que já tinham visto. Você vê através da névoa; os jogadores não.',
  },
  {
    id: 'walls',
    label: 'Paredes',
    title: 'Paredes e a visão das peças',
    icon: 'wall',
    group: 'mesa',
    summary: 'Com a névoa ligada, cada peça enxerga em volta dela. Paredes cortam essa visão: o que está atrás fica escondido.',
    steps: [
      'As paredes só valem com a **névoa ligada** (ferramenta **Névoa**, botão **Névoa ligada**).',
      'Dê visão às peças (com a névoa ligada): toque na peça e arraste a barra da **Visão**, em cima da barra de ferramentas (de **Só a peça** até 60 casas, com uma marca a cada 12; no teclado, as setas mudam de 1 em 1). Enquanto arrasta, o círculo da visão aparece no mapa; ao soltar, fica salvo. Sem Visão, a peça só vê a si mesma e a parede não muda nada.',
      'Na barra de baixo, toque em **Névoa** e depois em **Paredes**.',
      'Arraste no tabuleiro de uma ponta a outra para pôr uma parede (ela encaixa nos cantos e no meio das casas). Toque numa parede para tirar; **Tirar todas** limpa a cena.',
      'Para testar, toque em **Ver como jogador**: você passa a ver a névoa como os jogadores. Mova a peça e veja a parede esconder o que está atrás. **Sair** volta ao normal.',
    ],
    tips: [
      'Selecione uma peça antes de **Ver como jogador** para ver só pelos olhos dela. Sem seleção, vale a visão de todas as peças de personagens.',
      'As paredes bloqueiam só a visão: as peças continuam andando por elas.',
      'O que a peça já viu fica em **penumbra** para o jogador: o mapa continua à vista, mais escuro.',
    ],
    master:
      'Só o Mestre põe e tira paredes e vê as linhas delas (nas ferramentas **Névoa** e **Paredes**). Os jogadores não veem as paredes: só o que elas escondem. **Ver como jogador** é só para você; não muda nada para eles.',
  },
  {
    id: 'sheet',
    label: 'Ficha',
    title: 'A ficha na mesa e os testes',
    icon: 'scroll',
    group: 'mesa',
    summary: 'Vida, Centelha, atributos e perícias sem sair do tabuleiro.',
    steps: [
      'Abra **Ficha**. Se tiver mais de um personagem na mesa, escolha qual. No alto ficam o retrato, a classe, o Movimento e as barras; embaixo, as abas **Atributos**, **Habilidades**, **Inventário** e **Combate**.',
      '**Vida, Centelha e Brasa:** use **−** e **+** ou digite o valor. Todos veem a barra mudar.',
      '**Editar máximos** (na aba **Atributos**): o dono e o Mestre mudam a Vida, a Centelha e a Brasa máximas, a Alma e o Movimento da ficha. A peça recebe os máximos novos na hora.',
      '**Testes:** na aba **Atributos**, toque num atributo ou numa perícia. O app rola os dados pela regra do **sistema da mesa** (no RPG Maker, **1d20** contra o valor: quanto maior o valor, mais fácil).',
      'O chat mostra o resultado: **Sucesso Normal**, **Bom** ou **Extremo**, **Fracasso**, **Crítico** (20) ou **Desastre** (1).',
      'Se o Mestre der **Vantagem** (rola um dado a mais e fica com o melhor) ou **Desvantagem** (fica com o pior), escolha antes de tocar.',
      'Se o sistema da mesa tiver campos próprios, eles aparecem no fim, em **Ficha do sistema**: atributos e perícias também rolam o teste, as Rolagens e as linhas das Listas rolam os dados no chat, os recursos têm **−** e **+**, e o Marcador e as Marcas são marcados com um toque.',
    ],
    tips: [
      'Segure o dedo (ou passe o mouse) numa perícia para ver quanto precisa tirar. No RPG Maker, valor 10: Normal 11+, Bom 16+, Extremo 19+.',
      'Por padrão aparecem só as perícias com pontos. Toque em **Mostrar todas** para ver o resto.',
      'O Dano Extra sai de FOR + TAM e aparece na aba **Atributos**, junto da Alma.',
    ],
    master: 'O Mestre abre a ficha de qualquer personagem da mesa.',
  },
  {
    id: 'skills',
    label: 'Habilidades',
    title: 'Habilidades e rolagens prontas',
    icon: 'sparkles',
    group: 'mesa',
    summary: 'As habilidades da classe e as suas, prontas para usar.',
    steps: [
      'Abra a **Ficha** e toque na aba **Habilidades** (ou aperte **H**). Toque em **Ver descrição** para ler a descrição e o aprimoramento.',
      'Toque em **Usar**: a Centelha é gasta. Habilidades não falham, então não há teste.',
      'Se a descrição tiver um dado de dano (como `Dano 1d8`), o dano é rolado na hora. Tudo aparece no chat.',
      'Se a habilidade tiver aprimoramento, toque em **Aprimorar**: além da Centelha, gasta a **Brasa** do aprimoramento, e o dano vem do texto do aprimoramento (se ele tiver um dado).',
      'Habilidade com **alvos** (o ícone de mira embaixo do nome): ao tocar em **Usar**, a Ficha se recolhe no celular e o mapa pede as peças. Toque nas peças afetadas, no mapa ou nos retratos do canto de cima (elas ganham uma mira vermelha; toque de novo para tirar) e em **Usar** na barra de baixo. O dano ou a cura rolados e o efeito vão para todas de uma vez; **Cancelar** (ou Esc) desiste sem gastar nada. **Aprimorar** também pede os alvos e põe o efeito aprimorado, se a habilidade tiver um.',
      'Em **Rolagens prontas**, dê um nome e uma fórmula (como `Espada` e `1d20+3`). Depois é só tocar para rolar.',
    ],
    tips: [
      'Se faltar Centelha (ou Brasa, para aprimorar), o app avisa e não usa a habilidade.',
      'Anular uma habilidade (com outra habilidade ou a resistência do alvo) fica com o Mestre.',
      'Para o app achar o dano, escreva na descrição da habilidade algo como `Dano 1d8+2`.',
      'Fora do RPG Maker, as habilidades não gastam Centelha nem Brasa: **Usar** gasta o Recurso da ficha que a habilidade escolheu (como Mana), se houver, e rola o dano.',
      'Nos alvos, a Defesa de criaturas e NPCs desconta o dano do tipo da habilidade (Física ou Sobrenatural) e o escudo absorve o resto primeiro; peças mortas ficam de fora. O chat diz quem foi atingido, sem mostrar a Vida das criaturas.',
    ],
  },
  {
    id: 'chat',
    label: 'Chat e dados',
    title: 'Conversar e rolar dados',
    icon: 'message',
    group: 'mesa',
    summary: 'O chat guarda a conversa e todas as rolagens da mesa.',
    steps: [
      'Escreva e aperte **Enter** (ou toque em enviar).',
      'No chat, toque num dado rápido (**d4**, **d6**, **d8**, **d10**, **d12** ou **d20**) ou escreva a fórmula: `2d6+3`, `3d6`, `1d100`, `/r 1d20+5 Ataque`. Para rolar a mesma coisa várias vezes, ponha o número e `#` na frente: `3#1d20+3` mostra três resultados.',
      'Em **Rolar como**, embaixo dos dados, escolha se a rolagem sai em seu nome (**Você**) ou no de um personagem.',
      'Os botões abaixo dos dados são as **rolagens rápidas** do sistema da mesa (quando o sistema tiver). Toque em **Esconder dados** (ao lado de **Rolar como**) para esconder ou mostrar essa área.',
      'No alto do chat, a aba **Dados** mostra só as rolagens, uma embaixo da outra; a aba **Chat** volta para a conversa. Trocar de aba não perde onde você estava.',
      'Esqueceu uma fórmula? Toque no **(i)**, no canto de cima do chat, para ver as dicas de rolagem.',
    ],
    tips: [
      '`2d20kh1` rola dois d20 e fica com o **maior** (vantagem). `2d20kl1` fica com o **menor**.',
      'Toda rolagem (sua ou de outra pessoa) aparece com os **dados 3D** girando no meio da mesa (d4, d6, d8, d10, d12 e d20; o d100 vira dois d10) e para na face sorteada, com o total embaixo. Toque no total para fechar antes. Prefere os dados desenhados, sem girar? Desligue em **Configurações → Mesa → Dados 3D**.',
      'No chat, cada rolagem mostra o dado desenhado com o formato dele (o triângulo do d4, o cubo do d6, o losango do d8…; os maiores que o d20, como o d100, usam o desenho do d20) e o **Resultado** grande em azul; nos testes, o nível (Sucesso Bom, Fracasso…) fica ao lado. Com **Vantagem** ou **Desvantagem**, isso aparece junto de "Resultado". O 20 natural aparece em verde, e o 1, em vermelho.',
      'Cada pessoa tem uma cor no chat (a bolinha com a inicial e o nome); o Mestre tem a coroa dourada.',
      'No computador, o chat fica à direita, de cima a baixo, e pode ficar aberto junto com outro painel (que abre à esquerda). Ele abre e fecha pelo botão de balão, no alto, à direita.',
      'Com o chat fechado, as rolagens aparecem só com os dados no meio da mesa, e o botão do chat mostra as mensagens novas.',
    ],
  },
  {
    id: 'inventory',
    label: 'Inventário',
    title: 'O que o personagem carrega',
    icon: 'backpack',
    group: 'mesa',
    summary: 'Um bloco de notas do personagem, salvo para sempre.',
    steps: [
      'Abra a **Ficha**, escolha o personagem e toque na aba **Inventário** (ou aperte **I**).',
      'Escreva do jeito que preferir: um item por linha, quantidades, anotações.',
      'Pare de digitar e pronto: **salva sozinho**.',
    ],
    tips: ['O inventário é do personagem: aparece em qualquer mesa onde ele estiver.'],
  },
  {
    id: 'players',
    label: 'Jogadores',
    title: 'Quem está na mesa',
    icon: 'users',
    group: 'mesa',
    summary: 'Veja quem faz parte da mesa e quem está com ela aberta agora.',
    steps: [
      'Abra o menu **Mesa** (a engrenagem) e toque na aba **Jogadores** (ou aperte **J**). A **bolinha verde** mostra quem está com a mesa aberta agora.',
      'O selo **Mestre** mostra quem conduz a mesa.',
      'Embaixo de cada nome aparecem as peças da pessoa no tabuleiro.',
    ],
    master: 'Só o Mestre vê o convite: **Copiar link** para chamar mais gente e **Novo código** para trocar o convite (o link antigo para de funcionar). Ele também pode **remover** jogadores; as peças de quem sai também saem.',
  },
  {
    id: 'campaign',
    label: 'Campanha',
    title: 'Conteúdos e registro da aventura',
    icon: 'book',
    group: 'mesa',
    summary: 'Pistas que o Mestre revela na hora certa e o diário da mesa, escrito por todos.',
    steps: [
      'Abra **Campanha** (o livro). A aba **Conteúdos** guarda cartas, pistas, retratos e mapas.',
      'Quando o Mestre revela algo, aparece um aviso e um número no botão.',
      'Na aba **Registro**, toque em **Escrever no registro** para contar o que aconteceu na sessão e em **Publicar**.',
      'Você pode editar ou apagar o que escreveu (o lápis e a lixeira).',
    ],
    tips: [
      'Você só vê os conteúdos revelados para você. Outro jogador pode ter recebido uma pista diferente.',
      'O registro é de todos: um resumo por sessão ajuda quem faltou a se situar.',
    ],
    master:
      'Toque em **Novo conteúdo**, escreva e crie: ele nasce escondido. Depois use **Revelar a todos**, **Escolher jogadores** (só para quem você marcar) ou **Esconder** de novo. A imagem entra pelo botão de imagem. No Registro, o Mestre também pode editar ou apagar qualquer entrada.',
  },
  {
    id: 'table-settings',
    label: 'Config. da mesa',
    title: 'Configurar a mesa',
    icon: 'settings',
    group: 'mesa',
    summary: 'Jogadores, nome, sistema de RPG, mundo e saída da mesa.',
    steps: [
      'Abra o menu **Mesa** (a engrenagem). No computador, ele fica no alto, à direita; no celular, na barra de cima (para os jogadores, em **Mais**, os três pontinhos).',
      'A Mesa tem duas abas: **Jogadores** (quem está na mesa e o convite; veja o tema **Jogadores**) e **Mesa** (as configurações abaixo).',
      'O Mestre muda o **nome**, o **Sistema de RPG** e o **Mundo** e toca em **Salvar**.',
      'Toque em **Ver as regras do sistema** para abrir o livro de regras e em **Ler o livro do mundo** para abrir o livro do mundo da mesa.',
      'O jogador encontra aqui o botão **Sair da mesa**.',
    ],
    tips: ['Trocar o sistema muda a regra dos testes e as rolagens rápidas para todos na mesa.'],
    master: 'Só o Mestre pode **excluir a mesa**. Os personagens não são apagados.',
  },
]

const BY_ID = new Map(TUTORIAL_TOPICS.map((t) => [t.id, t]))

export function isTutorialTopic(value: unknown): value is TutorialTopicId {
  return typeof value === 'string' && BY_ID.has(value as TutorialTopicId)
}

/** Tema pelo id (vindo da URL, por exemplo); id desconhecido abre o primeiro. */
export function findTopic(id: unknown): TutorialTopic {
  return (isTutorialTopic(id) && BY_ID.get(id)) || TUTORIAL_TOPICS[0]!
}

export function topicsOf(group: TutorialTopic['group']): TutorialTopic[] {
  return TUTORIAL_TOPICS.filter((t) => t.group === group)
}

/** Painel da Mesa → tema do tutorial. Sem painel aberto, ensina a andar pelo tabuleiro. */
const PANEL_TOPICS: Record<string, TutorialTopicId> = {
  pieces: 'pieces',
  sheet: 'sheet',
  skills: 'skills',
  inventory: 'inventory',
  combat: 'combat',
  chat: 'chat',
  players: 'players',
  campaign: 'campaign',
  scenes: 'scenes',
  table: 'table-settings',
}

export function topicForPanel(panel: string | null | undefined, tool?: string): TutorialTopicId {
  if (panel && PANEL_TOPICS[panel]) return PANEL_TOPICS[panel]
  if (tool === 'draw' || tool === 'erase') return 'drawing'
  if (tool === 'map') return 'map'
  if (tool === 'fog') return 'scenes'
  if (tool === 'walls') return 'walls'
  if (tool === 'ruler') return 'ruler'
  return 'board'
}

export interface TextPart {
  text: string
  strong?: boolean
  code?: boolean
}

/** Quebra `**negrito**` e `` `código` `` em partes (sem HTML: nada de v-html). */
export function emphasis(text: string): TextPart[] {
  const parts: TextPart[] = []
  const pattern = /\*\*(.+?)\*\*|`(.+?)`/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > last) parts.push({ text: text.slice(last, index) })
    if (match[1] !== undefined) parts.push({ text: match[1], strong: true })
    else parts.push({ text: match[2]!, code: true })
    last = index + match[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}
