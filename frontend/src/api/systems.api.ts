import api from './axios.instance'
import type { SystemDetail, SystemInput, SystemSummary } from '@/types/system.types'

export const systemsApi = {
  list() {
    return api.get<SystemSummary[]>('/systems')
  },

  get(id: number) {
    return api.get<SystemDetail>(`/systems/${id}`)
  },

  create(input: SystemInput) {
    return api.post<SystemDetail>('/systems', input)
  },

  update(id: number, input: Partial<SystemInput>) {
    return api.patch<SystemDetail>(`/systems/${id}`, input)
  },

  remove(id: number) {
    return api.delete(`/systems/${id}`)
  },

  /** Cópia privada para adaptar. */
  copy(id: number) {
    return api.post<SystemDetail>(`/systems/${id}/copy`)
  },
}
