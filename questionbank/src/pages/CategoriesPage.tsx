import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronRight, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { CategoryFormModal, type CategoryTarget } from '@/components/categories/CategoryFormModal'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, LoadingView, PageHeader } from '@/components/ui/feedback'
import { ConfirmDialog } from '@/components/ui/Modal'
import { useAuth } from '@/contexts/AuthContext'
import { useCatalog } from '@/contexts/CatalogContext'
import { useToast } from '@/contexts/ToastContext'
import { countQuestionsInDiscipline, countQuestionsInSubjects, deleteDiscipline, deleteSubject } from '@/services/categories'
import { buildTree, subjectWithDescendants } from '@/utils/catalog'
import { errorMessage } from '@/utils/errors'

type Deletion = { kind: 'discipline' | 'subject'; id: string; name: string; count: number }

function RowActions({ onAdd, onEdit, onDelete, addLabel }: { onAdd?: () => void; onEdit: () => void; onDelete: () => void; addLabel?: string }) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {onAdd && (
        <Button size="sm" variant="ghost" onClick={onAdd} title={addLabel} aria-label={addLabel}>
          <Plus className="h-4 w-4" />
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={onEdit} aria-label="Editar">
        <Pencil className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="ghost" onClick={onDelete} aria-label="Excluir">
        <Trash2 className="h-4 w-4 text-danger" />
      </Button>
    </div>
  )
}

export default function CategoriesPage() {
  const { disciplines, subjects, loading, error, reload } = useCatalog()
  const { isAdmin } = useAuth()
  const toast = useToast()
  const tree = useMemo(() => buildTree(disciplines, subjects), [disciplines, subjects])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [target, setTarget] = useState<CategoryTarget | null>(null)
  const [deletion, setDeletion] = useState<Deletion | null>(null)

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const askDelete = async (kind: Deletion['kind'], id: string, name: string) => {
    try {
      const count = kind === 'discipline' ? await countQuestionsInDiscipline(id) : await countQuestionsInSubjects(subjectWithDescendants(id, subjects))
      setDeletion({ kind, id, name, count })
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const confirmDelete = async () => {
    if (!deletion) return
    try {
      if (deletion.kind === 'discipline') await deleteDiscipline(deletion.id)
      else await deleteSubject(deletion.id)
      await reload()
      toast.success('Categoria excluída.')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setDeletion(null)
    }
  }

  if (loading) return <LoadingView />
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Categorias"
        description="Organização das questões: Disciplina → Assunto → Subassunto."
        actions={
          isAdmin && (
            <Button variant="primary" onClick={() => setTarget({ kind: 'discipline' })}>
              <Plus className="h-4 w-4" /> Nova disciplina
            </Button>
          )
        }
      />

      {tree.length === 0 ? (
        <div className="card">
          <EmptyState
            title="Nenhuma categoria cadastrada"
            description={isAdmin ? 'Crie a primeira disciplina para começar a classificar as questões.' : 'As categorias aparecerão aqui quando forem criadas.'}
            action={isAdmin ? <Button variant="primary" onClick={() => setTarget({ kind: 'discipline' })}>Nova disciplina</Button> : undefined}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {tree.map((d) => (
            <section key={d.id} className="card overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3">
                <button onClick={() => toggle(d.id)} className="text-mute hover:text-ink" aria-label="Expandir ou recolher">
                  {collapsed.has(d.id) ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">{d.name}</h2>
                  {d.description && <p className="truncate text-xs text-mute">{d.description}</p>}
                </div>
                <Link to={`/questoes?d=${d.id}`} className="btn btn-ghost btn-sm" title="Ver questões">
                  <ExternalLink className="h-4 w-4" />
                </Link>
                {isAdmin && (
                  <RowActions
                    addLabel="Novo assunto"
                    onAdd={() => setTarget({ kind: 'subject', disciplineId: d.id, parent: null })}
                    onEdit={() => setTarget({ kind: 'discipline', item: d })}
                    onDelete={() => void askDelete('discipline', d.id, d.name)}
                  />
                )}
              </div>
              {!collapsed.has(d.id) && d.subjects.length > 0 && (
                <ul className="border-t border-line">
                  {d.subjects.map((s) => (
                    <li key={s.id} className="border-b border-line/60 last:border-0">
                      <div className="flex items-center gap-2 py-2 pl-10 pr-4">
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{s.name}</span>
                        <Link to={`/questoes?d=${d.id}&a=${s.id}`} className="btn btn-ghost btn-sm" title="Ver questões">
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        {isAdmin && (
                          <RowActions
                            addLabel="Novo subassunto"
                            onAdd={() => setTarget({ kind: 'subject', disciplineId: d.id, parent: s })}
                            onEdit={() => setTarget({ kind: 'subject', disciplineId: d.id, parent: null, item: s })}
                            onDelete={() => void askDelete('subject', s.id, s.name)}
                          />
                        )}
                      </div>
                      {s.children.length > 0 && (
                        <ul className="pb-1">
                          {s.children.map((c) => (
                            <li key={c.id} className="flex items-center gap-2 py-1.5 pl-16 pr-4">
                              <span className="h-1.5 w-1.5 rounded-full bg-mute/60" />
                              <span className="min-w-0 flex-1 truncate text-sm text-mute">{c.name}</span>
                              <Link to={`/questoes?d=${d.id}&a=${s.id}&s=${c.id}`} className="btn btn-ghost btn-sm" title="Ver questões">
                                <ExternalLink className="h-4 w-4" />
                              </Link>
                              {isAdmin && (
                                <RowActions
                                  onEdit={() => setTarget({ kind: 'subject', disciplineId: d.id, parent: s, item: c })}
                                  onDelete={() => void askDelete('subject', c.id, c.name)}
                                />
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {target && <CategoryFormModal target={target} onClose={() => setTarget(null)} />}
      <ConfirmDialog
        open={deletion !== null}
        danger
        title={`Excluir ${deletion?.kind === 'discipline' ? 'disciplina' : 'categoria'}`}
        confirmLabel="Excluir"
        message={
          deletion &&
          (deletion.count > 0 ? (
            <>
              <strong className="text-ink">{deletion.name}</strong> possui {deletion.count} questão(ões) vinculada(s). Reclassifique ou exclua essas questões antes; a exclusão será recusada pelo banco.
            </>
          ) : (
            <>
              Excluir <strong className="text-ink">{deletion.name}</strong>
              {deletion.kind === 'discipline' ? ' e todos os seus assuntos' : ' e seus subassuntos'}?
            </>
          ))
        }
        onConfirm={confirmDelete}
        onCancel={() => setDeletion(null)}
      />
    </div>
  )
}
