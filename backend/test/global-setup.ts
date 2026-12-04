import { execSync } from 'child_process'

/** Aplica as migrations no banco de TESTE uma única vez antes de todas as suítes. */
export default function globalSetup(): void {
  process.env.NODE_ENV = 'test'
  execSync('npx prisma migrate deploy', { stdio: 'ignore', env: process.env })
}
