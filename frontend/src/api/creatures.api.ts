import api from './axios.instance'
import type { Creature, CreatureInput } from '@/types/creature.types'

export const creaturesApi = {
  list() {
    return api.get<Creature[]>('/creatures')
  },

  get(id: number) {
    return api.get<Creature>(`/creatures/${id}`)
  },

  create(input: Pick<CreatureInput, 'name'> & Partial<CreatureInput>) {
    return api.post<Creature>('/creatures', input)
  },

  update(id: number, input: Partial<CreatureInput>) {
    return api.patch<Creature>(`/creatures/${id}`, input)
  },

  remove(id: number) {
    return api.delete(`/creatures/${id}`)
  },

  uploadImage(id: number, file: File) {
    const form = new FormData()
    form.append('image', file)
    return api.post<Creature>(`/creatures/${id}/image`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },

  removeImage(id: number) {
    return api.delete<Creature>(`/creatures/${id}/image`)
  },
}
