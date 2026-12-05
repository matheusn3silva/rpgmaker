import { computed, ref } from 'vue'
import { charactersApi } from '@/api/characters.api'
import { classesApi } from '@/api/classes.api'
import { proficienciesApi } from '@/api/proficiencies.api'
import { systemsApi } from '@/api/systems.api'
import { officialSystemId } from '@/domain/systems'
import type { SystemSummary } from '@/types/system.types'
import {
  emptyForm,
  formFromCharacter,
  planSkillChanges,
  proficiencyValuesFrom,
  skillDraftFrom,
  toCharacterPayload,
  toSkillPayload,
  validateForm,
  type CharacterForm,
} from '@/domain/character-form'
import { fromCharacterFile } from '@/domain/character-transfer'
import { takePendingImport } from './useCharacterImport'
import { calculateSpark } from '@/utils/spark'
import type { CharacterKind, CharacterSystem, Proficiency, RPGClass, SkillDraft } from '@/types/character.types'

export type SkillInput = Omit<SkillDraft, 'tempId'>

/**
 * Estado e ações da tela de criar/editar personagem.
 * As regras (validação, payload) ficam em domain/character-form.ts; aqui só
 * há o estado reativo e as chamadas à API.
 */
export function useCharacterForm(
  characterId: number | null,
  initialKind: CharacterKind = 'PERSONAGEM',
  /** Sistema já escolhido (ex.: a lista estava filtrada por um sistema). */
  initialSystemId = 0,
) {
  const form = ref<CharacterForm>(emptyForm(initialKind))
  const proficiencyValues = ref<Record<number, number>>({})
  const skills = ref<SkillDraft[]>([])
  const removedSkillIds = ref<number[]>([])
  const existingPhotoUrl = ref<string | null>(null)
  /** Preenchido quando o formulário veio de um arquivo importado. */
  const importWarnings = ref<string[]>([])
  const imported = ref(false)

  const classes = ref<RPGClass[]>([])
  const proficiencies = ref<Proficiency[]>([])
  const systems = ref<SystemSummary[]>([])
  /** Sistema salvo da ficha (fica no select mesmo se não estiver mais na lista, ex.: virou privado). */
  const currentSystem = ref<CharacterSystem | null>(null)

  const loading = ref(false)
  const loadError = ref('')
  const submitting = ref(false)
  const submitAttempted = ref(false)

  const selectedClass = computed(() => classes.value.find((c) => c.id === form.value.classId) ?? null)

  /** Prévia ao vivo; o valor oficial é calculado e salvo pelo servidor. */
  const sparkPreview = computed(() =>
    selectedClass.value ? calculateSpark(selectedClass.value.archetype, form.value) : null,
  )

  /** Erros só aparecem depois da primeira tentativa de salvar. */
  const errors = computed(() => (submitAttempted.value ? validateForm(form.value) : {}))

  async function load() {
    loading.value = true
    loadError.value = ''
    try {
      const [classesRes, profRes, systemsRes, characterRes] = await Promise.all([
        classesApi.getAll(),
        proficienciesApi.getAll(),
        systemsApi.list(),
        characterId ? charactersApi.getById(characterId) : null,
      ])
      classes.value = classesRes.data
      proficiencies.value = profRes.data
      systems.value = systemsRes.data
      proficiencyValues.value = Object.fromEntries(profRes.data.map((p) => [p.id, 0]))

      if (characterRes) {
        const character = characterRes.data
        form.value = formFromCharacter(character)
        Object.assign(proficiencyValues.value, proficiencyValuesFrom(character))
        skills.value = (character.skills ?? []).map(skillDraftFrom)
        existingPhotoUrl.value = character.photoUrl ?? null
        currentSystem.value = character.system ?? null
      } else {
        // "Importar personagem" na lista: preenche o formulário com o arquivo lido
        const file = takePendingImport()
        if (file) {
          const data = fromCharacterFile(file, classes.value, proficiencies.value)
          form.value = data.form
          Object.assign(proficiencyValues.value, data.proficiencyValues)
          skills.value = data.skills
          importWarnings.value = data.warnings
          imported.value = true
        }
      }
      // Ficha nova: o sistema escolhido na lista (ou o da mesa), senão o oficial
      if (!form.value.systemId) form.value.systemId = initialSystemId || officialSystemId(systems.value) || 0
      // Sistema privado de uma mesa onde joga: não vem na lista, mas pode ser usado na ficha
      if (initialSystemId && !characterRes && !systems.value.some((s) => s.id === initialSystemId)) {
        try {
          const { data } = await systemsApi.get(initialSystemId)
          currentSystem.value = { id: data.id, name: data.name, key: data.key }
        } catch {
          form.value.systemId = officialSystemId(systems.value) || 0
        }
      }
    } catch (err) {
      loadError.value = (err as Error).message || 'Erro ao carregar os dados do personagem.'
    } finally {
      loading.value = false
    }
  }

  function saveSkill(data: SkillInput, editingTempId?: string) {
    const target = editingTempId && skills.value.find((s) => s.tempId === editingTempId)
    if (target) Object.assign(target, data)
    else skills.value.push({ ...data, tempId: crypto.randomUUID() })
  }

  function removeSkill(skill: SkillDraft) {
    if (skill.id) removedSkillIds.value.push(skill.id)
    skills.value = skills.value.filter((s) => s.tempId !== skill.tempId)
  }

  async function persistSkills(id: number) {
    const plan = planSkillChanges(skills.value, removedSkillIds.value)
    await Promise.all([
      ...plan.create.map((s) => charactersApi.createSkill(id, toSkillPayload(s))),
      ...plan.update.map((s) => charactersApi.updateSkill(id, s.id, toSkillPayload(s))),
      ...plan.remove.map((skillId) => charactersApi.deleteSkill(id, skillId)),
    ])
  }

  /**
   * Valida e salva tudo (personagem, habilidades e, se houver, a foto).
   * Devolve o id salvo, ou null se o formulário tiver erros.
   */
  async function save(uploadPhoto?: (id: number) => Promise<unknown>): Promise<number | null> {
    submitAttempted.value = true
    if (Object.keys(validateForm(form.value)).length > 0) return null

    submitting.value = true
    try {
      const payload = toCharacterPayload(form.value, proficiencyValues.value)
      const id = characterId ?? (await charactersApi.create(payload)).data.id
      if (characterId) await charactersApi.update(characterId, payload)

      await persistSkills(id)
      await uploadPhoto?.(id)
      return id
    } finally {
      submitting.value = false
    }
  }

  return {
    form,
    proficiencyValues,
    skills,
    existingPhotoUrl,
    imported,
    importWarnings,
    classes,
    proficiencies,
    systems,
    currentSystem,
    loading,
    loadError,
    submitting,
    errors,
    selectedClass,
    sparkPreview,
    load,
    saveSkill,
    removeSkill,
    save,
  }
}
