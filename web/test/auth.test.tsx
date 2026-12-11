import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadSession } from '../src/session.ts'
import { mockFetch, Reply } from './fetch-mock.ts'
import { renderAt, SECRETARIAT } from './render.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const LIST = '/api/studenti?cautare=&pagina=1&pe_pagina=10'
const page = {
  elemente: [{ pk_student: 1, nume_student: 'Andrieș', prenume_student: 'Ioana', nr_matricol: 1001, email: null }],
  total: 1,
  pagina: 1,
  pe_pagina: 10,
}

function fillAndSubmit(username: string, password: string) {
  fireEvent.change(screen.getByLabelText('Nume de utilizator'), { target: { value: username } })
  fireEvent.change(screen.getByLabelText('Parola'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Intră în aplicație' }))
}

describe('autentificarea', () => {
  it('fara sesiune, o pagina protejata trimite la autentificare; dupa login revine la ea', async () => {
    const f = mockFetch({ 'POST /api/autentificare': SECRETARIAT, [LIST]: page })
    renderAt('/studenti', null)
    expect(screen.getByRole('heading', { name: 'Autentificare' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Studenți' })).toBeNull() // meniul este ascuns

    fillAndSubmit('secretariat', 'estudent2026')
    expect(await screen.findByText('Andrieș')).toBeTruthy() // pagina ceruta initial
    expect(loadSession()?.token).toBe('token-de-test')
    // cererea listei poarta tokenul
    const [, init] = f.mock.calls.find(([url]) => url === LIST)!
    expect(init?.headers).toMatchObject({ authorization: 'Bearer token-de-test' })
  })

  it('o parola gresita afiseaza mesajul serverului', async () => {
    const message = 'Nume de utilizator sau parolă greșită'
    mockFetch({ 'POST /api/autentificare': new Reply(401, { message, statusCode: 401 }) })
    renderAt('/', null)
    fillAndSubmit('secretariat', 'gresita')
    expect((await screen.findByRole('alert')).textContent).toBe(message)
    expect(loadSession()).toBeNull()
  })

  it('„Ieșire” inchide sesiunea', async () => {
    mockFetch({ [LIST]: page })
    renderAt('/studenti')
    expect(screen.getByText('Secretariatul facultății (secretariat)')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ieșire' }))
    expect(await screen.findByRole('heading', { name: 'Autentificare' })).toBeTruthy()
    expect(loadSession()).toBeNull()
  })

  it('un raspuns 401 (token expirat) inchide sesiunea', async () => {
    mockFetch({ [LIST]: new Reply(401, { message: 'Sesiunea a expirat', statusCode: 401 }) })
    renderAt('/studenti')
    expect(await screen.findByRole('heading', { name: 'Autentificare' })).toBeTruthy()
    expect(loadSession()).toBeNull()
  })
})
