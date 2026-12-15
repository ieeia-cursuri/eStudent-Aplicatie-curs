import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GradesTable } from '../src/components/GradesTable.tsx'

// dupa fiecare test, pagina simulata (jsdom) se goleste
afterEach(cleanup)

// Testul unei componente izolate: o desenam cu props alese de noi, fara server si fara router.
const rows = [
  { pk_student_grupa: 30, pk_student: 7, nume_student: 'Hogaș', prenume_student: 'Ionel', nota: null, data_examen: null },
  { pk_student_grupa: 31, pk_student: 9, nume_student: 'Ichim', prenume_student: 'Andrei', nota: 8, data_examen: null },
]

describe('GradesTable', () => {
  it('afiseaza notele existente si campuri goale pentru celelalte', () => {
    render(<GradesTable rows={rows} edits={new Map()} onChange={() => {}} />)
    // campurile se cauta dupa eticheta lor (aria-label), ca un utilizator sau un cititor de ecran
    expect(screen.getByLabelText<HTMLInputElement>('Nota Hogaș Ionel').value).toBe('')
    expect(screen.getByLabelText<HTMLInputElement>('Nota Ichim Andrei').value).toBe('8')
  })

  it('anunta parintele la fiecare schimbare (onChange)', () => {
    const onChange = vi.fn() // o functie simulata, care tine minte cum a fost apelata
    render(<GradesTable rows={rows} edits={new Map()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Nota Hogaș Ionel'), { target: { value: '10' } })
    expect(onChange).toHaveBeenCalledWith(30, '10')
  })
})
