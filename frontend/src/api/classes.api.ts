import api from './axios.instance'
import type { ClassInput, RPGClass, RPGClassWithSkills } from '@/types/character.types'

export const classesApi = {
    /** Classes que você pode usar (as oficiais, as suas, as públicas e as dos Mestres das suas mesas). */
    getAll(systemId?: number) {
        return api.get<RPGClass[]>('/classes', { params: systemId ? { systemId } : undefined })
    },

    getById(id: number) {
        return api.get<RPGClassWithSkills>(`/classes/${id}`)
    },

    create(input: ClassInput) {
        return api.post<RPGClassWithSkills>('/classes', input)
    },

    /** O sistema da classe não muda depois de criada. */
    update(id: number, input: Partial<Omit<ClassInput, 'systemId'>>) {
        return api.patch<RPGClassWithSkills>(`/classes/${id}`, input)
    },

    remove(id: number) {
        return api.delete(`/classes/${id}`)
    },

    /** Cópia privada para adaptar. */
    copy(id: number) {
        return api.post<RPGClassWithSkills>(`/classes/${id}/copy`)
    },
}
