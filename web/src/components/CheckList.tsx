import type { ReactNode } from 'react'

// T este tipul elementelor listei: studenti, discipline sau orice altceva.
// Componenta nu stie ce sunt elementele; primeste functii care ii spun cheia si eticheta lor.
interface CheckListProps<T> {
  items: T[]
  getKey: (item: T) => number
  renderItem: (item: T) => ReactNode
  // starea (elementele bifate) nu este a listei: o tine parintele si o primeste aici
  selected: Set<number>
  onChange: (selected: Set<number>) => void
}

// O lista de elemente cu casute de bifat
export function CheckList<T>({ items, getKey, renderItem, selected, onChange }: CheckListProps<T>) {
  function toggle(key: number) {
    const next = new Set(selected) // o copie: starea React nu se modifica pe loc
    if (next.has(key)) next.delete(key)
    else next.add(key)
    onChange(next)
  }

  return (
    <ul className="bife">
      {items.map((item) => {
        const key = getKey(item)
        return (
          <li key={key}>
            <label>
              <input type="checkbox" checked={selected.has(key)} onChange={() => toggle(key)} />
              {renderItem(item)}
            </label>
          </li>
        )
      })}
    </ul>
  )
}
