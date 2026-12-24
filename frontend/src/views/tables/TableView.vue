<template>
  <AppLayout immersive>
    <template #default="{ openMenu }">
      <div v-if="loading || error || !table" class="flex h-full items-center justify-center bg-page p-4">
        <StateMessage v-if="loading" tone="loading">Abrindo a mesa...</StateMessage>
        <StateMessage v-else tone="error">
          {{ error || 'Mesa não encontrada' }}
          <template #action>
            <BaseButton variant="secondary" size="sm" to="/tables">Voltar para as mesas</BaseButton>
          </template>
        </StateMessage>
      </div>

      <div v-else class="flex h-full flex-col bg-page">
        <!-- Em cima: nome da mesa, menus (ícones) e, à direita, jogadores, chat e mesa -->
        <TableTopBar
          v-model:pinned="pinnedPanels"
          :name="table.name"
          :role="table.myRole"
          :connected="connected"
          :panels="visiblePanels"
          :shortcuts="shortcutsStore.shortcuts"
          :open="barPanelOf(panel)"
          :chat-open="chatOpen"
          :badges="panelBadges"
          @open-menu="openMenu"
          @toggle="togglePanel"
        />

        <div class="relative flex min-h-0 flex-1">
          <!-- Esquerda: o painel aberto (um por vez). No celular, gaveta de baixo -->
          <PiecesPanel
            v-if="panel === 'pieces'"
            :tokens="table.board.tokens"
            :my-characters="tableCharacters"
            :system="table.system"
            :world="table.world"
            :other-system-count="myCharacters.length - tableCharacters.length"
            :is-master="isMaster"
            :busy-key="busyKey"
            :creatures="tableCreatures"
            :npcs="tableNpcs"
            @close="panel = null"
            @focus="focusToken"
            @place-character="(characterId) => placeToken({ characterId }, `c${characterId}`)"
            @place-creature="placeCreature"
            @place-from-bestiary="(c) => placeToken({ creatureId: c.id, name: c.name }, `b${c.id}`)"
            @place-npc="(n) => placeToken({ npcId: n.id, name: n.name }, `n${n.id}`)"
          />
          <!-- Ficha com as abas Atributos, Habilidades e Inventário (os atalhos H e I abrem a aba) -->
          <SheetPanel
            v-else-if="sheetPanelOpen"
            v-model:token-id="sheetTokenId"
            v-model:tab="sheetTab"
            :options="sheetOptions"
            :others="sheetOthers"
            :token="sheetToken"
            :full-sheet="sheetFull"
            :can-control="!!sheetToken && canControl(sheetToken)"
            :show-hp="!!sheetToken && hpVisible(sheetToken, canControl(sheetToken))"
            :combat-busy="combatBusy"
            :sheet="sheet"
            :loading="sheetLoading"
            :rolling="rolling"
            :test-rule="table.system.testRule"
            :is-master="isMaster"
            :is-mine="sheetToken?.ownerId === myId"
            :owner-name="sheetToken ? ownerName(sheetToken.ownerId) : undefined"
            :creature="sheetCreature"
            :npc="sheetNpc"
            :npc-fields="table.system.npcFields"
            :battle="sheetBattle"
            @close="panel = null"
            @update="(input) => sheetToken && updateToken(sheetToken.id, input)"
            @death="(dead) => sheetToken && setDeath(sheetToken.id, dead)"
            @battle="(join) => sheetToken && setInBattle(sheetToken.id, join)"
            @center="sheetToken && centerOnToken(sheetToken)"
            @duplicate="sheetToken && copyToken(sheetToken)"
            @remove="sheetToken && removeToken(sheetToken)"
            @attack="(a) => sheetToken && creatureAttack(sheetToken, a)"
            @ability="(a, upgrade) => sheetToken && creatureAbility(sheetToken, a, upgrade)"
            @roll-proficiency="rollProficiency"
            @roll-attribute="rollAttribute"
            @roll-field="rollSheetField"
            @roll-list="rollSheetList"
            @sheet-resource="updateSheetResource"
            @sheet-status="updateSheetStatus"
            @use-skill="useSkill"
            @roll-macro="(macroId) => sheetToken && roll({ tokenId: sheetToken.id, macroId })"
            @add-macro="addMacro"
            @remove-macro="removeMacro"
            @save-inventory="saveInventory"
            @hit="(input) => sheetToken && hitToken(sheetToken.id, input)"
            @add-effect="(input) => sheetToken && addEffect(sheetToken.id, input)"
            @remove-effect="(effectId) => sheetToken && removeEffect(sheetToken.id, effectId)"
          />
          <!-- Mesa com as abas Jogadores e Mesa (o atalho J abre a aba Jogadores) -->
          <TableSettingsPanel
            v-else-if="tablePanelOpen"
            v-model:tab="tableTab"
            :table="table"
            :is-master="isMaster"
            :saving="busy"
            :members="table.members"
            :tokens="table.board.tokens"
            :online="online"
            :invite-code="table.inviteCode"
            @close="panel = null"
            @save="updateTable"
            @delete="dialog = 'delete'"
            @leave="dialog = 'leave'"
            @copy-invite="copyInvite"
            @regenerate="dialog = 'regenerate'"
            @remove="(m) => (removeTarget = m)"
          />
          <CampaignPanel
            v-else-if="panel === 'campaign'"
            v-model:tab="campaignTab"
            :is-master="isMaster"
            :my-id="myId"
            :unseen="newContents"
            :journal="journal"
            :journal-loading="journalLoading"
            :journal-has-older="journalHasOlder"
            :contents="contents"
            :members="table.members"
            :loading="contentsLoading"
            :busy="busy"
            @close="panel = null"
            @create="createContent"
            @update="updateContent"
            @remove="removeContent"
            @upload-image="uploadContentImage"
            @remove-image="removeContentImage"
            @journal-create="addJournalEntry"
            @journal-update="updateJournalEntry"
            @journal-remove="removeJournalEntry"
            @journal-older="loadOlderJournal"
          />
          <ScenesPanel
            v-else-if="panel === 'scenes' && isMaster"
            :scenes="table.scenes"
            :viewing-id="table.board.sceneId"
            :busy="busy"
            :players="scenePlayers"
            @close="panel = null"
            @view="viewScene"
            @activate="activateScene"
            @assign="assignPlayers"
            @create="createScene"
            @rename="renameScene"
            @remove="removeScene"
          />
          <HelpPanel v-else-if="panel === 'help'" v-model:topic="helpTopic" @close="panel = null" />

          <!-- Meio: o mapa ocupa o espaço que sobra (cresce e encolhe com os painéis) -->
          <div class="relative min-w-0 flex-1 sm:min-w-80" data-testid="table-map">
            <TableCanvas
              ref="board"
              v-model:camera="camera"
              v-model:selected="selectedToken"
              v-model:selection="selection"
              :multi-select="multiSelect"
              :tokens="table.board.tokens"
              :drawings="table.board.drawings"
              :tool="tool"
              :draw-shape="drawShape"
              :draw-color="drawColor"
              :draw-width="drawWidth"
              :is-master="isMaster"
              :can-control="canControl"
              :can-erase="canErase"
              :background="table.board.background"
              :show-grid="table.board.showGrid"
              :fog="table.board.fog"
              :fog-reveal="fogReveal"
              :fog-brush="fogBrush"
              :walls="table.board.walls"
              :vision-areas="visionAreas"
              :explored="table.board.explored"
              :hidden-token-ids="hiddenTokenIds"
              :rulers="remoteRulers"
              :current-token-id="combat?.currentTokenId ?? null"
              :vision-preview="visionPreview"
              :aim-targets="aimTargets"
              :aim-mark="enlisting ? 'join' : 'target'"
              @move="(id, cell) => updateToken(id, cell)"
              @move-group="moveGroup"
              @resize="(id, size) => updateToken(id, { size })"
              @move-map="moveMap"
              @fog="onFogShape"
              @add-wall="addWall"
              @remove-wall="removeWall"
              @draw="addDrawing"
              @erase="eraseDrawing"
              @blocked="toast.error('Essa casa já está ocupada')"
              @ruler="(line) => sendRuler(line && { sceneId: table!.board.sceneId, ...line })"
              @open="openSheetFor"
              @aim="aimAt"
            />

            <!-- Tudo abaixo flutua sobre o mapa (cliques passam pelos espaços vazios) -->
            <div class="pointer-events-none absolute inset-0">
              <!--
                Em cima: os avisos do Mestre à esquerda e a batalha no canto da direita (pedido
                do autor em 2026-12-14); no celular, a batalha fica em cima dos avisos.
              -->
              <div class="absolute inset-x-3 top-3 flex flex-col-reverse items-end gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div class="flex w-full min-w-0 flex-col items-start gap-2 sm:w-auto">
              <!-- Mestre vendo uma cena que não é a principal (cada jogador continua na sua) -->
              <div
                v-if="previewing"
                class="pointer-events-auto flex max-w-full flex-wrap items-center gap-2 rounded-lg border border-accent/60 bg-hud px-3 py-2 text-sm text-fg shadow-lg sm:max-w-md"
                role="status"
                data-testid="scene-preview"
              >
                <AppIcon name="map" :size="16" class="text-accent" />
                <span class="min-w-0 flex-1">
                  Você está em <strong>{{ table.board.sceneName }}</strong>. Nela: <strong>{{ viewedScenePlayers }}</strong>.
                </span>
                <BaseButton size="sm" :disabled="busy" @click="activateScene(table.board.sceneId)">Mostrar a todos</BaseButton>
                <BaseButton size="sm" variant="ghost" :disabled="busy" @click="viewScene(activeScene!.id)">Voltar à principal</BaseButton>
              </div>

              <!-- Mestre vendo a névoa como os jogadores (para testar a visão e as paredes) -->
              <div
                v-if="fogPreviewIds"
                class="pointer-events-auto flex max-w-full flex-wrap items-center gap-2 rounded-lg border border-info/60 bg-hud px-3 py-2 text-sm text-fg shadow-lg sm:max-w-md"
                role="status"
                data-testid="fog-preview-banner"
              >
                <AppIcon name="users" :size="16" class="text-info" />
                <span class="min-w-0 flex-1">
                  Vendo como jogador{{ selected ? `: pela peça ${selected.name}` : ': pelas peças dos personagens' }}. Mova as peças para testar.
                </span>
                <BaseButton size="sm" variant="ghost" @click="fogPreview = false">Sair</BaseButton>
              </div>

              <!-- Vida na mesa (pedido do autor em 2026-12-24): retratos com Vida e Centelha, sem fundo; tocar escolhe ou mira -->
              <PartyHud
                v-model:open="hudOpen"
                :tokens="table.board.tokens"
                :hidden-ids="hiddenTokenIds"
                :members="table.members"
                :my-id="myId"
                :can-control="canControl"
                :selected-ids="pickedIds"
                :targets="aimTargets"
                :current-token-id="combat?.currentTokenId ?? null"
                :hitting="hitting !== null"
                :end-turn-id="canEndMyTurn ? (combat?.currentTokenId ?? null) : null"
                :combat="combat"
                :test-rule="table.system.testRule"
                :is-master="isMaster"
                :starting="enlisting !== null"
                :mark="enlisting ? 'join' : 'target'"
                :battle-busy="busyKey === 'battle'"
                @pick="pickFromHud"
                @hit-mode="toggleHitting"
                @battle-mode="toggleEnlisting"
                @move="moveInBattle"
                @end-turn="endTurn"
                @end-visible="(visible) => (hudEndShown = visible)"
              />
              </div>
              <BattleBar
                v-if="combat"
                class="tips-down shrink-0"
                :combat="combat"
                :tokens="table.board.tokens"
                :can-end="canEndMyTurn && !hudEndShown"
                :is-master="isMaster"
                :my-id="myId"
                :busy="busyKey === 'battle'"
                @end-turn="endTurn"
                @roll="rollInitiative"
                @finish="finishInitiative"
                @next-round="nextRound"
                @end-battle="dialog = 'battle'"
              />
              </div>

              <!-- Dados rolando no meio da mesa (de qualquer pessoa): em 3D (Configurações → Mesa) ou desenhados -->
              <Dice3DOverlay v-if="dice3DOn" :roll="dice3DRoll" @failed="dice3DFailed = true" />
              <DiceRollOverlay
                v-if="diceShow"
                :show="diceShow"
                :still="diceStill && !diceShow.dice3d"
                :motion="motionAllowed"
                @close="hideDice"
                @motion="showDiceMotion"
              />

              <!-- Embaixo: seleção de várias peças, a Visão da peça (Mestre, com névoa) e as ferramentas -->
              <div class="absolute inset-x-3 bottom-3 flex flex-col items-center gap-2 sm:items-stretch">
                <!-- Habilidade com alvos: tocar nas peças afetadas e "Usar" (no lugar das ferramentas) -->
                <SkillAimBar
                  v-if="aiming"
                  :skill-name="aiming.upgrade ? `${aiming.skill.name} (aprimorada)` : aiming.skill.name"
                  :count="aiming.targets.length"
                  :summary="aimingUse ? targetingSummary(aimingUse) : undefined"
                  :busy="rolling"
                  @cancel="stopAiming"
                  @confirm="confirmAim"
                />
                <!-- Dano e cura em várias peças: tocar nos alvos (no mapa ou na Vida) e aplicar em todos -->
                <HitBar
                  v-else-if="hitting"
                  :count="hitting.targets.length"
                  :busy="combatBusy"
                  @hit="hitMany"
                  @clear="hitting = { ...hitting, targets: [] }"
                  @close="stopHitting"
                />
                <!-- Começar a batalha (Mestre): as peças vivas já vêm marcadas; tocar tira ou põe -->
                <BattleStartBar
                  v-else-if="enlisting"
                  :count="enlisting.targets.length"
                  :busy="busyKey === 'battle'"
                  @cancel="stopEnlisting"
                  @confirm="confirmEnlisting"
                />
                <!--
                  Seleção de várias peças. No celular, "Selecionar várias" faz o papel do Ctrl; no
                  computador (Ctrl/Shift ou o retângulo), a barra só aparece com mais de uma escolhida.
                -->
                <div
                  v-if="!picking && tool === 'move' && (selected || multiSelect)"
                  class="hud pointer-events-auto flex max-w-full flex-wrap items-center gap-1 rounded-lg px-2 py-1 text-sm shadow-lg sm:self-start"
                  :class="selection.length <= 1 && !multiSelect && 'sm:hidden'"
                  role="status"
                  data-testid="selection-bar"
                >
                  <span v-if="selection.length > 1 || multiSelect" class="hud-text px-1.5" data-testid="selection-count">
                    {{ selection.length > 1 ? `${selection.length} peças selecionadas` : 'Toque nas peças para escolher' }}
                  </span>
                  <button
                    type="button"
                    class="hud-btn flex items-center gap-1.5 rounded-md px-2 py-1"
                    :class="multiSelect ? 'hud-btn-on' : 'sm:hidden'"
                    :aria-pressed="multiSelect"
                    data-testid="multi-select"
                    @click="multiSelect = !multiSelect"
                  >
                    <AppIcon :name="multiSelect ? 'check' : 'square'" :size="14" />
                    {{ multiSelect ? 'Pronto' : 'Selecionar várias' }}
                  </button>
                  <button
                    v-if="selection.length > 1"
                    type="button"
                    class="hud-btn flex items-center gap-1.5 rounded-md px-2 py-1"
                    data-testid="selection-clear"
                    @click="clearSelection"
                  >
                    <AppIcon name="x" :size="14" />
                    Soltar
                  </button>
                </div>
                <!-- Visão (o Mestre define; só com a névoa ligada): a barra ---°---°--- em cima das ferramentas -->
                <TokenVisionPicker
                  v-if="!picking && isMaster && table.board.fog.enabled && selected && selection.length <= 1"
                  class="sm:self-center"
                  :vision="selected.vision"
                  :name="selected.name"
                  @change="(vision) => updateToken(selected!.id, { vision })"
                  @preview="(vision) => (previewVision = vision)"
                  @preview-end="previewVision = undefined"
                />
                <!-- Sua vez, no celular: o botão com o nome, perto do polegar (no computador, o ícone fica no HUD de Vida) -->
                <button
                  v-if="canEndMyTurn && !picking"
                  type="button"
                  class="pointer-events-auto flex items-center gap-2 rounded-full bg-accent-bg py-2.5 pr-5 pl-4 text-sm font-bold text-on-accent shadow-lg hover:bg-accent-bg-hover focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60 sm:hidden"
                  :disabled="busyKey === 'battle'"
                  data-testid="mobile-end-turn"
                  @click="endTurn"
                >
                  <AppIcon :name="END_TURN.icon" :size="20" />
                  {{ END_TURN.label }}
                </button>
                <BoardToolbar
                  v-if="!picking"
                  v-model:tool="tool"
                  v-model:shape="drawShape"
                  v-model:color="drawColor"
                  v-model:width="drawWidth"
                  v-model:fog-reveal="fogReveal"
                  v-model:fog-brush="fogBrush"
                  v-model:fog-preview="fogPreview"
                  class="sm:self-center"
                  :is-master="isMaster"
                  :background="table.board.background"
                  :show-grid="table.board.showGrid"
                  :map-busy="busyKey === 'map'"
                  :fog-enabled="table.board.fog.enabled"
                  :wall-count="table.board.walls.length"
                  :can-undo="undoStack.length > 0"
                  @undo="undoDrawing"
                  @zoom="zoom"
                  @fit="fitAll"
                  @clear="dialog = 'clear'"
                  @upload="uploadMap"
                  @resize="resizeMap"
                  @toggle-grid="adjustScene({ showGrid: !table.board.showGrid })"
                  @remove-map="dialog = 'map'"
                  @toggle-fog="updateFog({ enabled: !table.board.fog.enabled })"
                  @reset-fog="dialog = 'fog'"
                  @clear-walls="dialog = 'walls'"
                />
              </div>

              <!-- Dica para quem chega sem peças -->
              <p
                v-if="table.board.tokens.length === 0 && !panel"
                class="pointer-events-auto absolute top-6 left-1/2 w-[min(28rem,calc(100%-1.5rem))] -translate-x-1/2 rounded-lg border border-line bg-surface/95 px-4 py-3 text-center text-sm text-fg shadow-lg"
              >
                A mesa está vazia. Abra <button type="button" class="font-semibold text-accent underline" @click="panel = 'pieces'">Peças</button>
                para colocar o seu personagem{{ isMaster ? ' ou uma criatura' : '' }}.
                <span class="mt-1 block text-fg-muted">
                  Primeira vez? Veja a <button type="button" class="font-semibold text-accent underline" @click="togglePanel('help')">Ajuda</button>.
                </span>
              </p>
            </div>
          </div>

          <!-- Direita: chat e dados (no computador grande, fica aberto junto com o painel da esquerda) -->
          <ChatPanel
            v-if="chatOpen"
            :messages="messages"
            :my-id="myId"
            :rollers="rollers"
            :has-older="hasOlder"
            :loading-older="loadingOlder"
            :sending="rolling"
            :quick-rolls="table.system.quickRolls"
            :members="table.members"
            @close="chatOpen = false"
            @load-older="loadOlder"
            @send="sendChat"
            @roll="roll"
          />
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

        <BaseModal
          v-if="dialog === 'battle'"
          size="sm"
          title="Finalizar batalha"
          description="A fila de turnos some para todos. As peças, a Vida e os efeitos continuam como estão."
          @close="dialog = null"
        >
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="endBattle">Finalizar</BaseButton>
          </template>
        </BaseModal>

        <BaseModal v-if="dialog === 'clear'" size="sm" title="Limpar desenhos" description="Todos os desenhos do tabuleiro serão apagados, para todos." @close="dialog = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="clearDrawings">Limpar</BaseButton>
          </template>
        </BaseModal>

        <BaseModal v-if="dialog === 'map'" size="sm" title="Tirar o mapa" description="O mapa de fundo sai do tabuleiro, para todos. As peças e os desenhos continuam onde estão." @close="dialog = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="removeMap">Tirar</BaseButton>
          </template>
        </BaseModal>

        <BaseModal
          v-if="dialog === 'walls'"
          size="sm"
          title="Tirar todas as paredes"
          description="As paredes desta cena deixam de bloquear a visão das peças."
          @close="dialog = null"
        >
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" @click="clearWalls">Tirar todas</BaseButton>
          </template>
        </BaseModal>

        <BaseModal v-if="dialog === 'fog'" size="sm" title="Cobrir tudo" description="A névoa volta a cobrir a cena inteira. O que foi revelado fica escondido de novo." @close="dialog = null">
          <template #footer>
            <BaseButton variant="secondary" class="flex-1" @click="dialog = null">Cancelar</BaseButton>
            <BaseButton variant="danger" class="flex-1" :loading="busy" @click="resetFog">Cobrir tudo</BaseButton>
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
import type { EditableStatus } from '@/domain/editable-status'
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import BoardToolbar from '@/components/table/BoardToolbar.vue'
import CampaignPanel, { type CampaignTab } from '@/components/table/CampaignPanel.vue'
import ChatPanel from '@/components/table/ChatPanel.vue'
import HelpPanel from '@/components/table/HelpPanel.vue'
import DiceRollOverlay, { type DiceShow } from '@/components/table/DiceRollOverlay.vue'
import Dice3DOverlay from '@/components/table/Dice3DOverlay.vue'
import SheetPanel from '@/components/table/SheetPanel.vue'
import PiecesPanel from '@/components/table/PiecesPanel.vue'
import BattleBar from '@/components/table/BattleBar.vue'
import BattleStartBar from '@/components/table/BattleStartBar.vue'
import { canEndTurn, defaultCombatants, END_TURN, myTurnStarted } from '@/domain/battle'
import ScenesPanel from '@/components/table/ScenesPanel.vue'
import { namesLabel, playersIn, tablePlayers } from '@/domain/scenes'
import type { PanelBadge } from '@/components/table/TablePanelBar.vue'
import TableTopBar from '@/components/table/TableTopBar.vue'
import TableCanvas, { type BoardTool } from '@/components/table/TableCanvas.vue'
import { copyPasteShortcut, isDoubleTap, toggleInSelection, tokensToPaste, type TokenMove, type TokenTap } from '@/domain/selection'
import TableSettingsPanel from '@/components/table/TableSettingsPanel.vue'
import TokenVisionPicker from '@/components/table/TokenVisionPicker.vue'
import SkillAimBar from '@/components/table/SkillAimBar.vue'
import HitBar from '@/components/table/HitBar.vue'
import PartyHud from '@/components/table/PartyHud.vue'
import { readHudOpen } from '@/domain/party-hud'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { charactersApi } from '@/api/characters.api'
import { creaturesApi } from '@/api/creatures.api'
import { npcsApi } from '@/api/npcs.api'
import { tablePlayApi, tablesApi } from '@/api/tables.api'
import { inviteLink } from '@/domain/table'
import { pieceListToReload, SHEET_RELOAD_DELAY_MS, shouldReloadSheet } from '@/domain/sheet-sync'
import { tableFieldValue } from '@/domain/system-sheet'
import { charactersOfSystem } from '@/domain/systems'
import { fitsTableWorld } from '@/domain/worlds'
import {
  canControlToken,
  hpVisible,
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
import { initialPlacement, mapFileError, patchScene, resizeAround, snapToCells, type MapPlacement } from '@/domain/board-map'
import { canEraseDrawing, DRAW_COLORS, DRAW_WIDTHS } from '@/domain/drawing'
import { isTypingTarget, isUndoShortcut, pushUndo, replaceUndoId, type DrawingUndo } from '@/domain/drawing-history'
import type { RulerLine } from '@/domain/ruler'
import { readImageAspect } from '@/utils/image'
import { RESULT_MS, rollFaces, rollLines, TUMBLE_MS } from '@/domain/dice-tray'
import { allIn3D, dice3DSettleMs, toDice3D, type Die3D } from '@/domain/dice-3d'
import { skillUseProblem } from '@/domain/skill-use'
import { skillTargetUse, targetingSummary, toggleTarget } from '@/domain/skill-targeting'
import { isBrush, pushFogShape } from '@/domain/fog'
import { newlyRevealed } from '@/domain/contents'
import { appendOlder, JOURNAL_LIMITS, upsertEntry } from '@/domain/journal'
import type { ContentUpdateInput, JournalEntry, JournalInput, TableContent } from '@/types/campaign.types'
import { topicForPanel, type TutorialTopicId } from '@/domain/tutorial'
import {
  BAR_PANEL_IDS,
  barPanelOf,
  isPanelTab,
  isSheetTab,
  isTableTab,
  MASTER_ONLY_PANELS,
  nextPanel,
  PANEL_LABELS,
  pinnedStorageKey,
  readPinned,
  type PanelRole,
  type SheetTab,
  type TableTab,
  type TablePanelId,
} from '@/domain/table-panels'
import { useTableRealtime, type RemoteRuler } from '@/composables/useTableRealtime'
import { useFogVision } from '@/composables/useFogVision'
import { useReducedMotion } from '@/composables/useReducedMotion'
import type { Segment } from '@/domain/vision'
import { useAuthStore } from '@/stores/auth.store'
import { useShortcutsStore } from '@/stores/shortcuts.store'
import { useDice3DStore } from '@/stores/dice3d.store'
import { actionFor, comboFromEvent } from '@/domain/shortcuts'
import { useToast } from '@/composables/useToast'
import type { CharacterAttributes, CharacterSummary } from '@/types/character.types'
import type { Creature, CreatureAbility, CreatureAttack } from '@/types/creature.types'
import type { Npc } from '@/types/npc.types'
import { formulaIn } from '@/domain/bestiary'
import { pulseUseLabel, pulseUseProblem } from '@/domain/combat-sheet'
import type { TestMode } from '@/domain/test-rules'
import type { ChatMessage, RollInput, SheetSkill, TableSheet } from '@/types/play.types'
import type {
  FogInput,
  FogShape,
  Wall,
  BoardCombat,
  BoardDrawing,
  BoardScene,
  BoardToken,
  DrawingInput,
  DrawingShape,
  EffectInput,
  PlaceTokenInput,
  TableDetail,
  TableInput,
  TableMember,
  TokenHitInput,
  TokenUpdateInput,
} from '@/types/table.types'

type Panel = Exclude<TablePanelId, 'chat'>
const PANEL_ICONS: Record<TablePanelId, IconName> = {
  pieces: 'layers',
  sheet: 'scroll',
  skills: 'sparkles',
  inventory: 'backpack',
  combat: 'shield',
  chat: 'message',
  players: 'users',
  campaign: 'book',
  scenes: 'map',
  table: 'settings',
  help: 'help',
}
/** Menus da barra de cima e de "Mais" (Habilidades e Inventário ficam dentro da Ficha). */
const PANELS: { value: TablePanelId; label: string; icon: IconName; masterOnly?: boolean }[] = BAR_PANEL_IDS.map((value) => ({
  value,
  label: PANEL_LABELS[value],
  icon: PANEL_ICONS[value],
  masterOnly: MASTER_ONLY_PANELS.includes(value),
}))

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const table = ref<TableDetail | null>(null)
const myCharacters = ref<CharacterSummary[]>([])
/** Fichas são separadas por sistema e por mundo: só as do sistema da mesa (e do mundo dela, ou sem mundo) entram nela. */
const tableCharacters = computed(() =>
  table.value ? charactersOfSystem(myCharacters.value, table.value.system).filter((c) => fitsTableWorld(table.value?.world?.id, c)) : [],
)
const loading = ref(true)
const error = ref('')
const busy = ref(false)
const busyKey = ref<string | null>(null)
const dialog = ref<'delete' | 'leave' | 'regenerate' | 'clear' | 'map' | 'fog' | 'walls' | 'battle' | null>(null)
const removeTarget = ref<TableMember | null>(null)
const panel = ref<Panel | null>(null)

const tableId = computed(() => Number(route.params.id))
const isMaster = computed(() => table.value?.myRole === 'MESTRE')
/** Cenas só aparecem para o Mestre. */
const visiblePanels = computed(() => PANELS.filter((p) => !p.masterOnly || isMaster.value))

/** Menus fixados na barra de cima (cada um escolhe; vale para o papel, Mestre ou jogador). */
const panelRole = computed<PanelRole>(() => (isMaster.value ? 'master' : 'player'))
const pinnedByRole = ref<Partial<Record<PanelRole, TablePanelId[]>>>({})
const pinnedPanels = computed<TablePanelId[]>({
  get: () => pinnedByRole.value[panelRole.value] ?? readPinned(localStorage.getItem(pinnedStorageKey(panelRole.value)), panelRole.value),
  // Só grava quando a pessoa muda (quem nunca mexeu acompanha o padrão)
  set(pinned) {
    pinnedByRole.value = { ...pinnedByRole.value, [panelRole.value]: pinned }
    localStorage.setItem(pinnedStorageKey(panelRole.value), JSON.stringify(pinned))
  },
})

/** Avisos nos menus: mensagens novas, conteúdos revelados e quem está na mesa. */
const panelBadges = computed(() => {
  const badges: Partial<Record<TablePanelId, PanelBadge>> = {}
  if (unread.value > 0) badges.chat = { text: unread.value > 9 ? '9+' : String(unread.value), label: `${unread.value} mensagens novas`, tone: 'danger' }
  if (newContents.value > 0) {
    badges.campaign = { text: newContents.value > 9 ? '9+' : String(newContents.value), label: `${newContents.value} conteúdos revelados`, tone: 'accent' }
  }
  // Quem está online: na Mesa (a aba Jogadores fica nela)
  if (online.value.length > 1) badges.table = { text: String(online.value.length), label: `${online.value.length} pessoas na mesa agora`, tone: 'success' }
  return badges
})
const myId = computed(() => authStore.user?.id)

// ── Tabuleiro: câmera, ferramentas e seleção ────────────────
const board = useTemplateRef<{ size: { width: number; height: number }; mapAspect: number }>('board')
const camera = ref<Camera>({ x: 0, y: 0, scale: ZOOM.default })
const tool = ref<BoardTool>('move')
const drawShape = ref<DrawingShape>('free')
const drawColor = ref<string>(DRAW_COLORS[0].value)
const drawWidth = ref<number>(DRAW_WIDTHS[1].value)
const selectedToken = ref<number | null>(null)
const selected = computed(() => table.value?.board.tokens.find((t) => t.id === selectedToken.value) ?? null)
/** Seleção de várias peças (Ctrl/Shift + clique, retângulo, ou o modo "Selecionar várias"). */
const selection = ref<number[]>([])
const multiSelect = ref(false)

function clearSelection() {
  selection.value = []
  selectedToken.value = null
  multiSelect.value = false
}

/** As peças escolhidas (uma ou várias). */
const pickedIds = computed<number[]>(() => (selection.value.length ? selection.value : selectedToken.value !== null ? [selectedToken.value] : []))

/** Escolhe estas peças, como o toque no mapa: uma vira a seleção simples; várias, a múltipla. */
function pickTokens(ids: number[]) {
  if (ids.length <= 1) {
    selection.value = []
    selectedToken.value = ids[0] ?? null
    return
  }
  selection.value = ids
  if (selectedToken.value === null || !ids.includes(selectedToken.value)) selectedToken.value = ids[0]!
}

/** HUD de Vida aberto (lembrado no aparelho, `domain/party-hud.ts`). */
const hudOpen = ref(readHudOpen(window.localStorage))
/** O botão de finalizar a ação está à vista no HUD (então a barra da batalha não repete o dela). */
const hudEndShown = ref(false)

/** Último toque num retrato do HUD de Vida (para o toque duplo). */
let hudTap: TokenTap | null = null

/**
 * Toque num retrato do HUD de Vida: igual ao toque na peça do mapa (escolhe; outro toque solta;
 * dois toques abrem a Ficha; Ctrl/Shift ou "Selecionar várias" juntam). Mirando, põe ou tira dos alvos.
 */
function pickFromHud(id: number, add: boolean) {
  if (aimTargets.value) return aimAt(id)
  const now = { id, at: performance.now() }
  if (isDoubleTap(hudTap, now)) {
    hudTap = null
    pickTokens([id])
    openSheetFor(id)
    return
  }
  hudTap = now
  if (add || multiSelect.value) return pickTokens(toggleInSelection(pickedIds.value, id))
  pickTokens(selectedToken.value === id && pickedIds.value.length === 1 ? [] : [id])
}

/** (Mestre) Raio da visão em prévia na barra da Visão (`undefined` = nenhum). */
const previewVision = ref<number | null | undefined>(undefined)
const visionPreview = computed(() =>
  selected.value && previewVision.value !== undefined ? { tokenId: selected.value.id, vision: previewVision.value } : null,
)

// Sem peça principal, não há seleção; peças que saíram do tabuleiro saem da seleção
watch(selectedToken, (id) => {
  previewVision.value = undefined
  if (id === null) selection.value = []
})
watch(
  () => table.value?.board.tokens,
  (tokens) => {
    if (!selection.value.length) return
    const ids = new Set((tokens ?? []).map((t) => t.id))
    const kept = selection.value.filter((id) => ids.has(id))
    if (kept.length !== selection.value.length) selection.value = kept.length > 1 ? kept : []
  },
)
// Trocar de ferramenta encerra o modo de escolher várias
watch(tool, (value) => {
  if (value !== 'move') multiSelect.value = false
})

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

/**
 * Visual Moderno da Mesa (`html.vtt` em main.css): as cores mudam só enquanto a mesa
 * está aberta. Entra já na montagem, para o mapa desenhar a grade com as cores certas.
 */
document.documentElement.classList.add('vtt')
onBeforeUnmount(() => document.documentElement.classList.remove('vtt'))

/** Telas grandes: o chat fica aberto junto com outro painel (lado a lado). */
const wide = window.matchMedia('(min-width: 1024px)')
const isWide = ref(wide.matches)
const onWideChange = (e: MediaQueryListEvent) => (isWide.value = e.matches)
wide.addEventListener('change', onWideChange)
onBeforeUnmount(() => wide.removeEventListener('change', onWideChange))

/**
 * Chat e dados, à direita. Abre sozinho no computador grande (lg), onde fica junto com
 * o painel da esquerda; em telas menores, um painel por vez (ver `togglePanel`).
 */
const chatOpen = ref(false)

/** Tema da Ajuda: o do painel/ferramenta em uso quando ela foi aberta. */
const helpTopic = ref<TutorialTopicId>('board')

function togglePanel(value: Panel | 'chat') {
  if (value === 'help' && panel.value !== 'help') {
    helpTopic.value = topicForPanel(panel.value ?? (chatOpen.value ? 'chat' : null), tool.value)
  }
  if (value === 'chat') {
    chatOpen.value = !chatOpen.value
    if (chatOpen.value && !isWide.value) panel.value = null
    return
  }
  panel.value = nextPanel(panel.value, value)
  if (panel.value && !isWide.value) chatOpen.value = false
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
async function placeToken(
  input: { characterId: number } | { name: string; maxHp: number } | { creatureId: number; name: string } | { npcId: number; name: string },
  key: string,
) {
  const { width, height } = viewport()
  const cell = cellAt(screenToWorld(camera.value, width / 2, height / 2))
  // Criaturas e NPCs com o mesmo nome ganham número ("Lobo 2"), para o Mestre diferenciar
  if ('name' in input) input = { ...input, name: nextCreatureName(input.name, table.value?.board.tokens ?? []) }
  busyKey.value = key
  try {
    const { data } = await tablesApi.placeToken(tableId.value, { ...input, ...cell, ...sceneParam() } as PlaceTokenInput)
    setTokens((tokens) => upsertById(tokens, data))
    selectedToken.value = data.id
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível colocar a peça.')
  } finally {
    busyKey.value = null
  }
}

/** Muda posição e/ou Vida/Centelha na hora (otimista) e confirma na API; se falhar, volta. */
/** Muda a peça (mostra na hora; volta se o servidor recusar). `true` = salvou. */
async function updateToken(id: number, input: TokenUpdateInput): Promise<boolean> {
  const before = table.value?.board.tokens.find((t) => t.id === id)
  if (!before) return false
  setTokens((tokens) => patchToken(tokens, id, input as Partial<BoardToken>))
  markPending(id, 1)
  try {
    const { data } = await tablesApi.updateToken(tableId.value, id, input)
    if (pendingTokens.get(id) === 1) setTokens((tokens) => upsertById(tokens, data))
    return true
  } catch (err) {
    setTokens((tokens) => upsertById(tokens, before))
    toast.error(err instanceof Error ? err.message : 'Não foi possível mudar a peça.')
    return false
  } finally {
    markPending(id, -1)
  }
}

/** Solta várias peças juntas: mostra na hora, o servidor confere tudo de uma vez (todas ou nenhuma). */
async function moveGroup(moves: TokenMove[]) {
  const ids = moves.map((m) => m.id)
  const before = table.value?.board.tokens.filter((t) => ids.includes(t.id)) ?? []
  setTokens((tokens) => moves.reduce((acc, m) => patchToken(acc, m.id, { x: m.x, y: m.y }), tokens))
  ids.forEach((id) => markPending(id, 1))
  try {
    const { data } = await tablesApi.moveTokens(tableId.value, moves)
    setTokens((tokens) => data.reduce((acc, token) => (pendingTokens.get(token.id) === 1 ? upsertById(acc, token) : acc), tokens))
  } catch (err) {
    setTokens((tokens) => before.reduce((acc, token) => upsertById(acc, token), tokens))
    toast.error(err instanceof Error ? err.message : 'Não foi possível mover as peças.')
  } finally {
    ids.forEach((id) => markPending(id, -1))
  }
}

// ── Combate (dano/cura e efeitos: o servidor calcula, a resposta traz a peça pronta) ──

const combatBusy = ref(false)

async function combatAction(id: number, action: () => Promise<{ data: BoardToken }>, failure: string) {
  combatBusy.value = true
  markPending(id, 1)
  try {
    const { data } = await action()
    setTokens((tokens) => upsertById(tokens, data))
  } catch (err) {
    toast.error(err instanceof Error ? err.message : failure)
  } finally {
    markPending(id, -1)
    combatBusy.value = false
  }
}

function hitToken(id: number, input: TokenHitInput) {
  return combatAction(id, () => tablesApi.hitToken(tableId.value, id, input), input.kind === 'DANO' ? 'Não foi possível aplicar o dano.' : 'Não foi possível curar.')
}

/**
 * Dano e cura em várias peças (pedido do autor em 2026-12-24: "deixe mais dinâmica"): as peças
 * escolhidas no mapa ou no HUD de Vida e o painel que estava aberto (no celular, ele fecha e volta
 * depois). Os alvos ficam escolhidos para o próximo golpe. `null` = fora do modo.
 */
const hitting = ref<{ targets: number[]; panel: Panel | null } | null>(null)

const aliveIds = (ids: readonly number[]) => ids.filter((id) => table.value?.board.tokens.some((t) => t.id === id && !t.dead))

function startHitting(prefill: readonly number[] = []) {
  const panelBefore = aiming.value?.panel ?? enlisting.value?.panel ?? panel.value
  aiming.value = null
  enlisting.value = null
  hitting.value = { targets: aliveIds(prefill), panel: panelBefore }
  tool.value = 'move'
  if (window.matchMedia('(max-width: 639px)').matches) panel.value = null
}

function stopHitting() {
  const before = hitting.value
  hitting.value = null
  if (before?.panel && !panel.value) panel.value = before.panel
}

function toggleHitting() {
  if (hitting.value) stopHitting()
  else startHitting(pickedIds.value)
}

/** Aplica o dano (com o tipo) ou a cura em todos os alvos de uma vez; o servidor desconta a Defesa de cada um. */
async function hitMany(input: TokenHitInput) {
  const ids = aliveIds(hitting.value?.targets ?? [])
  if (!ids.length || combatBusy.value) return
  combatBusy.value = true
  ids.forEach((id) => markPending(id, 1))
  try {
    const results = await Promise.allSettled(ids.map((id) => tablesApi.hitToken(tableId.value, id, input)))
    const done = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value.data] : []))
    if (done.length) setTokens((tokens) => done.reduce((list, token) => upsertById(list, token), tokens))
    const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected')
    if (failed) {
      const reason = failed.reason instanceof Error ? failed.reason.message : 'tente de novo'
      toast.error(`${results.length - done.length} de ${results.length} peças não receberam: ${reason}`)
    }
  } finally {
    ids.forEach((id) => markPending(id, -1))
    combatBusy.value = false
  }
}

// Alvos que saíram do mapa (ou a cena mudou) saem do modo de dano e cura
watch(
  () => table.value?.board.tokens,
  (tokens) => {
    const current = hitting.value
    if (!current) return
    const kept = current.targets.filter((id) => tokens?.some((t) => t.id === id))
    if (kept.length !== current.targets.length) hitting.value = { ...current, targets: kept }
  },
)

function addEffect(id: number, input: EffectInput) {
  return combatAction(id, () => tablesApi.addEffect(tableId.value, id, input), 'Não foi possível pôr o efeito.')
}

function removeEffect(id: number, effectId: string) {
  return combatAction(id, () => tablesApi.removeEffect(tableId.value, id, effectId), 'Não foi possível tirar o efeito.')
}

/** (Mestre) A peça sem Vida morreu, ou volta à vida. O aviso sai no chat. */
function setDeath(id: number, dead: boolean) {
  return combatAction(id, () => tablesApi.setTokenDeath(tableId.value, id, dead), 'Não foi possível mudar a peça.')
}

/** Cópia da peça ao lado dela (criatura ou clone de personagem); o servidor copia tudo e numera o nome. */
/** Duplicar (na Ficha) uma peça: a cópia fica ao lado da original e já vem escolhida. */
function copyToken(token: BoardToken) {
  return duplicateTokens([token])
}

/** Duplica as peças, uma de cada vez (o servidor põe cada cópia na casa livre mais perto da original). */
async function duplicateTokens(tokens: BoardToken[]) {
  if (!tokens.length || busyKey.value === 'duplicate') return
  busyKey.value = 'duplicate'
  const copies: number[] = []
  try {
    for (const token of tokens) {
      const { data } = await tablesApi.copyToken(tableId.value, token.id)
      setTokens((list) => upsertById(list, data))
      copies.push(data.id)
    }
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível duplicar a peça.')
  } finally {
    busyKey.value = null
  }
  // As cópias ficam escolhidas (várias = seleção de várias)
  if (copies.length) {
    selection.value = copies.length > 1 ? copies : []
    selectedToken.value = copies[0]!
  }
}

// ── Ctrl+C / Ctrl+V: duplicar as peças escolhidas (pedido do autor em 2026-12-14) ──

/** Peças copiadas com Ctrl+C (o Ctrl+V duplica cada uma ao lado da original). */
let copiedTokenIds: number[] = []

function onCopyPasteKey(event: KeyboardEvent) {
  const action = copyPasteShortcut(event)
  if (!action || event.repeat || isTypingTarget(event.target) || dialog.value || !table.value) return
  // Texto marcado na tela (no chat, por exemplo): o Ctrl+C é do navegador
  if (action === 'copy' && window.getSelection()?.toString()) return
  const tokens = table.value.board.tokens
  if (action === 'copy') {
    const ids = selection.value.length ? selection.value : selectedToken.value !== null ? [selectedToken.value] : []
    const mine = tokensToPaste(ids, tokens, canControl)
    if (!mine.length) return
    event.preventDefault()
    copiedTokenIds = mine.map((t) => t.id)
    toast.info(mine.length > 1 ? `${mine.length} peças copiadas. Ctrl+V duplica.` : `${mine[0]!.name} copiada. Ctrl+V duplica.`)
    return
  }
  if (!copiedTokenIds.length) return
  event.preventDefault()
  const toPaste = tokensToPaste(copiedTokenIds, tokens, canControl)
  if (!toPaste.length) {
    toast.error('As peças copiadas não estão nesta cena.')
    return
  }
  void duplicateTokens(toPaste)
}
window.addEventListener('keydown', onCopyPasteKey)
onBeforeUnmount(() => window.removeEventListener('keydown', onCopyPasteKey))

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
  const temp: BoardDrawing = { ...input, id: --tempId, authorId: myId.value ?? 0, sceneId: table.value?.board.sceneId ?? 0 }
  setDrawings((drawings) => [...drawings, temp])
  undoStack.value = pushUndo(undoStack.value, { kind: 'draw', id: temp.id })
  try {
    const { data } = await tablesApi.addDrawing(tableId.value, { ...input, ...sceneParam() })
    setDrawings((drawings) => upsertById(withoutIds(drawings, [temp.id]), data))
    undoStack.value = replaceUndoId(undoStack.value, temp.id, data.id)
  } catch (err) {
    setDrawings((drawings) => withoutIds(drawings, [temp.id]))
    undoStack.value = undoStack.value.filter((e) => e.kind === 'clear' || e.id !== temp.id)
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar o desenho.')
  }
}

async function eraseDrawing(id: number) {
  const drawing = table.value?.board.drawings.find((d) => d.id === id)
  if (!drawing || id < 0) return
  setDrawings((drawings) => withoutIds(drawings, [id]))
  try {
    await tablesApi.removeDrawing(tableId.value, id)
    undoStack.value = pushUndo(undoStack.value, { kind: 'erase', id })
  } catch (err) {
    setDrawings((drawings) => upsertById(drawings, drawing))
    toast.error(err instanceof Error ? err.message : 'Não foi possível apagar o desenho.')
  }
}

function clearDrawings() {
  return run(async () => {
    await tablesApi.clearDrawings(tableId.value, table.value!.board.sceneId)
    setDrawings(() => [])
    undoStack.value = pushUndo(undoStack.value, { kind: 'clear' })
    dialog.value = null
    toast.info('Desenhos limpos. Ctrl+Z (ou Desfazer) traz de volta.')
  }, 'Não foi possível limpar os desenhos.')
}

// ── Batalha: fila de iniciativa, turnos e rodadas ──────────

/** Batalha da cena que estou vendo (`null` = nenhuma). */
const combat = computed(() => table.value?.board.combat ?? null)
/** A vez é de uma peça que eu controlo (ou sou o Mestre). */
const canEndMyTurn = computed(() => !!table.value && canEndTurn(combat.value, table.value.board.tokens, canControl))

function setCombat(next: BoardCombat | null) {
  if (!table.value) return
  const before = table.value.board.combat
  table.value.board.combat = next
  if (isMaster.value) return
  // Avisa o jogador quando a vez chega numa peça dele (o pedido da iniciativa já aparece na barra da batalha)
  const mine = myTurnStarted(before, next, table.value.board.tokens, myId.value)
  if (mine) toast.info(`Sua vez: ${mine.name}`)
}

/** Chama a API da batalha e mostra o resultado (o aviso em tempo real chega para os outros). `true` = deu certo. */
async function battleAction(action: () => Promise<{ data: BoardCombat }>, fallback = 'Não foi possível mudar a batalha.'): Promise<boolean> {
  if (busyKey.value === 'battle') return false
  busyKey.value = 'battle'
  try {
    setCombat((await action()).data)
    return true
  } catch (err) {
    toast.error(err instanceof Error ? err.message : fallback)
    return false
  } finally {
    busyKey.value = null
  }
}

/**
 * Começar a batalha (Mestre; desde 2026-12-24 sem o painel Batalha): o botão Batalha do HUD de Vida
 * liga a escolha de quem entra, com as peças vivas já marcadas; tocar (no mapa ou na Vida) tira ou
 * põe, e "Rolar iniciativa" começa. O painel que estava aberto volta depois (no celular, ele fecha).
 */
const enlisting = ref<{ targets: number[]; panel: Panel | null } | null>(null)

function startEnlisting() {
  if (!table.value || combat.value) return
  const panelBefore = aiming.value?.panel ?? hitting.value?.panel ?? panel.value
  aiming.value = null
  hitting.value = null
  enlisting.value = { targets: defaultCombatants(table.value.board.tokens), panel: panelBefore }
  tool.value = 'move'
  if (window.matchMedia('(max-width: 639px)').matches) panel.value = null
}

function stopEnlisting() {
  const before = enlisting.value
  enlisting.value = null
  if (before?.panel && !panel.value) panel.value = before.panel
}

function toggleEnlisting() {
  if (enlisting.value) stopEnlisting()
  else startEnlisting()
}

async function confirmEnlisting() {
  const ids = (enlisting.value?.targets ?? []).filter((id) => table.value?.board.tokens.some((t) => t.id === id))
  if (!ids.length) return
  if (await battleAction(() => tablesApi.startCombat(tableId.value, ids, sceneParam()), 'Não foi possível começar a batalha.')) stopEnlisting()
}

// A batalha começou (ou a cena mudou): a escolha de quem entra acaba
watch(
  () => combat.value !== null,
  (started) => {
    if (started && enlisting.value) stopEnlisting()
  },
)
watch(
  () => table.value?.board.sceneId,
  () => {
    if (enlisting.value) stopEnlisting()
  },
)

/** (Mestre) Arrastou um retrato no HUD: a peça vai para esta posição da fila. */
function moveInBattle(tokenId: number, position: number) {
  return battleAction(() => tablesApi.updateCombatant(tableId.value, tokenId, { position }, sceneParam()), 'Não foi possível mudar a fila.')
}

/** (Mestre) Na aba Combate da Ficha: a peça está na fila da batalha desta cena (`null` = sem batalha). */
const sheetBattle = computed<'in' | 'out' | null>(() => {
  const token = sheetToken.value
  if (!isMaster.value || !combat.value || !token) return null
  return combat.value.entries.some((e) => e.tokenId === token.id) ? 'in' : 'out'
})

/** (Mestre) Pôr na batalha (rola a iniciativa para entrar) ou tirar dela. */
function setInBattle(tokenId: number, join: boolean) {
  return join
    ? battleAction(() => tablesApi.addCombatant(tableId.value, tokenId, sceneParam()), 'Não foi possível pôr a peça na batalha.')
    : battleAction(() => tablesApi.removeCombatant(tableId.value, tokenId, sceneParam()), 'Não foi possível tirar a peça da batalha.')
}

/** Rola a iniciativa (no servidor) destas peças: o resultado vai para o chat e para a fila. */
function rollInitiative(tokenIds: number[]) {
  return battleAction(() => tablesApi.rollInitiative(tableId.value, tokenIds, sceneParam()), 'Não foi possível rolar a iniciativa.')
}

/** (Mestre) Não espera mais ninguém: o servidor rola pelo resto e a batalha começa. */
function finishInitiative() {
  return battleAction(() => tablesApi.finishInitiative(tableId.value, sceneParam()), 'Não foi possível definir a ordem.')
}

function endTurn() {
  const current = combat.value?.currentTokenId
  if (current == null) return
  return battleAction(() => tablesApi.endTurn(tableId.value, current, sceneParam()), 'Não foi possível finalizar a ação.')
}

function nextRound() {
  const round = combat.value?.round
  if (!round) return
  return battleAction(() => tablesApi.nextRound(tableId.value, round, sceneParam()), 'Não foi possível passar a rodada.')
}

function endBattle() {
  return run(async () => {
    await tablesApi.endCombat(tableId.value, sceneParam())
    setCombat(null)
    dialog.value = null
  }, 'Não foi possível finalizar a batalha.')
}

// ── Desfazer (Ctrl+Z) dos desenhos ──────────────────────────

/** O que você fez nesta cena com os desenhos, do mais antigo ao mais novo. */
const undoStack = ref<DrawingUndo[]>([])
let undoing = false

// Cada cena tem a sua pilha: trocar de cena (ou de mesa) começa do zero
watch(
  () => [tableId.value, table.value?.board.sceneId],
  () => (undoStack.value = []),
)

async function undoDrawing() {
  const entry = undoStack.value[undoStack.value.length - 1]
  const sceneId = table.value?.board.sceneId
  // Desenho ainda a caminho do servidor: espera ele chegar
  if (!entry || !sceneId || undoing || (entry.kind === 'draw' && entry.id < 0)) return
  undoStack.value = undoStack.value.slice(0, -1)
  undoing = true
  try {
    if (entry.kind === 'draw') {
      await tablesApi.removeDrawing(tableId.value, entry.id)
      setDrawings((drawings) => withoutIds(drawings, [entry.id]))
    } else if (entry.kind === 'erase') {
      const { data } = await tablesApi.restoreDrawing(tableId.value, entry.id)
      if (data.sceneId === table.value?.board.sceneId) setDrawings((drawings) => upsertById(drawings, data))
    } else {
      const { data } = await tablesApi.restoreClearedDrawings(tableId.value, sceneId)
      if (sceneId === table.value?.board.sceneId) setDrawings(() => data)
    }
  } catch (err) {
    toast.error(`Não deu para desfazer: ${err instanceof Error ? err.message : 'tente de novo.'}`)
  } finally {
    undoing = false
  }
}

function onUndoKey(event: KeyboardEvent) {
  if (!isUndoShortcut(event) || isTypingTarget(event.target) || dialog.value || !undoStack.value.length) return
  event.preventDefault()
  void undoDrawing()
}
window.addEventListener('keydown', onUndoKey)
onBeforeUnmount(() => window.removeEventListener('keydown', onUndoKey))

// ── Atalhos das abas (Configurações → Atalhos; regras em domain/shortcuts.ts) ──
const shortcutsStore = useShortcutsStore()

function onShortcutKey(event: KeyboardEvent) {
  if (event.repeat || event.defaultPrevented || isTypingTarget(event.target) || dialog.value) return
  const combo = comboFromEvent(event)
  const id = combo ? actionFor(shortcutsStore.shortcuts, combo) : null
  // Habilidades (H), Inventário (I) e Jogadores (J) não estão na barra, mas abrem a Ficha ou a Mesa nessa aba
  if (!id || !(isPanelTab(id) || visiblePanels.value.some((p) => p.value === id))) return
  event.preventDefault()
  togglePanel(id)
}
window.addEventListener('keydown', onShortcutKey)
onBeforeUnmount(() => window.removeEventListener('keydown', onShortcutKey))

// ── Régua dos outros (não é salva; chega pelo WebSocket) ─────

const rulers = ref<Record<string, { userId: number; ruler: RulerLine }>>({})

function onRuler({ id, userId, ruler }: RemoteRuler) {
  const next = { ...rulers.value }
  if (ruler) next[id] = { userId, ruler }
  else delete next[id]
  rulers.value = next
}

/** Réguas de quem está medindo na cena que você vê, com o nome da pessoa. */
const remoteRulers = computed(() =>
  Object.entries(rulers.value)
    .filter(([, r]) => r.ruler.sceneId === table.value?.board.sceneId)
    .map(([id, r]) => ({ id, name: ownerName(r.userId), from: r.ruler.from, to: r.ruler.to })),
)

// ── Bestiário (Mestre) ──────────────────────────────────────

/** Bestiário do Mestre (`null` = carregando ou não é Mestre). */
const creatures = ref<Creature[] | null>(null)
/** No painel Peças, só as criaturas do mundo da mesa (ou sem mundo). */
const tableCreatures = computed(() => creatures.value?.filter((c) => fitsTableWorld(table.value?.world?.id, c)) ?? null)

async function loadCreatures() {
  try {
    creatures.value = (await creaturesApi.list()).data
  } catch {
    creatures.value = []
    toast.error('Não foi possível abrir o bestiário.')
  }
}

/** Ficha da criatura do bestiário da peça da Ficha (só o Mestre carrega o bestiário). */
const sheetCreature = computed(() => {
  const id = sheetToken.value?.creature?.id
  return id ? (creatures.value?.find((c) => c.id === id) ?? null) : null
})

// ── NPCs (Mestre) ───────────────────────────────────────────

/** NPCs do Mestre (`null` = carregando ou não é Mestre). */
const npcs = ref<Npc[] | null>(null)
/** No painel Peças, só os NPCs do sistema da mesa e do mundo dela (ou sem mundo). */
const tableNpcs = computed(() =>
  npcs.value && table.value ? charactersOfSystem(npcs.value, table.value.system).filter((n) => fitsTableWorld(table.value?.world?.id, n)) : null,
)

async function loadNpcs() {
  try {
    npcs.value = (await npcsApi.list()).data
  } catch {
    npcs.value = []
    toast.error('Não foi possível abrir os NPCs.')
  }
}

/** Ficha do NPC da peça da Ficha (só o Mestre carrega os NPCs dele). */
const sheetNpc = computed(() => {
  const id = sheetToken.value?.npc?.id
  return id ? (npcs.value?.find((n) => n.id === id) ?? null) : null
})

/**
 * Ataque de criatura ou de NPC: rola o dano se for uma fórmula; senão, avisa no chat. O Acerto
 * (o do ataque ou o Valor de Acerto da ficha) vai junto, para o Mestre comparar.
 */
async function creatureAttack(token: BoardToken, attack: CreatureAttack) {
  const formula = formulaIn(attack.damage)
  const hit = attack.hit !== null ? ` · Acerto ${attack.hit}` : ''
  if (formula) await roll({ formula, label: `${attack.name}${hit}`.slice(0, 60), tokenId: token.id })
  else await sendChat(`atacou com ${attack.name}${hit}${attack.damage ? ` (dano ${attack.damage})` : ''}`, token.id)
}

/**
 * Habilidade de Pulso (criatura ou NPC Importante): gasta o custo em Pulsos (e, aprimorada, os
 * Pulsos de Brasa do aprimoramento) até o fim do combate; se o efeito tiver um dado
 * (ex.: "2d6 de fogo"), ele é rolado; senão, o chat avisa.
 */
async function creatureAbility(token: BoardToken, ability: CreatureAbility, upgrade = false) {
  const problem = pulseUseProblem(ability, token, upgrade)
  if (problem) {
    toast.error(`${problem}.`)
    return
  }
  const spend: TokenUpdateInput = { pulsesUsed: token.pulses!.used + ability.cost }
  if (upgrade) spend.emberPulsesUsed = token.emberPulses!.used + ability.upgradeCost
  if (!(await updateToken(token.id, spend))) return
  const hit = ability.hit !== null ? ` · Acerto ${ability.hit}` : ''
  const label = `${pulseUseLabel(ability, upgrade)}${hit}`.slice(0, 60)
  const formula = (upgrade && formulaIn(ability.upgrade)) || formulaIn(ability.effect)
  if (formula) await roll({ formula, label, tokenId: token.id })
  else await sendChat(`usou ${label}`, token.id)
}

/** Criatura avulsa; com "Salvar no bestiário", guarda primeiro e coloca a partir dele. */
async function placeCreature(input: { name: string; maxHp: number }, save: boolean) {
  if (!save) return placeToken(input, 'creature')
  busyKey.value = 'creature'
  try {
    // Salva no mundo da mesa (o mundo da mesa é sempre do Mestre)
    const { data } = await creaturesApi.create({ ...input, notes: '', worldId: table.value?.world?.id ?? null })
    creatures.value = [...(creatures.value ?? []), data].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    await placeToken({ creatureId: data.id, name: data.name }, 'creature')
  } catch (err) {
    busyKey.value = null
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar no bestiário.')
  }
}

// ── Mapa de fundo (Mestre) ──────────────────────────────────

/** Ajustes meus ainda sem resposta: ignora o "eco" deles no tempo real. */
let scenePending = 0

/** Aplica mapa/grade/névoa, se for da cena que está na tela. */
function setScene(scene: BoardScene) {
  if (!table.value || scene.sceneId !== table.value.board.sceneId) return
  // "Cobrir tudo" do Mestre (outra versão da névoa): o que já tinha sido visto é esquecido
  const forget = scene.fog.version !== table.value.board.fog.version
  table.value.board = { ...table.value.board, ...scene, ...(forget ? { explored: [] } : {}) }
}

function currentScene(): BoardScene | null {
  if (!table.value) return null
  const { sceneId, sceneName, background, showGrid, fog, walls } = table.value.board
  return { sceneId, sceneName, background, showGrid, fog, walls }
}

/** Move/redimensiona o mapa ou liga/desliga a grade: na hora (otimista) e confirma na API. */
async function adjustScene(change: Partial<MapPlacement> & { showGrid?: boolean }) {
  const before = currentScene()
  if (!before) return
  const next = patchScene(before, change)
  setScene(next)
  scenePending++
  try {
    const placement = next.background ? { x: next.background.x, y: next.background.y, width: next.background.width } : {}
    const { data } = await tablesApi.updateBackground(tableId.value, next.sceneId, { ...placement, showGrid: next.showGrid })
    if (scenePending === 1) setScene(data)
  } catch (err) {
    setScene(before)
    toast.error(err instanceof Error ? err.message : 'Não foi possível ajustar o mapa.')
  } finally {
    scenePending--
  }
}

/** Soltou o mapa: o canto encaixa numa casa (a grade do mapa se alinha com a do tabuleiro). */
function moveMap(pos: { x: number; y: number }) {
  const bg = table.value?.board.background
  if (bg) void adjustScene(snapToCells({ ...pos, width: bg.width }))
}

/** Novo tamanho mantendo o centro do mapa no lugar. */
function resizeMap(width: number) {
  const bg = table.value?.board.background
  if (bg) void adjustScene(resizeAround(bg, width, board.value?.mapAspect ?? 0))
}

/** Envia (ou troca) o mapa. O primeiro mapa da mesa aparece no meio da tela. */
async function uploadMap(file: File) {
  const problem = mapFileError(file)
  if (problem) {
    toast.error(problem)
    return
  }
  const first = !table.value?.board.background
  busyKey.value = 'map'
  try {
    const aspect = first ? await readImageAspect(file) : 0
    const { data } = await tablesApi.uploadBackground(tableId.value, table.value!.board.sceneId, file)
    setScene(data)
    if (first) await adjustScene(initialPlacement(camera.value, viewport(), aspect))
    toast.success(first ? 'Mapa no tabuleiro! Arraste para posicionar.' : 'Mapa trocado.')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível enviar o mapa.')
  } finally {
    busyKey.value = null
  }
}

function removeMap() {
  return run(async () => {
    const scene = currentScene()!
    await tablesApi.removeBackground(tableId.value, scene.sceneId)
    setScene({ ...scene, background: null, showGrid: true })
    dialog.value = null
  }, 'Não foi possível tirar o mapa.')
}

// ── Névoa de guerra (Mestre) ────────────────────────────────

/** Ferramenta névoa: revelar (true) ou cobrir de novo (false). */
const fogReveal = ref(true)
/** Ferramenta névoa: raio do pincel em casas (`null` = arrastar um retângulo). */
const fogBrush = ref<number | null>(null)

/** Retângulo ou pincelada que o Mestre acabou de fazer no tabuleiro. */
function onFogShape(shape: FogShape) {
  void updateFog(isBrush(shape) ? { brush: { points: shape.points, r: shape.r, reveal: shape.reveal } } : { rect: shape })
}

/** Liga/desliga, revela/cobre: na hora (otimista) e confirma na API. */
async function updateFog(input: FogInput) {
  const before = currentScene()
  if (!before) return
  const shape: FogShape | undefined = input.rect ?? (input.brush && { shape: 'brush', ...input.brush })
  const rects = input.reset ? [] : shape ? pushFogShape(before.fog.rects, shape) : before.fog.rects
  setScene({ ...before, fog: { ...before.fog, enabled: input.enabled ?? before.fog.enabled, rects } })
  if (input.enabled !== undefined) toast.info(input.enabled ? 'Névoa ligada: os jogadores só veem o que você revelar.' : 'Névoa desligada.')
  scenePending++
  try {
    const { data } = await tablesApi.updateFog(tableId.value, before.sceneId, input)
    if (scenePending === 1) setScene(data)
  } catch (err) {
    setScene(before)
    toast.error(err instanceof Error ? err.message : 'Não foi possível mudar a névoa.')
  } finally {
    scenePending--
  }
}

async function resetFog() {
  dialog.value = null
  await updateFog({ reset: true })
}

// ── Paredes (Mestre) e visão dos jogadores ──────────────────

/** Muda as paredes: na hora (otimista) e confirma na API. */
async function changeWalls(request: (sceneId: number) => Promise<{ data: BoardScene }>, optimistic: (walls: Wall[]) => Wall[]) {
  const before = currentScene()
  if (!before) return
  setScene({ ...before, walls: optimistic(before.walls) })
  scenePending++
  try {
    const { data } = await request(before.sceneId)
    if (scenePending === 1) setScene(data)
  } catch (err) {
    setScene(before)
    toast.error(err instanceof Error ? err.message : 'Não foi possível mudar as paredes.')
  } finally {
    scenePending--
  }
}

function addWall(wall: Segment) {
  void changeWalls(
    (sceneId) => tablesApi.addWalls(tableId.value, sceneId, [wall]),
    (walls) => [...walls, { id: `novo-${Date.now()}`, ...wall }],
  )
}

function removeWall(id: string) {
  void changeWalls(
    (sceneId) => tablesApi.removeWall(tableId.value, sceneId, id),
    (walls) => walls.filter((w) => w.id !== id),
  )
}

function clearWalls() {
  dialog.value = null
  void changeWalls(
    (sceneId) => tablesApi.clearWalls(tableId.value, sceneId),
    () => [],
  )
}

/** O que as peças do jogador enxergam, as peças fora da vista e a penumbra (névoa ligada). */
/** Mestre em "Ver como jogador": a névoa aparece como os jogadores a veem (só para ele). */
const fogPreview = ref(false)
/** De onde o Mestre olha na prévia: a peça selecionada ou, sem seleção, as peças dos personagens. */
const fogPreviewIds = computed<number[] | null>(() => {
  const board = table.value?.board
  if (!fogPreview.value || !isMaster.value || !board?.fog.enabled) return null
  if (selected.value) return [selected.value.id]
  return board.tokens.filter((t) => t.character !== null).map((t) => t.id)
})

const { visionAreas, hiddenTokenIds } = useFogVision({
  board: () => table.value?.board,
  isMaster: () => isMaster.value,
  canControl,
  previewIds: () => fogPreviewIds.value,
  setExplored(spans) {
    if (table.value) table.value.board.explored = spans
  },
  save: (sceneId, version, spans) => tablesApi.saveExplored(tableId.value, sceneId, version, spans),
})

// ── Cenas (Mestre) ──────────────────────────────────────────

/** Cena que o Mestre abriu (`null` = a principal). Cada jogador vê a sua; o servidor escolhe. */
const previewSceneId = ref<number | null>(null)
/** A principal (de quem o Mestre não levou para outra cena). */
const activeScene = computed(() => table.value?.scenes.find((s) => s.active) ?? null)
const previewing = computed(() => isMaster.value && !!activeScene.value && table.value?.board.sceneId !== activeScene.value.id)
const scenePlayers = computed(() => tablePlayers(table.value?.members ?? []))
/** Quem está na cena aberta pelo Mestre (aviso no topo). */
const viewedScenePlayers = computed(() => {
  const scene = table.value?.scenes.find((s) => s.id === table.value?.board.sceneId)
  return namesLabel(scene ? playersIn(scene, scenePlayers.value).map((p) => p.name) : [])
})

/** Peças e desenhos novos vão para a cena na tela (só precisa avisar quando não é a ativa). */
function sceneParam(): { sceneId?: number } {
  return previewing.value && table.value ? { sceneId: table.value.board.sceneId } : {}
}

/** Abre uma cena só para o Mestre (a ativa: volta a acompanhar os jogadores). */
async function viewScene(sceneId: number) {
  if (!table.value) return
  busy.value = true
  try {
    if (sceneId === activeScene.value?.id) {
      previewSceneId.value = null
      await refresh()
    } else {
      table.value.board = (await tablesApi.sceneBoard(tableId.value, sceneId)).data
      previewSceneId.value = sceneId
    }
    selectedToken.value = null
    requestAnimationFrame(fitAll)
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível abrir a cena.')
  } finally {
    busy.value = false
  }
}

function activateScene(sceneId: number) {
  return run(async () => {
    await tablesApi.activateScene(tableId.value, sceneId)
    previewSceneId.value = null
    await refresh()
    toast.success(`Todos estão vendo ${table.value?.board.sceneName ?? 'a cena'}.`)
  }, 'Não foi possível trocar a cena.')
}

function assignPlayers(sceneId: number, userIds: number[]) {
  return run(async () => {
    const { data } = await tablesApi.assignScenePlayers(tableId.value, sceneId, userIds)
    if (!table.value) return
    table.value.scenes = data
    const names = scenePlayers.value.filter((p) => userIds.includes(p.userId)).map((p) => p.name)
    const scene = data.find((s) => s.id === sceneId)
    toast.success(`${namesLabel(names)} ${names.length === 1 ? 'foi' : 'foram'} para ${scene?.name ?? 'a cena'}.`)
  }, 'Não foi possível levar os jogadores.')
}

function createScene(name: string | undefined) {
  return run(async () => {
    const { data } = await tablesApi.createScene(tableId.value, name)
    if (table.value) table.value.scenes = [...table.value.scenes, data]
    busy.value = false
    await viewScene(data.id)
    toast.success('Cena criada. Só você a vê até levar jogadores para ela.')
  }, 'Não foi possível criar a cena.')
}

function renameScene(sceneId: number, name: string) {
  return run(async () => {
    const { data } = await tablesApi.renameScene(tableId.value, sceneId, name)
    if (!table.value) return
    table.value.scenes = data
    if (table.value.board.sceneId === sceneId) table.value.board.sceneName = name
  }, 'Não foi possível renomear a cena.')
}

function removeScene(sceneId: number) {
  return run(async () => {
    await tablesApi.removeScene(tableId.value, sceneId)
    if (!table.value) return
    table.value.scenes = table.value.scenes.filter((s) => s.id !== sceneId)
    if (table.value.board.sceneId === sceneId && activeScene.value) {
      busy.value = false
      await viewScene(activeScene.value.id)
    }
  }, 'Não foi possível apagar a cena.')
}

// ── Chat e rolagens ─────────────────────────────────────────

const messages = ref<ChatMessage[]>([])
const hasOlder = ref(false)
const loadingOlder = ref(false)
const rolling = ref(false)
const unread = ref(0)
/** Rolagens recentes mostradas com o chat fechado (somem sozinhas). */

/** Peças em nome das quais posso rolar (as minhas; o Mestre, todas). */
const rollers = computed(() => (table.value?.board.tokens ?? []).filter(canControl))

watch(chatOpen, (open) => {
  if (open) unread.value = 0
})

function addMessage(message: ChatMessage) {
  if (messages.value.some((m) => m.id === message.id)) return
  messages.value = [...messages.value, message]
  animateRoll(message)
  // Com o chat fechado, a rolagem aparece só no cartão dos dados no meio do mapa (o balão do canto saiu em 2026-12-24)
  if (!chatOpen.value && message.authorId !== myId.value) unread.value++
}

async function loadMessages() {
  const { data } = await tablePlayApi.messages(tableId.value)
  messages.value = data
  hasOlder.value = data.length >= 50
}

async function loadOlder() {
  const first = messages.value[0]
  if (!first) return
  loadingOlder.value = true
  try {
    const { data } = await tablePlayApi.messages(tableId.value, first.id)
    messages.value = [...data, ...messages.value]
    hasOlder.value = data.length >= 50
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível carregar as mensagens.')
  } finally {
    loadingOlder.value = false
  }
}

async function sendChat(text: string, tokenId?: number) {
  try {
    addMessage((await tablePlayApi.send(tableId.value, text, tokenId)).data)
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível mandar a mensagem.')
  }
}

/** O servidor rola e publica; a resposta já entra no chat (o eco é ignorado pelo id). */
async function roll(input: RollInput): Promise<boolean> {
  rolling.value = true
  try {
    addMessage((await tablePlayApi.roll(tableId.value, input)).data)
    return true
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível rolar.')
    return false
  } finally {
    rolling.value = false
  }
}

// ── Dados rolando (animação) ────────────────────────────────

const diceShow = ref<DiceShow | null>(null)
let diceKey = 0
let diceTimer = 0
/** Aparelho com "reduzir movimento": os dados param na hora, até a pessoa tocar em "Ver animação". */
const { still: diceStill, motionAllowed, allowMotion } = useReducedMotion()
/** Dados 3D (Configurações → Mesa); sem WebGL no aparelho, ficam os desenhados. */
const dice3DStore = useDice3DStore()
const dice3DFailed = ref(false)
const dice3DOn = computed(() => dice3DStore.enabled && !dice3DFailed.value)
const dice3DRoll = ref<{ key: number; dice: Die3D[] } | null>(null)
watch(dice3DOn, (on) => {
  if (on || !diceShow.value?.dice3d) return
  // O 3D falhou (ou foi desligado) no meio da rolagem: o cartão mostra os dados desenhados
  diceShow.value = { ...diceShow.value, dice3d: undefined }
})

function hideDice() {
  clearTimeout(diceTimer)
  diceShow.value = null
  dice3DRoll.value = null
}
onBeforeUnmount(() => clearTimeout(diceTimer))

/** Toda rolagem nova (minha ou de outra pessoa) passa rolando pelo meio da mesa e para no resultado. */
function animateRoll(message: ChatMessage) {
  if (!message.roll) return
  const faces = rollFaces(message.roll)
  if (!faces.length) return
  const show: DiceShow = {
    key: ++diceKey,
    title: message.characterName ?? message.authorName,
    label: message.text,
    faces,
    lines: rollLines(message.roll),
    total: message.roll.total,
    outcome: message.roll.test?.outcome ?? null,
    damage: message.roll.damage?.total ?? null,
    rolling: true,
  }
  const dice = dice3DOn.value ? toDice3D(faces) : []
  dice3DRoll.value = dice.length ? { key: show.key, dice } : null
  if (!dice.length) return land(show, diceStill.value ? 0 : TUMBLE_MS * 0.7)
  // Em 3D, o cartão do resultado aparece quando o último dado para
  land({ ...show, dice3d: allIn3D(faces) ? 'all' : 'some' }, dice3DSettleMs(dice.length))
}

/** Dados rolando por `wait` ms; depois param no resultado e somem sozinhos. */
function land(show: DiceShow, wait: number) {
  diceShow.value = show
  clearTimeout(diceTimer)
  diceTimer = window.setTimeout(() => {
    // O que está na tela (o 3D pode ter falhado no meio e virado desenho)
    const current = diceShow.value?.key === show.key ? diceShow.value : show
    diceShow.value = { ...current, rolling: false }
    diceTimer = window.setTimeout(hideDice, RESULT_MS)
  }, wait)
}

/** "Ver animação": vale para a sessão (também no tutorial) e já rola de novo o resultado na tela. */
function showDiceMotion() {
  allowMotion()
  const current = diceShow.value
  if (current && !current.rolling) land({ ...current, key: ++diceKey, rolling: true }, TUMBLE_MS * 0.7)
}

// ── Ficha, habilidades e inventário ─────────────────────────

/**
 * Peças que controlo (as minhas; o Mestre, todas): os personagens abrem a ficha inteira; as
 * criaturas do bestiário e os NPCs (Mestre), a aba Ficha com ataques e habilidades.
 */
const sheetOptions = rollers
/**
 * As outras peças que vejo (criaturas, NPCs e os personagens dos outros): abrem a Ficha só
 * na aba Combate, porque dano, cura e efeitos valem para qualquer um da mesa (2026-12-13).
 */
const sheetOthers = computed(() => {
  const skip = new Set([...sheetOptions.value.map((t) => t.id), ...hiddenTokenIds.value])
  return (table.value?.board.tokens ?? []).filter((t) => !skip.has(t.id))
})
const sheetTokenId = ref<number | null>(null)
const sheetToken = computed(() => table.value?.board.tokens.find((t) => t.id === sheetTokenId.value) ?? null)
/** A peça da Ficha é um personagem que controlo: a ficha inteira aqui (Atributos, Habilidades e Inventário). */
const sheetFull = computed(() => !!sheetToken.value?.character && sheetOptions.value.some((t) => t.id === sheetTokenId.value))
const sheet = ref<TableSheet | null>(null)
const sheetLoading = ref(false)
const sheetPanelOpen = computed(() => isSheetTab(panel.value))
/** Aba aberta da Ficha (é o próprio painel: `sheet` = Atributos). */
const sheetTab = computed<SheetTab>({
  get: () => (isSheetTab(panel.value) ? panel.value : 'sheet'),
  set: (tab) => (panel.value = tab),
})

/** Menu Mesa aberto, em qualquer aba (Jogadores ou Mesa); a aba é o próprio painel. */
const tablePanelOpen = computed(() => isTableTab(panel.value))
const tableTab = computed<TableTab>({
  get: () => (isTableTab(panel.value) ? panel.value : 'table'),
  set: (tab) => (panel.value = tab),
})

/** Peças que a Ficha pode mostrar (as que controlo e as outras que vejo). */
const sheetChoices = computed(() => [...sheetOptions.value, ...sheetOthers.value])

/** Ao abrir a Ficha: a peça selecionada ou, sem ela, o meu primeiro personagem. */
watch(sheetPanelOpen, (open) => {
  if (!open) return
  const picked = sheetChoices.value.find((t) => t.id === selectedToken.value)
  if (picked) sheetTokenId.value = picked.id
  else if (!sheetChoices.value.some((t) => t.id === sheetTokenId.value))
    sheetTokenId.value = (sheetOptions.value.find((t) => t.character) ?? sheetOptions.value[0])?.id ?? null
})

/**
 * Com a Ficha aberta (em qualquer aba), tocar noutra peça do mapa troca a Ficha para ela.
 * Desde 2026-12-14 não há mais o cartão solto da peça: tudo fica na Ficha (pedido do autor).
 */
watch(selectedToken, (id) => {
  if (!sheetPanelOpen.value || id === null) return
  if (sheetChoices.value.some((t) => t.id === id)) sheetTokenId.value = id
})

/** Dois toques numa peça (ou Enter nela já escolhida): abre a Ficha dela, na aba que estava. */
function openSheetFor(id: number) {
  if (!sheetChoices.value.some((t) => t.id === id)) return
  sheetTokenId.value = id
  if (!sheetPanelOpen.value) togglePanel('sheet')
}

watch([sheetTokenId, sheetPanelOpen], () => {
  if (sheetPanelOpen.value) void loadSheet()
})

async function loadSheet() {
  const id = sheetTokenId.value
  // Criatura, NPC ou personagem de outro: só a aba Combate, sem buscar a ficha
  if (!id || !sheetFull.value) {
    sheet.value = null
    return
  }
  if (sheet.value?.tokenId !== id) sheet.value = null
  sheetLoading.value = true
  try {
    const { data } = await tablePlayApi.sheet(tableId.value, id)
    if (sheetTokenId.value === id) sheet.value = data
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível abrir a ficha.')
  } finally {
    sheetLoading.value = false
  }
}

/** Ficha salva noutro lugar: junta os avisos de um salvamento (ficha, habilidades, foto) numa recarga só. */
let sheetReloadTimer = 0
function reloadSheetSoon() {
  window.clearTimeout(sheetReloadTimer)
  sheetReloadTimer = window.setTimeout(() => void loadSheet(), SHEET_RELOAD_DELAY_MS)
}
onBeforeUnmount(() => window.clearTimeout(sheetReloadTimer))

/** Testes da ficha: 1d20 (ou 2d20 com vantagem/desvantagem) contra a tabela; o servidor decide o resultado. */
function rollProficiency(proficiencyId: number, mode: TestMode) {
  if (sheetToken.value) void roll({ tokenId: sheetToken.value.id, proficiencyId, mode })
}

function rollAttribute(attribute: keyof CharacterAttributes, mode: TestMode) {
  if (sheetToken.value) void roll({ tokenId: sheetToken.value.id, attribute, mode })
}

/** Atributo ou perícia da ficha própria do sistema: o servidor lê o valor e testa pela regra do sistema. */
function rollSheetField(sheetField: string, mode: TestMode) {
  if (sheetToken.value) void roll({ tokenId: sheetToken.value.id, sheetField, mode })
}

/** Coluna Rolagem de uma linha da Lista da ficha do sistema. */
function rollSheetList(sheetField: string, listRow: number, listColumn: string) {
  if (sheetToken.value) void roll({ tokenId: sheetToken.value.id, sheetField, listRow, listColumn })
}

/** Recurso (− / +), Marcas e Marcador da ficha do sistema: muda na hora e desfaz se o servidor recusar. */
/** Máximos da ficha (dono ou Mestre). As peças recebem os máximos novos pelo tempo real. */
async function updateSheetStatus(change: Partial<EditableStatus>) {
  const token = sheetToken.value
  if (!token) return
  try {
    const { data } = await tablePlayApi.updateSheetStatus(tableId.value, token.id, change)
    const now = sheet.value
    if (now?.tokenId === token.id && now.status) sheet.value = { ...now, status: { ...now.status, ...data } }
    toast.success('Máximos da ficha atualizados.')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível mudar os máximos.')
  }
}

async function updateSheetResource(fieldId: string, current: number) {
  const token = sheetToken.value
  const before = sheet.value
  if (!token || !before?.systemSheet) return
  const field = before.systemSheet.fields.find((f) => f.id === fieldId)
  const value = field ? tableFieldValue(field, before.systemSheet.values, current) : null
  if (value === null) return
  sheet.value = { ...before, systemSheet: { ...before.systemSheet, values: { ...before.systemSheet.values, [fieldId]: value } } }
  try {
    const { data } = await tablePlayApi.updateSheetResource(tableId.value, token.id, fieldId, current)
    const now = sheet.value
    if (now?.tokenId === token.id && now.systemSheet) {
      sheet.value = { ...now, systemSheet: { ...now.systemSheet, values: { ...now.systemSheet.values, [data.field]: data.value } } }
    }
  } catch (err) {
    if (sheet.value?.tokenId === token.id) sheet.value = before
    toast.error(err instanceof Error ? err.message : 'Não foi possível mudar o recurso.')
  }
}

/**
 * Usar habilidade: o servidor gasta a Centelha (e a Brasa, se aprimorada) e rola o dano,
 * sem teste: habilidades não falham (ver `skill-use.ts` no backend).
 */
async function useSkill(skill: SheetSkill, upgrade = false) {
  const token = sheetToken.value
  if (!token) return
  const problem = skillUseProblem(skill, token, upgrade, sheet.value)
  if (problem) {
    toast.error(`${problem}.`)
    return
  }
  // Habilidade com alvos: primeiro a pessoa toca nas peças afetadas (modo de mirar). A que só
  // tem efeito aprimorada, usada sem aprimorar, rola direto.
  if (skillTargetUse(skill.targeting, upgrade)) {
    startAiming(token, skill, upgrade)
    return
  }
  await sendSkill(token, skill, upgrade)
}

async function sendSkill(token: BoardToken, skill: SheetSkill, upgrade: boolean, targetTokenIds?: number[]) {
  const used = await roll({
    tokenId: token.id,
    skillId: skill.id,
    skillOrigin: skill.origin,
    ...(upgrade ? { upgrade: true } : {}),
    ...(targetTokenIds ? { targetTokenIds } : {}),
  })
  // Fora do RPG Maker, a habilidade pode ter gastado um Recurso da ficha: a ficha aberta se atualiza
  if (used && token.spark === null && skill.resourceField && skill.resourceCost > 0) void loadSheet()
  return used
}

// ── Habilidade com alvos: modo de mirar ─────────────────────

/**
 * Habilidade esperando os alvos (pedido do autor em 2026-12-14): quem usa, a habilidade, se é
 * aprimorada, as peças escolhidas e o painel que estava aberto (no celular ele fecha enquanto
 * a pessoa mira e volta depois). `null` = fora do modo.
 */
const aiming = ref<{ tokenId: number; skill: SheetSkill; upgrade: boolean; targets: number[]; panel: Panel | null } | null>(null)
/** Os alvos do modo de mirar, do de dano e cura ou de quem entra na batalha (o mapa e o HUD de Vida os marcam). */
const aimTargets = computed(() => aiming.value?.targets ?? hitting.value?.targets ?? enlisting.value?.targets ?? null)
/** Escolhendo peças (mirar, dano e cura ou começar a batalha): as outras barras de baixo saem. */
const picking = computed(() => aimTargets.value !== null)
/** O que este uso faz nos alvos (o aprimorado pode ter outro efeito). */
const aimingUse = computed(() => (aiming.value ? skillTargetUse(aiming.value.skill.targeting, aiming.value.upgrade) : null))

function startAiming(token: BoardToken, skill: SheetSkill, upgrade: boolean) {
  const panelBefore = hitting.value?.panel ?? enlisting.value?.panel ?? panel.value
  hitting.value = null
  enlisting.value = null
  aiming.value = { tokenId: token.id, skill, upgrade, targets: [], panel: panelBefore }
  tool.value = 'move'
  // No celular, a gaveta de baixo cobre o mapa
  if (window.matchMedia('(max-width: 639px)').matches) panel.value = null
}

function stopAiming() {
  const before = aiming.value
  aiming.value = null
  if (before?.panel && !panel.value) panel.value = before.panel
}

/** Tocou numa peça (no mapa ou no HUD) mirando ou dando dano e cura: entra ou sai dos alvos (peça morta não entra). */
function aimAt(id: number) {
  const targets = aimTargets.value
  const token = table.value?.board.tokens.find((t) => t.id === id)
  if (!targets || !token) return
  if (token.dead && !targets.includes(id)) {
    toast.error(`${token.name} está fora de combate.`)
    return
  }
  const next = toggleTarget(targets, id)
  if (aiming.value) aiming.value = { ...aiming.value, targets: next }
  else if (hitting.value) hitting.value = { ...hitting.value, targets: next }
  else if (enlisting.value) enlisting.value = { ...enlisting.value, targets: next }
}

async function confirmAim() {
  const current = aiming.value
  const token = table.value?.board.tokens.find((t) => t.id === current?.tokenId)
  if (!current || !token) return stopAiming()
  // Só as peças que ainda estão no mapa
  const targets = current.targets.filter((id) => table.value?.board.tokens.some((t) => t.id === id))
  if (!targets.length) return
  if (await sendSkill(token, current.skill, current.upgrade, targets)) stopAiming()
}

/** Esc cancela a mira e fecha o modo de dano e cura. */
function onAimKey(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (aiming.value) {
    event.preventDefault()
    stopAiming()
  } else if (hitting.value) {
    event.preventDefault()
    stopHitting()
  } else if (enlisting.value) {
    event.preventDefault()
    stopEnlisting()
  }
}
window.addEventListener('keydown', onAimKey)
onBeforeUnmount(() => window.removeEventListener('keydown', onAimKey))

// A peça que usa a habilidade saiu do mapa (ou a cena mudou): a mira acaba
watch(
  () => aiming.value !== null && !!table.value?.board.tokens.some((t) => t.id === aiming.value?.tokenId),
  (stillThere) => {
    if (aiming.value && !stillThere) stopAiming()
  },
)

async function addMacro(input: { name: string; formula: string }) {
  const token = sheetToken.value
  if (!token || !sheet.value) return
  try {
    const { data } = await tablePlayApi.addMacro(tableId.value, token.id, input)
    sheet.value = { ...sheet.value, macros: [...sheet.value.macros, data] }
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar a rolagem.')
  }
}

async function removeMacro(macroId: number) {
  const token = sheetToken.value
  if (!token || !sheet.value) return
  const before = sheet.value
  sheet.value = { ...before, macros: before.macros.filter((m) => m.id !== macroId) }
  try {
    await tablePlayApi.removeMacro(tableId.value, token.id, macroId)
  } catch (err) {
    sheet.value = before
    toast.error(err instanceof Error ? err.message : 'Não foi possível apagar a rolagem.')
  }
}

async function saveInventory(tokenId: number, inventory: string, done: (ok: boolean) => void) {
  try {
    await tablePlayApi.saveInventory(tableId.value, tokenId, inventory)
    if (sheet.value?.tokenId === tokenId) sheet.value = { ...sheet.value, inventory }
    done(true)
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar o inventário.')
    done(false)
  }
}

// ── Tempo real ──────────────────────────────────────────────

const { connected, online, sendRuler } = useTableRealtime(tableId, {
  onToken({ token, byUserId }) {
    if (token.sceneId !== table.value?.board.sceneId) {
      // A peça foi para outra cena (ex.: personagem colocado de novo): sai desta
      setTokens((tokens) => withoutIds(tokens, [token.id]))
      return
    }
    if (byUserId === myId.value && pendingTokens.has(token.id)) return
    setTokens((tokens) => upsertById(tokens, token))
  },
  onTokensRemoved({ ids }) {
    setTokens((tokens) => withoutIds(tokens, ids))
    if (selectedToken.value !== null && ids.includes(selectedToken.value)) selectedToken.value = null
  },
  onDrawingAdded({ drawing }) {
    if (drawing.sceneId === table.value?.board.sceneId) setDrawings((drawings) => upsertById(drawings, drawing))
  },
  onDrawingRemoved({ id }) {
    setDrawings((drawings) => withoutIds(drawings, [id]))
  },
  onDrawingsCleared({ sceneId }) {
    if (sceneId === table.value?.board.sceneId) setDrawings(() => [])
  },
  onDrawingsRestored({ sceneId, drawings }) {
    if (sceneId === table.value?.board.sceneId) setDrawings(() => drawings)
  },
  onCombat({ sceneId, combat: next }) {
    if (sceneId === table.value?.board.sceneId) setCombat(next)
  },
  onRuler,
  onScene({ byUserId, ...scene }) {
    if (byUserId === myId.value && scenePending > 0) return
    setScene(scene)
  },
  onSceneActivated({ userIds }) {
    // O Mestre só atualiza a lista (continua na cena que abriu, se ela ainda existir)
    if (isMaster.value) {
      void refresh()
      return
    }
    if (myId.value === undefined || !userIds.includes(myId.value)) return
    selectedToken.value = null
    void refresh().then(() => {
      if (table.value) toast.info(`Nova cena: ${table.value.board.sceneName}`)
      requestAnimationFrame(fitAll)
    })
  },
  onChatMessage: addMessage,
  onContentsChanged() {
    void loadContents(true)
  },
  onJournalSaved({ entry }) {
    journal.value = upsertEntry(journal.value, entry)
  },
  onJournalRemoved({ id }) {
    journal.value = withoutIds(journal.value, [id])
  },
  onSheetChanged(notice) {
    // Criatura ou NPC salvos fora da mesa: a lista do Mestre (Ficha da peça e painel Peças) recarrega
    const list = pieceListToReload(notice, isMaster.value)
    if (list === 'creatures') void loadCreatures()
    else if (list === 'npcs') void loadNpcs()
    if (sheetPanelOpen.value && shouldReloadSheet(notice, { myId: myId.value, openCharacterId: sheet.value?.characterId ?? null })) reloadSheetSoon()
  },
  onChanged() {
    void refresh()
    void loadMessages().catch(() => undefined)
  },
  onClosed(reason) {
    if (leaving) return
    toast.info(reason === 'deleted' ? 'O Mestre encerrou esta mesa.' : 'Você foi removido desta mesa.')
    router.push('/tables')
  },
})

/** Recarrega a mesa sem a tela de "carregando" (avisos do tempo real). */
async function refresh() {
  try {
    const { data } = await tablesApi.get(tableId.value)
    // O Mestre preparando outra cena continua nela (avisos de membros, nome… não o tiram de lá)
    const preview = previewSceneId.value
    if (preview !== null && data.scenes.some((s) => s.id === preview && !s.active)) {
      data.board = (await tablesApi.sceneBoard(tableId.value, preview)).data
    } else {
      previewSceneId.value = null
    }
    table.value = data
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
    chatOpen.value = isWide.value
    void loadMessages().catch(() => toast.error('Não foi possível carregar o chat.'))
    contents.value = []
    newContents.value = 0
    void loadContents()
    journal.value = []
    journalLoaded = false
    if (panel.value === 'campaign' && campaignTab.value === 'journal') void loadJournal()
    if (table.value.myRole === 'MESTRE') {
      void loadCreatures()
      void loadNpcs()
    }
    restoreCamera()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir a mesa.'
  } finally {
    loading.value = false
  }
}

watch(tableId, load, { immediate: true })

// ── Campanha: conteúdos ─────────────────────────────────────

const contents = ref<TableContent[]>([])
const contentsLoading = ref(false)
/** Revelados desde que o jogador abriu a Campanha pela última vez (selo no botão). */
const newContents = ref(0)

/** Busca a lista (cada um recebe só o que pode ver). `notify`: avisa o jogador do que foi revelado. */
async function loadContents(notify = false) {
  contentsLoading.value = true
  try {
    const before = contents.value
    const { data } = await tablePlayApi.listContents(tableId.value)
    contents.value = data
    if (notify && !isMaster.value) {
      const revealed = newlyRevealed(before, data)
      if (revealed.length) {
        toast.info(revealed.length === 1 ? `O Mestre revelou: ${revealed[0]!.title}` : `O Mestre revelou ${revealed.length} conteúdos.`)
        if (panel.value !== 'campaign') newContents.value += revealed.length
      }
    }
  } catch {
    if (!notify) toast.error('Não foi possível carregar os conteúdos.')
  } finally {
    contentsLoading.value = false
  }
}

const campaignTab = ref<CampaignTab>('contents')

/** O selo some quando o jogador olha a aba Conteúdos. */
watch([panel, campaignTab], ([value, tab]) => {
  if (value === 'campaign' && tab === 'contents') newContents.value = 0
  if (value === 'campaign' && tab === 'journal' && !journalLoaded) void loadJournal()
})

/** Troca (ou põe) um conteúdo na lista do Mestre. */
function putContent(content: TableContent) {
  contents.value = upsertById(contents.value, content)
}

function createContent(input: { title: string; body: string }) {
  return run(async () => {
    const { data } = await tablePlayApi.createContent(tableId.value, input)
    contents.value = [data, ...contents.value]
    toast.success('Conteúdo criado (escondido).')
  }, 'Não foi possível criar o conteúdo.')
}

function updateContent(contentId: number, input: ContentUpdateInput) {
  return run(async () => {
    putContent((await tablePlayApi.updateContent(tableId.value, contentId, input)).data)
    if (input.visibility === 'TODOS') toast.success('Revelado para todos.')
    else if (input.visibility === 'ESCOLHIDOS') toast.success('Revelado para os jogadores escolhidos.')
    else if (input.visibility === 'ESCONDIDO') toast.success('Escondido de novo.')
  }, 'Não foi possível salvar o conteúdo.')
}

function removeContent(contentId: number) {
  return run(async () => {
    await tablePlayApi.removeContent(tableId.value, contentId)
    contents.value = withoutIds(contents.value, [contentId])
  }, 'Não foi possível apagar o conteúdo.')
}

function uploadContentImage(contentId: number, file: File) {
  return run(async () => {
    putContent((await tablePlayApi.uploadContentImage(tableId.value, contentId, file)).data)
  }, 'Não foi possível enviar a imagem.')
}

function removeContentImage(contentId: number) {
  return run(async () => {
    putContent((await tablePlayApi.removeContentImage(tableId.value, contentId)).data)
  }, 'Não foi possível tirar a imagem.')
}

// ── Campanha: registro da aventura ──────────────────────────

const journal = ref<JournalEntry[]>([])
const journalLoading = ref(false)
const journalHasOlder = ref(false)
/** O registro só é buscado quando a aba é aberta pela primeira vez. */
let journalLoaded = false

async function loadJournal(before?: number) {
  journalLoading.value = true
  try {
    const { data } = await tablePlayApi.journal(tableId.value, before)
    journal.value = before ? appendOlder(journal.value, data) : data
    journalHasOlder.value = data.length >= JOURNAL_LIMITS.page
    journalLoaded = true
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível carregar o registro.')
  } finally {
    journalLoading.value = false
  }
}

function loadOlderJournal() {
  const last = journal.value[journal.value.length - 1]
  if (last) void loadJournal(last.id)
}

function addJournalEntry(input: JournalInput) {
  return run(async () => {
    journal.value = upsertEntry(journal.value, (await tablePlayApi.addJournalEntry(tableId.value, input)).data)
    toast.success('Publicado no registro.')
  }, 'Não foi possível publicar.')
}

function updateJournalEntry(entryId: number, input: JournalInput) {
  return run(async () => {
    journal.value = upsertEntry(journal.value, (await tablePlayApi.updateJournalEntry(tableId.value, entryId, input)).data)
  }, 'Não foi possível salvar a entrada.')
}

function removeJournalEntry(entryId: number) {
  return run(async () => {
    await tablePlayApi.removeJournalEntry(tableId.value, entryId)
    journal.value = withoutIds(journal.value, [entryId])
  }, 'Não foi possível apagar a entrada.')
}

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
