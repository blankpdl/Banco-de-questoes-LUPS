import { useEffect, type RefObject } from 'react'

export function useOutsideClick(ref: RefObject<HTMLElement>, onOutside: () => void, active = true): void {
  useEffect(() => {
    if (!active) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [ref, onOutside, active])
}
