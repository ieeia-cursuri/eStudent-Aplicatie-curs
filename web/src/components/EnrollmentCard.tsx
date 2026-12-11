import type { Enrollment } from '../api.ts'
import { formatAverage, formatDate } from '../format.ts'

// Un an universitar din fisa studentului: grupa, notele, media ponderata
export function EnrollmentCard({ enrollment }: { enrollment: Enrollment }) {
  const { grupe: group, note: grades } = enrollment
  return (
    <section className="an">
      <h3>
        {enrollment.ani_universitari.cod_an_universitar}
        <span className="slab">
          {' '}
          · grupa {group.cod_grupa}, {group.specializari.cod_specializare}, {group.ani_studiu.descriere_an_studiu}
        </span>
      </h3>
      {grades.length === 0 ? (
        <p className="info">Nicio notă în acest an.</p>
      ) : (
        <table className="tabel">
          <thead>
            <tr>
              <th>Disciplina</th>
              <th>Sem.</th>
              <th>Credite</th>
              <th>Nota</th>
              <th>Data examenului</th>
            </tr>
          </thead>
          <tbody>
            {grades.map((g) => (
              <tr key={g.pk_nota}>
                <td>{g.discipline.denumire_disciplina}</td>
                <td>{g.discipline.semestru}</td>
                <td>{g.discipline.credite}</td>
                {/* notele sub 5 sunt evidentiate */}
                <td className={g.nota < 5 ? 'nepromovat' : undefined}>{g.nota}</td>
                <td>{formatDate(g.data_examen)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="rezultat">
        Media ponderată: <strong>{formatAverage(enrollment.media_ponderata)}</strong> · Credite obținute:{' '}
        <strong>{enrollment.credite_obtinute}</strong>
      </p>
    </section>
  )
}
