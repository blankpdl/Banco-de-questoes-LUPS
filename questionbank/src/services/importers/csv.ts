import Papa from 'papaparse'
import { normalizeRecord } from './normalize'
import type { ImportSourceParser, ParseResult } from './types'

export const csvParser: ImportSourceParser = {
  id: 'csv',
  label: 'CSV',
  extensions: ['csv'],
  parse(input: string): ParseResult {
    const result = Papa.parse<Record<string, string>>(input.replace(/^\uFEFF/, ''), {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (h) => h.trim(),
    })
    const errors = result.errors.filter((e) => e.code !== 'UndetectableDelimiter').map((e) => `Linha ${(e.row ?? 0) + 2}: ${e.message}`)
    const drafts = result.data.map((row, i) => normalizeRecord(row, i + 1))
    if (!drafts.length) errors.push('O arquivo não contém linhas de dados.')
    return { drafts, errors }
  },
}
