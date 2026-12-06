import { Transform } from 'class-transformer'

/** Remove espaços nas pontas de strings do payload antes da validação. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
