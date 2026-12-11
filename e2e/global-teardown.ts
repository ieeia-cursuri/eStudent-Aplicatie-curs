import { execSync } from 'node:child_process'

// Ruleaza o data, dupa toate testele: opreste aplicatia si sterge containerele (-v: si datele).
// Cu E2E_PASTREAZA=1, aplicatia ramane pornita, pentru cercetarea unui test cazut.
export default function globalTeardown(): void {
  if (process.env.E2E_URL || process.env.E2E_PASTREAZA) return
  execSync('docker compose -f docker-compose.e2e.yml down -v', { cwd: import.meta.dirname, stdio: 'inherit' })
}
