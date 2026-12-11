import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { getJson, type AcademicYear, type Catalog, type Discipline, type Group } from '../api.ts'
import { CatalogEditor } from '../components/CatalogEditor.tsx'

// Catalogul: profesorul alege anul universitar, grupa si disciplina, apoi introduce notele.
// Alegerile stau in adresa: /catalog?an=3&grupa=5&disciplina=7
export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const year = Number(params.get('an')) || null
  const group = Number(params.get('grupa')) || null
  const discipline = Number(params.get('disciplina')) || null

  const years = useQuery({
    queryKey: ['ani-universitari'],
    queryFn: () => getJson<AcademicYear[]>('/api/ani-universitari'),
  })
  const groups = useQuery({ queryKey: ['grupe'], queryFn: () => getJson<Group[]>('/api/grupe') })
  // lista dependenta: disciplinele se cer doar dupa ce s-a ales grupa
  const disciplines = useQuery({
    queryKey: ['discipline', group],
    queryFn: () => getJson<Discipline[]>(`/api/discipline?grupa=${group}`),
    enabled: group !== null,
  })
  const catalog = useQuery({
    queryKey: ['catalog', group, discipline, year],
    queryFn: () => getJson<Catalog>(`/api/catalog?grupa=${group}&disciplina=${discipline}&an=${year}`),
    enabled: group !== null && discipline !== null && year !== null,
  })

  // schimba o alegere; la o grupa noua, disciplina aleasa nu mai este valabila
  function choose(name: 'an' | 'grupa' | 'disciplina', value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name === 'grupa') next.delete('disciplina')
    setParams(next)
  }

  return (
    <>
      <h1>Catalog</h1>
      <div className="alegeri">
        <label>
          Anul universitar
          <select value={year ?? ''} onChange={(e) => choose('an', e.target.value)}>
            <option value="">Alegeți anul</option>
            {years.data?.map((y) => (
              <option key={y.pk_an_universitar} value={y.pk_an_universitar}>
                {y.cod_an_universitar}
              </option>
            ))}
          </select>
        </label>
        <label>
          Grupa
          <select value={group ?? ''} onChange={(e) => choose('grupa', e.target.value)}>
            <option value="">Alegeți grupa</option>
            {groups.data?.map((g) => (
              <option key={g.pk_grupa} value={g.pk_grupa}>
                {g.cod_grupa}
              </option>
            ))}
          </select>
        </label>
        <label>
          Disciplina
          <select
            value={discipline ?? ''}
            onChange={(e) => choose('disciplina', e.target.value)}
            disabled={group === null}
          >
            <option value="">{group === null ? 'Alegeți întâi grupa' : 'Alegeți disciplina'}</option>
            {disciplines.data?.map((d) => (
              <option key={d.pk_disciplina} value={d.pk_disciplina}>
                {d.cod_disciplina} – {d.denumire_disciplina} (sem. {d.semestru})
              </option>
            ))}
          </select>
        </label>
      </div>

      {catalog.error && <p className="eroare">Nu pot încărca catalogul: {catalog.error.message}</p>}
      {catalog.isFetching && !catalog.data && <p className="info">Se încarcă catalogul...</p>}
      {/* key: alt catalog = alt editor, cu notele schimbate pornind de la zero */}
      {catalog.data && group && discipline && year && (
        <CatalogEditor
          key={`${group}-${discipline}-${year}`}
          catalog={catalog.data}
          group={group}
          discipline={discipline}
          year={year}
        />
      )}
    </>
  )
}
