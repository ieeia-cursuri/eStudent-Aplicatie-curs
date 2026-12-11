// Capitolul 13: tipurile variabilelor de mediu ale interfetei (import.meta.env).
// Vite le citeste din fisierele .env, .env.development, .env.production si le scrie in cod la build.
// readonly: in browser ele sunt constante; nu au sens atribuirile.
interface ImportMetaEnv {
  // eticheta mediului de lucru, afisata in antet (de exemplu "dezvoltare"); lipseste in productie
  readonly VITE_MEDIU?: string
}
