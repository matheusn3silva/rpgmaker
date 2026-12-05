<template>
  <!-- Livro de regras do RPG Maker, montado a partir das mesmas regras que o app calcula -->
  <div class="space-y-7 text-fg">
    <section>
      <SectionTitle>Atributos</SectionTitle>
      <p class="mb-3 text-fg-muted">
        Todo personagem tem 8 atributos. Distribua os pontos sugeridos
        <strong class="text-fg">{{ ATTRIBUTE_ARRAY.join(', ') }}</strong> (total {{ ATTRIBUTE_ARRAY_TOTAL }}) entre eles.
      </p>
      <ul class="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <li v-for="a in ATTRIBUTES" :key="a.key" class="rounded-md border border-line bg-raised px-2.5 py-1.5">
          <span class="font-display text-sm font-bold text-accent">{{ a.abbr }}</span>
          <span class="ml-1.5 text-sm">{{ a.label }}</span>
        </li>
      </ul>
    </section>

    <section>
      <SectionTitle>Status calculados</SectionTitle>
      <p class="mb-3 text-fg-muted">O app calcula estes valores sozinho a partir dos atributos (arredondando para baixo).</p>
      <dl class="divide-y divide-line rounded-md border border-line">
        <div v-for="s in STATUS" :key="s.label" class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-3 py-2">
          <dt class="font-semibold">{{ s.label }}</dt>
          <dd class="text-sm text-fg-muted">{{ s.rule }}</dd>
        </div>
      </dl>
    </section>

    <section>
      <SectionTitle>Arquétipos</SectionTitle>
      <ul class="grid gap-2 sm:grid-cols-3">
        <li v-for="(info, key) in ARCHETYPES" :key="key" class="rounded-md border border-line bg-raised px-3 py-2">
          <p class="font-display font-bold" :class="info.colorClass">{{ info.label }}</p>
          <p class="text-sm text-fg-muted">Foco: {{ info.focus }}</p>
          <p class="text-sm text-fg-muted">Centelha = {{ SPARK_FORMULA_LABEL[key] }}</p>
        </li>
      </ul>
    </section>

    <section>
      <SectionTitle>Testes</SectionTitle>
      <p class="mb-3 text-fg-muted">
        Role <strong class="text-fg">1d20</strong>: o valor do atributo ou da perícia diz o número mínimo para cada nível de sucesso.
        <strong class="text-fg">20</strong> é Sucesso Crítico e <strong class="text-fg">1</strong> é Desastre. Com
        <strong class="text-fg">Vantagem</strong>, role 2d20 e fique com o maior; com <strong class="text-fg">Desvantagem</strong>, com o menor.
      </p>
      <div class="overflow-x-auto rounded-md border border-line">
        <table class="w-full text-center text-sm tabular-nums">
          <caption class="sr-only">Número mínimo no d20 para cada valor</caption>
          <thead class="bg-raised text-fg-muted">
            <tr>
              <th scope="col" class="px-2 py-1.5 font-semibold">Valor</th>
              <th scope="col" class="px-2 py-1.5 font-semibold">Normal</th>
              <th scope="col" class="px-2 py-1.5 font-semibold">Bom</th>
              <th scope="col" class="px-2 py-1.5 font-semibold">Extremo</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in TEST_TABLE" :key="row.value">
              <th scope="row" class="px-2 py-1 font-semibold">{{ row.value }}</th>
              <td class="px-2 py-1">{{ cell(row.normal) }}</td>
              <td class="px-2 py-1">{{ cell(row.good) }}</td>
              <td class="px-2 py-1">{{ cell(row.extreme) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-1.5 text-xs text-fg-muted">"—" = impossível com esse valor. Valores acima de 20 usam a linha 20.</p>
    </section>

    <section class="grid gap-7 lg:grid-cols-2">
      <div>
        <SectionTitle>Dano Extra e Corpo</SectionTitle>
        <p class="mb-3 text-fg-muted">Pela soma de FOR + TAM.</p>
        <table class="w-full overflow-hidden rounded-md border border-line text-sm">
          <thead class="bg-raised text-fg-muted">
            <tr>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">FOR + TAM</th>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">Dano Extra</th>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">Corpo</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in DAMAGE_ROWS" :key="row.range">
              <td class="px-2 py-1 tabular-nums">{{ row.range }}</td>
              <td class="px-2 py-1">{{ row.damageBonus }}</td>
              <td class="px-2 py-1">{{ row.build }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div>
        <SectionTitle>Tamanho (TAM)</SectionTitle>
        <p class="mb-3 text-fg-muted">Altura e peso típicos de cada Tamanho.</p>
        <table class="w-full overflow-hidden rounded-md border border-line text-sm">
          <thead class="bg-raised text-fg-muted">
            <tr>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">TAM</th>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">Altura</th>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">Peso</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in SIZE_ROWS" :key="row.size">
              <td class="px-2 py-1 tabular-nums">{{ row.size }}</td>
              <td class="px-2 py-1">{{ row.height }}</td>
              <td class="px-2 py-1">{{ row.weight }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section>
      <SectionTitle>Recursos</SectionTitle>
      <ul class="space-y-1.5 text-fg-muted">
        <li><strong class="text-fg">Centelha:</strong> gasta para usar habilidades, mesmo quando a habilidade falha.</li>
        <li>
          <strong class="text-fg">Usar habilidade na mesa</strong> <span class="text-xs">(regra provisória)</span>: gasta a Centelha e faz um teste do atributo do
          arquétipo (Força no Ashen, Destreza no Shard, Inteligência no Lumen). Se der certo, o dano escrito na descrição (ex.: 1d8) é rolado.
        </li>
        <li>
          <strong class="text-fg">Brasa:</strong> gasta para aprimorar uma habilidade. Na mesa <span class="text-xs">(regra provisória)</span>, <strong class="text-fg">Aprimorar</strong>
          gasta a Brasa do aprimoramento junto com a Centelha (mesmo se falhar), e o dano vem do texto do aprimoramento, se ele tiver um dado.
        </li>
        <li><strong class="text-fg">Luminar:</strong> a moeda do mundo.</li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import SectionTitle from '@/components/ui/SectionTitle.vue'
import { ATTRIBUTE_ARRAY, ATTRIBUTE_ARRAY_TOTAL, damageTableRows, SOUL_PER_POWER, sizeTableRows } from '@/domain/derived-stats'
import { ARCHETYPES, ATTRIBUTES } from '@/domain/labels'
import { successThresholds } from '@/domain/test-rules'
import { SPARK_FORMULA_LABEL } from '@/utils/spark'

const STATUS = [
  { label: 'Vida', rule: '(CON + TAM) ÷ 2' },
  { label: 'Centelha', rule: '(atributo do arquétipo + POD) ÷ 2' },
  { label: 'Alma', rule: `POD × ${SOUL_PER_POWER}` },
  { label: 'Movimento', rule: '7 se FOR e DES < TAM · 9 se FOR e DES > TAM · senão 8' },
]

const TEST_TABLE = Array.from({ length: 20 }, (_, i) => ({ value: i + 1, ...successThresholds(i + 1) }))
const DAMAGE_ROWS = damageTableRows()
const SIZE_ROWS = sizeTableRows()

const cell = (n: number | null) => (n === null ? '—' : n === 20 ? '20' : `${n}+`)
</script>
