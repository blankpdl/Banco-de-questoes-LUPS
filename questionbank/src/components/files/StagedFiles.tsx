import { useRef } from 'react'
import { FileText, Paperclip, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { validateFile } from '@/services/files'
import { useToast } from '@/contexts/ToastContext'
import { ACCEPT_ATTRIBUTE } from '@/utils/labels'
import { formatBytes } from '@/utils/format'

/** Seleção de arquivos para uma questão ainda não criada; o envio ocorre após salvar. */
export function StagedFiles({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const toast = useToast()
  const ref = useRef<HTMLInputElement>(null)

  const add = (list: FileList | null) => {
    const accepted: File[] = []
    for (const f of Array.from(list ?? [])) {
      const problem = validateFile(f)
      if (problem) toast.error(problem)
      else accepted.push(f)
    }
    onChange([...files, ...accepted])
    if (ref.current) ref.current.value = ''
  }

  return (
    <div>
      {files.length > 0 && (
        <ul className="mb-3 space-y-1.5">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg border border-line bg-bg px-3 py-2 text-sm">
              <FileText className="h-4 w-4 text-mute" />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-xs text-mute">{formatBytes(f.size)}</span>
              <button type="button" aria-label="Remover" onClick={() => onChange(files.filter((_, j) => j !== i))} className="text-mute hover:text-danger">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button size="sm" onClick={() => ref.current?.click()}>
        <Paperclip className="h-4 w-4" /> Selecionar arquivos
      </Button>
      <p className="mt-1.5 text-xs text-mute">PNG, JPG, WEBP ou PDF, até 10 MB cada. Enviados ao salvar a questão.</p>
      <input ref={ref} type="file" multiple hidden accept={ACCEPT_ATTRIBUTE} onChange={(e) => add(e.target.files)} />
    </div>
  )
}
