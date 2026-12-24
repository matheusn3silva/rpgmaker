<template>
  <!--
    Cenas animadas do tutorial, desenhadas à mão em SVG + CSS (sem imagens externas).
    Usam as cores do tema (claro/escuro). O estado "parado" de cada elemento é o
    final da cena: com "reduzir movimento" ligado, a cena aparece pronta e sem cursor,
    a não ser que a pessoa peça a animação (`motion`, botão "Ver animação").
  -->
  <svg
    viewBox="0 0 320 180"
    class="tut block h-auto w-full rounded-lg border border-line bg-raised"
    :class="{ paused, motion }"
    role="img"
    :aria-label="label"
    font-size="11"
  >
    <defs>
      <pattern :id="gridId" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" style="stroke: var(--grid-line-strong)" stroke-width="1" />
      </pattern>
    </defs>

    <!-- ── Personagens: a ficha se preenche e é salva ── -->
    <g v-if="topic === 'characters'" class="scene" style="--d: 6s">
      <rect x="80" y="16" width="160" height="148" rx="10" class="fill-surface stroke-line-strong" />
      <circle cx="112" cy="52" r="20" stroke-width="2" class="ch-photo fill-accent-soft stroke-accent" />
      <path d="M104 60a8 8 0 0 1 16 0M112 50a5 5 0 1 0 0-.01" fill="none" stroke-width="2" class="ch-photo stroke-accent" />
      <rect x="142" y="40" width="80" height="9" rx="4.5" class="ch-name from-left fill-fg" />
      <rect x="142" y="56" width="48" height="7" rx="3.5" class="ch-class from-left fill-ashen" />
      <g v-for="(bar, i) in CHARACTER_BARS" :key="bar.fill">
        <rect x="96" :y="84 + i * 16" width="20" height="7" rx="3.5" class="fill-fg-faint" />
        <rect x="124" :y="84 + i * 16" width="100" height="7" rx="3.5" class="fill-raised" />
        <rect x="124" :y="84 + i * 16" :width="bar.width" height="7" rx="3.5" class="from-left" :class="[bar.fill, `ch-bar${i}`]" />
      </g>
      <g class="ch-press">
        <rect x="176" y="136" width="52" height="18" rx="9" class="fill-accent-bg" />
        <text x="202" y="148.5" text-anchor="middle" font-size="10" font-weight="700" class="fill-on-accent">Salvar</text>
      </g>
      <g class="ch-check">
        <circle cx="236" cy="20" r="12" class="fill-success" />
        <path d="M230 20l4 4 8-8" fill="none" stroke-width="2.5" class="stroke-white" />
      </g>
      <g transform="translate(205 146)">
        <g class="cursor ch-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Mesas: o Mestre manda o convite e os jogadores entram ── -->
    <g v-else-if="topic === 'tables'" class="scene" style="--d: 6s">
      <circle cx="64" cy="88" r="24" stroke-width="2" class="fill-accent-soft stroke-accent" />
      <path d="M52 84l6 5 6-9 6 9 6-5-2 12H54z" stroke-width="1.6" class="fill-accent-bg stroke-accent" />
      <text x="64" y="128" text-anchor="middle" font-weight="700" class="fill-fg">Mestre</text>
      <g v-for="(y, i) in [52, 124]" :key="y">
        <circle cx="262" :cy="y" r="18" stroke-width="2" class="fill-surface" :class="`tb-player${i}`" />
        <path :d="`M253 ${y + 9}a9 7 0 0 1 18 0M262 ${y - 2}a4.5 4.5 0 1 0 0-.01`" fill="none" stroke-width="2" :class="`tb-player${i}`" />
        <g :class="`tb-ok${i}`">
          <circle cx="276" :cy="y - 13" r="7" class="fill-success" />
          <path :d="`M272.5 ${y - 13}l2.5 2.5 4.5-4.5`" fill="none" stroke-width="2" class="stroke-white" />
        </g>
        <text x="262" :y="y + 32" text-anchor="middle" class="fill-fg-muted">Jogador</text>
      </g>
      <g v-for="(dy, i) in [-36, 36]" :key="dy" transform="translate(196 88)">
        <g :class="`tb-link${i}`" :style="{ '--dy': `${dy}px` }">
          <rect x="-30" y="-11" width="60" height="22" rx="11" stroke-width="1.5" class="fill-surface stroke-accent" />
          <path d="M-20 1l4-4a3 3 0 0 1 4 4l-2 2m-4-1-2 2a3 3 0 0 0 4 4l4-4" fill="none" stroke-width="1.5" class="stroke-accent" />
          <text x="6" y="4" text-anchor="middle" font-size="10" font-weight="700" class="fill-accent">convite</text>
        </g>
      </g>
    </g>

    <!-- ── Mundos: o mundo com o livro, e as mesas que se ligam a ele ── -->
    <g v-else-if="topic === 'worlds'" class="scene" style="--d: 7s">
      <rect x="14" y="22" width="140" height="136" rx="8" stroke-width="1.5" class="fill-surface stroke-accent" />
      <circle cx="40" cy="48" r="13" fill="none" stroke-width="2" class="stroke-accent" />
      <path d="M40 35a20 20 0 0 0 0 26 20 20 0 0 0 0-26M27 48h26" fill="none" stroke-width="1.5" class="stroke-accent" />
      <text x="60" y="45" font-size="11" font-weight="700" class="fill-fg">Terra em</text>
      <text x="60" y="58" font-size="11" font-weight="700" class="fill-fg">Queda</text>
      <text x="26" y="84" font-size="9.5" font-weight="700" class="fill-fg-muted">Livro do mundo</text>
      <rect v-for="(w, i) in [110, 92, 104, 70]" :key="i" x="26" :y="92 + i * 14" :width="w" height="6" rx="3" class="fill-line-strong" />
      <g v-for="(t, i) in ['Mesa de sexta', 'Mesa de sábado']" :key="t" :class="`wd-table${i}`">
        <path :d="`M154 90 C 175 90, 175 ${52 + i * 76}, 196 ${52 + i * 76}`" fill="none" stroke-width="1.5" stroke-dasharray="4 3" class="stroke-accent" />
        <rect x="196" :y="30 + i * 76" width="110" height="44" rx="8" stroke-width="1.5" class="fill-surface stroke-line-strong" />
        <text x="208" :y="49 + i * 76" font-size="10" font-weight="700" class="fill-fg">{{ t }}</text>
        <text x="208" :y="63 + i * 76" font-size="9" class="fill-fg-muted">Terra em Queda</text>
      </g>
    </g>

    <!-- ── Sistemas: o oficial, um sistema novo com a sua regra de teste, e compartilhar ── -->
    <g v-else-if="topic === 'systems'" class="scene" style="--d: 7s">
      <g v-for="(card, i) in SYSTEM_CARDS" :key="card.name" :class="card.anim">
        <rect :x="20 + i * 150" y="18" width="130" height="80" rx="8" stroke-width="1.5" class="fill-surface" :class="i === 0 ? 'stroke-accent' : 'stroke-line-strong'" />
        <rect :x="32 + i * 150" y="30" width="10" height="26" rx="2" :class="card.spine" />
        <rect :x="45 + i * 150" y="34" width="8" height="22" rx="2" class="fill-line-strong" />
        <text :x="60 + i * 150" y="42" font-weight="700" class="fill-fg">{{ card.name }}</text>
        <text :x="60 + i * 150" y="56" font-size="9.5" class="fill-fg-muted">{{ card.badge }}</text>
        <g :class="i === 1 ? 'sy-chip' : ''">
          <rect :x="32 + i * 150" y="68" width="84" height="18" rx="9" class="fill-accent-soft" />
          <text :x="74 + i * 150" y="80.5" text-anchor="middle" font-size="9.5" font-weight="700" class="fill-accent">{{ card.rule }}</text>
        </g>
      </g>
      <rect x="20" y="114" width="280" height="48" rx="8" class="fill-surface stroke-line-strong" />
      <text x="34" y="135" font-weight="700" class="fill-fg">Compartilhar com a comunidade</text>
      <text x="34" y="150" font-size="9.5" class="fill-fg-muted">Todos poderão ver e usar</text>
      <rect x="250" y="129" width="36" height="18" rx="9" class="sy-track" />
      <circle cx="259" cy="138" r="6.5" class="sy-knob fill-surface" />
      <g transform="translate(262 142)">
        <g class="cursor sy-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Classes: a oficial, uma classe nova com o atributo da Centelha, e deixar pública ── -->
    <g v-else-if="topic === 'classes'" class="scene" style="--d: 7s">
      <g v-for="(card, i) in CLASS_CARDS" :key="card.name" :class="card.anim">
        <rect :x="20 + i * 150" y="18" width="130" height="80" rx="8" stroke-width="1.5" class="fill-surface" :class="i === 0 ? 'stroke-accent' : 'stroke-line-strong'" />
        <circle :cx="42 + i * 150" cy="44" r="11" stroke-width="3" class="fill-raised" :class="card.ring" />
        <text :x="60 + i * 150" y="42" font-weight="700" class="fill-fg">{{ card.name }}</text>
        <text :x="60 + i * 150" y="56" font-size="9.5" class="fill-fg-muted">{{ card.badge }}</text>
        <g :class="i === 1 ? 'sy-chip' : ''">
          <rect :x="32 + i * 150" y="68" width="84" height="18" rx="9" class="fill-accent-soft" />
          <text :x="74 + i * 150" y="80.5" text-anchor="middle" font-size="9.5" font-weight="700" class="fill-accent">{{ card.spark }}</text>
        </g>
      </g>
      <rect x="20" y="114" width="280" height="48" rx="8" class="fill-surface stroke-line-strong" />
      <text x="34" y="135" font-weight="700" class="fill-fg">Pública</text>
      <text x="34" y="150" font-size="9.5" class="fill-fg-muted">Todos poderão usar e copiar</text>
      <rect x="250" y="129" width="36" height="18" rx="9" class="sy-track" />
      <circle cx="259" cy="138" r="6.5" class="sy-knob fill-surface" />
      <g transform="translate(262 142)">
        <g class="cursor sy-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Bestiário: "Colocar" e a criatura aparece no tabuleiro ── -->
    <g v-else-if="topic === 'bestiary'" class="scene" style="--d: 7s">
      <rect x="14" y="16" width="150" height="148" rx="8" stroke-width="1.5" class="fill-surface stroke-line-strong" />
      <text x="26" y="36" font-weight="700" class="fill-fg">Bestiário</text>
      <g v-for="(c, i) in [{ n: 'Lobo', k: 'Monstro', hp: 14 }, { n: 'Aranha', k: 'Mini-chefe', hp: 30 }, { n: 'Rei Cinzento', k: 'Chefão', hp: 80 }]" :key="c.n">
        <rect x="24" :y="46 + i * 38" width="130" height="32" rx="6" class="fill-raised stroke-line" />
        <circle cx="40" :cy="62 + i * 38" r="9" stroke-width="2.5" class="fill-surface stroke-danger" />
        <text x="54" :y="60 + i * 38" font-size="10" font-weight="700" class="fill-fg">{{ c.n }}</text>
        <text x="54" :y="72 + i * 38" font-size="9" class="fill-fg-muted">{{ c.k }} · {{ c.hp }}</text>
        <rect x="112" :y="53 + i * 38" width="36" height="18" rx="5" :class="i === 0 ? 'bs-button' : 'fill-accent-bg'" />
        <text x="130" :y="65.5 + i * 38" text-anchor="middle" font-size="9" font-weight="700" class="fill-on-accent">+</text>
      </g>
      <rect x="176" y="16" width="130" height="148" rx="8" :fill="`url(#${gridId})`" class="stroke-line-strong" />
      <g class="bs-token1">
        <circle cx="226" cy="76" r="15" stroke-width="4" class="fill-raised stroke-danger" />
        <text x="226" y="80" text-anchor="middle" font-size="11" font-weight="700" class="fill-danger">L</text>
      </g>
      <g class="bs-token2">
        <circle cx="262" cy="112" r="15" stroke-width="4" class="fill-raised stroke-danger" />
        <text x="262" y="116" text-anchor="middle" font-size="11" font-weight="700" class="fill-danger">L2</text>
      </g>
      <g transform="translate(134 66)">
        <g class="cursor bs-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── NPCs: "Colocar" e o NPC aparece no tabuleiro (mesmo ritmo do bestiário) ── -->
    <g v-else-if="topic === 'npcs'" class="scene" style="--d: 7s">
      <rect x="14" y="16" width="150" height="148" rx="8" stroke-width="1.5" class="fill-surface stroke-line-strong" />
      <text x="26" y="36" font-weight="700" class="fill-fg">NPCs</text>
      <g v-for="(c, i) in [{ n: 'Capitão Rhys', k: 'Importante', hp: 18 }, { n: 'Dona Mara', k: 'Secundário', hp: 9 }, { n: 'Velho Tomé', k: 'Secundário', hp: 7 }]" :key="c.n">
        <rect x="24" :y="46 + i * 38" width="130" height="32" rx="6" class="fill-raised stroke-line" />
        <circle cx="40" :cy="62 + i * 38" r="9" stroke-width="2.5" class="fill-surface stroke-accent" />
        <text x="54" :y="60 + i * 38" font-size="10" font-weight="700" class="fill-fg">{{ c.n }}</text>
        <text x="54" :y="72 + i * 38" font-size="9" class="fill-fg-muted">{{ c.k }} · {{ c.hp }}</text>
        <rect x="112" :y="53 + i * 38" width="36" height="18" rx="5" :class="i === 0 ? 'bs-button' : 'fill-accent-bg'" />
        <text x="130" :y="65.5 + i * 38" text-anchor="middle" font-size="9" font-weight="700" class="fill-on-accent">+</text>
      </g>
      <rect x="176" y="16" width="130" height="148" rx="8" :fill="`url(#${gridId})`" class="stroke-line-strong" />
      <g class="bs-token1">
        <circle cx="226" cy="76" r="15" stroke-width="4" class="fill-raised stroke-accent" />
        <text x="226" y="80" text-anchor="middle" font-size="11" font-weight="700" class="fill-accent">R</text>
      </g>
      <g class="bs-token2">
        <circle cx="262" cy="112" r="15" stroke-width="4" class="fill-raised stroke-accent" />
        <text x="262" y="116" text-anchor="middle" font-size="11" font-weight="700" class="fill-accent">R2</text>
      </g>
      <g transform="translate(134 66)">
        <g class="cursor bs-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Tabuleiro: arrastar para andar, pinça/rodinha para zoom ── -->
    <g v-else-if="topic === 'board'" class="scene" style="--d: 8s">
      <g class="bd-world">
        <rect x="-320" y="-180" width="960" height="540" :fill="`url(#${gridId})`" />
        <path d="M60 40h80v60H60z" fill="none" stroke-width="2.5" class="stroke-info" />
        <circle cx="110" cy="70" r="9" class="fill-shard" />
        <circle cx="150" cy="110" r="9" class="fill-vitality" />
        <circle cx="230" cy="50" r="9" class="fill-fg-muted" />
        <circle cx="270" cy="130" r="9" class="fill-lumen" />
      </g>
      <g transform="translate(200 120)">
        <g class="cursor bd-hand">
          <circle r="16" class="fill-accent-bg/40" />
          <path
            d="M-2-6v-4a2 2 0 0 1 4 0v4m0-1a2 2 0 0 1 4 0v3m0-1a2 2 0 0 1 4 0v5a8 8 0 0 1-8 8h-2a8 8 0 0 1-6-3l-3-4a2 2 0 0 1 3-2l2 2v-9a2 2 0 0 1 4 0v4"
            stroke-width="1.6"
            class="fill-surface stroke-fg"
          />
        </g>
      </g>
      <g class="cursor bd-pinch">
        <circle cx="150" cy="100" r="9" class="bd-finger0 fill-accent-bg/70 stroke-accent" />
        <circle cx="170" cy="80" r="9" class="bd-finger1 fill-accent-bg/70 stroke-accent" />
      </g>
      <g class="cursor bd-label0">
        <rect x="95" y="8" width="130" height="22" rx="11" class="fill-surface stroke-line-strong" />
        <text x="160" y="23" text-anchor="middle" font-weight="700" class="fill-fg">Arraste para andar</text>
      </g>
      <g class="cursor bd-label1">
        <rect x="80" y="8" width="160" height="22" rx="11" class="fill-surface stroke-line-strong" />
        <text x="160" y="23" text-anchor="middle" font-weight="700" class="fill-fg">Pinça ou rodinha: zoom</text>
      </g>
    </g>

    <!-- ── Peças: escolher o personagem e arrastar ── -->
    <g v-else-if="topic === 'pieces'" class="scene" style="--d: 7s">
      <rect x="0" y="0" width="320" height="180" :fill="`url(#${gridId})`" />
      <rect x="160" y="100" width="20" height="20" stroke-width="1.5" stroke-dasharray="3 2" class="pc-target fill-accent-soft stroke-accent" />
      <rect x="216" y="12" width="96" height="156" rx="8" class="fill-surface stroke-line-strong" />
      <text x="228" y="31" font-weight="700" class="fill-fg">Peças</text>
      <rect x="224" y="40" width="80" height="24" rx="6" class="pc-row fill-raised" />
      <circle cx="237" cy="52" r="7" class="fill-shard" />
      <text x="250" y="56" class="fill-fg">Iris</text>
      <rect x="224" y="70" width="80" height="24" rx="6" class="fill-raised" />
      <circle cx="237" cy="82" r="7" class="fill-ashen" />
      <text x="250" y="86" class="fill-fg">Doran</text>
      <g transform="translate(170 110)">
        <g class="pc-token">
          <circle r="9" stroke-width="2" class="fill-shard stroke-surface" />
          <text y="3.5" text-anchor="middle" font-size="9" font-weight="700" class="fill-white">I</text>
        </g>
      </g>
      <g class="pc-card">
        <rect x="128" y="126" width="84" height="34" rx="6" class="fill-surface stroke-line-strong" />
        <text x="136" y="140" font-size="10" font-weight="700" class="fill-fg">Iris</text>
        <rect x="136" y="147" width="68" height="5" rx="2.5" class="fill-raised" />
        <rect x="136" y="147" width="52" height="5" rx="2.5" class="fill-vitality" />
      </g>
      <g transform="translate(170 110)">
        <g class="cursor pc-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Combate: dano tira primeiro o escudo, depois a Vida; um efeito aparece na peça ── -->
    <g v-else-if="topic === 'combat'" class="scene" style="--d: 7s">
      <rect x="0" y="0" width="320" height="180" :fill="`url(#${gridId})`" />
      <!-- A peça no mapa fica limpa; a Vida, o escudo e o efeito aparecem no retrato do canto (HUD de Vida) -->
      <g transform="translate(100 96)">
        <circle r="16" stroke-width="3" class="fill-surface stroke-danger" />
        <text y="4" text-anchor="middle" font-size="12" font-weight="700" class="fill-danger">L</text>
      </g>
      <circle cx="26" cy="28" r="10" stroke-width="2" class="fill-surface stroke-danger" />
      <text x="26" y="32" text-anchor="middle" font-size="10" font-weight="700" class="fill-danger">L</text>
      <text x="42" y="25" font-size="10" font-weight="700" class="fill-fg">Lobo</text>
      <circle cx="74" cy="21.5" r="4" stroke-width="1.5" class="cb-dot fill-danger stroke-surface" />
      <rect x="42" y="30" width="44" height="5" rx="2.5" class="fill-raised" />
      <rect x="42" y="30" width="31" height="5" rx="2.5" class="cb-hp from-left fill-success" />
      <rect x="73" y="30" width="13" height="5" rx="2.5" class="cb-shield from-left fill-shield" />

      <rect x="176" y="24" width="136" height="132" rx="8" class="fill-surface stroke-line-strong" />
      <text x="188" y="43" font-weight="700" class="fill-fg">Lobo</text>
      <rect x="188" y="54" width="30" height="20" rx="4" class="fill-raised stroke-line" />
      <text x="203" y="68" text-anchor="middle" font-size="10" font-weight="700" class="fill-fg">5</text>
      <g class="cb-press">
        <rect x="224" y="54" width="38" height="20" rx="4" class="fill-danger" />
        <text x="243" y="68" text-anchor="middle" font-size="10" font-weight="700" class="fill-on-danger">Dano</text>
      </g>
      <rect x="266" y="54" width="38" height="20" rx="4" class="fill-raised" />
      <text x="285" y="68" text-anchor="middle" font-size="10" font-weight="700" class="fill-fg">Curar</text>
      <text x="188" y="97" font-size="10" font-weight="700" class="fill-fg">Efeitos</text>
      <text x="300" y="97" text-anchor="end" font-size="10" font-weight="700" class="cb-press-2 fill-accent">+ Efeito</text>
      <g class="cb-chip">
        <rect x="188" y="106" width="48" height="18" rx="9" class="fill-danger-soft stroke-danger" />
        <text x="212" y="119" text-anchor="middle" font-size="10" font-weight="700" class="fill-danger">Cego</text>
      </g>
      <g class="cursor cb-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
    </g>

    <!-- ── Desenhar: traço, círculo e borracha ── -->
    <g v-else-if="topic === 'drawing'" class="scene" style="--d: 7s">
      <rect x="0" y="0" width="320" height="180" :fill="`url(#${gridId})`" />
      <path d="M50 130L100 60L150 120L200 55" pathLength="1" fill="none" stroke-width="4" class="dr-line stroke-danger" />
      <circle cx="250" cy="110" r="30" pathLength="1" fill="none" stroke-width="3" class="dr-circle stroke-info" />
      <g class="cursor dr-pen">
        <path d="M0 0l3-9L15-21l6 6L9-3z" stroke-width="1.5" class="fill-surface stroke-fg" />
      </g>
      <g class="cursor dr-eraser">
        <rect x="-12" y="-8" width="24" height="16" rx="3" stroke-width="1.5" transform="rotate(-30)" class="fill-danger-soft stroke-fg" />
      </g>
      <g v-for="(name, i) in ['Desenhar', 'Borracha']" :key="name" class="cursor" :class="`dr-label${i}`">
        <rect x="120" y="150" width="80" height="22" rx="11" class="fill-accent-bg" />
        <text x="160" y="165" text-anchor="middle" font-weight="700" class="fill-on-accent">{{ name }}</text>
      </g>
    </g>

    <!--
      ── Batalha: os retratos da Vida (canto do mapa) seguem a ordem da fila; a vez (contorno dourado
      e a espada na pedra ao lado) desce por eles e, depois do último, vira a rodada (canto direito) ──
    -->
    <g v-else-if="topic === 'battle'" class="scene" style="--d: 8s">
      <rect x="0" y="0" width="320" height="180" :fill="`url(#${gridId})`" />
      <g v-for="(row, i) in BATTLE_ROWS" :key="row.name">
        <circle cx="26" :cy="28 + i * 28" r="10" stroke-width="2" :class="['fill-surface', row.stroke]" />
        <text x="26" :y="32 + i * 28" text-anchor="middle" font-size="10" font-weight="700" :class="row.fill">{{ row.name[0] }}</text>
        <text x="42" :y="25 + i * 28" font-size="10" font-weight="700" class="fill-fg">{{ row.name }}</text>
        <rect x="42" :y="30 + i * 28" width="44" height="5" rx="2.5" class="fill-raised" />
        <rect x="42" :y="30 + i * 28" :width="row.hp" height="5" rx="2.5" class="fill-success" />
      </g>
      <g class="bt-turn">
        <rect x="11" y="14" width="86" height="28" rx="6" fill="none" stroke-width="1.5" class="stroke-master" />
        <g class="bt-press" style="transform-origin: 112px 28px">
          <circle cx="112" cy="28" r="10" class="fill-accent-bg" />
          <path
            transform="translate(105.4 21.4) scale(0.55)"
            d="M12 1.5v5.5M8 7h8M11 7v8M13 7v8M4 21c.5-3.2 2.4-6 4.5-6h7c2.1 0 4 2.8 4.5 6z"
            fill="none"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="stroke-on-accent"
          />
        </g>
      </g>
      <rect x="222" y="12" width="88" height="24" rx="8" class="fill-surface stroke-line-strong" />
      <text x="266" y="28" text-anchor="middle" font-size="11" font-weight="700" class="bt-round1 fill-fg">Rodada 1</text>
      <text x="266" y="28" text-anchor="middle" font-size="11" font-weight="700" class="bt-round2 fill-fg">Rodada 2</text>
      <!-- As peças no mapa ficam limpas -->
      <g v-for="(row, i) in BATTLE_ROWS" :key="`map-${row.name}`" :transform="`translate(${[170, 240, 210][i]} ${[118, 96, 150][i]})`">
        <circle r="14" stroke-width="3" :class="['fill-surface', row.stroke]" />
        <text y="4" text-anchor="middle" font-size="11" font-weight="700" :class="row.fill">{{ row.name[0] }}</text>
      </g>
    </g>

    <!-- ── Régua: arrasta de uma peça até outra e mostra casas e metros ── -->
    <g v-else-if="topic === 'ruler'" class="scene" style="--d: 6s">
      <rect x="0" y="0" width="320" height="180" :fill="`url(#${gridId})`" />
      <circle cx="70" cy="120" r="16" stroke-width="3" class="fill-surface stroke-lumen" />
      <text x="70" y="124" text-anchor="middle" font-size="12" font-weight="700" class="fill-lumen">I</text>
      <circle cx="250" cy="60" r="16" stroke-width="3" class="fill-surface stroke-danger" />
      <text x="250" y="64" text-anchor="middle" font-size="12" font-weight="700" class="fill-danger">L</text>
      <path d="M70 120L250 60" pathLength="1" fill="none" stroke-width="3" stroke-linecap="round" class="rl-line stroke-accent" />
      <g class="rl-label">
        <rect x="196" y="16" width="108" height="22" rx="5" class="fill-surface stroke-line-strong" />
        <text x="250" y="31" text-anchor="middle" font-size="11" font-weight="700" class="fill-fg">6 casas · 9 m</text>
      </g>
      <g class="cursor rl-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
    </g>

    <!-- ── Mapa: a imagem é arrastada, cresce e a grade some ── -->
    <g v-else-if="topic === 'map'" class="scene" style="--d: 8s">
      <g class="mp-map">
        <rect x="60" y="30" width="200" height="120" rx="4" stroke-width="1.5" class="fill-raised stroke-line-strong" />
        <path d="M60 112c40-10 70 14 110 2s60-24 90-14" fill="none" stroke-width="6" class="stroke-info" opacity="0.55" />
        <path d="M80 45h55v42H80z" stroke-width="2" class="fill-accent-soft stroke-accent" />
        <path d="M150 50h40v30h-40z" stroke-width="2" class="fill-accent-soft stroke-accent" />
        <path d="M135 66h15" stroke-width="3" class="stroke-accent" />
        <circle cx="225" cy="60" r="12" class="fill-success-soft stroke-success" stroke-width="2" />
        <circle cx="240" cy="78" r="9" class="fill-success-soft stroke-success" stroke-width="2" />
      </g>
      <rect x="0" y="0" width="320" height="180" :fill="`url(#${gridId})`" class="mp-grid" />
      <circle cx="108" cy="66" r="9" class="fill-shard" />
      <circle cx="170" cy="65" r="9" class="fill-danger" />
      <g transform="translate(160 90)">
        <g class="cursor mp-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
      <g v-for="(name, i) in ['Mapa', 'Grade']" :key="name" class="cursor" :class="`mp-label${i}`">
        <rect x="120" y="150" width="80" height="22" rx="11" class="fill-accent-bg" />
        <text x="160" y="165" text-anchor="middle" font-weight="700" class="fill-on-accent">{{ name }}</text>
      </g>
    </g>

    <!-- ── Ficha: Vida editável e perícia que rola ── -->
    <g v-else-if="topic === 'sheet'" class="scene" style="--d: 7s">
      <rect x="20" y="12" width="182" height="156" rx="8" class="fill-surface stroke-line-strong" />
      <text x="32" y="31" font-weight="700" class="fill-fg">Ficha · Iris</text>
      <text x="32" y="50" font-size="10" class="fill-fg-muted">Vida</text>
      <text x="150" y="50" font-size="10" text-anchor="end" class="sh-hp-old fill-fg">20 / 20</text>
      <text x="150" y="50" font-size="10" text-anchor="end" class="sh-hp-new fill-fg">17 / 20</text>
      <rect x="32" y="56" width="118" height="9" rx="4.5" class="fill-raised" />
      <rect x="32" y="56" width="118" height="9" rx="4.5" class="sh-hp from-left fill-vitality" />
      <g class="sh-minus">
        <circle cx="174" cy="60" r="10" class="fill-raised stroke-line-strong" />
        <text x="174" y="64" text-anchor="middle" font-size="13" font-weight="700" class="fill-fg">−</text>
      </g>
      <text x="166" y="46" font-size="11" font-weight="700" class="cursor sh-float fill-danger">−3</text>
      <text x="32" y="92" font-size="10" class="fill-fg-muted">Perícias</text>
      <rect x="140" y="82" width="50" height="16" rx="8" class="fill-accent-soft" />
      <text x="165" y="94" text-anchor="middle" font-size="10" font-weight="700" class="fill-accent">1d20</text>
      <rect x="28" y="102" width="166" height="24" rx="6" class="sh-row fill-raised" />
      <text x="38" y="118" class="fill-fg">Luta</text>
      <text x="184" y="118" text-anchor="end" font-weight="700" class="fill-fg">12</text>
      <rect x="28" y="130" width="166" height="24" rx="6" class="fill-raised" />
      <text x="38" y="146" class="fill-fg">Furtividade</text>
      <text x="184" y="146" text-anchor="end" font-weight="700" class="fill-fg">9</text>
      <g class="sh-bubble">
        <rect x="212" y="66" width="98" height="62" rx="8" class="fill-surface stroke-line-strong" />
        <text x="220" y="82" font-size="9" class="fill-fg-muted">Iris · Luta 12</text>
        <rect x="220" y="89" width="26" height="22" rx="5" class="fill-raised stroke-line-strong" />
        <text x="233" y="104" text-anchor="middle" font-weight="700" class="fill-fg">16</text>
        <rect x="252" y="89" width="50" height="22" rx="5" class="fill-info-soft" />
        <text x="277" y="104" text-anchor="middle" font-size="10" font-weight="700" class="fill-info">Bom</text>
        <text x="220" y="122" font-size="8" class="fill-fg-muted">Normal 9+ · Bom 15+</text>
      </g>
      <g transform="translate(100 114)">
        <g class="cursor sh-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Habilidades: Usar gasta Centelha; rolagem pronta ── -->
    <g v-else-if="topic === 'skills'" class="scene" style="--d: 7s">
      <rect x="14" y="12" width="182" height="156" rx="8" class="fill-surface stroke-line-strong" />
      <text x="26" y="31" font-size="10" class="fill-fg-muted">Centelha</text>
      <text x="184" y="31" font-size="10" text-anchor="end" class="sk-old fill-fg">8 / 8</text>
      <text x="184" y="31" font-size="10" text-anchor="end" class="sk-new fill-fg">6 / 8</text>
      <rect x="26" y="37" width="158" height="9" rx="4.5" class="fill-raised" />
      <rect x="26" y="37" width="158" height="9" rx="4.5" class="sk-spark from-left fill-spark" />
      <rect x="24" y="58" width="162" height="98" rx="8" class="fill-raised" />
      <text x="34" y="76" font-weight="700" class="fill-fg">Expulsão</text>
      <rect x="132" y="66" width="44" height="15" rx="7.5" class="fill-spark/20" />
      <text x="154" y="77" text-anchor="middle" font-size="9" font-weight="700" class="fill-spark">custo 2</text>
      <rect x="34" y="88" width="140" height="5" rx="2.5" class="fill-fg-faint/50" />
      <rect x="34" y="98" width="120" height="5" rx="2.5" class="fill-fg-faint/50" />
      <rect x="34" y="108" width="132" height="5" rx="2.5" class="fill-fg-faint/50" />
      <g class="sk-use">
        <rect x="128" y="126" width="48" height="20" rx="10" class="fill-accent-bg" />
        <text x="152" y="140" text-anchor="middle" font-size="10" font-weight="700" class="fill-on-accent">Usar</text>
      </g>
      <g class="sk-bubble">
        <rect x="204" y="40" width="108" height="44" rx="8" class="fill-surface stroke-line-strong" />
        <text x="212" y="58" font-size="10" font-weight="700" class="fill-fg">Iris usou Expulsão</text>
        <text x="212" y="73" font-size="9" class="fill-spark">−2 Centelha</text>
      </g>
      <g class="sk-macro">
        <rect x="204" y="106" width="108" height="26" rx="13" stroke-width="1.5" class="fill-surface stroke-accent" />
        <text x="258" y="123" text-anchor="middle" font-size="10" font-weight="700" class="fill-fg">Espada · 1d20+3</text>
      </g>
      <g class="sk-result">
        <rect x="238" y="138" width="40" height="28" rx="7" class="fill-accent-bg" />
        <text x="258" y="157" text-anchor="middle" font-size="15" font-weight="700" class="fill-on-accent">18</text>
      </g>
      <g transform="translate(152 136)">
        <g class="cursor sk-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Chat e dados ── -->
    <g v-else-if="topic === 'chat'" class="scene" style="--d: 7s">
      <rect x="60" y="8" width="200" height="164" rx="8" class="fill-surface stroke-line-strong" />
      <text x="72" y="26" font-weight="700" class="fill-fg">Chat</text>
      <g class="ct-m0">
        <rect x="70" y="34" width="112" height="22" rx="8" class="fill-raised" />
        <text x="78" y="49" font-size="10" class="fill-fg">Abram a porta?</text>
      </g>
      <g class="ct-m1">
        <rect x="146" y="60" width="104" height="22" rx="8" class="fill-accent-soft" />
        <text x="154" y="75" font-size="10" class="fill-fg">Eu vou primeiro!</text>
      </g>
      <g transform="translate(160 108)">
        <g class="cursor ct-die">
          <path d="M0-16l14 8v16L0 16l-14-8V-8z" stroke-width="2" class="fill-accent-soft stroke-accent" />
          <text y="4" text-anchor="middle" font-size="10" font-weight="700" class="fill-accent">20</text>
        </g>
      </g>
      <g class="ct-m2">
        <rect x="146" y="88" width="104" height="44" rx="8" class="fill-accent-soft" />
        <text x="154" y="102" font-size="9" class="fill-fg-muted">Você · 1d20</text>
        <rect x="154" y="107" width="22" height="20" rx="5" stroke-width="1.5" class="fill-surface stroke-success" />
        <text x="165" y="121" text-anchor="middle" font-weight="700" class="fill-success">20</text>
        <text x="184" y="121" font-size="10" font-weight="700" class="fill-success">Crítico!</text>
      </g>
      <g v-for="(die, i) in ['d4', 'd6', 'd8', 'd20']" :key="die" :class="{ 'ct-tap': die === 'd20' }">
        <rect :x="72 + i * 34" y="146" width="30" height="18" rx="5" class="fill-raised stroke-line-strong" />
        <text :x="87 + i * 34" y="159" text-anchor="middle" font-size="9" font-weight="700" class="fill-fg">{{ die }}</text>
      </g>
      <rect x="210" y="146" width="42" height="18" rx="5" class="fill-raised" />
      <text x="231" y="159" text-anchor="middle" font-size="9" class="fill-fg-muted">2d6+3</text>
      <g transform="translate(189 157)">
        <g class="cursor ct-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Inventário: escreve e salva sozinho ── -->
    <g v-else-if="topic === 'inventory'" class="scene" style="--d: 6s">
      <rect x="70" y="12" width="180" height="156" rx="8" class="fill-surface stroke-line-strong" />
      <text x="82" y="31" font-weight="700" class="fill-fg">Inventário · Iris</text>
      <g v-for="(item, i) in INVENTORY" :key="item">
        <line x1="82" :x2="238" :y1="62 + i * 24" :y2="62 + i * 24" class="stroke-line" />
        <text x="84" :y="57 + i * 24" class="fill-fg">{{ item }}</text>
        <rect x="82" :y="44 + i * 24" width="158" height="17" class="from-right fill-surface" :class="`iv-hide${i}`" />
      </g>
      <g class="iv-saved">
        <rect x="186" y="142" width="56" height="18" rx="9" class="fill-success-soft" />
        <text x="214" y="155" text-anchor="middle" font-size="10" font-weight="700" class="fill-success">Salvo ✓</text>
      </g>
    </g>

    <!-- ── Jogadores: quem está online ── -->
    <g v-else-if="topic === 'players'" class="scene" style="--d: 6s">
      <rect x="50" y="10" width="220" height="160" rx="8" class="fill-surface stroke-line-strong" />
      <text x="62" y="29" font-weight="700" class="fill-fg">Jogadores</text>
      <g v-for="(p, i) in PLAYERS" :key="p.name" :class="{ 'pl-new': i === 3 }">
        <rect x="58" :y="38 + i * 32" width="204" height="28" rx="6" class="fill-raised" />
        <circle cx="74" :cy="52 + i * 32" r="9" :class="p.fill" />
        <text x="90" :y="56 + i * 32" class="fill-fg">{{ p.name }}</text>
        <g v-if="p.master">
          <rect x="196" :y="44 + i * 32" width="42" height="16" rx="8" class="fill-accent-soft" />
          <text x="217" :y="55.5 + i * 32" text-anchor="middle" font-size="9" font-weight="700" class="fill-accent">Mestre</text>
        </g>
        <circle v-if="p.online" cx="81" :cy="59 + i * 32" r="6" class="pl-ping fill-success" />
        <circle cx="81" :cy="59 + i * 32" r="3.5" stroke-width="1.5" class="stroke-raised" :class="p.online ? 'fill-success' : 'fill-fg-faint'" />
      </g>
    </g>

    <!-- ── Cenas e névoa: o Mestre revela uma área ── -->
    <g v-else-if="topic === 'scenes'" class="scene" style="--d: 6s">
      <rect x="40" y="14" width="240" height="152" rx="8" class="fill-success-soft stroke-line-strong" />
      <rect x="70" y="40" width="70" height="46" rx="3" class="fill-accent-soft" />
      <rect x="170" y="90" width="80" height="50" rx="3" class="fill-accent-soft" />
      <path d="M40 120 C 90 110, 140 140, 280 118" fill="none" stroke-width="10" class="stroke-info/60" />
      <circle cx="105" cy="63" r="10" class="fill-surface stroke-shard" stroke-width="3" />
      <circle cx="210" cy="115" r="10" class="fill-surface stroke-danger" stroke-width="3" />
      <!-- névoa: cobre tudo; depois abre um buraco onde o cursor arrastou -->
      <mask :id="fogMaskId">
        <rect x="40" y="14" width="240" height="152" fill="white" />
        <rect x="60" y="30" width="100" height="70" fill="black" class="sc-hole" />
      </mask>
      <rect x="40" y="14" width="240" height="152" rx="8" fill="#16181d" :mask="`url(#${fogMaskId})`" class="sc-fog" />
      <rect x="60" y="30" width="100" height="70" fill="none" stroke-width="2" stroke-dasharray="6 4" class="sc-drag stroke-accent" />
      <g class="sc-badge">
        <rect x="186" y="22" width="84" height="18" rx="9" class="fill-surface" />
        <text x="228" y="35" text-anchor="middle" font-size="10" font-weight="700" class="fill-fg">Nova cena!</text>
      </g>
      <g transform="translate(60 30)">
        <g class="cursor sc-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Paredes: a peça enxerga em volta; a parede arrastada corta a visão e esconde o lobo ── -->
    <g v-else-if="topic === 'walls'" class="scene" style="--d: 7s">
      <rect x="0" y="0" width="320" height="180" :fill="`url(#${gridId})`" />
      <circle cx="205" cy="95" r="11" stroke-width="3" class="fill-surface stroke-danger" />
      <text x="205" y="99" text-anchor="middle" font-size="11" font-weight="700" class="fill-danger">L</text>
      <!-- névoa com o buraco da visão da peça -->
      <mask :id="wallMaskId">
        <rect x="0" y="0" width="320" height="180" fill="white" />
        <circle cx="100" cy="95" r="115" fill="black" />
      </mask>
      <rect x="0" y="0" width="320" height="180" fill="#16181d" :mask="`url(#${wallMaskId})`" class="sc-fog" />
      <!-- sombra atrás da parede (o que a peça deixa de ver) -->
      <path d="M160 45L320 -88L320 278L160 145Z" fill="#16181d" class="wl-shadow" />
      <path d="M160 45V145" pathLength="1" stroke-width="6" stroke-linecap="round" class="wl-wall stroke-accent" />
      <circle cx="100" cy="95" r="13" stroke-width="3" class="fill-surface stroke-lumen" />
      <text x="100" y="99" text-anchor="middle" font-size="12" font-weight="700" class="fill-lumen">I</text>
      <g class="sc-badge">
        <rect x="14" y="14" width="118" height="20" rx="10" class="fill-info-soft stroke-info" />
        <text x="73" y="28" text-anchor="middle" font-size="10" font-weight="700" class="fill-info">Ver como jogador</text>
      </g>
      <g class="cursor wl-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
    </g>

    <!-- ── Campanha: o Mestre revela um conteúdo ── -->
    <g v-else-if="topic === 'campaign'" class="scene" style="--d: 6s">
      <rect x="50" y="10" width="220" height="160" rx="8" class="fill-surface stroke-line-strong" />
      <text x="62" y="29" font-weight="700" class="fill-fg">Campanha</text>
      <rect x="58" y="38" width="204" height="96" rx="6" class="fill-raised" />
      <rect x="66" y="46" width="64" height="48" rx="4" class="fill-accent-soft" />
      <path d="M70 88l14-16 10 10 8-6 24 12z" class="fill-accent" />
      <text x="138" y="58" font-weight="700" class="fill-fg">Carta do Duque</text>
      <rect x="138" y="66" width="110" height="5" rx="2.5" class="fill-fg-faint" />
      <rect x="138" y="76" width="90" height="5" rx="2.5" class="fill-fg-faint" />
      <g class="cp-hidden">
        <rect x="186" y="104" width="68" height="18" rx="9" class="fill-line" />
        <text x="220" y="117" text-anchor="middle" font-size="10" font-weight="700" class="fill-fg-muted">Escondido</text>
      </g>
      <g class="cp-shown">
        <rect x="186" y="104" width="68" height="18" rx="9" class="fill-success-soft" />
        <text x="220" y="117" text-anchor="middle" font-size="10" font-weight="700" class="fill-success">Todos</text>
      </g>
      <g class="cp-reveal">
        <rect x="66" y="104" width="96" height="20" rx="10" class="fill-accent-bg" />
        <text x="114" y="118" text-anchor="middle" font-size="10" font-weight="700" class="fill-on-accent">Revelar a todos</text>
      </g>
      <g class="cp-toast">
        <rect x="70" y="142" width="180" height="22" rx="6" class="fill-fg" />
        <text x="160" y="157" text-anchor="middle" font-size="10" font-weight="700" class="fill-surface">O Mestre revelou: Carta do Duque</text>
      </g>
      <g transform="translate(130 118)">
        <g class="cursor cp-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Configurar a mesa ── -->
    <g v-else-if="topic === 'table-settings'" class="scene" style="--d: 6s">
      <rect x="50" y="10" width="220" height="160" rx="8" class="fill-surface stroke-line-strong" />
      <text x="62" y="29" font-weight="700" class="fill-fg">Mesa</text>
      <text x="64" y="46" font-size="10" class="fill-fg-muted">Nome da mesa</text>
      <rect x="64" y="51" width="192" height="22" rx="5" class="fill-surface stroke-line-strong" />
      <text x="72" y="66" class="fill-fg">A Queda de Vael</text>
      <rect x="70" y="53" width="180" height="18" class="ts-type from-right fill-surface" />
      <text x="64" y="90" font-size="10" class="fill-fg-muted">Sistema de RPG</text>
      <rect x="64" y="95" width="192" height="22" rx="5" class="fill-surface stroke-line-strong" />
      <text x="72" y="110" class="fill-fg">RPG Maker</text>
      <path d="M242 103l4 4 4-4" fill="none" stroke-width="1.6" class="stroke-fg-muted" />
      <g class="ts-save">
        <rect x="196" y="138" width="60" height="20" rx="10" class="fill-accent-bg" />
        <text x="226" y="152" text-anchor="middle" font-size="10" font-weight="700" class="fill-on-accent">Salvar</text>
      </g>
      <g class="cursor ts-menu">
        <rect x="64" y="119" width="192" height="44" rx="5" class="fill-surface stroke-line-strong" />
        <rect x="66" y="121" width="188" height="19" rx="4" class="fill-accent-soft" />
        <text x="72" y="134" font-size="10" font-weight="700" class="fill-fg">RPG Maker ✓</text>
        <text x="72" y="155" font-size="10" class="fill-fg-muted">Horror na Cidade</text>
      </g>
      <g class="ts-check">
        <circle cx="258" cy="136" r="9" class="fill-success" />
        <path d="M254 136l3 3 5-5" fill="none" stroke-width="2" class="stroke-white" />
      </g>
      <g transform="translate(226 150)">
        <g class="cursor ts-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>

    <!-- ── Conta: trocar o tema ── -->
    <g v-else-if="topic === 'account'" class="scene" style="--d: 6s">
      <rect x="50" y="18" width="220" height="144" rx="8" stroke-width="1.5" class="ac-window stroke-line-strong" />
      <rect x="50" y="18" width="46" height="144" rx="8" class="fill-wood" />
      <rect x="60" y="34" width="26" height="5" rx="2.5" class="fill-wood-fg/70" />
      <rect x="60" y="48" width="26" height="5" rx="2.5" class="fill-wood-fg/70" />
      <rect x="60" y="62" width="26" height="5" rx="2.5" class="fill-wood-fg/70" />
      <rect x="108" y="34" width="90" height="9" rx="4.5" class="ac-ink" />
      <rect x="108" y="56" width="150" height="34" rx="6" class="ac-card" />
      <rect x="108" y="98" width="150" height="34" rx="6" class="ac-card" />
      <rect x="116" y="66" width="70" height="6" rx="3" class="ac-ink" />
      <rect x="116" y="108" width="54" height="6" rx="3" class="ac-ink" />
      <g class="ac-switch">
        <rect x="216" y="30" width="42" height="18" rx="9" class="fill-accent-bg" />
        <g class="ac-sun">
          <circle cx="227" cy="39" r="4" class="fill-on-accent" />
        </g>
        <path d="M249 34a5 5 0 0 0 0 10 6 6 0 1 1 0-10z" class="ac-moon fill-on-accent" />
      </g>
      <g transform="translate(237 42)">
        <g class="cursor ac-cursor"><path :d="CURSOR" class="fill-fg stroke-surface" /></g>
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type { TutorialTopicId } from '@/domain/tutorial'

/** `motion`: anima mesmo com "reduzir movimento" ligado (a pessoa tocou em "Ver animação"). */
defineProps<{ topic: TutorialTopicId; label: string; paused?: boolean; motion?: boolean }>()

/** Ids únicos por instância (o padrão da grade é referenciado por `url(#id)`). */
const gridId = `tut-grid-${useId().replace(/[^\w-]/g, '')}`
const fogMaskId = `${gridId}-fog`
const wallMaskId = `${gridId}-walls`

/** Seta do mouse com a ponta em (0, 0). */
const CURSOR = 'M0 0v14l3.6-3.4 2.6 6 2.3-1-2.6-5.8H11z'

const SYSTEM_CARDS = [
  { name: 'RPG Maker', badge: 'Oficial', rule: 'd20 · tabela', spine: 'fill-accent-bg', anim: '' },
  { name: 'Horror', badge: 'Meu sistema', rule: 'd100', spine: 'fill-soul', anim: 'sy-new' },
]

const CLASS_CARDS = [
  { name: 'Ashen', badge: 'Oficial', spark: 'CON + POD', ring: 'stroke-danger', anim: '' },
  { name: 'Caçador', badge: 'Minha classe', spark: 'DES + POD', ring: 'stroke-shard', anim: 'sy-new' },
]

const CHARACTER_BARS = [
  { width: 90, fill: 'fill-vitality' },
  { width: 60, fill: 'fill-spark' },
  { width: 38, fill: 'fill-ember' },
]
const INVENTORY = ['Lanterna', 'Corda (10 m)', 'Faca de prata', '3 Luminar']
/** Batalha: a fila nos retratos da Vida (o personagem na cor do dono; as criaturas em vermelho). */
const BATTLE_ROWS = [
  { name: 'Iris', stroke: 'stroke-lumen', fill: 'fill-lumen', hp: 36 },
  { name: 'Lobo', stroke: 'stroke-danger', fill: 'fill-danger', hp: 24 },
  { name: 'Corvo', stroke: 'stroke-danger', fill: 'fill-danger', hp: 40 },
]
const PLAYERS = [
  { name: 'Ana', fill: 'fill-accent-bg', master: true, online: true },
  { name: 'Bruna', fill: 'fill-shard', online: true },
  { name: 'Caio', fill: 'fill-ashen', online: false },
  { name: 'Davi', fill: 'fill-lumen', online: true },
]
</script>

<style scoped>
.tut * {
  transform-box: fill-box;
  transform-origin: center;
}
.tut .from-left {
  transform-origin: left center;
}
.tut .from-right {
  transform-origin: right center;
}
.tut .scene {
  animation: scene var(--d) infinite;
}
/* Cada elemento animado usa a duração da cena (`--d`) */
.tut .scene * {
  animation-duration: var(--d);
  animation-iteration-count: infinite;
  animation-timing-function: ease-in-out;
}
.paused,
.paused * {
  animation-play-state: paused !important;
}

@keyframes scene {
  0% { opacity: 0; }
  4%, 94% { opacity: 1; }
  100% { opacity: 0; }
}

/* Personagens */
.ch-photo { animation-name: ch-photo; }
@keyframes ch-photo { 0%, 5% { transform: scale(0); } 15%, 100% { transform: scale(1); } }
.ch-name { animation-name: ch-name; }
@keyframes ch-name { 0%, 12% { transform: scaleX(0); } 24%, 100% { transform: scaleX(1); } }
.ch-class { animation-name: ch-class; }
@keyframes ch-class { 0%, 20% { transform: scaleX(0); } 30%, 100% { transform: scaleX(1); } }
.ch-bar0 { animation-name: ch-bar0; }
.ch-bar1 { animation-name: ch-bar1; }
.ch-bar2 { animation-name: ch-bar2; }
@keyframes ch-bar0 { 0%, 30% { transform: scaleX(0); } 40%, 100% { transform: scaleX(1); } }
@keyframes ch-bar1 { 0%, 36% { transform: scaleX(0); } 46%, 100% { transform: scaleX(1); } }
@keyframes ch-bar2 { 0%, 42% { transform: scaleX(0); } 52%, 100% { transform: scaleX(1); } }
.ch-cursor { animation-name: ch-cursor; }
@keyframes ch-cursor {
  0%, 50% { transform: translate(50px, 30px); opacity: 0; }
  54% { transform: translate(50px, 30px); opacity: 1; }
  66% { transform: translate(0, 0); }
  70% { transform: translate(0, 0) scale(0.85); }
  74%, 88% { transform: translate(0, 0); opacity: 1; }
  94%, 100% { opacity: 0; }
}
.ch-press { animation-name: press-70; }
.ch-check { animation-name: ch-check; }
@keyframes ch-check { 0%, 72% { transform: scale(0); } 80% { transform: scale(1.15); } 86%, 100% { transform: scale(1); } }

/* Toque genérico (botão afunda) */
@keyframes press-70 { 0%, 68% { transform: scale(1); } 71% { transform: scale(0.9); } 75%, 100% { transform: scale(1); } }

/* Mesas */
.tb-player0, .tb-player1 { stroke: var(--c-success); }
.tb-player0 { animation-name: tb-player0; }
.tb-player1 { animation-name: tb-player1; }
@keyframes tb-player0 {
  0%, 34% { stroke: var(--c-line-strong); opacity: 0.45; }
  40%, 100% { stroke: var(--c-success); opacity: 1; }
}
@keyframes tb-player1 {
  0%, 72% { stroke: var(--c-line-strong); opacity: 0.45; }
  78%, 100% { stroke: var(--c-success); opacity: 1; }
}
.tb-ok0 { animation-name: tb-ok0; }
.tb-ok1 { animation-name: tb-ok1; }
@keyframes tb-ok0 { 0%, 36% { transform: scale(0); } 42%, 100% { transform: scale(1); } }
@keyframes tb-ok1 { 0%, 74% { transform: scale(0); } 80%, 100% { transform: scale(1); } }
.tb-link0, .tb-link1 { opacity: 0; }
.tb-link0 { animation-name: tb-link0; }
.tb-link1 { animation-name: tb-link1; }
@keyframes tb-link0 {
  0%, 8% { transform: translate(-108px, 0); opacity: 0; }
  12% { transform: translate(-108px, 0); opacity: 1; }
  34% { transform: translate(0, var(--dy)); opacity: 1; }
  38%, 100% { transform: translate(0, var(--dy)); opacity: 0; }
}
@keyframes tb-link1 {
  0%, 46% { transform: translate(-108px, 0); opacity: 0; }
  50% { transform: translate(-108px, 0); opacity: 1; }
  72% { transform: translate(0, var(--dy)); opacity: 1; }
  76%, 100% { transform: translate(0, var(--dy)); opacity: 0; }
}

/* Tabuleiro */
.bd-world {
  transform-box: view-box;
  transform-origin: 160px 90px;
  animation-name: bd-world;
}
@keyframes bd-world {
  0%, 8% { transform: translate(0, 0) scale(1); }
  36%, 46% { transform: translate(-60px, -30px) scale(1); }
  72%, 84% { transform: translate(-60px, -30px) scale(1.6); }
  96%, 100% { transform: translate(0, 0) scale(1); }
}
.bd-hand { animation-name: bd-hand; }
@keyframes bd-hand {
  0%, 4% { transform: translate(0, 0); opacity: 0; }
  8% { transform: translate(0, 0) scale(0.9); opacity: 1; }
  36% { transform: translate(-60px, -30px) scale(0.9); opacity: 1; }
  42%, 100% { transform: translate(-60px, -30px); opacity: 0; }
}
.bd-pinch { animation-name: bd-pinch; }
@keyframes bd-pinch { 0%, 46% { opacity: 0; } 50%, 74% { opacity: 1; } 80%, 100% { opacity: 0; } }
.bd-finger0 { animation-name: bd-finger0; }
.bd-finger1 { animation-name: bd-finger1; }
@keyframes bd-finger0 { 0%, 50% { transform: translate(0, 0); } 72%, 100% { transform: translate(-24px, 24px); } }
@keyframes bd-finger1 { 0%, 50% { transform: translate(0, 0); } 72%, 100% { transform: translate(24px, -24px); } }
.bd-label0 { animation-name: bd-label0; }
.bd-label1 { animation-name: bd-label1; }
@keyframes bd-label0 { 0%, 4% { opacity: 0; } 8%, 40% { opacity: 1; } 44%, 100% { opacity: 0; } }
@keyframes bd-label1 { 0%, 46% { opacity: 0; } 50%, 82% { opacity: 1; } 86%, 100% { opacity: 0; } }

/* Peças */
.pc-row { animation-name: pc-row; }
@keyframes pc-row { 0%, 10% { fill: var(--c-raised); } 13%, 20% { fill: var(--c-accent-soft); } 26%, 100% { fill: var(--c-raised); } }
.pc-token { animation-name: pc-token; }
@keyframes pc-token {
  0%, 16% { transform: translate(-60px, -20px) scale(0); }
  24% { transform: translate(-60px, -20px) scale(1.15); }
  28%, 45% { transform: translate(-60px, -20px) scale(1); }
  70%, 100% { transform: translate(0, 0) scale(1); }
}
.pc-target { opacity: 0; animation-name: pc-target; }
@keyframes pc-target { 0%, 44% { opacity: 0; } 50%, 68% { opacity: 1; } 74%, 100% { opacity: 0; } }
.pc-card { animation-name: pc-card; }
@keyframes pc-card { 0%, 72% { transform: scale(0); opacity: 0; } 80%, 100% { transform: scale(1); opacity: 1; } }
.pc-cursor { animation-name: pc-cursor; }
@keyframes pc-cursor {
  0% { transform: translate(95px, -58px); opacity: 0; }
  5%, 10% { transform: translate(95px, -58px); opacity: 1; }
  13% { transform: translate(95px, -58px) scale(0.85); }
  16% { transform: translate(95px, -58px); }
  36%, 45% { transform: translate(-60px, -20px); }
  70%, 80% { transform: translate(0, 0); opacity: 1; }
  88%, 100% { transform: translate(0, 0); opacity: 0; }
}

/* Combate */
.cb-shield { animation-name: cb-shield; }
@keyframes cb-shield { 0%, 24% { transform: scaleX(1); } 30%, 100% { transform: scaleX(0); } }
.cb-hp { animation-name: cb-hp; }
@keyframes cb-hp { 0%, 28% { transform: scaleX(1); } 36%, 100% { transform: scaleX(0.75); } }
.cb-press { animation-name: cb-press; }
@keyframes cb-press { 0%, 19% { transform: scale(1); } 22% { transform: scale(0.88); } 25%, 100% { transform: scale(1); } }
.cb-press-2 { animation-name: cb-press-2; }
@keyframes cb-press-2 { 0%, 52% { transform: scale(1); } 55% { transform: scale(0.88); } 58%, 100% { transform: scale(1); } }
.cb-chip { animation-name: cb-chip; }
@keyframes cb-chip { 0%, 58% { transform: scale(0); opacity: 0; } 64%, 100% { transform: scale(1); opacity: 1; } }
.cb-dot { animation-name: cb-dot; }
@keyframes cb-dot { 0%, 62% { transform: scale(0); } 68% { transform: scale(1.3); } 72%, 100% { transform: scale(1); } }
.cb-cursor { animation-name: cb-cursor; }
@keyframes cb-cursor {
  0% { transform: translate(250px, 150px); opacity: 0; }
  6% { transform: translate(250px, 150px); opacity: 1; }
  18% { transform: translate(240px, 62px); }
  21% { transform: translate(240px, 62px) scale(0.85); }
  24% { transform: translate(240px, 62px); }
  48% { transform: translate(278px, 90px); }
  55% { transform: translate(278px, 90px) scale(0.85); }
  58%, 80% { transform: translate(278px, 90px); opacity: 1; }
  88%, 100% { transform: translate(278px, 90px); opacity: 0; }
}

/* Desenhar */
.dr-line { stroke-dasharray: 1; animation-name: dr-line; }
@keyframes dr-line {
  0%, 8% { stroke-dashoffset: 1; opacity: 1; }
  35%, 66% { stroke-dashoffset: 0; opacity: 1; }
  80%, 100% { stroke-dashoffset: 0; opacity: 0; }
}
.bt-turn { animation-name: bt-turn; }
@keyframes bt-turn {
  0%, 22% { transform: translateY(0); }
  28%, 50% { transform: translateY(28px); }
  56%, 78% { transform: translateY(56px); }
  84%, 100% { transform: translateY(0); }
}
.bt-press { animation-name: bt-press; transform-origin: 160px 145px; }
@keyframes bt-press {
  0%, 18% { transform: scale(1); } 21% { transform: scale(0.9); } 24%, 46% { transform: scale(1); }
  49% { transform: scale(0.9); } 52%, 74% { transform: scale(1); } 77% { transform: scale(0.9); } 80%, 100% { transform: scale(1); }
}
.bt-round1 { animation-name: bt-round1; }
@keyframes bt-round1 { 0%, 80% { opacity: 1; } 84%, 100% { opacity: 0; } }
.bt-round2 { animation-name: bt-round2; }
@keyframes bt-round2 { 0%, 80% { opacity: 0; } 84%, 100% { opacity: 1; } }
.rl-line { stroke-dasharray: 1; animation-name: rl-line; }
@keyframes rl-line {
  0%, 12% { stroke-dashoffset: 1; opacity: 1; }
  50%, 75% { stroke-dashoffset: 0; opacity: 1; }
  85%, 100% { stroke-dashoffset: 0; opacity: 0; }
}
.rl-label { animation-name: rl-label; }
@keyframes rl-label { 0%, 45% { opacity: 0; } 52%, 75% { opacity: 1; } 85%, 100% { opacity: 0; } }
.rl-cursor { animation-name: rl-cursor; }
@keyframes rl-cursor {
  0% { transform: translate(70px, 120px); opacity: 0; }
  8%, 12% { transform: translate(70px, 120px); opacity: 1; }
  50%, 75% { transform: translate(250px, 60px); opacity: 1; }
  85%, 100% { transform: translate(250px, 60px); opacity: 0; }
}
.dr-circle { stroke-dasharray: 1; animation-name: dr-circle; }
@keyframes dr-circle { 0%, 40% { stroke-dashoffset: 1; } 58%, 100% { stroke-dashoffset: 0; } }
.dr-pen { animation-name: dr-pen; }
@keyframes dr-pen {
  0% { transform: translate(50px, 130px); opacity: 0; }
  6%, 8% { transform: translate(50px, 130px); opacity: 1; }
  17% { transform: translate(100px, 60px); }
  26% { transform: translate(150px, 120px); }
  35% { transform: translate(200px, 55px); }
  40% { transform: translate(280px, 110px); }
  44.5% { transform: translate(250px, 140px); }
  49% { transform: translate(220px, 110px); }
  53.5% { transform: translate(250px, 80px); }
  58% { transform: translate(280px, 110px); opacity: 1; }
  62%, 100% { transform: translate(280px, 110px); opacity: 0; }
}
.dr-eraser { animation-name: dr-eraser; }
@keyframes dr-eraser {
  0%, 62% { transform: translate(40px, 110px); opacity: 0; }
  66% { transform: translate(40px, 110px); opacity: 1; }
  80% { transform: translate(210px, 80px); opacity: 1; }
  86%, 100% { transform: translate(210px, 80px); opacity: 0; }
}
.mp-map { animation-name: mp-map; }
@keyframes mp-map {
  0%, 12% { transform: translate(-60px, 30px) scale(0.75); }
  42% { transform: translate(0, 0) scale(0.75); }
  55%, 100% { transform: translate(0, 0) scale(1); }
}
.mp-cursor { animation-name: mp-cursor; }
@keyframes mp-cursor {
  0%, 12% { transform: translate(-60px, 30px); opacity: 1; }
  42% { transform: translate(0, 0); opacity: 1; }
  48%, 100% { transform: translate(0, 0); opacity: 0; }
}
.mp-grid { animation-name: mp-grid; }
@keyframes mp-grid { 0%, 66% { opacity: 1; } 72%, 100% { opacity: 0; } }
.mp-label0 { animation-name: mp-label0; }
.mp-label1 { animation-name: mp-label1; }
@keyframes mp-label0 { 0%, 60% { opacity: 1; } 62%, 100% { opacity: 0; } }
@keyframes mp-label1 { 0%, 60% { opacity: 0; } 62%, 100% { opacity: 1; } }
.dr-label0 { animation-name: dr-label0; }
.dr-label1 { animation-name: dr-label1; }
@keyframes dr-label0 { 0%, 60% { opacity: 1; } 62%, 100% { opacity: 0; } }
@keyframes dr-label1 { 0%, 60% { opacity: 0; } 62%, 100% { opacity: 1; } }

/* Ficha */
.sh-hp { transform: scaleX(0.85); animation-name: sh-hp; }
@keyframes sh-hp { 0%, 12% { transform: scaleX(1); } 20%, 100% { transform: scaleX(0.85); } }
.sh-hp-old { opacity: 0; animation-name: sh-hp-old; }
.sh-hp-new { animation-name: sh-hp-new; }
@keyframes sh-hp-old { 0%, 13% { opacity: 1; } 15%, 100% { opacity: 0; } }
@keyframes sh-hp-new { 0%, 13% { opacity: 0; } 15%, 100% { opacity: 1; } }
.sh-minus { animation-name: sh-minus; }
@keyframes sh-minus { 0%, 10% { transform: scale(1); } 13% { transform: scale(0.85); } 16%, 100% { transform: scale(1); } }
.sh-float { animation-name: sh-float; }
@keyframes sh-float {
  0%, 13% { transform: translateY(0); opacity: 0; }
  16% { opacity: 1; }
  30%, 100% { transform: translateY(-12px); opacity: 0; }
}
.sh-row { animation-name: sh-row; }
@keyframes sh-row { 0%, 40% { fill: var(--c-raised); } 43%, 56% { fill: var(--c-accent-soft); } 62%, 100% { fill: var(--c-raised); } }
.sh-bubble { animation-name: sh-bubble; }
@keyframes sh-bubble { 0%, 48% { transform: translateX(16px); opacity: 0; } 56%, 100% { transform: translateX(0); opacity: 1; } }
.sh-cursor { animation-name: sh-cursor; }
@keyframes sh-cursor {
  0% { transform: translate(74px, -54px); opacity: 0; }
  5%, 10% { transform: translate(74px, -54px); opacity: 1; }
  13% { transform: translate(74px, -54px) scale(0.85); }
  16% { transform: translate(74px, -54px); }
  36%, 40% { transform: translate(0, 0); }
  43% { transform: translate(0, 0) scale(0.85); }
  46%, 60% { transform: translate(0, 0); opacity: 1; }
  68%, 100% { transform: translate(0, 0); opacity: 0; }
}

/* Habilidades */
.sk-spark { transform: scaleX(0.75); animation-name: sk-spark; }
@keyframes sk-spark { 0%, 28% { transform: scaleX(1); } 36%, 100% { transform: scaleX(0.75); } }
.sk-old { opacity: 0; animation-name: sk-old; }
.sk-new { animation-name: sk-new; }
@keyframes sk-old { 0%, 29% { opacity: 1; } 31%, 100% { opacity: 0; } }
@keyframes sk-new { 0%, 29% { opacity: 0; } 31%, 100% { opacity: 1; } }
.sk-use { animation-name: sk-use; }
@keyframes sk-use { 0%, 24% { transform: scale(1); } 27% { transform: scale(0.9); } 30%, 100% { transform: scale(1); } }
.sk-bubble { animation-name: sk-bubble; }
@keyframes sk-bubble { 0%, 32% { transform: translateX(16px); opacity: 0; } 40%, 100% { transform: translateX(0); opacity: 1; } }
.sk-macro { animation-name: sk-macro; }
@keyframes sk-macro { 0%, 58% { transform: scale(1); } 61% { transform: scale(0.92); } 64%, 100% { transform: scale(1); } }
.sk-result { animation-name: sk-result; }
@keyframes sk-result { 0%, 64% { transform: scale(0); } 70% { transform: scale(1.15); } 74%, 100% { transform: scale(1); } }
.sk-cursor { animation-name: sk-cursor; }
@keyframes sk-cursor {
  0% { transform: translate(30px, 30px); opacity: 0; }
  6% { opacity: 1; }
  22%, 24% { transform: translate(0, 0); }
  27% { transform: translate(0, 0) scale(0.85); }
  30%, 44% { transform: translate(0, 0); }
  56%, 58% { transform: translate(106px, -16px); }
  61% { transform: translate(106px, -16px) scale(0.85); }
  64%, 76% { transform: translate(106px, -16px); opacity: 1; }
  84%, 100% { transform: translate(106px, -16px); opacity: 0; }
}

/* Chat */
.ct-m0 { animation-name: ct-m0; }
.ct-m1 { animation-name: ct-m1; }
@keyframes ct-m0 { 0%, 5% { transform: translateY(10px); opacity: 0; } 12%, 100% { transform: translateY(0); opacity: 1; } }
@keyframes ct-m1 { 0%, 18% { transform: translateY(10px); opacity: 0; } 25%, 100% { transform: translateY(0); opacity: 1; } }
.ct-tap { animation-name: ct-tap; }
@keyframes ct-tap { 0%, 34% { transform: scale(1); } 37% { transform: scale(0.88); } 40%, 100% { transform: scale(1); } }
.ct-die { animation-name: ct-die; }
@keyframes ct-die {
  0%, 37% { transform: rotate(0) scale(0); opacity: 0; }
  40% { transform: rotate(0) scale(1); opacity: 1; }
  52% { transform: rotate(540deg) scale(1); opacity: 1; }
  56%, 100% { transform: rotate(540deg) scale(0.6); opacity: 0; }
}
.ct-m2 { animation-name: ct-m2; }
@keyframes ct-m2 { 0%, 53% { transform: scale(0.6); opacity: 0; } 60%, 100% { transform: scale(1); opacity: 1; } }
.ct-cursor { animation-name: ct-cursor; }
@keyframes ct-cursor {
  0%, 22% { transform: translate(40px, 10px); opacity: 0; }
  26% { opacity: 1; }
  33%, 34% { transform: translate(0, 0); }
  37% { transform: translate(0, 0) scale(0.85); }
  40%, 60% { transform: translate(0, 0); opacity: 1; }
  68%, 100% { transform: translate(0, 0); opacity: 0; }
}

/* Inventário (a tampa some da direita para a esquerda: o texto "aparece digitado") */
.iv-hide0, .iv-hide1, .iv-hide2, .iv-hide3 { transform: scaleX(0); }
.iv-hide0 { animation-name: iv-hide0; }
.iv-hide1 { animation-name: iv-hide1; }
.iv-hide2 { animation-name: iv-hide2; }
.iv-hide3 { animation-name: iv-hide3; }
@keyframes iv-hide0 { 0%, 5% { transform: scaleX(1); } 18%, 100% { transform: scaleX(0); } }
@keyframes iv-hide1 { 0%, 20% { transform: scaleX(1); } 33%, 100% { transform: scaleX(0); } }
@keyframes iv-hide2 { 0%, 35% { transform: scaleX(1); } 48%, 100% { transform: scaleX(0); } }
@keyframes iv-hide3 { 0%, 50% { transform: scaleX(1); } 63%, 100% { transform: scaleX(0); } }
.iv-saved { animation-name: iv-saved; }
@keyframes iv-saved { 0%, 70% { opacity: 0; transform: scale(0.8); } 76%, 100% { opacity: 1; transform: scale(1); } }

/* Jogadores */
.pl-ping {
  opacity: 0;
  animation: ping 1.6s ease-out infinite !important;
}
@keyframes ping { 0% { transform: scale(0.6); opacity: 0.6; } 100% { transform: scale(2); opacity: 0; } }
.pl-new { animation-name: pl-new; }
@keyframes pl-new { 0%, 36% { transform: translateX(-20px); opacity: 0; } 46%, 100% { transform: translateX(0); opacity: 1; } }

/* Sistemas */
.bs-button { fill: var(--c-accent-bg); animation-name: bs-button; }
@keyframes bs-button { 0%, 28%, 36%, 58%, 66%, 100% { fill: var(--c-accent-bg); } 30%, 34%, 60%, 64% { fill: var(--c-accent); } }
.bs-token1 { animation-name: bs-token1; }
@keyframes bs-token1 { 0%, 32% { transform: scale(0); } 38% { transform: scale(1.15); } 42%, 100% { transform: scale(1); } }
.bs-token2 { animation-name: bs-token2; }
@keyframes bs-token2 { 0%, 62% { transform: scale(0); } 68% { transform: scale(1.15); } 72%, 100% { transform: scale(1); } }
.bs-cursor { animation-name: bs-cursor; }
@keyframes bs-cursor {
  0% { transform: translate(60px, 70px); opacity: 0; }
  10% { opacity: 1; }
  26%, 100% { transform: translate(0, 0); opacity: 1; }
}
.wd-table0, .wd-table1 { opacity: 0; }
.wd-table0 { animation-name: wd-table0; }
.wd-table1 { animation-name: wd-table1; }
@keyframes wd-table0 { 0%, 18% { opacity: 0; transform: translateX(16px); } 28%, 100% { opacity: 1; transform: translateX(0); } }
@keyframes wd-table1 { 0%, 50% { opacity: 0; transform: translateX(16px); } 60%, 100% { opacity: 1; transform: translateX(0); } }
.sy-new { animation-name: sy-new; }
@keyframes sy-new { 0%, 12% { opacity: 0; transform: translateY(12px); } 24%, 100% { opacity: 1; transform: translateY(0); } }
.sy-chip { animation-name: sy-chip; }
@keyframes sy-chip { 0%, 32% { transform: scale(0); } 38% { transform: scale(1.15); } 42%, 100% { transform: scale(1); } }
.sy-track { fill: var(--c-success); animation-name: sy-track; }
@keyframes sy-track { 0%, 62% { fill: var(--c-line-strong); } 66%, 100% { fill: var(--c-success); } }
.sy-knob { transform: translateX(18px); animation-name: sy-knob; }
@keyframes sy-knob { 0%, 62% { transform: translateX(0); } 66%, 100% { transform: translateX(18px); } }
.sy-cursor { animation-name: sy-cursor; }
@keyframes sy-cursor {
  0%, 40% { transform: translate(-120px, -30px); opacity: 0; }
  46% { transform: translate(-120px, -30px); opacity: 1; }
  58% { transform: translate(0, 0); }
  62% { transform: translate(0, 0) scale(0.85); }
  65%, 84% { transform: translate(0, 0); opacity: 1; }
  92%, 100% { transform: translate(0, 0); opacity: 0; }
}

/* Configurar a mesa */
.ts-type { transform: scaleX(0); animation-name: ts-type; }
@keyframes ts-type { 0%, 6% { transform: scaleX(1); } 30%, 100% { transform: scaleX(0); } }
.ts-menu { opacity: 0; transform-origin: top center; animation-name: ts-menu; }
@keyframes ts-menu {
  0%, 36% { opacity: 0; transform: scaleY(0.6); }
  42%, 58% { opacity: 1; transform: scaleY(1); }
  62%, 100% { opacity: 0; transform: scaleY(1); }
}
.sc-fog { animation-name: sc-fog; }
@keyframes sc-fog { 0%, 8% { opacity: 0; } 14%, 100% { opacity: 0.92; } }
.sc-hole { animation-name: sc-hole; transform-origin: 60px 30px; transform-box: view-box; }
@keyframes sc-hole { 0%, 60% { transform: scale(0); } 66%, 100% { transform: scale(1); } }
.sc-drag { animation-name: sc-drag; transform-origin: 60px 30px; }
@keyframes sc-drag { 0%, 20% { opacity: 0; transform: scale(0); } 30% { opacity: 1; transform: scale(0.1); } 60% { opacity: 1; transform: scale(1); } 66%, 100% { opacity: 0; transform: scale(1); } }
.sc-cursor { animation-name: sc-cursor; }
@keyframes sc-cursor { 0%, 20% { transform: translate(0, 0); opacity: 0; } 24% { opacity: 1; } 60% { transform: translate(100px, 70px); opacity: 1; } 70%, 100% { transform: translate(100px, 70px); opacity: 0; } }
.sc-badge { animation-name: sc-badge; }
/* Paredes */
.wl-wall { stroke-dasharray: 1; animation-name: wl-wall; }
@keyframes wl-wall { 0%, 16% { stroke-dashoffset: 1; } 46%, 100% { stroke-dashoffset: 0; } }
.wl-shadow { animation-name: wl-shadow; }
@keyframes wl-shadow { 0%, 48% { opacity: 0; } 58%, 100% { opacity: 0.92; } }
.wl-cursor { animation-name: wl-cursor; }
@keyframes wl-cursor {
  0%, 12% { transform: translate(160px, 45px); opacity: 0; }
  16% { transform: translate(160px, 45px); opacity: 1; }
  46% { transform: translate(160px, 145px); opacity: 1; }
  54%, 100% { transform: translate(160px, 145px); opacity: 0; }
}
@keyframes sc-badge { 0%, 74% { opacity: 0; transform: translateY(-6px); } 80%, 100% { opacity: 1; transform: translateY(0); } }
.cp-reveal { animation-name: press-70; transform-origin: 114px 114px; }
.cp-hidden { animation-name: cp-hidden; }
@keyframes cp-hidden { 0%, 72% { opacity: 1; } 76%, 100% { opacity: 0; } }
.cp-shown { animation-name: cp-shown; transform-origin: 220px 113px; }
@keyframes cp-shown { 0%, 72% { opacity: 0; transform: scale(0.8); } 78%, 100% { opacity: 1; transform: scale(1); } }
.cp-toast { animation-name: cp-toast; }
@keyframes cp-toast { 0%, 78% { opacity: 0; transform: translateY(8px); } 84%, 100% { opacity: 1; transform: translateY(0); } }
.cp-cursor { animation-name: cp-cursor; }
@keyframes cp-cursor { 0%, 20% { transform: translate(60px, 40px); } 60%, 100% { transform: translate(0, 0); } }
.ts-save { animation-name: press-70; }
.ts-check { animation-name: ts-check; }
@keyframes ts-check { 0%, 72% { transform: scale(0); } 78% { transform: scale(1.2); } 82%, 100% { transform: scale(1); } }
.ts-cursor { animation-name: ts-cursor; }
@keyframes ts-cursor {
  0%, 30% { transform: translate(-80px, -40px); opacity: 0; }
  34% { transform: translate(-80px, -40px); opacity: 1; }
  37% { transform: translate(-80px, -40px) scale(0.85); }
  40%, 52% { transform: translate(-80px, -40px); }
  56% { transform: translate(-130px, -22px); }
  58% { transform: translate(-130px, -22px) scale(0.85); }
  64% { transform: translate(0, 0); }
  71% { transform: translate(0, 0) scale(0.85); }
  75%, 84% { transform: translate(0, 0); opacity: 1; }
  90%, 100% { transform: translate(0, 0); opacity: 0; }
}

/* Conta: tema claro ⇄ escuro (cores fixas de propósito: mostram os dois temas) */
.ac-window { fill: #f5f5f2; animation-name: ac-window; }
.ac-card { fill: #ebece9; animation-name: ac-card; }
.ac-ink { fill: #363b40; animation-name: ac-ink; }
@keyframes ac-window { 0%, 40% { fill: #f5f5f2; } 46%, 84% { fill: #26292d; } 90%, 100% { fill: #f5f5f2; } }
@keyframes ac-card { 0%, 40% { fill: #ebece9; } 46%, 84% { fill: #2e3136; } 90%, 100% { fill: #ebece9; } }
@keyframes ac-ink { 0%, 40% { fill: #363b40; } 46%, 84% { fill: #d8dbde; } 90%, 100% { fill: #363b40; } }
.ac-moon { opacity: 0; animation-name: ac-moon; }
.ac-sun { animation-name: ac-sun; }
@keyframes ac-sun { 0%, 40% { opacity: 1; transform: translateX(0); } 46%, 84% { opacity: 0; transform: translateX(20px); } 90%, 100% { opacity: 1; transform: translateX(0); } }
@keyframes ac-moon { 0%, 40% { opacity: 0; } 46%, 84% { opacity: 1; } 90%, 100% { opacity: 0; } }
.ac-cursor { animation-name: ac-cursor; }
@keyframes ac-cursor {
  0% { transform: translate(-60px, 60px); opacity: 0; }
  10% { opacity: 1; }
  34%, 37% { transform: translate(0, 0); }
  40% { transform: translate(0, 0) scale(0.85); }
  43%, 76% { transform: translate(0, 0); }
  80% { transform: translate(0, 0) scale(0.85); }
  84%, 88% { transform: translate(0, 0); opacity: 1; }
  94%, 100% { transform: translate(0, 0); opacity: 0; }
}

/* Reduzir movimento: cena parada no estado final, sem cursores (menos com "Ver animação") */
@media (prefers-reduced-motion: reduce) {
  .tut:not(.motion) *,
  .tut:not(.motion) .scene {
    animation: none !important;
  }
  .tut:not(.motion) .cursor,
  .tut:not(.motion) .bt-round2 {
    display: none;
  }
  /* Sem animação, as mesas do mundo aparecem paradas */
  .tut:not(.motion) .wd-table0,
  .tut:not(.motion) .wd-table1 {
    opacity: 1;
  }
}
</style>
