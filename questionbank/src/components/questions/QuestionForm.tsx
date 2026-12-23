import { useMemo, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { RichTextEditor } from '@/components/editor/RichTextEditor'
import { AttachmentManager } from '@/components/files/AttachmentManager'
import { StagedFiles } from '@/components/files/StagedFiles'
import { ClassificationSelect, toSubjectId, type ClassificationValue } from './ClassificationSelect'
import { TagPicker } from './TagPicker'
import { useCatalog } from '@/contexts/CatalogContext'
import { useToast } from '@/contexts/ToastContext'
import { createQuestion, updateQuestion } from '@/services/questions'
import { uploadQuestionFile } from '@/services/files'
import { resolveClassification } from '@/utils/catalog'
import { errorMessage } from '@/utils/errors'
import { DIFFICULTIES, DIFFICULTY_LABEL } from '@/utils/labels'
import { isRichEmpty } from '@/utils/sanitize'
import { useAsync } from '@/hooks/useAsync'
import { listFacets } from '@/services/questions'
import type { Difficulty, QuestionDetail, QuestionFile } from '@/types'

interface Props {
  /** Presente na edição. */
  initial?: QuestionDetail
  onSaved: (publicId: string) => void
  onCancel?: () => void
}

type Errors = Partial<Record<'title' | 'statement' | 'discipline' | 'source', string>>

export function QuestionForm({ initial, onSaved, onCancel }: Props) {
  const catalog = useCatalog()
  const toast = useToast()
  const facets = useAsync(listFacets, [])

  const initialClass = useMemo(() => {
    if (!initial) return { disciplineId: '', assuntoId: '', subassuntoId: '' }
    const c = resolveClassification(initial, catalog)
    return { disciplineId: initial.discipline_id, assuntoId: c.assunto?.id ?? '', subassuntoId: c.subassunto?.id ?? '' }
  }, [initial, catalog])

  const [title, setTitle] = useState(initial?.title ?? '')
  const [statement, setStatement] = useState(initial?.statement ?? '')
  const [solution, setSolution] = useState(initial?.solution ?? '')
  const [difficulty, setDifficulty] = useState<Difficulty>(initial?.difficulty ?? 'medium')
  const [source, setSource] = useState(initial?.source ?? '')
  const [institution, setInstitution] = useState(initial?.institution ?? '')
  const [classification, setClassification] = useState<ClassificationValue>(initialClass)
  const [tagIds, setTagIds] = useState<string[]>(initial?.question_tags.map((t) => t.tag_id) ?? [])
  const [staged, setStaged] = useState<File[]>([])
  const [files, setFiles] = useState<QuestionFile[]>(initial?.question_files ?? [])
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)

  const validate = (): Errors => {
    const e: Errors = {}
    if (!title.trim()) e.title = 'Informe o título.'
    if (isRichEmpty(statement)) e.statement = 'Informe o enunciado.'
    if (!classification.disciplineId) e.discipline = 'Selecione a disciplina.'
    if (!source.trim()) e.source = 'Informe a origem.'
    return e
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) {
      toast.error('Revise os campos destacados.')
      return
    }
    setSaving(true)
    try {
      const input = {
        title: title.trim(),
        statement,
        solution: isRichEmpty(solution) ? null : solution,
        difficulty,
        source: source.trim(),
        institution: institution.trim() || null,
        discipline_id: classification.disciplineId,
        subject_id: toSubjectId(classification),
        tag_ids: tagIds,
      }
      const saved = initial ? await updateQuestion(initial.id, input) : await createQuestion(input)

      let failed = 0
      for (const f of staged) {
        try {
          await uploadQuestionFile(saved.id, f)
        } catch {
          failed += 1
        }
      }
      if (failed) toast.error(`Questão salva, mas ${failed} anexo(s) não puderam ser enviados. Adicione-os na página da questão.`)
      else toast.success(initial ? 'Questão atualizada.' : 'Questão cadastrada.')
      onSaved(saved.public_id)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-6" noValidate>
      <section className="card space-y-4 p-5">
        <Field label="Título" required error={errors.title}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        </Field>
        <ClassificationSelect value={classification} onChange={setClassification} errors={{ discipline: errors.discipline }} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Dificuldade" required>
            <select className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABEL[d]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Origem" required error={errors.source} hint="Ex.: Prova, Livro, Lista de exercícios">
            <input className="input" list="source-options" value={source} onChange={(e) => setSource(e.target.value)} />
            <datalist id="source-options">
              {facets.data?.sources.map((s) => <option key={s} value={s} />)}
            </datalist>
          </Field>
          <Field label="Instituição ou professor">
            <input className="input" list="institution-options" value={institution} onChange={(e) => setInstitution(e.target.value)} />
            <datalist id="institution-options">
              {facets.data?.institutions.map((s) => <option key={s} value={s} />)}
            </datalist>
          </Field>
        </div>
        <Field label="Tags">
          <TagPicker value={tagIds} onChange={setTagIds} />
        </Field>
      </section>

      <section className="card space-y-4 p-5">
        <Field label="Enunciado" required error={errors.statement} hint="Fórmulas: botão Σ (ou \( ... \) e $$ ... $$).">
          <RichTextEditor value={statement} onChange={setStatement} invalid={Boolean(errors.statement)} placeholder="Escreva o enunciado…" />
        </Field>
        <Field label="Resolução ou resposta (opcional)" hint="Com resolução cadastrada, a questão fica como “Resolvido”.">
          <RichTextEditor value={solution} onChange={setSolution} placeholder="Escreva a resolução…" />
        </Field>
      </section>

      <section className="card p-5">
        <h3 className="label">Arquivos anexados</h3>
        {initial ? (
          <AttachmentManager questionId={initial.id} files={files} editable onChange={setFiles} />
        ) : (
          <StagedFiles files={staged} onChange={setStaged} />
        )}
      </section>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
        )}
        <Button type="submit" variant="primary" loading={saving}>
          {initial ? 'Salvar alterações' : 'Cadastrar questão'}
        </Button>
      </div>
    </form>
  )
}
