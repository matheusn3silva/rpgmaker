import api from './axios.instance'
import type { Npc, NpcPayload } from '@/types/npc.types'

/** NPCs do Mestre (só o dono vê e mexe). */
export const npcsApi = {
  list() {
    return api.get<Npc[]>('/npcs')
  },

  get(id: number) {
    return api.get<Npc>(`/npcs/${id}`)
  },

  create(input: Pick<NpcPayload, 'name'> & Partial<NpcPayload>) {
    return api.post<Npc>('/npcs', input)
  },

  update(id: number, input: Partial<NpcPayload>) {
    return api.patch<Npc>(`/npcs/${id}`, input)
  },

  remove(id: number) {
    return api.delete(`/npcs/${id}`)
  },

  uploadImage(id: number, file: File) {
    const form = new FormData()
    form.append('image', file)
    return api.post<Npc>(`/npcs/${id}/image`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },

  removeImage(id: number) {
    return api.delete<Npc>(`/npcs/${id}/image`)
  },
}
