import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useCatalog } from '@/contexts/CatalogContext'
import { useToast } from '@/contexts/ToastContext'
import { createDiscipline, createSubject, updateDiscipline, updateSubject } from '@/services/categories'
import { errorMessage } from '@/utils/errors'
import type { Discipline, Subject } from '@/types'

export type CategoryTarget =
  | { kind: 'discipline'; item?: Discipline }
  | { kind: 'subject'; disciplineId: string; parent: Subject | null; item?: Subject }

export function CategoryFormModal({ target, onClose }: { target: CategoryTarget; onClose: () => void }) {
  const { reload } = useCatalog()
  const toast = useToast()
  const editing = Boolean(target.item)
  const [name, setName] = useState(target.item?.name ?? '')
  const [description, setDescription] = useState(target.kind === 'discipline' ? (target.item?.description ?? '') : '')
  const [saving, setSaving] = useState(false)

  const noun = target.kind === 'discipline' ? 'disciplina' : target.parent ? 'subassunto' : 'assunto'
  const title = `${editing ? 'Editar' : 'Nova'} ${noun}`

  const save = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSaving(true)
    try {
      if (target.kind === 'discipline') {
        const input = { name: trimmed, description: description.trim() || null }
        if (target.item) await updateDiscipline(target.item.id, input)
        else await createDiscipline(input)
      } else if (target.item) {
        await updateSubject(target.item.id, trimmed)
      } else {
        await createSubject({ name: trimmed, discipline_id: target.disciplineId, parent_id: target.parent?.id ?? null })
      }
      await reload()
      toast.success('Categoria salva.')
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
      title={title}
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
          void save()
        }}
      >
        <Field label="Nome" required>
          <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        </Field>
        {target.kind === 'discipline' && (
          <Field label="Descrição (opcional)">
            <textarea className="input min-h-[5rem]" value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
