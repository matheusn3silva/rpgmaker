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
      <p class="mt-3 text-fg-muted" data-testid="power-description">
        <strong class="text-fg">Poder (POD)</strong> – Indica a força de vontade: quanto maior o POD, maior aptidão com a
        Centelha. Um humano médio possui POD 10, e alguém com POD 0 é incapaz de utilizar Centelha.
      </p>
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
          <p class="text-sm text-fg-muted">Centelha = {{ sparkFormulaLabel(ARCHETYPE_SPARK_ATTRIBUTE[key]) }}</p>
        </li>
      </ul>
      <p class="mt-2 text-sm text-fg-muted" data-testid="user-classes-rule">
        Além delas, cada jogador ou Mestre pode criar as próprias classes no menu <strong class="text-fg">Classes</strong>, com
        descrição e habilidades. A Centelha de uma classe criada usa um dos três atributos das classes oficiais:
        <strong class="text-fg">(CON, DES ou INT + POD) ÷ 2</strong>.
      </p>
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
        <SectionTitle>Dano Extra</SectionTitle>
        <p class="mb-3 text-fg-muted">Somado ao dano corpo a corpo, pela soma de FOR + TAM.</p>
        <table class="w-full overflow-hidden rounded-md border border-line text-sm">
          <thead class="bg-raised text-fg-muted">
            <tr>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">FOR + TAM</th>
              <th scope="col" class="px-2 py-1.5 text-left font-semibold">Dano Extra</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in DAMAGE_ROWS" :key="row.range">
              <td class="px-2 py-1 tabular-nums">{{ row.range }}</td>
              <td class="px-2 py-1">{{ row.damageBonus }}</td>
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
        <li data-testid="spark-rules">
          <strong class="text-fg">Gastos de Pontos de Centelha:</strong> quando usa uma habilidade que custa Pontos de Centelha.
          Habilidades não têm chance de erro, apenas podem ser anuladas por outras habilidades ou resistência do oponente.
          Reduções no custo de Centelha não são cumulativas. Uma habilidade nunca pode ter seu custo reduzido para menos de 1
          de Centelha. Para personagens iniciantes, o gasto mínimo de Centelha por uso de habilidade é 1. À medida que o
          personagem progride, se torna possível gastar mais Centelha.
        </li>
        <li>
          <strong class="text-fg">Usar habilidade na mesa</strong>: gasta a Centelha e, se a descrição tiver dano (ex.: 1d8),
          rola o dano direto, sem teste. Anular a habilidade (outra habilidade ou a resistência do alvo) fica com o Mestre.
        </li>
        <li>
          <strong class="text-fg">Brasa:</strong> gasta para aprimorar uma habilidade. Na mesa, <strong class="text-fg">Aprimorar</strong>
          gasta a Brasa do aprimoramento junto com a Centelha, e o dano vem do texto do aprimoramento, se ele tiver um dado.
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
import { ARCHETYPE_SPARK_ATTRIBUTE, sparkFormulaLabel } from '@/utils/spark'

const STATUS = [
  { label: 'Vida', rule: '(CON + TAM) ÷ 2' },
  { label: 'Centelha', rule: '(atributo do arquétipo + POD) ÷ 2' },
  { label: 'Brasa', rule: 'POD ÷ 2' },
  { label: 'Alma', rule: `POD × ${SOUL_PER_POWER}` },
  { label: 'Movimento', rule: '7 se FOR e DES < TAM · 9 se FOR e DES > TAM · senão 8' },
]

const TEST_TABLE = Array.from({ length: 20 }, (_, i) => ({ value: i + 1, ...successThresholds(i + 1) }))
const DAMAGE_ROWS = damageTableRows()
const SIZE_ROWS = sizeTableRows()

const cell = (n: number | null) => (n === null ? '—' : n === 20 ? '20' : `${n}+`)
</script>
