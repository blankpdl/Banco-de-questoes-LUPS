import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Pencil, Plus, Trash2 } from 'lucide-react'
import { TagBadge } from '@/components/questions/badges'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, LoadingView, PageHeader, Tabs } from '@/components/ui/feedback'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'
import { Field } from '@/components/ui/Field'
import { useAuth } from '@/contexts/AuthContext'
import { useCatalog } from '@/contexts/CatalogContext'
import { useToast } from '@/contexts/ToastContext'
import { supabaseHost } from '@/database/client'
import { createTag, DEFAULT_TAG_COLOR, deleteTag, updateTag } from '@/services/tags'
import { errorMessage } from '@/utils/errors'
import { DIFFICULTIES, DIFFICULTY_LABEL, STATUSES, STATUS_LABEL } from '@/utils/labels'
import type { Tag } from '@/types'

const SWATCHES = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9', '#64748b']

function TagModal({ tag, onClose }: { tag: Tag | 'new'; onClose: () => void }) {
  const { reload } = useCatalog()
  const toast = useToast()
  const existing = tag === 'new' ? null : tag
  const [name, setName] = useState(existing?.name ?? '')
  const [color, setColor] = useState(existing?.color ?? DEFAULT_TAG_COLOR)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      if (existing) await updateTag(existing.id, { name: name.trim(), color })
      else await createTag({ name: name.trim(), color })
      await reload()
      toast.success('Tag salva.')
      onClose()
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title={existing ? 'Editar tag' : 'Nova tag'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" loading={saving} disabled={!name.trim()} onClick={() => void save()}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) void save()
        }}
      >
        <Field label="Nome" required>
          <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </Field>
        <Field label="Cor">
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => setColor(c)}
                className="h-7 w-7 rounded-full border-2"
                style={{ backgroundColor: c, borderColor: color === c ? 'rgb(var(--ink))' : 'transparent' }}
              />
            ))}
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-line bg-bg" aria-label="Cor personalizada" />
          </div>
        </Field>
        {name.trim() && <TagBadge tag={{ id: 'preview', name: name.trim(), color }} />}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

function TagsTab() {
  const { tags, reload } = useCatalog()
  const toast = useToast()
  const [editing, setEditing] = useState<Tag | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Tag | null>(null)

  const remove = async () => {
    if (!deleting) return
    try {
      await deleteTag(deleting.id)
      await reload()
      toast.success('Tag excluída.')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="font-semibold">Tags</h2>
        <Button variant="primary" size="sm" onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Nova tag
        </Button>
      </div>
      {tags.length === 0 ? (
        <EmptyState title="Nenhuma tag cadastrada" />
      ) : (
        <ul>
          {tags.map((t) => (
            <li key={t.id} className="flex items-center gap-3 border-b border-line/60 px-5 py-2.5 last:border-0">
              <TagBadge tag={t} />
              <span className="flex-1 font-mono text-xs text-mute">{t.color}</span>
              <Button size="sm" variant="ghost" aria-label="Editar" onClick={() => setEditing(t)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" aria-label="Excluir" onClick={() => setDeleting(t)}>
                <Trash2 className="h-4 w-4 text-danger" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing && <TagModal tag={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        danger
        title="Excluir tag"
        message={`Excluir a tag "${deleting?.name ?? ''}"? Ela será removida de todas as questões.`}
        confirmLabel="Excluir"
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}

function ClassificationsTab() {
  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h2 className="font-semibold">Dificuldade</h2>
        <p className="mt-1 text-sm text-mute">Valores definidos no banco (ordem usada na ordenação por dificuldade).</p>
        <p className="mt-3 text-sm">{DIFFICULTIES.map((d) => DIFFICULTY_LABEL[d]).join(' → ')}</p>
      </div>
      <div className="card p-5">
        <h2 className="font-semibold">Status</h2>
        <p className="mt-1 text-sm text-mute">
          É uma propriedade da questão, definida automaticamente: <b>{STATUS_LABEL[STATUSES[0]]}</b> quando existe resolução cadastrada;{' '}
          <b>{STATUS_LABEL[STATUSES[1]]}</b> quando não existe.
        </p>
      </div>
      <div className="card p-5">
        <h2 className="font-semibold">Disciplinas, assuntos e subassuntos</h2>
        <p className="mt-1 text-sm text-mute">
          Criados e editados livremente em{' '}
          <Link to="/categorias" className="text-accent underline">
            Categorias
          </Link>
          .
        </p>
      </div>
    </div>
  )
}

function AccountTab() {
  const { user, signOut } = useAuth()
  const toast = useToast()
  return (
    <div className="card space-y-3 p-5 text-sm">
      <p>
        <span className="text-mute">Conta: </span>
        {user?.email}
      </p>
      <p>
        <span className="text-mute">Papel: </span>Administrador
      </p>
      <p>
        <span className="text-mute">Projeto Supabase: </span>
        <span className="font-mono">{supabaseHost}</span>
      </p>
      <Button
        onClick={() => {
          signOut().catch((e: unknown) => toast.error(errorMessage(e)))
        }}
      >
        <LogOut className="h-4 w-4" /> Sair
      </Button>
    </div>
  )
}

export default function SettingsPage() {
  const catalog = useCatalog()
  const [tab, setTab] = useState<'tags' | 'class' | 'account'>('tags')
  if (catalog.loading) return <LoadingView />
  if (catalog.error) return <ErrorState message={catalog.error} onRetry={() => void catalog.reload()} />
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Configurações" description="Tags, classificações e conta." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'tags', label: 'Tags' },
          { id: 'class', label: 'Classificações' },
          { id: 'account', label: 'Conta' },
        ]}
      />
      {tab === 'tags' && <TagsTab />}
      {tab === 'class' && <ClassificationsTab />}
      {tab === 'account' && <AccountTab />}
    </div>
  )
}
