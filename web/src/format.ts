// Formatarea valorilor pentru afisare

// "2004-03-12T00:00:00.000Z" -> "12.03.2004". Folosim doar partea de data a textului,
// ca fusul orar al browserului sa nu mute data cu o zi.
export function formatDate(iso: string | null): string {
  if (!iso) return '–'
  const [year, month, day] = iso.slice(0, 10).split('-')
  return `${day}.${month}.${year}`
}

// 9.44 -> "9,44" (virgula zecimala, ca in romana); null -> "–"
export function formatAverage(value: number | null): string {
  return value === null ? '–' : value.toFixed(2).replace('.', ',')
}
