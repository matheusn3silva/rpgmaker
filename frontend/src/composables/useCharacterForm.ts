import { computed, ref, watch } from 'vue'
import { charactersApi } from '@/api/characters.api'
import { classesApi } from '@/api/classes.api'
import { proficienciesApi } from '@/api/proficiencies.api'
import { systemsApi } from '@/api/systems.api'
import { worldsApi } from '@/api/worlds.api'
import type { TableWorld, WorldSummary } from '@/types/world.types'
import { officialSystemId } from '@/domain/systems'
import { ALL_BASE_PARTS, hasPart, sheetValuesPayload } from '@/domain/system-sheet'
import type { BasePart, SavedSheetField, SheetValues, SystemSummary } from '@/types/system.types'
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
import { classesOfSystem } from '@/domain/classes'
import { skillResources } from '@/domain/skill-resource'
import type { CharacterSystem, Proficiency, RPGClass, SkillDraft, SparkAttribute } from '@/types/character.types'

export type SkillInput = Omit<SkillDraft, 'tempId'>

/**
 * Estado e ações da tela de criar/editar personagem.
 * As regras (validação, payload) ficam em domain/character-form.ts; aqui só
 * há o estado reativo e as chamadas à API.
 */
export function useCharacterForm(
  characterId: number | null,
  /** Sistema já escolhido (ex.: a lista estava filtrada por um sistema). */
  initialSystemId = 0,
  /** Mundo já escolhido (ex.: "Criar uma" no painel Peças de uma mesa de um mundo). */
  initialWorldId = 0,
) {
  const form = ref<CharacterForm>(emptyForm())
  const proficiencyValues = ref<Record<number, number>>({})
  const skills = ref<SkillDraft[]>([])
  const removedSkillIds = ref<number[]>([])
  const existingPhotoUrl = ref<string | null>(null)
  /** Preenchido quando o formulário veio de um arquivo importado. */
  const importWarnings = ref<string[]>([])
  const imported = ref(false)

  /** Todas as classes que o usuário pode usar (de todos os sistemas). */
  const classes = ref<RPGClass[]>([])
  /** Classe salva da ficha (fica no select mesmo se não estiver mais na lista, ex.: virou privada). */
  const currentClass = ref<{ id: number; name: string; sparkAttribute: SparkAttribute | null } | null>(null)
  const proficiencies = ref<Proficiency[]>([])
  const systems = ref<SystemSummary[]>([])
  /** Sistema salvo da ficha (fica no select mesmo se não estiver mais na lista, ex.: virou privado). */
  const currentSystem = ref<CharacterSystem | null>(null)
  /** Campos próprios do sistema escolhido e os valores da ficha (guardados ao trocar de sistema e voltar). */
  const sheetFields = ref<SavedSheetField[]>([])
  const sheetValues = ref<SheetValues>({})
  /** Sistema a que `sheetFields` se refere (0 = ainda não carregou; aí a ficha não manda valores). */
  const sheetFieldsOf = ref(0)
  /** Partes da ficha base do RPG Maker que o sistema escolhido usa (até carregar: todas). */
  const baseParts = ref<BasePart[]>([...ALL_BASE_PARTS])
  /** Sem os Atributos: o Recurso que é a Vida da peça (as habilidades não o gastam). */
  const lifeField = ref<string | null>(null)
  const fieldsCache = new Map<number, { fields: SavedSheetField[]; parts: BasePart[]; lifeField: string | null }>()

  /** Mundos que a ficha pode ter (os seus e os das mesas onde joga). */
  const worlds = ref<WorldSummary[]>([])
  const currentWorld = ref<TableWorld | null>(null)
  const loading = ref(false)
  const loadError = ref('')
  const submitting = ref(false)
  const submitAttempted = ref(false)

  const selectedClass = computed(() => classes.value.find((c) => c.id === form.value.classId) ?? null)
  /** Classes que a ficha pode escolher: as do sistema dela. */
  const systemClasses = computed(() => classesOfSystem(classes.value, form.value.systemId))
  /** O sistema tem Centelha e Brasa (o Arquétipo; só o RPG Maker). */
  const usesSpark = computed(() => hasPart(baseParts.value, 'ARQUETIPO'))
  /** Fora do RPG Maker: os Recursos da ficha do sistema que as habilidades podem gastar. */
  const skillResourceOptions = computed(() => skillResources(sheetFields.value, baseParts.value, lifeField.value))
  /** Atributo da Centelha da classe escolhida (só no RPG Maker). */
  const sparkAttribute = computed<SparkAttribute | null>(() => {
    if (!usesSpark.value || !form.value.classId) return null
    if (selectedClass.value) return selectedClass.value.sparkAttribute
    return currentClass.value?.id === form.value.classId ? currentClass.value.sparkAttribute : null
  })

  /** Prévia ao vivo; o valor oficial é calculado e salvo pelo servidor. */
  const sparkPreview = computed(() => (sparkAttribute.value ? calculateSpark(sparkAttribute.value, form.value) : null))

  /** Erros só aparecem depois da primeira tentativa de salvar. */
  const errors = computed(() => (submitAttempted.value ? validateForm(form.value, baseParts.value) : {}))

  async function load() {
    loading.value = true
    loadError.value = ''
    // Sem a lista de mundos, o select mostra só o mundo atual
    worldsApi.list().then(({ data }) => (worlds.value = data), () => {})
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
        currentClass.value = character.classId
          ? { id: character.classId, name: character.class_name ?? 'Classe', sparkAttribute: character.sparkAttribute ?? null }
          : null
        currentSystem.value = character.system ?? null
        currentWorld.value = character.world ?? null
        sheetValues.value = { ...character.systemSheet }
        if (character.system?.sheetFields) {
          fieldsCache.set(character.system.id, {
            fields: character.system.sheetFields,
            parts: character.system.baseParts ?? [...ALL_BASE_PARTS],
            lifeField: character.system.lifeField ?? null,
          })
        }
      } else {
        // "Importar personagem" na lista: preenche o formulário com o arquivo lido
        const file = takePendingImport()
        if (file) {
          // A classe do arquivo é procurada entre as do sistema da ficha nova
          const targetSystem = initialSystemId || officialSystemId(systems.value) || 0
          const data = fromCharacterFile(file, classesOfSystem(classes.value, targetSystem), proficiencies.value)
          form.value = data.form
          Object.assign(proficiencyValues.value, data.proficiencyValues)
          skills.value = data.skills
          importWarnings.value = data.warnings
          imported.value = true
        }
      }
      // Ficha nova: o sistema escolhido na lista (ou o da mesa), senão o oficial
      if (!form.value.systemId) form.value.systemId = initialSystemId || officialSystemId(systems.value) || 0
      if (!characterRes && initialWorldId && !form.value.worldId) form.value.worldId = initialWorldId
      // Sistema privado de uma mesa onde joga: não vem na lista, mas pode ser usado na ficha
      if (initialSystemId && !characterRes && !systems.value.some((s) => s.id === initialSystemId)) {
        try {
          const { data } = await systemsApi.get(initialSystemId)
          currentSystem.value = { id: data.id, name: data.name, key: data.key }
        } catch {
          form.value.systemId = officialSystemId(systems.value) || 0
        }
      }
      await loadSheetFields(form.value.systemId)
    } catch (err) {
      loadError.value = (err as Error).message || 'Erro ao carregar os dados do personagem.'
    } finally {
      loading.value = false
    }
  }

  /** Busca os campos próprios do sistema (uma vez por sistema). Se falhar, a ficha não mexe nos valores. */
  async function loadSheetFields(systemId: number) {
    if (!systemId) return
    // O oficial não tem campos próprios e usa a ficha inteira: nem precisa perguntar
    let shape = systems.value.some((s) => s.id === systemId && s.official) ? { fields: [], parts: [...ALL_BASE_PARTS], lifeField: null } : fieldsCache.get(systemId)
    if (!shape) {
      try {
        const { data } = await systemsApi.get(systemId)
        shape = { fields: data.sheetFields ?? [], parts: data.baseParts ?? [...ALL_BASE_PARTS], lifeField: data.lifeField ?? null }
        fieldsCache.set(systemId, shape)
      } catch {
        return
      }
    }
    // O jogador pode ter trocado de novo enquanto carregava
    if (form.value.systemId !== systemId) return
    sheetFields.value = shape.fields
    baseParts.value = shape.parts
    lifeField.value = shape.lifeField
    sheetFieldsOf.value = systemId
  }

  watch(
    () => form.value.systemId,
    (systemId) => {
      if (loading.value || systemId === sheetFieldsOf.value) return
      // Cada classe é de um sistema: trocar de sistema tira a classe que não é dele
      const classSystem = selectedClass.value?.system.id ?? (currentClass.value?.id === form.value.classId ? currentSystem.value?.id : undefined)
      if (form.value.classId && classSystem !== systemId) form.value.classId = 0
      sheetFields.value = []
      sheetFieldsOf.value = 0
      void loadSheetFields(systemId)
    },
  )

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
    // Sem os campos do sistema carregados, o Recurso das habilidades não vai (o servidor mantém o atual)
    const resources = sheetFieldsOf.value === form.value.systemId ? skillResourceOptions.value : undefined
    await Promise.all([
      ...plan.create.map((s) => charactersApi.createSkill(id, toSkillPayload(s, resources))),
      ...plan.update.map((s) => charactersApi.updateSkill(id, s.id, toSkillPayload(s, resources))),
      ...plan.remove.map((skillId) => charactersApi.deleteSkill(id, skillId)),
    ])
  }

  /**
   * Valida e salva tudo (personagem, habilidades e, se houver, a foto).
   * Devolve o id salvo, ou null se o formulário tiver erros.
   */
  async function save(uploadPhoto?: (id: number) => Promise<unknown>): Promise<number | null> {
    submitAttempted.value = true
    if (Object.keys(validateForm(form.value, baseParts.value)).length > 0) return null

    submitting.value = true
    try {
      const payload = {
        ...toCharacterPayload(form.value, proficiencyValues.value),
        // Só manda os valores quando conhece os campos do sistema escolhido (senão, o servidor mantém os atuais)
        ...(sheetFieldsOf.value === form.value.systemId && { systemSheet: sheetValuesPayload(sheetFields.value, sheetValues.value) }),
      }
      const id = characterId ?? (await charactersApi.create(payload)).data.id
      if (characterId) await charactersApi.update(characterId, payload)

      // Sistema sem Habilidades: as que existirem ficam guardadas, sem mexer
      if (hasPart(baseParts.value, 'HABILIDADES')) await persistSkills(id)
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
    systemClasses,
    skillResourceOptions,
    currentClass,
    usesSpark,
    sparkAttribute,
    proficiencies,
    systems,
    currentSystem,
    worlds,
    currentWorld,
    sheetFields,
    sheetValues,
    baseParts,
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
