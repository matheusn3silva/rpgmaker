import { defineStore } from 'pinia'
import { ref } from 'vue'
import { assignShortcut, DEFAULT_SHORTCUTS, readShortcuts, SHORTCUTS_KEY, type Shortcuts } from '@/domain/shortcuts'
import type { TablePanelId } from '@/domain/table-panels'

/** Atalhos da Mesa desta pessoa (salvos no navegador). Regras em `domain/shortcuts.ts`. */
export const useShortcutsStore = defineStore('shortcuts', () => {
  const shortcuts = ref<Shortcuts>(readShortcuts(localStorage.getItem(SHORTCUTS_KEY)))

  function save(next: Shortcuts) {
    shortcuts.value = next
    localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(next))
  }

  /** Troca (ou tira, com `null`) o atalho de uma aba. Devolve a aba que perdeu a tecla, se houver. */
  function set(id: TablePanelId, combo: string | null): TablePanelId | null {
    const { shortcuts: next, displaced } = assignShortcut(shortcuts.value, id, combo)
    save(next)
    return displaced
  }

  function reset() {
    shortcuts.value = { ...DEFAULT_SHORTCUTS }
    localStorage.removeItem(SHORTCUTS_KEY)
  }

  return { shortcuts, set, reset }
})
