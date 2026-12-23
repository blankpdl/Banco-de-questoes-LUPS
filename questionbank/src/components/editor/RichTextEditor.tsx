import { useRef, useState } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import katex from 'katex'
import {
  Bold,
  Code,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Quote,
  Sigma,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { RichContent } from './RichContent'
import { uploadEditorImage } from '@/services/files'
import { useToast } from '@/contexts/ToastContext'
import { errorMessage } from '@/utils/errors'
import { cn } from '@/utils/cn'

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  invalid?: boolean
}

function ToolButton({ active, onClick, label, children, disabled }: { active?: boolean; onClick: () => void; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'rounded-md p-1.5 text-mute transition-colors hover:bg-elevated hover:text-ink disabled:opacity-40',
        active && 'bg-elevated text-accent',
      )}
    >
      {children}
    </button>
  )
}

function FormulaDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
  const [latex, setLatex] = useState('')
  const [block, setBlock] = useState(false)

  let preview = ''
  let invalid = false
  if (latex.trim()) {
    try {
      preview = katex.renderToString(latex, { displayMode: block, throwOnError: true })
    } catch {
      invalid = true
    }
  }

  const insert = () => {
    const text = block ? `$$${latex.trim()}$$` : `\\(${latex.trim()}\\)`
    editor.chain().focus().insertContent(block ? `<p>${text}</p>` : `${text} `).run()
    setLatex('')
    onClose()
  }

  return (
    <Modal
      open={open}
      title="Inserir fórmula (LaTeX)"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={insert} disabled={!latex.trim() || invalid}>
            Inserir
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <textarea
          autoFocus
          className="input min-h-[5rem] font-mono"
          placeholder="Ex.: V = R \cdot I   ou   \frac{a}{b}"
          value={latex}
          onChange={(e) => setLatex(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} />
          Fórmula em bloco (centralizada)
        </label>
        <div className="min-h-[4rem] overflow-x-auto rounded-lg border border-line bg-bg p-4">
          {invalid ? (
            <p className="text-sm text-danger">LaTeX inválido.</p>
          ) : preview ? (
            <div dangerouslySetInnerHTML={{ __html: preview }} />
          ) : (
            <p className="text-sm text-mute">A pré-visualização aparece aqui.</p>
          )}
        </div>
      </div>
    </Modal>
  )
}

export function RichTextEditor({ value, onChange, placeholder, invalid }: Props) {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [formulaOpen, setFormulaOpen] = useState(false)
  const [preview, setPreview] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Image,
      Placeholder.configure({ placeholder: placeholder ?? 'Escreva aqui…' }),
    ],
    content: value,
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  })

  if (!editor) return null

  const onPickImage = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadEditorImage(file)
      editor.chain().focus().setImage({ src: url, alt: file.name }).run()
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className={cn('overflow-hidden rounded-lg border bg-bg', invalid ? 'border-danger/60' : 'border-line focus-within:border-accent/70')}>
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-surface px-2 py-1.5">
        <ToolButton label="Negrito" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Itálico" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Título" active={editor.isActive('heading')} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Lista" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Lista numerada" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Citação" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Código" active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
          <Code className="h-4 w-4" />
        </ToolButton>
        <span className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="Fórmula LaTeX" onClick={() => setFormulaOpen(true)}>
          <Sigma className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Inserir imagem" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        </ToolButton>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void onPickImage(e.target.files?.[0])} />
        <span className="flex-1" />
        <ToolButton label="Pré-visualizar com fórmulas" active={preview} onClick={() => setPreview((p) => !p)}>
          <Eye className="h-4 w-4" />
        </ToolButton>
      </div>
      {preview ? (
        <div className="min-h-[10rem] px-3.5 py-3">
          <RichContent html={editor.getHTML()} />
        </div>
      ) : (
        <EditorContent editor={editor} />
      )}
      <FormulaDialog editor={editor} open={formulaOpen} onClose={() => setFormulaOpen(false)} />
    </div>
  )
}
