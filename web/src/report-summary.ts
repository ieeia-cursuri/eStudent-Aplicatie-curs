// Calcule pe datele rapoartelor (capitolul 11): functii pure, testate separat

export interface GradeBucket {
  nota: number
  numar: number
}

export interface DistributionSummary {
  total: number // cate note s-au dat
  average: number | null // media lor
  passRate: number | null // partea notelor de trecere (cel putin 5), intre 0 si 1
}

// Rezumatul unei distributii a notelor: totalul, media si partea notelor de trecere
export function summarize(buckets: GradeBucket[]): DistributionSummary {
  const total = buckets.reduce((s, b) => s + b.numar, 0)
  if (total === 0) return { total, average: null, passRate: null }
  const sum = buckets.reduce((s, b) => s + b.nota * b.numar, 0)
  const passed = buckets.filter((b) => b.nota >= 5).reduce((s, b) => s + b.numar, 0)
  return { total, average: sum / total, passRate: passed / total }
}

// 0.875 -> "88 %"; null -> "–"
export function formatPercent(value: number | null): string {
  return value === null ? '–' : `${Math.round(value * 100)} %`
}
