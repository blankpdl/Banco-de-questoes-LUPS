import { csvParser } from './csv'
import { jsonParser } from './json'
import type { ImportSourceParser } from './types'

/** Registro de fontes de importação. Para adicionar uma nova (ex.: OCR), implemente ImportSourceParser. */
export const IMPORT_PARSERS: ImportSourceParser[] = [jsonParser, csvParser]

export function parserForFile(fileName: string): ImportSourceParser | undefined {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  return IMPORT_PARSERS.find((p) => p.extensions.includes(ext))
}

export const JSON_TEMPLATE = JSON.stringify(
  [
    {
      title: 'Título da questão',
      statement: 'Texto do enunciado. Fórmulas: \\(V = R \\cdot I\\)',
      solution: 'Resolução (opcional)',
      difficulty: 'medium',
      source: 'Origem (ex.: Prova, Livro, Lista)',
      institution: 'Instituição ou professor (opcional)',
      discipline: 'Nome da disciplina',
      subject: 'Nome do assunto',
      subsubject: 'Nome do subassunto (opcional)',
      tags: ['tag1', 'tag2'],
    },
  ],
  null,
  2,
)

export const CSV_TEMPLATE =
  'titulo,enunciado,resolucao,dificuldade,origem,instituicao,disciplina,assunto,subassunto,tags\n' +
  '"Título da questão","Texto do enunciado","Resolução (opcional)",medio,"Origem","Instituição (opcional)","Disciplina","Assunto","Subassunto (opcional)","tag1;tag2"\n'

export * from './types'
