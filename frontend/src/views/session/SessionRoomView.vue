<template>
  <SessionLayout>
    <div class="relative h-full overflow-hidden">
      <SceneCanvas :tokens="sessionCharacters" :background-url="backgroundUrl"
        :background-transform="backgroundTransform" :can-drag="canMoveToken"
        :can-edit-background="currentRole === 'MESTRE'" :editing-background="editingBackground"
        :placing-token="placingToken" 
        @token-moved="handleTokenMoved" 
        @token-removed="handleTokenRemoved"
        @show-sheet="handleShowSheet"
        @background-transformed="handleBackgroundTransformed" 
        @move-denied="showMoveDenied" 
      />

      <!-- Canto superior esquerdo: Jogadores acima, Ficha abaixo -->
      <div  class="absolute top-4 left-4 z-30 flex flex-col items-start gap-3">
        <div v-show="!shouldHideIcon('players')">
          <FloatingPanel :model-value="isOpen('players')" @update:model-value="() => togglePanel('players')"
            title="Jogadores online">
            <template #icon>
              <Users2 :size="20" />
            </template>
            <div v-for="p in onlineMembers" :key="p.userId" class="flex items-center gap-2 py-1.5 text-sm">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: playerColor(p.userId) }" />
              <span class="text-slate-200">{{ p.userName }}</span>
              <span v-if="p.role === 'MESTRE'"
                class="text-[10px] text-amber-400 border border-amber-700 rounded px-1 ml-auto">MESTRE</span>
            </div>
          </FloatingPanel>
        </div>

        <div v-show="!shouldHideIcon('sheet')">
          <FloatingPanel :model-value="isOpen('sheet')" @update:model-value="() => togglePanel('sheet')"
            :title="selectedSheetToken?.characterName ?? 'Ficha'">
            <template #icon>
              <FileText :size="20" />
            </template>
            <CharacterSheetView v-if="characterSheet" :character="characterSheet" />
            <p v-else class="text-sm text-slate-500">Sem permissão para ver esta ficha.</p>
          </FloatingPanel>
        </div>
        
      </div>

      <!-- Canto superior direito: Personagens, depois Desenhar e Fundo abaixo -->
      <div class="absolute top-4 right-4 z-30 flex flex-col items-end gap-3">

        <div v-show="!shouldHideIcon('characters')">
          <FloatingPanel :model-value="isOpen('characters')" @update:model-value="() => togglePanel('characters')"
            title="Personagens">
            <template #icon>
              <Users :size="20" />
            </template>

            <button @click="showAddModal = true"
              class="w-full mb-3 px-3 py-2 rounded-lg text-sm bg-amber-600 hover:bg-amber-500 text-white">
              + Adicionar personagem
            </button>

            <div v-for="token in sessionCharacters" :key="token.id" class="flex items-center gap-2 mb-1">
              <button @click="handleCharacterClick(token)"
                class="flex-1 text-left px-3 py-2 rounded-lg text-sm bg-slate-700/50 hover:bg-slate-700"
                :style="{ color: playerColor(token.ownerId) }">
                {{ token.characterName }}
                <span v-if="token.positionX === null" class="text-xs text-slate-500 block">
                  Clique para colocar no tabuleiro
                </span>
              </button>
              <button v-if="canMoveToken(token)" @click="handleRemoveCharacter(token.id)"
                class="text-slate-500 hover:text-red-400 px-2">
                <Trash2 :size="14" />
              </button>
            </div>
          </FloatingPanel>
        </div>
        

        <AddCharacterModal v-if="showAddModal" :characters="availableCharacters" @close="showAddModal = false"
          @select="handleAddCharacter" />

        
        <div v-if="currentRole === 'MESTRE'" v-show="!shouldHideIcon('draw')">
          <FloatingPanel  :model-value="isOpen('draw')"
            @update:model-value="() => togglePanel('draw')" title="Desenho">
            <template #icon>
              <Pencil :size="20" />
            </template>
            <p class="text-sm text-slate-500">Ferramenta de desenho — em construção.</p>
          </FloatingPanel>
        </div>
        

        <div v-if="currentRole === 'MESTRE'" v-show="!shouldHideIcon('background')">
          <FloatingPanel :model-value="isOpen('background')"
            @update:model-value="() => togglePanel('background')" title="Cenário">
            <template #icon>
              <Image :size="20" />
            </template>
            <input type="file" accept="image/jpeg,image/png,image/webp" @change="handleBackgroundUpload"
              class="text-xs text-slate-400 mb-2" />
            <button v-if="backgroundUrl" @click="toggleEditBackground"
              class="w-full px-3 py-2 rounded-lg text-sm bg-amber-600 hover:bg-amber-500 text-white">
              {{ editingBackground ? 'Salvar posição/tamanho' : 'Ajustar posição/tamanho' }}
            </button>
          </FloatingPanel>
        </div>
        
      </div>

      <!-- Canto inferior esquerdo: Chat -->
      <div class="absolute bottom-4 left-4 z-30 flex flex-col items-start gap-3">
        <div v-show="!shouldHideIcon('chat')">
          <FloatingPanel :model-value="isOpen('chat')" @update:model-value="() => togglePanel('chat')"
            title="Chat e Dados">
            <template #icon>
              <MessageCircle :size="20" />
            </template>
            <ChatPanel :session-id="sessionId" />
          </FloatingPanel>
        </div>
      </div>

      <!-- Aviso de "não pode mover" / erros -->
      <Transition name="fade">
        <p v-if="toastMessage" class="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm bg-slate-900/95
                   border border-slate-700 px-4 py-2 rounded-lg text-slate-200 shadow-lg z-40">
          {{ toastMessage }}
        </p>
      </Transition>

      <Transition name="fade">
        <div v-if="placingToken" class="absolute bottom-20 left-1/2 -translate-x-1/2 z-40 max-w-[85vw]
              bg-slate-900/95 border border-amber-600 px-4 py-2 rounded-lg
              text-sm text-slate-200 flex items-center gap-3 shadow-lg">
          Clique no tabuleiro para posicionar <strong>{{ placingToken.characterName }}</strong>
          <button @click="placingToken = null" class="text-slate-400 hover:text-slate-100 text-xs underline">
            Cancelar
          </button>
        </div>
      </Transition>
    </div>
  </SessionLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { Users, Users2, FileText, MessageCircle, Pencil, Image, Trash2 } from 'lucide-vue-next'
import SessionLayout from '@/layouts/SessionLayout.vue'
import SceneCanvas from '@/components/session/SceneCanvas.vue'
import FloatingPanel from '@/components/ui/FloatingPanel.vue'
import ChatPanel from '@/components/session/ChatPanel.vue'
import CharacterSheetView from '@/components/session/CharacterSheetView.vue'
import { sessionsApi } from '@/api/sessions.api'
import { charactersApi } from '@/api/characters.api'
import { useSessionSocket } from '@/composables/useSessionSocket'
import { useAuthStore } from '@/stores/auth.store'
import { playerColor } from '@/utils/playerColors'
import type { SessionCharacterToken } from '@/types/session.types'
import type { Character, CharacterSummary } from '@/types/character.types'
import AddCharacterModal from '@/components/session/AddCharacterModal.vue'
import { usePanelState } from '@/composables/usePanelState'

const route = useRoute()
const sessionId = Number(route.params.id)
const authStore = useAuthStore()

const { isOpen, togglePanel, isDesktop } = usePanelState()

const {
  connect, enterSession, disconnect,
  sessionCharacters, currentRole, onlineMembers, error
} = useSessionSocket()

const editingBackground = ref(false)
const showAddModal = ref(false)

const placingToken = ref<SessionCharacterToken | null>(null)
const selectedSheetToken = ref<SessionCharacterToken | null>(null)
const characterSheet = ref<Character | null>(null)
const backgroundUrl = ref<string | null>(null)
const backgroundTransform = ref<{ x: number; y: number; scale: number } | null>(null)

const myCharacters = ref<CharacterSummary[]>([])
const availableCharacters = computed(() =>
  myCharacters.value.filter(c => !sessionCharacters.value.some(sc => sc.characterId === c.id))
)

const toastMessage = ref('')
let toastTimeout: ReturnType<typeof setTimeout> | null = null

const anyPanelOpen = computed(() =>
  (['players', 'characters', 'sheet', 'chat', 'draw', 'background'] as const).some(isOpen)
)

function shouldHideIcon(key: string) {
  return !isDesktop.value && anyPanelOpen.value && !isOpen(key as any)
}

function showToast(msg: string) {
  toastMessage.value = msg
  if (toastTimeout) clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => { toastMessage.value = '' }, 3000)
}

function showMoveDenied() {
  showToast('Você não pode mover o personagem de outro jogador.')
}

function canMoveToken(token: SessionCharacterToken) {
  return currentRole.value === 'MESTRE' || token.ownerId === authStore.user?.id
}

function handleCharacterClick(token: SessionCharacterToken) {
  if (token.positionX === null) {
    placingToken.value = token
  } else {
    handleShowSheet(token)
  }
}

async function handleAddCharacter(characterId: number) {
  try {
    await sessionsApi.addCharacter(sessionId, characterId)
    showAddModal.value = false
  } catch {
    showToast('Não foi possível adicionar o personagem.')
  }
}

async function handleRemoveCharacter(sessionCharacterId: number) {
  try {
    await sessionsApi.removeCharacter(sessionId, sessionCharacterId)
  } catch {
    showToast('Não foi possível remover o personagem.')
  }
}

async function handleTokenMoved(sessionCharacterId: number, x: number, y: number) {
  try {
    await sessionsApi.moveCharacter(sessionId, sessionCharacterId, x, y)
  } catch {
    showToast('Não foi possível mover este personagem.')
  } finally {
    placingToken.value = null
  }
}

async function handleTokenRemoved(sessionCharacterId: number) {
  try {
    await sessionsApi.unpositionCharacter(sessionId, sessionCharacterId)
  } catch {
    showToast('Não foi possível tirar o personagem do tabuleiro.')
  }
}

async function handleShowSheet(token: SessionCharacterToken) {
  selectedSheetToken.value = token
  characterSheet.value = null
  if (!isOpen('sheet')) togglePanel('sheet')
  try {
    const { data } = await sessionsApi.getCharacterSheet(sessionId, token.id)
    characterSheet.value = data
  } catch { /* mensagem de sem-permissão já é tratada no template */ }
}

async function handleBackgroundUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const { data } = await sessionsApi.uploadBackground(sessionId, file)
  backgroundUrl.value = data.backgroundUrl
}

function toggleEditBackground() {
  editingBackground.value = !editingBackground.value
}

async function handleBackgroundTransformed(transform: { x: number; y: number; scale: number }) {
  backgroundTransform.value = transform
  editingBackground.value = false
  await sessionsApi.updateBackgroundTransform(sessionId, transform)
}

onMounted(async () => {
  const [{ data: characters }, { data: session }, { data: myChars }] = await Promise.all([
    sessionsApi.getCharacters(sessionId),
    sessionsApi.getById(sessionId),
    charactersApi.getAll()
  ])

  sessionCharacters.value = characters
  backgroundUrl.value = session.backgroundUrl
  backgroundTransform.value = session.backgroundTransform ?? null
  myCharacters.value = myChars.data

  connect()
  enterSession(sessionId)
})

onUnmounted(() => disconnect())
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>