import DOMPurify from 'dompurify'

const TAG_RE = /<\/?[a-z][\s\S]*?>/i

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Converte texto simples (ex.: vindo de CSV) em parágrafos HTML. Se já for HTML, mantém. */
export function ensureHtml(value: string): string {
  const text = value.trim()
  if (!text) return ''
  if (TAG_RE.test(text)) return text
  return text
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } })
}

/** Verdadeiro se o HTML não tem texto nem imagem. */
export function isRichEmpty(html: string | null | undefined): boolean {
  if (!html) return true
  if (/<img\b/i.test(html)) return false
  return html.replace(/<[^>]*>|&nbsp;/g, ' ').trim().length === 0
}
