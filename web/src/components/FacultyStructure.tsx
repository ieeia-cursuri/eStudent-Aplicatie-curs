import { useEffect, useState } from 'react'
import { getJson, type Domain, type Group, type Specialization } from '../api.ts'

// Structura facultatii, citita de la server: domenii -> specializari -> grupe
export function FacultyStructure() {
  // starea componentei: datele primite, daca se incarca, eventuala eroare
  const [domains, setDomains] = useState<Domain[]>([])
  const [specializations, setSpecializations] = useState<Specialization[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // efectul ruleaza dupa prima afisare: cere datele de la server
  useEffect(() => {
    async function load() {
      try {
        // cele trei cereri pornesc in paralel; asteptam sa se termine toate
        const [d, s, g] = await Promise.all([
          getJson<Domain[]>('/api/domenii'),
          getJson<Specialization[]>('/api/specializari'),
          getJson<Group[]>('/api/grupe'),
        ])
        setDomains(d)
        setSpecializations(s)
        setGroups(g)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, []) // [] = o singura data, la prima afisare

  if (loading) return <p className="info">Se încarcă structura facultății...</p>
  if (error) return <p className="eroare">Nu pot încărca datele: {error}</p>

  return (
    <div className="structura">
      {domains.map((d) => (
        <section key={d.pk_domeniu} className="domeniu">
          <h3>
            {d.cod_domeniu} <span className="slab">– {d.descriere_domeniu}</span>
          </h3>
          <ul>
            {specializations
              .filter((s) => s.pk_domeniu === d.pk_domeniu)
              .map((s) => (
                <li key={s.pk_specializare}>
                  <strong>{s.cod_specializare}</strong> {s.descriere_specializare}
                  <div className="grupe">
                    {groups
                      .filter((g) => g.pk_specializare === s.pk_specializare)
                      .map((g) => (
                        <span key={g.pk_grupa} className="grupa">
                          {g.cod_grupa}
                        </span>
                      ))}
                  </div>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
