import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { enrolStudents, getJson, type Candidate } from '../api.ts'
import { CheckList } from './CheckList.tsx'
import { Dialog } from './Dialog.tsx'

interface EnrolDialogProps {
  group: number
  groupCode: string
  year: number
  yearCode: string
  onClose: () => void
  onEnrolled: (count: number) => void // anunta pagina cati studenti s-au inscris
}

// Fereastra in care se aleg studentii de inscris in grupa, in anul universitar ales
export function EnrolDialog({ group, groupCode, year, yearCode, onClose, onEnrolled }: EnrolDialogProps) {
  // starea ridicata: studentii bifati stau aici, nu in CheckList, pentru ca ii folosesc
  // si lista (bifele), si butoanele "Toți"/"Niciunul", si butonul "Înscrie (N)"
  const [selected, setSelected] = useState<Set<number>>(() => new Set())
  const queryClient = useQueryClient()

  const candidates = useQuery({
    queryKey: ['candidati', year],
    queryFn: () => getJson<Candidate[]>(`/api/inscrieri/candidati?an=${year}`),
  })
  const enrol = useMutation({
    mutationFn: () => enrolStudents({ pk_grupa: group, pk_an_universitar: year, studenti: [...selected] }),
    onSuccess: async (result) => {
      // listele care depind de inscrieri se cer din nou
      await queryClient.invalidateQueries({ queryKey: ['inscrieri'] })
      await queryClient.invalidateQueries({ queryKey: ['candidati'] })
      await queryClient.invalidateQueries({ queryKey: ['catalog'] })
      await queryClient.invalidateQueries({ queryKey: ['student'] })
      onEnrolled(result.inscrisi)
    },
  })
  const all = candidates.data ?? []

  return (
    <Dialog
      title={`Înscriere în grupa ${groupCode}, anul universitar ${yearCode}`}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="secundar" onClick={onClose}>
            Renunță
          </button>
          <button type="button" disabled={selected.size === 0 || enrol.isPending} onClick={() => enrol.mutate()}>
            {enrol.isPending ? 'Se înscriu...' : `Înscrie (${selected.size})`}
          </button>
        </>
      }
    >
      {/* eroarea serverului apare deasupra listei, ca sa se vada fara derulare */}
      {enrol.error && <p className="eroare">{enrol.error.message}</p>}
      {candidates.isPending && <p className="info">Se încarcă studenții...</p>}
      {candidates.error && <p className="eroare">Nu pot încărca studenții: {candidates.error.message}</p>}
      {candidates.data && all.length === 0 && <p className="info">Toți studenții sunt înscriși în acest an.</p>}
      {all.length > 0 && (
        <>
          <p className="slab">Studenții care nu sunt încă înscriși în {yearCode}, cu ultima lor grupă.</p>
          <p className="comenzi">
            Bifează:{' '}
            <button type="button" className="legatura" onClick={() => setSelected(new Set(all.map((c) => c.pk_student)))}>
              Toți
            </button>{' '}
            <button type="button" className="legatura" onClick={() => setSelected(new Set())}>
              Niciunul
            </button>
          </p>
          {/* CheckList<Candidate>: TypeScript deduce T = Candidate din "items" */}
          <CheckList
            items={all}
            getKey={(c) => c.pk_student}
            renderItem={(c) => (
              <>
                {c.nume_student} {c.prenume_student}{' '}
                <span className="slab">{c.ultima_grupa ?? 'fără înscrieri'}</span>
              </>
            )}
            selected={selected}
            onChange={setSelected}
          />
        </>
      )}
    </Dialog>
  )
}
