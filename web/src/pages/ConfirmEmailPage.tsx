import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { confirmEmail } from '../api.ts'

// Pagina deschisa din linkul primit pe mail: /confirmare-email?token=... (capitolul 12)
export function ConfirmEmailPage() {
  // parametrul "token" din adresa (dupa ?), ca in capitolul 3
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''

  // Cererea se trimite singura, la deschiderea paginii. useQuery, nu useEffect + fetch:
  // aceeasi cheie inseamna o singura cerere, chiar daca React deseneaza pagina de doua ori
  // (StrictMode, in dezvoltare). A doua cerere ar primi "Linkul a fost deja folosit".
  //   enabled: false -> fara token nu se trimite nimic;
  //   staleTime: Infinity -> raspunsul nu se mai cere din nou (de exemplu la revenirea in fereastra).
  const { data, error, isPending } = useQuery({
    queryKey: ['confirmare-email', token],
    queryFn: () => confirmEmail(token),
    enabled: token !== '',
    retry: false,
    staleTime: Infinity,
  })

  return (
    <section className="confirmare">
      <h1>Confirmarea adresei de email</h1>
      {/* cele patru stari ale paginii */}
      {token === '' && (
        <p className="eroare" role="alert">
          Linkul nu conține codul de confirmare. Deschideți linkul exact cum l-ați primit pe mail.
        </p>
      )}
      {token !== '' && isPending && <p className="info">Se confirmă adresa...</p>}
      {error && (
        <p className="eroare" role="alert">
          {error.message}
        </p>
      )}
      {data && (
        <p className="succes" role="status">
          {data.mesaj}
        </p>
      )}
      <p>
        <Link to="/">Pagina de start</Link>
      </p>
    </section>
  )
}
