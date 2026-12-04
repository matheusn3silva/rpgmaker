/** Aparência comum de input, select e textarea (os dois temas). */
export const fieldClasses = [
  // text-base no celular: abaixo de 16px o iPhone dá zoom ao tocar no campo
  'w-full rounded-md border bg-raised px-3.5 py-2.5 text-base sm:text-sm text-fg',
  'placeholder:text-fg-faint transition-colors',
  'hover:border-line-strong',
  'focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25',
  'disabled:opacity-60',
].join(' ')
