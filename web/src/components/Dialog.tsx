import { useEffect, useId, type ReactNode } from 'react'

interface DialogProps {
  title: string
  onClose: () => void
  // children: ce scrie parintele intre <Dialog> si </Dialog> (continutul ferestrei)
  children: ReactNode
  // butoanele de jos; tot elemente React, date de parinte
  actions?: ReactNode
}

// Fereastra de dialog reutilizabila: stie doar sa se deseneze peste pagina si sa se inchida.
// Ce contine fereastra decide componenta care o foloseste.
export function Dialog({ title, onClose, children, actions }: DialogProps) {
  const titleId = useId() // un id unic, pentru legatura dintre fereastra si titlul ei

  // tasta Escape inchide fereastra
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey) // curatenie la inchidere
  }, [onClose])

  return (
    // un clic pe fundal inchide fereastra; un clic in fereastra nu ajunge la fundal
    <div className="fundal" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId}>{title}</h2>
        <div className="continut">{children}</div>
        {actions && <div className="actiuni">{actions}</div>}
      </div>
    </div>
  )
}
