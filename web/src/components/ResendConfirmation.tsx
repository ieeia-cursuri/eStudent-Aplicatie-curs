import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { resendConfirmation } from '../api.ts'

// Dupa o trimitere reusita, butonul asteapta atatea secunde: un clic repetat
// ar trimite mailuri in plus si ar consuma din limita zilnica a serviciului de mail.
export const PAUSE_SECONDS = 60

// Butonul "Retrimite mailul" de pe fisa studentului (capitolul 12)
export function ResendConfirmation({ studentId }: { studentId: number }) {
  const [secondsLeft, setSecondsLeft] = useState(0)
  const resend = useMutation({
    mutationFn: () => resendConfirmation(studentId),
    onSuccess: () => setSecondsLeft(PAUSE_SECONDS),
  })

  // Numaratoarea inversa: la fiecare secunda, un pas mai putin, pana la 0.
  // Functia intoarsa de efect ("curatenia") opreste temporizatorul cand componenta
  // dispare de pe ecran (alta pagina) sau inainte de pasul urmator.
  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft])

  const waiting = secondsLeft > 0
  return (
    <div className="retrimite">
      <button type="button" className="secundar" onClick={() => resend.mutate()} disabled={resend.isPending || waiting}>
        {resend.isPending ? 'Se trimite...' : waiting ? `Retrimite mailul (${secondsLeft} s)` : 'Retrimite mailul'}
      </button>
      {resend.data && (
        <p className="succes" role="status">
          {resend.data.mesaj}
        </p>
      )}
      {resend.error && (
        <p className="eroare" role="alert">
          {resend.error.message}
        </p>
      )}
    </div>
  )
}
