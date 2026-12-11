import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts'
import { getJson, type AcademicYear, type GroupReport } from '../api.ts'
import { formatAverage } from '../format.ts'
import { formatPercent, summarize, type GradeBucket } from '../report-summary.ts'

// Culorile graficelor. "satisfies" verifica forma obiectului (toate valorile sunt texte),
// dar pastreaza cheile exacte: CHART_COLORS.promovati exista, CHART_COLORS.promvati este o eroare.
const CHART_COLORS = {
  note: '#2f5597',
  promovati: '#2e7d32',
  nepromovati: '#c62828',
} satisfies Record<string, string>

// Rapoartele: distributia notelor si rezultatele grupelor intr-un an universitar (/rapoarte?an=2)
export function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const year = Number(params.get('an')) || null

  const years = useQuery({
    queryKey: ['ani-universitari'],
    queryFn: () => getJson<AcademicYear[]>('/api/ani-universitari'),
  })
  const distribution = useQuery({
    queryKey: ['rapoarte', 'distributie', year],
    queryFn: () => getJson<GradeBucket[]>(`/api/rapoarte/distributia-notelor?an=${year}`),
    enabled: year !== null,
  })
  const groups = useQuery({
    queryKey: ['rapoarte', 'grupe', year],
    queryFn: () => getJson<GroupReport[]>(`/api/rapoarte/grupe?an=${year}`),
    enabled: year !== null,
  })

  // useMemo: rezultatul se calculeaza din nou doar cand se schimba datele (nu la fiecare desenare)
  const summary = useMemo(() => summarize(distribution.data ?? []), [distribution.data])
  // datele graficului grupelor: cati au promovat si cati nu, pentru barele suprapuse
  const groupBars = useMemo(
    () =>
      (groups.data ?? []).map((g) => ({
        cod_grupa: g.cod_grupa,
        promovati: g.promovati,
        nepromovati: g.studenti - g.promovati,
      })),
    [groups.data],
  )

  return (
    <>
      <h1>Rapoarte</h1>
      <div className="alegeri">
        <label>
          Anul universitar
          <select value={year ?? ''} onChange={(e) => setParams(e.target.value ? { an: e.target.value } : {})}>
            <option value="">Alegeți anul</option>
            {years.data?.map((y) => (
              <option key={y.pk_an_universitar} value={y.pk_an_universitar}>
                {y.cod_an_universitar}
              </option>
            ))}
          </select>
        </label>
      </div>

      {(distribution.error ?? groups.error) && (
        <p className="eroare">Nu pot încărca rapoartele: {(distribution.error ?? groups.error)?.message}</p>
      )}

      {distribution.data && (
        <section className="raport">
          <h2 className="sectiune">Distribuția notelor</h2>
          <p className="rezumat">
            <strong>{summary.total}</strong> note · media <strong>{formatAverage(summary.average)}</strong> · note de
            trecere <strong>{formatPercent(summary.passRate)}</strong>
          </p>
          {/* dimensiuni fixe: graficul nu depinde de latimea ferestrei (si se poate testa in jsdom) */}
          <BarChart width={560} height={260} data={distribution.data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="nota" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="numar" name="Note" fill={CHART_COLORS.note} />
          </BarChart>
        </section>
      )}

      {groups.data && (
        <section className="raport">
          <h2 className="sectiune">Rezultatele grupelor</h2>
          {groups.data.length === 0 ? (
            <p className="info">Nicio grupă nu are studenți înscriși în acest an.</p>
          ) : (
            <>
              <table className="tabel">
                <thead>
                  <tr>
                    <th>Grupa</th>
                    <th>Studenți</th>
                    <th>Promovați</th>
                    <th>Promovabilitate</th>
                    <th>Media notelor</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.data.map((g) => (
                    <tr key={g.pk_grupa}>
                      <td>{g.cod_grupa}</td>
                      <td>{g.studenti}</td>
                      <td>{g.promovati}</td>
                      <td>{formatPercent(g.promovati / g.studenti)}</td>
                      <td>{formatAverage(g.media)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <BarChart width={560} height={260} data={groupBars}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="cod_grupa" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                {/* stackId: barele cu acelasi id se aseaza una peste alta */}
                <Bar dataKey="promovati" name="Promovați" stackId="s" fill={CHART_COLORS.promovati} />
                <Bar dataKey="nepromovati" name="Nepromovați" stackId="s" fill={CHART_COLORS.nepromovati} />
              </BarChart>
            </>
          )}
        </section>
      )}
    </>
  )
}
