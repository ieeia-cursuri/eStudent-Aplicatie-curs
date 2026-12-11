import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth-context.ts'

// Pagina de autentificare: numele de utilizator si parola
export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // pagina ceruta inainte de autentificare (pusa de RequireAuth), altfel pagina de start
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (user) return <Navigate to={from} replace /> // deja autentificat

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      await login(username, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setPending(false)
    }
  }

  return (
    <div className="login">
      <h1>Autentificare</h1>
      <form className="formular" onSubmit={onSubmit}>
        <label>
          Nume de utilizator
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Parola
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p className="eroare" role="alert">
            {error}
          </p>
        )}
        <div className="butoane">
          <button type="submit" disabled={pending}>
            {pending ? 'Se verifică...' : 'Intră în aplicație'}
          </button>
        </div>
      </form>
    </div>
  )
}
