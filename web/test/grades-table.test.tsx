import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GradesTable } from '../src/components/GradesTable.tsx'
import { isValidGrade } from '../src/grades.ts'

afterEach(cleanup)

// Testul unei componente izolate: o desenam cu props alese de noi, fara server si fara router.
const rows = [
  { pk_student_grupa: 30, pk_student: 7, nume_student: 'Hogaș', prenume_student: 'Ionel', nota: null, data_examen: null },
  { pk_student_grupa: 31, pk_student: 9, nume_student: 'Ichim', prenume_student: 'Andrei', nota: 8, data_examen: null },
]

describe('GradesTable', () => {
  it('afiseaza notele existente si campuri goale pentru celelalte', () => {
    render(<GradesTable rows={rows} edits={new Map()} onChange={() => {}} />)
    expect((screen.getByLabelText('Nota Hogaș Ionel') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Nota Ichim Andrei') as HTMLInputElement).value).toBe('8')
  })

  it('o nota schimbata are prioritate si linia este marcata', () => {
    render(<GradesTable rows={rows} edits={new Map([[31, '9']])} onChange={() => {}} />)
    const input = screen.getByLabelText('Nota Ichim Andrei') as HTMLInputElement
    expect(input.value).toBe('9')
    expect(input.closest('tr')!.className).toBe('modificat')
  })

  it('o nota gresita este marcata ca invalida', () => {
    render(<GradesTable rows={rows} edits={new Map([[30, '11']])} onChange={() => {}} />)
    expect(screen.getByLabelText('Nota Hogaș Ionel').closest('tr')!.className).toBe('modificat invalid')
  })

  it('anunta parintele la fiecare schimbare (onChange)', () => {
    const onChange = vi.fn() // o functie simulata, care tine minte cum a fost apelata
    render(<GradesTable rows={rows} edits={new Map()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Nota Hogaș Ionel'), { target: { value: '10' } })
    expect(onChange).toHaveBeenCalledWith(30, '10')
  })
})

describe('isValidGrade', () => {
  it('accepta 1..10 si campul gol', () => {
    expect(['', '1', '10'].every(isValidGrade)).toBe(true)
    expect(['0', '11', '7.5', 'abc'].some(isValidGrade)).toBe(false)
  })
})
