/** Aparência comum de input, select e textarea (os dois temas). */
export const fieldClasses = [
  'w-full rounded-lg border bg-raised px-3.5 py-2.5 text-sm text-fg',
  'placeholder:text-fg-faint transition-colors',
  'hover:border-line-strong',
  'focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25',
  'disabled:opacity-60',
].join(' ')
