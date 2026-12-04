<template>
  <AppLayout immersive>
    <template #default="{ openMenu }">
      <div v-if="loading || error || !table" class="board flex h-full items-center justify-center p-4">
        <StateMessage v-if="loading" tone="loading">Abrindo a mesa...</StateMessage>
        <StateMessage v-else tone="error">
          {{ error || 'Mesa não encontrada' }}
          <template #action>
            <BaseButton variant="secondary" size="sm" to="/tables">Voltar para as mesas</BaseButton>
          </template>
        </StateMessage>
      </div>

      <div v-else class="relative h-full">
        <!-- A tela inteira é o tabuleiro -->
        <TableCanvas
          ref="board"
          v-model:camera="camera"
          v-model:selected="selectedToken"
          :tokens="table.board.tokens"
          :drawings="table.board.drawings"
          :tool="tool"
          :draw-shape="drawShape"
          :draw-color="drawColor"
          :draw-width="drawWidth"
          :is-master="isMaster"
          :can-control="canControl"
          :can-erase="canErase"
          @move="(id, cell) => updateToken(id, cell)"
          @draw="addDrawing"
          @erase="eraseDrawing"
          @blocked="toast.error('Essa casa já está ocupada')"
        />

        <!-- Tudo abaixo flutua sobre o tabuleiro (cliques passam pelos espaços vazios) -->
        <div class="pointer-events-none absolute inset-0">
          <!-- Canto superior esquerdo: menu + nome da mesa -->
          <div class="pointer-events-auto absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-2 sm:max-w-[50%]">
            <button
              type="button"
              class="wood flex size-10 shrink-0 items-center justify-center rounded-lg text-wood-fg shadow-lg focus-visible:ring-2 focus-visible:ring-accent-bg focus-visible:outline-none"
              aria-label="Abrir menu"
              title="Menu"
              @click="openMenu"
            >
              <AppIcon name="menu" :size="20" />
            </button>
            <div class="min-w-0 rounded-lg border border-line bg-surface/95 px-3 py-1.5 shadow-lg">
              <h1 class="truncate font-display text-base font-bold text-fg sm:text-lg">{{ table.name }}</h1>
              <p class="flex items-center gap-2 text-xs text-fg-muted">
                <span>{{ TABLE_ROLES[table.myRole].label }}</span>
                <span aria-hidden="true">·</span>
                <span class="flex items-center gap-1" :class="connected ? 'text-success' : ''" role="status">
                  <span class="size-1.5 rounded-full" :class="connected ? 'bg-success' : 'animate-pulse bg-fg-muted'" aria-hidden="true" />
                  {{ connected ? 'Ao vivo' : 'Conectando…' }}
                </span>
              </p>
            </div>
          </div>

          <!-- Canto superior direito: painéis -->
          <nav class="pointer-events-auto absolute top-3 right-3 flex gap-1 rounded-xl border border-line bg-surface/95 p-1 shadow-lg" aria-label="Painéis da mesa">
            <button
              v-for="p in PANELS"
              :key="p.value"
              type="button"
              class="relative flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :class="panel === p.value ? 'bg-accent-bg text-on-accent' : 'text-fg-muted hover:bg-raised hover:text-fg'"
              :aria-pressed="panel === p.value"
              :title="p.label"
              @click="togglePanel(p.value)"
            >
              <AppIcon :name="p.icon" :size="18" />
              <span class="hidden text-sm font-semibold lg:inline">{{ p.label }}</span>
              <span
                v-if="p.value === 'players' && online.length > 1"
                class="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-success text-[10px] font-bold text-white"
                :aria-label="`${online.length} pessoas na mesa agora`"
              >
                {{ online.length }}
              </span>
            </button>
          </nav>

          <!-- Painéis (um por vez) -->
          <PiecesPanel
            v-if="panel === 'pieces'"
            :tokens="table.board.tokens"
            :my-characters="myCharacters"
            :is-master="isMaster"
            :selected="selectedToken"
            :busy-key="busyKey"
            @close="panel = null"
            @focus="focusToken"
            @place-character="(characterId) => placeToken({ characterId }, `c${characterId}`)"
            @place-creature="(input) => placeToken(input, 'creature')"
          />
          <PlayersPanel
            v-else-if="panel === 'players'"
            :members="table.members"
            :tokens="table.board.tokens"
            :online="online"
            :is-master="isMaster"
            :invite-code="table.inviteCode"
            @close="panel = null"
            @copy-invite="copyInvite"
            @regenerate="dialog = 'regenerate'"
            @remove="(m) => (removeTarget = m)"
          />
          <TableSettingsPanel
            v-else-if="panel === 'table'"
            :table="table"
            :is-master="isMaster"
            :saving="busy"
            @close="panel = null"
            @save="updateTable"
            @delete="dialog = 'delete'"
            @leave="dialog = 'leave'"
          />

          <!-- Embaixo: peça selecionada + ferramentas -->
          <div class="absolute inset-x-3 bottom-3 flex flex-col items-center gap-2 sm:items-stretch">
            <TokenCard
              v-if="selected"
              class="sm:self-start"
              :token="selected"
              :owner-name="ownerName(selected.ownerId)"
              :is-mine="selected.ownerId === authStore.user?.id"
              :can-control="canControl(selected)"
              :show-hp="selected.character !== null || isMaster"
              @close="selectedToken = null"
              @center="centerOnToken(selected)"
              @update="(input) => updateToken(selected!.id, input)"
              @remove="removeToken(selected)"
              @duplicate="duplicateCreature(selected)"
            />
            <BoardToolbar
              v-model:tool="tool"
              v-model:shape="drawShape"
              v-model:color="drawColor"
              v-model:width="drawWidth"
              class="sm:self-center"
              :is-master="isMaster"
              :zoom-percent="Math.round((camera.scale / ZOOM.default) * 100)"
              @zoom="zoom"
              @fit="fitAll"
              @clear="dialog = 'clear'"
            />
          </div>

          <!-- Dica para quem chega sem peças -->
          <p
            v-if="table.board.tokens.length === 0 && !panel"
            class="pointer-events-auto absolute top-20 left-1/2 w-[min(28rem,calc(100%-1.5rem))] -translate-x-1/2 rounded-lg border border-line bg-surface/95 px-4 py-3 text-center text-sm text-fg shadow-lg"
          >
            A mesa está vazia. Abra <button type="button" class="font-semibold text-accent underline" @click="panel = 'pieces'">Peças</button>
            para colocar o seu personagem{{ isMaster ? ' ou uma criatura' : '' }}.
          </p>
        </div>
      </div>

      <!-- Janelas de confirmação -->
      <template v-if="table">
        <BaseModal v-if="dialog === 'delete'" size="sm" title="Excluir mesa" :description="`A mesa “${table.name}” será apagada para todos os membros. Os personagens não são apagados.`" @close="dialog = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="deleteTable">Excluir</BaseButton>
          </template>
        </BaseModal>

        <BaseModal v-if="dialog === 'leave'" size="sm" title="Sair da mesa" description="As suas peças saem do tabuleiro. Para voltar, você vai precisar de um novo convite do Mestre." @close="dialog = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="leaveTable">Sair</BaseButton>
          </template>
        </BaseModal>

        <BaseModal v-if="dialog === 'regenerate'" size="sm" title="Gerar novo código" description="O link atual para de funcionar. Quem já entrou continua na mesa." @close="dialog = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton class="flex-1" :loading="busy" @click="regenerateInvite">Gerar</BaseButton>
          </template>
        </BaseModal>

        <BaseModal v-if="dialog === 'clear'" size="sm" title="Limpar desenhos" description="Todos os desenhos do tabuleiro serão apagados, para todos." @close="dialog = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="clearDrawings">Limpar</BaseButton>
          </template>
        </BaseModal>

        <BaseModal v-if="removeTarget" size="sm" title="Remover jogador" :description="`${removeTarget.name} sai da mesa, com as peças dele. Para voltar, vai precisar do convite.`" @close="removeTarget = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="removeTarget = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="removeMember">Remover</BaseButton>
          </template>
        </BaseModal>
      </template>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import BoardToolbar from '@/components/table/BoardToolbar.vue'
import PiecesPanel from '@/components/table/PiecesPanel.vue'
import PlayersPanel from '@/components/table/PlayersPanel.vue'
import TableCanvas, { type BoardTool } from '@/components/table/TableCanvas.vue'
import TableSettingsPanel from '@/components/table/TableSettingsPanel.vue'
import TokenCard from '@/components/table/TokenCard.vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { charactersApi } from '@/api/characters.api'
import { tablesApi } from '@/api/tables.api'
import { inviteLink, TABLE_ROLES } from '@/domain/table'
import {
  canControlToken,
  cellAt,
  nextCreatureName,
  centerOn,
  fitTokens,
  patchToken,
  screenToWorld,
  upsertById,
  withoutIds,
  zoomStep,
  ZOOM,
  type Camera,
} from '@/domain/board'
import { canEraseDrawing, DRAW_COLORS, DRAW_WIDTHS } from '@/domain/drawing'
import { useTableRealtime } from '@/composables/useTableRealtime'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import type { CharacterSummary } from '@/types/character.types'
import type {
  BoardDrawing,
  BoardToken,
  DrawingInput,
  DrawingShape,
  PlaceTokenInput,
  TableDetail,
  TableInput,
  TableMember,
  TokenUpdateInput,
} from '@/types/table.types'

type Panel = 'pieces' | 'players' | 'table'
const PANELS: { value: Panel; label: string; icon: IconName }[] = [
  { value: 'pieces', label: 'Peças', icon: 'layers' },
  { value: 'players', label: 'Jogadores', icon: 'users' },
  { value: 'table', label: 'Mesa', icon: 'settings' },
]

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const table = ref<TableDetail | null>(null)
const myCharacters = ref<CharacterSummary[]>([])
const loading = ref(true)
const error = ref('')
const busy = ref(false)
const busyKey = ref<string | null>(null)
const dialog = ref<'delete' | 'leave' | 'regenerate' | 'clear' | null>(null)
const removeTarget = ref<TableMember | null>(null)
const panel = ref<Panel | null>(null)

const tableId = computed(() => Number(route.params.id))
const isMaster = computed(() => table.value?.myRole === 'MESTRE')
const myId = computed(() => authStore.user?.id)

// ── Tabuleiro: câmera, ferramentas e seleção ────────────────
const board = useTemplateRef<{ size: { width: number; height: number } }>('board')
const camera = ref<Camera>({ x: 0, y: 0, scale: ZOOM.default })
const tool = ref<BoardTool>('move')
const drawShape = ref<DrawingShape>('free')
const drawColor = ref<string>(DRAW_COLORS[0].value)
const drawWidth = ref<number>(DRAW_WIDTHS[1].value)
const selectedToken = ref<number | null>(null)
const selected = computed(() => table.value?.board.tokens.find((t) => t.id === selectedToken.value) ?? null)

/** Peças com mudança minha ainda sem resposta: ignora o "eco" dela no tempo real. */
const pendingTokens = new Map<number, number>()
/** Eu mesmo estou saindo/excluindo: não mostrar o aviso de "mesa fechada". */
let leaving = false

const cameraKey = computed(() => `rpgmaker.table.${tableId.value}.camera`)

function viewport() {
  const size = board.value?.size
  return { width: size?.width || window.innerWidth, height: size?.height || window.innerHeight }
}

function canControl(token: BoardToken) {
  return !!table.value && canControlToken(table.value.myRole, token, myId.value)
}

function canErase(drawing: BoardDrawing) {
  return canEraseDrawing(isMaster.value, drawing, myId.value)
}

function ownerName(userId: number) {
  return table.value?.members.find((m) => m.userId === userId)?.name ?? 'Ex-membro'
}

function zoom(direction: 1 | -1) {
  const { width, height } = viewport()
  camera.value = zoomStep(camera.value, direction, width, height)
}

function fitAll() {
  const { width, height } = viewport()
  camera.value = fitTokens(table.value?.board.tokens ?? [], width, height)
}

function centerOnToken(token: BoardToken) {
  const { width, height } = viewport()
  camera.value = centerOn(token, camera.value, width, height)
}

function focusToken(id: number) {
  const token = table.value?.board.tokens.find((t) => t.id === id)
  if (!token) return
  selectedToken.value = id
  centerOnToken(token)
  // No celular o painel cobre o tabuleiro: fecha para mostrar a peça
  if (window.matchMedia('(max-width: 639px)').matches) panel.value = null
}

function togglePanel(value: Panel) {
  panel.value = panel.value === value ? null : value
}

/** A câmera de cada mesa fica salva no aparelho (volta onde parou). */
let saveTimer = 0
watch(camera, (value) => {
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => localStorage.setItem(cameraKey.value, JSON.stringify(value)), 400)
})
onBeforeUnmount(() => clearTimeout(saveTimer))

function restoreCamera() {
  try {
    const saved = JSON.parse(localStorage.getItem(cameraKey.value) ?? 'null') as Camera | null
    if (saved && [saved.x, saved.y, saved.scale].every(Number.isFinite)) {
      camera.value = { ...saved, scale: Math.min(Math.max(saved.scale, ZOOM.min), ZOOM.max) }
      return
    }
  } catch {
    // valor corrompido: enquadra as peças
  }
  requestAnimationFrame(fitAll)
}

// ── Lista de peças e desenhos ───────────────────────────────

function setTokens(update: (tokens: BoardToken[]) => BoardToken[]) {
  if (table.value) table.value.board.tokens = update(table.value.board.tokens)
}

function setDrawings(update: (drawings: BoardDrawing[]) => BoardDrawing[]) {
  if (table.value) table.value.board.drawings = update(table.value.board.drawings)
}

function markPending(id: number, delta: 1 | -1) {
  const left = (pendingTokens.get(id) ?? 0) + delta
  if (left > 0) pendingTokens.set(id, left)
  else pendingTokens.delete(id)
}

/** Coloca a peça no meio da tela (ou na casa livre mais perto). */
async function placeToken(input: { characterId: number } | { name: string; maxHp: number }, key: string) {
  const { width, height } = viewport()
  const cell = cellAt(screenToWorld(camera.value, width / 2, height / 2))
  // Criaturas com o mesmo nome ganham número ("Lobo 2"), para o Mestre diferenciar
  if ('name' in input) input = { ...input, name: nextCreatureName(input.name, table.value?.board.tokens ?? []) }
  busyKey.value = key
  try {
    const { data } = await tablesApi.placeToken(tableId.value, { ...input, ...cell } as PlaceTokenInput)
    setTokens((tokens) => upsertById(tokens, data))
    selectedToken.value = data.id
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível colocar a peça.')
  } finally {
    busyKey.value = null
  }
}

/** Muda posição e/ou Vida/Centelha na hora (otimista) e confirma na API; se falhar, volta. */
async function updateToken(id: number, input: TokenUpdateInput) {
  const before = table.value?.board.tokens.find((t) => t.id === id)
  if (!before) return
  setTokens((tokens) => patchToken(tokens, id, input as Partial<BoardToken>))
  markPending(id, 1)
  try {
    const { data } = await tablesApi.updateToken(tableId.value, id, input)
    if (pendingTokens.get(id) === 1) setTokens((tokens) => upsertById(tokens, data))
  } catch (err) {
    setTokens((tokens) => upsertById(tokens, before))
    toast.error(err instanceof Error ? err.message : 'Não foi possível mudar a peça.')
  } finally {
    markPending(id, -1)
  }
}

/** Mais uma criatura igual, na casa livre mais perto dela. */
async function duplicateCreature(token: BoardToken) {
  busyKey.value = 'duplicate'
  try {
    const name = nextCreatureName(token.name, table.value?.board.tokens ?? [])
    const { data } = await tablesApi.placeToken(tableId.value, { name, maxHp: token.maxHp, x: token.x + 1, y: token.y })
    setTokens((tokens) => upsertById(tokens, data))
    selectedToken.value = data.id
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível duplicar a criatura.')
  } finally {
    busyKey.value = null
  }
}

async function removeToken(token: BoardToken) {
  setTokens((tokens) => withoutIds(tokens, [token.id]))
  selectedToken.value = null
  try {
    await tablesApi.removeToken(tableId.value, token.id)
  } catch (err) {
    setTokens((tokens) => upsertById(tokens, token))
    toast.error(err instanceof Error ? err.message : 'Não foi possível tirar a peça.')
  }
}

let tempId = 0
/** Desenho aparece na hora com um id provisório; a resposta troca pelo definitivo. */
async function addDrawing(input: DrawingInput) {
  const temp: BoardDrawing = { ...input, id: --tempId, authorId: myId.value ?? 0 }
  setDrawings((drawings) => [...drawings, temp])
  try {
    const { data } = await tablesApi.addDrawing(tableId.value, input)
    setDrawings((drawings) => upsertById(withoutIds(drawings, [temp.id]), data))
  } catch (err) {
    setDrawings((drawings) => withoutIds(drawings, [temp.id]))
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar o desenho.')
  }
}

async function eraseDrawing(id: number) {
  const drawing = table.value?.board.drawings.find((d) => d.id === id)
  if (!drawing || id < 0) return
  setDrawings((drawings) => withoutIds(drawings, [id]))
  try {
    await tablesApi.removeDrawing(tableId.value, id)
  } catch (err) {
    setDrawings((drawings) => upsertById(drawings, drawing))
    toast.error(err instanceof Error ? err.message : 'Não foi possível apagar o desenho.')
  }
}

function clearDrawings() {
  return run(async () => {
    await tablesApi.clearDrawings(tableId.value)
    setDrawings(() => [])
    dialog.value = null
  }, 'Não foi possível limpar os desenhos.')
}

// ── Tempo real ──────────────────────────────────────────────

const { connected, online } = useTableRealtime(tableId, {
  onToken({ token, byUserId }) {
    if (byUserId === myId.value && pendingTokens.has(token.id)) return
    setTokens((tokens) => upsertById(tokens, token))
  },
  onTokensRemoved({ ids }) {
    setTokens((tokens) => withoutIds(tokens, ids))
    if (selectedToken.value !== null && ids.includes(selectedToken.value)) selectedToken.value = null
  },
  onDrawingAdded({ drawing }) {
    setDrawings((drawings) => upsertById(drawings, drawing))
  },
  onDrawingRemoved({ id }) {
    setDrawings((drawings) => withoutIds(drawings, [id]))
  },
  onDrawingsCleared() {
    setDrawings(() => [])
  },
  onChanged: () => void refresh(),
  onClosed(reason) {
    if (leaving) return
    toast.info(reason === 'deleted' ? 'O Mestre encerrou esta mesa.' : 'Você foi removido desta mesa.')
    router.push('/tables')
  },
})

/** Recarrega a mesa sem a tela de "carregando" (avisos do tempo real). */
async function refresh() {
  try {
    table.value = (await tablesApi.get(tableId.value)).data
  } catch {
    // Se a mesa sumiu, o aviso `table:closed` cuida da navegação
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [tableRes, charactersRes] = await Promise.all([
      tablesApi.get(tableId.value),
      charactersApi.getAll(1, 50), // limite máximo do backend; suficiente para escolher
    ])
    table.value = tableRes.data
    myCharacters.value = charactersRes.data.data
    selectedToken.value = null
    restoreCamera()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir a mesa.'
  } finally {
    loading.value = false
  }
}

watch(tableId, load, { immediate: true })

// ── Ações da mesa ───────────────────────────────────────────

/** Executa uma ação com o botão em "carregando" e mensagem de erro amigável. */
async function run(action: () => Promise<void>, fallback: string) {
  busy.value = true
  try {
    await action()
  } catch (err) {
    toast.error(err instanceof Error ? err.message : fallback)
  } finally {
    busy.value = false
  }
}

function updateTable(input: TableInput) {
  return run(async () => {
    table.value = (await tablesApi.update(tableId.value, input)).data
    toast.success('Mesa atualizada.')
  }, 'Não foi possível salvar a mesa.')
}

/** Saída iniciada por mim: o aviso de "mesa fechada" que chega junto é ignorado. */
async function leavingWith(request: () => Promise<unknown>) {
  leaving = true
  try {
    await request()
  } catch (err) {
    leaving = false
    throw err
  }
}

function deleteTable() {
  return run(async () => {
    await leavingWith(() => tablesApi.remove(tableId.value))
    localStorage.removeItem(cameraKey.value)
    toast.success('Mesa excluída.')
    router.push('/tables')
  }, 'Não foi possível excluir a mesa.')
}

function leaveTable() {
  return run(async () => {
    await leavingWith(() => tablesApi.leave(tableId.value))
    localStorage.removeItem(cameraKey.value)
    toast.success('Você saiu da mesa.')
    router.push('/tables')
  }, 'Não foi possível sair da mesa.')
}

function regenerateInvite() {
  return run(async () => {
    table.value = (await tablesApi.regenerateInvite(tableId.value)).data
    dialog.value = null
    toast.success('Código novo gerado. O link antigo não funciona mais.')
  }, 'Não foi possível gerar outro código.')
}

function removeMember() {
  const target = removeTarget.value
  if (!target) return
  return run(async () => {
    table.value = (await tablesApi.removeMember(tableId.value, target.userId)).data
    removeTarget.value = null
    toast.success(`${target.name} saiu da mesa.`)
  }, 'Não foi possível remover o jogador.')
}

async function copyInvite() {
  if (!table.value?.inviteCode) return
  const link = inviteLink(table.value.inviteCode, window.location.origin)
  try {
    await navigator.clipboard.writeText(link)
    toast.success('Link copiado! Cole no grupo dos jogadores.')
  } catch {
    // Sem permissão de área de transferência (ex.: http fora do localhost): mostra o link
    window.prompt('Copie o link do convite:', link)
  }
}
</script>
