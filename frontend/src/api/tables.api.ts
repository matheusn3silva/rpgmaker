import api from './axios.instance'
import type {
  BoardDrawing,
  BoardToken,
  DrawingInput,
  PlaceTokenInput,
  TableDetail,
  TableInput,
  TableSummary,
  TokenUpdateInput,
} from '@/types/table.types'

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

  // ── Peças ──
  placeToken(id: number, input: PlaceTokenInput) {
    return api.post<BoardToken>(`/tables/${id}/tokens`, input)
  },

  updateToken(id: number, tokenId: number, input: TokenUpdateInput) {
    return api.patch<BoardToken>(`/tables/${id}/tokens/${tokenId}`, input)
  },

  removeToken(id: number, tokenId: number) {
    return api.delete(`/tables/${id}/tokens/${tokenId}`)
  },

  // ── Desenhos ──
  addDrawing(id: number, input: DrawingInput) {
    return api.post<BoardDrawing>(`/tables/${id}/drawings`, input)
  },

  removeDrawing(id: number, drawingId: number) {
    return api.delete(`/tables/${id}/drawings/${drawingId}`)
  },

  clearDrawings(id: number) {
    return api.delete(`/tables/${id}/drawings`)
  },
}
