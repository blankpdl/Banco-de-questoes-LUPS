import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FilePlus2, Pencil, Shapes, Trash2, Undo2 } from 'lucide-react'
import { AttachmentManager } from '@/components/files/AttachmentManager'
import { RichContent } from '@/components/editor/RichContent'
import { RichTextEditor } from '@/components/editor/RichTextEditor'
import { ClassificationSelect, toSubjectId, type ClassificationValue } from '@/components/questions/ClassificationSelect'
import { DifficultyBadge, StatusBadge, TagBadge } from '@/components/questions/badges'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, LoadingView, Tabs } from '@/components/ui/feedback'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'
import { useAuth } from '@/contexts/AuthContext'
import { useCatalog } from '@/contexts/CatalogContext'
import { useToast } from '@/contexts/ToastContext'
import { useAsync } from '@/hooks/useAsync'
import { deleteQuestion, getQuestionByPublicId, updateClassification, updateSolution } from '@/services/questions'
import { resolveClassification } from '@/utils/catalog'
import { errorMessage } from '@/utils/errors'
import { formatDateTime } from '@/utils/format'
import { isRichEmpty } from '@/utils/sanitize'
import type { QuestionDetail } from '@/types'

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/60 py-2.5 text-sm last:border-0">
      <dt className="text-mute">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

function ClassificationModal({ question, onClose, onSaved }: { question: QuestionDetail; onClose: () => void; onSaved: () => void }) {
  const catalog = useCatalog()
  const toast = useToast()
  const c = resolveClassification(question, catalog)
  const [value, setValue] = useState<ClassificationValue>({
    disciplineId: question.discipline_id,
    assuntoId: c.assunto?.id ?? '',
    subassuntoId: c.subassunto?.id ?? '',
  })
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await updateClassification(question.id, value.disciplineId, toSubjectId(value))
      toast.success('Classificação atualizada.')
      onSaved()
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title="Alterar classificação"
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" loading={saving} disabled={!value.disciplineId} onClick={() => void save()}>
            Salvar
          </Button>
        </>
      }
    >
      <ClassificationSelect value={value} onChange={setValue} />
    </Modal>
  )
}

function SolutionModal({ question, onClose, onSaved }: { question: QuestionDetail; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const [solution, setSolution] = useState(question.solution ?? '')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await updateSolution(question.id, isRichEmpty(solution) ? null : solution)
      toast.success('Resolução salva.')
      onSaved()
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title={question.solution ? 'Editar resolução' : 'Adicionar resolução'}
      size="xl"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" loading={saving} disabled={isRichEmpty(solution)} onClick={() => void save()}>
            Salvar resolução
          </Button>
        </>
      }
    >
      <RichTextEditor value={solution} onChange={setSolution} placeholder="Escreva a resolução…" />
    </Modal>
  )
}

function QuestionView({ question, reload }: { question: QuestionDetail; reload: () => void }) {
  const catalog = useCatalog()
  const { isAdmin } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [tab, setTab] = useState<'statement' | 'solution'>('statement')
  const [files, setFiles] = useState(question.question_files)
  const [modal, setModal] = useState<null | 'classification' | 'solution' | 'delete' | 'unsolve'>(null)

  const c = resolveClassification(question, catalog)
  const tags = question.question_tags.map((t) => catalog.tagsById.get(t.tag_id)).filter((t) => t !== undefined)
  const solved = question.status === 'solved'

  const done = () => {
    setModal(null)
    reload()
  }

  const remove = async () => {
    try {
      await deleteQuestion({ id: question.id, question_files: files })
      toast.success('Questão excluída.')
      navigate('/questoes', { replace: true })
    } catch (e) {
      toast.error(errorMessage(e))
      setModal(null)
    }
  }

  const unsolve = async () => {
    try {
      await updateSolution(question.id, null)
      toast.success('Resolução removida: a questão agora está “Sem resposta”.')
      setTab('statement')
      done()
    } catch (e) {
      toast.error(errorMessage(e))
      setModal(null)
    }
  }

  return (
    <div className="animate-fade-in">
      <Link to="/questoes" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Voltar às questões
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <header>
            <p className="font-mono text-xs text-mute">{question.public_id}</p>
            <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-tight">{question.title}</h1>
          </header>

          <div className="card p-5">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'statement', label: 'Enunciado' },
                { id: 'solution', label: solved ? 'Resolução' : 'Resolução (vazia)' },
              ]}
            />
            {tab === 'statement' ? (
              <RichContent html={question.statement} />
            ) : question.solution ? (
              <RichContent html={question.solution} />
            ) : (
              <EmptyState
                title="Esta questão ainda não tem resposta"
                action={isAdmin ? <Button variant="primary" onClick={() => setModal('solution')}><FilePlus2 className="h-4 w-4" /> Adicionar resolução</Button> : undefined}
              />
            )}
          </div>

          <div className="card p-5">
            <h2 className="label">Arquivos anexados</h2>
            <AttachmentManager questionId={question.id} files={files} editable={isAdmin} onChange={setFiles} />
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="label">Detalhes</h2>
            <dl>
              <InfoRow label="Disciplina">{c.discipline?.name ?? '—'}</InfoRow>
              <InfoRow label="Assunto">{c.assunto?.name ?? '—'}</InfoRow>
              <InfoRow label="Subassunto">{c.subassunto?.name ?? '—'}</InfoRow>
              <InfoRow label="Dificuldade">
                <DifficultyBadge value={question.difficulty} />
              </InfoRow>
              <InfoRow label="Status">
                <StatusBadge value={question.status} withLabel />
              </InfoRow>
              <InfoRow label="Origem">{question.source}</InfoRow>
              {question.institution && <InfoRow label="Instituição / prof.">{question.institution}</InfoRow>}
              <InfoRow label="Criada em">{formatDateTime(question.created_at)}</InfoRow>
              <InfoRow label="Atualizada em">{formatDateTime(question.updated_at)}</InfoRow>
            </dl>
            {tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <TagBadge key={t.id} tag={t} />
                ))}
              </div>
            )}
          </div>

          {isAdmin && (
            <div className="card space-y-2 p-5">
              <h2 className="label">Ações</h2>
              <Link to={`/questoes/${question.public_id}/editar`} className="btn btn-secondary w-full">
                <Pencil className="h-4 w-4" /> Editar questão
              </Link>
              <Button className="w-full" onClick={() => setModal('classification')}>
                <Shapes className="h-4 w-4" /> Alterar classificação
              </Button>
              {solved ? (
                <>
                  <Button className="w-full" onClick={() => setModal('solution')}>
                    <Pencil className="h-4 w-4" /> Editar resolução
                  </Button>
                  <Button className="w-full" onClick={() => setModal('unsolve')}>
                    <Undo2 className="h-4 w-4" /> Marcar como “Sem resposta”
                  </Button>
                </>
              ) : (
                <Button className="w-full" onClick={() => setModal('solution')}>
                  <FilePlus2 className="h-4 w-4" /> Marcar como “Resolvido”
                </Button>
              )}
              <Button variant="danger" className="w-full" onClick={() => setModal('delete')}>
                <Trash2 className="h-4 w-4" /> Excluir questão
              </Button>
              <p className="pt-1 text-xs text-mute">O status é definido pela resolução: com resolução = Resolvido; sem = Sem resposta.</p>
            </div>
          )}
        </aside>
      </div>

      {modal === 'classification' && <ClassificationModal question={question} onClose={() => setModal(null)} onSaved={done} />}
      {modal === 'solution' && <SolutionModal question={question} onClose={() => setModal(null)} onSaved={done} />}
      <ConfirmDialog
        open={modal === 'delete'}
        danger
        title="Excluir questão"
        message={`Excluir "${question.title}" (${question.public_id}) e todos os seus anexos? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        onConfirm={remove}
        onCancel={() => setModal(null)}
      />
      <ConfirmDialog
        open={modal === 'unsolve'}
        danger
        title="Remover resolução"
        message="A resolução será apagada e a questão passará a “Sem resposta”."
        confirmLabel="Remover resolução"
        onConfirm={unsolve}
        onCancel={() => setModal(null)}
      />
    </div>
  )
}

export default function QuestionDetailPage() {
  const { publicId = '' } = useParams()
  const catalog = useCatalog()
  const { data, error, loading, reload } = useAsync(() => getQuestionByPublicId(publicId), [publicId])

  if (loading && !data) return <LoadingView />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  if (!data || catalog.loading)
    return (
      <EmptyState
        title="Questão não encontrada"
        description={`Não existe uma questão com o identificador ${publicId}.`}
        action={<Link to="/questoes" className="btn btn-secondary">Voltar às questões</Link>}
      />
    )
  return <QuestionView key={`${data.id}-${data.updated_at}`} question={data} reload={reload} />
}
