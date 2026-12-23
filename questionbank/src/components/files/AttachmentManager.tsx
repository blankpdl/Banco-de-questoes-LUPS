import { useRef, useState } from 'react'
import { ExternalLink, Eye, FileText, Loader2, Paperclip, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'
import { deleteQuestionFile, getPublicUrl, replaceQuestionFile, uploadQuestionFile, validateFile } from '@/services/files'
import { useToast } from '@/contexts/ToastContext'
import { errorMessage } from '@/utils/errors'
import { ACCEPT_ATTRIBUTE } from '@/utils/labels'
import type { QuestionFile } from '@/types'

const isImage = (f: QuestionFile) => f.file_type.startsWith('image/')

export function FileViewerModal({ file, onClose }: { file: QuestionFile | null; onClose: () => void }) {
  if (!file) return null
  const url = getPublicUrl(file.storage_path)
  return (
    <Modal
      open
      size="xl"
      title={file.file_name}
      onClose={onClose}
      footer={
        <a className="btn btn-secondary" href={url} target="_blank" rel="noreferrer">
          <ExternalLink className="h-4 w-4" /> Abrir em nova aba
        </a>
      }
    >
      {isImage(file) ? (
        <img src={url} alt={file.file_name} className="mx-auto max-h-[70vh] rounded bg-white" />
      ) : (
        <iframe src={url} title={file.file_name} className="h-[70vh] w-full rounded border border-line bg-white" />
      )}
    </Modal>
  )
}

interface Props {
  questionId: string
  files: QuestionFile[]
  editable: boolean
  onChange: (files: QuestionFile[]) => void
}

/** Lista, visualiza e (para administradores) adiciona, substitui e exclui anexos — cada ação é persistida na hora. */
export function AttachmentManager({ questionId, files, editable, onChange }: Props) {
  const toast = useToast()
  const addRef = useRef<HTMLInputElement>(null)
  const replaceRef = useRef<HTMLInputElement>(null)
  const replaceTarget = useRef<QuestionFile | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [viewing, setViewing] = useState<QuestionFile | null>(null)
  const [deleting, setDeleting] = useState<QuestionFile | null>(null)

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return
    setBusy('add')
    let next = files
    for (const file of Array.from(list)) {
      const problem = validateFile(file)
      if (problem) {
        toast.error(problem)
        continue
      }
      try {
        next = [...next, await uploadQuestionFile(questionId, file)]
        onChange(next)
      } catch (e) {
        toast.error(`${file.name}: ${errorMessage(e)}`)
      }
    }
    setBusy(null)
    if (addRef.current) addRef.current.value = ''
  }

  const replace = async (file: File | undefined) => {
    const old = replaceTarget.current
    if (!file || !old) return
    const problem = validateFile(file)
    if (problem) return toast.error(problem)
    setBusy(old.id)
    try {
      const created = await replaceQuestionFile(old, file)
      onChange(files.map((f) => (f.id === old.id ? created : f)))
      toast.success('Anexo substituído.')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(null)
      if (replaceRef.current) replaceRef.current.value = ''
    }
  }

  const remove = async () => {
    if (!deleting) return
    try {
      await deleteQuestionFile(deleting)
      onChange(files.filter((f) => f.id !== deleting.id))
      toast.success('Anexo excluído.')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div>
      {files.length === 0 ? (
        <p className="text-sm text-mute">Nenhum arquivo anexado.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {files.map((f) => (
            <li key={f.id} className="card overflow-hidden">
              <button type="button" onClick={() => setViewing(f)} className="relative block h-32 w-full bg-elevated" aria-label={`Visualizar ${f.file_name}`}>
                {isImage(f) ? (
                  <img src={getPublicUrl(f.storage_path)} alt={f.file_name} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-1 text-mute">
                    <FileText className="h-8 w-8" />
                    <span className="text-xs">PDF</span>
                  </span>
                )}
                {busy === f.id && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  </span>
                )}
              </button>
              <div className="flex items-center gap-1 p-2">
                <span className="min-w-0 flex-1 truncate text-xs" title={f.file_name}>
                  {f.file_name}
                </span>
                <Button size="sm" variant="ghost" onClick={() => setViewing(f)} aria-label="Visualizar">
                  <Eye className="h-4 w-4" />
                </Button>
                {editable && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Substituir"
                      disabled={busy !== null}
                      onClick={() => {
                        replaceTarget.current = f
                        replaceRef.current?.click()
                      }}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Excluir" disabled={busy !== null} onClick={() => setDeleting(f)}>
                      <Trash2 className="h-4 w-4 text-danger" />
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <div className="mt-3">
          <Button size="sm" loading={busy === 'add'} disabled={busy !== null} onClick={() => addRef.current?.click()}>
            <Paperclip className="h-4 w-4" /> Adicionar arquivos
          </Button>
          <p className="mt-1.5 text-xs text-mute">PNG, JPG, WEBP ou PDF, até 10 MB cada.</p>
          <input ref={addRef} type="file" multiple hidden accept={ACCEPT_ATTRIBUTE} onChange={(e) => void addFiles(e.target.files)} />
          <input ref={replaceRef} type="file" hidden accept={ACCEPT_ATTRIBUTE} onChange={(e) => void replace(e.target.files?.[0])} />
        </div>
      )}

      <FileViewerModal file={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        danger
        title="Excluir anexo"
        message={`Excluir "${deleting?.file_name ?? ''}" definitivamente?`}
        confirmLabel="Excluir"
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
