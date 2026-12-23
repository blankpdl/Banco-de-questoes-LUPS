import { useEffect, useMemo, useRef } from 'react'
import renderMathInElement from 'katex/contrib/auto-render'
import 'katex/dist/katex.min.css'
import { ensureHtml, sanitizeHtml } from '@/utils/sanitize'
import { cn } from '@/utils/cn'

/** Delimitadores: \( \) inline, \[ \] e $$ $$ em bloco. ($ simples não é usado, para não colidir com "R$".) */
export const MATH_DELIMITERS = [
  { left: '$$', right: '$$', display: true },
  { left: '\\[', right: '\\]', display: true },
  { left: '\\(', right: '\\)', display: false },
]

export function renderMath(el: HTMLElement): void {
  renderMathInElement(el, { delimiters: MATH_DELIMITERS, throwOnError: false })
}

/** Renderiza HTML (sanitizado) com fórmulas LaTeX via KaTeX. */
export function RichContent({ html, className }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const clean = useMemo(() => sanitizeHtml(ensureHtml(html)), [html])

  useEffect(() => {
    if (ref.current) renderMath(ref.current)
  }, [clean])

  return <div ref={ref} className={cn('rich-content', className)} dangerouslySetInnerHTML={{ __html: clean }} />
}
