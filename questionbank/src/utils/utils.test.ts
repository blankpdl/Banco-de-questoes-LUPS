import { describe, expect, it } from 'vitest'
import { buildTree, resolveClassification, subjectIdsForFilter } from './catalog'
import { DEFAULT_QUERY, parseQuery, serializeQuery } from './queryParams'
import { ensureHtml, isRichEmpty } from './sanitize'
import { csvParser } from '@/services/importers/csv'
import { jsonParser } from '@/services/importers/json'
import { resolveDrafts } from '@/services/importers/resolve'
import { sanitizeSearchTerm } from '@/services/questions'
import type { Discipline, Subject } from '@/types'

const disc = (id: string, name: string): Discipline => ({ id, name, description: null, created_at: '' })
const subj = (id: string, discipline_id: string, parent_id: string | null, name: string): Subject => ({
  id,
  discipline_id,
  parent_id,
  name,
  created_at: '',
})

const disciplines = [disc('d1', 'Eletricidade'), disc('d2', 'Eletrônica Digital')]
const subjects = [
  subj('s1', 'd1', null, 'Eletrodinâmica'),
  subj('s2', 'd1', 's1', 'Lei de Ohm'),
  subj('s3', 'd2', null, 'Portas lógicas'),
]

describe('catalog utils', () => {
  it('monta a árvore Disciplina → Assunto → Subassunto', () => {
    const tree = buildTree(disciplines, subjects)
    expect(tree[0].name).toBe('Eletricidade')
    expect(tree[0].subjects[0].children.map((c) => c.name)).toEqual(['Lei de Ohm'])
  })

  it('resolve a classificação de assunto e subassunto', () => {
    expect(resolveClassification({ discipline_id: 'd1', subject_id: 's2' }, { disciplines, subjects })).toMatchObject({
      assunto: { id: 's1' },
      subassunto: { id: 's2' },
    })
    expect(resolveClassification({ discipline_id: 'd2', subject_id: 's3' }, { disciplines, subjects }).subassunto).toBeNull()
  })

  it('filtro por assunto inclui subassuntos', () => {
    expect(subjectIdsForFilter({ assuntoId: 's1', subassuntoId: '' }, subjects)).toEqual(['s1', 's2'])
    expect(subjectIdsForFilter({ assuntoId: 's1', subassuntoId: 's2' }, subjects)).toEqual(['s2'])
    expect(subjectIdsForFilter({ assuntoId: '', subassuntoId: '' }, subjects)).toBeNull()
  })
})

describe('query params', () => {
  it('serializa e lê de volta o mesmo estado', () => {
    const state = {
      ...DEFAULT_QUERY,
      filters: { ...DEFAULT_QUERY.filters, search: 'ohm', difficulty: 'hard' as const, tagIds: ['a', 'b'] },
      sort: 'title_asc' as const,
      page: 3,
    }
    expect(parseQuery(serializeQuery(state))).toEqual(state)
  })

  it('ignora valores inválidos', () => {
    const q = parseQuery(new URLSearchParams('diff=xyz&page=-4&sort=foo&size=7'))
    expect(q).toEqual(DEFAULT_QUERY)
  })
})

describe('sanitize helpers', () => {
  it('converte texto simples em parágrafos e preserva HTML', () => {
    expect(ensureHtml('a < b\n\nsegundo')).toBe('<p>a &lt; b</p><p>segundo</p>')
    expect(ensureHtml('<p>ok</p>')).toBe('<p>ok</p>')
  })
  it('detecta conteúdo rico vazio', () => {
    expect(isRichEmpty('<p></p>')).toBe(true)
    expect(isRichEmpty('<p><img src="x"></p>')).toBe(false)
    expect(isRichEmpty('<p>texto</p>')).toBe(false)
  })
  it('limpa termos de busca', () => {
    expect(sanitizeSearchTerm('a,b(c)%')).toBe('a b c')
  })
})

describe('importação', () => {
  it('lê JSON com chaves em português e inglês', () => {
    const r = jsonParser.parse(
      JSON.stringify([{ titulo: 'T', enunciado: 'E', origem: 'Prova', disciplina: 'Eletricidade', tags: 'a; b' }]),
    )
    expect(r.errors).toEqual([])
    expect(r.drafts[0]).toMatchObject({ title: 'T', source: 'Prova', tags: ['a', 'b'] })
  })

  it('rejeita JSON inválido', () => {
    expect(jsonParser.parse('{oops').errors.length).toBe(1)
  })

  it('lê CSV com ponto-e-vírgula e campos entre aspas', () => {
    const csv = 'titulo;enunciado;origem;disciplina;dificuldade\n"A; B";"linha 1\nlinha 2";Livro;Eletricidade;fácil\n'
    const r = csvParser.parse(csv)
    expect(r.drafts).toHaveLength(1)
    expect(r.drafts[0].title).toBe('A; B')
    expect(r.drafts[0].statement).toBe('linha 1\nlinha 2')
  })

  it('valida e associa categorias existentes', () => {
    const { drafts } = jsonParser.parse(
      JSON.stringify([
        { title: 'T', statement: 'E', source: 'S', discipline: 'eletricidade', subject: 'ELETRODINAMICA', subsubject: 'Lei de Ohm', difficulty: 'Difícil' },
        { title: 'T2', statement: 'E', source: 'S', discipline: 'Química' },
        { title: '', statement: 'E', source: 'S', discipline: 'Eletricidade', difficulty: 'impossível' },
      ]),
    )
    const rows = resolveDrafts(drafts, { disciplines, subjects }, { createMissing: false })
    expect(rows[0]).toMatchObject({ subjectId: 's2', disciplineId: 'd1', difficulty: 'hard', selected: true })
    expect(rows[1].issues.some((i) => i.level === 'error')).toBe(true)
    expect(rows[2].selected).toBe(false)

    const permissive = resolveDrafts(drafts, { disciplines, subjects }, { createMissing: true })
    expect(permissive[1].issues.every((i) => i.level === 'warning')).toBe(true)
  })
})
