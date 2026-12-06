import api from './axios.instance'
import type { WorldDetail, WorldInput, WorldSummary } from '@/types/world.types'

export const worldsApi = {
  /** Os seus mundos e os das mesas onde você joga. */
  list() {
    return api.get<WorldSummary[]>('/worlds')
  },

  get(id: number) {
    return api.get<WorldDetail>(`/worlds/${id}`)
  },

  create(input: WorldInput) {
    return api.post<WorldDetail>('/worlds', input)
  },

  update(id: number, input: Partial<WorldInput>) {
    return api.patch<WorldDetail>(`/worlds/${id}`, input)
  },

  /** As mesas do mundo ficam sem mundo. */
  remove(id: number) {
    return api.delete(`/worlds/${id}`)
  },
}
