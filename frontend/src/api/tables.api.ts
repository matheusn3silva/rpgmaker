import api from './axios.instance'
import type { TableDetail, TableInput, TableSummary, TableUpdateInput } from '@/types/table.types'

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

  update(id: number, input: TableUpdateInput) {
    return api.patch<TableDetail>(`/tables/${id}`, input)
  },

  remove(id: number) {
    return api.delete(`/tables/${id}`)
  },

  join(code: string) {
    return api.post<{ id: number }>('/tables/join', { code })
  },

  selectCharacter(id: number, characterId: number | null) {
    return api.put<TableDetail>(`/tables/${id}/character`, { characterId })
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

  moveToken(id: number, tokenId: number, x: number, y: number) {
    return api.patch<{ id: number; x: number; y: number }>(`/tables/${id}/tokens/${tokenId}`, { x, y })
  },
}
