import { normalizeRecord } from './normalize'
import type { ImportSourceParser, ParseResult } from './types'

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export const jsonParser: ImportSourceParser = {
  id: 'json',
  label: 'JSON',
  extensions: ['json'],
  parse(input: string): ParseResult {
    let data: unknown
    try {
      data = JSON.parse(input.replace(/^\uFEFF/, ''))
    } catch {
      return { drafts: [], errors: ['O arquivo não é um JSON válido.'] }
    }
    const list = Array.isArray(data) ? data : isRecord(data) && Array.isArray(data.questions) ? data.questions : null
    if (!list) {
      return { drafts: [], errors: ['Esperado um array de questões ou um objeto { "questions": [...] }.'] }
    }
    const drafts = list.map((item, i) => normalizeRecord(isRecord(item) ? item : {}, i + 1))
    return { drafts, errors: drafts.length ? [] : ['O arquivo não contém questões.'] }
  },
}
