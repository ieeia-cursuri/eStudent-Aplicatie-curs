import { execSync } from 'node:child_process'

// Ruleaza o data, inaintea tuturor testelor: construieste si porneste aplicatia din Docker
// (--wait: comanda se termina abia cand serviciile sunt "healthy").
// Cu E2E_URL setat, testele folosesc o aplicatie pornita deja si nu pornesc nimic.
export default function globalSetup(): void {
  if (process.env.E2E_URL) return
  execSync('docker compose -f docker-compose.e2e.yml up -d --build --wait', {
    cwd: import.meta.dirname,
    stdio: 'inherit',
  })
}
