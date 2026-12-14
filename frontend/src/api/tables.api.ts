import api from './axios.instance'
import type { EditableStatus } from '@/domain/editable-status'
import type {
  BackgroundInput,
  Board,
  BoardCombat,
  BoardDrawing,
  BoardScene,
  BoardToken,
  FogInput,
  SceneSummary,
  DrawingInput,
  EffectInput,
  PlaceTokenInput,
  TokenHitInput,
  TableDetail,
  TableInput,
  TableSummary,
  TokenUpdateInput,
  Wall,
} from '@/types/table.types'
import type { TokenMove } from '@/domain/selection'
import type { ChatMessage, RollInput, SheetMacro, TableSheet } from '@/types/play.types'
import type { ContentUpdateInput, JournalEntry, JournalInput, TableContent } from '@/types/campaign.types'
import type { SheetValue } from '@/types/system.types'

export const tablesApi = {
  list() {
    return api.get<TableSummary[]>('/tables')
  },

  get(id: number) {
    return api.get<TableDetail>(`/tables/${id}`)
  },

  create(input: TableInput) {
    return api.post<TableDetail>('/tables', input)
  },

  update(id: number, input: Partial<TableInput>) {
    return api.patch<TableDetail>(`/tables/${id}`, input)
  },

  remove(id: number) {
    return api.delete(`/tables/${id}`)
  },

  join(code: string) {
    return api.post<{ id: number }>('/tables/join', { code })
  },

  leave(id: number) {
    return api.post(`/tables/${id}/leave`)
  },

  removeMember(id: number, userId: number) {
    return api.delete<TableDetail>(`/tables/${id}/members/${userId}`)
  },

  regenerateInvite(id: number) {
    return api.post<TableDetail>(`/tables/${id}/invite-code`)
  },

  // ── Cenas (Mestre) ──
  scenes(id: number) {
    return api.get<SceneSummary[]>(`/tables/${id}/scenes`)
  },

  /** Tabuleiro de qualquer cena (para preparar sem os jogadores verem). */
  sceneBoard(id: number, sceneId: number) {
    return api.get<Board>(`/tables/${id}/scenes/${sceneId}/board`)
  },

  createScene(id: number, name?: string) {
    return api.post<SceneSummary>(`/tables/${id}/scenes`, name ? { name } : {})
  },

  renameScene(id: number, sceneId: number, name: string) {
    return api.patch<SceneSummary[]>(`/tables/${id}/scenes/${sceneId}`, { name })
  },

  removeScene(id: number, sceneId: number) {
    return api.delete(`/tables/${id}/scenes/${sceneId}`)
  },

  /** "Mostrar a todos": a cena vira a principal e todos os jogadores vão para ela (as peças ficam onde estão). */
  activateScene(id: number, sceneId: number) {
    return api.post<SceneSummary[]>(`/tables/${id}/scenes/${sceneId}/activate`)
  },

  /** Leva só estes jogadores para a cena. */
  assignScenePlayers(id: number, sceneId: number, userIds: number[]) {
    return api.post<SceneSummary[]>(`/tables/${id}/scenes/${sceneId}/players`, { userIds })
  },

  updateFog(id: number, sceneId: number, input: FogInput) {
    return api.patch<BoardScene>(`/tables/${id}/scenes/${sceneId}/fog`, input)
  },

  /** (Mestre) Paredes que bloqueiam a visão das peças. */
  addWalls(id: number, sceneId: number, walls: Omit<Wall, 'id'>[]) {
    return api.post<BoardScene>(`/tables/${id}/scenes/${sceneId}/walls`, { walls })
  },

  removeWall(id: number, sceneId: number, wallId: string) {
    return api.delete<BoardScene>(`/tables/${id}/scenes/${sceneId}/walls/${encodeURIComponent(wallId)}`)
  },

  clearWalls(id: number, sceneId: number) {
    return api.delete<BoardScene>(`/tables/${id}/scenes/${sceneId}/walls`)
  },

  /** Casas que você acabou de ver (penumbra), na versão atual da névoa. */
  saveExplored(id: number, sceneId: number, version: number, spans: number[]) {
    return api.post<void>(`/tables/${id}/scenes/${sceneId}/explored`, { version, spans })
  },

  // ── Mapa de fundo da cena (Mestre) ──
  uploadBackground(id: number, sceneId: number, file: File) {
    const form = new FormData()
    form.append('image', file)
    return api.post<BoardScene>(`/tables/${id}/scenes/${sceneId}/background`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },

  updateBackground(id: number, sceneId: number, input: BackgroundInput) {
    return api.patch<BoardScene>(`/tables/${id}/scenes/${sceneId}/background`, input)
  },

  removeBackground(id: number, sceneId: number) {
    return api.delete(`/tables/${id}/scenes/${sceneId}/background`)
  },

  // ── Peças ──
  placeToken(id: number, input: PlaceTokenInput) {
    return api.post<BoardToken>(`/tables/${id}/tokens`, input)
  },

  updateToken(id: number, tokenId: number, input: TokenUpdateInput) {
    return api.patch<BoardToken>(`/tables/${id}/tokens/${tokenId}`, input)
  },

  /** Várias peças de uma vez (seleção múltipla): todas andam, ou nenhuma. */
  moveTokens(id: number, moves: TokenMove[]) {
    return api.post<BoardToken[]>(`/tables/${id}/tokens/move`, { moves })
  },

  /** Cópia ao lado (duplicar criatura, clonagem de personagem). */
  copyToken(id: number, tokenId: number) {
    return api.post<BoardToken>(`/tables/${id}/tokens/${tokenId}/copy`)
  },

  removeToken(id: number, tokenId: number) {
    return api.delete(`/tables/${id}/tokens/${tokenId}`)
  },

  // ── Combate (dono da peça ou Mestre) ──
  /** Dano (o escudo absorve primeiro) ou cura. */
  hitToken(id: number, tokenId: number, input: TokenHitInput) {
    return api.post<BoardToken>(`/tables/${id}/tokens/${tokenId}/hit`, input)
  },

  /** (Mestre) A peça sem Vida morreu, ou volta à vida. */
  setTokenDeath(id: number, tokenId: number, dead: boolean) {
    return api.post<BoardToken>(`/tables/${id}/tokens/${tokenId}/death`, { dead })
  },

  addEffect(id: number, tokenId: number, input: EffectInput) {
    return api.post<BoardToken>(`/tables/${id}/tokens/${tokenId}/effects`, input)
  },

  removeEffect(id: number, tokenId: number, effectId: string) {
    return api.delete<BoardToken>(`/tables/${id}/tokens/${tokenId}/effects/${effectId}`)
  },

  // ── Desenhos ──
  addDrawing(id: number, input: DrawingInput) {
    return api.post<BoardDrawing>(`/tables/${id}/drawings`, input)
  },

  removeDrawing(id: number, drawingId: number) {
    return api.delete(`/tables/${id}/drawings/${drawingId}`)
  },

  // ── Batalha (fila de iniciativa e rodadas); `params.sceneId` = cena em preparo (Mestre) ──

  /** (Mestre) Começa a rolagem de iniciativa (sem `tokenIds`: todas as peças vivas da cena). */
  startCombat(id: number, tokenIds: number[] | undefined, params: { sceneId?: number } = {}) {
    return api.post<BoardCombat>(`/tables/${id}/combat`, { tokenIds }, { params })
  },

  /** Rola a iniciativa destas peças (as que quem pede controla). */
  rollInitiative(id: number, tokenIds: number[], params: { sceneId?: number } = {}) {
    return api.post<BoardCombat>(`/tables/${id}/combat/initiative`, { tokenIds }, { params })
  },

  /** (Mestre) Não espera mais ninguém: o servidor rola pelas peças que faltam e a batalha começa. */
  finishInitiative(id: number, params: { sceneId?: number } = {}) {
    return api.post<BoardCombat>(`/tables/${id}/combat/initiative/finish`, {}, { params })
  },

  /** (Mestre) Termina a batalha. */
  endCombat(id: number, params: { sceneId?: number } = {}) {
    return api.delete(`/tables/${id}/combat`, { params })
  },

  /** Finaliza a ação de quem está na vez (`tokenId` = de quem é a vez que termina). */
  endTurn(id: number, tokenId: number, params: { sceneId?: number } = {}) {
    return api.post<BoardCombat>(`/tables/${id}/combat/end-turn`, { tokenId }, { params })
  },

  /** (Mestre) Passa a rodada (`round` = a que termina). */
  nextRound(id: number, round: number, params: { sceneId?: number } = {}) {
    return api.post<BoardCombat>(`/tables/${id}/combat/next-round`, { round }, { params })
  },

  /** (Mestre) Põe uma peça na batalha (ela rola a iniciativa para entrar na fila). */
  addCombatant(id: number, tokenId: number, params: { sceneId?: number } = {}) {
    return api.post<BoardCombat>(`/tables/${id}/combat/entries`, { tokenId }, { params })
  },

  /** (Mestre) Muda a posição de uma peça na fila. */
  updateCombatant(id: number, tokenId: number, input: { position: number }, params: { sceneId?: number } = {}) {
    return api.patch<BoardCombat>(`/tables/${id}/combat/entries/${tokenId}`, input, { params })
  },

  /** (Mestre) Tira uma peça da batalha (ela continua no tabuleiro). */
  removeCombatant(id: number, tokenId: number, params: { sceneId?: number } = {}) {
    return api.delete<BoardCombat>(`/tables/${id}/combat/entries/${tokenId}`, { params })
  },

  /** Ctrl+Z da borracha: devolve o desenho da lixeira. */
  restoreDrawing(id: number, drawingId: number) {
    return api.post<BoardDrawing>(`/tables/${id}/drawings/${drawingId}/restore`)
  },

  /** (Mestre) Ctrl+Z do "Limpar desenhos": devolve a última limpeza da cena (a lista inteira). */
  restoreClearedDrawings(id: number, sceneId: number) {
    return api.post<BoardDrawing[]>(`/tables/${id}/drawings/restore`, null, { params: { sceneId } })
  },

  clearDrawings(id: number, sceneId: number) {
    return api.delete(`/tables/${id}/drawings`, { params: { sceneId } })
  },
}

/** Chat, rolagens e ficha dentro da mesa. */
export const tablePlayApi = {
  messages(id: number, before?: number) {
    return api.get<ChatMessage[]>(`/tables/${id}/messages`, { params: before ? { before } : undefined })
  },

  send(id: number, text: string, tokenId?: number) {
    return api.post<ChatMessage>(`/tables/${id}/messages`, { text, ...(tokenId ? { tokenId } : {}) })
  },

  roll(id: number, input: RollInput) {
    return api.post<ChatMessage>(`/tables/${id}/rolls`, input)
  },

  sheet(id: number, tokenId: number) {
    return api.get<TableSheet>(`/tables/${id}/tokens/${tokenId}/sheet`)
  },

  saveInventory(id: number, tokenId: number, inventory: string) {
    return api.put<{ inventory: string }>(`/tables/${id}/tokens/${tokenId}/inventory`, { inventory })
  },

  /** Máximos da ficha: Vida, Centelha, Brasa, Alma e Movimento (dono ou Mestre). */
  updateSheetStatus(id: number, tokenId: number, change: Partial<EditableStatus>) {
    return api.put<EditableStatus>(`/tables/${id}/tokens/${tokenId}/sheet-status`, change)
  },

  /** Campo da ficha do sistema mudado na mesa: o atual de um Recurso (ex.: Sanidade), quantas Marcas ou o Marcador (1/0). */
  updateSheetResource(id: number, tokenId: number, field: string, current: number) {
    return api.put<{ field: string; value: SheetValue }>(`/tables/${id}/tokens/${tokenId}/sheet-resource`, { field, current })
  },

  addMacro(id: number, tokenId: number, input: { name: string; formula: string }) {
    return api.post<SheetMacro>(`/tables/${id}/tokens/${tokenId}/macros`, input)
  },

  removeMacro(id: number, tokenId: number, macroId: number) {
    return api.delete(`/tables/${id}/tokens/${tokenId}/macros/${macroId}`)
  },

  // ── Conteúdos (painel Campanha) ──

  listContents(id: number) {
    return api.get<TableContent[]>(`/tables/${id}/contents`)
  },

  createContent(id: number, input: { title: string; body?: string }) {
    return api.post<TableContent>(`/tables/${id}/contents`, input)
  },

  updateContent(id: number, contentId: number, input: ContentUpdateInput) {
    return api.patch<TableContent>(`/tables/${id}/contents/${contentId}`, input)
  },

  removeContent(id: number, contentId: number) {
    return api.delete(`/tables/${id}/contents/${contentId}`)
  },

  uploadContentImage(id: number, contentId: number, file: File) {
    const form = new FormData()
    form.append('image', file)
    return api.post<TableContent>(`/tables/${id}/contents/${contentId}/image`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },

  removeContentImage(id: number, contentId: number) {
    return api.delete<TableContent>(`/tables/${id}/contents/${contentId}/image`)
  },

  // ── Registro da aventura (painel Campanha) ──

  journal(id: number, before?: number) {
    return api.get<JournalEntry[]>(`/tables/${id}/journal`, { params: before ? { before } : undefined })
  },

  addJournalEntry(id: number, input: JournalInput) {
    return api.post<JournalEntry>(`/tables/${id}/journal`, input)
  },

  updateJournalEntry(id: number, entryId: number, input: Partial<JournalInput>) {
    return api.patch<JournalEntry>(`/tables/${id}/journal/${entryId}`, input)
  },

  removeJournalEntry(id: number, entryId: number) {
    return api.delete(`/tables/${id}/journal/${entryId}`)
  },
}
